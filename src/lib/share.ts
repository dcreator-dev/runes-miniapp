export type ShareChannel = 'telegram' | 'native' | 'clipboard';

/** Шеринг результата: в Telegram — нативный диалог, вне — Web Share, иначе буфер. */
export async function shareText(text: string): Promise<ShareChannel> {
  const wa = (window as unknown as { Telegram?: { WebApp?: any } }).Telegram?.WebApp;
  const link = window.location.origin;

  if (wa?.initData && typeof wa.openTelegramLink === 'function') {
    const url =
      'https://t.me/share/url?url=' + encodeURIComponent(link) +
      '&text=' + encodeURIComponent(text);
    wa.openTelegramLink(url);
    return 'telegram';
  }

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text, url: link });
      return 'native';
    } catch {
      /* пользователь закрыл диалог — падаем в буфер */
    }
  }

  await navigator.clipboard.writeText(`${text}\n${link}`);
  return 'clipboard';
}

export const shareLabel: Record<ShareChannel, string> = {
  telegram: 'Отправлено в Telegram',
  native: 'Отправлено',
  clipboard: 'Скопировано в буфер',
};