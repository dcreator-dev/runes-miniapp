import { supabase } from './supabase';
import { Rune } from '../utils/runes';

// Тип для результата гадания (для БД)
export interface DivinationRecord {
  id?: string;
  user_id: number;
  question: string;
  sphere: string;
  spread_count: number;
  result: Array<{
    rune: Rune;
    reversed: boolean;
    position: string;
  }>;
  created_at?: string;
}

/**
 * Сохраняет гадание в БД
 */
export async function saveDivination(divination: DivinationRecord) {
  const { data, error } = await supabase
    .from('divinations')
    .insert([
      {
        user_id: divination.user_id,
        question: divination.question,
        sphere: divination.sphere,
        spread_count: divination.spread_count,
        result: divination.result,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error('Error saving divination:', error);
    throw error;
  }

  return data;
}

/**
 * Получает историю гаданий пользователя
 */
export async function getDivinations(userId: number) {
  const { data, error } = await supabase
    .from('divinations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching divinations:', error);
    throw error;
  }

  return data;
}

/**
 * Получает пользователя из БД
 */
export async function getUser(userId: number) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // Пользователь не найден
      return null;
    }
    console.error('Error fetching user:', error);
    throw error;
  }

  return data;
}

/**
 * Создаёт или обновляет пользователя
 */
export async function upsertUser(user: {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  birth_date?: string;
}) {
  const { data, error } = await supabase
    .from('users')
    .upsert(
      {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        birth_date: user.birth_date,
      },
      {
        onConflict: 'id',
      }
    )
    .select()
    .single();

  if (error) {
    console.error('Error upserting user:', error);
    throw error;
  }

  return data;
}