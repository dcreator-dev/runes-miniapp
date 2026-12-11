import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// ===== Словарь рун (учитывает написание книги: Феу, Кано, Йер) =====
const RUNE_ID = {
  'феху':1,'феу':1,'уруз':2,'турисаз':3,'ансуз':4,'райдо':5,
  'кеназ':6,'кано':6,'гебо':7,'вуньо':8,'хагалаз':9,'наутиз':10,
  'иса':11,'йера':12,'йер':12,'эйваз':13,'перт':14,'альгиз':15,
  'соулу':16,'тейваз':17,'беркана':18,'эваз':19,'манназ':20,
  'лагуз':21,'ингуз':22,'дагаз':23,'отал':24
};
const MONTHS = {'января':1,'февраля':2,'марта':3,'апреля':4,'мая':5,'июня':6,
  'июля':7,'августа':8,'сентября':9,'октября':10,'ноября':11,'декабря':12};
const rid = n => RUNE_ID[String(n).toLowerCase().replace(/ё/g,'е')];
const mmdd = (d,m) => `${String(MONTHS[m.toLowerCase()]).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

let text = readFileSync('book.txt','utf8').replace(/\r/g,'').replace(/\u00A0/g,' ');

// ===== Маркеры секций (расклеиваем слипшийся текст) =====
const MAIN = [
  ['archetype',   'Архетип\\.'],
  ['foundation',  '1\\.\\s*Фундамент\\.'],
  ['soul',        '2\\.\\s*Душа и воля\\.'],
  ['conflict',    '3\\.\\s*Конфликт внутри\\.'],
  ['superpower',  '4\\.\\s*Суперсила\\.'],
  ['shadow',      '5\\.\\s*Теневая сторона\\.'],
  ['relationships','6\\.\\s*Отношения\\.'],
  ['professions', 'Профессии и среды\\.'],
  ['nakaz',       '7\\.\\s*Наказ\\.?'],
  ['passphrase',  'Фраза-пароль\\.'],
  ['mirror',      'Зеркало\\.'],
  ['today',       'На что обратить внимание\\.'],
];
const STONE = [
  ['conflict', 'Каменный ключ конфликта:'],
  ['superpower','Каменный ключ силы:'],
  ['shadow',   'Каменный стоп-лист:'],
  ['relationships','Каменный ключ отношений:'],
  ['razbor',   'Каменный ключ разбора:'],
];
for (const [,src] of [...MAIN, ...STONE])
  text = text.replace(new RegExp('([^\\n])(' + src + ')','g'), '$1\n$2');

// ===== Титул каждого лика =====
const META = /Руна периода:\s*([А-Яа-яЁё]+)\s*\((\d{1,2})\s+([а-яё]+)\s*[–—-]\s*(\d{1,2})\s+([а-яё]+)\)\s*·\s*руна часа:\s*([А-Яа-яЁё]+)\s*\((\d{1,2}):00\s*[–—-]\s*\d{1,2}:59\)\s*·\s*знак:\s*([А-Яа-яЁё]+),\s*(первая|вторая|третья)\s+декада\s*\(управитель\s+([А-Яа-яЁё]+)\)\s*·\s*(женский|мужской)\s+лик/g;

const DEC = {'первая':1,'вторая':2,'третья':3};
const metas = [...text.matchAll(META)];
const liks = [], problems = [], calendar = {}, hours = {};

const lines = s => s.split('\n').map(x=>x.trim().replace(/^[•·]\s*/,'')).filter(Boolean);;
const subtitle = s => { const m = s.match(/^\s*«([^»]+)»\.?/); return m ? m[1] : null; };
const stripSub = s => s.replace(/^\s*«[^»]+»\.?\s*/,'').replace(/^[^\n]*\.\s*\n/,'');

function parseRazbor(s){
  const out = {raw:s, main:[], decan:[], metals:[], caution:[]};
  for (const part of s.split(';')){
    const kv = part.split(/\s+—\s+/); if (kv.length < 2) continue;
    const key = kv[0].trim().toLowerCase();
    const items = kv[1].split(':')[0].split(/,\s*|\s+и\s+/).map(x=>x.trim().replace(/[.,;]+$/,'')).filter(Boolean);
    if (key.startsWith('главн') || key.startsWith('руна')) out.main.push(...items);
    else if (key.includes('декад')) out.decan.push(...items);
    else if (key.includes('металл')) out.metals.push(...items);
    else if (key.includes('осторожн')) out.caution.push(...items);
  }
  return out;
}

for (let i = 0; i < metas.length; i++){
  const m = metas[i];
  const [, pName, d1, mo1, d2, mo2, hName, hh, sign, dec, ruler, gender] = m;
  const p = rid(pName), h = rid(hName);
  if (!p || !h){ problems.push(`Неизвестная руна: ${pName}/${hName} @ ${m.index}`); continue; }

  const prefix = text.slice(0, m.index);
  const t = prefix.match(/«([^»]+)»\s*$/);
  const title = t ? t[1] : `${pName} × ${hName}`;

  let body = text.slice(m.index + m[0].length, i+1 < metas.length ? metas[i+1].index : text.length);
  body = body.replace(/\nДом \d{2}\.[\s\S]*$/,'').replace(/«[^»]+»\s*$/,'');

  // сегменты по маркерам
  const hits = [];
  for (const [key,src] of MAIN){ const r = new RegExp(src); const idx = body.search(r);
    if (idx >= 0) hits.push({key, idx, len: body.match(r)[0].length, stone:false}); }
  for (const [key,src] of STONE){ const idx = body.indexOf(src);
    if (idx >= 0) hits.push({key, idx, len: src.length, stone:true}); }
  hits.sort((a,b)=>a.idx-b.idx);

  const seg = {}, stoneSeg = {};
  for (let j = 0; j < hits.length; j++){
    const s = body.slice(hits[j].idx + hits[j].len, j+1 < hits.length ? hits[j+1].idx : body.length).trim();
    if (hits[j].stone) stoneSeg[hits[j].key] = s; else seg[hits[j].key] = s;
  }

  const razbor = stoneSeg.razbor ? parseRazbor(stoneSeg.razbor) : null;
  const prof = seg.professions || '';
  const bloom = (prof.match(/(?:Где расцветает:|Расцветает там, где[^:]*:)\s*([^\n]+)/)||[])[1] || '';
  const tight = (prof.match(/(?:Где тесно:|Ей тесно там, где|Тесно там, где)\s*([^\n]+)/)||[])[1] || '';

  const content = {
    archetype: seg.archetype || '',
    foundation: {subtitle: subtitle(seg.foundation||''), lines: lines(stripSub(seg.foundation||''))},
    soul: {subtitle: subtitle(seg.soul||''), lines: lines(stripSub(seg.soul||''))},
    conflict: {lines: lines(seg.conflict||''), stones: stoneSeg.conflict || null},
    superpower: {subtitle: subtitle(seg.superpower||''), lines: lines(stripSub(seg.superpower||'')), stones: stoneSeg.superpower || null},
    shadow: {lines: lines((seg.shadow||'').replace(/^Что разрушает её\.\s*/,'')), stones_stop: stoneSeg.shadow || null},
    relationships: {lines: lines((seg.relationships||'').replace(/^С мужчиной, с женщиной, в дружбе\.\s*/,'')), stones: stoneSeg.relationships || null},
    professions: {bloom, tight},
    nakaz: seg.nakaz || '',
    stones_razbor: razbor
  };

  const scene = (seg.archetype||'').split('\n')[0] || title;
  const mirror = (seg.mirror||'').replace(/^мужской лик\.\s*/i,'').trim();
  const keywords = bloom ? bloom.split(',').map(x=>x.trim()).filter(Boolean) : [];

  liks.push({p, h, title, scene, content, mirror, keywords,
    passphrase: (seg.passphrase||'').trim(),
    today: (seg.today||'').trim(),
    sign, dec: DEC[dec], ruler, hour: +hh, gender,
    ps: mmdd(d1,mo1), pe: mmdd(d2,mo2)});

  // календарь + проверка согласованности
  const cal = {ps: mmdd(d1,mo1), pe: mmdd(d2,mo2), sign, dec: DEC[dec], ruler};
  if (calendar[p] && JSON.stringify(calendar[p]) !== JSON.stringify(cal))
    problems.push(`Конфликт календаря для руны ${pName} (id ${p}): ${JSON.stringify(calendar[p])} vs ${JSON.stringify(cal)} — лик «${title}»`);
  calendar[p] = cal;
  if (hours[h] !== undefined && hours[h] !== +hh)
    problems.push(`Конфликт часа для руны ${hName} (id ${h}): ${hours[h]} vs ${hh}`);
  hours[h] = +hh;
}

// ===== Отчёт =====
const seen = new Set(), dups = [];
for (const l of liks){ const k = `${l.p}-${l.h}`; if (seen.has(k)) dups.push(k); seen.add(k); }
const missing = [];
for (let p = 1; p <= 24; p++) for (let h = 1; h <= 24; h++)
  if (!seen.has(`${p}-${h}`)) missing.push(`${p}-${h}`);

// ===== SQL =====
const q = s => `$lik$${s}$lik$`;
mkdirSync('import', {recursive:true});

let calSql = '-- Календарь из книги\n';
for (const [id, c] of Object.entries(calendar))
  calSql += `UPDATE public.runes SET period_start='${c.ps}', period_end='${c.pe}', zodiac_sign=${q(c.sign)}, zodiac_decan=${c.dec}, decan_ruler=${q(c.ruler)} WHERE id=${id};\n`;
for (const [id, hh] of Object.entries(hours))
  calSql += `UPDATE public.runes SET hour_start=${hh} WHERE id=${id};\n`;
writeFileSync('import/part_00_calendar.sql', calSql);

const byHouse = {};
for (const l of liks) (byHouse[l.p] ??= []).push(l);
const houses = Object.keys(byHouse).map(Number).sort((a,b)=>a-b);
houses.forEach((p, i) => {
  let sql = `-- Дом ${String(p).padStart(2,'0')} · ${byHouse[p].length} ликов\n`;
  if (i === 0) sql += 'TRUNCATE TABLE public.archetypes RESTART IDENTITY;\n\n';
  for (const l of byHouse[p]){
    sql += `INSERT INTO public.archetypes
(rune_period_id, rune_hour_id, title, description, keywords, content, mirror, passphrase, today_task, stones, stones_help, stones_avoid, zodiac_sign, zodiac_decan, decan_ruler, hour_start, gender)
VALUES (${l.p}, ${l.h}, ${q(l.title)}, ${q(l.scene)}, ${q('{'+l.keywords.join(',')+'}')}, ${q(JSON.stringify(l.content))}::jsonb, ${q(l.mirror)}, ${q(l.passphrase)}, ${q(l.today)}, ${q(JSON.stringify(l.content.stones_razbor))}::jsonb, ${q('{'+(l.content.stones_razbor?.main||[]).join(',')+'}')}, ${q('{'+(l.content.stones_razbor?.caution||[]).join(',')+'}')}, ${q(l.sign)}, ${l.dec}, ${q(l.ruler)}, ${l.hour}, 'female')
ON CONFLICT (rune_period_id, rune_hour_id) DO UPDATE SET
  title=EXCLUDED.title, description=EXCLUDED.description, keywords=EXCLUDED.keywords,
  content=EXCLUDED.content, mirror=EXCLUDED.mirror, passphrase=EXCLUDED.passphrase,
  today_task=EXCLUDED.today_task, stones=EXCLUDED.stones, stones_help=EXCLUDED.stones_help,
  stones_avoid=EXCLUDED.stones_avoid, zodiac_sign=EXCLUDED.zodiac_sign,
  zodiac_decan=EXCLUDED.zodiac_decan, decan_ruler=EXCLUDED.decan_ruler,
  hour_start=EXCLUDED.hour_start, gender=EXCLUDED.gender;\n\n`;
  }
  writeFileSync(`import/part_${String(i+1).padStart(2,'0')}.sql`, sql);
});

const report = [
  `Ликов распознано: ${liks.length} / 576`,
  `Дублей пар: ${dups.length ? dups.join(', ') : 'нет'}`,
  `Отсутствуют пары (${missing.length}): ${missing.join(', ') || 'нет'}`,
  `Проблемы (${problems.length}):`, ...problems
].join('\n');
writeFileSync('import/report.txt', report);
console.log(report);
console.log(`\nФайлы: import/part_00_calendar.sql + ${houses.length} файлов домов`);