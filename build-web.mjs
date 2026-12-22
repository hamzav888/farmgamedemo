// Builds the website into dist/: what Vercel publishes.
// The scripts of each page are joined in their page order, wrapped so that none of their names are
// global any more, and compressed, so the site serves one dense file per page instead of the
// readable source. The iOS and Android apps do not use this: they copy the source files directly.
//   npm install && node build-web.mjs
import { transform } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { COPYRIGHT, AI_NOTICE, OWNER, varied, notice } from './web-notices.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/%20/g, ' '));
const OUT = path.join(ROOT, 'dist');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const EVERY = 1700; // characters of code between two notices

// Compresses code and puts a copyright or AI-use notice about every EVERY characters. esbuild picks the
// line ends, so a notice can only land between two tokens; the result is then compressed again with the
// notices dropped and has to equal the code without them, so no notice can have changed the game.
async function pack(code, loader) {
  const opts = { loader, minify: true, legalComments: 'none', ...(loader === 'js' ? { target: 'es2019' } : {}) };
  const plain = (await transform(code, { ...opts, lineLimit: 160 })).code;
  const lines = plain.split('\n');
  let out = '', run = Infinity, n = 0, literal = false, split = false;
  for (const line of lines) {
    if (run >= EVERY && !literal && !split) { out += `/*! ${notice(n++)} */\n`; run = 0; }
    out += line + '\n'; run += line.length + 1;
    split = line.endsWith('\\'); // a long string carried over to the next line
    if (loader === 'js' && (line.replace(/\\./g, '').match(/`/g) || []).length % 2) literal = !literal;
  }
  // whitespace only: renaming a second time would pick other letters
  const bare = async c => (await transform(c, { loader, minifyWhitespace: true, legalComments: 'none' })).code;
  const again = await bare(out), same = await bare(plain);
  if (again !== same) throw new Error('the notices changed the code');
  return { code: out, notices: n };
}
const HTML_NOTICE = [COPYRIGHT, AI_NOTICE, varied(2)].map(t => `<!-- ${t} -->`).join('\n') + '\n';
const html = s => s.replace(/<!--[\s\S]*?-->\s*/g, '')
  .replace(/(<!DOCTYPE html>\s*)/i, (m, d) => d + HTML_NOTICE)
  .replace(/(<meta charset="[^"]*">\s*)/i, (m, d) => `${d}<meta name="copyright" content="(c) 2026 ${OWNER}. All rights reserved.">\n`)
  .replace('</body>', () => `<!-- ${varied(5)} -->\n</body>`);
const counts = {};

fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['fonts', 'icons', 'music', 'sfx', 'voice']) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
write('manifest.webmanifest', read('manifest.webmanifest'));

// the audio and voice code find the sound folders from their own script's address; the packed file
// sits at the top of the site under another name, so those three lookups are pointed at it
const BASE_LOOKUPS = [/\/js\\\/audio\\\.js\.\*\$\//g, /\/js\\\/voice\\\.js\.\*\$\//g];
const ANY_SCRIPT = '/[^\\/]+\\.js[^\\/]*$/';

async function page(html_, bundle, toRoot) {
  const dir = path.dirname(html_);
  let src = read(html_), parts = [], lookups = 0, first = true;
  src = src.replace(/<script(?:\s+src="([^"]+)")?\s*>([\s\S]*?)<\/script>\s*/g, (m, file, inline) => {
    let code = file ? read(path.join(dir, file)) : inline;
    for (const re of BASE_LOOKUPS) code = code.replace(re, () => { lookups++; return ANY_SCRIPT; });
    parts.push(code);
    if (!first) return '';
    first = false; return `<script src="${toRoot}${bundle}"></script>\n`;
  });
  const want = 3;
  if (lookups !== want) throw new Error(`${html_}: expected ${want} script-address lookups, found ${lookups}`);
  const js = await pack('(()=>{\n' + parts.join('\n;\n') + '\n})();', 'js');
  write(bundle, js.code); counts[bundle] = js.notices;
  write(html_, html(src));
  return parts.length;
}

const css = async f => { const r = await pack(read(f), 'css'); write(f, r.code); counts[f] = r.notices; };

const n1 = await page('index.html', 'farm.js', '');
const n2 = await page('minigames/index.html', 'hub.js', '../');
await css('css/style.css'); await css('minigames/mg.css');
write('privacy/index.html', html(read('privacy/index.html')));

// offline list: the packed files in place of the source scripts
let sw = read('sw.js');
const before = sw;
sw = sw.replace(/^\s*'(?:js|minigames)\/[^']*\.js',\n/gm, '').replace("'css/style.css',", "'css/style.css',\n  'farm.js',\n  'hub.js',");
if (sw === before || /'js\//.test(sw)) throw new Error('sw.js: the offline list did not change as expected');
write('sw.js', (await pack(sw, 'js')).code);

// crawlers are asked to stay out; the privacy policy stays open because the app stores have to read it
write('robots.txt', `# ${AI_NOTICE}\nUser-agent: *\nAllow: /privacy\nDisallow: /\n`);
write('licenses.txt', read('RIGHTS.txt') + '\n\n' + read('CREDITS.md'));

const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' KB';
console.log(`dist/ built: farm.js ${kb('farm.js')} from ${n1} scripts, hub.js ${kb('hub.js')} from ${n2} scripts`);
console.log('notices: ' + Object.entries(counts).map(([f, n]) => `${f} ${n}`).join(', '));
