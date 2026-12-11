// Plays the Android app in an emulator (or a phone plugged in with USB debugging) and checks
// that it really works: the game starts, touches land, the sounds and the narrator's clips
// decode, nothing reaches the network, the back and home buttons behave, the sound stops
// when the app is left, and the saved stars survive closing the app.
//
//   node android/tools/emulator-check.mjs play      <shots-dir>    a debug build must be installed
//   node android/tools/emulator-check.mjs outdated  <shots-dir>    on a device whose WebView is too old
//
// It drives the device with adb (real taps and key presses) and looks inside the game through
// the WebView's debugging port, which only a debug build opens. Needs Node 22+ and adb; no npm.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PKG = 'com.hamzav.sunnybarnfarm';
const ORIGIN = 'https://appassets.androidplatform.net';
const PORT = 9333;
const [mode = 'play', shotsDir = 'shots'] = process.argv.slice(2);
mkdirSync(shotsDir, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const adbTry = (...args) => { try { return adb(...args); } catch (e) { return ''; } };
const shot = name => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 << 20 });
  writeFileSync(join(shotsDir, name + '.png'), png);
  console.log(`  screenshot ${name}.png`);
};
const failures = [];
const check = (ok, what, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail === '' ? '' : '  [' + detail + ']'}`);
  if (!ok) failures.push(what);
};
const until = async (fn, ms, step = 250) => {
  const end = Date.now() + ms;
  for (;;) {
    let v; try { v = await fn(); } catch (e) { v = null; }
    if (v) return v;
    if (Date.now() > end) return null;
    await sleep(step);
  }
};
const launch = () => adb('shell', 'am', 'start', '-W', '-n', `${PKG}/.MainActivity`);
// The first time any app goes full screen, Android covers it with a "Viewing full screen" tip that
// swallows touches until "Got it" is pressed. Say it has been seen; press the button if it shows anyway.
// (Android 12 honours the setting; Android 16 shows the tip a few seconds after the app starts regardless.)
const seenFullScreenTip = () => adbTry('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
const findFullScreenTip = () => {
  for (const all of [['--windows'], []]) {          // the tip is its own window: ask for every window where that is supported
    adbTry('shell', 'rm', '-f', '/sdcard/tip.xml');
    adbTry('shell', 'uiautomator', 'dump', ...all, '/sdcard/tip.xml');
    const m = /text="got it"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i.exec(adbTry('shell', 'cat', '/sdcard/tip.xml'));
    if (m) return [(+m[1] + +m[3]) >> 1, (+m[2] + +m[4]) >> 1];
  }
  return null;
};
// waits up to `ms` for the tip to turn up, and presses "Got it" if it does
const dismissFullScreenTip = async (ms = 0) => {
  const end = Date.now() + ms;
  do {
    const at = findFullScreenTip();
    if (at) {
      console.log('  (pressed "Got it" on Android\'s full-screen tip)');
      adb('shell', 'input', 'tap', String(at[0]), String(at[1]));
      await sleep(1500);
      return true;
    }
    if (Date.now() < end) await sleep(1000);
  } while (Date.now() < end);
  return false;
};
// is the game the activity on screen right now?
const inFront = () => adbTry('shell', 'dumpsys', 'activity', 'activities').split('\n').some(l => /ResumedActivity/.test(l) && l.includes(PKG));

/* ---------- the DevTools connection to the page inside the app ---------- */
let ws, nextId = 0; const waiting = new Map(); const pageErrors = [];
async function connect() {
  if (ws) { try { ws.close(); } catch (e) { } ws = null; }
  const pid = await until(() => adbTry('shell', 'pidof', PKG), 20000);
  if (!pid) throw new Error('the app is not running');
  adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid.split(/\s+/)[0]}`);
  const page = await until(async () => {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    return list.find(p => p.type === 'page' && p.url.startsWith(ORIGIN));
  }, 30000, 500);
  if (!page) throw new Error('the game page did not appear in the WebView');
  ws = new WebSocket(page.webSocketDebuggerUrl.replace('localhost', '127.0.0.1'));
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('could not open the DevTools socket')); });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) { const { res, rej } = waiting.get(m.id); waiting.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      pageErrors.push(`${d.text} ${d.exception && d.exception.description || ''} (${d.url || ''}:${d.lineNumber})`);
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') pageErrors.push('console.error: ' + m.params.args.map(a => a.value || a.description).join(' '));
  };
  await cdp('Runtime.enable');
}
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++nextId; waiting.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
// runs an async function body in the page and returns what it returns
async function js(body) {
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${body} })().then(v => JSON.stringify(v === undefined ? null : v))`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page script failed: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
  return JSON.parse(r.result.value);
}
const gameReady = () => until(() => js(`return !!(window.game && window.game.farm);`), 60000, 500);

// real touches: the web view fills the whole screen, so page pixels times the density are screen pixels
const tapClient = async (x, y) => { const dpr = await js(`return window.devicePixelRatio;`); adb('shell', 'input', 'tap', String(Math.round(x * dpr)), String(Math.round(y * dpr))); };
const tapCss = async sel => {
  const r = await js(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };`);
  if (!r || !r.w) throw new Error('nothing to tap at ' + sel);
  await tapClient(r.x, r.y);
};
// Taps a button and waits for what it should do. A big software-drawn emulator can be slow to take a
// touch, so this allows up to three taps, and says so (with what the page saw) when one was not enough.
const tapUntil = async (sel, done, ms = 6000) => {
  for (let n = 1; n <= 3; n++) {
    await js(`if (!window.__seen) { window.__seen = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click']) document.addEventListener(t, e => window.__seen.push(t + '@' + (e.target.id || e.target.tagName) + ' ' + Math.round(e.clientX) + ',' + Math.round(e.clientY)), true); } window.__seen.length = 0;`);
    await tapCss(sel);
    const ok = await until(done, ms);
    if (ok) { if (n > 1) console.log(`  (${sel} took ${n} taps)`); return ok; }
    console.log(`  (tap ${n} on ${sel} did nothing; the page saw: ${(await js(`return window.__seen;`)).join(', ') || 'no touch at all'})`);
    await dismissFullScreenTip();
  }
  return null;
};
const tapStage = async (x, y) => {
  // x, y are in the game's 1280x800 world; the stage around it is wider or taller on most screens
  const p = await js(`return game.toScreen(${x}, ${y});`);
  await tapClient(p.x, p.y);
};

/* ---------- a device whose WebView is too old: a plain message, not a broken game ---------- */
async function outdated() {
  adbTry('shell', 'am', 'force-stop', PKG);
  seenFullScreenTip();
  console.log(launch());
  await sleep(3000);
  await dismissFullScreenTip(6000);
  shot('old-webview-notice');
  adb('shell', 'uiautomator', 'dump', '/sdcard/window.xml');
  const xml = adb('shell', 'cat', '/sdcard/window.xml');
  check(/Android System WebView/.test(xml), 'the "please update Android System WebView" message is on screen');
  check(!!adbTry('shell', 'pidof', PKG), 'the app is still running');
  adb('shell', 'input', 'keyevent', '4');
  await sleep(2500);
  check(!inFront(), 'the back button leaves the app');
}

/* ---------- the full play-through ---------- */
async function play() {
  adbTry('shell', 'am', 'force-stop', PKG);
  adb('shell', 'pm', 'clear', PKG);
  seenFullScreenTip();
  console.log(launch());
  await connect();
  check(await gameReady(), 'the game is built inside the app');
  await sleep(4000);
  await dismissFullScreenTip();

  const info = await js(`return { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, origin: location.origin, compact: document.body.classList.contains('compact'), font: document.fonts.check('700 24px Fredoka') };`);
  const screen = adb('shell', 'wm', 'size');
  console.log('  ' + JSON.stringify(info)); console.log('  ' + screen.replace(/\n/g, ' '));
  const dims = (screen.match(/(\d+)x(\d+)\s*$/) || []).slice(1).map(Number).sort((a, b) => b - a);
  check(info.origin === ORIGIN, 'the page runs from the app\'s own origin', info.origin);
  check(info.w > info.h, 'landscape', `${info.w}x${info.h}`);
  check(Math.abs(info.w * info.dpr - dims[0]) <= 2 && Math.abs(info.h * info.dpr - dims[1]) <= 2, 'the game fills the whole screen, system bars hidden', `${Math.round(info.w * info.dpr)}x${Math.round(info.h * info.dpr)} of ${dims.join('x')}`);
  const view = await js(`const r = game.stage.getBoundingClientRect(); return { view: [VIEW.x0, VIEW.y0, VIEW.w, VIEW.h], stage: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], sharpness: game.res, canvas: [game.canvas.width, game.canvas.height], hudPadding: (c => [c.paddingLeft, c.paddingRight, c.top].join(' '))(getComputedStyle(document.getElementById('hud'))) };`);
  check(Math.abs(view.stage[2] - info.w) <= 1 && Math.abs(view.stage[3] - info.h) <= 1, 'the picture itself reaches every edge: no bars on this screen shape', JSON.stringify(view));
  check(info.font, 'the game font is loaded');
  await sleep(1500);
  shot('1-start-screen');

  // start with a real tap on the button (and note where it is, for the release build's run afterwards)
  const start = await js(`const r = document.getElementById('btn-start').getBoundingClientRect(); return [Math.round((r.left + r.width / 2) * devicePixelRatio), Math.round((r.top + r.height / 2) * devicePixelRatio)];`);
  writeFileSync(join(shotsDir, 'start-button.txt'), start.join(' ') + '\n');
  const fps = await js(`return await new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < 2000 ? requestAnimationFrame(f) : r(Math.round(n / 2)); }; requestAnimationFrame(f); });`);
  console.log(`  drawing at about ${fps} frames a second`);
  check(await tapUntil('#btn-start', () => js(`return game.started === true;`)), 'a tap on "Let\'s Play!" starts the game');
  const audio = await until(() => js(`
    const S = Sfx._sfx, want = S.mf ? Object.values(S.mf.sounds).reduce((n, s) => n + s.takes.length, 0) : -1;
    const got = Object.values(S.buf).reduce((n, a) => n + a.filter(Boolean).length, 0);
    const out = { state: Sfx.ctx && Sfx.ctx.state, rate: Sfx.ctx && Sfx.ctx.sampleRate, sounds: S.mf ? Object.keys(S.mf.sounds).length : 0, takesWanted: want, takesDecoded: got,
      beds: Object.keys(S.beds).length, bedsWanted: S.mf ? Object.keys(S.mf.beds).length : -1, voiceLines: Voice.clips ? Object.keys(Voice.clips.lines).length : 0, usingClips: Voice.usingClips() };
    return want > 0 && got === want && out.beds === out.bedsWanted ? out : null;`), 60000, 1000);
  console.log('  ' + JSON.stringify(audio || await js(`const S = Sfx._sfx; return { state: Sfx.ctx && Sfx.ctx.state, decoded: Object.values(S.buf).reduce((n, a) => n + a.filter(Boolean).length, 0), manifest: !!S.mf };`)));
  check(!!audio, 'every recorded sound decodes in Android\'s WebView', audio ? `${audio.sounds} sounds, ${audio.takesDecoded} takes, ${audio.beds} background loops` : 'timed out');
  check(audio && audio.state === 'running', 'the sound engine is running', audio && audio.state);
  check(audio && audio.voiceLines > 400 && audio.usingClips, 'the narrator uses her recorded clips', audio && audio.voiceLines + ' lines');
  const media = await js(`
    const out = {};
    try { const line = Object.keys(Voice.clips.lines)[0]; const ab = await (await fetch(Voice.clipBase + 'voice/' + Voice.clips.lines[line])).arrayBuffer(); out.voiceSeconds = +(await Sfx.ctx.decodeAudioData(ab)).duration.toFixed(2); } catch (e) { out.voiceSeconds = 'FAILED ' + e; }
    out.songsPlaying = (Sfx._players || []).filter(p => !p.out).length; out.musicMode = Sfx._musicMode;
    return out;`);
  check(typeof media.voiceSeconds === 'number' && media.voiceSeconds > 0.3, 'a narrator clip decodes', JSON.stringify(media));
  await sleep(2500);
  shot('2-farm');

  // tap an animal: its name card comes up
  let card = false;
  for (let i = 0; i < 5 && !card; i++) {
    if (i === 2) await dismissFullScreenTip();
    const a = await js(`const list = game.farm.animals.filter(a => !a.hidden && !a.action); const a = list[${i} % list.length]; const b = a.bounds(); return { x: b.x + b.w / 2, y: b.y + b.h / 2, name: a.cfg.name };`);
    await tapStage(a.x, a.y);
    card = await until(() => js(`return !game.$card.classList.contains('hidden') && document.getElementById('card-name').textContent;`), 1500, 100);
  }
  check(!!card, 'a tap on an animal shows its name card', card || 'no card');
  await sleep(1400);          // an emulator draws only a few frames a second: let the picture catch up with the page
  shot('3-animal-card');

  // a star is earned and saved
  const stars = await js(`game.addStars(2); return { game: game.stars, saved: localStorage.getItem('sbf_stars') };`);
  check(stars.game === 2 && stars.saved === '2', 'stars are saved on the device', JSON.stringify(stars));

  // the games menu and a mini-game, by touch
  await sleep(1800);
  check(await tapUntil('#btn-games', () => js(`return !game.$hub.classList.contains('hidden') && document.querySelectorAll('#hub-grid > *').length;`), 5000), 'the games menu opens');
  await sleep(5000);
  shot('4-games-menu');
  check(await tapUntil('#hub-grid > *:nth-child(2)', () => js(`return game.sceneName === 'mini' && game.mini.game ? document.getElementById('title-pill').textContent : null;`), 8000), 'a mini-game starts from the menu');
  await sleep(5000);
  shot('5-mini-game');

  // the back button: a step back to the farm, not out of the app
  adb('shell', 'input', 'keyevent', '4');
  check(await until(() => js(`return game.sceneName === 'farm';`), 6000), 'the back button returns from a mini-game to the farm');
  check(inFront(), 'and the app is still on screen');

  // night in the barn
  await js(`game.setMode('night', true); game.dark = 1;`);
  await sleep(600);
  await js(`game.enterBarn();`);
  check(await until(() => js(`return game.sceneName === 'barn';`), 5000), 'the barn opens at night');
  await sleep(3000);
  shot('6-barn-at-night');
  adb('shell', 'input', 'keyevent', '4');
  check(await until(() => js(`return game.sceneName === 'farm';`), 6000), 'the back button returns from the barn to the farm');

  // nothing can reach the network
  const net = await js(`
    const out = {};
    const tryFetch = async u => { try { return (await fetch(u, { cache: 'no-store' })).status; } catch (e) { return 'blocked'; } };
    out.outside = await tryFetch('https://example.com/');
    out.outsideHttp = await tryFetch('http://example.com/');
    out.missing = await tryFetch('nope/missing.json');
    out.escape = await tryFetch('/%2e%2e/%2e%2e/AndroidManifest.xml');
    out.own = await tryFetch('voice/manifest.json');
    out.image = await new Promise(r => { const i = new Image(); i.onload = () => r('loaded'); i.onerror = () => r('blocked'); i.src = 'https://example.com/picture.png?' + Date.now(); setTimeout(() => r('timeout'), 8000); });
    out.sw = await (navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(r => r.length) : -1);
    return out;`);
  console.log('  ' + JSON.stringify(net));
  check(net.own === 200, 'the game\'s own files load');
  check([403, 'blocked'].includes(net.outside) && [403, 'blocked'].includes(net.outsideHttp) && net.image !== 'loaded', 'requests to the outside world are refused');
  check(net.missing === 404 && [404, 'blocked'].includes(net.escape), 'missing files and path tricks get a 404');
  const perms = adb('shell', 'dumpsys', 'package', PKG);
  check(!/android\.permission\.INTERNET/.test(perms), 'the installed app holds no internet permission');

  // leaving the app stops the sound; coming back carries on, same farm
  await js(`window.__sameVisit = true;`);
  adb('shell', 'input', 'keyevent', '3');
  const away = await until(() => js(`return document.hidden && Sfx.ctx.state === 'suspended' ? { hidden: document.hidden, state: Sfx.ctx.state } : null;`), 8000);
  check(!!away, 'the home button stops the sound', JSON.stringify(away || await js(`return { hidden: document.hidden, state: Sfx.ctx.state };`)));
  await sleep(1000);
  launch();
  const home = await until(() => js(`return !document.hidden && Sfx.ctx.state === 'running' && window.__sameVisit === true;`), 8000);
  check(!!home, 'coming back carries on with sound, on the same farm', JSON.stringify(await js(`return { hidden: document.hidden, state: Sfx.ctx.state, same: window.__sameVisit === true };`)));

  // the back button on the farm steps aside without closing the game
  await sleep(800);
  adb('shell', 'input', 'keyevent', '4');
  const aside = await until(() => js(`return document.hidden && Sfx.ctx.state === 'suspended';`), 8000);
  check(!!aside && !inFront(), 'the back button on the farm leaves the app and stops the sound');
  launch();
  check(await until(() => js(`return !document.hidden && Sfx.ctx.state === 'running' && window.__sameVisit === true && game.stars === 2;`), 8000), 'and the game is as it was on return');
  await sleep(1500);
  shot('7-back-on-the-farm');

  // closing the app for good: the stars are still there next time
  adb('shell', 'am', 'force-stop', PKG);
  await sleep(1000);
  console.log(launch());
  await connect();
  check(await gameReady(), 'the game starts again after being closed');
  const again = await js(`return { stars: game.stars, pill: document.getElementById('star-pill').textContent, sameVisit: window.__sameVisit === true };`);
  check(again.stars === 2 && !again.sameVisit, 'the saved stars survive closing the app', JSON.stringify(again));

  check(pageErrors.length === 0, 'no script errors in the page', pageErrors.slice(0, 5).join(' | '));
}

try {
  console.log(`Android ${adb('shell', 'getprop', 'ro.build.version.release')} (API ${adb('shell', 'getprop', 'ro.build.version.sdk')}), ${mode} check`);
  console.log('  WebView: ' + (adbTry('shell', 'dumpsys', 'webviewupdate').split('\n').find(l => /Current WebView package/.test(l)) || 'unknown').trim());
  await (mode === 'outdated' ? outdated() : play());
} catch (e) {
  check(false, 'the check ran to the end', e.message);
  try { shot('failure'); } catch (x) { }
}
if (ws) try { ws.close(); } catch (e) { }
adbTry('forward', '--remove', `tcp:${PORT}`);
console.log(failures.length ? `\n${failures.length} problem(s):\n - ${failures.join('\n - ')}` : '\nAll checks passed.');
process.exit(failures.length ? 1 : 0);
