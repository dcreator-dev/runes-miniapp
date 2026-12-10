import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RotateCcw, Share2, AlertCircle } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { getRandomRunes, isReversed, Rune } from '../utils/runes';
import { RuneCard } from '../components/RuneCard';
import { DiceAnimation } from '../components/DiceAnimation';
import { supabase } from '../lib/supabase';  // ← НОВОЕ: импорт клиента Supabase

// ← НОВОЕ: интерфейс пропсов компонента
interface DivinationProps {
  userId: string;
}

interface DivinationResult {
  question: string;
  sphere: string;
  runes: Array<{ rune: Rune; reversed: boolean; position: string }>;
  timestamp: number;
}

const SPHERES = [
  { id: 'general', label: 'Общее', emoji: '✨' },
  { id: 'love', label: 'Любовь', emoji: '💗' },
  { id: 'career', label: 'Карьера', emoji: '💼' },
  { id: 'health', label: 'Здоровье', emoji: '💚' },
];

const POSITION_LABELS: Record<number, string[]> = {
  1: ['Ответ'],
  3: ['Прошлое', 'Настоящее', 'Будущее'],
  5: ['Прошлое', 'Настоящее', 'Совет', 'Препятствие', 'Итог'],
};

// ← НОВОЕ: добавили userId в параметры
export const Divination: React.FC<DivinationProps> = ({ userId }) => {
  const platform = usePlatform();
  
  const [question, setQuestion] = useState('');
  const [sphere, setSphere] = useState('general');
  const [spreadCount, setSpreadCount] = useState(3);
  const [result, setResult] = useState<DivinationResult | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
  const [questionError, setQuestionError] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);  // ← НОВОЕ: состояние сохранения
  
  const questionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (question.trim() && questionError) {
      setQuestionError(false);
    }
  }, [question, questionError]);

  const handleDivination = async () => {  // ← НОВОЕ: добавили async
    if (!question.trim()) {
      setQuestionError(true);
      setIsShaking(true);
      platform.hapticFeedback('rigid');
      questionRef.current?.focus();
      setTimeout(() => setIsShaking(false), 500);
      return;
    }

    platform.hapticFeedback('medium');
    setIsRevealing(true);
    setFlippedCards(new Set());
    setQuestionError(false);
    
    const runes = getRandomRunes(spreadCount);
    const positions = POSITION_LABELS[spreadCount];
    const runesWithOrientation = runes.map((rune, i) => ({
      rune,
      reversed: isReversed(),
      position: positions[i] || `Руна ${i + 1}`
    }));

    setTimeout(() => {
      setResult({
        question,
        sphere,
        runes: runesWithOrientation,
        timestamp: Date.now()
      });
      setIsRevealing(false);
      platform.hapticFeedback('heavy');
      
      runesWithOrientation.forEach((_, i) => {
        setTimeout(() => {
          setFlippedCards(prev => new Set([...prev, i]));
          platform.hapticFeedback('light');
        }, 300 + i * 400);
      });

      // ← НОВОЕ: сохраняем расклад в БД
      saveDivination(runesWithOrientation);
    }, 2000);
  };

  // ← НОВОЕ: функция сохранения в Supabase
  const saveDivination = async (runesWithOrientation: Array<{ rune: Rune; reversed: boolean; position: string }>) => {
    setIsSaving(true);
    
    try {
      // Формируем данные для БД
      const divinationData = {
        user_id: userId,
        question: question,
        sphere: sphere,
        spread_count: spreadCount,
        result: {
          runes: runesWithOrientation.map(r => ({
            id: r.rune.id,
            name: r.rune.name,
            symbol: r.rune.symbol,
            reversed: r.reversed,
            position: r.position,
            meaning: r.reversed ? r.rune.reversedMeaning : r.rune.meaning,
          })),
        },
      };

      console.log('📝 Сохраняем расклад:', divinationData);

      const { data, error } = await supabase
        .from('divinations')
        .insert(divinationData)
        .select();

      if (error) {
        console.error('❌ Ошибка сохранения:', error);
      } else {
        console.log('✅ Расклад сохранён:', data);
      }
    } catch (err) {
      console.error('❌ Исключение при сохранении:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const reset = () => {
    setQuestion('');
    setResult(null);
    setFlippedCards(new Set());
    setQuestionError(false);
    platform.hapticFeedback('light');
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
          <Sparkles size={20} style={{ color: 'var(--accent)' }} />
          <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>
            Руны Футарка
          </span>
        </div>
        <h1 className="text-3xl font-bold gradient-text mb-2">
          Гадание
        </h1>
        <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
          Задайте вопрос и бросьте камни
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {isRevealing ? (
          <DiceAnimation key="dice" />
        ) : !result ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-5"
          >
            {/* Поле вопроса с валидацией */}
            <motion.div
              animate={isShaking ? { x: [0, -8, 8, -6, 6, -4, 4, 0] } : {}}
              transition={{ duration: 0.5 }}
            >
              <div 
                className="glass-card p-5 transition-all duration-300"
                style={{
                  borderColor: questionError ? 'rgba(239, 68, 68, 0.5)' : undefined,
                  boxShadow: questionError ? '0 0 0 3px rgba(239, 68, 68, 0.15)' : undefined
                }}
              >
                <label className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: questionError ? '#ef4444' : 'var(--tg-theme-hint-color)' }}>
                  {questionError && <AlertCircle size={14} />}
                  Ваш вопрос
                </label>
                <textarea
                  ref={questionRef}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="О чём спросить руны?"
                  className="w-full bg-transparent text-base resize-none focus:outline-none placeholder:opacity-40"
                  style={{ color: 'var(--tg-theme-text-color)', minHeight: '80px' }}
                  rows={3}
                />
                
                <AnimatePresence>
                  {questionError && (
                    <motion.p
                      initial={{ opacity: 0, y: -5, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -5, height: 0 }}
                      className="text-xs mt-2 flex items-center gap-1.5"
                      style={{ color: '#ef4444' }}
                    >
                      <AlertCircle size={12} />
                      Руны не ответят, пока вы не зададите вопрос
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Сферы */}
            <div>
              <label className="block text-xs uppercase tracking-wider font-medium mb-3 px-1" style={{ color: 'var(--tg-theme-hint-color)' }}>
                Сфера вопроса
              </label>
              <div className="grid grid-cols-4 gap-2">
                {SPHERES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSphere(s.id);
                      platform.hapticFeedback('light');
                    }}
                    className="glass-card py-3 px-2 text-center transition-all"
                    style={{
                      background: sphere === s.id 
                        ? 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))'
                        : undefined,
                      borderColor: sphere === s.id ? 'rgba(212, 165, 116, 0.4)' : undefined
                    }}
                  >
                    <div className="text-xl mb-1">{s.emoji}</div>
                    <div 
                      className="text-xs font-medium"
                      style={{ color: sphere === s.id ? 'var(--accent)' : 'var(--tg-theme-text-color)' }}
                    >
                      {s.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Количество рун */}
            <div>
              <label className="block text-xs uppercase tracking-wider font-medium mb-3 px-1" style={{ color: 'var(--tg-theme-hint-color)' }}>
                Количество рун
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[1, 3, 5].map((count) => (
                  <button
                    key={count}
                    onClick={() => {
                      setSpreadCount(count);
                      platform.hapticFeedback('light');
                    }}
                    className="glass-card py-4 text-center transition-all"
                    style={{
                      background: spreadCount === count 
                        ? 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))'
                        : undefined,
                      borderColor: spreadCount === count ? 'rgba(212, 165, 116, 0.4)' : undefined
                    }}
                  >
                    <div 
                      className="text-2xl font-bold mb-1"
                      style={{ color: spreadCount === count ? 'var(--accent)' : 'var(--tg-theme-text-color)' }}
                    >
                      {count}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--tg-theme-hint-color)' }}>
                      {count === 1 ? 'Ответ' : count === 3 ? 'Три руны' : 'Пять рун'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Кнопка броска */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleDivination}
              disabled={isSaving}
              className="w-full py-5 rounded-2xl font-semibold text-base relative overflow-hidden group disabled:opacity-70"
              style={{
                background: 'linear-gradient(135deg, var(--accent), #b8864f)',
                color: 'var(--tg-theme-button-text-color)',
                boxShadow: '0 8px 24px rgba(212, 165, 116, 0.3)'
              }}
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isSaving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Сохраняем...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Бросить руны
                  </>
                )}
              </span>
            </motion.button>

            <p className="text-[11px] text-center px-4 leading-relaxed" style={{ color: 'var(--tg-theme-hint-color)' }}>
              Камни выбираются криптографическим генератором случайных чисел, без повторов. Прямое или перевёрнутое положение — 50 на 50.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-5"
          >
            {/* Вопрос */}
            <div className="glass-card p-4">
              <div className="text-[10px] uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--tg-theme-hint-color)' }}>
                Ваш вопрос
              </div>
              <p className="text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>
                {result.question}
              </p>
            </div>

            {/* Карточки рун */}
            <div className="space-y-3">
              {result.runes.map((item, index) => (
                <RuneCard
                  key={index}
                  rune={item.rune}
                  reversed={item.reversed}
                  position={item.position}
                  index={index}
                  flipped={flippedCards.has(index)}
                />
              ))}
            </div>

            {/* Кнопки действий */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => platform.showAlert('Функция шеринга скоро будет доступна')}
                className="glass-card py-4 flex items-center justify-center gap-2 font-medium text-sm"
                style={{ color: 'var(--tg-theme-text-color)' }}
              >
                <Share2 size={16} />
                Поделиться
              </button>
              <button
                onClick={reset}
                className="py-4 rounded-2xl flex items-center justify-center gap-2 font-medium text-sm"
                style={{
                  background: 'linear-gradient(135deg, var(--accent), #b8864f)',
                  color: 'var(--tg-theme-button-text-color)'
                }}
              >
                <RotateCcw size={16} />
                Новый расклад
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};