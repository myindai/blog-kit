import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../build.mjs';
import { today } from '../articles.mjs';

const filler = 'Read this line slowly and then try it once more tomorrow. '.repeat(60);
function blog(articles) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-'));
  for (const d of ['articles', 'covers', 'assets']) fs.mkdirSync(path.join(dir, d));
  fs.writeFileSync(path.join(dir, 'blog.json'), JSON.stringify({ app: 't', repo: 'o/t', origin: 'https://o.github.io', base: '/t/', hub: '/t/', name: 'T', title: 'T blog', description: 'About T.', job: 'j', text: 't', site: 'https://t.example', store: 'https://s.example', get: ['Get', 'https://s.example'], getLong: 'Get it', nav: [], legal: [], family: [], bg: '#fff', indexnow: 'abc123' }));
  fs.writeFileSync(path.join(dir, 'assets/theme.css'), '@font-face{src:url({{ASSETS}}/font.woff2)}');
  for (const f of ['assets/font.woff2', 'assets/icon.jpg', 'covers/_default.svg']) fs.writeFileSync(path.join(dir, f), 'x');
  for (const [slug, a] of Object.entries(articles)) {
    for (const x of ['svg', 'png']) fs.writeFileSync(path.join(dir, 'covers', `${slug}.${x}`), 'x');
    const s = { title: `Title ${slug}`, meta_title: slug, description: 'd'.repeat(120), date: '2026-01-01', checked: true, ...a };
    const body = a.body ?? `${filler}\n\n## FAQ\n\n### Is it **free**?\n\nYes, see [this](https://a.example/x).\n\n## Sources\n\n- [A](https://a.example)`;
    delete s.body;
    fs.writeFileSync(path.join(dir, 'articles', `${slug}.md`), `---\n${Object.entries(s).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}\n`);
  }
  return { dir, out: path.join(dir, '_site') };
}
const page = (b, f) => fs.readFileSync(path.join(b.out, f), 'utf8');
const everything = (d) => fs.readdirSync(d, { recursive: true }).filter((f) => fs.statSync(path.join(d, f)).isFile()).map((f) => f + fs.readFileSync(path.join(d, f), 'utf8')).join('\n');

test('only checked articles whose day has come are public, and nothing of the others leaks', () => {
  const b = blog({ now: {}, tomorrow: { date: '2026-01-03', title: 'Secret future' }, unchecked: { checked: false, title: 'Secret unchecked' } });
  const r = build({ ...b, day: '2026-01-02' });
  assert.deepEqual(r.live.map((a) => a.slug), ['now']);
  assert.doesNotMatch(everything(b.out), /Secret|tomorrow\/|unchecked/);
  build({ ...b, day: '2026-01-03' });
  assert.ok(fs.existsSync(path.join(b.out, 'tomorrow/index.html')));
});
test('a link to a waiting article is plain text until it is public', () => {
  const body = `${filler} See [the other one](article:later).\n\n## Sources\n\n- [A](https://a.example)`;
  const b = blog({ first: { body }, later: { date: '2026-01-05' } });
  build({ ...b, day: '2026-01-02' });
  assert.match(page(b, 'first/index.html'), /See the other one\./);
  build({ ...b, day: '2026-01-05' });
  assert.match(page(b, 'first/index.html'), /<a href="\/t\/later\/">the other one<\/a>/);
});
test('a link to a draft that is not in the public repository does not stop the build', () => {
  const b = blog({ xy: { body: `${filler} See [the draft](article:nope).\n\n## Sources\n\n- [A](https://a.example)` } });
  build({ ...b, day: '2026-01-02' });
  assert.match(page(b, 'xy/index.html'), /See the draft\./);
});
test('pages carry what search engines need', () => {
  const b = blog({ one: {} });
  build({ ...b, day: '2026-01-02' });
  const h = page(b, 'one/index.html');
  assert.match(h, /<link rel="canonical" href="https:\/\/o\.github\.io\/t\/one\/">/);
  assert.match(h, /og:image" content="https:\/\/o\.github\.io\/t\/assets\/covers\/one\.png"/);
  const ld = [...h.matchAll(/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(ld.map((x) => x['@type']), ['BlogPosting', 'BreadcrumbList', 'FAQPage']);
  assert.deepEqual(ld[2].mainEntity[0].acceptedAnswer.text, 'Yes, see this.');
  assert.match(page(b, 'sitemap.xml'), /https:\/\/o\.github\.io\/t\/one\//);
  assert.match(page(b, 'feed.xml'), /<item>/);
  assert.equal(page(b, 'abc123.txt'), 'abc123');
  assert.doesNotMatch(h, /\{\{ASSETS\}\}|undefined/);
});
test('a broken article stops the build instead of going out', () => {
  for (const [body, why] of [['short', /words/], [`${filler} <script>x</script>\n\n## Sources`, /HTML/], [`${filler} [x](/a)\n\n## Sources`, /https/], [filler, /Sources/]]) {
    assert.throws(() => build({ ...blog({ xy: { body } }), day: '2026-01-02' }), why);
  }
});
test('an unchecked article with mistakes does not stop the others', () => {
  const b = blog({ ok: {}, draft: { checked: false, body: 'short' } });
  assert.equal(build({ ...b, day: '2026-01-02' }).live.length, 1);
});
test('the day changes at midnight in India', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-01-01T18:29:00Z') });
  assert.equal(today(), '2026-01-01');
  t.mock.timers.setTime(Date.parse('2026-01-01T18:30:00Z'));
  assert.equal(today(), '2026-01-02');
});
