import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

test('the front page lists what each blog really has public', async (t) => {
  const srv = http.createServer((q, r) => r.end(JSON.stringify({ name: 'T', title: 'T blog', description: 'About T.', url: 'https://o.github.io/t/', articles: [{ slug: 'one', title: 'One', url: 'https://o.github.io/t/one/' }] }))).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r)); t.after(() => srv.close());
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-')); fs.mkdirSync(path.join(dir, 'assets'));
  for (const f of ['font.woff2', 'icon.jpg', 'theme.css']) fs.writeFileSync(path.join(dir, 'assets', f), 'x');
  fs.writeFileSync(path.join(dir, 'hub.json'), JSON.stringify({ origin: 'https://o.github.io', name: 'Blogs', title: 'All blogs', description: 'd', bg: '#fff', nav: [], get: ['About', 'https://t.example'], blogs: [`http://127.0.0.1:${srv.address().port}/`] }));
  await promisify(execFile)(process.execPath, [new URL('../hub.mjs', import.meta.url).pathname, dir, '--out', path.join(dir, 'out')]);
  const read = (f) => fs.readFileSync(path.join(dir, 'out', f), 'utf8');
  assert.match(read('index.html'), /href="https:\/\/o\.github\.io\/t\/one\/"/);
  assert.equal(read('index.html').match(/<header class="top">/g).length, 1);
  assert.match(read('sitemap.xml'), /https:\/\/o\.github\.io\/t\/sitemap\.xml/);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/o\.github\.io\/sitemap\.xml/);
});
