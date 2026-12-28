// Builds the page. Reads app/, writes:
//   dist/web.html          the page on its own, used by the tests
//   ios/Kaash/index.html   the page bundled in the iPhone app: no network, fonts inside, bridge added
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);
const read = (...p) => fs.readFileSync(at(...p), 'utf8');

const ICONS = `trash-2 eye eye-off utensils shopping-basket fuel bus shopping-bag receipt-indian-rupee house
 smartphone heart-pulse graduation-cap clapperboard plane users sparkles landmark gift ellipsis briefcase store
 laptop wallet rotate-ccw percent key-round badge-percent tag plus minus piggy-bank list settings check x delete
 chevron-left chevron-right search hand-coins repeat`.split(/\s+/);

const replace = (text, from, to) => {
  if (typeof from === 'string' ? !text.includes(from) : !from.test(text)) throw Error('missing in the page: ' + from);
  return text.replace(from, () => to);
};

function symbol(name) {
  const svg = read('node_modules/lucide-static/icons', name + '.svg');
  const body = svg.match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1].replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>');
  return `<symbol id="i-${name}" viewBox="0 0 24 24">${body}</symbol>`;
}

function font(subset, extra = '') {
  const file = at('node_modules/@fontsource-variable/anek-latin/files', `anek-latin-${subset}-standard-normal.woff2`);
  const data = fs.readFileSync(file).toString('base64');
  return `@font-face{font-family:"Anek Latin";font-weight:100 800;font-stretch:75% 125%;src:url(data:font/woff2;base64,${data}) format("woff2");${extra}}`;
}

let web = read('app/src.html');
web = replace(web, '/*SPRITE*/', '<!-- Icons: Lucide, ISC licence -->\n' + ICONS.map(symbol).join('\n'));
web = replace(web, '/*RULES*/', '/*RULES-START*/\n' + read('app/rules.js').trim() + '\n/*RULES-END*/');

let ios = web;
ios = replace(ios, /<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,
  `<style>${font('latin')}\n${font('latin-ext', 'unicode-range:U+0100-02BA,U+20A0-20C0')}</style>`);
ios = replace(ios, 'initial-scale=1"', 'initial-scale=1,maximum-scale=1,viewport-fit=cover"');
ios = replace(ios, '<html lang="en">', '<html lang="en" class="ios">');
ios = replace(ios, '<script>\n{\n', '<script>\n' + read('app/bridge.js') + '</script>\n<script>\n{\n');
if (/https:\/\//.test(ios)) throw Error('the iPhone page must not link to the network');

fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/web.html'), web);
fs.writeFileSync(at('ios/Kaash/index.html'), ios);
console.log(`dist/web.html ${(web.length / 1024).toFixed(0)} KB, ios/Kaash/index.html ${(ios.length / 1024).toFixed(0)} KB`);
