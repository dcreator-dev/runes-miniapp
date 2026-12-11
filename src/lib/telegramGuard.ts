/**
 * Вне Telegram клиент отдаёт SDK 6.0, где HapticFeedback ещё нет.
 * Глушимunsupported-вызовы до того, как они дойдут до SDK и наспамлят warn в консоль.
 * Внутри Telegram (версия ≥ 6.1) ничего не меняется — хаптика работает.
 */
const wa = (window as unknown as { Telegram?: { WebApp?: any } }).Telegram?.WebApp;

if (wa && typeof wa.isVersionAtLeast === 'function' && !wa.isVersionAtLeast('6.1')) {
  const noop = () => {};
  if (wa.HapticFeedback) {
    wa.HapticFeedback.impactOccurred = noop;
    wa.HapticFeedback.notificationOccurred = noop;
    wa.HapticFeedback.selectionChanged = noop;
  }
}

export {};