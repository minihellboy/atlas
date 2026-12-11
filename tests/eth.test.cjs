const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const dir = mkdtempSync(join(tmpdir(), 'eth-review-'));
after(() => rmSync(dir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), ['--ignoreConfig', 'src/deep/eth/research.ts', 'src/deep/eth/sat.ts', 'src/deep/eth/algebra.ts', 'src/deep/eth/sources.ts', 'src/deep/eth/transfers.ts', '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck', '--outDir', dir]);
const { recoverHermite, taylorCoefficient, vanishingPolynomial, frontierRatios, segmentationBudget } = require(join(dir, 'research.js'));
const { randomCNF, bruteForce, countSAT, dpll, schoening, ppz, satisfies, sparsify, leaves } = require(join(dir, 'sat.js'));
const { swapPoly, swapMatrix, checkEightSquare, beigelTarui, polyEval, mod } = require(join(dir, 'algebra.js'));
const { SOURCES } = require(join(dir, 'sources.js'));
const { transferRatio } = require(join(dir, 'transfers.js'));
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('Hermite recovery reproduces arbitrary integer coefficients once multiplicities exceed degree', () => {
  for (let d = 0; d <= 6; d++) for (let Q = 1; Q <= 4; Q++) for (let J = 1; J <= 3; J++) {
    const p = Array.from({ length: d + 1 }, (_, i) => BigInt((i * 7 + d * 3) % 11 - 5));
    const nodes = Array.from({ length: Q }, (_, i) => BigInt(i + 1));
    const data = nodes.map(t => Array.from({ length: J }, (_, j) => taylorCoefficient(p, t, j)));
    const recovered = recoverHermite(nodes, data, d);
    if (Q * J <= d) assert.equal(recovered, null);
    else assert.deepEqual(recovered, p.map(n => ({ n, d: 1n })));
  }
});
test('insufficient data has an explicit nonzero kernel that changes the count at zero', () => {
  for (const nodes of [[1n], [1n, 2n], [1n, 2n, 3n]]) for (const J of [1, 2, 3]) {
    const p = vanishingPolynomial(nodes, J);
    assert.equal(p.length - 1, nodes.length * J);
    assert.notEqual(p[0], 0n);
    for (const t of nodes) for (let j = 0; j < J; j++) assert.equal(taylorCoefficient(p, t, j), 0n);
  }
  assert.throws(() => recoverHermite([1n, 1n], [[1n], [2n]], 1), RangeError);
  assert.throws(() => recoverHermite([1n, 2n], [[1n], [2n]], 0), RangeError);
});
test('component counting is exact beyond the floating-point integer limit', () => {
  const f = { n: 60, clauses: [Array.from({ length: 60 }, (_, i) => i + 1)] };
  assert.equal(countSAT(f).count, (1n << 60n) - 1n);
  assert.equal(countSAT({ n: 100, clauses: [] }).count, 1n << 100n);
  assert.equal(countSAT({ n: 100, clauses: [[1], [-1]] }).count, 0n);
});
test('complete solvers agree with exhaustive enumeration; randomized witnesses really satisfy', () => {
  for (let seed = 1; seed <= 45; seed++) {
    const f = randomCNF(8, 3, 12 + seed % 30, seed);
    const exact = bruteForce(f), count = countSAT(f), decision = dpll(f);
    assert.equal(count.count, BigInt(exact.count)); assert.equal(decision.sat, exact.sat);
    for (const result of [decision, schoening(f, 500, seed), ppz(f, 100, seed)]) if (result.sat) assert.ok(satisfies(f, result.witness));
  }
});
test('sparsification partitions assignments without losing or duplicating models', () => {
  for (let seed = 1; seed <= 15; seed++) {
    const f = randomCNF(7, 3, 20, seed), tree = sparsify(f, 2, 2000), ls = leaves(tree.root);
    assert.equal(ls.reduce((s, l) => s + bruteForce({ n: f.n, clauses: l.clauses }).count, 0), bruteForce(f).count);
    for (let bits = 0; bits < 128; bits++) {
      const assignment = Array.from({ length: 7 }, (_, i) => (bits >> i) & 1);
      assert.equal(ls.filter(l => satisfies({ n: 7, clauses: l.clauses }, assignment)).length, Number(satisfies(f, assignment)));
    }
  }
});
test('small swap matrices have the claimed support, fixed eigenspaces and rank', () => {
  for (const Q of [1, 2, 3]) for (let R = 1; R <= Q + 1; R++) {
    const check = swapMatrix(swapPoly(Q, 2, R));
    assert.ok(check.supportOk); assert.equal(check.fixedOk, check.fixedTotal); assert.equal(check.rank, check.expectedRank);
  }
});
test('the eight-square specialization and parity lifts satisfy their exact identities', () => {
  assert.equal(checkEightSquare(), 4096);
  for (let level = 1; level <= 8; level++) {
    const p = beigelTarui(level), modulus = 1n << BigInt(level);
    for (let y = -10n; y <= 20n; y++) assert.equal(mod(polyEval(p, y), modulus), y % 2n === 0n ? 1n : 0n);
  }
});
test('log-space frontier comparisons agree with direct arithmetic and separate fixed power savings', () => {
  for (const L of [10, 30, 100]) for (const r of [1, 2]) {
    const f = frontierRatios(L, .1, r), n = Math.exp(L);
    close(Math.exp(f.claimed), Math.log(Math.log(n)) ** r / Math.sqrt(Math.log(n)));
    close(Math.exp(f.weak), n ** -.1);
  }
  assert.ok(frontierRatios(1e6, .01, 1).gap > 9000);
  assert.throws(() => frontierRatios(0, .1, 1), RangeError);
});
test('segmentation adds branching and solving exponents and respects b ≤ t', () => {
  for (const csp of [true, false]) {
    const L = 100, beta = .5, b = L ** beta, x = segmentationBudget(L, beta, csp);
    close(x.branch, 1 / b); close(x.solve, csp ? 1 / Math.sqrt(L) : Math.log(b) / Math.sqrt(L + Math.log(Math.log(b))));
    close(x.total, x.branch + x.solve);
  }
  assert.throws(() => segmentationBudget(8, 10, true), RangeError);
});
test('every supplied article reference maps once and source IDs remain unique', () => {
  assert.deepEqual(SOURCES.filter(s => s.wiki).map(s => s.wiki).sort((a, b) => a - b), Array.from({ length: 31 }, (_, i) => i + 1));
  assert.equal(new Set(SOURCES.map(s => s.id)).size, SOURCES.length);
  for (const source of SOURCES) assert.equal(new URL(source.url).protocol, 'https:');
  const main = readFileSync('src/deep/eth/main.ts', 'utf8');
  const statement = main.split('const LEAN_SRC = `')[1].split('`;')[0];
  const pinned = readFileSync('public/research/eth/SubexponentialSAT.lean', 'utf8');
  for (const part of statement.split('\n\ntheorem')) assert.ok(pinned.includes(part.startsWith('noncomputable') ? part : 'theorem' + part));
});


test('simulation power preserves a rate limit while variable growth can consume it', () => {
  const regimes = [[3, 1, 0], [1, 1, .25], [1, 1, .5], [1, 1, 1], [1, 2, 0]];
  for (const [a, power, logs] of regimes) for (const L of [4, 10, 20]) for (const r of [1, 2]) for (const p of [1, 3, 10]) {
    const s = Math.exp(L), n = a * s ** power * L ** logs;
    const direct = p * n * Math.log(Math.log(n)) ** r / Math.sqrt(Math.log(n)) / s;
    close(Math.exp(Math.log(p) + transferRatio(L, a, power, logs, r)), direct);
  }
  // Far-tail checks distinguish the quarter-log saving from the sqrt-log boundary.
  for (const r of [1, 2]) {
    assert.ok(transferRatio(1e16, 1, 1, .25, r) < transferRatio(1e8, 1, 1, .25, r));
    assert.ok(transferRatio(1e16, 1, 1, .5, r) > transferRatio(1e8, 1, 1, .5, r));
    close(transferRatio(1e16, 1, 1, .5, r), r * Math.log(Math.log(1e16)));
  }
});
