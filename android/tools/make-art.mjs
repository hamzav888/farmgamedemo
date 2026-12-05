#!/usr/bin/env node
// Saves what android/tools/art.html draws: the launcher icon layers into the app's res folders and the
// Play Store feature graphic into android/store. No npm; it drives a headless Chrome (Node 22 or newer).
//
//   python3 serve.py 8080 --no-open          # in another terminal, from the repository root
//   node android/tools/make-art.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';

// A PNG with no alpha channel (24-bit RGB), which is what Google Play wants for the feature graphic.
function pngRGB(w, h, rgb) {
  const row = w * 3 + 1, raw = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) rgb.copy(raw, y * row + 1, y * w * 3, (y + 1) * w * 3);      // filter byte 0, then the pixels
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body) >>> 0, body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const here = dirname(fileURLToPath(import.meta.url));
const android = join(here, '..');
const url = (process.argv[2] || 'http://localhost:8080/').replace(/\/?$/, '/') + 'android/tools/art.html';
const TARGETS = { 'res/': join(android, 'app', 'src', 'main', 'res'), 'store/': join(android, 'store'), 'preview/': process.argv[3] || tmpdir() };

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 400);
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + port, '--window-size=1200,900',
   '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'sbf-art-')), 'about:blank'], { stdio: 'ignore' });
try {
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch (e) { }
    if (!page) await sleep(200);
  }
  if (!page) throw new Error('Chrome did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url });
  let art = null;
  for (let i = 0; i < 100 && !art; i++) {
    await sleep(200);
    const r = await send('Runtime.evaluate', { expression: 'window.ART ? JSON.stringify(window.ART) : ""', returnByValue: true });
    if (r.result.result.value) art = JSON.parse(r.result.result.value);
  }
  if (!art) throw new Error('art.html never finished drawing (is the dev server running?)');
  for (const [label, dataUrl] of Object.entries(art)) {
    const prefix = Object.keys(TARGETS).find(p => label.startsWith(p));
    const file = join(TARGETS[prefix], label.slice(prefix.length) + '.png');
    mkdirSync(dirname(file), { recursive: true });
    const rgb = /^rgb:(\d+):(\d+):/.exec(dataUrl);
    writeFileSync(file, rgb ? pngRGB(+rgb[1], +rgb[2], Buffer.from(dataUrl.slice(rgb[0].length), 'base64')) : Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log(file.replace(android + '/', 'android/'));
  }
  ws.close();
} finally { chrome.kill('SIGKILL'); }
