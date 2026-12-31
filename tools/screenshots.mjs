// Takes the README pictures from the built page, with made-up sample entries on a fixed date.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const { page: url } = createRequire(import.meta.url)('../tests/paths.cjs');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../docs/images');

const entry = (id, k, amt, c, d, n = '') => [id, { k, amt, c, n, d, at: Number(d.slice(8)) * 100 + Number(id.split('-')[1]) }];
const month = (key, rows) => ({ items: Object.fromEntries(rows.map(([k, amt, c, day, n], i) =>
  entry(`m${key}-${i}`, k, amt, c, `${key.slice(0, 4)}-${key.slice(4)}-${String(day).padStart(2, '0')}`, n))) });
const work = (key, rows) => ({ items: Object.fromEntries(rows.map(([amt, w, day, n, due, by, x], i) =>
  [`f${key}-${i}`, { k: 'fr', amt, w, n, d: `${key.slice(0, 4)}-${key.slice(4)}-${String(day).padStart(2, '0')}`, at: i, ...(due && { due }), ...(by && { st: 'todo', by, x }) }])) });
const daily = [180, 1250, 640, 90, 420, 75, 899, 210, 320, 1100, 60, 540], kinds = ['food', 'fuel', 'grocery', 'travel', 'food', 'food', 'shop', 'health', 'fun', 'grocery', 'travel', 'food'];
const spread = (n, scale) => Array.from({ length: n }, (_, i) => ['out', Math.round(daily[i % 12] * scale / 5) * 5, kinds[i % 12], 1 + (i * 5) % 28]);

const docs = {
  main: {
    start: 2000, open: 15000, budget: 20000, caps: { food: 3000 },
    boxes: Object.fromEntries([3, 8, 12, 17, 21, 26, 30, 34, 45, 52].map((n, i) => ['b' + n, { d: `2026-12-${String(8 + i).padStart(2, '0')}`, at: i }])),
    bills: { l1: { n: 'Electricity', amt: 900, day: 22, c: 'bills', from: '2026-12' }, l2: { n: 'WiFi', amt: 599, day: 26, c: 'bills', from: '2026-12' } }
  },
  m202612: month('202612', [
    ['in', 28000, 'salary', 1], ['in', 3500, 'freelance', 10, 'Logo design'],
    ['out', 180, 'food', 18, 'Lunch'], ['out', 60, 'travel', 18, 'Bus'], ['out', 640, 'grocery', 17, 'Supermarket'], ['out', 1200, 'fuel', 16],
    ['out', 899, 'shop', 14, 'Shoes'], ['out', 350, 'food', 13, 'Dinner'], ['out', 240, 'health', 11], ['out', 320, 'fun', 9, 'Movie'],
    ['out', 780, 'grocery', 7], ['out', 5500, 'rent', 5], ['out', 150, 'food', 4], ['out', 299, 'recharge', 3], ['out', 90, 'travel', 2]
  ]),
  f202612: work('202612', [
    [4500, 'Video editing', 17, 'Wedding film'], [2500, 'Poster design', 14, 'Bakery'], [3500, 'Logo design', 10, 'Studio'], [1500, 'Poster design', 5, 'School fest'], [3000, 'Video editing', 16, 'Travel reel', 1],
    [2500, 'Poster design', 12, 'Bakery', 0, '2026-12-19', 'A3, 2 designs'], [6000, 'Video editing', 13, 'Studio', 0, '2026-12-22', 'Wedding, 8 minutes'], [0, 'Logo design', 15, 'School fest', 0, '2027-01-04']
  ]),
  f202611: work('202611', [[4000, 'Video editing', 12, ''], [2000, 'Poster design', 20, '']]),
  m202611: month('202611', [['in', 28000, 'salary', 1], ['out', 5500, 'rent', 5], ...spread(16, 1)]),
  m202610: month('202610', [['in', 28000, 'salary', 1], ['out', 5500, 'rent', 5], ...spread(14, 1.3)]),
  m202609: month('202609', [['in', 28000, 'salary', 1], ['out', 5500, 'rent', 5], ...spread(12, .8)])
};

const browser = await chromium.launch();
for (const theme of ['dark', 'light']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: theme });
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => { throw e; });
  await page.clock.install({ time: new Date('2026-12-18T16:30:00') });
  await page.clock.resume();
  // What KaashApp.swift provides on the phone.
  await page.addInitScript(saved => {
    window.webkit = { messageHandlers: {
      store: { postMessage: async m => m.op === 'load' ? saved : m.op === 'inbox' ? '{"items":[]}' : true },
      share: { postMessage: async () => true }, haptic: { postMessage() {} }
    } };
  }, JSON.stringify(docs));
  await page.goto(url);
  await page.evaluate(() => { const s = document.documentElement.style; s.setProperty('--safe-top', '47px'); s.setProperty('--safe-bottom', '34px'); });
  const tap = sel => page.evaluate(q => document.querySelector(q).click(), sel);
  const shot = async name => { await page.waitForTimeout(1400); await page.screenshot({ path: path.join(out, `${name}-${theme}.png`) }); };
  await shot('home');
  await tap('nav [data-go=savings]'); await shot('savings');
  await tap('nav [data-go=activity]'); await shot('monthly');
  await tap('nav [data-go=freelance]'); await shot('work');
  await tap('#f-seg [data-v=income]'); await shot('freelance');
  await tap('nav [data-go=home]'); await page.waitForTimeout(300);
  await tap('#b-exp');
  for (const key of '450') { await page.click(`[data-k="${key}"]`); await page.waitForTimeout(80); }
  await tap('#d-tx [data-c=food]'); await shot('add');
  await page.close();
}

// The banner at the top of the README.
const banner = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
const img = name => `data:image/png;base64,${fs.readFileSync(path.join(out, name + '.png')).toString('base64')}`;
await banner.setContent(`<style>
body{margin:0;width:1280px;height:720px;overflow:hidden;position:relative;background:radial-gradient(circle at 50% 30%,#17704f,#0a3224 75%)}
img{position:absolute;width:290px;border-radius:44px;border:8px solid #0b0f0d;box-shadow:0 30px 70px #0009;outline:1px solid #ffffff2e}
</style>
<img src="${img('home-light')}" style="left:60px;top:96px"><img src="${img('savings-dark')}" style="left:342px;top:52px">
<img src="${img('monthly-light')}" style="left:632px;top:96px"><img src="${img('home-dark')}" style="left:914px;top:52px">`);
await banner.waitForTimeout(200);
await banner.screenshot({ path: path.join(out, 'preview.png') });
await browser.close();
