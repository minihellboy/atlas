const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const buildDir = mkdtempSync(join(tmpdir(), 'proof-studies-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/threesum/math.ts', 'src/deep/kls/response.ts',
  'src/deep/localsmoothing/shells.ts', 'src/deep/eth/transfers.ts', '--module', 'commonjs',
  '--target', 'es2022', '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const { schonhage, sparseProductBudget } = require(join(buildDir, 'threesum/math.js'));
const { tiltResponse, observableResponse, ouBudget } = require(join(buildDir, 'kls/response.js'));
const { focusingShells } = require(join(buildDir, 'localsmoothing/shells.js'));
const { prefixCounts, unrank, leafProbabilities, transferRatio } = require(join(buildDir, 'eth/transfers.js'));
const { randomCNF, satisfies, bruteForce } = require(join(buildDir, 'eth/sat.js'));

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

test('tilted reference laws start isotropic and their derivatives give successive cumulants', () => {
  for (const law of ['uniform', 'gaussian', 'exponential', 'mixture']) {
    close(tiltResponse(law, 0).mean, 0);
    close(tiltResponse(law, 0).variance, 1);
    for (const z of [-0.6, 0, 0.3, 0.6]) {
      const h = 1e-5, s = tiltResponse(law, z), lo = tiltResponse(law, z - h), hi = tiltResponse(law, z + h);
      close((hi.logZ - lo.logZ) / (2 * h), s.mean, 1e-6);
      close((hi.mean - lo.mean) / (2 * h), s.variance, 1e-6);
      close((hi.variance - lo.variance) / (2 * h), s.k3, 1e-6);
      close((hi.k3 - lo.k3) / (2 * h), s.k4, 1e-5);
    }
  }
  assert.throws(() => tiltResponse('exponential', 1), RangeError);
});

test('normalization and the covariance response identity also hold for a nonlinear observable', () => {
  for (const law of ['uniform', 'gaussian', 'exponential', 'mixture']) for (const z of [-0.6, 0, 0.6]) {
    const h = 1e-4, response = observableResponse(law, z, Math.sin);
    close(response.mass, 1, 1e-7);
    const derivative = (observableResponse(law, z + h, Math.sin).average - observableResponse(law, z - h, Math.sin).average) / (2 * h);
    close(derivative, response.covariance, 2e-6);
  }
});

test('Gaussian mode relaxation dissipates variance at exactly twice the Dirichlet energy', () => {
  const c = [1, 0.8, 0.4, 0.2];
  for (const t of [0, 0.4, 1, 3]) {
    const h = 1e-5, s = ouBudget(c, t);
    close((ouBudget(c, t + h).variance - ouBudget(c, t - h).variance) / (2 * h), -2 * s.energy, 1e-7);
    assert.ok(s.ratio <= 1);
    assert.ok(s.variance <= ouBudget(c, 0).variance * Math.exp(-2 * t) + 1e-12);
  }
  close(ouBudget([0, 1], 0).ratio, 0.5);
  close(ouBudget([1], 1).ratio, 1);
});

test('focusing shells have equal critical mass and reproduce the exact integrated radial model', () => {
  for (const n of [2, 3, 4, 6]) {
    const pc = 2 * n / (n - 1);
    const critical = focusingShells(n, pc, 20);
    critical.masses.forEach((mass) => close(mass, Math.LN2));
    close(critical.total, Math.log(2 ** 20));
    close(critical.sobolev, 0);
    for (const p of [pc - 0.25, pc + 0.5]) {
      const s = focusingShells(n, p, 12), q = 1 - s.a;
      close(s.total, (1 - (2 ** -12) ** q) / q);
      close(s.sobolev, (n - 1) / 2 - n / p);
    }
    assert.ok(focusingShells(n, pc - 0.25, 24).norm < focusingShells(n, pc, 24).norm);
  }
});

test('conditional count trees agree with exhaustive SAT and rank every solution exactly once', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const f = randomCNF(6, 3, 10, seed), counts = prefixCounts(f), total = counts.get('');
    assert.equal(total, bruteForce(f).count);
    const solutions = new Set();
    for (let rank = 0; rank < total; rank++) {
      const assignment = unrank(counts, rank);
      assert.ok(satisfies(f, [...assignment].map(Number)));
      solutions.add(assignment);
    }
    assert.equal(solutions.size, total);
    for (const probability of leafProbabilities(counts, true).values()) close(probability, 1 / total);
  }
  const unsat = prefixCounts({ n: 3, clauses: [[1], [-1]] });
  assert.equal(unsat.get(''), 0);
  assert.equal(leafProbabilities(unsat, true).size, 0);
  assert.throws(() => unrank(unsat, 0), RangeError);
  assert.throws(() => prefixCounts({ n: 17, clauses: [] }), RangeError);
});

test('a fair choice among feasible branches is biased even though all outputs satisfy the formula', () => {
  const counts = prefixCounts({ n: 3, clauses: [[1, 2, 3]] });
  const exact = leafProbabilities(counts, true), fair = leafProbabilities(counts, false);
  exact.forEach((p) => close(p, 1 / 7));
  close([...fair.values()].reduce((a, b) => a + b, 0), 1);
  assert.notEqual(fair.get('001'), fair.get('100'));
});

test('the logarithmic reduction budget matches direct substitution and distinguishes variable growth', () => {
  for (const r of [1, 2]) for (const [a, power, logs] of [[3, 1, 0], [1, 1, 1], [1, 2, 0]]) {
    const L = 30, s = Math.exp(L), n = a * s ** power * L ** logs;
    const direct = n * Math.log(Math.log(n)) ** r / Math.sqrt(Math.log(n)) / s;
    close(Math.exp(transferRatio(L, a, power, logs, r)), direct);
  }
  assert.ok(transferRatio(1e6, 3, 1, 0, 1) < transferRatio(1e3, 3, 1, 0, 1));
  assert.ok(transferRatio(1e6, 1, 1, 1, 1) > transferRatio(1e3, 1, 1, 1, 1));
  assert.ok(transferRatio(1e6, 1, 2, 0, 1) > 1e5);
});

test('the stated 3-coloring encoding has one SAT assignment per proper labeled coloring', () => {
  const graphs = [{ n: 2, edges: [[0, 1]] }, { n: 3, edges: [[0, 1], [1, 2], [0, 2]] },
    { n: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] }];
  for (const graph of graphs) {
    const clauses = [], variable = (v, c) => 3 * v + c + 1;
    for (let v = 0; v < graph.n; v++) {
      clauses.push([0, 1, 2].map((c) => variable(v, c)));
      for (let c = 0; c < 3; c++) for (let d = c + 1; d < 3; d++) clauses.push([-variable(v, c), -variable(v, d)]);
    }
    for (const [u, v] of graph.edges) for (let c = 0; c < 3; c++) clauses.push([-variable(u, c), -variable(v, c)]);
    assert.equal(clauses.length, 4 * graph.n + 3 * graph.edges.length);
    let colorings = 0;
    for (let code = 0; code < 3 ** graph.n; code++) {
      const colors = Array.from({ length: graph.n }, (_, v) => Math.floor(code / 3 ** v) % 3);
      if (graph.edges.every(([u, v]) => colors[u] !== colors[v])) colorings++;
    }
    assert.equal(bruteForce({ n: 3 * graph.n, clauses }).count, colorings);
  }
});
