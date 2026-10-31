const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Exact checks for the prime-gaps deep dive: the segmented sieve and the
// maximal gaps (OEIS A002386/A005250), Miller–Rabin, the Jacobsthal function
// of the primorials (OEIS A048670) by exact search and by brute force, the
// covering certificate through the Chinese remainder theorem, smooth numbers,
// Dickman's ρ, Rankin's trick, the stages of the Erdős–Rankin sieve, and the
// tilted residue law of the 2026 argument in exact rational arithmetic
const buildDir = mkdtempSync(join(tmpdir(), 'primegaps-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/primegaps/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'primegaps/math.js'));

test('segmented sieve: π(10⁸) and every maximal gap below 10⁸', () => {
  const s = m.scanGaps(1e8);
  assert.equal(s.primes, 5761455);
  assert.deepEqual(s.records, m.KNOWN_RECORDS.filter(([p]) => p < 1e8));
  // the ones quoted on the page
  const rec = new Map(s.records.map(([p, g]) => [p, g]));
  for (const [p, g] of [[1327, 34], [31397, 72], [155921, 86], [360653, 96], [370261, 112], [492113, 114], [1349533, 118], [1357201, 132], [47326693, 220]]) assert.equal(rec.get(p), g);
  // Cramér ratio below 10⁸ peaks at the gap 210 after 20831323
  assert.equal(s.maxCramer.p, 20831323);
  assert.equal(s.maxCramer.gap, 210);
  // the tail is a decreasing count starting from all gaps
  assert.equal(s.tail[0], s.tailTotal);
  for (let i = 1; i < s.tail.length; i++) assert.ok(s.tail[i] <= s.tail[i - 1]);
});

test('segmented sieve agrees with the simple sieve and handles segment edges', () => {
  for (const [n, seg] of [[10, 4], [1000, 7], [100003, 64], [65536 * 2 + 1, 1 << 10]]) {
    const simple = m.primesUpTo(n);
    const s = m.scanGaps(n, undefined, seg);
    assert.equal(s.primes, simple.length, `π(${n})`);
    let best = 0;
    const recs = [];
    for (let i = 0; i + 1 < simple.length; i++) {
      const g = simple[i + 1] - simple[i];
      if (g > best) { best = g; recs.push([simple[i], g]); }
    }
    assert.deepEqual(s.records, recs);
  }
});

test('every OEIS maximal gap up to 1.3·10⁹ (about 10 s)', () => {
  const s = m.scanGaps(1.3e9);
  assert.deepEqual(s.records, m.KNOWN_RECORDS);
  assert.deepEqual(s.records.at(-1), [1294268491, 288]);
});

test('Miller–Rabin against trial division and known pseudoprimes', () => {
  for (let n = 0; n < 20000; n++) assert.equal(m.isPrimeBig(BigInt(n)), m.isPrimeSmall(n), String(n));
  assert.ok(m.isPrimeBig(2n ** 61n - 1n));
  assert.ok(!m.isPrimeBig(2n ** 61n + 1n));
  // strong pseudoprime to bases 2, 3, 5, 7 and a Carmichael number
  assert.ok(!m.isPrimeBig(3215031751n));
  assert.ok(!m.isPrimeBig(561n));
  // 10! + 1 = 11 · 329891 and 11! + 1 = 39916801 is prime
  assert.ok(!m.isPrimeBig(m.factorial(10) + 1n));
  assert.ok(m.isPrimeBig(m.factorial(11) + 1n));
});

test('factorial and primorial runs: every number has its small divisor', () => {
  for (const M of [m.factorial(20), m.primorial(20)]) {
    for (let k = 2; k <= 20; k++) {
      const v = M + BigInt(k);
      assert.ok(m.smallestFactor(v, 20) > 0 && !m.isPrimeBig(v));
    }
    const { below, above } = m.primeNeighbours(M + 2n);
    assert.ok(below <= M + 1n && above > M + 20n);
  }
});

const A048670 = [2, 4, 6, 10, 14, 22, 26, 34, 40, 46, 58, 66, 74, 90];

test('j(P_k) by exact search equals OEIS A048670 for k ≤ 14, with verified covers', () => {
  let startY = 1;
  for (let k = 1; k <= A048670.length; k++) {
    const r = m.jacobsthalPrimorial(k, startY);
    startY = r.j - 1;
    assert.equal(r.j, A048670[k - 1], `k = ${k}`);
    // the returned classes really cover [1, j − 1] …
    assert.deepEqual(m.uncovered(r.j - 1, r.primes, r.classes), []);
    // … and the exhausted search finds nothing for [1, j]
    const none = m.coverSearch(r.j, r.primes);
    assert.equal(none.classes, null);
    assert.ok(none.complete);
  }
});

test('j(P_k) by brute force over a full period agrees for k ≤ 8', () => {
  const ps = m.primesUpTo(19);
  let P = 1;
  for (let k = 1; k <= 8; k++) {
    P *= ps[k - 1];
    assert.equal(m.jacobsthalBrute(P), A048670[k - 1], `P_${k} = ${P}`);
  }
  assert.equal(m.jacobsthalBrute(12), 4);
});

test('covering certificate: CRT gives N with N + 1, …, N + y composite', () => {
  for (const k of [4, 6, 8, 10, 12]) {
    const r = m.jacobsthalPrimorial(k);
    const y = r.j - 1;
    const c = m.certificate(r.primes, r.classes, y);
    assert.ok(c.ok);
    assert.equal(c.M, r.primes.reduce((a, p) => a * BigInt(p), 1n));
    // N ≡ −a_p (mod p) for each prime
    r.primes.forEach((p, i) => assert.equal(((c.N + BigInt(r.classes[i])) % BigInt(p) + BigInt(p)) % BigInt(p), 0n));
    for (let j = 1; j <= y; j++) {
      const v = c.N + BigInt(j);
      assert.equal(v % BigInt(c.witness[j - 1]), 0n);
      assert.ok(!m.isPrimeBig(v), `N + ${j} composite`);
    }
    assert.ok(c.N > BigInt(r.primes.at(-1)) && c.N <= BigInt(r.primes.at(-1)) + c.M);
  }
  const { x, M } = m.crt([2n, 3n, 2n], [3n, 5n, 7n]);
  assert.equal(x, 23n);
  assert.equal(M, 105n);
});

test('greedy and zero classes', () => {
  const ps = m.primesUpTo(13);
  // zeros cover [2, 13] but not 1
  assert.deepEqual(m.uncovered(13, ps, ps.map(() => 0)), [1]);
  const g = m.greedyClasses(16, ps);
  assert.deepEqual(m.uncovered(16, ps, g), []);
});

test('Ψ(x, y) against trial division; Dickman ρ; Rankin’s bound', () => {
  const lpf = m.largestPrimeFactors(20000);
  const bigP = (n) => { let p = 1; for (let d = 2; d * d <= n; d++) while (n % d === 0) { p = d; n /= d; } return n > 1 ? Math.max(p, n) : p; };
  for (const n of [1, 2, 97, 1024, 9991, 19999]) assert.equal(lpf[n], bigP(n));
  for (const [x, y] of [[100, 5], [1000, 10], [20000, 30], [20000, 141]]) {
    let c = 0;
    for (let n = 1; n <= x; n++) if (bigP(n) <= y) c++;
    assert.equal(m.psi(x, y, lpf), c);
    const ps = m.primesUpTo(y);
    assert.ok(m.rankinBest(x, y, ps).bound >= c);
  }
  // Ψ(100, 5) = 34 (the 5-smooth numbers up to 100, 1 included)
  assert.equal(m.psi(100, 5, lpf), 34);
  const t = m.dickmanTable(11);
  assert.ok(Math.abs(m.dickman(2, t) - (1 - Math.log(2))) < 1e-8);
  assert.ok(Math.abs(m.dickman(3, t) - 0.0486083882911307) < 1e-8);
  assert.ok(Math.abs(m.dickman(1.5, t) - (1 - Math.log(1.5))) < 1e-8);
  assert.ok(m.dickman(10, t) > 2.7e-11 && m.dickman(10, t) < 2.85e-11);
});

test('Erdős–Rankin stage 1 leaves 1, the primes in (x/2, y] and the (w, z]-smooth numbers', () => {
  const x = 400, y = 900, w = 5, z = 23; // y < w·x/2
  const s = m.rankinStages(x, y, w, z, m.isPrimeSmall);
  const factors = (n) => { const f = []; for (let d = 2; d * d <= n; d++) while (n % d === 0) { f.push(d); n /= d; } if (n > 1) f.push(n); return f; };
  const expect = [];
  for (let n = 1; n <= y; n++) {
    const f = factors(n);
    if (n === 1 || (m.isPrimeSmall(n) && n > x / 2) || f.every((p) => p > w && p <= z)) expect.push(n);
  }
  assert.deepEqual(s.stage1, expect);
  assert.ok(s.stage2.length < s.stage1.length);
  assert.deepEqual(s.large, m.primesUpTo(x).filter((p) => p > x / 2));
  // greedy stage 3 can only shrink the survivors, by at least one per prime while any remain
  const r = m.largePrimeStage(s.stage2, s.large, 'richest', m.mulberry32(3));
  r.curve.forEach((v, i) => { if (i) assert.ok(v < r.curve[i - 1] || r.curve[i - 1] === 0); });
});

test('tilted residue law: P(n survives) = A ∏_{p|n} f(p), by exhaustive enumeration', () => {
  const primes = [3, 5, 7];
  const f = [{ n: 1n, d: 2n }, { n: 1n, d: 3n }, { n: 2n, d: 5n }];
  for (let n = 1; n <= 2 * 105; n++) {
    const { enumerated, formula } = m.tiltLawEnumerated(n, primes, f);
    assert.ok(m.feq(enumerated, formula), `n = ${n}`);
  }
  // f ≡ 1 is the uniform choice: survival ∏ (1 − 1/p) for every n
  const one = primes.map(() => ({ n: 1n, d: 1n }));
  const { enumerated } = m.tiltLawEnumerated(15, primes, one);
  assert.ok(m.feq(enumerated, { n: 2n * 4n * 6n, d: 3n * 5n * 7n }));
  // the floating-point version used by the figure, and the sampler's class-0 frequency
  const ps = [13, 17, 19, 23];
  const L = Math.log(30000), t = 3;
  const A = ps.reduce((a, p) => a * (1 - m.tiltBeta(p, m.tiltF(p, t, L))), 1);
  assert.ok(Math.abs(m.tiltedA(ps, t, L) - A) < 1e-15);
  assert.ok(Math.abs(m.tiltedSurvival(13 * 17, ps, t, L) - A * m.tiltF(13, t, L) * m.tiltF(17, t, L)) < 1e-15);
  const rng = m.mulberry32(11);
  let zeros = 0;
  const N = 40000;
  for (let i = 0; i < N; i++) if (m.tiltedDraw([13], t, L, rng)[0] === 0) zeros++;
  const p0 = 1 - 12 * m.tiltBeta(13, m.tiltF(13, t, L));
  assert.ok(Math.abs(zeros / N - p0) < 0.01);
});

test('iterated-log shapes: each paper’s gain', () => {
  const L = m.iterated(50);
  const v = Object.fromEntries(m.BOUNDS.map((b) => [b.id, b.log10(L.L2, L.L3, L.L4, L.L1log10)]));
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12);
  close(v.fgkmt - v.rankin, Math.log10(L.L3));
  close(v.gpt56 - v.fgkmt, Math.log10(L.L3 / L.L4 ** 2));
  close(v.astra - v.rankin, Math.log10(L.L2));
  assert.ok(v.astra < v.mp && v.mp < v.cramer);
  // at X = 10^18 the iterated logs quoted on the page
  const lx = 18 * Math.LN10;
  assert.ok(Math.abs(Math.log(Math.log(lx)) - 1.315) < 0.001);
  assert.ok(Math.abs(Math.log(Math.log(Math.log(lx))) - 0.274) < 0.001);
});
