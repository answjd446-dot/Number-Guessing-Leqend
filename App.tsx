
import React, { useState, useEffect } from 'react';
import { supabase, fetchBestRecord, saveRecord, GameRecord } from './supabase';
import { Trophy, Timer, Hash, RefreshCcw, User, ArrowUpCircle, ArrowDownCircle, CheckCircle2, Play } from 'lucide-react';

const App: React.FC = () => {
  // 게임 상태: IDLE(대기), PLAYING(진행중), FINISHED(완료)
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'FINISHED'>('IDLE');
  const [targetNumber, setTargetNumber] = useState<number>(0);
  const [playerName, setPlayerName] = useState<string>('');
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [history, setHistory] = useState<{ value: number; result: '높음' | '낮음' | '정답' }[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [bestRecord, setBestRecord] = useState<GameRecord | null>(null);
  const [feedback, setFeedback] = useState<string>('1에서 100 사이의 숫자를 입력하세요.');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 초기 최고 기록 로드
  useEffect(() => {
    const init = async () => {
      const record = await fetchBestRecord();
      setBestRecord(record);
      setIsLoading(false);
    };
    init();
  }, []);

  // 타이머 로직
  useEffect(() => {
    let interval: any;
    if (gameState === 'PLAYING') {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState, startTime]);

  const handleStartGame = () => {
    if (!playerName.trim()) {
      alert('도전자 이름을 입력해주세요!');
      return;
    }
    setTargetNumber(Math.floor(Math.random() * 100) + 1);
    setHistory([]);
    setCurrentGuess('');
    setGameState('PLAYING');
    setStartTime(Date.now());
    setElapsedTime(0);
    setFeedback('자, 숫자를 맞춰보세요!');
  };

  const handleGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(currentGuess);
    
    if (isNaN(num) || num < 1 || num > 100) {
      setFeedback('1부터 100 사이의 숫자만 가능합니다.');
      return;
    }

    let resultText: '높음' | '낮음' | '정답';
    if (num > targetNumber) {
      resultText = '높음';
      setFeedback(`${num}보다 낮습니다!`);
    } else if (num < targetNumber) {
      resultText = '낮음';
      setFeedback(`${num}보다 높습니다!`);
    } else {
      resultText = '정답';
      setFeedback('정답입니다! 기록을 저장합니다.');
      const finalAttempts = history.length + 1;
      const finalDuration = Math.floor((Date.now() - startTime) / 1000);
      
      setHistory([{ value: num, result: '정답' }, ...history]);
      
      // 승리 처리
      await processWin(finalAttempts, finalDuration);
      return;
    }

    setHistory([{ value: num, result: resultText }, ...history]);
    setCurrentGuess('');
  };

  const processWin = async (attempts: number, duration: number) => {
    // 최고 기록 갱신 여부 확인 (시도 횟수 우선, 그 다음 시간)
    const isNewRecord = !bestRecord || 
      attempts < bestRecord.attempts || 
      (attempts === bestRecord.attempts && duration < bestRecord.duration_seconds);

    if (isNewRecord) {
      try {
        await saveRecord({
          player_name: playerName,
          attempts,
          duration_seconds: duration
        });
        const newBest = await fetchBestRecord();
        setBestRecord(newBest);
      } catch (err) {
        alert('기록 저장 중 오류가 발생했습니다.');
      }
    }
    setGameState('FINISHED');
  };

  const restart = () => {
    setGameState('IDLE');
    setHistory([]);
    setFeedback('1에서 100 사이의 숫자를 입력하세요.');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col p-6 bg-slate-50 font-sans">
      <header className="py-8 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2 flex items-center justify-center gap-2">
          <Hash className="text-indigo-600" size={28} />
          <span>숫자 맞추기 챌린지</span>
        </h1>
        <p className="text-slate-500 text-sm">가장 빠른 기록에 도전하세요!</p>
      </header>

      {/* 명예의 전당 (최고 기록) */}
      <section className="bg-white rounded-3xl shadow-sm border border-slate-200 p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="text-amber-500" size={20} />
          <h2 className="font-bold text-slate-800">최고 기록 (Hall of Fame)</h2>
        </div>
        {bestRecord ? (
          <div className="flex items-center justify-between bg-indigo-50/50 rounded-2xl p-4">
            <div className="flex flex-col">
              <span className="text-[10px] text-indigo-400 font-bold uppercase">도전자</span>
              <span className="font-bold text-slate-900">{bestRecord.player_name}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] text-indigo-400 font-bold uppercase">시도</span>
              <span className="font-bold text-slate-900">{bestRecord.attempts}회</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-indigo-400 font-bold uppercase">시간</span>
              <span className="font-bold text-slate-900">{bestRecord.duration_seconds}초</span>
            </div>
          </div>
        ) : (
          <p className="text-slate-400 text-sm italic text-center py-2">아직 기록이 없습니다. 첫 번째 주인공이 되어보세요!</p>
        )}
      </section>

      <main className="flex-1">
        {gameState === 'IDLE' && (
          <div className="bg-white rounded-3xl shadow-xl shadow-indigo-100/50 p-8 border border-slate-100">
            <div className="mb-6">
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">도전자 이름</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="이름을 입력하세요"
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all font-bold"
                />
              </div>
            </div>
            <button
              onClick={handleStartGame}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl text-lg font-bold shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
            >
              <Play size={20} fill="currentColor" />
              게임 시작
            </button>
          </div>
        )}

        {gameState === 'PLAYING' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center px-1">
              <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-full">
                <Timer size={16} className="text-indigo-600" />
                <span className="text-sm font-bold text-slate-700">{elapsedTime}초</span>
              </div>
              <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-full">
                <Hash size={16} className="text-slate-500" />
                <span className="text-sm font-bold text-slate-700">{history.length + 1}회째</span>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl p-8 border border-slate-100 text-center">
              <p className="text-slate-600 font-bold mb-6">{feedback}</p>
              <form onSubmit={handleGuess} className="flex gap-2">
                <input
                  type="number"
                  value={currentGuess}
                  onChange={(e) => setCurrentGuess(e.target.value)}
                  className="flex-1 text-center text-3xl font-black py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none"
                  placeholder="?"
                  autoFocus
                />
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-6 rounded-2xl font-bold hover:bg-indigo-700"
                >
                  확인
                </button>
              </form>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-wider px-2">입력 기록 (최신순)</h3>
              <div className="space-y-2">
                {history.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 animate-in fade-in slide-in-from-top-2">
                    <span className="text-xl font-black text-slate-800">{item.value}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${item.result === '높음' ? 'text-rose-500' : 'text-blue-500'}`}>
                        {item.result === '높음' ? '더 낮음' : '더 높음'}
                      </span>
                      {item.result === '높음' ? <ArrowDownCircle className="text-rose-500" /> : <ArrowUpCircle className="text-blue-500" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {gameState === 'FINISHED' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-slate-100 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="text-green-600" size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-1">축하합니다, {playerName}님!</h2>
            <p className="text-slate-400 text-sm mb-8">정답을 맞추셨습니다.</p>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-slate-50 p-4 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase mb-1">총 시도</span>
                <span className="text-xl font-black text-slate-800">{history.length}회</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase mb-1">소요 시간</span>
                <span className="text-xl font-black text-slate-800">{elapsedTime}초</span>
              </div>
            </div>

            <button
              onClick={restart}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
              <RefreshCcw size={18} />
              다시 도전하기
            </button>
          </div>
        )}
      </main>

      <footer className="py-8 text-center text-slate-300 text-[10px] font-bold tracking-widest uppercase">
        Digital Legend Records &copy; 2024
      </footer>
    </div>
  );
};

export default App;
