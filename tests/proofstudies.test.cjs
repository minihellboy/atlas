const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const buildDir = mkdtempSync(join(tmpdir(), 'proof-studies-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/threesum/math.ts', '--module', 'commonjs',
  '--target', 'es2022', '--skipLibCheck', '--outDir', buildDir,
]);
const { schonhage, sparseProductBudget } = require(join(buildDir, 'math.js'));

function close(a, b, tolerance = 1e-10) {
  assert.ok(Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b)), `${a} != ${b}`);
}

test('Schönhage cancellation recovers the inner product while outer errors remain', () => {
  for (let seed = 0; seed < 50; seed++) {
    const x = [seed % 7 - 3, 2, -1], y = [1, seed % 5 - 2, 4];
    const p = [2, seed % 3, -1, 3], q = [-2, 4, seed % 4, 1];
    for (const t of [0, 0.25, 0.7, 1]) {
      const s = schonhage(x, y, p, q, t);
      s.products.forEach((v, k) => close(v, (x[Math.floor(k / 3)] + t * s.ph[k]) * (y[k % 3] + t * s.qh[k])));
      close(s.recovered, t * t * p.reduce((sum, v, k) => sum + v * q[k], 0));
      close(s.cross.reduce((a, b) => a + b, 0), 0);
    }
  }
  const s = schonhage([2, -1, 3], [1, 4, -2], [1, 2, -1, 3], [2, -1, 4, 1]);
  assert.notEqual(s.products[0], s.target[0], 'raw outer coefficients must not masquerade as clean outputs');
});

test('fixing the number of inner levels removes errors in two simultaneous matrix products', () => {
  const basis = (n, i) => Array.from({ length: n }, (_, k) => Number(k === i));
  const gamma = Array.from({ length: 7 }, (_, a) => Array.from({ length: 7 }, (_, b) => {
    const s = schonhage(basis(3, a), basis(3, b), basis(4, a - 3), basis(4, b - 3));
    return [...s.products, s.recovered];
  }));
  const A = Array.from({ length: 2 }, (_, k) => Array.from({ length: 3 }, (_, r) => Array.from({ length: 4 }, (_, c) => (r + 2 * c + k) % 5 - 2)));
  const B = Array.from({ length: 2 }, (_, k) => Array.from({ length: 4 }, (_, r) => Array.from({ length: 3 }, (_, c) => (3 * r - c + k) % 7 - 2)));
  const strings = [];
  for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) if (Number(a >= 3) + Number(b >= 3) === 1) strings.push([a, b]);
  for (let Q = 0; Q < 2; Q++) for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const output = Q === 0 ? [9, 3 * row + col] : [3 * row + col, 9];
    let actual = 0;
    for (const u of strings) for (const v of strings) {
      const qu = u[0] >= 3 ? 0 : 1, qv = v[0] >= 3 ? 0 : 1;
      actual += A[qu][u[1 - qu]][u[qu] - 3] * B[qv][v[qv] - 3][v[1 - qv]] * gamma[u[0]][v[0]][output[0]] * gamma[u[1]][v[1]][output[1]];
    }
    assert.equal(actual, A[Q][row].reduce((sum, a, k) => sum + a * B[Q][k][col], 0));
  }
});

test('query costs balance at the theorem output threshold and reject inadmissible dimensions', () => {
  for (const alpha of [0.001, 0.02, 1 / 18]) {
    const b = sparseProductBudget(alpha, 2 - alpha / 2);
    assert.ok(b.allowed);
    close(b.preprocessing, b.queries);
    assert.ok(b.total < 2);
  }
  assert.equal(sparseProductBudget(0.12, 1.9).allowed, false);
  assert.equal(sparseProductBudget(0.04, 2).allowed, false);
  assert.equal(sparseProductBudget(0, 1.9).allowed, false);
});
