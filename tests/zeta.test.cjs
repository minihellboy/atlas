const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const buildDir = mkdtempSync(join(tmpdir(), 'zeta-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/scenes/zeta/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--outDir', buildDir,
]);
const { zeta, zetaGrid, theta, hardyZ, hardyZImag, criticalZeros } = require(join(buildDir, 'math.js'));
// Independently generated with mpmath at 60 decimal places, then rounded to
// IEEE doubles. Regenerate and run the wider sweep with scripts/check-zeta-reference.py.
const reference = require('./fixtures/zeta-reference.json');

function close(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);
}

test('Euler–Maclaurin agrees with independent zeta values throughout the display domain', () => {
  for (const [sigma, t, re, im] of reference.zeta) {
    const v = zeta(sigma, t, { re: 0, im: 0 });
    const tolerance = 5e-13 * Math.max(1, Math.hypot(re, im));
    assert.ok(Math.hypot(v.re - re, v.im - im) <= tolerance, `zeta(${sigma}, ${t})`);
  }
  assert.equal(zeta(1, 0, { re: 0, im: 0 }).re, Infinity);
});

test('continuous theta and Hardy Z match independent references, including low heights', () => {
  for (const [t, expectedTheta, expectedZ] of reference.hardy) {
    close(theta(t), expectedTheta, 1e-13, `theta(${t})`);
    close(hardyZ(t), expectedZ, 1e-13, `Z(${t})`);
    close(hardyZImag(t), 0, 1e-13, `Im Z(${t})`);
    close(theta(-t), -theta(t), 1e-13, 'odd theta');
    close(hardyZ(-t), hardyZ(t), 1e-13, 'even Z');
  }
});

test('grid agrees with scalar evaluation and preserves finite values arbitrarily near the pole', () => {
  const sigmas = Float64Array.from([-1, 0, 1 / 12, 1 / 8, 0.5, 7 / 8, 11 / 12, 1 - 1e-13, 1, 1 + 1e-13, 2]);
  const ts = Float64Array.from([0, 0.01, 1, 14.134725141734695, 30, 80]);
  const re = new Float64Array(sigmas.length * ts.length), im = new Float64Array(re.length);
  zetaGrid(sigmas, ts, re, im);
  for (let j = 0; j < ts.length; j++) for (let i = 0; i < sigmas.length; i++) {
    const k = j * sigmas.length + i;
    if (sigmas[i] === 1 && ts[j] === 0) {
      assert.ok(Number.isFinite(re[k]) && re[k] >= 1e9, 'finite rendering sentinel');
    } else {
      const v = zeta(sigmas[i], ts[j], { re: 0, im: 0 });
      assert.equal(re[k], v.re);
      assert.equal(im[k], v.im);
    }
  }
});

test('sign scan finds the 21 reference zeros up to the maximum display height', () => {
  const zeros = criticalZeros(80);
  assert.equal(zeros.length, 21);
  zeros.forEach((t, i) => {
    close(t, reference.zeros[i], 1e-11, `zero ${i + 1}`);
    assert.ok(Math.abs(hardyZ(t)) < 1e-11, 'small residual');
    assert.ok(hardyZ(t - 1e-5) * hardyZ(t + 1e-5) < 0, 'root is bracketed');
  });
  assert.equal(criticalZeros(10).length, 0);
  assert.equal(criticalZeros(60).length, 13);
});

test('scanner includes the first interval and rejects steps that cannot advance', () => {
  const zeros = criticalZeros(20, 20);
  assert.equal(zeros.length, 1);
  close(zeros[0], reference.zeros[0], 1e-11, 'first interval root');
  assert.deepEqual(criticalZeros(0), []);
  for (const step of [0, -1, Infinity, NaN]) assert.throws(() => criticalZeros(80, step), RangeError);
  for (const T of [-1, Infinity, NaN]) assert.throws(() => criticalZeros(T), RangeError);
});
