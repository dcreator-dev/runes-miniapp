import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { History as HistoryIcon, Sparkles, User, Clock, ChevronDown, X } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { supabase } from '../lib/supabase';

interface DivinationRecord {
  id: string;
  question: string;
  sphere: string;
  spread_count: number;
  result: {
    runes: Array<{
      id: number;
      name: string;
      symbol: string;
      reversed: boolean;
      position: string;
      meaning: string;
    }>;
  };
  created_at: string;
}

interface HistoryProps {
  userId: string;
}

const SPHERE_LABELS: Record<string, string> = {
  general: 'Общее',
  love: 'Любовь',
  career: 'Карьера',
  health: 'Здоровье',
};

const SPHERE_EMOJIS: Record<string, string> = {
  general: '✨',
  love: '💗',
  career: '💼',
  health: '💚',
};

export const History: React.FC<HistoryProps> = ({ userId }) => {
  const platform = usePlatform();
  const [divinations, setDivinations] = useState<DivinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDivination, setSelectedDivination] = useState<DivinationRecord | null>(null);

  // Загружаем историю при монтировании
  useEffect(() => {
    loadHistory();
  }, [userId]);

  const loadHistory = async () => {
    setLoading(true);
    console.log('📚 Загружаем историю для пользователя:', userId);

    try {
      const { data, error } = await supabase
        .from('divinations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('❌ Ошибка загрузки истории:', error);
      } else {
        console.log('📚 Загружено раскладов:', data?.length || 0);
        setDivinations(data || []);
      }
    } catch (err) {
      console.error('❌ Исключение при загрузке:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="px-4 pt-4 pb-28 min-h-screen">
      {/* Заголовок */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="flex items-center gap-2 mb-2">
          <HistoryIcon size={20} style={{ color: 'var(--accent)' }} />
          <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>
            Руны Футарка
          </span>
        </div>
        <h1 className="text-3xl font-bold gradient-text mb-2">
          История
        </h1>
        <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
          Ваши прошлые расклады и архетипы
        </p>
      </motion.div>

      {/* Загрузка */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-4xl rune-symbol mb-4 animate-pulse">ᛟ</div>
            <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
              Загружаем историю...
            </p>
          </div>
        </div>
      )}

      {/* Пустое состояние */}
      {!loading && divinations.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 text-center"
        >
          <div 
            className="w-20 h-20 rounded-full mx-auto mb-5 flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))',
              border: '1px solid rgba(212, 165, 116, 0.2)'
            }}
          >
            <HistoryIcon size={32} style={{ color: 'var(--accent)' }} />
          </div>
          
          <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--tg-theme-text-color)' }}>
            История пока пуста
          </h3>
          <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--tg-theme-hint-color)' }}>
            Здесь будут сохраняться ваши расклады. Сделайте первый бросок рун на вкладке "Гадание"!
          </p>

          {/* Превью функций */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 glass-card p-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(212, 165, 116, 0.15)' }}
              >
                <Sparkles size={18} style={{ color: 'var(--accent)' }} />
              </div>
              <div className="text-left flex-1">
                <div className="text-sm font-medium" style={{ color: 'var(--tg-theme-text-color)' }}>
                  Гадания
                </div>
                <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>
                  Все ваши расклады с вопросами и ответами
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 glass-card p-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(107, 78, 155, 0.15)' }}
              >
                <User size={18} style={{ color: 'var(--mystic-purple)' }} />
              </div>
              <div className="text-left flex-1">
                <div className="text-sm font-medium" style={{ color: 'var(--tg-theme-text-color)' }}>
                  Архетипы
                </div>
                <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>
                  История рассчитанных архетипов (скоро)
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Список раскладов */}
      {!loading && divinations.length > 0 && (
        <div className="space-y-3">
          {divinations.map((divination, index) => (
            <motion.div
              key={divination.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-4 cursor-pointer transition-all hover:scale-[1.02]"
              onClick={() => {
                setSelectedDivination(divination);
                platform.hapticFeedback('light');
              }}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{SPHERE_EMOJIS[divination.sphere] || '✨'}</span>
                  <div>
                    <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>
                      {SPHERE_LABELS[divination.sphere] || 'Общее'}
                    </div>
                    <div className="text-[10px] mt-0.5" style={{ color: 'var(--tg-theme-hint-color)' }}>
                      {divination.spread_count} {divination.spread_count === 1 ? 'руна' : divination.spread_count < 5 ? 'руны' : 'рун'}
                    </div>
                  </div>
                </div>
                <ChevronDown size={16} style={{ color: 'var(--tg-theme-hint-color)' }} />
              </div>

              <p className="text-sm mb-2 line-clamp-2" style={{ color: 'var(--tg-theme-text-color)' }}>
                {divination.question}
              </p>

              <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--tg-theme-hint-color)' }}>
                <Clock size={10} />
                {formatDate(divination.created_at)}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Модалка с деталями расклада */}
      <AnimatePresence>
        {selectedDivination && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDivination(null)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed inset-x-4 bottom-20 z-50 max-h-[70vh] overflow-y-auto"
            >
              <div 
                className="rounded-3xl overflow-hidden p-6"
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 30, 40, 0.98), rgba(20, 20, 28, 0.98))',
                  backdropFilter: 'blur(30px)',
                  border: '1px solid rgba(212, 165, 116, 0.2)',
                  boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
                }}
              >
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <div className="text-xs uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--accent)' }}>
                      {SPHERE_LABELS[selectedDivination.sphere] || 'Общее'}
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--tg-theme-hint-color)' }}>
                      {formatDate(selectedDivination.created_at)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedDivination(null);
                      platform.hapticFeedback('light');
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(255, 255, 255, 0.05)' }}
                  >
                    <X size={18} style={{ color: 'var(--tg-theme-hint-color)' }} />
                  </button>
                </div>

                {/* Вопрос */}
                <div className="mb-5 p-4 rounded-xl" style={{ background: 'rgba(255, 255, 255, 0.03)' }}>
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--tg-theme-hint-color)' }}>
                    Ваш вопрос
                  </div>
                  <p className="text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>
                    {selectedDivination.question}
                  </p>
                </div>

                {/* Руны */}
                <div className="space-y-3">
                  <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>
                    Выпавшие руны
                  </div>
                  {selectedDivination.result.runes.map((rune, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-xl"
                      style={{
                        background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.08), rgba(107, 78, 155, 0.05))',
                        border: '1px solid rgba(212, 165, 116, 0.2)'
                      }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--tg-theme-hint-color)' }}>
                            {rune.position}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-2xl rune-symbol">{rune.symbol}</span>
                            <span className="text-sm font-bold" style={{ color: 'var(--tg-theme-text-color)' }}>
                              {rune.name}
                              {rune.reversed && <span className="text-xs font-normal ml-2 opacity-60">↻</span>}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.85 }}>
                        {rune.meaning}
                      </p>
                      {rune.reversed && (
                        <div className="text-[10px] uppercase tracking-wider font-medium mt-2" style={{ color: 'var(--accent)' }}>
                          Перевёрнутое положение
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};