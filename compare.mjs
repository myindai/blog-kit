// Compares the site just built with the one that is public. Most days a blog has nothing new, and then nothing is published.
import fs from 'node:fs';
const built = JSON.parse(fs.readFileSync(`${process.argv[2]}/live.json`, 'utf8'));
let old = null;
try { const r = await fetch(`${built.url}live.json?t=${Date.now()}`); if (r.ok) old = await r.json(); } catch { /* first time, or the site is not up yet */ }
const list = (x) => (x ? x.articles.map((a) => a.slug).sort().join() : '');
const fresh = built.articles.filter((a) => !old?.articles.some((b) => b.slug === a.slug));
const publish = process.env.FORCE === 'true' || list(old) !== list(built);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\nurl=${built.url}\n`);
const text = `${built.title}: ${built.articles.length} public. New today: ${fresh.map((a) => a.title).join(', ') || 'none'}. ${publish ? 'Publishing.' : 'Nothing to publish.'}`;
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
