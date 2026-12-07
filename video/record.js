// Grava a composição em vídeo (1080x1920). Uso: node record.js <pasta-de-saída>
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = path.resolve(process.argv[2] || './out');
  const b = await chromium.launch({ args: ['--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, recordVideo: { dir: out, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage();
  const created = Date.now();
  p.on('console', m => { if (m.type() !== 'log') console.log('[page]', m.text()); });
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto('http://localhost:8765/video/compose.html', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.evaluate(() => window.__start());
  await p.waitForFunction(() => window.__done === true, null, { timeout: 120000, polling: 250 });
  const t0 = await p.evaluate(() => window.__t0);
  await p.waitForTimeout(300);
  console.log('lead-in (s):', ((t0 - created) / 1000).toFixed(2));
  await ctx.close(); await b.close();
})();
