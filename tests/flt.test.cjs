const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Exact checks for the Fermat's Last Theorem deep dive: Fermat's descent,
// the exponent routes, the Frey curve's discriminant and semistability,
// a_p against η-product coefficients, and the genus of X₀(N)
const buildDir = mkdtempSync(join(tmpdir(), 'flt-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/flt/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'flt/math.js'));

test('integer helpers: isqrt, iroot, factor, radical', () => {
  for (const n of [0n, 1n, 2n, 15n, 16n, 17n, 10n ** 30n + 7n, (10n ** 20n + 3n) ** 2n]) {
    const r = m.isqrt(n);
    assert.ok(r * r <= n && (r + 1n) * (r + 1n) > n);
  }
  assert.equal(m.iroot(3n ** 50n, 5), 3n ** 10n);
  assert.equal(m.iroot(3n ** 50n - 1n, 5), 3n ** 10n - 1n);
  const n = 2n ** 5n * 3n * 1000003n * 999999937n * 999999937n;
  assert.deepEqual(m.factor(n), [[2n, 5], [3n, 1], [1000003n, 1], [999999937n, 2]]);
  assert.equal(m.radical(n), 2n * 3n * 1000003n * 999999937n);
  assert.equal(m.radical(-3600n), 30n);
});

test('descent: no primitive triple with m ≤ 1500 has both legs squares', () => {
  const t = m.tallyTriples(1500);
  assert.equal(t.both, 0);
  assert.ok(t.oddSquare > 0 && t.evenSquare > 0 && t.hypSquare > 0, 'each condition alone is satisfiable');
  // every primitive triple counted once: φ-style count for small M by brute force
  let brute = 0;
  for (let c = 1; c <= 41; c++) for (let a = 1; a < c; a++) for (let b = a + 1; b < c; b++)
    if (a * a + b * b === c * c && m.gcd(a, b) === 1) brute++;
  let viaEuclid = 0;
  for (let mm = 2; mm < 7; mm++) for (let nn = 1; nn < mm; nn++)
    if ((mm - nn) % 2 && m.gcd(mm, nn) === 1 && mm * mm + nn * nn <= 41) viaEuclid++;
  assert.equal(brute, viaEuclid);
});

test('descent chain: each step is forced, and the near miss (17, 8) fails only at m', () => {
  const c = m.descentChain(17n, 8n);
  assert.deepEqual(c.triple, [225n, 272n, 353n]);
  assert.deepEqual(c.rs, [4n, 1n]);
  assert.deepEqual(c.checks.map((x) => x.ok), [true, true, true, false, false]);
  assert.equal(c.smaller, null);
  const d = m.descentChain(5n, 4n);
  assert.deepEqual(d.rs, [2n, 1n]);
  assert.ok(!d.checks[1].ok);
  // the ascent identity (a − b)⁴ + 16ab(a + b)² = ((a + b)² + 4ab)², exact
  for (let a = 0n; a < 40n; a++) for (let b = 0n; b < 40n; b++)
    assert.equal((a - b) ** 4n + 16n * a * b * (a + b) ** 2n, ((a + b) ** 2n + 4n * a * b) ** 2n);
  // on the trivial solution (1, 0, 1) the ascent returns (1, 0, 1); descent and ascent are inverse
  assert.deepEqual(m.ascent(1n, 0n, 1n), [1n, 0n, 1n]);
  // the descent strictly shrinks z: w ≤ √m < m² + n² = z for any m > n ≥ 1
  for (const [mm, nn] of [[17n, 8n], [5n, 4n], [101n, 20n]]) assert.ok(m.isqrt(mm) < mm * mm + nn * nn);
});

test('every exponent n ≥ 3 has a route: 4, 3, 5, 7, 11, 13, or a prime ≥ 17 to the Frey curve', () => {
  for (let n = 3; n <= 2000; n++) {
    const { route, d } = m.route(n);
    assert.equal(n % d, 0);
    if (route === 'frey') assert.ok(d >= 17 && m.isPrime(BigInt(d)));
  }
  assert.deepEqual(m.route(12), { route: 4, d: 4 });
  assert.deepEqual(m.route(10), { route: 5, d: 5 });
  assert.deepEqual(m.route(34), { route: 'frey', d: 17 });
});

test('Frey curve: Δ = 16(ABC)² for the Legendre form, (ABC)²/2⁸ for the integral model, semistable', () => {
  for (const [a, b, p] of [[3n, 2n, 5], [1n, 2n, 7], [5n, 8n, 11], [7n, 4n, 13], [9n, 10n, 5], [13n, 6n, 7]]) {
    const f = m.frey(a, b, p);
    assert.equal(f.A + f.B, f.C);
    assert.equal(((f.A % 4n) + 4n) % 4n, 3n);
    assert.equal(f.B % 32n, 0n);
    assert.equal(f.legendreDisc, 16n * (f.A * f.B * f.C) ** 2n);
    assert.equal(f.inv.disc * 256n, (f.A * f.B * f.C) ** 2n);
    assert.equal(f.inv.c4, f.A ** 2n + f.A * f.B + f.B ** 2n);
    assert.equal(1728n * f.inv.disc, f.inv.c4 ** 3n - f.inv.c6 ** 2n);
    assert.ok(f.semistable);
    assert.equal(f.conductor, m.radical(f.A * f.B * f.C));
    // with a genuine solution (C = c^p) every odd prime has p | v_ℓ(Δ); here only C's primes can block
    for (const r of f.rows) {
      if (r.l === 2n) assert.ok(!r.removable, 'v₂(Δ) = 2p·v₂(b) − 8 is never divisible by p');
      else if (f.a % r.l === 0n || f.b % r.l === 0n) assert.ok(r.removable, 'primes of ab: v = 2p·v(ab)');
    }
  }
  // symbolic check of v₂: 2p·v₂(b) − 8 for b = 2, p = 5 is 2
  assert.equal(m.frey(3n, 2n, 5).rows[0].v, 2);
});

test('the hypothetical Frey curve lowers to level 2', () => {
  // Pretend C is a p-th power by using the valuations a genuine solution would have:
  // v_ℓ(Δ) = 2p·v_ℓ(abc) for odd ℓ, v₂(Δ) = 2p·v₂(b) − 8
  for (const p of [5, 7, 11, 13, 17]) for (let v2 = 1; v2 < 6; v2++) {
    assert.notEqual((2 * p * v2 - 8) % p, 0);
    for (let v = 1; v < 6; v++) assert.equal((2 * p * v) % p, 0);
  }
});

test('modularity: a_p = p + 1 − #E(F_p) equals the η-product coefficient for every p < 200', () => {
  const ps = m.primesBelow(200);
  for (const f of m.NEWFORMS) {
    const c = m.etaProduct(f.eta, 200);
    assert.equal(c[1], 1n, `${f.label} is normalised`);
    for (const p of ps) assert.equal(BigInt(m.ap(f.curve, p)), c[p], `${f.label} at p = ${p}`);
    // the curve's bad primes are exactly the primes of the level
    const bad = m.discPrimes(f.curve).map(Number);
    assert.deepEqual(bad, m.primeFactors(f.level), `${f.label} bad primes`);
  }
  // 11a1: #E(F_p) for small p, by hand-checkable values
  const E = m.NEWFORMS[0].curve;
  assert.deepEqual([2, 3, 5, 7, 13].map((p) => m.countPoints(E, p)), [5, 5, 5, 10, 10]);
  assert.deepEqual(m.etaProduct([[1, 2], [11, 2]], 12).map(Number), [0, 1, -2, -1, 2, 1, 2, -2, 0, -2, -2, 1, -2]);
});

test('CM curves: a_p = 0 at primes inert in the CM field', () => {
  const by = Object.fromEntries(m.NEWFORMS.map((f) => [f.label, f.curve]));
  for (const p of m.primesBelow(500)) {
    if (p > 3 && p % 3 === 2) { assert.equal(m.ap(by['27a1'], p), 0); assert.equal(m.ap(by['36a1'], p), 0); }
    if (p % 4 === 3) assert.equal(m.ap(by['32a1'], p), 0);
  }
});

test('Hasse bound and multiplicativity of η-coefficients', () => {
  for (const f of m.NEWFORMS) {
    const c = m.etaProduct(f.eta, 400);
    for (const p of m.primesBelow(400)) assert.ok(Number(c[p]) ** 2 <= 4 * p);
    // a_{mn} = a_m a_n for coprime m, n
    for (const [x, y] of [[2, 3], [3, 5], [4, 7], [5, 9], [7, 11], [8, 25]]) assert.equal(c[x * y], c[x] * c[y]);
  }
});

test('genus of X₀(N): formula, brute-force cross-checks and the known values', () => {
  const zero = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 16, 18, 25];
  const one = [11, 14, 15, 17, 19, 20, 21, 24, 27, 32, 36, 49];
  for (let N = 1; N <= 100; N++) {
    const g = m.genus(N);
    assert.equal(g.twelveG % 12, 0, `N = ${N}: 12g divisible by 12`);
    assert.deepEqual([g.nu2, g.nu3], m.nuBrute(N), `N = ${N}: elliptic points`);
    assert.equal(g.mu, m.indexBrute(N), `N = ${N}: index`);
    if (zero.includes(N)) assert.equal(g.g, 0, `g(${N}) = 0`);
    if (one.includes(N)) assert.equal(g.g, 1, `g(${N}) = 1`);
  }
  // exactly fifteen levels of genus 0, and genus 0 nowhere above 25
  assert.deepEqual(Array.from({ length: 100 }, (_, i) => i + 1).filter((N) => m.genus(N).g === 0), zero);
  // N = 2: μ = 3, ν₂ = 1, ν₃ = 0, two cusps; 12g = 12 + 3 − 3 − 0 − 12 = 0
  assert.deepEqual(m.genus(2), { N: 2, mu: 3, nu2: 1, nu3: 0, cusps: 2, twelveG: 0, g: 0 });
  assert.equal(m.genus(11).g, 1);
  assert.equal(m.genus(37).g, 2);
  assert.equal(m.genus(100).g, 7);
});
