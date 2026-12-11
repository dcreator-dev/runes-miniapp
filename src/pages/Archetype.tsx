import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Clock, Calendar, Sparkles, AlertCircle, Gem, Quote, ScrollText } from 'lucide-react';
import { usePlatform } from '../hooks/usePlatform';
import { supabase } from '../lib/supabase';
import { resolvePair, type RuneRow } from '../utils/runeCalendar';

interface ArchetypeProps { userId: string; }

interface Lik {
  id: number; title: string; description: string;
  content: {
    archetype?: string;
    foundation?: { subtitle: string | null; lines: string[] };
    soul?: { subtitle: string | null; lines: string[] };
    conflict?: { lines: string[]; stones: string | null };
    superpower?: { subtitle: string | null; lines: string[]; stones: string | null };
    shadow?: { lines: string[]; stones_stop: string | null };
    relationships?: { lines: string[]; stones: string | null };
    professions?: { bloom: string; tight: string };
    nakaz?: string;
  } | null;
  mirror: string | null;
  passphrase: string | null;
  today_task: string | null;
  zodiac_sign: string | null;
  zodiac_decan: number | null;
  decan_ruler: string | null;
  keywords: string[] | null;
}

const DEC_LABEL: Record<number, string> = { 1: 'первая', 2: 'вторая', 3: 'третья' };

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

export const Archetype: React.FC<ArchetypeProps> = () => {
  const platform = usePlatform();
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ period: RuneRow; hour: RuneRow; lik: Lik } | null>(null);

  const calculate = async () => {
    if (!birthDate || !birthTime) {
      setError('Укажите дату и время рождения');
      platform.hapticFeedback('rigid');
      return;
    }
    setLoading(true); setError(''); setResult(null);
    try {
      const { data: runes, error: rErr } = await supabase
        .from('runes')
        .select('id, name, symbol, period_start, period_end, hour_start');
      if (rErr || !runes) throw new Error('Не удалось загрузить календарь рун');

      const pair = resolvePair(runes as RuneRow[], birthDate, birthTime);
      if (!pair) throw new Error('Не удалось определить руны — проверь календарь в БД');

      console.log('🔮', { md: birthDate.slice(5), hourNum: Number(birthTime.slice(0, 2)), period: pair.period.name, hour: pair.hour.name });

      const { data: lik, error: lErr } = await supabase
        .from('archetypes')
        .select('*')
        .eq('rune_period_id', pair.period.id)
        .eq('rune_hour_id', pair.hour.id)
        .single();
      if (lErr || !lik) throw new Error('Лик не найден в книге');

      setResult({ period: pair.period, hour: pair.hour, lik: lik as Lik });
      platform.hapticFeedback('medium');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка расчёта');
    } finally {
      setLoading(false);
    }
  };

  const c = result?.lik.content;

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
          <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)}
            className="w-full bg-transparent text-base focus:outline-none" style={{ color: 'var(--tg-theme-text-color)' }} />
        </div>

        <div className="glass-card p-5">
          <label className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium mb-3" style={{ color: 'var(--tg-theme-hint-color)' }}>
            <Clock size={14} /> Время рождения
          </label>
          <input type="time" value={birthTime} onChange={e => setBirthTime(e.target.value)}
            className="w-full bg-transparent text-base focus:outline-none" style={{ color: 'var(--tg-theme-text-color)' }} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['female', 'male'] as const).map(g => (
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
              {[{ label: 'Руна периода', r: result.period }, { label: 'Руна часа', r: result.hour }].map(({ label, r }) => (
                <div key={label} className="glass-card p-4 text-center">
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--tg-theme-hint-color)' }}>{label}</div>
                  <div className="text-3xl rune-symbol mb-1">{r.symbol}</div>
                  <div className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{r.name}</div>
                </div>
              ))}
            </div>

            {result.lik.zodiac_sign && (
              <p className="text-center text-xs" style={{ color: 'var(--tg-theme-hint-color)' }}>
                {result.lik.zodiac_sign}, {DEC_LABEL[result.lik.zodiac_decan ?? 0]} декада · управитель {result.lik.decan_ruler}
              </p>
            )}

            <div className="glass-card p-6" style={{ background: 'linear-gradient(135deg, rgba(212,165,116,0.1), rgba(107,78,155,0.08))', border: '1px solid rgba(212,165,116,0.3)' }}>
              <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: 'var(--accent)' }}>
                {gender === 'female' ? 'Женский лик' : 'Мужской лик · зеркало'}
              </div>
              <h2 className="text-2xl font-bold gradient-text mb-3">«{result.lik.title}»</h2>
              {gender === 'female' && c?.archetype
                ? c.archetype.split('\n').filter(Boolean).map((p, i) => (
                    <p key={i} className="text-sm leading-relaxed mb-2" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.9 }}>{p}</p>
                  ))
                : gender === 'male' && result.lik.mirror
                  ? <p className="text-sm leading-relaxed" style={{ color: 'var(--tg-theme-text-color)', opacity: 0.9 }}>{result.lik.mirror}</p>
                  : <p className="text-sm" style={{ color: 'var(--tg-theme-text-color)' }}>{result.lik.description}</p>}
            </div>

            {gender === 'female' && c && (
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