// node hub.mjs <hub folder> --out <folder>
// The front page over all blogs. It reads each blog's public live.json, so it only ever lists what is really there.
import fs from 'node:fs';
import path from 'node:path';
import { setup, page, esc } from './design.mjs';
const dir = path.resolve(process.argv[2]); const out = path.resolve(process.argv[process.argv.indexOf('--out') + 1]);
const hub = JSON.parse(fs.readFileSync(path.join(dir, 'hub.json'), 'utf8'));
const load = async (u) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(`${u}live.json?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.json(); } catch { /* again */ } await new Promise((r) => setTimeout(r, 4000)); } throw new Error(`cannot read ${u}live.json`); };
const blogs = await Promise.all(hub.blogs.map(load));
const css = fs.readFileSync(path.join(dir, 'assets/theme.css'), 'utf8').replaceAll('{{ASSETS}}', '/assets')
  + '.blog{padding:44px 0;border-top:1px solid var(--line)}.blog header{display:grid;grid-template-columns:64px 1fr auto;gap:18px;align-items:center;margin-bottom:26px}.blog header img{border-radius:15px}.blog header p{margin:4px 0 0;color:var(--soft)}.blog h2{font-size:calc(31px*var(--k))}.intro{padding-top:56px;padding-bottom:48px}.intro h1{font-size:calc(clamp(38px,5.4vw,66px)*var(--k));max-width:18ch}.intro p{font-size:20px;max-width:60ch;color:var(--soft)}@media(max-width:640px){.blog header{grid-template-columns:52px 1fr}.blog header .btn{grid-column:1/-1;justify-self:start}}';
setup({ ...hub, base: '/', family: [], hub: '/' }, css, []);
const card = (b, a) => `<a class="card" href="${esc(a.url)}"><div class="pic"><img src="${esc(b.url)}assets/covers/${esc(a.slug)}.svg" width="1200" height="630" alt="" loading="lazy" decoding="async"></div><h3>${esc(a.title)}</h3></a>`;
const body = `<header class="top"><div class="w"><a class="brand" href="/"><img src="/assets/icon.jpg" width="36" height="36" alt="">Myind AI blogs</a><nav aria-label="Main"><a href="https://www.myind.ai">About Myind AI</a><a href="https://github.com/myind-ai/blog-kit">Source on GitHub</a></nav></div></header><main class="w"><section class="intro"><h1>${esc(hub.title)}</h1><p>${esc(hub.description)}</p></section>${blogs.map((b) => `<section class="blog"><header><img src="${esc(b.url)}assets/icon.jpg" width="64" height="64" alt=""><div><h2>${esc(b.title)}</h2><p>${esc(b.description)} By the makers of ${esc(b.name)}.</p></div><a class="btn alt" href="${esc(b.url)}">All ${b.articles.length} articles</a></header><div class="grid">${b.articles.slice(0, 3).map((a) => card(b, a)).join('')}</div></section>`).join('')}</main><footer class="dir"><div class="w"><div class="end"><span>© ${new Date().getFullYear()} Myind AI</span><a href="https://www.myind.ai/privacy">Privacy</a><a href="mailto:support@myind.ai">support@myind.ai</a></div></div></footer>`;
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
const write = (f, s) => fs.writeFileSync(path.join(out, f), s);
const root = `${hub.origin}/`;
write('index.html', page({ title: `${hub.title} · Myind AI`, description: hub.description, canonical: root, image: `${blogs[0].url}assets/covers/${blogs[0].articles[0].slug}.png`, jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: hub.title, description: hub.description, url: root, hasPart: blogs.map((b) => ({ '@type': 'Blog', name: b.title, url: b.url })) }], body }));
write('404.html', page({ title: 'Not found · Myind AI blogs', description: 'This page is not here.', canonical: root, noindex: true, body: '<main class="w intro"><h1>This page isn’t here</h1><p><a href="/">See all blogs</a></p></main>' }));
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${root}sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${root}pages.xml</loc></sitemap>${blogs.map((b) => `<sitemap><loc>${esc(b.url)}sitemap.xml</loc></sitemap>`).join('')}</sitemapindex>\n`);
write('pages.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${root}</loc></url></urlset>\n`);
write('llms.txt', `# ${hub.title}\n\n> ${hub.description}\n\n${blogs.map((b) => `- [${b.title}](${b.url}): ${b.description}`).join('\n')}\n`);
write('.nojekyll', '');
if (fs.existsSync(path.join(dir, 'static'))) fs.cpSync(path.join(dir, 'static'), out, { recursive: true });
for (const f of ['font.woff2', 'icon.jpg']) fs.copyFileSync(path.join(dir, 'assets', f), path.join(out, 'assets', f));
console.log(`Front page over ${blogs.length} blogs, ${blogs.reduce((n, b) => n + b.articles.length, 0)} articles.`);
