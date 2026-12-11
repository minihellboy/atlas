const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { createHash } = require('node:crypto');
const dir = mkdtempSync(join(tmpdir(), 'quasirh-workbenches-'));
after(() => rmSync(dir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), ['--ignoreConfig', 'src/deep/quasirh/advanced-math.ts', '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck', '--outDir', dir]);
const M = require(join(dir, 'advanced-math.js'));
const close = (a, b, tolerance = 1e-10) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);

test('Eisenstein arithmetic respects norm, associates, splitting, and inert primes', () => {
  assert.deepEqual(M.primary({ a: 3, b: 1 }), { a: -2, b: -3 });
  assert.deepEqual(M.primary({ a: 5, b: 0 }), { a: -5, b: 0 });
  assert.equal(M.primary({ a: 1, b: -1 }), null);
  const primes = M.primeIdeals(108);
  assert.deepEqual(primes.filter(p => M.en(p) === 7), [{ a: -2, b: -3 }, { a: 1, b: 3 }]);
  assert.deepEqual(primes.filter(p => M.en(p) === 25), [{ a: -5, b: 0 }]);
  for (const z of M.ideals(108)) {
    const fs = M.factor(z, primes);
    assert.deepEqual(fs.reduce((r, f) => M.em(r, M.epow(f.p, f.power)), { a: 1, b: 0 }), z);
    for (const u of M.units) assert.deepEqual(M.primary(M.em(z, u)), z);
  }
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) {
    const z = { a, b }, w = { a: 2, b: -3 };
    assert.equal(M.en(M.em(z, w)), M.en(z) * M.en(w));
  }
});

test('actual local sextic symbols match F7 and preserve multiplicativity including zeros', () => {
  const p = { a: 1, b: 3 }, residues = [1, 3, 2, 6, 4, 5];
  residues.forEach((a, k) => assert.equal(M.sextic({ a, b: 0 }, p), k));
  assert.equal(M.sextic({ a: 0, b: 0 }, p), -1);
  for (const prime of M.primeIdeals(61).filter(p => M.en(p) % 6 === 1)) {
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const z = { a, b }, w = { a: b, b: a + 1 }, c = M.sextic(z, prime), d = M.sextic(w, prime);
      assert.equal(M.sextic(M.em(z, w), prime), c < 0 || d < 0 ? -1 : (c + d) % 6);
      assert.equal(M.sextic(M.epow(z, 6), prime), c < 0 ? -1 : 0);
    }
  }
});

test('finite Fourier transforms obey Gauss magnitudes and Parseval for all selectable primes', () => {
  for (const p of [7, 13, 19, 31, 37]) {
    let energy = 0;
    for (let a = 0; a < p; a++) {
      const tau = M.gauss(p, a).reduce(M.add, { re: 0, im: 0 });
      close(M.norm2(tau), a ? p : 0);
      energy += M.norm2(tau);
    }
    close(energy, p * (p - 1), 1e-8);
  }
});

test('genuine sixth-power family rows differ by precisely the removed multiples', () => {
  const primes = M.primeIdeals(19).filter(p => M.en(p) % 6 === 1).slice(0, 3);
  for (const D of [8, 14, 25, 40, 61, 90]) {
    const rows = [{ a: 1, b: 0 }, ...primes.map(p => M.epow(p, 6))];
    const result = M.family(D, rows);
    primes.forEach((p, i) => {
      close(result.sums[0].re - result.sums[i + 1].re, result.missing(p).re);
      close(result.sums[i + 1].im, 0);
    });
  }
});

test('Gaussian Poisson sums agree under the non-self-dual Eisenstein normalization', () => {
  for (const t of [.4, .5, .77, 1, 1.6, 2.5]) {
    const r = M.gaussianPoisson(t), wider = M.gaussianPoisson(t, 18);
    close(r.direct, r.dual, 1e-13);
    close(r.direct, wider.direct, 1e-13);
    close(r.dual, wider.dual, 1e-13);
  }
});

test('cube inversion recovers the original signal including exact cube boundaries', () => {
  for (const X of [8, 26, 27, 28, 63, 64, 80, 125, 216]) for (const angle of [0, .5, 1.5, 3.1, 6.2]) {
    const r = M.cubeModel(X, angle);
    close(r.inverted.re, r.original.re, 1e-12);
    close(r.inverted.im, r.original.im, 1e-12);
    if (!angle) close(r.original.re, Array.from({ length: X }, (_, i) => 1 / Math.sqrt(i + 1)).reduce((a, b) => a + b));
  }
});

test('endpoint formulas agree with the positive certificate across boundaries and interior', () => {
  for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
    const r = M.endpoint(i / 80, j / 48);
    close(-r.E, r.certificate, 1e-14);
    assert.ok(r.J > 0 && r.J <= 2.5);
    assert.ok(r.square > 0 && r.remainder >= 0);
    assert.ok(-r.E >= 49 / 440640);
  }
});

test('Mellin target cancellation is positive, gamma independent, and quadrature stable', () => {
  const reference = M.mellin(.96, 14, .96, 14, 4000);
  for (const gamma of [0, 14, 30]) {
    const z = M.mellin(.96, gamma, .96, gamma);
    close(z.re, reference.re, 1e-12);
    assert.equal(z.im, 0);
    assert.ok(z.re > 0);
  }
  const plus = M.mellin(.96, 20, .96, 14), minus = M.mellin(.96, 8, .96, 14);
  close(plus.re, minus.re);
  close(plus.im, -minus.im);
});

test('Lean browser excerpts retain their pinned identities and honest verification status', () => {
  const source = JSON.parse(readFileSync('src/deep/quasirh/lean-sources.json', 'utf8'));
  assert.equal(source.entries.length, 10);
  assert.equal(source.verification.compiled, false);
  assert.equal(source.verification.comparatorRun, false);
  for (const e of source.entries) {
    assert.equal(createHash('sha256').update(e.excerpt).digest('hex'), e.excerptSha256);
    assert.equal(e.excerpt.trimEnd().split('\n').length, e.lineEnd - e.lineStart + 1);
    assert.ok(e.url.includes(source.commit));
    assert.ok(e.assumptions.length && e.mappingCaveat && e.role && e.paper.location);
  }
});
