const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// The timeline's time axis (src/timeline/ribbon.ts): one year as before,
// several years without collisions
const buildDir = mkdtempSync(join(tmpdir(), 'ribbon-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/timeline/ribbon.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src/timeline', '--outDir', buildDir,
]);
const { ribbon } = require(join(buildDir, 'ribbon.js'));

test('one year: twelve labelled months, the old positions', () => {
  const r = ribbon(['2026-02-15', '2026-10-26']);
  assert.equal(r.years, 1);
  assert.deepEqual(r.ticks.map((t) => t.label), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
  assert.ok(Math.abs(r.pos('2026-01-01') - 0.5 / 31 / 12) < 1e-12);
  assert.ok(Math.abs(r.pos('2026-07-16') - (6 + 15.5 / 31) / 12) < 1e-12);
});

test('several years: quarterly ticks, January carries its year, the same month in two years apart', () => {
  const r = ribbon(['2026-11-03', '2027-02-10']);
  assert.equal(r.years, 2);
  assert.equal(r.ticks.length, 8);
  assert.deepEqual(r.ticks.filter((t) => t.label.startsWith('Jan')).map((t) => t.label), ['Jan 2026', 'Jan 2027']);
  assert.ok(Math.abs(r.pos('2027-03-01') - r.pos('2026-03-01') - 0.5) < 1e-12);
  const dates = ['2026-01-01', '2026-06-30', '2026-12-31', '2027-01-01', '2027-12-31'];
  const xs = dates.map(r.pos);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] > xs[i - 1]);
  assert.ok(xs[0] > 0 && xs[xs.length - 1] < 1);
});
