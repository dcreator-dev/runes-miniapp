import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Clock, Calendar, Sparkles, AlertCircle, Gem, Quote, ScrollText,
  Share2, BookmarkPlus, BookmarkCheck, Check, Loader2, Copy,
} from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { supabase } from '../lib/supabase';
import { resolvePair, type RuneRow } from '../utils/runeCalendar';
import { DEC_LABEL, formatPeriod, formatHour } from '../lib/zodiac';
import { shareText, shareLabel } from '../lib/share';

interface ArchetypeProps {
  userId: string;
  initial?: { period: number; hour: number } | null;
}

interface StonesRazbor {
  raw?: string; main?: string[]; decan?: string[]; metals?: string[]; caution?: string[];
}

interface LikContent {
  archetype?: string;
  foundation?: { subtitle: string | null; lines: string[] };
  soul?: { subtitle: string | null; lines: string[] };
  conflict?: { lines: string[]; stones: string | null };
  superpower?: { subtitle: string | null; lines: string[]; stones: string | null };
  shadow?: { lines: string[]; stones_stop: string | null };
  relationships?: { lines: string[]; stones: string | null };
  professions?: { bloom: string; tight: string };
  nakaz?: string;
  stones_razbor?: StonesRazbor | null;
}

interface Lik {
  id: number;
  title: string;
  description: string;
  content: LikContent | null;
  male_content: LikContent | null;
  mirror: string | null;
  passphrase: string | null;
  today_task: string | null;
  zodiac_sign: string | null;
  zodiac_decan: number | null;
  decan_ruler: string | null;
  keywords: string[] | null;
}

const Section: React.FC<{
  num?: string; title: string; subtitle?: string | null;
  lines?: string[]; prose?: string;
  stones?: string | null; stonesLabel?: string;
}> = ({ num, title, subtitle, lines, prose, stones, stonesLabel = 'Каменный ключ' }) => (
  <div className="glass-card p-5">
    <div className="text-xs uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--accent)' }}>
      {num ? `${num}. ` : ''}{title}
    </div>
    {subtitle && (
      <div className="text-sm font-semibold mb-3" style={{ color: 'var(--tg-theme-text-color)' }}>«{subtitle}»</div>
    )}
    {prose && prose.split('\n').filter(Boolean).map((p, i) => (
      <p key={i} className="text-sm leading-relaxed mb-2" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.9 }}>{p}</p>
    ))}
    {lines && lines.length > 0 && (
      <ul className="space-y-2">
        {lines.map((l, i) => (
          <li key={i} className="text-sm leading-relaxed flex gap-2" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.9 }}>
            <span style={{ color: 'var(--accent)' }}>·</span><span>{l}</span>
          </li>
        ))}
      </ul>
    )}
    {stones && (
      <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed" style={{ color: 'var(--accent)' }}>
        <Gem size={13} className="mt-0.5 flex-shrink-0" />
        <span><span className="font-semibold">{stonesLabel}:</span> {stones}</span>
      </div>
    )}
  </div>
);

const StoneGroup: React.FC<{ label: string; items?: string[]; color: string }> = ({ label, items, color }) =>
  items && items.length > 0 ? (
    <div className="flex items-start gap-2 flex-wrap">
      <span className="text-[10px] uppercase tracking-wider font-medium mt-1 w-16 flex-shrink-0" style={{ color: 'var(--tg-theme-hint-color)' }}>{label}</span>
      {items.map((s) => (
        <span key={s} className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: `${color}1c`, color, border: `1px solid ${color}44` }}>{s}</span>
      ))}
    </div>
  ) : null;

const formatLikForCopy = (
  l: Lik, period: RuneRow, hour: RuneRow, gender: 'female' | 'male'
): string => {
  const c = gender === 'female' ? l.content : l.male_content;
  const out: string[] = [];
  out.push(`📖 Книга Ликов · «${l.title}»`);
  out.push(`${gender === 'female' ? 'Женский' : 'Мужской'} лик`);
  out.push(`${period.name} (${formatPeriod(period.period_start, period.period_end)}) + ${hour.name} (${formatHour(hour.hour_start)})`);
  if (l.zodiac_sign) out.push(`${l.zodiac_sign}, ${DEC_LABEL[l.zodiac_decan ?? 0]} декада · ${l.decan_ruler}`);
  out.push('');
  if (c?.archetype) { out.push('Архетип'); out.push(c.archetype); out.push(''); }
  const sec = (n: string, t: string, sub?: string | null, lines?: string[]) => {
    out.push(`${n}. ${t}${sub ? ` «${sub}»` : ''}`);
    if (lines) lines.forEach((x) => out.push(`— ${x}`));
    out.push('');
  };
  if (c?.foundation) sec('1', 'Фундамент', c.foundation.subtitle, c.foundation.lines);
  if (c?.soul) sec('2', 'Душа и воля', c.soul.subtitle, c.soul.lines);
  if (c?.conflict) { sec('3', 'Конфликт внутри', null, c.conflict.lines); if (c.conflict.stones) { out.push(`Камни: ${c.conflict.stones}`); out.push(''); } }
  if (c?.superpower) { sec('4', 'Суперсила', c.superpower.subtitle, c.superpower.lines); if (c.superpower.stones) { out.push(`Камни: ${c.superpower.stones}`); out.push(''); } }
  if (c?.shadow) { sec('5', 'Теневая сторона', null, c.shadow.lines); if (c.shadow.stones_stop) { out.push(`Стоп-лист: ${c.shadow.stones_stop}`); out.push(''); } }
  if (c?.relationships) { sec('6', 'Отношения', null, c.relationships.lines); if (c.relationships.stones) { out.push(`Камни: ${c.relationships.stones}`); out.push(''); } }
  if (c?.professions?.bloom) {
    out.push('Профессии');
    out.push(`Расцветает: ${c.professions.bloom}`);
    if (c.professions.tight) out.push(`Тесно: ${c.professions.tight}`);
    out.push('');
  }
  if (c?.nakaz) { out.push('7. Наказ'); out.push(c.nakaz); out.push(''); }
  if (l.passphrase) { out.push(`Фраза-пароль: ${l.passphrase}`); out.push(''); }
  if (l.today_task) out.push(`На сегодня: ${l.today_task}`);
  return out.join('\n').trim();
};

export const Archetype: React.FC<ArchetypeProps> = ({ userId, initial }) => {
  const platform = usePlatform();
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ period: RuneRow; hour: RuneRow; lik: Lik } | null>(null);
  const [saved, setSaved] = useState<{ date: string; time: string } | null>(null);
  const [savingBirth, setSavingBirth] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const runCalculate = async (date: string, time: string) => {
    setLoading(true); setError(''); setResult(null);
    try {
      const { data: runes, error: rErr } = await supabase
        .from('runes').select('id, name, symbol, period_start, period_end, hour_start');
      if (rErr || !runes) throw new Error('Не удалось загрузить календарь рун');
      const pair = resolvePair(runes as RuneRow[], date, time);
      if (!pair) throw new Error('Не удалось определить руны — проверь календарь в БД');
      const { data: lik, error: lErr } = await supabase
        .from('archetypes').select('*')
        .eq('rune_period_id', pair.period.id).eq('rune_hour_id', pair.hour.id).single();
      if (lErr || !lik) throw new Error('Лик не найден в книге');
      setResult({ period: pair.period, hour: pair.hour, lik: lik as Lik });
      platform.hapticFeedback('medium');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка расчёта');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initial) {
      (async () => {
        const { data } = await supabase.from('runes').select('id, period_start, hour_start');
        const p = (data ?? []).find((r: any) => r.id === initial.period);
        const h = (data ?? []).find((r: any) => r.id === initial.hour);
        const date = p?.period_start ? `1990-${p.period_start}` : '';
        const time = h?.hour_start != null ? `${String(h.hour_start).padStart(2, '0')}:30` : '';
        if (date && time) {
          setBirthDate(date); setBirthTime(time);
          runCalculate(date, time);
        }
      })();
      return;
    }
    (async () => {
      const { data } = await supabase.from('users').select('birth_date, birth_time').eq('id', userId).single();
      if (data?.birth_date && data?.birth_time) {
        const date = String(data.birth_date).slice(0, 10);
        const time = String(data.birth_time).slice(0, 5);
        setSaved({ date, time });
        setBirthDate(date); setBirthTime(time);
        runCalculate(date, time);
      }
    })();
  }, [userId, initial]);

  useEffect(() => {
    if (!savedFlash) return;
    const t = setTimeout(() => setSavedFlash(false), 2200);
    return () => clearTimeout(t);
  }, [savedFlash]);

  useEffect(() => {
    if (!shareMsg) return;
    const t = setTimeout(() => setShareMsg(''), 2500);
    return () => clearTimeout(t);
  }, [shareMsg]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(t);
  }, [copied]);

  const calculate = () => {
    if (!birthDate || !birthTime) {
      setError('Укажите дату и время рождения');
      platform.hapticFeedback('rigid');
      return;
    }
    runCalculate(birthDate, birthTime);
  };

  const saveBirth = async () => {
    if (!birthDate || !birthTime) return;
    setSavingBirth(true);
    const { error: e } = await supabase.from('users')
      .update({ birth_date: birthDate, birth_time: birthTime }).eq('id', userId);
    setSavingBirth(false);
    if (e) {
      setError('Не удалось сохранить: ' + e.message);
    } else {
      setSaved({ date: birthDate, time: birthTime });
      setSavedFlash(true);
      platform.hapticFeedback('light');
    }
  };

  const openSaved = () => {
    if (!saved) return;
    setBirthDate(saved.date); setBirthTime(saved.time);
    runCalculate(saved.date, saved.time);
  };

  const share = async () => {
    if (!result || sharing) return;
    setSharing(true);
    const l = result.lik;
    const text = [
      `📖 Книга Ликов · «${l.title}»`,
      `${result.period.name} (${formatPeriod(result.period.period_start, result.period.period_end)}) + ${result.hour.name} (${formatHour(result.hour.hour_start)})`,
      l.zodiac_sign ? `${l.zodiac_sign}, ${DEC_LABEL[l.zodiac_decan ?? 0]} декада · ${l.decan_ruler}` : '',
      l.passphrase ?? '',
      l.today_task ? `На сегодня: ${l.today_task}` : '',
    ].filter(Boolean).join('\n');
    try {
      const channel = await shareText(text);
      setShareMsg(shareLabel[channel]);
    } catch {
      setShareMsg('Не удалось поделиться');
    }
    setSharing(false);
  };

  const copyLik = async () => {
    if (!result) return;
    const text = formatLikForCopy(result.lik, result.period, result.hour, gender);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      platform.hapticFeedback('light');
    } catch {
      setShareMsg('Браузер запретил буфер — используй Поделиться');
    }
  };

  const activeContent = gender === 'female' ? result?.lik.content : result?.lik.male_content;
  const c = activeContent;
  const raz = c?.stones_razbor;

  return (
    <div className="px-4 pt-4 pb-28 min-h-screen">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <User size={20} style={{ color: 'var(--accent)' }} />
          <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--accent)' }}>Книга Ликов</span>
        </div>
        <h1 className="text-3xl font-bold gradient-text mb-2">Архетип</h1>
        <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color)' }}>
          Кто ты в свой час: руна периода, руна часа и твоё небо
        </p>
      </motion.div>

      <div className="space-y-4 mb-6">
        <div className="glass-card p-5">
          <label className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: 'var(--tg-theme-hint-color)' }}>
            <Calendar size={14} /> Дата рождения
          </label>
          <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)}
            className="w-full bg-transparent text-base focus:outline-none" style={{ color: 'var(--tg-theme-text-color)' }} />
        </div>

        <div className="glass-card p-5">
          <label className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: 'var(--tg-theme-hint-color)' }}>
            <Clock size={14} /> Время рождения
          </label>
          <input type="time" value={birthTime} onChange={(e) => setBirthTime(e.target.value)}
            className="w-full bg-transparent text-base focus:outline-none" style={{ color: 'var(--tg-theme-text-color)' }} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['female', 'male'] as const).map((g) => (
            <button key={g} onClick={() => { setGender(g); platform.hapticFeedback('light'); }}
              className="glass-card py-3 text-sm font-medium transition-all"
              style={{
                color: gender === g ? 'var(--accent)' : 'var(--tg-theme-text-color)',
                borderColor: gender === g ? 'rgba(212,165,116,0.4)' : undefined,
                background: gender === g ? 'linear-gradient(135deg, rgba(212,165,116,0.15), rgba(107,78,155,0.1))' : undefined,
              }}>
              {g === 'female' ? 'Женский лик' : 'Мужской лик'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={saveBirth} disabled={savingBirth || !birthDate || !birthTime}
            className="glass-card py-3 text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ color: savedFlash ? '#34d399' : 'var(--tg-theme-text-color)' }}>
            {savingBirth ? <Loader2 size={14} className="animate-spin" /> : savedFlash ? <Check size={14} /> : <BookmarkPlus size={14} />}
            {savedFlash ? 'Сохранено' : 'Сохранить как мой'}
          </button>
          <button onClick={openSaved} disabled={!saved}
            className="glass-card py-3 text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ color: 'var(--accent)' }}>
            <BookmarkCheck size={14} /> Мой лик
          </button>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 flex items-center gap-2"
            style={{ borderColor: 'rgba(239,68,68,0.5)' }}>
            <AlertCircle size={16} style={{ color: '#ef4444' }} />
            <p className="text-sm" style={{ color: '#ef4444' }}>{error}</p>
          </motion.div>
        )}

        <motion.button whileTap={{ scale: 0.97 }} onClick={calculate} disabled={loading}
          className="w-full py-5 rounded-2xl font-semibold text-base disabled:opacity-70"
          style={{ background: 'linear-gradient(135deg, var(--accent), #b8864f)', color: 'var(--tg-theme-button-text-color)', boxShadow: '0 8px 24px rgba(212,165,116,0.3)' }}>
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Ищем лик...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2"><Sparkles size={18} /> Открыть лик</span>
          )}
        </motion.button>
      </div>

      <AnimatePresence mode="wait">
        {result && (
          <motion.div key={result.lik.id + gender} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Руна периода', r: result.period, sub: formatPeriod(result.period.period_start, result.period.period_end) },
                { label: 'Руна часа', r: result.hour, sub: formatHour(result.hour.hour_start) },
              ].map(({ label, r, sub }) => (
                <div key={label} className="glass-card p-4 text-center">
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--tg-theme-hint-color)' }}>{label}</div>
                  <div className="text-3xl rune-symbol mb-1">{r.symbol}</div>
                  <div className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{r.name}</div>
                  <div className="text-[10px] mt-1" style={{ color: 'var(--tg-theme-hint-color)' }}>{sub}</div>
                </div>
              ))}
            </div>

            {result.lik.zodiac_sign && (
              <p className="text-center text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>
                {result.lik.zodiac_sign}, {DEC_LABEL[result.lik.zodiac_decan ?? 0]} декада · управитель {result.lik.decan_ruler}
              </p>
            )}

            <div className="glass-card p-6" style={{ background: 'linear-gradient(135deg, rgba(212,165,116,0.1), rgba(107,78,155,0.08))', border: '1px solid rgba(212,165,116,0.3)' }}>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--accent)' }}>
                  {gender === 'female' ? 'Женский лик' : 'Мужской лик'}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 -mt-1">
                  <button onClick={copyLik} aria-label="Копировать текст"
                    className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ background: copied ? 'rgba(52,211,153,0.18)' : 'rgba(212,165,116,0.12)' }}>
                    {copied
                      ? <Check size={15} style={{ color: '#34d399' }} />
                      : <Copy size={15} style={{ color: 'var(--accent)' }} />}
                  </button>
                  <button onClick={share} disabled={sharing} aria-label="Поделиться ликом"
                    className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(125,211,252,0.12)' }}>
                    {sharing ? <Loader2 size={15} className="animate-spin" style={{ color: '#7dd3fc' }} /> : <Share2 size={15} style={{ color: '#7dd3fc' }} />}
                  </button>
                </div>
              </div>
              {shareMsg && <div className="text-[11px] mb-2" style={{ color: '#34d399' }}>{shareMsg}</div>}
              <h2 className="text-2xl font-bold gradient-text mb-3">«{result.lik.title}»</h2>
              {c?.archetype
                ? c.archetype.split('\n').filter(Boolean).map((p, i) => (
                    <p key={i} className="text-sm leading-relaxed mb-2" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.9 }}>{p}</p>
                  ))
                : <p className="text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>{result.lik.description}</p>}
            </div>

            {c && (
              <>
                <Section num="1" title="Фундамент" subtitle={c.foundation?.subtitle} lines={c.foundation?.lines} />
                <Section num="2" title="Душа и воля" subtitle={c.soul?.subtitle} lines={c.soul?.lines} />
                <Section num="3" title="Конфликт внутри" lines={c.conflict?.lines} stones={c.conflict?.stones} stonesLabel="Каменный ключ конфликта" />
                <Section num="4" title="Суперсила" subtitle={c.superpower?.subtitle} lines={c.superpower?.lines} stones={c.superpower?.stones} stonesLabel="Каменный ключ силы" />
                <Section num="5" title="Теневая сторона" lines={c.shadow?.lines} stones={c.shadow?.stones_stop} stonesLabel="Каменный стоп-лист" />
                <Section num="6" title="Отношения" lines={c.relationships?.lines} stones={c.relationships?.stones} stonesLabel="Каменный ключ отношений" />
                {(c.professions?.bloom || c.professions?.tight) && (
                  <Section title="Профессии и среды"
                    prose={[c.professions?.bloom && `Расцветает: ${c.professions.bloom}`, c.professions?.tight && `Тесно: ${c.professions.tight}`].filter(Boolean).join('\n')} />
                )}
              </>
            )}

            {raz && (raz.main?.length || raz.decan?.length || raz.metals?.length || raz.caution?.length) ? (
              <div className="glass-card p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--accent)' }}>
                  <Gem size={14} /> Каменный ключ разбора
                </div>
                <StoneGroup label="главные" items={raz.main} color="#d4a574" />
                <StoneGroup label="декада" items={raz.decan} color="#b9a3e3" />
                <StoneGroup label="металлы" items={raz.metals} color="#7dd3fc" />
                <StoneGroup label="осторожно" items={raz.caution} color="#ef4444" />
              </div>
            ) : null}

            {c?.nakaz && (
              <div className="glass-card p-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: 'var(--accent)' }}>
                  <ScrollText size={14} /> 7. Наказ
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)' }}>{c.nakaz}</p>
              </div>
            )}

            {result.lik.passphrase && (
              <div className="glass-card p-5 flex items-start gap-3">
                <Quote size={16} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--accent)' }} />
                <p className="text-sm italic leading-relaxed" style={{ color: 'var(--tg-theme-text-color)' }}>{result.lik.passphrase}</p>
              </div>
            )}

            {result.lik.today_task && (
              <div className="glass-card p-5" style={{ borderColor: 'rgba(212,165,116,0.35)' }}>
                <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--accent)' }}>На сегодня</div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)' }}>{result.lik.today_task}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};