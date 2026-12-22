// node check.mjs <blog address> [--announce]
// Opens every page, picture and feed of a public blog. --announce sends the newest addresses to IndexNow (Bing and others).
const root = process.argv[2];
const get = async (u) => { for (let i = 0; i < 6; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (r.ok) return r; } catch { /* try again */ } await new Promise((r) => setTimeout(r, 5000)); } throw new Error(`does not open: ${u}`); };
const live = await (await get(`${root}live.json?t=${Date.now()}`)).json();
const bad = [];
const one = async (u, test) => { try { const r = await get(u); if (test && !test(await r.text())) bad.push(`wrong content: ${u}`); } catch (e) { bad.push(e.message); } };
await one(root, (h) => live.articles.every((a) => h.includes(a.slug)));
await one(`${root}sitemap.xml`, (x) => live.articles.every((a) => x.includes(`<loc>${a.url}</loc>`)));
await one(`${root}feed.xml`, (x) => x.includes('<rss'));
for (const a of live.articles) {
  await Promise.all([one(a.url, (h) => h.includes(`rel="canonical" href="${a.url}"`) && h.includes('BlogPosting')), one(`${root}assets/covers/${a.slug}.png`), one(`${root}assets/covers/${a.slug}.svg`)]);
}
console.log(bad.length ? bad.join('\n') : `All ${live.articles.length} articles of ${live.title} open.`);
if (bad.length) process.exit(1);
if (process.argv.includes('--announce')) {
  const newest = live.articles.slice(0, 1).map((a) => a.date)[0];
  const urls = [root, ...live.articles.filter((a) => a.date === newest).map((a) => a.url)];
  const key = process.env.INDEXNOW_KEY || (await (await get(`${root}indexnow.txt`)).text()).trim();
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(root).host, key, keyLocation: `${root}${key}.txt`, urlList: urls }) });
  console.log(`IndexNow answered ${r.status} for ${urls.length} addresses`); // 200 or 202 is fine; a refusal does not undo the publishing
}
