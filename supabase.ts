
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fazfgdcanqaulgfnyxzd.supabase.co';
const SUPABASE_KEY = 'sb_publishable_5Geny2hQ64C576gvYUgxjQ_HOV87Iv1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export interface GameRecord {
  id?: string;
  player_name: string;
  attempts: number;
  duration_seconds: number;
  created_at?: string;
}

/**
 * 가장 적은 시도 횟수와 가장 짧은 시간을 가진 최고 기록을 가져옵니다.
 */
export const fetchBestRecord = async (): Promise<GameRecord | null> => {
  try {
    const { data, error } = await supabase
      .from('game_records')
      .select('*')
      .order('attempts', { ascending: true })
      .order('duration_seconds', { ascending: true })
      .limit(1);

    if (error) throw error;
    return data && data.length > 0 ? data[0] : null;
  } catch (err) {
    console.error('기록 로딩 실패:', err);
    return null;
  }
};

/**
 * 새로운 게임 기록을 저장합니다.
 */
export const saveRecord = async (record: GameRecord) => {
  const { error } = await supabase
    .from('game_records')
    .insert([record]);
  
  if (error) {
    console.error('기록 저장 실패:', error.message);
    throw error;
  }
};
