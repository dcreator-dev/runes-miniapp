import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PlatformContext } from './hooks/usePlatform';
import { createAdapter } from './adapters';
import { TabBar } from './components/TabBar';
import { Divination } from './pages/Divination';
import { Archetype } from './pages/Archetype';
import { Runes } from './pages/Runes';
import { History } from './pages/History';
import { SelfTest } from './pages/SelfTest';
import { useAuth } from './hooks/useAuth';

function AppContent() {
  const [activeTab, setActiveTab] = useState('divination');
  const [faceRequest, setFaceRequest] = useState<{ period: number; hour: number } | null>(null);
  const { userId, loading } = useAuth();
  const selfTest = useMemo(() => new URLSearchParams(window.location.search).has('selftest'), []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl rune-symbol mb-4 animate-pulse">ᚠ</div>
          <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-4xl rune-symbol mb-4">ᚦ</div>
          <p className="text-lg mb-4" style={{ color: 'var(--tg-theme-text-color)' }}>Не удалось авторизоваться</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-xl font-medium"
            style={{ background: 'var(--tg-theme-button-color)', color: 'var(--tg-theme-button-text-color)' }}
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  if (selfTest) return <SelfTest userId={userId} />;

  const openFace = (period: number, hour: number) => {
    setFaceRequest({ period, hour });
    setActiveTab('archetype');
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'divination':
        return <Divination userId={userId} />;
      case 'archetype':
        return (
          <Archetype
            key={faceRequest ? `face-${faceRequest.period}-${faceRequest.hour}` : 'mine'}
            userId={userId}
            initial={faceRequest}
          />
        );
      case 'runes':
        return <Runes onOpenFace={openFace} />;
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
          key={activeTab + (activeTab === 'archetype' && faceRequest ? `-${faceRequest.period}-${faceRequest.hour}` : '')}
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