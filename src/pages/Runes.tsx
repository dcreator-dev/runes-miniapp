import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen, Search, X, ArrowUpDown, Gem, Clock, CalendarDays, ChevronRight, AlertCircle,
} from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { supabase } from '../lib/supabase';
import {
  ELEMENTS, elementOf, elementMeta, formatPeriod, formatHour, DEC_LABEL, yearOrder, type ElementId,
} from '../lib/zodiac';

interface RuneRow {
  id: number; name: string; symbol: string; meaning: string; reversed_meaning: string | null;
  period_start: string | null; period_end: string | null; hour_start: number | null;
  zodiac_sign: string | null; zodiac_decan: number | null; decan_ruler: string | null;
}
interface FaceRef { period: number; hourId: number; hour: number; title: string; }
interface RunesProps { onOpenFace: (period: number, hour: number) => void; }
type SortMode = 'year' | 'hour' | 'name';

export const Runes: React.FC<RunesProps> = ({ onOpenFace }) => {
  const platform = usePlatform();
  const [runes, setRunes] = useState<RuneRow[]>([]);
  const [faces, setFaces] = useState<FaceRef[]>([]);
  const [decanStones, setDecanStones] = useState<Record<number, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [element, setElement] = useState<'all' | ElementId>('all');
  const [sort, setSort] = useState<SortMode>('year');
  const [drawer, setDrawer] = useState<RuneRow | null>(null);

  const load = async () => {
    setLoading(true); setError('');
    const [r, f] = await Promise.all([
      supabase.from('runes').select('*').order('id'),
      supabase.from('archetypes').select('rune_period_id,rune_hour_id,title,stones').limit(600),
    ]);
    if (r.error || f.error) {
      setError(r.error?.message ?? f.error?.message ?? 'Ошибка загрузки');
      setLoading(false);
      return;
    }
    const rs = (r.data ?? []) as RuneRow[];
    setRunes(rs);
    const hourById = new Map(rs.map((x) => [x.id, x.hour_start ?? 0]));
    const list: FaceRef[] = [];
    const stones: Record<number, string[]> = {};
    for (const row of (f.data ?? []) as any[]) {
      list.push({
        period: row.rune_period_id,
        hourId: row.rune_hour_id,
        hour: hourById.get(row.rune_hour_id) ?? 0,
        title: row.title,
      });
      const dec: string[] | undefined = row.stones?.decan;
      if (!stones[row.rune_period_id] && Array.isArray(dec) && dec.length) {
        stones[row.rune_period_id] = dec.map((s: string) => s.trim()).filter(Boolean);
      }
    }
    setFaces(list);
    setDecanStones(stones);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = runes.filter((r) => {
      const el = elementOf(r.zodiac_sign);
      if (element !== 'all' && el !== element) return false;
      if (!needle) return true;
      return [r.name, r.symbol, r.meaning, r.zodiac_sign ?? '', r.reversed_meaning ?? '']
        .join(' ').toLowerCase().includes(needle);
    });
    return list.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'ru');
      if (sort === 'hour') return (a.hour_start ?? 0) - (b.hour_start ?? 0);
      return yearOrder(a.period_start ?? '01-01') - yearOrder(b.period_start ?? '01-01');
    });
  }, [runes, q, element, sort]);

  const drawerFaces = useMemo(() => {
    if (!drawer) return [];
    return faces.filter((f) => f.period === drawer.id).sort((a, b) => a.hour - b.hour);
  }, [drawer, faces]);

  const openFace = (f: FaceRef) => {
    setDrawer(null);
    platform.hapticFeedback('light');
    onOpenFace(f.period, f.hourId);
  };

  return (
    <div className="px-4 pt-4 pb-28 min-h-screen">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <BookOpen size={20} style={{ color: 'var(--accent)' }} />
          <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>Книга Ликов</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <h1 className="text-3xl font-bold gradient-text">Атлас домов</h1>
          {!loading && !error && (
            <span className="text-xs px-2 py-1 rounded-full mb-1" style={{ background: 'rgba(212,165,116,0.12)', color: 'var(--accent)' }}>
              24 · 576
            </span>
          )}
        </div>
        <p className="text-sm mt-1" style={{ color: 'var(--tg-theme-hint-color)' }}>
          Двадцать четыре дома года: руна периода, час, декада и камни
        </p>
      </motion.div>

      {!loading && !error && (
        <div className="space-y-3 mb-4">
          <div className="flex gap-2">
            <div className="glass-card flex-1 flex items-center gap-2 px-3 py-2.5">
              <Search size={15} style={{ color: 'var(--tg-theme-hint-color)' }} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Руна, знак, значение…"
                className="w-full bg-transparent text-sm focus:outline-none placeholder:opacity-40"
                style={{ color: 'var(--tg-theme-text-color)' }}
              />
              {q && (
                <button onClick={() => setQ('')} aria-label="Очистить поиск">
                  <X size={14} style={{ color: 'var(--tg-theme-hint-color)' }} />
                </button>
              )}
            </div>
            <div className="glass-card flex items-center px-2">
              <ArrowUpDown size={14} style={{ color: 'var(--accent)' }} />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                aria-label="Сортировка"
                className="bg-transparent text-xs pl-1 pr-5 py-2.5 focus:outline-none"
                style={{ color: 'var(--tg-theme-text-color)' }}
              >
                <option value="year" style={{ background: '#14141c' }}>Круг года</option>
                <option value="hour" style={{ background: '#14141c' }}>По часу</option>
                <option value="name" style={{ background: '#14141c' }}>По имени</option>
              </select>
            </div>
          </div>

          <div className="h-scroll flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => { setElement('all'); platform.hapticFeedback('light'); }}
              className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium"
              style={{
                background: element === 'all' ? 'linear-gradient(135deg, rgba(212,165,116,0.2), rgba(107,78,155,0.15))' : 'rgba(255,255,255,0.05)',
                color: element === 'all' ? 'var(--accent)' : 'var(--tg-theme-text-color)',
                border: `1px solid ${element === 'all' ? 'rgba(212,165,116,0.45)' : 'rgba(255,255,255,0.08)'}`,
              }}
            >
              Все стихии
            </button>
            {ELEMENTS.map((el) => (
              <button
                key={el.id}
                onClick={() => { setElement(el.id); platform.hapticFeedback('light'); }}
                className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5"
                style={{
                  background: element === el.id ? `${el.color}22` : 'rgba(255,255,255,0.05)',
                  color: element === el.id ? el.color : 'var(--tg-theme-text-color)',
                  border: `1px solid ${element === el.id ? `${el.color}66` : 'rgba(255,255,255,0.08)'}`,
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ background: el.color }} />
                {el.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-28" style={{ animationDelay: `${i * 0.1}s` }} />)}
        </div>
      )}

      {!loading && error && (
        <div className="glass-card p-6 text-center" style={{ borderColor: 'rgba(239,68,68,0.4)' }}>
          <AlertCircle size={28} className="mx-auto mb-3" style={{ color: '#ef4444' }} />
          <p className="text-sm mb-4" style={{ color: '#ef4444' }}>{error}</p>
          <button onClick={load} className="px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: 'linear-gradient(135deg, var(--accent), #b8864f)', color: 'var(--tg-theme-button-text-color)' }}>
            Повторить
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="glass-card p-8 text-center">
          <Search size={28} className="mx-auto mb-3" style={{ color: 'var(--tg-theme-hint-color)' }} />
          <p className="text-sm mb-4" style={{ color: 'var(--tg-theme-text-color)' }}>Ни один дом не подошёл под этот вид</p>
          <button onClick={() => { setQ(''); setElement('all'); }} className="px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: 'rgba(125,211,252,0.12)', color: '#7dd3fc', border: '1px solid rgba(125,211,252,0.3)' }}>
            Сбросить фильтры
          </button>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((r, i) => {
            const el = elementMeta(elementOf(r.zodiac_sign));
            const stones = decanStones[r.id] ?? [];
            return (
              <motion.button
                key={r.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.35) }}
                onClick={() => { setDrawer(r); platform.hapticFeedback('light'); }}
                className="glass-card w-full p-4 text-left transition-all"
                style={{ borderColor: el ? `${el.color}33` : undefined }}
              >
                <div className="flex gap-3">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-3xl rune-symbol"
                    style={{
                      background: el ? `linear-gradient(140deg, ${el.color}26, rgba(107,78,155,0.12))` : 'rgba(212,165,116,0.12)',
                      border: `1px solid ${el ? `${el.color}55` : 'rgba(212,165,116,0.3)'}`,
                      color: el ? el.color : 'var(--accent)',
                    }}
                  >
                    {r.symbol}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold" style={{ color: 'var(--tg-theme-text-color)' }}>{r.name}</span>
                      {el && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: `${el.color}1e`, color: el.color }}>
                          {el.label}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] mt-1" style={{ color: 'var(--accent)' }}>
                      <CalendarDays size={11} /> {formatPeriod(r.period_start, r.period_end)}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--tg-theme-hint-color)' }}>
                      {r.zodiac_sign}, {DEC_LABEL[r.zodiac_decan ?? 0]} декада · {r.decan_ruler} · час {formatHour(r.hour_start)}
                    </div>
                    <p className="text-xs mt-2 line-clamp-2 leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.8 }}>
                      {r.meaning}
                    </p>
                    {stones.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <Gem size={11} style={{ color: 'var(--accent)' }} />
                        {stones.slice(0, 3).map((s) => (
                          <span key={s} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(212,165,116,0.12)', color: 'var(--accent)' }}>
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <ChevronRight size={16} className="self-center flex-shrink-0" style={{ color: 'var(--tg-theme-hint-color)' }} />
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setDrawer(null)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto sheet-scroll rounded-t-3xl"
              style={{
                background: 'linear-gradient(180deg, rgba(30,30,40,0.98), rgba(18,18,26,0.99))',
                border: '1px solid rgba(212,165,116,0.2)', borderBottom: 'none',
                boxShadow: '0 -20px 60px rgba(0,0,0,0.55)',
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)',
              }}
            >
              <div className="sticky top-0 z-10 px-5 pt-3 pb-3 backdrop-blur-xl" style={{ background: 'rgba(24,24,32,0.92)', borderBottom: '1px solid rgba(212,165,116,0.14)' }}>
                <div className="w-10 h-1 rounded-full mx-auto mb-3" style={{ background: 'rgba(212,165,116,0.35)' }} />
                <div className="flex items-center gap-3">
                  <span className="text-3xl rune-symbol" style={{ color: elementMeta(elementOf(drawer.zodiac_sign))?.color ?? 'var(--accent)' }}>
                    {drawer.symbol}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-lg font-bold" style={{ color: 'var(--tg-theme-text-color)' }}>{drawer.name}</div>
                    <div className="text-[11px]" style={{ color: 'var(--tg-theme-hint-color)' }}>
                      {formatPeriod(drawer.period_start, drawer.period_end)} · час {formatHour(drawer.hour_start)}
                    </div>
                  </div>
                  <button onClick={() => setDrawer(null)} aria-label="Закрыть"
                    className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <X size={16} style={{ color: 'var(--tg-theme-hint-color)' }} />
                  </button>
                </div>
              </div>

              <div className="px-5 pt-4 space-y-4">
                <div className="glass-card p-4">
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--accent)' }}>Значение</div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)' }}>{drawer.meaning}</p>
                  {drawer.reversed_meaning && (
                    <>
                      <div className="text-[10px] uppercase tracking-wider font-medium mt-3 mb-1" style={{ color: 'var(--accent)' }}>Перевёрнутое</div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.85 }}>{drawer.reversed_meaning}</p>
                    </>
                  )}
                </div>

                <div className="glass-card p-4">
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--accent)' }}>Небо дома</div>
                  <p className="text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>
                    {drawer.zodiac_sign}, {DEC_LABEL[drawer.zodiac_decan ?? 0]} декада · управитель {drawer.decan_ruler}
                  </p>
                  {(decanStones[drawer.id] ?? []).length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <Gem size={12} style={{ color: 'var(--accent)' }} />
                      {(decanStones[drawer.id] ?? []).map((s) => (
                        <span key={s} className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(212,165,116,0.12)', color: 'var(--accent)' }}>{s}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>Лики этого дома</div>
                    <span className="text-[11px]" style={{ color: 'var(--tg-theme-hint-color)' }}>{drawerFaces.length}</span>
                  </div>
                  <div className="space-y-2">
                    {drawerFaces.map((f) => (
                      <button
                        key={f.hourId}
                        onClick={() => openFace(f)}
                        className="glass-card w-full p-3 flex items-center gap-3 text-left"
                      >
                        <span className="text-[10px] font-mono px-2 py-1 rounded-lg flex-shrink-0 flex items-center gap-1"
                          style={{ background: 'rgba(107,78,155,0.18)', color: '#b9a3e3' }}>
                          <Clock size={10} /> {String(f.hour).padStart(2, '0')}
                        </span>
                        <span className="text-sm flex-1 min-w-0 truncate" style={{ color: 'var(--tg-theme-text-color)' }}>«{f.title}»</span>
                        <ChevronRight size={14} className="flex-shrink-0" style={{ color: 'var(--tg-theme-hint-color)' }} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};