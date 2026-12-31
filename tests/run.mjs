// Runs every test script and fails if any of them reports FAIL or an uncaught error.
//   npm test              all of them
//   npm test -- sms week  only these
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '../dist/test-output');
fs.mkdirSync(out, { recursive: true });

const ALL = ['sms', 'plan', 'test A', 'test B', 'test C', 'iostest', 'smsapp', 'cross', 'week', 'free dark', 'free light', 'work dark', 'work light', 'swipe', 'tap', 'leg dark', 'leg light', 'same', 'theme'];
const wanted = process.argv.slice(2);
const runs = wanted.length ? ALL.filter(t => wanted.includes(t.split(' ')[0])) : ALL;
const unknown = wanted.filter(w => !ALL.some(t => t.split(' ')[0] === w));
if (unknown.length) { console.error('No such test: ' + unknown.join(', ')); process.exit(2); }

// A few at a time: the tests are independent, but some of them measure animations.
const queue = [...runs], limit = Math.max(1, Math.min(3, os.cpus().length - 1));
let failed = 0;
const one = run => new Promise(done => {
  const [name, ...args] = run.split(' ');
  execFile(process.execPath, [path.join(here, name + '.cjs'), ...args], { cwd: out, timeout: 120000 }, (error, stdout, stderr) => {
    const text = stdout + stderr, bad = error || /^(FAIL|ERR)|\d+ FAIL|errors \[ /m.test(text);
    const passed = (text.match(/^ok /gm) || []).length;
    console.log(`${bad ? '✗' : '✓'} ${run}${passed ? ` (${passed} checks)` : ''}`);
    if (bad) {
      failed++;
      console.log(text.trim().split('\n').filter(l => !/^ok /.test(l)).map(l => '    ' + l).join('\n'));
      if (error?.killed) console.log('    stopped: no end after 2 minutes');
    }
    done();
  });
});
await Promise.all(Array.from({ length: limit }, async () => { while (queue.length) await one(queue.shift()); }));
console.log(failed ? `\n${failed} of ${runs.length} failed` : `\nAll ${runs.length} passed`);
process.exit(failed ? 1 : 0);
