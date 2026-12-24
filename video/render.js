// Renderização determinística quadro a quadro (BeginFrame + relógio virtual) em alta resolução.
// Uso: [PAGE=natal.html] node render.js <audio.wav> <saida.mp4> [fps=30] [escala=2] [limite_de_quadros]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const [audio, outFile, FPS_ = '30', DSF_ = '2', LIMIT_ = ''] = process.argv.slice(2);
const FPS = +FPS_, DSF = +DSF_, STEP = 1000 / FPS;

(async () => {
  const b = await chromium.launch({ args: [
    '--deterministic-mode', '--enable-begin-frame-control', '--hide-scrollbars',
    '--run-all-compositor-stages-before-draw', '--disable-new-content-rendering-timeout',
    '--disable-threaded-animation', '--disable-threaded-scrolling', '--disable-checker-imaging', '--disable-image-animation-resync'] });
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: DSF });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('HeadlessExperimental.enable');
  await p.goto('http://localhost:8765/video/' + (process.env.PAGE || 'compose.html'), { waitUntil: 'load', timeout: 30000 });

  let ticks = 1000, base = null, elapsed = 0;   // base = origem do relógio virtual (ms)
  const beginFrame = async () => {
    const frameTimeTicks = base === null ? ticks : base + elapsed;
    const r = await cdp.send('HeadlessExperimental.beginFrame', { frameTimeTicks, interval: STEP, noDisplayUpdates: false, screenshot: { format: 'jpeg', quality: 94 } });
    ticks += STEP; return r.screenshotData ? Buffer.from(r.screenshotData, 'base64') : null;
  };
  for (let i = 0; i < 8; i++) await beginFrame();          // aquecimento (fontes, 1º layout)
  await p.evaluate(() => document.fonts.ready);
  base = (await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' })).virtualTimeTicksBase;
  const advance = () => new Promise(async res => {
    cdp.once('Emulation.virtualTimeBudgetExpired', res);
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pauseIfNetworkFetchesPending', budget: STEP });
  });

  const dur = await p.evaluate(() => window.__END);
  const frames = LIMIT_ ? +LIMIT_ : Math.ceil(dur * FPS);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-i', audio, '-map', '0:v', '-map', '1:a', '-vf', 'scale=1080:1920:flags=lanczos',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '192k', '-t', String(frames / FPS), outFile], { stdio: ['pipe', 'inherit', 'inherit'] });

  await p.evaluate(() => window.__start());
  let last = null; const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    if (i > 0) { await advance(); elapsed += STEP; }
    const img = (await beginFrame()) || last;
    if (!img) { i--; continue; }
    last = img;
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`frame ${i}/${frames}  t=${(await p.evaluate(() => window.__t || 0)).toFixed(2)}s  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('pronto', outFile, ((Date.now() - t0) / 1000).toFixed(0) + 's');
})().catch(e => { console.error('ERRO', e); process.exit(1); });
