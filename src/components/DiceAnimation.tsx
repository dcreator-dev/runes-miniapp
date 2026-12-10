import React from 'react';
import { motion } from 'framer-motion';

export const DiceAnimation: React.FC = () => {
  // 5 символов рун для анимации
  const stones = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ'];
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center py-16"
    >
      {/* Контейнер с вращающимися камнями */}
      <div className="relative w-64 h-64 mb-8">
        {stones.map((stone, i) => (
          <div
            key={i}
            className="dice-stone absolute top-1/2 left-1/2 w-14 h-14 rounded-xl flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.2), rgba(107, 78, 155, 0.15))',
              border: '1px solid rgba(212, 165, 116, 0.3)',
              boxShadow: '0 8px 24px rgba(212, 165, 116, 0.2)',
              marginLeft: '-28px',
              marginTop: '-28px'
            }}
          >
            <span className="text-2xl rune-symbol">{stone}</span>
          </div>
        ))}
        
        {/* Центральное свечение */}
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full glow-pulse"
          style={{
            background: 'radial-gradient(circle, rgba(212, 165, 116, 0.3), transparent 70%)'
          }}
        />
      </div>
      
      {/* Текст под анимацией */}
      <motion.div
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="text-center"
      >
        <div className="text-lg font-medium gradient-text mb-1">
          Руны выбирают себя...
        </div>
        <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>
          Сосредоточьтесь на своём вопросе
        </div>
      </motion.div>
    </motion.div>
  );
};