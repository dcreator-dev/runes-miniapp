export type ElementId = 'fire' | 'earth' | 'air' | 'water';

export const ELEMENT_BY_SIGN: Record<string, ElementId> = {
  'Овен': 'fire', 'Лев': 'fire', 'Стрелец': 'fire',
  'Телец': 'earth', 'Дева': 'earth', 'Козерог': 'earth',
  'Близнецы': 'air', 'Весы': 'air', 'Водолей': 'air',
  'Рак': 'water', 'Скорпион': 'water', 'Рыбы': 'water',
};

export const ELEMENTS: { id: ElementId; label: string; color: string }[] = [
  { id: 'fire', label: 'Огонь', color: '#ff6b35' },
  { id: 'earth', label: 'Земля', color: '#8fbf6f' },
  { id: 'air', label: 'Воздух', color: '#7dd3fc' },
  { id: 'water', label: 'Вода', color: '#4f8ef7' },
];

export const elementOf = (sign: string | null): ElementId | null =>
  sign ? ELEMENT_BY_SIGN[sign] ?? null : null;

export const elementMeta = (id: ElementId | null) =>
  ELEMENTS.find((e) => e.id === id) ?? null;

const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export const formatMd = (md: string): string => {
  const [m, d] = md.split('-').map(Number);
  return `${d} ${MONTHS_GEN[(m || 1) - 1]}`;
};

export const formatPeriod = (s: string | null, e: string | null): string =>
  s && e ? `${formatMd(s)} – ${formatMd(e)}` : '—';

export const formatHour = (h: number | null): string =>
  h == null ? '—' : `${String(h).padStart(2, '0')}:00–${String(h).padStart(2, '0')}:59`;

export const DEC_LABEL: Record<number, string> = { 1: 'первая', 2: 'вторая', 3: 'третья' };

/** Порядок круга года: круг начинается с Феу (29 июня), Эйваз замыкает его через Новый год */
export const yearOrder = (md: string): number => {
  const n = Number(md.replace('-', ''));
  return n >= 629 ? n - 629 : n + 603;
};