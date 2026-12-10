import { PlatformAdapter, User } from './PlatformAdapter';

export class MaxAdapter implements PlatformAdapter {
  getUser(): User | null {
    // TODO: Реализовать после получения доступа к MAX SDK
    console.warn('MAX adapter: getUser not implemented yet');
    return null;
  }

  showAlert(message: string): void {
    // TODO: Реализовать через MAX SDK
    alert(message);
  }

  hapticFeedback(type: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void {
    // TODO: Реализовать через MAX SDK
    console.log('MAX haptic:', type);
  }

  setMainButton(text: string, onClick: () => void): void {
    // TODO: Реализовать через MAX SDK
    console.log('MAX main button:', text);
  }

  hideMainButton(): void {
    console.log('MAX hide main button');
  }

  showMainButton(): void {
    console.log('MAX show main button');
  }

  setBackButton(onClick: () => void): void {
    console.log('MAX back button set');
  }

  hideBackButton(): void {
    console.log('MAX hide back button');
  }

  showBackButton(): void {
    console.log('MAX show back button');
  }

  openLink(url: string): void {
    window.open(url, '_blank');
  }

  close(): void {
    window.close();
  }

  ready(): void {
    console.log('MAX adapter ready');
  }

  expand(): void {
    console.log('MAX adapter expand');
  }
}