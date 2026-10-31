const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Exact checks for the elliptic-curve deep dive: the group law, heights,
// Mazur's torsion groups, point counts mod p and Hasse's bound, the record
// curves (every witness point on its curve, independence certified by
// characters mod p, the 2026 curves as specialisations of their families),
// 2-Selmer groups of congruent-number curves and Tunnell's counts
const buildDir = mkdtempSync(join(tmpdir(), 'elliptic-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/elliptic/math.ts', 'src/deep/elliptic/records.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'elliptic/math.js'));
const { records, families } = require(join(buildDir, 'elliptic/records.js'));

test('rationals reduce and isqrt is exact on huge numbers', () => {
  assert.deepEqual(m.q(6, -4), { n: -3n, d: 2n });
  assert.equal(m.qstr(m.qadd(m.q(1, 6), m.q(1, 3))), '1/2');
  const n = 10n ** 80n + 12345n;
  const r = m.isqrt(n * n);
  assert.equal(r, n);
  assert.equal(m.isqrt(n * n - 1n), n - 1n);
  assert.ok(!m.isSquare(n * n + 1n));
});

test('invariants: 1728Δ = c4³ − c6² on every record curve', () => {
  for (const r of records) {
    const v = m.invariants(m.curve(r.ainvs));
    assert.ok(m.qeq(m.qmul(m.q(1728), v.disc), m.qsub(m.qpow(v.c4, 3), m.qmul(v.c6, v.c6))));
  }
});

test('the group law on y² = x³ − 7x + 10: closure, inverses, associativity', () => {
  const E = m.curve([-7, 10]);
  const P = m.pt(1, 2), Q = m.pt(2, 2), R = m.pt(-2, 4);
  for (const X of [P, Q, R, m.pt(-3, 2), m.pt(5, 10)]) assert.ok(m.onCurve(E, X));
  // the line y = 2 meets the curve at x = 1, 2, −3, so P + Q = −(−3, 2) = (−3, −2)
  assert.ok(m.ptEq(m.add(E, P, Q), m.pt(-3, -2)));
  assert.equal(m.add(E, P, m.neg(E, P)), null);
  const pts = [P, Q, R, m.add(E, P, P), m.mul(E, 3, Q), m.sub(E, R, P)];
  for (const A of pts) for (const B of pts) for (const C of pts) {
    assert.ok(m.onCurve(E, m.add(E, A, B)));
    assert.ok(m.ptEq(m.add(E, m.add(E, A, B), C), m.add(E, A, m.add(E, B, C))));
  }
  // general Weierstrass: 37a1, y² + y = x³ − x, P = (0, 0)
  const F = m.curve([0, 0, 1, -1, 0]);
  const S = m.pt(0, 0);
  assert.ok(m.ptEq(m.mul(F, 2, S), m.pt(1, 0)));
  assert.ok(m.ptEq(m.mul(F, 5, S), m.pt('1/4', '-5/8')));
  assert.ok(m.ptEq(m.add(F, m.mul(F, 7, S), m.mul(F, 6, S)), m.mul(F, 13, S)));
});

test('the rank-2 example: independence certified, so rank ≥ 2', () => {
  const c = m.certify(m.curve([-7, 10]), [m.pt(1, 2), m.pt(2, 2)], 2, 2000);
  assert.equal(c.rank, 2);
  assert.ok(c.noTorsion > 0);
});

test('heights: h(x(nP))/n² settles; digits grow quadratically', () => {
  const F = m.curve([0, 0, 1, -1, 0]);
  const s = m.heightSeries(F, m.pt(0, 0), 60);
  assert.equal(s.length, 60);
  const est = s.map((r) => r.h / (r.n * r.n));
  assert.ok(Math.abs(est[59] - est[49]) < 0.002, `${est[49]} ${est[59]}`);
  assert.ok(est[59] > 0.0505 && est[59] < 0.0515, String(est[59]));
  // digits of the numerator or denominator of x(60P) against n² ĥ / ln 10
  assert.ok(Math.abs(s[59].digits - (3600 * est[59]) / Math.LN10) < 2);
});

test("Mazur's fifteen groups: generators of the stated orders, bound from N_p matches", () => {
  const ex = m.mazurExamples();
  assert.equal(ex.length, 15);
  for (const e of ex) {
    for (const g of e.gens) assert.ok(m.onCurve(e.E, g), e.group);
    const orders = e.gens.map((g) => m.order(e.E, g));
    if (e.group.includes('×')) {
      const n = orders[0];
      assert.equal(orders[1], 2, e.group);
      // the 2-torsion generator is not the 2-torsion point of ⟨P⟩
      assert.ok(!m.ptEq(e.gens[1], m.mul(e.E, n / 2, e.gens[0])), e.group);
      assert.equal(2 * n, e.order, e.group);
    } else assert.equal(orders[0] ?? 1, e.order, e.group);
    // the subgroup has e.order elements and #E(Q)_tors divides gcd N_p = e.order
    assert.equal(m.torsionBound(e.E, 300), e.order, e.group);
  }
});

test('Nagell–Lutz on the torsion points of the integral short models', () => {
  for (const e of m.mazurExamples()) {
    const I = m.integralShort(e.E);
    for (const g of e.gens) for (const P of m.multiples(e.E, g, e.order)) {
      const R = I.map(P);
      if (!R) continue;
      assert.ok(R.y.n * R.y.n === R.x.n ** 3n + I.A * R.x.n + I.B, 'on the short model');
      const nl = m.nagellLutz(I.A, I.B, R);
      assert.ok(nl.integral && nl.divides, `${e.group} ${m.qstr(R.x)}`);
    }
  }
  // a point of infinite order fails it eventually: 2P on y² = x³ − 2 is not integral
  const E = m.curve([0, -2]);
  assert.ok(!m.nagellLutz(0n, -2n, m.mul(E, 2, m.pt(3, 5))).integral);
});

test('point counts: BSGS agrees with Legendre sums; Hasse holds for all p < 5000', () => {
  const rnd = m.mulberry(3);
  for (const [a, b] of [[-1, 0], [0, 1], [-7, 10], [-432, 8208]]) {
    let worst = 0;
    for (const p of m.primes(5000, 5)) {
      const E = m.reduceShort(BigInt(a), BigInt(b), p);
      if (!E) continue;
      const N = m.countNaive(E);
      if (p > 400) assert.equal(m.countBSGS(E, rnd), N);
      if (p < 200) assert.equal(m.pointsP(E).length + 1, N);
      worst = Math.max(worst, Math.abs(p + 1 - N) / (2 * Math.sqrt(p)));
    }
    assert.ok(worst <= 1, `${a},${b}: ${worst}`);
  }
});

test('every witness point of every record lies on its curve, exactly', () => {
  for (const r of records) {
    const E = m.curve(r.ainvs);
    assert.equal(r.points.length, r.rank);
    for (const [x, y] of r.points) assert.ok(m.onCurve(E, m.pt(x, y)), `rank ${r.rank}: ${x}`);
  }
});

test('independence: each record certified by mod-p characters (ℓ = 2, or ℓ = 3)', () => {
  const used = {};
  for (const r of records) {
    const E = m.curve(r.ainvs);
    const pts = r.points.map(([x, y]) => m.pt(x, y));
    let c = m.certify(E, pts, 2, 3000);
    if (c.rank < r.rank) c = m.certify(E, pts, 3, 6000);
    assert.equal(c.rank, r.rank, `rank ${r.rank}`);
    assert.ok(c.noTorsion > 0);
    used[r.rank] = c.ell;
  }
  // Mestre's 12 and 15 stall at ℓ = 2 and pass at ℓ = 3
  assert.equal(used[12], 3);
  assert.equal(used[15], 3);
  assert.equal(used[31], 2);
});

test("Mestre's 1982 points are not 2-saturated: two combinations are twice rational points", () => {
  const r = records.find((x) => x.rank === 12);
  const E = m.curve(r.ainvs);
  const P = r.points.map(([x, y]) => m.pt(x, y));
  const sum = (idx) => idx.reduce((acc, i) => m.add(E, acc, P[i - 1]), null);
  assert.ok(m.ptEq(m.mul(E, 2, m.pt(38756, -2294721)), sum([1, 4, 5, 7, 9, 10])));
  assert.ok(m.ptEq(m.mul(E, 2, m.pt(208314, 88938858)), sum([1, 4, 5, 8, 11])));
  const k = m.kernel(m.certify(E, P, 2, 3000)).map((v) => v.map((b, i) => (b ? i + 1 : 0)).filter(Boolean).join(','));
  assert.deepEqual(k.sort(), ['1,4,5,7,9,10', '1,4,5,8,11'].sort());
});

test('a planted relation is caught: P31 replaced by P1 + P2 leaves rank 30 and kernel e1 + e2 + e31', () => {
  const r = records.find((x) => x.rank === 31);
  const E = m.curve(r.ainvs);
  const pts = r.points.map(([x, y]) => m.pt(x, y));
  pts[30] = m.add(E, pts[0], pts[1]);
  const c = m.certify(E, pts, 2, 3000);
  assert.equal(c.rank, 30);
  const k = m.kernel(c);
  assert.equal(k.length, 1);
  assert.deepEqual(k[0].map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [0, 1, 30]);
});

test('the 2026 curves are the posted specialisations of their families', () => {
  for (const id of [273, 302, 4239]) {
    const r = records.find((x) => x.id === id);
    const u2 = m.isomorphic(m.familyCurve(families[id]), m.curve(r.ainvs));
    assert.ok(u2, `curve ${id}`);
  }
});

test('2-Selmer groups of y² = x³ − n²x and Tunnell', () => {
  const sizes = {};
  for (const n of [1, 5, 17, 34, 41]) {
    const D = m.twoDescent([0n, BigInt(n), BigInt(-n)], m.mulberry(n));
    sizes[n] = D.selmer.length;
    for (const l of D.local) assert.equal(l.image.length, l.place === 0 ? 2 : l.place === 2 ? 8 : 4);
    // the image of the torsion lies in the Selmer group
    for (const T of [m.pt(0, 0), m.pt(n, 0), m.pt(-n, 0)]) {
      const d = m.delta([0n, BigInt(n), BigInt(-n)], T, (a) => m.squareClass(a, D.S));
      assert.ok(D.selmer.some((s) => s.join('') === d.join('')));
    }
  }
  assert.deepEqual(sizes, { 1: 4, 5: 8, 17: 16, 34: 16, 41: 16 });
  // 17: B ≠ 2A, so rank 0 and Sha[2] ≅ (Z/2)²; 34 and 41: B = 2A and two points found
  assert.deepEqual(m.tunnell(17), { A: 4, B: 16 });
  assert.deepEqual(m.tunnell(34), { A: 4, B: 8 });
  assert.deepEqual(m.tunnell(41), { A: 16, B: 32 });
  const P = m.searchCell([0n, 23n, -23n], -23n, -23n, 200);
  assert.ok(P && m.onCurve(m.curve([-529, 0]), P));
  assert.equal(m.qstr(P.x), '-406847/24336');
});

test('Mestre–Nagao: S(x) at x = 10⁴ separates ranks 0, 1, 2', () => {
  const S = [[0, -1, 1, 0, 0], [0, 0, 1, -1, 0], [0, 1, 1, -2, 0]].map((a) => {
    const z = m.nagaoSums(m.apSeries(m.curve(a), 5, 10000, m.mulberry(1)));
    return z.S.at(-1);
  });
  assert.ok(S[0] > S[1] && S[1] > S[2], S.join(' '));
  assert.ok(Math.abs(S[0] - 0.5) < 0.6 && Math.abs(S[2] + 1.5) < 0.6, S.join(' '));
});
