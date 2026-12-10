import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PlatformContext } from './hooks/usePlatform';
import { createAdapter } from './adapters';
import { TabBar } from './components/TabBar';
import { Divination } from './pages/Divination';
import { Archetype } from './pages/Archetype';
import { Runes } from './pages/Runes';
import { History } from './pages/History';
import { useAuth } from './hooks/useAuth';

// ← НОВОЕ: внутренний компонент, который рендерится УЖЕ внутри Provider
function AppContent() {
  const [activeTab, setActiveTab] = useState('divination');
  const { userId, loading } = useAuth();

  useEffect(() => {
    // Здесь adapter уже доступен через PlatformContext
  }, []);

  // Экран загрузки
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl rune-symbol mb-4 animate-pulse">ᚠ</div>
          <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
            Загрузка...
          </p>
        </div>
      </div>
    );
  }

  // Экран ошибки авторизации
  if (!userId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-4xl rune-symbol mb-4">ᚦ</div>
          <p className="text-lg mb-4" style={{ color: 'var(--tg-theme-text-color)' }}>
            Не удалось авторизоваться
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-xl font-medium"
            style={{
              background: 'var(--tg-theme-button-color)',
              color: 'var(--tg-theme-button-text-color)',
            }}
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (activeTab) {
      case 'divination':
        return <Divination userId={userId} />;
      case 'archetype':
        return <Archetype userId={userId} />;
      case 'runes':
        return <Runes />;
      case 'history':
        return <History userId={userId} />;
      default:
        return <Divination userId={userId} />;
    }
  };

  return (
    <div className="min-h-screen safe-area-top">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}

// ← НОВОЕ: главный компонент только создаёт Provider
function App() {
  const [adapter] = useState(() => createAdapter());

  useEffect(() => {
    adapter.ready();
    adapter.expand();
  }, [adapter]);

  return (
    <PlatformContext.Provider value={adapter}>
      <AppContent />
    </PlatformContext.Provider>
  );
}

export default App;