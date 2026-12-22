// The page design shared by every Myind AI blog. setup() gives it one blog's name, links, colours and covers.
let CONFIG = {}, CSS = '', covers = new Set(), A = '';
export const setup = (c, css, slugs) => { CONFIG = c; CSS = css; covers = new Set(slugs); A = `${c.base}assets`; };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cover = (slug) => `${A}/covers/${covers.has(slug) ? slug : '_default'}.svg`;
const picture = (p, first) => `<div class="pic"><img src="${/^https:\/\//.test(p.cover_url || '') ? esc(p.cover_url) : cover(p.slug)}" width="1200" height="630" alt=""${first ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></div>`;
const href = (p) => esc(p.href || `${CONFIG.base}${p.slug}/`);
const icon = (n) => `<img src="${A}/icon.jpg" width="${n}" height="${n}" alt="">`;
const links = (list) => list.map(([t, h]) => `<a href="${esc(h)}">${esc(t)}</a>`).join('');

const card = (p) => `<a class="card" href="${href(p)}">${picture(p)}<h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></a>`;
const row = (p) => `<a class="row" href="${href(p)}">${picture(p)}<span><b>${esc(p.title)}</b>${p.note ? `<small>${esc(p.note)}</small>` : ''}</span></a>`;

const top = () => `<header class="top"><div class="w"><a class="brand" href="${CONFIG.base}">${icon(36)}${esc(CONFIG.name)}</a><nav aria-label="Main">${links(CONFIG.nav)}</nav><a class="btn" href="${esc(CONFIG.get[1])}">${esc(CONFIG.get[0])}</a></div></header>`;
function foot(posts) {
  const all = posts.length ? `<h2>All articles</h2><div class="cols"><ul>${posts.map((p) => `<li><a href="${href(p)}">${esc(p.title)}</a></li>`).join('')}</ul></div>` : '';
  return `<footer class="dir" id="directory"><div class="w">${all}<section class="fam"><h2>More from Myind AI</h2><ul>${CONFIG.family.map(([t, h]) => `<li><a href="${esc(h)}">${esc(t)}</a></li>`).join('')}</ul></section><div class="end"><span>© ${new Date().getFullYear()} Myind AI</span>${links(CONFIG.legal)}<a href="mailto:support@myind.ai?subject=${encodeURIComponent(CONFIG.name)}">support@myind.ai</a></div></div></footer>`;
}

// head: raw extra tags from the site's own code; jsonld: objects, or ready script tags as a string
function page({ title, description, canonical, body, jsonld = [], image, type = 'website', noindex = false, js = '', head = '', lang = 'en' }) {
  const img = image || CONFIG.og;
  const ld = typeof jsonld === 'string' ? jsonld : jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('');
  return `<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonical)}"><meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}"><meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(CONFIG.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(img)}"><meta name="theme-color" content="${CONFIG.bg}"><link rel="icon" href="${A}/icon.jpg"><link rel="preload" href="${A}/font.woff2" as="font" type="font/woff2" crossorigin>${head}${ld}<style>${CSS}</style></head><body${CONFIG.hard ? ' class="hard"' : ''}>${top()}${body}${js ? `<script>${js}</script>` : ''}</body></html>`;
}

const promo = () => `<section class="band"><div class="w promo">${icon(84)}<div><h2>${esc(CONFIG.job)}</h2><p>${esc(CONFIG.text)}</p></div><a class="btn" href="${esc(CONFIG.store)}">${esc(CONFIG.getLong)}</a></div></section>`;
const HUB_JS = `(function(){var n=12,f='',q=function(s){return document.querySelector(s)},C=[].slice.call(document.querySelectorAll('.list .card')),m=q('#m'),s=q('#s');function d(){var k=0;C.forEach(function(c){var ok=!f||c.textContent.toLowerCase().indexOf(f)>-1;if(ok)k++;c.hidden=!ok||k>n});m.hidden=k<=n;q('#no').hidden=k>0}s.oninput=function(){f=s.value.trim().toLowerCase();n=12;d()};m.onclick=function(){var i=n;n+=12;d();var v=C.filter(function(c){return !c.hidden});if(v[i])v[i].focus()};d()})()`;

function hub({ posts, canonical, title, description, jsonld, head, noindex = false }) {
  if (!posts.length) {
    return page({ title, description, canonical, jsonld, head, noindex: true, body: `<main><section class="w empty"><h1>${esc(CONFIG.name)} articles</h1><p>${esc(CONFIG.empty)}</p><p><a class="btn alt" href="/">See the app</a></p></section>${promo()}</main>${foot([])}` });
  }
  const [lead, ...rest] = posts;
  const body = `<main><div class="hero w"><a class="lead" href="${href(lead)}">${picture(lead, true)}<h2>${esc(lead.title)}</h2><p>${esc(lead.description)}</p></a>${rest.length ? `<div class="next"><h2>Read next</h2>${rest.slice(0, 5).map(row).join('')}</div>` : ''}</div>${promo()}<section class="list w" id="articles"><div class="head"><h1>${esc(CONFIG.name)} articles</h1><input type="search" id="s" placeholder="Search articles" aria-label="Search articles"></div><div class="grid">${posts.map(card).join('')}</div><p class="none" id="no" role="status" hidden>Nothing matches. Try one word.</p><button class="btn alt more" id="m" type="button" hidden>Show more articles</button></section></main>${foot(posts)}`;
  return page({ title, description, canonical, jsonld, head, noindex, body, js: HUB_JS });
}

// p: { slug, title, html, faq, meta (ready HTML), store, before, after }. Every h2 gets an id and a line in the contents list.
function article({ p, posts, canonical, title, description, jsonld, image, head }) {
  const toc = [];
  const seen = new Set();
  const plain = (h) => h.replace(/<[^>]+>/g, '');
  const faq = (p.faq || []).length ? `<h2>Questions people ask</h2>${p.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}` : '';
  const html = `${p.html}${faq}`.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (m, attrs, inner) => {
    let id = (attrs.match(/\bid="([^"]+)"/) || [])[1] || plain(inner).replace(/&[a-z#0-9]+;/gi, ' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part';
    while (seen.has(id)) id += '-2';
    seen.add(id);
    toc.push([id, plain(inner)]);
    return `<h2 id="${id}">${inner}</h2>`;
  }).replace(/<table/g, '<div class="x"><table').replace(/<\/table>/g, '</table></div>');
  const i = posts.findIndex((x) => x.slug === p.slug);
  const others = posts.filter((x) => x.slug !== p.slug);
  const at = Math.max(i, 0) % Math.max(others.length, 1);
  const more = [...others.slice(at), ...others.slice(0, at)].slice(0, 3);
  const body = `<main><article class="art w">${picture(p, true)}<div class="txt"><h1>${esc(p.title)}</h1>${p.meta ? `<p class="meta">${p.meta}</p>` : ''}${p.before || ''}${html}${p.after || ''}</div><aside class="side"><div>${toc.length > 1 ? `<h2>In this article</h2><ul class="toc">${toc.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul>` : ''}<div class="get">${icon(56)}<p><b>${esc(CONFIG.name)}</b><br>${esc(CONFIG.job)}</p><a class="btn" href="${esc(p.store || CONFIG.store)}">Get the app</a></div></div></aside></article>${more.length ? `<section class="band"><div class="w"><h2>Read next</h2><div class="grid">${more.map(card).join('')}</div></div></section>` : ''}</main>${foot(posts)}`;
  return page({ title, description, canonical, jsonld, image, head, type: 'article', body });
}

const notFound = () => page({ title: `Not found · ${CONFIG.name}`, description: 'This article is not here.', canonical: `${CONFIG.origin}${CONFIG.base}`, noindex: true, body: `<main><section class="w empty"><h1>This article isn’t here</h1><p>It may have moved, or the link has a typing mistake.</p><p><a class="btn" href="${esc(CONFIG.hub)}">See all articles</a></p></section></main>${foot([])}` });

export { hub, article, notFound, page, esc };
