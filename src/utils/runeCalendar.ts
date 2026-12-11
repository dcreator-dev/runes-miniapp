export interface RuneRow {
  id: number;
  name: string;
  symbol: string;
  period_start: string | null;
  period_end: string | null;
  hour_start: number | null;
}

export interface RunePair {
  period: RuneRow;
  hour: RuneRow;
}

/** MM-DD из значения <input type="date"> — без Date(), чтобы не ловить часовые пояса */
export const mdOf = (dateInput: string): string => dateInput.slice(5);

/** Полуоткрытый интервал [start, end); переход через Новый год — через OR */
export function inPeriod(md: string, r: RuneRow): boolean {
  if (!r.period_start || !r.period_end) return false;
  const s = r.period_start;
  const e = r.period_end;
  return s <= e ? md >= s && md < e : md >= s || md < e;
}

export function findPeriod(runes: RuneRow[], md: string): RuneRow | undefined {
  return runes.find((r) => inPeriod(md, r));
}

export function findHour(runes: RuneRow[], hour: number): RuneRow | undefined {
  return runes.find((r) => r.hour_start === hour);
}

export function resolvePair(runes: RuneRow[], dateInput: string, timeInput: string): RunePair | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput) || !/^\d{2}:\d{2}$/.test(timeInput)) return null;
  const period = findPeriod(runes, mdOf(dateInput));
  const hour = findHour(runes, Number(timeInput.slice(0, 2)));
  return period && hour ? { period, hour } : null;
}

/** Часы книги: 22:00 = Отал (id 24), 23:00 = Дагаз (id 23) */
export const EXPECTED_HOUR: Record<number, number> = {
  1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10, 12: 11, 13: 12,
  14: 13, 15: 14, 16: 15, 17: 16, 18: 17, 19: 18, 20: 19, 21: 20, 22: 21, 24: 22, 23: 23,
};

export const CONTROL_LIK = { period: 6, hour: 21, title: 'Отражённая В Тихой Воде' };