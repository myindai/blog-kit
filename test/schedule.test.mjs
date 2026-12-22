import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { schedule } from '../schedule.mjs';
const body = `${'Read this line slowly and then try it once more tomorrow. '.repeat(60)}\n\n## Sources\n\n- [A](https://a.example)`;
function put(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sched-'));
  for (const [f, date, checked] of files) { fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(dir, `${f}.md`), `---\ntitle: "T"\nmeta_title: "T"\ndescription: ${JSON.stringify('d'.repeat(120))}\ndate: "${date}"\nchecked: ${checked}\n---\n\n${body}\n`); }
  return dir;
}
const dates = (r) => Object.fromEntries(r.all.filter((x) => x.folder === 'articles').map((x) => [x.a.slug, x.a.date]));
test('one new article a day over all blogs, planned days kept, late ones get the next free day', () => {
  const a = put([['articles/live', '2026-01-01', true], ['drafts/plan', '2026-01-05', true], ['drafts/late', '2025-12-01', true]]);
  const b = put([['drafts/same', '2026-01-05', true], ['drafts/no', '2026-01-03', false]]);
  assert.deepEqual(dates(schedule([a, b], '2026-01-02')), { live: '2026-01-01', plan: '2026-01-05', late: '2026-01-03', same: '2026-01-06' });
});
test('an article that is not checked leaves the public folder', () => {
  const a = put([['articles/x', '2026-01-09', false]]);
  schedule([a], '2026-01-02');
  assert.ok(fs.existsSync(path.join(a, 'drafts/x.md')) && !fs.existsSync(path.join(a, 'articles/x.md')));
});
test('a mistyped article link is caught before the article leaves drafts', () => {
  const a = put([['drafts/xy', '2026-01-09', true]]);
  fs.appendFileSync(path.join(a, 'drafts/xy.md'), '\nSee [this](article:typo).\n');
  assert.match(schedule([a], '2026-01-02').moved.join(), /stays a draft: links to an unknown article/);
});
