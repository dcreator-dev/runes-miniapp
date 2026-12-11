import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Database, CalendarDays, Compass, KeyRound, RefreshCw, Copy, Download, Filter,
  CheckCircle2, XCircle, AlertTriangle, MinusCircle, Loader2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { resolvePair, inPeriod, EXPECTED_HOUR, CONTROL_LIK, type RuneRow } from '../utils/runeCalendar';

type GroupId = 'data' | 'calendar' | 'logic' | 'write';
type Severity = 'error' | 'warn';
type Status = 'pending' | 'running' | 'pass' | 'fail' | 'warn' | 'skip';

interface Meta { id: string; group: GroupId; name: string; severity: Severity; }
interface RowState { status: Status; detail: string; ms: number; }

const GROUPS: { id: GroupId; title: string; icon: React.ComponentType<{ size?: number | string; className?: string; style?: React.CSSProperties }> }[] = [
  { id: 'data', title: 'Данные книги', icon: Database },
  { id: 'calendar', title: 'Календарь', icon: CalendarDays },
  { id: 'logic', title: 'Логика: дата и час → лик', icon: Compass },
  { id: 'write', title: 'Запись и права', icon: KeyRound },
];

const CASES: [string, string, number, number, string][] = [
  ['1990-09-20', '20:30', 6, 21, 'Кано + Лагуз · контрольный лик'],
  ['1985-08-20', '08:15', 4, 9, 'Ансуз + Хагалаз'],
  ['1990-01-05', '12:00', 13, 13, 'Эйваз через Новый год + двойной час'],
  ['1990-07-13', '23:59', 1, 23, 'последний день Феу + Дагаз'],
  ['1990-07-14', '00:00', 2, 1, 'граница периодов: Уруз + Феу'],
  ['1990-09-20', '22:10', 6, 24, 'час Отал, а не Дагаз'],
  ['1990-09-20', '23:10', 6, 23, 'час Дагаз'],
  ['2000-02-29', '10:00', 17, 11, 'високосный день + Иса'],
  ['1990-12-27', '23:00', 12, 23, 'Йер перед переходом Эйваз'],
];

const META: Meta[] = [
  { id: 'count', group: 'data', name: '576 ликов в таблице', severity: 'error' },
  { id: 'pairs', group: 'data', name: '24 дома × 24 часа: без пропусков и дублей', severity: 'error' },
  { id: 'control', group: 'data', name: 'Контрольный лик Кано + Лагуз', severity: 'error' },
  { id: 'structure', group: 'data', name: 'Секции, зеркало, наказ и пароль у каждого лика', severity: 'error' },
  { id: 'stones', group: 'data', name: 'Камни разбора у каждого лика', severity: 'warn' },
  { id: 'runes', group: 'data', name: 'Даты и часы у всех 24 рун', severity: 'error' },
  { id: 'cycle', group: 'calendar', name: 'Периоды стыкуются в кольцо без щелей', severity: 'error' },
  { id: 'year', group: 'calendar', name: 'Каждый день года попадает ровно в один период', severity: 'error' },
  { id: 'hours', group: 'calendar', name: 'Каждый час 00–23 закреплён за одной руной', severity: 'error' },
  ...CASES.map((c, i): Meta => ({ id: 'case' + i, group: 'logic', name: `${c[0]} ${c[1]} → ${c[4]}`, severity: 'error' })),
  { id: 'roundtrip', group: 'write', name: 'Создание и удаление своего расклада (RLS)', severity: 'error' },
];

const REQUIRED_KEYS = ['archetype', 'foundation', 'soul', 'conflict', 'superpower', 'shadow', 'relationships', 'professions', 'nakaz'];

const initial = (): Record<string, RowState> =>
  Object.fromEntries(META.map((m) => [m.id, { status: 'pending' as Status, detail: '', ms: 0 }]));

const CSS = `
.selftest-root{scrollbar-width:thin;scrollbar-color:rgba(212,165,116,.45) rgba(255,255,255,.05);}
.selftest-root::-webkit-scrollbar{width:10px}
.selftest-root::-webkit-scrollbar-track{background:rgba(255,255,255,.04)}
.selftest-root::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(212,165,116,.55),rgba(107,78,155,.55));border-radius:8px;border:2px solid rgba(11,10,16,.9)}
.selftest-root::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,rgba(212,165,116,.9),rgba(107,78,155,.9))}
@keyframes st-pulse{0%,100%{opacity:.5}50%{opacity:1}}
`;

const StatusIcon: React.FC<{ status: Status }> = ({ status }) => {
  const size = 16;
  if (status === 'pass') return <CheckCircle2 size={size} style={{ color: '#34d399' }} />;
  if (status === 'fail') return <XCircle size={size} style={{ color: '#ef4444' }} />;
  if (status === 'warn') return <AlertTriangle size={size} style={{ color: '#fbbf24' }} />;
  if (status === 'running') return <Loader2 size={size} className="animate-spin" style={{ color: '#7dd3fc' }} />;
  return <MinusCircle size={size} style={{ color: 'rgba(232,226,217,.35)' }} />;
};

export const SelfTest: React.FC<{ userId: string }> = ({ userId }) => {
  const [results, setResults] = useState<Record<string, RowState>>(initial);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState('');
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);

  const summary = useMemo(() => {
    const vals = META.map((m) => results[m.id]);
    return {
      total: META.length,
      pass: vals.filter((v) => v.status === 'pass').length,
      fail: vals.filter((v) => v.status === 'fail').length,
      warn: vals.filter((v) => v.status === 'warn').length,
      skip: vals.filter((v) => v.status === 'skip').length,
      done: vals.filter((v) => v.status !== 'pending' && v.status !== 'running').length,
    };
  }, [results]);

  const runAll = async () => {
    if (busy.current) return;
    busy.current = true;
    setRunning(true);
    setResults(initial());
    setProgress('');

    const step = async (id: string, fn: () => Promise<{ ok: boolean; detail: string; skip?: boolean }>) => {
      setResults((r) => ({ ...r, [id]: { ...r[id], status: 'running' } }));
      const t0 = performance.now();
      let status: Status = 'pass';
      let detail = '';
      try {
        const res = await fn();
        if (res.skip) status = 'skip';
        else status = res.ok ? 'pass' : META.find((m) => m.id === id)!.severity === 'warn' ? 'warn' : 'fail';
        detail = res.detail;
      } catch (e) {
        status = 'fail';
        detail = e instanceof Error ? e.message : String(e);
      }
      setResults((r) => ({ ...r, [id]: { status, detail, ms: Math.round(performance.now() - t0) } }));
    };

    let runes: RuneRow[] = [];

    await step('runes', async () => {
      const { data, error } = await supabase.from('runes').select('id,name,symbol,period_start,period_end,hour_start').order('id');
      if (error) throw new Error(error.message);
      runes = (data ?? []) as RuneRow[];
      const bad: string[] = [];
      for (let id = 1; id <= 24; id++) {
        const r = runes.find((x) => x.id === id);
        if (!r) { bad.push(`нет руны ${id}`); continue; }
        if (!r.period_start || !r.period_end) bad.push(`${r.name}: нет дат периода`);
        if (r.hour_start !== EXPECTED_HOUR[id]) bad.push(`${r.name}: час ${r.hour_start} ≠ ${EXPECTED_HOUR[id]}`);
      }
      return { ok: runes.length === 24 && bad.length === 0, detail: bad.length ? bad.join('; ') : '24 руны; часы книги соблюдены (22→Отал, 23→Дагаз)' };
    });

    await step('count', async () => {
      const { count, error } = await supabase.from('archetypes').select('*', { count: 'exact', head: true });
      if (error) throw new Error(error.message);
      return { ok: count === 576, detail: `строк в archetypes: ${count}` };
    });

    await step('pairs', async () => {
      const { data, error } = await supabase.from('archetypes').select('rune_period_id,rune_hour_id').limit(1000);
      if (error) throw new Error(error.message);
      const seen = new Set<string>();
      const dup: string[] = [];
      for (const row of data ?? []) {
        const k = `${row.rune_period_id}-${row.rune_hour_id}`;
        if (seen.has(k)) dup.push(k);
        seen.add(k);
      }
      const missing: string[] = [];
      for (let p = 1; p <= 24; p++) for (let h = 1; h <= 24; h++) if (!seen.has(`${p}-${h}`)) missing.push(`${p}-${h}`);
      return {
        ok: dup.length === 0 && missing.length === 0,
        detail: missing.length ? `нет пар: ${missing.join(', ')}` : dup.length ? `дубли: ${dup.join(', ')}` : `уникальных пар: ${seen.size} из 576`,
      };
    });

    await step('control', async () => {
      const { data, error } = await supabase.from('archetypes').select('title').eq('rune_period_id', CONTROL_LIK.period).eq('rune_hour_id', CONTROL_LIK.hour).single();
      if (error) throw new Error(error.message);
      return { ok: data.title === CONTROL_LIK.title, detail: `«${data.title}»` };
    });

    setResults((r) => ({ ...r, structure: { ...r.structure, status: 'running' }, stones: { ...r.stones, status: 'running' } }));
    const tScan = performance.now();
    const structBad: string[] = [];
    const stoneBad: string[] = [];
    let scanned = 0;
    const PAGE = 100;
    let from = 0;
    for (;;) {
      const { data, error } = await supabase.from('archetypes')
        .select('id,rune_period_id,rune_hour_id,title,content,mirror,passphrase,today_task')
        .order('id').range(from, from + PAGE - 1);
      if (error) { structBad.push('запрос: ' + error.message); break; }
      if (!data || data.length === 0) break;
      for (const row of data as any[]) {
        const tag = `${row.rune_period_id}-${row.rune_hour_id}`;
        const c = row.content as Record<string, unknown> | null;
        const problems: string[] = [];
        if (!row.title) problems.push('пустой title');
        if (!c) problems.push('нет content');
        else {
          for (const k of REQUIRED_KEYS) if (!(k in c)) problems.push('нет ' + k);
          for (const k of Object.keys(c)) if (k.trim() !== k) problems.push('ключ с пробелом: ' + k);
        }
        for (const f of ['mirror', 'passphrase', 'today_task'] as const) {
          if (typeof row[f] !== 'string' || !row[f].trim()) problems.push('пустой ' + f);
        }
        if (problems.length) structBad.push(`${tag}: ${problems.join(', ')}`);
        const raz = (c as any)?.stones_razbor;
        if (!raz || !Array.isArray(raz.main) || raz.main.length === 0) stoneBad.push(tag);
      }
      scanned += data.length;
      from += PAGE;
      setProgress(`структура ликов: ${scanned}/576`);
      if (data.length < PAGE) break;
    }
    const scanMs = Math.round(performance.now() - tScan);
    setResults((r) => ({
      ...r,
      structure: {
        status: structBad.length ? 'fail' : 'pass',
        detail: structBad.length
          ? structBad.slice(0, 5).join(' | ') + (structBad.length > 5 ? ` …и ещё ${structBad.length - 5}` : '')
          : `проверено ${scanned} ликов: все секции, зеркало, наказ и пароль на месте, ключи без пробелов`,
        ms: scanMs,
      },
      stones: {
        status: stoneBad.length ? 'warn' : 'pass',
        detail: stoneBad.length ? `без камней разбора: ${stoneBad.join(', ')}` : `камни разбора у всех ${scanned} ликов`,
        ms: scanMs,
      },
    }));

    await step('cycle', async () => {
      const cal = runes.filter((r) => r.period_start && r.period_end);
      if (cal.length !== 24) return { ok: false, detail: `рун с датами: ${cal.length}/24` };
      const wraps = cal.filter((r) => r.period_start! > r.period_end!);
      if (wraps.length !== 1) return { ok: false, detail: `переходов через Новый год: ${wraps.length}, ожидался 1` };
      for (const r of cal) {
        const n = cal.filter((s) => s.period_start === r.period_end);
        if (n.length !== 1) return { ok: false, detail: `конец ${r.name} (${r.period_end}) стыкуется с ${n.length} периодами` };
      }
      let cur = wraps[0];
      for (let i = 0; i < 24; i++) {
        const next = cal.find((s) => s.period_start === cur.period_end);
        if (!next) return { ok: false, detail: 'обрыв кольца на ' + cur.name };
        cur = next;
      }
      return { ok: cur.id === wraps[0].id, detail: cur.id === wraps[0].id ? `кольцо из 24 периодов замкнуто; через Новый год: ${wraps[0].name}` : 'кольцо не замкнулось' };
    });

    await step('year', async () => {
      const bad: string[] = [];
      let days = 0;
      for (let m = 1; m <= 12; m++) {
        const dim = new Date(2000, m, 0).getDate();
        for (let d = 1; d <= dim; d++) {
          days++;
          const md = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          if (runes.filter((r) => inPeriod(md, r)).length !== 1) bad.push(md);
        }
      }
      return { ok: bad.length === 0, detail: bad.length ? `проблемные дни: ${bad.slice(0, 10).join(', ')}${bad.length > 10 ? '…' : ''}` : `${days} дней года → ровно один период каждый` };
    });

    await step('hours', async () => {
      const bad: number[] = [];
      for (let h = 0; h < 24; h++) if (runes.filter((r) => r.hour_start === h).length !== 1) bad.push(h);
      return { ok: bad.length === 0, detail: bad.length ? `часы без руны или с дублем: ${bad.join(', ')}` : '24 часа закреплены однозначно' };
    });

    for (let i = 0; i < CASES.length; i++) {
      const [d, t, p, h] = CASES[i];
      await step('case' + i, async () => {
        const pair = resolvePair(runes, d, t);
        if (!pair) return { ok: false, detail: 'руны не определены' };
        const ok = pair.period.id === p && pair.hour.id === h;
        return { ok, detail: `${pair.period.name} + ${pair.hour.name}${ok ? '' : ` (ожидалось id ${p} + ${h})`}` };
      });
    }

    await step('roundtrip', async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) return { ok: false, skip: true, detail: 'нет сессии — открой приложение обычным входом и повтори' };
      const { data: ins, error: e1 } = await supabase.from('divinations')
        .insert({ user_id: userId, question: '__selftest__', sphere: 'general', spread_count: 1, result: { runes: [] } })
        .select('id').single();
      if (e1) throw new Error('insert: ' + e1.message);
      const { data: del, error: e2 } = await supabase.from('divinations').delete().eq('id', ins.id).select('id');
      if (e2) throw new Error('delete: ' + e2.message);
      return { ok: (del?.length ?? 0) === 1, detail: 'тестовый расклад создан и удалён; RLS пропускает свои строки' };
    });

    setProgress('');
    setRunning(false);
    busy.current = false;
  };

  useEffect(() => { runAll(); }, [userId]);

  const buildReport = () => {
    const lines = [`Диагностика книги · ${new Date().toLocaleString('ru-RU')}`,
      `Итог: ${summary.pass} ок / ${summary.fail} ошибок / ${summary.warn} замечаний / ${summary.skip} пропущено`, ''];
    for (const g of GROUPS) {
      lines.push(`— ${g.title} —`);
      for (const m of META.filter((x) => x.group === g.id)) {
        const r = results[m.id];
        lines.push(`[${r.status.toUpperCase()}] ${m.name}${r.detail ? ' :: ' + r.detail : ''} (${r.ms} ms)`);
      }
      lines.push('');
    }
    return lines.join('\n');
  };

  const copyReport = async () => {
    const text = buildReport();
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const downloadReport = () => {
    const blob = new Blob([buildReport()], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `runes-selftest-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const pct = summary.total ? summary.pass / summary.total : 0;
  const CIRC = 2 * Math.PI * 26;
  const banner = running
    ? { text: 'Идёт проверка книги…', color: '#7dd3fc' }
    : summary.fail > 0
      ? { text: `Найдены проблемы: ${summary.fail}`, color: '#ef4444' }
      : summary.warn > 0
        ? { text: `Книга цела, замечаний: ${summary.warn}`, color: '#fbbf24' }
        : summary.done === summary.total
          ? { text: 'Книга цела: 576 пар, календарь и запись работают', color: '#34d399' }
          : { text: 'Ожидание запуска', color: 'rgba(232,226,217,.6)' };

  return (
    <div
      className="selftest-root fixed inset-0 overflow-y-auto"
      style={{
        color: '#e8e2d9',
        background: 'radial-gradient(1100px 560px at 18% -12%, rgba(107,78,155,0.28), transparent 60%), radial-gradient(900px 480px at 92% -4%, rgba(212,165,116,0.14), transparent 55%), #0b0a10',
      }}
    >
      <style>{CSS}</style>
      <div className="max-w-3xl mx-auto px-4 pt-6 pb-16">
        <motion.header initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} className="mb-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl" style={{ color: '#d4a574' }}>ᛟ</span>
            <span className="text-xs uppercase tracking-[0.2em] font-medium" style={{ color: '#d4a574' }}>Книга Ликов · диагностика</span>
          </div>
          <h1 className="text-3xl font-bold mb-2" style={{ background: 'linear-gradient(100deg, #e9c9a0, #d4a574 45%, #9b7fd4)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
            Проверка книги и календаря
          </h1>
          <p className="text-sm" style={{ color: 'rgba(232,226,217,.6)' }}>
            576 пар · кольцо периодов · часы · структура ликов · права записи. Данные книги не изменяются: тест записи создаёт и сразу удаляет свою строку.
          </p>
        </motion.header>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="rounded-2xl p-5 mb-4 flex items-center gap-5"
          style={{ background: 'linear-gradient(135deg, rgba(212,165,116,0.10), rgba(107,78,155,0.10))', border: '1px solid rgba(212,165,116,0.25)' }}>
          <svg width="64" height="64" viewBox="0 0 64 64" className="flex-shrink-0">
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
            <circle cx="32" cy="32" r="26" fill="none" stroke={banner.color} strokeWidth="6" strokeLinecap="round"
              strokeDasharray={`${pct * CIRC} ${CIRC}`} transform="rotate(-90 32 32)" style={{ transition: 'stroke-dasharray .5s ease, stroke .3s ease' }} />
            <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="700" fill="#e8e2d9">{summary.pass}</text>
          </svg>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold mb-2" style={{ color: banner.color }}>{banner.text}</div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="px-2 py-1 rounded-full" style={{ background: 'rgba(52,211,153,.12)', color: '#34d399' }}>ок {summary.pass}</span>
              <span className="px-2 py-1 rounded-full" style={{ background: 'rgba(239,68,68,.12)', color: '#ef4444' }}>ошибки {summary.fail}</span>
              <span className="px-2 py-1 rounded-full" style={{ background: 'rgba(251,191,36,.12)', color: '#fbbf24' }}>замечания {summary.warn}</span>
              <span className="px-2 py-1 rounded-full" style={{ background: 'rgba(255,255,255,.06)', color: 'rgba(232,226,217,.6)' }}>пропущено {summary.skip}</span>
              <span className="px-2 py-1 rounded-full" style={{ background: 'rgba(255,255,255,.06)', color: 'rgba(232,226,217,.6)' }}>{summary.done}/{summary.total}</span>
            </div>
            {progress && <div className="text-[11px] mt-2" style={{ color: '#7dd3fc', animation: 'st-pulse 1.2s ease-in-out infinite' }}>{progress}</div>}
          </div>
        </motion.div>

        <div className="sticky top-0 z-10 -mx-4 px-4 py-3 mb-5 flex flex-wrap items-center gap-2 backdrop-blur-md"
          style={{ background: 'rgba(11,10,16,0.82)', borderBottom: '1px solid rgba(212,165,116,0.18)' }}>
          <button onClick={runAll} disabled={running}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #d4a574, #b8864f)', color: '#1a1408', boxShadow: '0 6px 18px rgba(212,165,116,0.25)' }}>
            <RefreshCw size={15} className={running ? 'animate-spin' : ''} /> Запустить снова
          </button>
          <button onClick={() => setOnlyProblems((v) => !v)} aria-pressed={onlyProblems}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
            style={{ background: onlyProblems ? 'rgba(239,68,68,.14)' : 'rgba(255,255,255,.05)', color: onlyProblems ? '#fca5a5' : 'rgba(232,226,217,.8)', border: `1px solid ${onlyProblems ? 'rgba(239,68,68,.4)' : 'rgba(255,255,255,.08)'}` }}>
            <Filter size={14} /> Только проблемы
          </button>
          <button onClick={copyReport} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
            style={{ background: 'rgba(255,255,255,.05)', color: 'rgba(232,226,217,.8)', border: '1px solid rgba(255,255,255,.08)' }}>
            <Copy size={14} /> {copied ? 'Скопировано ✓' : 'Копировать отчёт'}
          </button>
          <button onClick={downloadReport} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
            style={{ background: 'rgba(255,255,255,.05)', color: 'rgba(232,226,217,.8)', border: '1px solid rgba(255,255,255,.08)' }}>
            <Download size={14} /> Скачать
          </button>
        </div>

        <div className="space-y-4">
          {GROUPS.map((g, gi) => {
            const metas = META.filter((m) => m.group === g.id);
            const visible = onlyProblems ? metas.filter((m) => ['fail', 'warn', 'skip'].includes(results[m.id].status)) : metas;
            if (onlyProblems && visible.length === 0) return null;
            const passed = metas.filter((m) => results[m.id].status === 'pass').length;
            const Icon = g.icon;
            return (
              <motion.section key={g.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + gi * 0.05 }}
                className="rounded-2xl overflow-hidden"
                style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(212,165,116,0.16)' }}>
                <div className="flex items-center gap-2 px-5 py-3" style={{ background: 'linear-gradient(90deg, rgba(212,165,116,0.10), rgba(107,78,155,0.08))', borderBottom: '1px solid rgba(212,165,116,0.14)' }}>
                  <Icon size={16} style={{ color: '#d4a574' }} />
                  <h2 className="text-sm font-semibold flex-1">{g.title}</h2>
                  <span className="text-[11px]" style={{ color: 'rgba(232,226,217,.55)' }}>{passed}/{metas.length}</span>
                </div>
                <div>
                  {visible.map((m, i) => {
                    const r = results[m.id];
                    return (
                      <motion.div key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                        className="flex items-start gap-3 px-5 py-3"
                        style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.05)', animation: r.status === 'running' ? 'st-pulse 1.2s ease-in-out infinite' : undefined }}>
                        <span className="mt-0.5 flex-shrink-0"><StatusIcon status={r.status} /></span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium leading-snug">{m.name}</div>
                          {r.detail && <div className="text-xs mt-1 leading-relaxed break-words" style={{ color: r.status === 'fail' ? '#fca5a5' : r.status === 'warn' ? '#fcd34d' : 'rgba(232,226,217,.55)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>{r.detail}</div>}
                        </div>
                        {r.ms > 0 && <span className="text-[10px] mt-1 flex-shrink-0" style={{ color: 'rgba(232,226,217,.4)' }}>{r.ms} ms</span>}
                      </motion.div>
                    );
                  })}
                </div>
              </motion.section>
            );
          })}
        </div>

        <p className="text-[11px] mt-6 leading-relaxed" style={{ color: 'rgba(232,226,217,.45)' }}>
          Проверки читают книгу через тот же клиент и те же политики, что и приложение. Отчёт можно скопировать или скачать и приложить к сообщению об ошибке.
        </p>
      </div>
    </div>
  );
};