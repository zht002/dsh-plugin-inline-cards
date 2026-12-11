const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const files = fs.readdirSync(__dirname).filter((f) => f.endsWith('-test.cjs')).sort();
let failed = 0;
let total = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const m = out.match(/RESULT pass=(\d+) fail=(\d+)/);
  if (m) total += Number(m[1]);
  const okRun = r.status === 0;
  if (!okRun) failed++;
  console.log((okRun ? 'PASS ' : 'FAIL ') + f.padEnd(22) + (m ? 'pass=' + m[1] + ' fail=' + m[2] : 'no result'));
  if (!okRun) console.log(out.split('\n').filter((l) => l.includes('FAIL') || l.includes('Error')).slice(0, 4).join('\n'));
}
console.log('');
console.log((files.length - failed) + '/' + files.length + ' suites green, ' + total + ' assertions');
process.exit(failed ? 1 : 0);
