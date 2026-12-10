import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Search, X } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { RUNES, Rune } from '../utils/runes';

export const Runes: React.FC = () => {
  const platform = usePlatform();
  const [search, setSearch] = useState('');
  const [selectedRune, setSelectedRune] = useState<Rune | null>(null);

  // Фильтрация рун по поиску
  const filteredRunes = RUNES.filter(rune => 
    rune.name.toLowerCase().includes(search.toLowerCase()) ||
    rune.meaning.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="px-4 pt-4 pb-28 min-h-screen">
      {/* Заголовок */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="flex items-center gap-2 mb-2">
          <BookOpen size={20} style={{ color: 'var(--accent)' }} />
          <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>
            Руны Футарка
          </span>
        </div>
        <h1 className="text-3xl font-bold gradient-text mb-2">
          Справочник
        </h1>
        <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
          24 руны старшего Футарка
        </p>
      </motion.div>

      {/* Поиск */}
      <div className="glass-card p-3 mb-5 flex items-center gap-3">
        <Search size={18} style={{ color: 'var(--tg-theme-hint-color)' }} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по названию или значению..."
          className="flex-1 bg-transparent focus:outline-none text-sm"
          style={{ color: 'var(--tg-theme-text-color)' }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="w-6 h-6 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255, 255, 255, 0.1)' }}
          >
            <X size={14} style={{ color: 'var(--tg-theme-hint-color)' }} />
          </button>
        )}
      </div>

      {/* Сетка рун */}
      <div className="grid grid-cols-2 gap-3">
        {filteredRunes.map((rune, index) => (
          <motion.button
            key={rune.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setSelectedRune(rune);
              platform.hapticFeedback('light');
            }}
            className="glass-card p-4 text-left transition-all"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="text-4xl rune-symbol">{rune.symbol}</div>
              <div 
                className="text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(212, 165, 116, 0.1)', color: 'var(--accent)' }}
              >
                {rune.id}
              </div>
            </div>
            <h3 className="font-bold text-sm mb-1" style={{ color: 'var(--tg-theme-text-color)' }}>
              {rune.name}
            </h3>
            <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--tg-theme-hint-color)' }}>
              {rune.meaning}
            </p>
          </motion.button>
        ))}
      </div>

      {/* Пустой результат поиска */}
      {filteredRunes.length === 0 && (
        <div className="text-center py-12">
          <p style={{ color: 'var(--tg-theme-hint-color)' }}>Ничего не найдено</p>
        </div>
      )}

      {/* Модалка с деталями руны */}
      <AnimatePresence>
        {selectedRune && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedRune(null)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed inset-x-4 bottom-20 z-50"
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
                  <h2 className="text-2xl font-bold gradient-text">{selectedRune.name}</h2>
                  <button
                    onClick={() => {
                      setSelectedRune(null);
                      platform.hapticFeedback('light');
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(255, 255, 255, 0.05)' }}
                  >
                    <X size={18} style={{ color: 'var(--tg-theme-hint-color)' }} />
                  </button>
                </div>

                {/* Символ руны */}
                <div className="flex items-center justify-center mb-6">
                  <div 
                    className="w-32 h-32 rounded-2xl flex items-center justify-center"
                    style={{
                      background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))',
                      border: '1px solid rgba(212, 165, 116, 0.3)'
                    }}
                  >
                    <span className="text-7xl rune-symbol">{selectedRune.symbol}</span>
                  </div>
                </div>

                {/* Значения */}
                <div className="space-y-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--accent)' }}>
                      Прямое положение
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)' }}>
                      {selectedRune.meaning}
                    </p>
                  </div>

                  {selectedRune.reversedMeaning && (
                    <div>
                      <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--tg-theme-hint-color)' }}>
                        Перевёрнутое положение
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.8 }}>
                        {selectedRune.reversedMeaning}
                      </p>
                    </div>
                  )}

                  <div 
                    className="pt-4 mt-4"
                    style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}
                  >
                    <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--tg-theme-hint-color)' }}>
                      Номер в Футарке
                    </div>
                    <p className="text-lg font-bold" style={{ color: 'var(--accent)' }}>
                      {selectedRune.id} из 24
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};