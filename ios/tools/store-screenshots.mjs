#!/usr/bin/env node
// Store screenshots (App Store and Google Play), taken from the game itself at the exact pixel sizes App Store Connect asks for.
// No npm: it drives a headless Chrome over the DevTools protocol (Node 22 or newer for the built-in WebSocket).
//
//   python3 serve.py 8080 --no-open          # in another terminal
//   node ios/tools/store-screenshots.mjs [base url] [output folder]            App Store sizes
//   node ios/tools/store-screenshots.mjs --play [base url] [output folder]     Google Play sizes
//
// The game's own ?start / ?night / ?barn / ?quiz / ?card / ?mini= flags put it in each state.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// "--play" as the first argument takes the Google Play set into android/store/screenshots instead
const play = process.argv[2] === '--play';
const args = process.argv.slice(play ? 3 : 2);
const base = (args[0] || 'http://localhost:8080/').replace(/\/?$/, '/');
const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = args[1] || join(repo, play ? 'android' : 'ios', 'store', 'screenshots');

// landscape, in CSS points x device scale = the pixels each store wants
const DEVICES = play ? [
  { id: 'phone', w: 960, h: 540, dsf: 2 },          // 1920 x 1080, 16:9
  { id: 'tablet-7', w: 960, h: 600, dsf: 2 },       // 1920 x 1200
  { id: 'tablet-10', w: 1280, h: 800, dsf: 2 },     // 2560 x 1600
] : [
  // safe: the notch and home-bar margins of the real device, so the controls sit where they do in the app
  { id: 'iphone-6.9', w: 956, h: 440, dsf: 3, safe: { left: 62, right: 62, bottom: 21 } },     // 2868 x 1320
  { id: 'iphone-6.3', w: 852, h: 393, dsf: 3, safe: { left: 59, right: 59, bottom: 21 } },     // 2556 x 1179
  { id: 'ipad-13', w: 1376, h: 1032, dsf: 2, safe: { bottom: 20 } },                           // 2752 x 2064
];
const SHOTS = [
  { id: '1-farm', query: '?start', wait: 6500 },
  { id: '2-meet-the-cow', query: '?start&card', wait: 2600 },
  { id: '3-games', query: '?start', wait: 2500, js: 'game.openPicker()', after: 1800 },
  { id: '4-tractor-ride', query: '?mini=tractor', wait: 5000 },
  { id: '5-barn-at-night', query: '?night&barn', wait: 2500,
    // count the pigs, so the picture shows the number badges and the narrator's line
    js: `(() => { const b = game.barn; const g = (b.animals.find(a => a.cfg.group === 'pig') || b.animals[0]).cfg.group;
           b.animals.filter(a => a.cfg.group === g).forEach(a => b._countAnimal(a, true)); })()`, after: 1300 },
  { id: '6-how-many', query: '?night&barn&quiz', wait: 9500 },
  { id: '7-veggie-patch', query: '?mini=veggie', wait: 5000 },
  { id: '8-farm-band', query: '?mini=band', wait: 5000 },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 400);
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
   '--remote-debugging-port=' + port, '--window-size=1400,1100', '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'sbf-shots-')), 'about:blank'],
  { stdio: 'ignore' });

try {
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch (e) { }
    if (!page) await sleep(200);
  }
  if (!page) throw new Error('Chrome did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); let onLoad = null;
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method === 'Page.loadEventFired' && onLoad) { onLoad(); onLoad = null; }
  };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = expression => send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });

  await send('Page.enable'); await send('Runtime.enable');
  mkdirSync(outDir, { recursive: true });

  for (const d of DEVICES) {
    await send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: d.dsf, mobile: true, screenWidth: d.w, screenHeight: d.h });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...(d.safe || {}) } });
    mkdirSync(join(outDir, d.id), { recursive: true });
    for (const s of SHOTS) {
      await send('Page.navigate', { url: 'about:blank' }); await sleep(150);
      const loaded = new Promise(res => { onLoad = res; setTimeout(res, 20000); });
      await send('Page.navigate', { url: base + s.query });
      await loaded;
      await sleep(s.wait);
      if (s.js) { await evaluate(s.js); await sleep(s.after || 500); }
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
      const file = join(outDir, d.id, s.id + '.jpg');
      writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
      console.log(`${d.id}/${s.id}.jpg  ${d.w * d.dsf}x${d.h * d.dsf}`);
    }
  }
  ws.close();
} finally {
  chrome.kill('SIGKILL');
}
