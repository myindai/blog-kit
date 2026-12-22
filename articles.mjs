// Reads one blog: its settings and its articles. An article is public only when its date has come and it was checked.
import fs from 'node:fs';
import path from 'node:path';

export const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // the calendar runs on India time

export function parse(raw, slug) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${slug}: the settings block at the top is missing`);
  const a = { slug, body: m[2].trim() };
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`${slug}: cannot read "${line}"`);
    a[line.slice(0, i).trim()] = JSON.parse(line.slice(i + 1).trim());
  }
  return a;
}

export function read(dir) {
  const blog = JSON.parse(fs.readFileSync(path.join(dir, 'blog.json'), 'utf8'));
  const articles = fs.readdirSync(path.join(dir, 'articles')).filter((f) => f.endsWith('.md'))
    .map((f) => parse(fs.readFileSync(path.join(dir, 'articles', f), 'utf8'), f.slice(0, -3)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? -1 : 1));
  return { blog, articles };
}

export const isLive = (a, day) => a.checked === true && a.date <= day;

// Rules a machine can check. slugs: all known articles, given when scheduling; the public build doesn't know the drafts.
// Facts are checked by a reader, who then sets checked to true.
export function problems(a, slugs) {
  const p = [];
  const words = a.body.split(/\s+/).length;
  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(a.slug)) p.push('the file name must be lower case words and dashes');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '')) p.push('date must look like 2026-12-23');
  if (typeof a.checked !== 'boolean') p.push('checked must be true or false');
  if (!a.title) p.push('title is missing');
  if ((a.meta_title || '').length > 65) p.push(`meta_title is ${a.meta_title.length} characters, 65 is the most`);
  const d = (a.description || '').length;
  if (d < 90 || d > 170) p.push(`description is ${d} characters, it should be 90 to 170`);
  if (words < 500) p.push(`only ${words} words`);
  if (/^# /m.test(a.body)) p.push('the title belongs in the settings, not in a # heading');
  if (/<\/?[a-z][^>]*>/i.test(a.body.replace(/`[^`]*`/g, ''))) p.push('HTML is not allowed in articles');
  if (/—/.test(a.body)) p.push('has a long dash');
  if (!/^## Sources/m.test(a.body)) p.push('has no Sources section');
  if (/\b(delve|seamless|game-changer|lorem ipsum)\b|\[FILL|TODO/i.test(a.body)) p.push('has filler words or an unfinished part');
  for (const m of a.body.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (m[1].startsWith('article:')) { if (slugs && !slugs.has(m[1].slice(8))) p.push(`links to an unknown article: ${m[1]}`); }
    else if (!/^(https:\/\/|mailto:|#)/.test(m[1])) p.push(`link must start with https: ${m[1]}`);
  }
  return p;
}

// The questions under "## FAQ" (or "Questions"), as plain text, for search engines.
export function faq(body) {
  const part = body.split(/^## /m).find((s) => /^(faq|questions|common questions|frequently)/i.test(s));
  if (!part) return [];
  const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  return part.split(/^### /m).slice(1).map((s) => { const [q, ...r] = s.split('\n'); return { q: plain(q), a: plain(r.join(' ')) }; }).filter((x) => x.a);
}
