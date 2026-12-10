import { PlatformAdapter } from './PlatformAdapter';
import { TelegramAdapter } from './TelegramAdapter';
import { MaxAdapter } from './MaxAdapter';

export function createAdapter(): PlatformAdapter {
  const platform = import.meta.env.VITE_PLATFORM || 'telegram';
  
  switch (platform) {
    case 'max':
      return new MaxAdapter();
    case 'telegram':
    default:
      return new TelegramAdapter();
  }
}

export type { PlatformAdapter, User } from './PlatformAdapter';