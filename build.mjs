// node build.mjs <blog folder> [--out <folder>] [--date 2026-12-23] [--all]
// Writes the finished site. --all also shows articles that are not public yet (for a look on your own computer only).
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { read, isLive, problems, faq, today } from './articles.mjs';
import { setup, hub, article, notFound, esc } from './design.mjs';

export function build({ dir, out, day = today(), all = false }) {
  const { blog, articles } = read(dir);
  const slugs = new Set(articles.map((a) => a.slug));
  const live = articles.filter((a) => all || isLive(a, day));
  const bad = live.flatMap((a) => problems(a, slugs).map((p) => `${a.slug}: ${p}`));
  if (bad.length) throw new Error(`These articles cannot be published:\n${bad.join('\n')}`);

  const root = blog.origin + blog.base;
  const url = (a) => `${root}${a.slug}/`;
  const liveSlugs = new Set(live.map((a) => a.slug));
  const niceDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const css = fs.readFileSync(path.join(dir, 'assets/theme.css'), 'utf8').replaceAll('{{ASSETS}}', `${blog.base}assets`);
  setup(blog, css, live.map((a) => a.slug));

  const md = new Marked({ renderer: {
    // A link to an article that is not public yet stays plain text until its day comes.
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      if (!href.startsWith('article:')) return `<a href="${esc(href)}">${text}</a>`;
      const slug = href.slice(8);
      return liveSlugs.has(slug) ? `<a href="${blog.base}${slug}/">${text}</a>` : text;
    },
    html: ({ text }) => esc(text),
  } });

  fs.rmSync(out, { recursive: true, force: true });
  const write = (f, s) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const publisher = { '@type': 'Organization', name: 'Myind AI', url: 'https://www.myind.ai', logo: { '@type': 'ImageObject', url: `${root}assets/icon.jpg` } };
  const head = `<link rel="alternate" type="application/rss+xml" title="${esc(blog.title)}" href="${root}feed.xml">`;
  const posts = live.map((a) => ({ slug: a.slug, title: a.title, description: a.description, note: niceDate(a.date) }));
  const source = `https://github.com/${blog.repo}`;

  for (const a of live) {
    const image = `${root}assets/covers/${a.slug}.png`;
    const minutes = Math.max(1, Math.round(a.body.split(/\s+/).length / 220));
    const questions = faq(a.body);
    const jsonld = [
      { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, description: a.description, image: [image], datePublished: a.date, dateModified: a.updated || a.date, author: publisher, publisher, mainEntityOfPage: url(a), inLanguage: 'en' },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: blog.title, item: root }, { '@type': 'ListItem', position: 2, name: a.title, item: url(a) }] },
      ...(questions.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) }] : []),
    ];
    write(`${a.slug}/index.html`, article({ posts, canonical: url(a), title: a.meta_title || a.title, description: a.description, jsonld, image, head,
      p: { slug: a.slug, title: a.title, html: md.parse(a.body),
        meta: `By the makers of ${esc(blog.name)}, <time datetime="${a.date}">${niceDate(a.date)}</time>${a.updated ? `, updated <time datetime="${a.updated}">${niceDate(a.updated)}</time>` : ''}, ${minutes} min read`,
        after: `<aside class="note"><p>Written with AI help and checked against the sources above. We make ${esc(blog.name)}. Found a mistake? <a href="${source}/edit/main/articles/${a.slug}.md">Suggest a fix on GitHub</a>.</p></aside>` } }));
  }
  write('index.html', hub({ posts, canonical: root, title: `${blog.title} · ${blog.name}`, description: blog.description, head, jsonld: [{ '@context': 'https://schema.org', '@type': 'Blog', name: blog.title, description: blog.description, url: root, publisher }] }));
  write('404.html', notFound());
  const urls = [{ loc: root, day: live[0]?.updated || live[0]?.date || day }, ...live.map((a) => ({ loc: url(a), day: a.updated || a.date }))];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(u.loc)}</loc><lastmod>${u.day}</lastmod></url>`).join('')}</urlset>\n`);
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(blog.title)}</title><link>${root}</link><description>${esc(blog.description)}</description><language>en</language>${live.slice(0, 30).map((a) => `<item><title>${esc(a.title)}</title><link>${url(a)}</link><guid>${url(a)}</guid><pubDate>${new Date(`${a.date}T00:00:00Z`).toUTCString()}</pubDate><description>${esc(a.description)}</description></item>`).join('')}</channel></rss>\n`);
  write('llms.txt', `# ${blog.title}\n\n> ${blog.description} From the makers of ${blog.name}: ${blog.site}\n\n${live.map((a) => `- [${a.title}](${url(a)}): ${a.description}`).join('\n')}\n`);
  write('live.json', JSON.stringify({ app: blog.app, name: blog.name, title: blog.title, description: blog.description, url: root, day, articles: live.map((a) => ({ slug: a.slug, title: a.title, date: a.date, url: url(a) })) }, null, 1));
  if (blog.indexnow) { write(`${blog.indexnow}.txt`, blog.indexnow); write('indexnow.txt', blog.indexnow); }
  write('.nojekyll', '');
  fs.mkdirSync(path.join(out, 'assets/covers'), { recursive: true });
  for (const f of ['font.woff2', 'icon.jpg']) fs.copyFileSync(path.join(dir, 'assets', f), path.join(out, 'assets', f));
  fs.copyFileSync(path.join(dir, 'covers/_default.svg'), path.join(out, 'assets/covers/_default.svg'));
  for (const a of live) for (const x of ['svg', 'png']) fs.copyFileSync(path.join(dir, 'covers', `${a.slug}.${x}`), path.join(out, `assets/covers/${a.slug}.${x}`));
  return { blog, live, waiting: articles.filter((a) => !live.includes(a)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  const dir = path.resolve(process.argv[2] || '.');
  const r = build({ dir, out: path.resolve(arg('--out') || path.join(dir, '_site')), day: arg('--date'), all: process.argv.includes('--all') });
  const next = r.waiting.sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  console.log(`${r.blog.title}: ${r.live.length} public, ${r.waiting.length} waiting${next ? `, next ${next.date} ${next.slug}${next.checked ? '' : ' (not checked yet, it will not go out)'}` : ''}`);
}
