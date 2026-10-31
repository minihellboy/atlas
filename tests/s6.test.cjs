const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the S⁶ deep dive: Cayley–Dickson properties, the octonion table,
// G₂ as derivations, the almost complex structure and its Nijenhuis tensor
const buildDir = mkdtempSync(join(tmpdir(), 's6-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/s6/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 's6/math.js'));

const close = (a, b, tol = 1e-9) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < tol, `${a} != ${b}`));

test('Cayley–Dickson ladder loses one property at each step', () => {
  const r = [0, 1, 2, 3, 4].map((k) => m.cdReport(k));
  assert.deepEqual(r.map((x) => x.commutative > 0), [false, false, true, true, true]);
  assert.deepEqual(r.map((x) => x.associative > 0), [false, false, false, true, true]);
  assert.deepEqual(r.map((x) => x.alternative > 0), [false, false, false, false, true]);
  assert.deepEqual(r.map((x) => x.composition > 0), [false, false, false, false, true]);
  const [x, y] = r[4].zeroDivisor;
  assert.ok(m.cdMul(x, y).every((t) => t === 0));
});

test('Fano octonions: alternative, normed, and isomorphic in behaviour to Cayley–Dickson', () => {
  for (let i = 1; i <= 7; i++) for (let j = 1; j <= 7; j++) if (i !== j) {
    const [s, k] = m.unitMul(i, j), [t, l] = m.unitMul(j, i);
    assert.equal(k, l); assert.equal(s, -t);
  }
  let seed = 3;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) % 7) - 3;
  for (let t = 0; t < 200; t++) {
    const x = Array.from({ length: 8 }, rnd), y = Array.from({ length: 8 }, rnd);
    const xy = m.octMul(x, y);
    assert.equal(m.dot(xy, xy), m.dot(x, x) * m.dot(y, y));
    assert.deepEqual(m.octMul(x, m.octMul(x, y)), m.octMul(m.octMul(x, x), y));
  }
  // Not associative: (e1 e2) e3 ≠ e1 (e2 e3)
  const e = (i) => Array.from({ length: 8 }, (_, j) => (j === i ? 1 : 0));
  assert.notDeepEqual(m.octMul(m.octMul(e(1), e(2)), e(3)), m.octMul(e(1), m.octMul(e(2), e(3))));
});

test('derivations: so(3) for the quaternions, G₂ (dimension 14) for the octonions', () => {
  assert.equal(m.derivationDimension(3, m.quatUnit), 3);
  assert.equal(m.derivationDimension(7, m.unitMul), 14);
});

test('J² = −1 on tangent vectors of S² and S⁶', () => {
  for (const S of [m.S2, m.S6]) for (let s = 1; s < 20; s++) {
    const x = m.randomPoint(S.dim, s);
    const v = m.proj(x, m.randomPoint(S.dim, s + 100));
    const Jv = m.J(S, x, v);
    assert.ok(Math.abs(m.dot(Jv, x)) < 1e-12 && Math.abs(m.dot(Jv, v)) < 1e-12);
    close(m.J(S, x, Jv), m.scale(-1, v), 1e-12);
  }
});

test('Nijenhuis tensor: zero on S², nonzero and G₂-homogeneous on S⁶; formula matches brackets', () => {
  for (let s = 1; s < 8; s++) {
    for (const S of [m.S2, m.S6]) {
      const x = m.randomPoint(S.dim, s);
      const a = m.randomPoint(S.dim, s + 50), b = m.randomPoint(S.dim, s + 90);
      const X = m.proj(x, a), Y = m.proj(x, b);
      const N = m.nijenhuis(S, x, X, Y);
      close(m.nijenhuisByBrackets(S, x, a, b), N, 1e-6);
      if (S.dim === 3) close(N, [0, 0, 0], 1e-12);
      // Antisymmetric and J-antilinear
      close(m.nijenhuis(S, x, Y, X), m.scale(-1, N), 1e-12);
      close(m.nijenhuis(S, x, m.J(S, x, X), Y), m.scale(-1, m.J(S, x, N)), 1e-12);
    }
  }
  // On S⁶, |N(e, f)| for orthonormal e, f ⊥ Je is the same at every point
  const sizes = [];
  for (let s = 1; s < 10; s++) {
    const x = m.randomPoint(7, s);
    const B = m.adaptedBasis(m.S6, x, s);
    sizes.push(m.norm(m.nijenhuis(m.S6, x, B[0], B[2])));
  }
  sizes.forEach((v) => assert.ok(Math.abs(v - sizes[0]) < 1e-9 && v > 1));
});

test('the sphere sieve leaves exactly S² and S⁶', () => {
  assert.deepEqual(m.sphereSieve(16).filter((t) => t.survives).map((t) => t.n), [2, 6]);
});
