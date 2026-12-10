export interface User {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  birthDate?: string;
}

export interface PlatformAdapter {
  // Получение данных пользователя
  getUser(): User | null;
  
  // UI методы
  showAlert(message: string): void;
  hapticFeedback(type: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
  
  // MainButton (нижняя кнопка Telegram)
  setMainButton(text: string, onClick: () => void): void;
  hideMainButton(): void;
  showMainButton(): void;
  
  // BackButton
  setBackButton(onClick: () => void): void;
  hideBackButton(): void;
  showBackButton(): void;
  
  // Навигация
  openLink(url: string): void;
  close(): void;
  
  // Инициализация
  ready(): void;
  expand(): void;
}