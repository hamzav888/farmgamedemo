// Builds the website into dist/: what Vercel publishes.
// The scripts of each page are joined in their page order, wrapped so that none of their names are
// global any more, and compressed, so the site serves one dense file per page instead of the
// readable source. The iOS and Android apps do not use this: they copy the source files directly.
//   npm install && node build-web.mjs
import { transform } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/%20/g, ' '));
const OUT = path.join(ROOT, 'dist');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const NOTICE = '/*! Sunny Barn Farm. Copyright (c) 2026 AI Applications and Solutions. All rights reserved. No part of this file may be copied, modified or reused. */\n';

fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['fonts', 'icons', 'music', 'sfx', 'voice']) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
write('manifest.webmanifest', read('manifest.webmanifest'));

// the audio and voice code find the sound folders from their own script's address; the packed file
// sits at the top of the site under another name, so those three lookups are pointed at it
const BASE_LOOKUPS = [/\/js\\\/audio\\\.js\.\*\$\//g, /\/js\\\/voice\\\.js\.\*\$\//g];
const ANY_SCRIPT = '/[^\\/]+\\.js[^\\/]*$/';

async function page(html, bundle, toRoot) {
  const dir = path.dirname(html);
  let src = read(html), parts = [], lookups = 0, first = true;
  src = src.replace(/<script(?:\s+src="([^"]+)")?\s*>([\s\S]*?)<\/script>\s*/g, (m, file, inline) => {
    let code = file ? read(path.join(dir, file)) : inline;
    for (const re of BASE_LOOKUPS) code = code.replace(re, () => { lookups++; return ANY_SCRIPT; });
    parts.push(code);
    if (!first) return '';
    first = false; return `<script src="${toRoot}${bundle}"></script>\n`;
  });
  const want = html === 'index.html' ? 3 : 3;
  if (lookups !== want) throw new Error(`${html}: expected ${want} script-address lookups, found ${lookups}`);
  const js = await transform('(()=>{\n' + parts.join('\n;\n') + '\n})();', { minify: true, target: 'es2019', legalComments: 'none' });
  write(bundle, NOTICE + js.code);
  write(html, src.replace(/<!--[\s\S]*?-->\s*/g, ''));
  return parts.length;
}

const css = async f => write(f, NOTICE + (await transform(read(f), { loader: 'css', minify: true, legalComments: 'none' })).code);

const n1 = await page('index.html', 'farm.js', '');
const n2 = await page('minigames/index.html', 'hub.js', '../');
await css('css/style.css'); await css('minigames/mg.css');
write('privacy/index.html', read('privacy/index.html').replace(/<!--[\s\S]*?-->\s*/g, ''));

// offline list: the packed files in place of the source scripts
let sw = read('sw.js');
const before = sw;
sw = sw.replace(/^\s*'(?:js|minigames)\/[^']*\.js',\n/gm, '').replace("'css/style.css',", "'css/style.css',\n  'farm.js',\n  'hub.js',");
if (sw === before || /'js\//.test(sw)) throw new Error('sw.js: the offline list did not change as expected');
write('sw.js', (await transform(sw, { minify: true, legalComments: 'none' })).code);

const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' KB';
console.log(`dist/ built: farm.js ${kb('farm.js')} from ${n1} scripts, hub.js ${kb('hub.js')} from ${n2} scripts`);
