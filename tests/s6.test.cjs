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
  '--ignoreConfig', 'src/deep/s6/math.ts', 'src/deep/s6/forms.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 's6/math.js'));
const f = require(join(buildDir, 's6/forms.js'));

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

test('ℂⁿ: ∂̄² = 0, ∂² = 0 and ∂∂̄ + ∂̄∂ = 0 exactly on random polynomial forms', () => {
  let cancelled = 0;
  for (let n = 1; n <= 3; n++)
    for (let p = 0; p <= n; p++)
      for (let q = 0; q <= n; q++)
        for (let s = 1; s <= 6; s++) {
          const w = f.randomForm(n, p, q, 1000 * n + 100 * p + 10 * q + s);
          assert.ok(!f.isZero(w));
          assert.deepEqual(f.types(w), [[p, q]]);
          const stats = { generated: 0 };
          const bb = f.delbar(f.delbar(w), stats);
          assert.ok(f.isZero(bb), `∂̄²ω ≠ 0 for n=${n} (${p},${q})`);
          cancelled += stats.generated;
          assert.ok(f.isZero(f.del(f.del(w))));
          assert.ok(f.isZero(f.addForms(f.del(f.delbar(w)), f.delbar(f.del(w)))));
          // d = ∂ + ∂̄ and d² = 0
          assert.ok(f.isZero(f.dForm(f.dForm(w))));
          // ∂ raises p, ∂̄ raises q
          f.types(f.del(w)).forEach((t) => assert.deepEqual(t, [p + 1, q]));
          f.types(f.delbar(w)).forEach((t) => assert.deepEqual(t, [p, q + 1]));
        }
  // The vanishing is a cancellation of generated terms, not an empty computation
  assert.ok(cancelled > 100);
  // A worked example: ∂̄(|z|²) = Σ z_k dz̄_k and ∂∂̄|z|² = Σ dz_k ∧ dz̄_k
  const one = (a, b) => ({ c: [1n, 0n], a, b, I: 0, J: 0 });
  const r2 = f.formOf(3, [one([1, 0, 0], [1, 0, 0]), one([0, 1, 0], [0, 1, 0]), one([0, 0, 1], [0, 0, 1])]);
  const ddb = f.del(f.delbar(r2));
  assert.equal(ddb.terms.size, 3);
  for (const t of ddb.terms.values()) { assert.equal(t.I, t.J); assert.deepEqual(t.c, [1n, 0n]); }
});

test('dim Λ^{p,q} = C(n,p)·C(n,q), summing to 4ⁿ', () => {
  for (let n = 1; n <= 4; n++) {
    let total = 0;
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n; q++) total += f.bidegreeDim(n, p, q);
    assert.equal(total, 4 ** n);
    for (let k = 0; k <= 2 * n; k++) {
      let s = 0;
      for (let p = 0; p <= k; p++) s += f.bidegreeDim(n, p, k - p);
      assert.equal(s, f.binom(2 * n, k));
    }
  }
  assert.deepEqual([0, 1, 2, 3].map((q) => f.bidegreeDim(3, 1, q)), [3, 9, 9, 3]);
});

test('S⁶: (dα)^{0,2}(X+iJX, Y+iJY) = α(N(X,Y)) and ∂̄∂̄f = −(∂f)∘N, nonzero; zero on S² × S² × S²', () => {
  for (const M of [f.S6AC, f.S2CubedAC, f.S2AC]) {
    for (let s = 1; s <= 6; s++) {
      const x = M.point(s);
      const B = M.basis(x, s + 3);
      // J-adapted orthonormal basis
      for (let k = 0; k < M.n; k++) close(M.J(x, B[2 * k]), B[2 * k + 1], 1e-12);
      const F = f.randomField(M.dim, 17 * s);
      for (const mode of ['alpha', 'function']) {
        const r = f.zeroTwoCheck(M, F, mode, x, B);
        assert.ok(r.maxError < 1e-6, `${M.name} ${mode}: error ${r.maxError}`);
        if (M === f.S6AC) assert.ok(r.maxValue > 0.1, 'the (0,2) part is not zero on S⁶');
        else assert.ok(r.maxValue < 1e-6);
        // dα has (2,0) and (1,1) parts on every manifold here
        if (mode === 'alpha' && M.n > 1) assert.ok(f.partNorm(r.parts.p11) > 1e-3);
      }
    }
  }
});

test('μ̄ is tensorial: (d(gα))^{0,2} = g·(dα)^{0,2} at a point', () => {
  const M = f.S6AC, x = M.point(4), B = M.basis(x, 9), F = f.randomField(7, 5);
  const a = f.alpha10(M, F);
  const g = (p) => 1 + p[0] * p[0] + 0.5 * p[3];
  const ga = (p, v) => { const z = a(p, v); return [g(p) * z[0], g(p) * z[1]]; };
  const P1 = f.typeParts((X, Y) => f.dOneForm(a, x, X, Y), B);
  const P2 = f.typeParts((X, Y) => f.dOneForm(ga, x, X, Y), B);
  P1.p02.forEach((z, i) => close(P2.p02[i], [g(x) * z[0], g(x) * z[1]], 1e-6));
  // while the (1,1) part picks up dg ∧ α and does not scale
  assert.ok(P1.p11.some((z, i) => Math.abs(P2.p11[i][0] - g(x) * z[0]) > 1e-3));
});

test('μ̄ : Λ^{1,0} → Λ^{0,2} is an isomorphism on S⁶ and zero on S² × S² × S²; ranks on Λ^{p,q}', () => {
  for (let s = 1; s <= 5; s++) {
    const x = f.S6AC.point(s), B = f.S6AC.basis(x, s);
    const { m: mm, pairs } = f.muBarMatrix(f.S6AC, x, B);
    assert.equal(f.cRank(mm), 3);
    const ranks = f.muBarRanks(3, mm, pairs);
    // nonzero exactly where the target Λ^{p−1,q+2} exists
    for (let p = 0; p <= 3; p++) for (let q = 0; q <= 3; q++) assert.equal(ranks[p][q] > 0, p >= 1 && q <= 1);
    assert.equal(ranks[1][0], 3);
    const y = f.S2CubedAC.point(s), C = f.S2CubedAC.basis(y, s);
    const z = f.muBarMatrix(f.S2CubedAC, y, C);
    assert.equal(f.cRank(z.m), 0);
  }
});

// ---- Part II: the 2026 construction (Engel, arXiv:2609.38442v1; Alpöge–Claude manuscript) ----
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/s6/threefold.ts', 'src/deep/s6/surface.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const L = require(join(buildDir, 's6/lattice.js'));
const T = require(join(buildDir, 's6/threefold.js'));
const S = require(join(buildDir, 's6/surface.js'));

test('lattice helpers: Smith and Hermite normal forms, kernels, exterior powers', () => {
  assert.deepEqual(L.smith([[2, 4, 4], [-6, 6, 12], [10, -4, -16]]), [2, 6, 12]);
  assert.deepEqual(L.smith([[3, -1], [-4, 1]]), [1, 1]);
  assert.deepEqual(L.span([[2, 0], [0, 2], [1, 1]]), [[1, 1], [0, 2]]);
  assert.deepEqual(L.kernel([[1, 2, 3]]).length, 2);
  for (const v of L.kernel([[1, 2, 3], [0, 1, 1]])) assert.deepEqual(L.apply([[1, 2, 3], [0, 1, 1]], v), [0, 0]);
  const M = [[1, 2, 0, 1], [0, 1, 3, 0], [2, 0, 1, 1], [1, 1, 0, 2]];
  assert.equal(L.exterior(M, 4)[0][0], L.det(M));
  assert.deepEqual(L.exterior(L.mul(M, M), 2), L.mul(L.exterior(M, 2), L.exterior(M, 2)));
  assert.deepEqual(L.mul(T.C, L.inverse(T.C)), L.identity(4));
});

test('the surface y² = x³ − 3t³(t−1)x + 2t⁴(t−1)²: Δ = 1728 t⁸(t−1)³, j = 1728 t, fibres IV*, III, I₁', () => {
  assert.equal(S.show(S.DISCRIMINANT), '1728t¹¹ −5184t¹⁰ +5184t⁹ −1728t⁸');
  assert.deepEqual([S.J.n, S.J.d], [[0n, 1728n], [1n]]);
  const fibres = S.singularFibres();
  assert.deepEqual(fibres.map((f) => f.type), ['IV*', 'III', 'I₁']);
  assert.equal(fibres.reduce((s, f) => s + f.euler, 0), 12);
});

test('the section P = (0, √2 t²(t−1)) has height 1/6: Shioda’s formula gives n²/6 for nP, n ≤ 9', () => {
  assert.ok(S.onSurface(S.P));
  const rows = S.multiples(9);
  for (const r of rows) {
    assert.ok(S.onSurface(r.point), `${r.n}P lies on S`);
    assert.equal(r.sixHeight, r.n * r.n);
    assert.deepEqual(r.offIdentity, [r.n % 3 !== 0, r.n % 2 !== 0]);
  }
  // Lemma 2.1: deg Hom(t*M, M) = (O − P)·(6P) + (P − O)·O with P·(6P) = (5P·O), O² = −1
  assert.deepEqual([rows[0].meetsO, rows[4].meetsO, rows[5].meetsO], [0, 2, 2]);
  assert.equal(rows[5].meetsO - rows[4].meetsO + (0 + 1), 1);
});

test('j(τ) = 1728 t inverts along the boundary of the fundamental domain', () => {
  const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
  near(S.tauOf(0)[0], 0.5); near(S.tauOf(0)[1], Math.sqrt(3) / 2, 1e-6);
  near(S.tauOf(1)[0], 0, 1e-6); near(S.tauOf(1)[1], 1, 1e-6);
  for (const t of [-3, -0.4, 0.3, 0.8, 2, 40]) near(S.jOver1728(S.tauOf(t)), t, 1e-8 * Math.max(1, Math.abs(t)));
});

test('monodromy on Λ = ℤ⁴: every matrix statement of Engel §§5–7', () => {
  const r = T.report();
  assert.deepEqual(r.orders, [3, 4]);
  assert.deepEqual(r.determinants, [1, 1, 1, 1]);
  assert.deepEqual(r.t1, [[-1, 1, -1, 2], [-1, 0, -1, 1], [1, 1, 2, -1], [0, 0, 0, 1]]); // (6.1)
  assert.ok(r.circle);
  assert.ok(r.cusp.squareZero && r.cusp.kernelEqualsImage && r.cusp.primitive);
  assert.ok(L.sameLattice(r.cusp.image, [[1, 0, -1, 0], [0, -1, 1, 0]])); // ⟨e₁ − e₃, e₃ − e₂⟩
  assert.ok(r.psiInvariant && r.xiInvariant && r.normalClosure && r.w1Top);
  assert.deepEqual(r.invariants, [[T.PSI], [T.XI], [T.THETA]]); // Lemma 7.3
  assert.equal(r.xiSquared, -12); // ½ ξ∧ξ = −6ν, type (1, 6)
  assert.deepEqual(r.coinvariants, [[1, 1, 1, 0], [1, 1, 1, 1, 1, 0]]);
  assert.equal(Math.abs(r.xiClass), 12);
  assert.deepEqual(r.generatorClasses.map(Math.abs), [1, 1]);
  assert.deepEqual(r.local.gram2, [[[0, 3], [3, -12]], [[0, 2], [2, -12]]]); // Lemma 7.4
  assert.deepEqual(r.local.gram13.map((g) => Math.abs(L.det(g))), [3, 2]);
  assert.deepEqual(r.h1, [true, true]);
});

test('the cusp pins the gluing: N² = 0 with primitive image only for a = b = 0, p − 2q = ±1, r = −3q', () => {
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let p = -3; p <= 3; p++) for (let q = -1; q <= 1; q++) for (let r = -3; r <= 3; r++) {
    const t = T.cuspTest(a, b, p, q, r);
    assert.equal(t.ok, a === 0 && b === 0 && Math.abs(p - 2 * q) === 1 && r === -3 * q, `(${a}, ${b}, ${p}, ${q}, ${r})`);
    if (a === 0 && r === -3 * q) assert.equal(t.minorGcd, Math.abs((p - 2 * q) * (1 - 6 * b)));
  }
});

test('π₁ = ℤ/|4m + 3n|: trivial for Engel’s twists (1, −1), ℤ/7 for (1, 1); admissible orders are coprime to 6', () => {
  assert.deepEqual(T.twist(1, -1).factors, [1, 1]);
  assert.equal(T.twist(1, 1).order, 7);
  const orders = new Set();
  for (let m = -30; m <= 30; m++) for (let n = -30; n <= 30; n++) {
    const t = T.twist(m, n);
    assert.equal(t.order, Math.abs(4 * m + 3 * n));
    assert.equal(t.factors[0], 1); // always cyclic
    if (t.free) { assert.ok(t.order % 2 === 1 && t.order % 3 !== 0); orders.add(t.order); }
  }
  for (const k of [1, 5, 7, 11, 13, 17, 19, 23, 25]) assert.ok(orders.has(k));
});
