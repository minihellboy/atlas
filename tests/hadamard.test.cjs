const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Hadamard deep dive: the published sign string, the classical
// constructions and the orders they reach, Williamson matrices by search, and
// the nine 2026 matrices over cyclic groups rebuilt and verified as Hadamard.
// Parameters are compared with Egan, Kotsireas, London, Ó Catháin, arXiv:2610.27175v2, Tables 1–2.
const buildDir = mkdtempSync(join(tmpdir(), 'hadamard-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/hadamard/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'hadamard/math.js'));
const data = require(join(buildDir, 'hadamard/data.js'));
const TWELVE = [668, 716, 892, 1132, 1244, 1388, 1436, 1676, 1772, 1916, 1948, 1964];

test('the published string: 23,828 signs with the pinned SHA-256, tiled exactly by the twelve slots', () => {
  assert.equal(data.SIGNS.length, 23828);
  assert.match(data.SIGNS, /^[+-]+$/);
  assert.equal(createHash('sha256').update(data.SIGNS).digest('hex'), data.SIGNS_SHA256);
  assert.deepEqual(data.SLOTS.map((s) => s.order), TWELVE);
  // extra border data carried by the three non-cyclic orders, read off the posted program
  const extra = { 1388: 1360, 1436: 5264, 1916: 528 };
  let position = 0;
  for (const s of data.SLOTS) {
    assert.equal(s.offset, position);
    assert.equal(s.signs % 4, 0);
    assert.equal(s.signs + s.border, s.order); // n = 4v + b
    assert.equal(s.cyclic, s.border <= 4);
    position += s.signs + (extra[s.order] ?? 0);
  }
  assert.equal(position, data.SIGNS.length);
  for (const n of TWELVE) { assert.ok(m.isPrime(n / 4)); assert.equal((n / 4) % 4, 3); }
});

test('Sylvester, Paley I, Paley II and Kronecker products are Hadamard; random signs are not', () => {
  const H = (rows) => m.check(m.fromRows(rows)).hadamard;
  for (let k = 0; k <= 6; k++) assert.ok(H(m.sylvester(k)));
  for (const p of [3, 7, 11, 19, 23, 31, 43, 47]) assert.ok(H(m.paley1(p)), `Paley I, p = ${p}`);
  for (const p of [5, 13, 17, 29, 37]) assert.ok(H(m.paley2(p)), `Paley II, p = ${p}`);
  assert.ok(H(m.kronecker(m.paley1(11), m.paley2(5))));
  assert.throws(() => m.paley1(13));
  let seed = 5;
  const random = Array.from({ length: 20 }, () => Array.from({ length: 20 }, () => ((seed = (seed * 48271) % 2147483647) & 1024 ? 1 : -1)));
  assert.ok(!H(random));
  // Hadamard's bound is attained: log₁₀|det| = (n/2)·log₁₀ n
  for (const M of [m.sylvester(4), m.paley1(19), m.paley2(13)]) assert.ok(Math.abs(m.logAbsDet(M) - (M.length / 2) * Math.log10(M.length)) < 1e-9);
  assert.ok(m.logAbsDet(random) < 10 * Math.log10(20));
});

test('the classical constructions reach every order below 92 and miss the twelve', () => {
  const reach = m.classicalReach(2000);
  assert.equal(reach.length, 500);
  const missed = reach.filter((r) => !r.how).map((r) => r.order);
  assert.equal(missed[0], 92);
  assert.deepEqual(missed.slice(0, 6), [92, 116, 156, 172, 184, 188]);
  assert.equal(missed.length, 136);
  for (const n of TWELVE) assert.ok(missed.includes(n));
  assert.ok(missed.includes(428) && missed.includes(268));
});

test('Williamson matrices by search: quaternion array, four odd squares summing to 4m', () => {
  for (const k of [1, 3, 5, 7, 9, 11, 13, 15, 17, 19]) {
    const seqs = m.williamsonSearch(k);
    assert.ok(seqs, `m = ${k}`);
    for (const s of seqs) for (let i = 1; i < k; i++) assert.equal(s[i], s[k - i]); // symmetric
    for (let s = 1; s < k; s++) assert.equal(m.pafSum(seqs, s), 0);
    assert.equal(seqs.reduce((t, s) => t + m.rowSum(s) ** 2, 0), 4 * k);
    const result = m.check(m.fromRows(m.williamsonArray(seqs)));
    assert.ok(result.hadamard && result.n === 4 * k);
  }
  // the pattern is left multiplication by a quaternion: L_q·L_qᵀ = |q|²·I
  const q = [2, -3, 5, 7];
  const L = m.QUATERNION_ARRAY.map((row) => row.map(([k, sign]) => sign * q[k]));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) assert.equal(L[i].reduce((s, x, k) => s + x * L[j][k], 0), i === j ? 87 : 0);
});

// Table 2 of the paper: row sums and sizes of the sets of −1 entries
const TABLE2 = {
  668: [[2, 0, 0, 0], [82, 83, 83, 83]], 716: [[2, 0, 0, 0], [88, 89, 89, 89]],
  892: [[11, 11, 11, 23], [106, 106, 106, 100]], 1132: [[19, 19, 19, 7], [132, 132, 132, 138]],
  1244: [[21, 19, 21, 1], [145, 146, 145, 155]], 1676: [[2, 0, 0, 0], [208, 209, 209, 209]],
  1772: [[2, 0, 0, 0], [220, 221, 221, 221]], 1948: [[17, 1, 17, 37], [235, 243, 235, 225]],
  1964: [[29, 27, 15, 13], [231, 232, 238, 239]],
};

test('the nine cyclic orders of 2026: generators match the paper, autocorrelations sum to −b, and H·Hᵀ = n·I', () => {
  assert.deepEqual(m.CYCLIC_ORDERS, Object.keys(TABLE2).map(Number));
  for (const n of m.CYCLIC_ORDERS) {
    const X = m.generators(n), v = X[0].length, b = m.slot(n).border;
    assert.equal(4 * v + b, n);
    assert.deepEqual(X.map(m.rowSum), TABLE2[n][0], `row sums at ${n}`);
    assert.deepEqual(X.map((a) => a.filter((x) => x < 0).length), TABLE2[n][1], `set sizes at ${n}`);
    for (let s = 1; s < v; s++) assert.equal(m.pafSum(X, s) + b, 0, `order ${n}, shift ${s}`);
    const result = m.check(m.build2026(n));
    assert.equal(result.n, n);
    assert.equal(result.pairs, (n * (n - 1)) / 2);
    assert.ok(result.hadamard, `order ${n}: ${result.bad} bad pairs`);
  }
  assert.throws(() => m.generators(1388));
});

test('order 668: supplementary difference sets 4-{166; 82, 83, 83, 83; 164}, and a single flipped sign is caught', () => {
  const X = m.generators(668);
  const count = new Array(166).fill(0);
  for (const a of X) {
    const set = [...a].flatMap((x, i) => (x < 0 ? [i] : []));
    for (const i of set) for (const j of set) if (i !== j) count[(i - j + 166) % 166]++;
  }
  assert.ok(count.slice(1).every((c) => c === 164));
  const H = m.build2026(668);
  for (const [i, j] of [[0, 0], [3, 400], [100, 2], [667, 667], [250, 251]]) {
    m.flip(H, i, j);
    const result = m.check(H);
    assert.ok(!result.hadamard);
    assert.equal(result.bad, 667);
    assert.equal(result.worst, 2);
    m.flip(H, i, j);
  }
  assert.ok(m.check(H).hadamard);
});
