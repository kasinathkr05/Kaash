// Draws the app icon: a gold coin on a banknote rosette. Writes the 1024 px icon for Xcode
// and a rounded copy for the README.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { font } = createRequire(import.meta.url)('../tests/paths.cjs');
const face = fs.readFileSync(font + 'latin-ext-standard-normal.woff2').toString('base64');

let rosette = '';
for (let k = 0; k < 14; k++) {
  let d = '';
  for (let a = 0; a <= 360; a += 2) {
    const t = a * Math.PI / 180, r = 74 + 16 * Math.sin(9 * t + k * .45) + 7 * Math.cos(4 * t - k * .3);
    d += `${a ? 'L' : 'M'}${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
  }
  rosette += `<path d="${d}Z"/>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
await page.setContent(`<style>
@font-face{font-family:A;font-weight:100 800;font-stretch:75% 125%;src:url(data:font/woff2;base64,${face})}
html{background:transparent}body{margin:0}
#icon{width:1024px;height:1024px;overflow:hidden;position:relative;background:linear-gradient(#12593f,#0a3224)}
svg{position:absolute;inset:-60px;width:1144px;height:1144px;stroke:#ffd257;fill:none;stroke-width:.75;opacity:.42}
i{position:absolute;inset:222px;border-radius:50%;background:linear-gradient(#fff0b5,#ffc93d);box-shadow:0 24px 60px #0006}
b{position:absolute;inset:0;display:grid;place-items:center;font:800 520px/1 A;color:#0b2117;transform:translateY(-16px)}
</style><div id="icon"><svg viewBox="-100 -100 200 200">${rosette}</svg><i></i><b>₹</b></div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, 'ios/Kaash/Assets.xcassets/AppIcon.appiconset/icon.png') });
await page.addStyleTag({ content: '#icon{border-radius:228px}body{zoom:.25}' });
await page.setViewportSize({ width: 256, height: 256 });
await page.screenshot({ path: path.join(root, 'docs/images/icon.png'), omitBackground: true });
await browser.close();
