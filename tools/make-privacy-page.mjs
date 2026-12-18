// Writes the privacy policy from js/privacy.js into privacy/index.html as plain HTML, so the
// /privacy page the app stores link to reads without JavaScript. Run after changing the policy:
//     node tools/make-privacy-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('..', import.meta.url);
const ctx = {};
vm.runInNewContext(readFileSync(new URL('js/privacy.js', root), 'utf8') + '\nthis.P = PRIVACY_POLICY;', ctx);
const page = new URL('privacy/index.html', root);
const html = readFileSync(page, 'utf8');
const main = `<main class="wrap">
  <h1>Privacy Policy</h1>
  <p class="date">Last updated: ${ctx.P.updated}</p>
<!-- generated from js/privacy.js by tools/make-privacy-page.mjs: edit that file, not this -->
${ctx.P.html.trim()}
</main>`;
const out = html.replace(/<main[\s\S]*?<\/main>/, main)
  .replace(/<footer>[\s\S]*?<\/footer>/, '<footer>\n  <div class="wrap">© 2026 AI Applications and Solutions</div>\n</footer>');
writeFileSync(page, out);
console.log('privacy/index.html updated,', out.length, 'bytes');
