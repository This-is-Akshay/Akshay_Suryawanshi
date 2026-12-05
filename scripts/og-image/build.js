// Renders scripts/og-image/og-image.html to images/og-image.png (1200x630 at 2x = 2400x1260).
//
//   npm install          (once; installs playwright-core)
//   npm run og:build
//
// Uses the installed Google Chrome (no browser download). The text comes from
// the hero section of index.html after script.js has run (so the computed
// "years experience" matches the site), and the domain comes from CNAME.
// Needs an internet connection for the Google Fonts, same as the site.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'images', 'og-image.png');
const MAX_BYTES = 1024 * 1024;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

// Minimal static server for the repo root (the site's CSP needs an http origin).
function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ channel: process.env.OG_CHROME_CHANNEL || 'chrome', headless: true });
  try {
    // 1. Read the hero from the site.
    const site = await browser.newPage();
    await site.goto(base + 'index.html', { waitUntil: 'networkidle' });
    const data = await site.evaluate(() => {
      const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
      const h1 = document.querySelector('.hero__title');
      const last = text(h1.querySelector('.hero__title-last'));
      return {
        role: text(document.querySelector('.hero__role')),
        first: text(h1).replace(last, '').trim(),
        last,
        tagline: text(document.querySelector('.hero__one-liner')),
        stats: [...document.querySelectorAll('.hero__stat')].map(s => {
          const sub = text(s.querySelector('.hero__stat-sublabel'));
          return { value: text(s.querySelector('.hero__stat-value')), label: text(s.querySelector('.hero__stat-label')) + (sub ? ': ' + sub : '') };
        }),
      };
    });
    data.domain = fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim();
    for (const k of ['role', 'first', 'last', 'tagline', 'domain']) if (!data[k]) throw new Error(`hero field "${k}" not found in index.html`);
    if (data.stats.length !== 3) throw new Error(`expected 3 hero stats, found ${data.stats.length}`);
    await site.close();

    // 2. Fill the template and render it at 2x.
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(base + 'scripts/og-image/og-image.html', { waitUntil: 'networkidle' });
    const problems = await page.evaluate(d => {
      for (const k of ['role', 'first', 'last', 'tagline', 'domain']) document.querySelector(`[data-field="${k}"]`).textContent = d[k];
      const stats = document.querySelector('[data-field="stats"]');
      stats.replaceChildren(...d.stats.map(s => {
        const el = document.createElement('div'); el.className = 'stat';
        const v = document.createElement('span'); v.className = 'value'; v.textContent = s.value;
        const l = document.createElement('span'); l.className = 'label'; l.textContent = s.label;
        el.append(v, l); return el;
      }));
      return document.fonts.ready.then(() => {
        const out = [];
        const og = document.getElementById('og').getBoundingClientRect();
        const left = document.querySelector('.left').getBoundingClientRect();
        for (const el of document.querySelectorAll('#og *')) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          if (el.closest('.left') && r.right > left.right + 0.5) out.push(`${el.className || el.tagName} overflows its column`);
          if (r.left < og.left + 60 && !el.closest('.photo') && r.width < og.width) out.push(`${el.className || el.tagName} within 60px of the left edge`);
          if (r.right > og.right - 60 || r.top < og.top + 40 || r.bottom > og.bottom - 40) out.push(`${el.className || el.tagName} too close to an edge`);
        }
        if (!document.fonts.check('800 80px Manrope') || !document.fonts.check('600 16px Inter')) out.push('site fonts did not load');
        if (!document.querySelector('.photo img').complete || !document.querySelector('.photo img').naturalWidth) out.push('profile photo did not load');
        return out;
      });
    }, data);
    if (problems.length) throw new Error('layout check failed:\n  ' + [...new Set(problems)].join('\n  '));

    await page.locator('#og').screenshot({ path: OUT });
    const bytes = fs.statSync(OUT).size;
    console.log(`Wrote ${path.relative(ROOT, OUT)} (2400x1260, ${(bytes / 1024).toFixed(0)} KB)`);
    console.log('Text used:', JSON.stringify(data));
    if (bytes > MAX_BYTES) throw new Error(`og-image.png is ${(bytes / 1024).toFixed(0)} KB; keep it under 1 MB`);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => { console.error(err.message || err); process.exit(1); });
