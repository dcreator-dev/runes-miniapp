import WebApp from '@twa-dev/sdk';
import { PlatformAdapter, User } from './PlatformAdapter';

export class TelegramAdapter implements PlatformAdapter {
  getUser(): User | null {
    const initData = WebApp.initDataUnsafe;
    if (!initData.user) return null;
    
    return {
      id: initData.user.id,
      firstName: initData.user.first_name,
      lastName: initData.user.last_name,
      username: initData.user.username,
    };
  }

  showAlert(message: string): void {
    WebApp.showAlert(message);
  }

	hapticFeedback(type: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void {
	  // Проверяем поддержку перед вызовом
	  if (WebApp.HapticFeedback) {
		WebApp.HapticFeedback.impactOccurred(type);
	  } else {
		console.warn('HapticFeedback not supported, falling back to vibrate');
		// Фоллбэк для старых версий Telegram
		if (navigator.vibrate) {
		  const durations = { light: 10, medium: 20, heavy: 40, rigid: 50, soft: 15 };
		  navigator.vibrate(durations[type]);
		}
	  }
	}

  setMainButton(text: string, onClick: () => void): void {
    WebApp.MainButton.setText(text);
    WebApp.MainButton.onClick(onClick);
    WebApp.MainButton.show();
  }

  hideMainButton(): void {
    WebApp.MainButton.hide();
  }

  showMainButton(): void {
    WebApp.MainButton.show();
  }

  setBackButton(onClick: () => void): void {
    WebApp.BackButton.onClick(onClick);
    WebApp.BackButton.show();
  }

  hideBackButton(): void {
    WebApp.BackButton.hide();
  }

  showBackButton(): void {
    WebApp.BackButton.show();
  }

  openLink(url: string): void {
    WebApp.openLink(url);
  }

  close(): void {
    WebApp.close();
  }

  ready(): void {
    WebApp.ready();
  }

  expand(): void {
    WebApp.expand();
  }
}