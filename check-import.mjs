import { readFileSync, readdirSync } from 'node:fs';
const files = readdirSync('import').filter(f => /^part_\d+\.sql$/.test(f)).sort();
const BAD = [/UPD\s+ATE/i, /EXCLUD\s+ED/i, /passp\s+hrase/i, /\btit\s+le\b/i, /"\w+\s+"\s*:/];
let bad = 0;
for (const f of files) {
  const s = readFileSync('import/' + f, 'utf8');
  const n = (s.match(/INSERT INTO public\.archetypes/g) || []).length;
  const hits = BAD.filter(r => r.test(s)).map(r => r.source);
  const ok = n === 24 && hits.length === 0;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${f} inserts=${n}${hits.length ? '  повреждения: ' + hits.join(', ') : ''}`);
}
console.log(bad ? `\n${bad} файлов повреждено` : '\nВсе файлы целые');