import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  History as HistoryIcon, Sparkles, User, Search, ArrowUpDown, CheckSquare, Square,
  Trash2, X, Share2, Pencil, Check, RotateCcw, Clock, AlertCircle, Loader2,
} from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { supabase } from '../lib/supabase';
import { shareText, shareLabel } from '../lib/share';

interface RuneInResult {
  id: number; name: string; symbol: string; reversed: boolean; position: string; meaning: string;
}
interface DivinationRecord {
  id: string; question: string; sphere: string; spread_count: number;
  result: { runes: RuneInResult[] }; created_at: string;
}
interface HistoryProps { userId: string; }
type SortMode = 'new' | 'old';
interface Toast { id: number; msg: string; kind: 'ok' | 'error'; undo?: () => void; }

const SPHERE_LABELS: Record<string, string> = { general: 'Общее', love: 'Любовь', career: 'Карьера', health: 'Здоровье' };
const SPHERE_EMOJIS: Record<string, string> = { general: '✨', love: '💗', career: '💼', health: '💚' };
const VIEW_KEY = 'runes.history.view';

const formatDate = (s: string) =>
  new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const buildShareText = (d: DivinationRecord) => {
  const lines = d.result.runes.map(r => `${r.position}: ${r.name}${r.reversed ? ' (перевёрнутая)' : ''} — ${r.meaning}`);
  return `🔮 Расклад рун · ${SPHERE_LABELS[d.sphere] ?? 'Общее'}\nВопрос: ${d.question}\n${formatDate(d.created_at)}\n\n${lines.join('\n')}`;
};

const loadView = (): { q: string; sphere: string; sort: SortMode } => {
  try {
    const raw = localStorage.getItem(VIEW_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      return { q: typeof v.q === 'string' ? v.q : '', sphere: typeof v.sphere === 'string' ? v.sphere : 'all', sort: v.sort === 'old' ? 'old' : 'new' };
    }
  } catch { /* повреждённый вид — начинаем с чистого */ }
  return { q: '', sphere: 'all', sort: 'new' };
};

export const History: React.FC<HistoryProps> = ({ userId }) => {
  const platform = usePlatform();
  const initialView = useMemo(loadView, []);
  const [rows, setRows] = useState<DivinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState(initialView.q);
  const [sphere, setSphere] = useState(initialView.sphere);
  const [sort, setSort] = useState<SortMode>(initialView.sort);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawer, setDrawer] = useState<DivinationRecord | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    try { localStorage.setItem(VIEW_KEY, JSON.stringify({ q, sphere, sort })); } catch { /* приватный режим */ }
  }, [q, sphere, sort]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const load = async () => {
    setLoading(true); setError('');
    const { data, error: e } = await supabase
      .from('divinations').select('*').eq('user_id', userId)
      .order('created_at', { ascending: false }).limit(200);
    if (e) setError(e.message);
    else setRows((data ?? []) as DivinationRecord[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [userId]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter(r =>
      (sphere === 'all' || r.sphere === sphere) &&
      (!needle || r.question.toLowerCase().includes(needle)));
    return list.sort((a, b) => sort === 'new'
      ? b.created_at.localeCompare(a.created_at)
      : a.created_at.localeCompare(b.created_at));
  }, [rows, q, sphere, sort]);

  const viewDirty = q !== '' || sphere !== 'all' || sort !== 'new';

  const resetView = () => { setQ(''); setSphere('all'); setSort('new'); platform.hapticFeedback('light'); };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const exitSelect = () => { setSelectMode(false); setSelected(new Set()); };

  const deleteRecords = async (ids: string[]) => {
    const removed = rows.filter(r => ids.includes(r.id));
    if (!removed.length) return;
    setRows(prev => prev.filter(r => !ids.includes(r.id)));
    if (drawer && ids.includes(drawer.id)) { setDrawer(null); setEditing(false); }
    exitSelect();
    platform.hapticFeedback('medium');

    const { error: e } = await supabase.from('divinations').delete().in('id', ids);
    if (e) {
      setToast({ id: Date.now(), msg: 'Не удалось удалить: ' + e.message, kind: 'error' });
      load();
      return;
    }
    setToast({
      id: Date.now(),
      msg: ids.length === 1 ? 'Расклад удалён' : `Удалено раскладов: ${ids.length}`,
      kind: 'ok',
      undo: async () => {
        const { error: re } = await supabase.from('divinations').insert(removed);
        if (re) {
          setToast({ id: Date.now(), msg: 'Не удалось вернуть: ' + re.message, kind: 'error' });
          load();
        } else {
          setRows(prev => [...removed, ...prev].sort((a, b) => b.created_at.localeCompare(a.created_at)));
          setToast({ id: Date.now(), msg: 'Возвращено', kind: 'ok' });
        }
      },
    });
  };

  const saveEdit = async () => {
    if (!drawer) return;
    const value = draft.trim();
    if (!value) return;
    const prev = rows;
    const updated = { ...drawer, question: value };
    setSavingEdit(true);
    setRows(rs => rs.map(r => (r.id === drawer.id ? updated : r)));
    setDrawer(updated);
    setEditing(false);
    const { error: e } = await supabase.from('divinations').update({ question: value }).eq('id', drawer.id);
    setSavingEdit(false);
    if (e) {
      setRows(prev);
      setDrawer(drawer);
      setToast({ id: Date.now(), msg: 'Не удалось сохранить: ' + e.message, kind: 'error' });
    } else {
      platform.hapticFeedback('light');
      setToast({ id: Date.now(), msg: 'Вопрос обновлён', kind: 'ok' });
    }
  };

  const share = async (d: DivinationRecord) => {
    setSharing(true);
    try {
      const channel = await shareText(buildShareText(d));
      setToast({ id: Date.now(), msg: shareLabel[channel], kind: 'ok' });
    } catch {
      setToast({ id: Date.now(), msg: 'Не удалось поделиться', kind: 'error' });
    }
    setSharing(false);
  };

  const openDrawer = (d: DivinationRecord) => {
    if (selectMode) { toggleSelect(d.id); return; }
    setDrawer(d); setDraft(d.question); setEditing(false);
    platform.hapticFeedback('light');
  };

  return (
    <div className="px-4 pt-4 pb-28 min-h-screen">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <HistoryIcon size={20} style={{ color: 'var(--accent)' }} />
          <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>Руны Футарка</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <h1 className="text-3xl font-bold gradient-text">История</h1>
          {!loading && !error && (
            <span className="text-xs px-2 py-1 rounded-full mb-1" style={{ background: 'rgba(212,165,116,0.12)', color: 'var(--accent)' }}>
              {rows.length}
            </span>
          )}
        </div>
        <p className="text-sm mt-1" style={{ color: 'var(--tg-theme-hint-color)' }}>Ваши прошлые расклады и архетипы</p>
      </motion.div>

      {/* Панель управления видом: поиск, сортировка, выбор, сброс */}
      {!loading && !error && rows.length > 0 && (
        <div className="space-y-3 mb-4">
          <div className="flex gap-2">
            <div className="glass-card flex-1 flex items-center gap-2 px-3 py-2.5">
              <Search size={15} style={{ color: 'var(--tg-theme-hint-color)' }} />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Поиск по вопросу…"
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
                onChange={e => setSort(e.target.value as SortMode)}
                aria-label="Сортировка"
                className="bg-transparent text-xs pl-1 pr-5 py-2.5 focus:outline-none"
                style={{ color: 'var(--tg-theme-text-color)' }}
              >
                <option value="new" style={{ background: '#14141c' }}>Сначала новые</option>
                <option value="old" style={{ background: '#14141c' }}>Сначала старые</option>
              </select>
            </div>
            <button
              onClick={() => { selectMode ? exitSelect() : setSelectMode(true); platform.hapticFeedback('light'); }}
              aria-pressed={selectMode}
              aria-label="Режим выбора"
              className="glass-card px-3 flex items-center"
              style={{ borderColor: selectMode ? 'rgba(212,165,116,0.5)' : undefined, background: selectMode ? 'rgba(212,165,116,0.12)' : undefined }}
            >
              {selectMode ? <CheckSquare size={16} style={{ color: 'var(--accent)' }} /> : <Square size={16} style={{ color: 'var(--tg-theme-hint-color)' }} />}
            </button>
          </div>

          <div className="h-scroll flex gap-2 overflow-x-auto pb-1">
            {[['all', 'Все', '🔮'], ...Object.entries(SPHERE_LABELS).map(([id, l]) => [id, l, SPHERE_EMOJIS[id]])].map(([id, label, emoji]) => (
              <button
                key={id}
                onClick={() => { setSphere(id); platform.hapticFeedback('light'); }}
                className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
                style={{
                  background: sphere === id ? 'linear-gradient(135deg, rgba(212,165,116,0.2), rgba(107,78,155,0.15))' : 'rgba(255,255,255,0.05)',
                  color: sphere === id ? 'var(--accent)' : 'var(--tg-theme-text-color)',
                  border: `1px solid ${sphere === id ? 'rgba(212,165,116,0.45)' : 'rgba(255,255,255,0.08)'}`,
                }}
              >
                {emoji} {label}
              </button>
            ))}
            {viewDirty && (
              <button onClick={resetView} className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs flex items-center gap-1"
                style={{ background: 'rgba(125,211,252,0.1)', color: '#7dd3fc', border: '1px solid rgba(125,211,252,0.3)' }}>
                <RotateCcw size={12} /> Сбросить вид
              </button>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-24" style={{ animationDelay: `${i * 0.12}s` }} />)}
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

      {!loading && !error && rows.length === 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 text-center">
          <div className="w-20 h-20 rounded-full mx-auto mb-5 flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(212,165,116,0.15), rgba(107,78,155,0.1))', border: '1px solid rgba(212,165,116,0.2)' }}>
            <HistoryIcon size={32} style={{ color: 'var(--accent)' }} />
          </div>
          <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--tg-theme-text-color)' }}>История пока пуста</h3>
          <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--tg-theme-hint-color)' }}>
            Здесь будут сохраняться ваши расклады. Сделайте первый бросок рун на вкладке «Гадание»!
          </p>
          <div className="space-y-3">
            <div className="flex items-center gap-3 glass-card p-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(212,165,116,0.15)' }}>
                <Sparkles size={18} style={{ color: 'var(--accent)' }} />
              </div>
              <div className="text-left flex-1">
                <div className="text-sm font-medium" style={{ color: 'var(--tg-theme-text-color)' }}>Гадания</div>
                <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>Все ваши расклады с вопросами и ответами</div>
              </div>
            </div>
            <div className="flex items-center gap-3 glass-card p-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(107,78,155,0.15)' }}>
                <User size={18} style={{ color: 'var(--mystic-purple)' }} />
              </div>
              <div className="text-left flex-1">
                <div className="text-sm font-medium" style={{ color: 'var(--tg-theme-text-color)' }}>Архетипы</div>
                <div className="text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>Лики книги по дате и часу рождения</div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {!loading && !error && rows.length > 0 && filtered.length === 0 && (
        <div className="glass-card p-8 text-center">
          <Search size={28} className="mx-auto mb-3" style={{ color: 'var(--tg-theme-hint-color)' }} />
          <p className="text-sm mb-4" style={{ color: 'var(--tg-theme-text-color)' }}>Ничего не найдено по этому виду</p>
          <button onClick={resetView} className="px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: 'rgba(125,211,252,0.12)', color: '#7dd3fc', border: '1px solid rgba(125,211,252,0.3)' }}>
            Сбросить фильтры
          </button>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((d, index) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.04, 0.3) }}
              className="glass-card p-4 cursor-pointer transition-all"
              style={{
                borderColor: selected.has(d.id) ? 'rgba(212,165,116,0.55)' : undefined,
                background: selected.has(d.id) ? 'linear-gradient(135deg, rgba(212,165,116,0.12), rgba(107,78,155,0.08))' : undefined,
              }}
              onClick={() => openDrawer(d)}
            >
              <div className="flex items-start gap-3">
                {selectMode && (
                  <span className="mt-1 flex-shrink-0">
                    {selected.has(d.id)
                      ? <CheckSquare size={18} style={{ color: 'var(--accent)' }} />
                      : <Square size={18} style={{ color: 'var(--tg-theme-hint-color)' }} />}
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{SPHERE_EMOJIS[d.sphere] ?? '✨'}</span>
                      <div>
                        <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>
                          {SPHERE_LABELS[d.sphere] ?? 'Общее'}
                        </div>
                        <div className="text-[10px] mt-0.5" style={{ color: 'var(--tg-theme-hint-color)' }}>
                          {d.spread_count} {d.spread_count === 1 ? 'руна' : d.spread_count < 5 ? 'руны' : 'рун'}
                        </div>
                      </div>
                    </div>
                    {!selectMode && (
                      <button
                        onClick={e => { e.stopPropagation(); deleteRecords([d.id]); }}
                        aria-label="Удалить расклад"
                        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(239,68,68,0.1)' }}
                      >
                        <Trash2 size={14} style={{ color: '#ef4444' }} />
                      </button>
                    )}
                  </div>
                  <p className="text-sm mb-2 line-clamp-2" style={{ color: 'var(--tg-theme-text-color)' }}>{d.question}</p>
                  <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--tg-theme-hint-color)' }}>
                    <Clock size={10} /> {formatDate(d.created_at)}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Панель массовых действий */}
      <AnimatePresence>
        {selectMode && (
          <motion.div
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
            className="fixed inset-x-4 bottom-24 z-40 rounded-2xl p-3 flex items-center gap-2 backdrop-blur-xl"
            style={{ background: 'rgba(20,20,28,0.92)', border: '1px solid rgba(212,165,116,0.3)', boxShadow: '0 12px 40px rgba(0,0,0,0.5)' }}
          >
            <span className="text-sm flex-1 pl-1" style={{ color: 'var(--tg-theme-text-color)' }}>
              Выбрано: <b style={{ color: 'var(--accent)' }}>{selected.size}</b>
            </span>
            <button onClick={() => setSelected(new Set(filtered.map(r => r.id)))} className="px-3 py-2 rounded-xl text-xs"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--tg-theme-text-color)' }}>
              Все
            </button>
            <button
              onClick={() => deleteRecords([...selected])}
              disabled={selected.size === 0}
              className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
              style={{ background: 'rgba(239,68,68,0.18)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.4)' }}
            >
              <Trash2 size={13} /> Удалить
            </button>
            <button onClick={exitSelect} aria-label="Выйти из режима выбора" className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.06)' }}>
              <X size={15} style={{ color: 'var(--tg-theme-hint-color)' }} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Тост с undo */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}
            className="fixed inset-x-4 z-[60] rounded-2xl overflow-hidden backdrop-blur-xl"
            style={{
              top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
              background: 'rgba(20,20,28,0.94)',
              border: `1px solid ${toast.kind === 'error' ? 'rgba(239,68,68,0.45)' : 'rgba(52,211,153,0.4)'}`,
              boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
            }}
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="text-sm flex-1" style={{ color: toast.kind === 'error' ? '#fca5a5' : 'var(--tg-theme-text-color)' }}>
                {toast.msg}
              </span>
              {toast.undo && (
                <button
                  onClick={() => { const u = toast.undo; setToast(null); u?.(); }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  style={{ background: 'rgba(212,165,116,0.18)', color: 'var(--accent)', border: '1px solid rgba(212,165,116,0.4)' }}
                >
                  <RotateCcw size={12} /> Вернуть
                </button>
              )}
              <button onClick={() => setToast(null)} aria-label="Закрыть уведомление">
                <X size={14} style={{ color: 'var(--tg-theme-hint-color)' }} />
              </button>
            </div>
            <div className="toast-bar h-0.5" style={{ background: toast.kind === 'error' ? '#ef4444' : 'linear-gradient(90deg, #d4a574, #6b4e9b)' }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Шторка деталей */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { setDrawer(null); setEditing(false); }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto sheet-scroll rounded-t-3xl"
              style={{
                background: 'linear-gradient(180deg, rgba(30,30,40,0.98), rgba(18,18,26,0.99))',
                border: '1px solid rgba(212,165,116,0.2)',
                borderBottom: 'none',
                boxShadow: '0 -20px 60px rgba(0,0,0,0.55)',
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)',
              }}
            >
              <div className="sticky top-0 z-10 px-5 pt-3 pb-3 backdrop-blur-xl" style={{ background: 'rgba(24,24,32,0.9)', borderBottom: '1px solid rgba(212,165,116,0.14)' }}>
                <div className="w-10 h-1 rounded-full mx-auto mb-3" style={{ background: 'rgba(212,165,116,0.35)' }} />
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>
                      {SPHERE_EMOJIS[drawer.sphere]} {SPHERE_LABELS[drawer.sphere] ?? 'Общее'}
                    </div>
                    <div className="text-[10px] mt-0.5" style={{ color: 'var(--tg-theme-hint-color)' }}>{formatDate(drawer.created_at)}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => share(drawer)} disabled={sharing} aria-label="Поделиться"
                      className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(125,211,252,0.12)' }}>
                      {sharing ? <Loader2 size={15} className="animate-spin" style={{ color: '#7dd3fc' }} /> : <Share2 size={15} style={{ color: '#7dd3fc' }} />}
                    </button>
                    <button onClick={() => { setEditing(v => !v); setDraft(drawer.question); }} aria-label="Изменить вопрос"
                      className="w-9 h-9 rounded-full flex items-center justify-center"
                      style={{ background: editing ? 'rgba(212,165,116,0.2)' : 'rgba(255,255,255,0.06)' }}>
                      <Pencil size={15} style={{ color: editing ? 'var(--accent)' : 'var(--tg-theme-hint-color)' }} />
                    </button>
                    <button onClick={() => deleteRecords([drawer.id])} aria-label="Удалить"
                      className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.12)' }}>
                      <Trash2 size={15} style={{ color: '#ef4444' }} />
                    </button>
                    <button onClick={() => { setDrawer(null); setEditing(false); }} aria-label="Закрыть"
                      className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <X size={16} style={{ color: 'var(--tg-theme-hint-color)' }} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-5 pt-4 space-y-4">
                <div className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--tg-theme-hint-color)' }}>Ваш вопрос</div>
                  {editing ? (
                    <div className="space-y-2">
                      <textarea
                        value={draft}
                        onChange={e => setDraft(e.target.value)}
                        autoFocus
                        rows={3}
                        className="w-full bg-transparent text-sm resize-none focus:outline-none"
                        style={{ color: 'var(--tg-theme-text-color)' }}
                      />
                      <div className="flex gap-2">
                        <button onClick={saveEdit} disabled={savingEdit || !draft.trim()}
                          className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                          style={{ background: 'linear-gradient(135deg, var(--accent), #b8864f)', color: 'var(--tg-theme-button-text-color)' }}>
                          {savingEdit ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Сохранить
                        </button>
                        <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-xl text-xs"
                          style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--tg-theme-text-color)' }}>
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>{drawer.question}</p>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>Выпавшие руны</div>
                  {drawer.result.runes.map((r, i) => (
                    <div key={i} className="p-4 rounded-xl"
                      style={{ background: 'linear-gradient(135deg, rgba(212,165,116,0.08), rgba(107,78,155,0.05))', border: '1px solid rgba(212,165,116,0.2)' }}>
                      <div className="text-[10px] uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--tg-theme-hint-color)' }}>{r.position}</div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl rune-symbol">{r.symbol}</span>
                        <span className="text-sm font-bold" style={{ color: 'var(--tg-theme-text-color)' }}>
                          {r.name}{r.reversed && <span className="text-xs font-normal ml-2 opacity-60">↻</span>}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.85 }}>{r.meaning}</p>
                      {r.reversed && (
                        <div className="text-[10px] uppercase tracking-wider font-medium mt-2" style={{ color: 'var(--accent)' }}>Перевёрнутое положение</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};