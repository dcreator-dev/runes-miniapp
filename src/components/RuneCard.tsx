import React from 'react';
import { motion } from 'framer-motion';
import { Rune } from '../utils/runes';

interface RuneCardProps {
  rune: Rune;
  reversed: boolean;
  position: string;
  index: number;
  flipped: boolean;
}

export const RuneCard: React.FC<RuneCardProps> = ({ 
  rune, 
  reversed, 
  position, 
  index,
  flipped 
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        delay: index * 0.2,
        duration: 0.6,
        type: 'spring',
        stiffness: 100
      }}
      className="flip-card w-full"
      style={{ height: '220px' }}
    >
      {/* Внутренний контейнер, который вращается в 3D */}
      <div className={`flip-card-inner ${flipped ? 'flipped' : ''}`}>
        
        {/* ЛИЦЕВАЯ СТОРОНА (Рубашка карты) */}
        <div className="flip-card-face">
          <div 
            className="w-full h-full rounded-2xl flex items-center justify-center relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(30, 30, 40, 0.9), rgba(20, 20, 28, 0.9))',
              border: '1px solid rgba(212, 165, 116, 0.2)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
            }}
          >
            {/* Декоративные круги */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-4 left-4 w-16 h-16 border border-amber-500/30 rounded-full" />
              <div className="absolute bottom-4 right-4 w-20 h-20 border border-amber-500/30 rounded-full" />
            </div>
            
            <div className="text-center z-10">
              <div className="text-5xl rune-symbol mb-2">?</div>
              <div className="text-xs text-amber-200/60 font-medium tracking-wider uppercase">
                {position}
              </div>
            </div>
          </div>
        </div>

        {/* ОБРАТНАЯ СТОРОНА (Сама руна) */}
        <div className="flip-card-face flip-card-back">
          <div 
            className="w-full h-full rounded-2xl p-5 flex flex-col relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.08), rgba(107, 78, 155, 0.05))',
              border: '1px solid rgba(212, 165, 116, 0.3)',
              boxShadow: '0 8px 32px rgba(212, 165, 116, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
            }}
          >
            {/* Свечение */}
            <div 
              className="absolute inset-0 opacity-30"
              style={{
                background: 'radial-gradient(circle at center, rgba(212, 165, 116, 0.2), transparent 70%)'
              }}
            />

            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-medium mb-1" style={{ color: 'var(--tg-theme-hint-color)' }}>
                    {position}
                  </div>
                  <h3 className="text-lg font-bold" style={{ color: 'var(--tg-theme-text-color)' }}>
                    {rune.name}
                    {reversed && <span className="text-xs font-normal ml-2 opacity-60">↻</span>}
                  </h3>
                </div>
                <div 
                  className={`text-5xl rune-symbol transition-transform duration-500 ${reversed ? 'rotate-180' : ''}`}
                >
                  {rune.symbol}
                </div>
              </div>

              <div className="flex-1 flex items-center">
                <p 
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--tg-theme-text-color)', opacity: 0.85 }}
                >
                  {reversed ? rune.reversedMeaning : rune.meaning}
                </p>
              </div>

              {reversed && (
                <div 
                  className="text-[10px] uppercase tracking-wider font-medium mt-2"
                  style={{ color: 'var(--accent)' }}
                >
                  Перевёрнутое положение
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};