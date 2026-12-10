import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { usePlatform } from './usePlatform';

export function useAuth() {
  const platform = usePlatform();
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      console.log('🔐 Начинаем авторизацию...');
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        console.log('🔐 Текущая сессия:', session);
        
        if (session) {
          console.log('🔐 User ID:', session.user.id);
          setUserId(session.user.id);
          
          // Проверяем есть ли пользователь в public.users
          const { data: existingUser } = await supabase
            .from('users')
            .select('id')
            .eq('id', session.user.id)
            .single();
          
          if (!existingUser) {
            console.log('🔐 Пользователя нет в public.users, создаём...');
            const tgUser = platform.getUser();
            
            const { error } = await supabase
              .from('users')
              .insert({
                id: session.user.id,
                telegram_id: tgUser?.id || null,
                first_name: tgUser?.firstName || 'Anonymous',
                last_name: tgUser?.lastName || null,
                username: tgUser?.username || null,
              });
            
            if (error) {
              console.error('❌ Failed to create user:', error);
            } else {
              console.log('✅ Пользователь создан в public.users');
            }
          }
        } else {
          console.log('🔐 Сессии нет, пробуем anonymous sign-in...');
          const { data, error } = await supabase.auth.signInAnonymously();
          
          if (error) {
            console.error('❌ Auth error:', error);
            setLoading(false);
            return;
          }
          
          console.log('🔐 Anonymous sign-in результат:', data);
          
          if (data.user) {
            console.log('🔐 Новый User ID:', data.user.id);
            setUserId(data.user.id);
            
            const tgUser = platform.getUser();
            console.log('🔐 Telegram user:', tgUser);
            
            const { error: insertError } = await supabase
              .from('users')
              .insert({
                id: data.user.id,
                telegram_id: tgUser?.id || null,
                first_name: tgUser?.firstName || 'Anonymous',
                last_name: tgUser?.lastName || null,
                username: tgUser?.username || null,
              });
            
            if (insertError) {
              console.error('❌ Failed to create user:', insertError);
            } else {
              console.log('✅ Пользователь создан в public.users');
            }
          }
        }
      } catch (error) {
        console.error('❌ Auth initialization error:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, [platform]);

  return { userId, loading };
}