import { createContext, useContext } from 'react';
import { PlatformAdapter } from '../adapters/PlatformAdapter';

// Создаём контекст с начальным значением null
export const PlatformContext = createContext<PlatformAdapter | null>(null);

// Кастомный хук для удобного доступа к адаптеру
export function usePlatform(): PlatformAdapter {
  const adapter = useContext(PlatformContext);
  
  if (!adapter) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  
  return adapter;
}