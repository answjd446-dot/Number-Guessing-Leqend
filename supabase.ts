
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

export const fetchBestRecord = async (): Promise<GameRecord | null> => {
  // Logic: Lowest attempts first, then lowest duration
  const { data, error } = await supabase
    .from('game_records')
    .select('*')
    .order('attempts', { ascending: true })
    .order('duration_seconds', { ascending: true })
    .limit(1)
    .single();

  if (error) return null;
  return data;
};

export const saveRecord = async (record: GameRecord) => {
  const { error } = await supabase.from('game_records').insert([record]);
  if (error) throw error;
};
