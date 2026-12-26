#!/usr/bin/env node
// Makes the store images in store-kit/: real screenshots of the game, each with a headline and the game's own characters.
//   python3 serve.py 8080 --no-open          # in another terminal, from the repository root
//   node ios/tools/store-posters.mjs [--posters-only]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), base = 'http://localhost:8080/', RAW = join(repo, '.tmp', 'store-raw'), OUT = join(repo, 'store-kit');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const RAWS = [
  { id: 'iphone', w: 956, h: 440, dsf: 2, safe: { left: 62, right: 62, bottom: 21 } }, { id: 'ipad', w: 1376, h: 1032, dsf: 1.6, safe: { bottom: 20 } },
  { id: 'phone', w: 960, h: 540, dsf: 1.5 }, { id: 'tablet', w: 1280, h: 800, dsf: 1.5 },
];
// each one is a state a player reaches; the narrator's caption is hidden because it covers the picture
const SHOTS = {
  farm: ['?start', 4200], cow: ['?start&card', 2300], games: ['?start', 2000, 'game.openPicker()', 1500],
  barn: ['?night&barn', 2200, `(() => { const b = game.barn; b.animals.filter(a => a.cfg.group === 'sheep').forEach(a => b._countAnimal(a, true)); })()`, 1500],
  veggie: ['?mini=veggie', 2500, `(() => { const g = game.mini.game, v = g.vegs.find(v => v.kind !== 'carrot'), h = g.holes.find(x => x.kind === v.kind); g.onDown(v.x, v.y); g.onMove(h.x, h.y); g.onUp();
      setTimeout(() => { const c = g.vegs.find(v => v.kind === 'carrot') || g.vegs.find(v => !v.placed), k = g.holes.find(x => x.kind === c.kind); g.onDown(c.x, c.y); g.onMove(k.x + 26, k.y + 74); game.hideCard(); }, 900); })()`, 1700],
  stars: ['?mini=stars', 2300, `(() => { const g = game.mini.game; g.round = 3; for (let i = 0; i < 300 && g.sp !== 'cow'; i++) g._setup(); g.pts.slice().forEach((p, i) => setTimeout(() => g.onTap(p.x, p.y), i * 120)); })()`, 2250],
  band: ['?mini=band', 2300, `(() => { const g = game.mini.game; [0, 2, 4, 1, 3].forEach((n, i) => setTimeout(() => g.slots[n] && g.onTap(g.slots[n].x, g.slots[n].y), i * 210)); })()`, 1050],
  tractor: ['?mini=tractor', 2000, `(() => { const g = game.mini.game; g.bales.forEach((b, i) => { const p = [[560, 600], [690, 600], [900, 520], [1010, 660], [420, 500]][i]; b.x = p[0]; b.y = p[1]; }); g.target = { x: 1000, y: 600 }; })()`, 2700],
};
const NAMES = ['1-learn-on-the-farm', '2-twelve-animals', '3-count-in-the-barn', '4-match-the-shapes', '5-join-the-numbers', '6-listen-and-copy', '7-nine-games', '8-drive-the-tractor'];
const POSTERS = [
  ['apple/iphone-6.9', 'iphone', 2868, 1320], ['apple/iphone-6.3', 'iphone', 2556, 1179], ['apple/ipad-13', 'ipad', 2752, 2064],
  ['google/phone', 'phone', 1920, 1080], ['google/tablet-7', 'tablet', 1920, 1200], ['google/tablet-10', 'tablet', 2560, 1600],
];

async function browser(work) {
  const port = 9300 + Math.floor(Math.random() * 600);
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-port=' + port, '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'sbf-post-')), 'about:blank'], { stdio: 'ignore' });
  try {
    let page; for (let i = 0; i < 80 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch { } if (!page) await sleep(200); }
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let id = 0; const wait = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
    const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async x => { const r = (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result; if (r.exceptionDetails) throw new Error(x.slice(0, 60) + ': ' + r.exceptionDetails.exception?.description); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable'); await work(send, ev); ws.close();
  } finally { chrome.kill('SIGKILL'); }
}
const save = async (send, file, format, quality) => { const s = await send('Page.captureScreenshot', { format, ...(quality ? { quality } : {}) }); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, Buffer.from(s.result.data, 'base64')); };

const capture = d => browser(async (send, ev) => {
  await send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: d.dsf, mobile: true });
  await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...(d.safe || {}) } });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('sbf_stars', '12'); } catch (e) { }
    addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#subtitle,#tap-hint{display:none!important}'; document.head.append(s); });` });
  for (const [name, [query, wait, js, after]] of Object.entries(SHOTS)) {
    const ready = `location.search === ${JSON.stringify(query)} && !!window.game && game.started === true && document.getElementById('splash').classList.contains('hidden')`;
    let ok = false;
    for (let go = 0; go < 3 && !ok; go++) {      // a page that stalls while the other browsers are loading gets another go
      await send('Page.navigate', { url: base + query });
      for (let i = 0; i < 70 && !ok; i++) { await sleep(100); ok = !!(await ev(ready)); }
    }
    if (!ok) throw new Error(`${d.id}/${name}: the game did not start`);
    await sleep(wait); if (js) { await ev(js); await sleep(after); }
    await save(send, join(RAW, d.id, name + '.jpg'), 'jpeg', 95);
  }
  console.log('captured', d.id);
});
// two at a time: the game animates in real time, and four at once starve each other
if (!process.argv.includes('--posters-only')) await Promise.all([RAWS.slice(0, 2), RAWS.slice(2)].map(async set => { for (const d of set) await capture(d); }));

const jobs = POSTERS.flatMap(([dir, raw, w, h]) => NAMES.map(n => ({ file: join(OUT, dir, n + '.jpg'), w, h, q: `p=${n}&raw=/.tmp/store-raw/${raw}/` })));
jobs.push({ file: join(OUT, 'google', 'feature-graphic.jpg'), w: 1024, h: 500, q: 'p=feature' });
jobs.push({ file: join(OUT, 'apple', 'header-3840x1646.png'), w: 3840, h: 1646, q: 'p=header' }, { file: join(OUT, 'apple', 'search-results-3840x2560.png'), w: 3840, h: 2560, q: 'p=search' });
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);      // --only=apple/header makes just the matching files
if (only) jobs.splice(0, jobs.length, ...jobs.filter(j => j.file.includes(only)));
await Promise.all([0, 1, 2].map(k => browser(async (send, ev) => {
  for (const j of jobs.filter((_, i) => i % 3 === k)) {
    await send('Emulation.setDeviceMetricsOverride', { width: j.w, height: j.h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `${base}ios/tools/store-posters.html?w=${j.w}&h=${j.h}&${j.q}` });
    let done; for (let i = 0; i < 100 && !done; i++) { await sleep(80); done = await ev(`location.search.includes(${JSON.stringify(j.q)}) ? window.DONE : ''`); }
    if (done !== 'ok') throw new Error(j.file + ' ' + done);
    await sleep(80); await save(send, j.file, ...(j.file.endsWith('.png') ? ['png'] : ['jpeg', 94]));
  }
})));
console.log(jobs.length, 'images in store-kit/');
