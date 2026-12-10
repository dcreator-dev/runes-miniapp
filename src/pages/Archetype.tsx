import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Calendar, Clock, Info, X } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';

export const Archetype: React.FC = () => {
  const platform = usePlatform();
  
  // Состояние формы
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [hourMode, setHourMode] = useState<'now' | 'custom'>('now');
  const [customHourDate, setCustomHourDate] = useState('');
  const [customHourTime, setCustomHourTime] = useState('');
  
  // Состояние результата
  const [result, setResult] = useState<any>(null);
  const [showInfo, setShowInfo] = useState(false);

  // При монтировании пытаемся получить дату рождения из Telegram
  useEffect(() => {
    const user = platform.getUser();
    // Пока Telegram не отдаёт birthDate, но когда подключим бэкенд — подставим
    if (user?.birthDate) {
      setBirthDate(user.birthDate);
    }
  }, [platform]);

  const handleCalculate = () => {
    if (!birthDate) {
      platform.showAlert('Укажите дату рождения');
      platform.hapticFeedback('rigid');
      return;
    }

    platform.hapticFeedback('medium');
    
    // TODO: Реальная логика будет на Этапе 3 (576 архетипов)
    // Пока показываем красивый placeholder
    setResult({
      periodRune: { symbol: 'ᚠ', name: 'Феху', meaning: 'Богатство и достаток' },
      hourRune: birthTime 
        ? { symbol: 'ᚢ', name: 'Уруз', meaning: 'Сила и энергия' } 
        : null,
      archetype: {
        title: 'Хранитель Изобилия',
        description: 'Ваш архетип сочетает энергию материального процветания с жизненной силой. Вы способны притягивать ресурсы и превращать идеи в реальность.',
        keywords: ['Изобилие', 'Сила', 'Ресурсы', 'Творчество']
      }
    });
  };

  const reset = () => {
    setResult(null);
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
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <User size={20} style={{ color: 'var(--accent)' }} />
            <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>
              Руны Футарка
            </span>
          </div>
          <button
            onClick={() => {
              setShowInfo(true);
              platform.hapticFeedback('light');
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255, 255, 255, 0.05)' }}
          >
            <Info size={16} style={{ color: 'var(--tg-theme-hint-color)' }} />
          </button>
        </div>
        <h1 className="text-3xl font-bold gradient-text mb-2">
          Ваш архетип
        </h1>
        <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
          Руна периода и руна часа рождения
        </p>
      </motion.div>

      {!result ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Дата рождения */}
          <div className="glass-card p-5">
            <label className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: 'var(--tg-theme-hint-color)' }}>
              <Calendar size={14} />
              Дата рождения
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className="w-full bg-transparent text-lg font-medium focus:outline-none py-2"
              style={{ color: 'var(--tg-theme-text-color)' }}
            />
          </div>

          {/* Время рождения */}
          <div className="glass-card p-5">
            <label className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: 'var(--tg-theme-hint-color)' }}>
              <Clock size={14} />
              Время рождения
            </label>
            <input
              type="time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="w-full bg-transparent text-lg font-medium focus:outline-none py-2"
              style={{ color: 'var(--tg-theme-text-color)' }}
            />
            <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--tg-theme-hint-color)' }}>
              Если время неизвестно — оставьте пустым. Покажу архетип только по руне периода.
            </p>
          </div>

          {/* Энергия часа */}
          <div className="glass-card p-5">
            <label className="text-xs uppercase tracking-wider font-medium mb-3 block" style={{ color: 'var(--tg-theme-hint-color)' }}>
              Энергия часа — на какой момент?
            </label>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                onClick={() => {
                  setHourMode('now');
                  platform.hapticFeedback('light');
                }}
                className="py-3 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: hourMode === 'now' 
                    ? 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))'
                    : 'rgba(255, 255, 255, 0.03)',
                  color: hourMode === 'now' ? 'var(--accent)' : 'var(--tg-theme-text-color)',
                  border: hourMode === 'now' ? '1px solid rgba(212, 165, 116, 0.3)' : '1px solid transparent'
                }}
              >
                Сейчас
              </button>
              <button
                onClick={() => {
                  setHourMode('custom');
                  platform.hapticFeedback('light');
                }}
                className="py-3 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: hourMode === 'custom' 
                    ? 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))'
                    : 'rgba(255, 255, 255, 0.03)',
                  color: hourMode === 'custom' ? 'var(--accent)' : 'var(--tg-theme-text-color)',
                  border: hourMode === 'custom' ? '1px solid rgba(212, 165, 116, 0.3)' : '1px solid transparent'
                }}
              >
                Выбрать дату и время
              </button>
            </div>

            {hourMode === 'custom' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3"
              >
                <input
                  type="date"
                  value={customHourDate}
                  onChange={(e) => setCustomHourDate(e.target.value)}
                  className="w-full bg-transparent text-sm focus:outline-none py-2 border-b"
                  style={{ color: 'var(--tg-theme-text-color)', borderColor: 'var(--card-border)' }}
                  placeholder="Дата"
                />
                <input
                  type="time"
                  value={customHourTime}
                  onChange={(e) => setCustomHourTime(e.target.value)}
                  className="w-full bg-transparent text-sm focus:outline-none py-2 border-b"
                  style={{ color: 'var(--tg-theme-text-color)', borderColor: 'var(--card-border)' }}
                  placeholder="Время"
                />
              </motion.div>
            )}
          </div>

          {/* Кнопка расчёта */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleCalculate}
            className="w-full py-5 rounded-2xl font-semibold text-base"
            style={{
              background: 'linear-gradient(135deg, var(--accent), #b8864f)',
              color: 'var(--tg-theme-button-text-color)',
              boxShadow: '0 8px 24px rgba(212, 165, 116, 0.3)'
            }}
          >
            Узнать архетип
          </motion.button>

          {/* Информационный блок */}
          <div 
            className="glass-card p-4"
            style={{
              background: 'linear-gradient(135deg, rgba(107, 78, 155, 0.08), rgba(212, 165, 116, 0.05))'
            }}
          >
            <p className="text-xs leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.8 }}>
              Год делится на 24 периода по рунам Футарка, а сутки — на 24 часа. Руна вашего периода рождения и руна часа вместе дают один из <span className="font-semibold" style={{ color: 'var(--accent)' }}>576 архетипов</span>.
            </p>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Ваши руны */}
          <div className="glass-card p-6">
            <div className="text-xs uppercase tracking-wider font-medium mb-4 text-center" style={{ color: 'var(--tg-theme-hint-color)' }}>
              Ваши руны
            </div>
            <div className="flex items-center justify-center gap-4">
              <div className="text-center">
                <div className="text-5xl rune-symbol mb-2">{result.periodRune.symbol}</div>
                <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>Период</div>
                <div className="text-sm font-medium mt-1">{result.periodRune.name}</div>
              </div>
              {result.hourRune && (
                <>
                  <div className="text-2xl rune-symbol opacity-50">+</div>
                  <div className="text-center">
                    <div className="text-5xl rune-symbol mb-2">{result.hourRune.symbol}</div>
                    <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>Час</div>
                    <div className="text-sm font-medium mt-1">{result.hourRune.name}</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Архетип */}
          <div 
            className="glass-card p-6"
            style={{
              background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.1), rgba(107, 78, 155, 0.08))',
              borderColor: 'rgba(212, 165, 116, 0.3)'
            }}
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--accent)' }}>
              Ваш архетип
            </div>
            <h2 className="text-2xl font-bold gradient-text mb-4">
              {result.archetype.title}
            </h2>
            <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.9 }}>
              {result.archetype.description}
            </p>
            <div className="flex flex-wrap gap-2">
              {result.archetype.keywords.map((kw: string, i: number) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full text-xs font-medium"
                  style={{
                    background: 'rgba(212, 165, 116, 0.15)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(212, 165, 116, 0.3)'
                  }}
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>

          {/* Кнопка сброса */}
          <button
            onClick={reset}
            className="w-full py-4 glass-card font-medium text-sm"
            style={{ color: 'var(--tg-theme-text-color)' }}
          >
            Рассчитать заново
          </button>
        </motion.div>
      )}

      {/* Info-модалка */}
      {showInfo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setShowInfo(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full glass-card rounded-t-3xl p-6"
            style={{
              background: 'linear-gradient(135deg, rgba(30, 30, 40, 0.98), rgba(20, 20, 28, 0.98))'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold gradient-text">Как это работает</h3>
              <button
                onClick={() => setShowInfo(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(255, 255, 255, 0.05)' }}
              >
                <X size={18} style={{ color: 'var(--tg-theme-hint-color)' }} />
              </button>
            </div>
            <div className="space-y-3 text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>
              <p>
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>Руна периода</span> — год делится на 24 периода по ~15 дней. Каждый период соответствует одной из 24 рун Футарка.
              </p>
              <p>
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>Руна часа</span> — сутки делятся на 24 часа, каждый под управлением своей руны.
              </p>
              <p>
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>Архетип</span> — комбинация двух рун даёт один из 576 уникальных архетипов, описывающих вашу суть.
              </p>
            </div>
            <button
              onClick={() => setShowInfo(false)}
              className="w-full mt-5 py-3 rounded-xl font-medium text-sm"
              style={{
                background: 'rgba(212, 165, 116, 0.15)',
                color: 'var(--accent)'
              }}
            >
              Понятно
            </button>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};