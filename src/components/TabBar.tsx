import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, User, BookOpen, History } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';

interface TabBarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: 'divination', label: 'Гадание', icon: Sparkles },
  { id: 'archetype', label: 'Архетип', icon: User },
  { id: 'runes', label: 'Руны', icon: BookOpen },
  { id: 'history', label: 'История', icon: History },
];

export const TabBar: React.FC<TabBarProps> = ({ activeTab, onTabChange }) => {
  const platform = usePlatform();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
      <div 
        className="mx-3 mb-3 rounded-2xl overflow-hidden"
        style={{ 
          background: 'rgba(20, 20, 28, 0.7)',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}
      >
        <div className="flex justify-around items-center h-16 px-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => {
                  platform.hapticFeedback('light');
                  onTabChange(tab.id);
                }}
                className="flex flex-col items-center justify-center flex-1 h-full relative py-2"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabBg"
                    className="absolute inset-1 rounded-xl"
                    style={{
                      background: 'linear-gradient(135deg, rgba(212, 165, 116, 0.15), rgba(107, 78, 155, 0.1))',
                      border: '1px solid rgba(212, 165, 116, 0.2)'
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <div className="relative z-10 flex flex-col items-center">
                  <Icon 
                    size={22} 
                    strokeWidth={isActive ? 2.5 : 1.8}
                    style={{ color: isActive ? 'var(--accent)' : 'var(--tg-theme-hint-color)' }}
                    className="mb-1 transition-colors"
                  />
                  <span 
                    className="text-[10px] font-medium transition-colors"
                    style={{ color: isActive ? 'var(--accent)' : 'var(--tg-theme-hint-color)' }}
                  >
                    {tab.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};