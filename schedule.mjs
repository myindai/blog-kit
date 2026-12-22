// node schedule.mjs <blog folder> <blog folder> …
// Moves checked drafts (drafts/) into the public folder (articles/), at most one new article a day over all blogs together.
// A draft keeps its planned day when that day is still free and ahead; otherwise it gets the next free day.
// Articles that are not checked go back to drafts/, which git ignores, so they never reach the public repository.
import fs from 'node:fs';
import path from 'node:path';
import { parse, problems, today } from './articles.mjs';

export function schedule(dirs, day = today()) {
  const all = dirs.flatMap((dir) => ['articles', 'drafts'].flatMap((f) => {
    fs.mkdirSync(path.join(dir, f), { recursive: true });
    return fs.readdirSync(path.join(dir, f)).filter((n) => n.endsWith('.md')).map((n) => ({ dir, folder: f, name: n, file: path.join(dir, f, n) }));
  })).map((x) => ({ ...x, a: parse(fs.readFileSync(x.file, 'utf8'), x.name.slice(0, -3)) }));
  const moved = [];
  const move = (x, folder) => { const to = path.join(x.dir, folder, x.name); fs.renameSync(x.file, to); x.file = to; x.folder = folder; moved.push(`${path.basename(x.dir)}/${x.a.slug} -> ${folder}`); };
  for (const x of all) if (x.folder === 'articles' && !x.a.checked) move(x, 'drafts');
  const taken = new Set(all.filter((x) => x.folder === 'articles').map((x) => x.a.date));
  const ready = all.filter((x) => x.folder === 'drafts' && x.a.checked).sort((p, q) => (p.a.date < q.a.date ? -1 : p.a.date > q.a.date ? 1 : p.a.slug < q.a.slug ? -1 : 1));
  for (const x of ready) {
    const slugs = new Set(all.filter((y) => y.dir === x.dir).map((y) => y.a.slug));
    const bad = problems(x.a, slugs);
    if (bad.length) { moved.push(`${x.a.slug} stays a draft: ${bad.join('; ')}`); continue; }
    let d = x.a.date;
    const next = (s) => new Date(Date.parse(`${s}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
    if (d <= day) d = next(day);
    while (taken.has(d)) d = next(d);
    taken.add(d);
    if (d !== x.a.date) { fs.writeFileSync(x.file, fs.readFileSync(x.file, 'utf8').replace(/^date: .*$/m, `date: ${JSON.stringify(d)}`)); x.a.date = d; }
    move(x, 'articles');
  }
  return { moved, all };
}
if (import.meta.url === `file://${process.argv[1]}`) console.log(schedule(process.argv.slice(2).map((d) => path.resolve(d))).moved.join('\n') || 'Nothing to move.');
