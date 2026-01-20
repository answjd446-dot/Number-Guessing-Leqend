
import React, { useState, useEffect, useRef } from 'react';
import { supabase, fetchBestRecord, saveRecord, GameRecord } from './supabase';
import { Trophy, Timer, Hash, RefreshCcw, User, ArrowUpCircle, ArrowDownCircle, CheckCircle2 } from 'lucide-react';

const App: React.FC = () => {
  // Game States
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'FINISHED'>('IDLE');
  const [targetNumber, setTargetNumber] = useState<number>(0);
  const [playerName, setPlayerName] = useState<string>('');
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [history, setHistory] = useState<{ value: number; result: 'HIGH' | 'LOW' | 'CORRECT' }[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [bestRecord, setBestRecord] = useState<GameRecord | null>(null);
  const [feedback, setFeedback] = useState<string>('1에서 100 사이의 숫자를 맞춰보세요!');
  
  // Initialize
  useEffect(() => {
    loadBestRecord();
  }, []);

  const loadBestRecord = async () => {
    const record = await fetchBestRecord();
    setBestRecord(record);
  };

  const startGame = () => {
    if (!playerName.trim()) {
      alert('참가자 이름을 입력해주세요!');
      return;
    }
    setTargetNumber(Math.floor(Math.random() * 100) + 1);
    setHistory([]);
    setCurrentGuess('');
    setGameState('PLAYING');
    setStartTime(Date.now());
    setElapsedTime(0);
    setFeedback('게임을 시작합니다! 숫자를 입력하세요.');
  };

  // Timer Effect
  useEffect(() => {
    let interval: any;
    if (gameState === 'PLAYING') {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [gameState, startTime]);

  const handleGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(currentGuess);
    if (isNaN(num) || num < 1 || num > 100) {
      setFeedback('1~100 사이의 숫자를 입력해주세요.');
      return;
    }

    let result: 'HIGH' | 'LOW' | 'CORRECT';
    if (num > targetNumber) {
      result = 'HIGH';
      setFeedback('너무 높아요! 조금 더 낮은 숫자를 입력해보세요.');
    } else if (num < targetNumber) {
      result = 'LOW';
      setFeedback('너무 낮아요! 조금 더 높은 숫자를 입력해보세요.');
    } else {
      result = 'CORRECT';
      setFeedback('정답입니다! 기록을 확인 중입니다...');
      // Update history before finishing to show correct count
      setHistory(prev => [{ value: num, result: 'CORRECT' }, ...prev]);
      handleWin(num);
      return;
    }

    setHistory([{ value: num, result }, ...history]);
    setCurrentGuess('');
  };

  const handleWin = async (finalNum: number) => {
    const finalDuration = Math.floor((Date.now() - startTime) / 1000);
    const finalAttempts = history.length + 1;

    // Check if new record
    const isNewBest = !bestRecord || 
      finalAttempts < bestRecord.attempts || 
      (finalAttempts === bestRecord.attempts && finalDuration < bestRecord.duration_seconds);

    if (isNewBest) {
      try {
        await saveRecord({
          player_name: playerName,
          attempts: finalAttempts,
          duration_seconds: finalDuration
        });
        await loadBestRecord();
      } catch (err) {
        console.error('기록 저장 실패:', err);
      }
    }
    setGameState('FINISHED');
  };

  const resetGame = () => {
    setGameState('IDLE');
    setPlayerName('');
    setHistory([]);
    setFeedback('1에서 100 사이의 숫자를 맞춰보세요!');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col p-4 sm:p-6 bg-slate-50">
      <header className="py-10 text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2 flex items-center justify-center gap-2">
          <Hash className="text-indigo-600" size={32} />
          <span>숫자 맞추기</span>
        </h1>
        <p className="text-slate-500 font-medium">최단 시간, 최소 횟수에 도전하세요!</p>
      </header>

      {/* 명예의 전당 */}
      <div className="bg-white rounded-3xl shadow-xl p-6 mb-8 border border-slate-100">
        <div className="flex items-center gap-3 mb-5">
          <Trophy className="text-amber-400" size={24} />
          <h2 className="text-lg font-bold text-slate-800">최고 기록 (레전드)</h2>
        </div>
        {bestRecord ? (
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="flex flex-col bg-slate-50 p-3 rounded-2xl">
              <span className="text-slate-400 text-[10px] uppercase font-bold mb-1">도전자</span>
              <span className="text-slate-900 font-bold truncate">{bestRecord.player_name}</span>
            </div>
            <div className="flex flex-col bg-slate-50 p-3 rounded-2xl">
              <span className="text-slate-400 text-[10px] uppercase font-bold mb-1">시도 횟수</span>
              <span className="text-slate-900 font-bold">{bestRecord.attempts}회</span>
            </div>
            <div className="flex flex-col bg-slate-50 p-3 rounded-2xl">
              <span className="text-slate-400 text-[10px] uppercase font-bold mb-1">기록</span>
              <span className="text-slate-900 font-bold">{bestRecord.duration_seconds}초</span>
            </div>
          </div>
        ) : (
          <p className="text-slate-400 text-sm italic py-2">아직 등록된 기록이 없습니다. 지금 도전하세요!</p>
        )}
      </div>

      {/* 게임 진행 구역 */}
      <main className="flex-1">
        {gameState === 'IDLE' && (
          <div className="bg-white rounded-3xl shadow-xl p-8 border border-slate-100">
            <label className="block text-slate-700 font-bold mb-4 ml-1">사용하실 이름을 입력하세요</label>
            <div className="relative mb-6">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="닉네임 (최대 10자)"
                maxLength={10}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all text-lg font-bold"
              />
            </div>
            <button
              onClick={startGame}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl text-xl font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
              게임 시작하기
            </button>
          </div>
        )}

        {gameState === 'PLAYING' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center px-2">
              <div className="flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-full">
                <Timer className="text-indigo-600" size={18} />
                <span className="text-indigo-700 font-bold">{elapsedTime}초 경과</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-full">
                <Hash className="text-slate-600" size={18} />
                <span className="text-slate-700 font-bold">{history.length + 1}번째 시도</span>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl p-8 border border-slate-100">
              <p className="text-center text-slate-600 mb-6 font-bold text-lg">{feedback}</p>
              <form onSubmit={handleGuess} className="flex gap-3">
                <input
                  type="number"
                  value={currentGuess}
                  onChange={(e) => setCurrentGuess(e.target.value)}
                  placeholder="?"
                  className="flex-1 text-center text-4xl font-black py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-8 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all active:scale-95 shadow-md"
                >
                  확인
                </button>
              </form>
            </div>

            {/* 히스토리 리스트 */}
            <div className="space-y-3">
              <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest px-2 mb-2">입력 기록 (최신순)</h3>
              {history.length > 0 ? (
                history.map((item, idx) => (
                  <div 
                    key={idx} 
                    className={`flex items-center justify-between p-4 rounded-2xl border ${
                      item.result === 'HIGH' ? 'bg-rose-50 border-rose-100' : 
                      item.result === 'LOW' ? 'bg-blue-50 border-blue-100' : 'bg-green-50 border-green-100'
                    } transition-all duration-300`}
                  >
                    <span className="text-2xl font-black text-slate-800">{item.value}</span>
                    <div className="flex items-center gap-2">
                      {item.result === 'HIGH' ? (
                        <>
                          <span className="text-rose-600 font-bold text-sm">너무 높음</span>
                          <ArrowDownCircle className="text-rose-500" size={24} />
                        </>
                      ) : item.result === 'LOW' ? (
                        <>
                          <span className="text-blue-600 font-bold text-sm">너무 낮음</span>
                          <ArrowUpCircle className="text-blue-500" size={24} />
                        </>
                      ) : (
                        <>
                          <span className="text-green-600 font-bold text-sm">정답!</span>
                          <CheckCircle2 className="text-green-500" size={24} />
                        </>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-300 italic border-2 border-dashed border-slate-100 rounded-3xl">
                  아직 입력한 숫자가 없습니다
                </div>
              )}
            </div>
          </div>
        )}

        {gameState === 'FINISHED' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-slate-100 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="text-green-600" size={48} />
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-2">축하합니다!</h2>
            <p className="text-slate-500 mb-8 font-medium">정답을 맞추셨습니다.</p>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                <span className="block text-slate-400 text-xs font-bold mb-1">총 시도</span>
                <span className="text-2xl font-black text-slate-800">{history.length}회</span>
              </div>
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                <span className="block text-slate-400 text-xs font-bold mb-1">소요 시간</span>
                <span className="text-2xl font-black text-slate-800">{elapsedTime}초</span>
              </div>
            </div>

            <button
              onClick={resetGame}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-2xl text-xl font-bold transition-all active:scale-95 shadow-lg"
            >
              <RefreshCcw size={20} />
              다시 도전하기
            </button>
          </div>
        )}
      </main>

      <footer className="py-10 text-center text-slate-300 text-xs font-medium tracking-tight">
        &copy; 2024 숫자 맞추기 레전드. 전설의 기록에 이름을 남기세요.
      </footer>
    </div>
  );
};

export default App;
