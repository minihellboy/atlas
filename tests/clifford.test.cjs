const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Clifford algebra lab demo
const buildDir = mkdtempSync(join(tmpdir(), 'clifford-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/scenes/clifford/algebra.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/scenes', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'clifford/algebra.js'));
const close = (a, b, tol = 1e-12) => Array.from(a).forEach((x, i) => assert.ok(Math.abs(x - b[i]) < tol, `${Array.from(a)} != ${Array.from(b)}`));

test('generators square to the signature and anticommute', () => {
  for (const [p, q] of [[3, 0], [0, 3], [2, 2], [1, 3]]) {
    const A = m.algebra(p, q);
    for (let i = 0; i < A.n; i++) for (let j = 0; j < A.n; j++) {
      const ei = m.blade(A, 1 << i), ej = m.blade(A, 1 << j);
      const s = m.add(m.mul(A, ei, ej), m.mul(A, ej, ei));
      close(s, m.scale(i === j ? 2 * A.sig[i] : 0, m.blade(A, 0)));
    }
  }
});

test('associativity on random multivectors', () => {
  const A = m.algebra(2, 2);
  let seed = 5;
  const r = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
  for (let t = 0; t < 20; t++) {
    const x = Float64Array.from({ length: 16 }, r), y = Float64Array.from({ length: 16 }, r), z = Float64Array.from({ length: 16 }, r);
    close(m.mul(A, m.mul(A, x, y), z), m.mul(A, x, m.mul(A, y, z)), 1e-12);
  }
});

test('the even part of Cl(3,0) is ℍ', () => {
  const { i, j, k } = m.QUAT_UNITS, A = m.CL3, minus1 = m.blade(A, 0, -1);
  close(m.mul(A, i, i), minus1); close(m.mul(A, j, j), minus1); close(m.mul(A, k, k), minus1);
  close(m.mul(A, m.mul(A, i, j), k), minus1);
  close(m.mul(A, i, j), k);
});

test('rotors rotate like quaternions, return to −1 at 360° and to +1 at 720°', () => {
  for (let s = 1; s < 30; s++) {
    const n = [Math.sin(s), Math.cos(2 * s), Math.sin(3 * s)];
    const l = Math.hypot(...n), u = n.map((x) => x / l);
    const th = 0.37 * s, v = [Math.cos(s), 0.5, -Math.sin(s)];
    const R = m.rotor(u, th);
    const w = m.sandwich(R, v);
    for (const g of [0, 2, 3]) assert.ok(m.gradePart(w, g).every((x) => Math.abs(x) < 1e-12), 'pure vector');
    close([w[1], w[2], w[4]], m.quatRotate(m.toQuaternion(R), v));
    // Right-hand rule about n: angle th from v⊥ towards n × v⊥
    const dot = (a, b) => a.reduce((x, y, i) => x + y * b[i], 0);
    const vp = v.map((x, i) => x - dot(v, u) * u[i]);
    const nxv = [u[1] * vp[2] - u[2] * vp[1], u[2] * vp[0] - u[0] * vp[2], u[0] * vp[1] - u[1] * vp[0]];
    const expected = v.map((x, i) => dot(v, u) * u[i] + Math.cos(th) * vp[i] + Math.sin(th) * nxv[i]);
    close([w[1], w[2], w[4]], expected, 1e-12);
  }
  close(m.rotor([0, 0, 1], 2 * Math.PI), m.blade(m.CL3, 0, -1), 1e-12);
  close(m.rotor([0, 0, 1], 4 * Math.PI), m.blade(m.CL3, 0, 1), 1e-12);
});

test('Bott periodicity: invariants agree with the classification for p + q ≤ 9', () => {
  for (let p = 0; p <= 9; p++) for (let q = 0; p + q <= 9; q++) assert.ok(m.invariants(p, q).consistent, `Cl(${p},${q})`);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => m.invariants(0, n).label),
    ['ℝ', 'ℂ', 'ℍ', 'ℍ ⊕ ℍ', 'Mat(2, ℍ)', 'Mat(4, ℂ)', 'Mat(8, ℝ)', 'Mat(8, ℝ) ⊕ Mat(8, ℝ)', 'Mat(16, ℝ)']);
  assert.equal(m.invariants(3, 0).label, 'Mat(2, ℂ)');
});
