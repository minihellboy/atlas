const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Spin(4) and triality deep dive: the double covers S³ → SO(3)
// and S³ × S³ → SO(4), the two rotation angles, Λ² = Λ²₊ ⊕ Λ²₋ and the
// instanton, the D₄ triality map, Spin(8) triality by Moufang's identity, and
// the dimensions 28 and 14 by exact rank
const buildDir = mkdtempSync(join(tmpdir(), 'spin-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/spin/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'spin/math.js'));
const close = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test('S³ → SO(3) is onto and two to one: q and −q, nothing else', () => {
  const r = m.rng(1);
  for (let t = 0; t < 200; t++) {
    const q = m.randomUnitQ(r);
    const R = m.rot3(q);
    close(m.det(R), 1, 1e-12);
    assert.ok(m.matDiff(m.matMul(R, m.transpose(R)), m.eye(3)) < 1e-12);
    assert.ok(m.matDiff(R, m.rot3(m.qneg(q))) < 1e-14, 'R(q) = R(−q)');
    const p = m.quatFromRot3(R);
    const d = Math.abs(m.dot(p, q));
    close(d, 1, 1e-12); // recovered quaternion is ±q
  }
  // a random SO(3) matrix has a preimage
  const R = m.randomOrthogonal(3, 11);
  assert.ok(m.matDiff(m.rot3(m.quatFromRot3(R)), R) < 1e-12);
  // the loop of rotations by 0 … 360° lifts to a path from 1 to −1
  const n = [0, 0.6, 0.8];
  const q360 = m.qexp(Math.PI, n);
  close(q360[0], -1);
  assert.ok(m.matDiff(m.rot3(q360), m.eye(3)) < 1e-12);
  // rotation angle is twice the quaternion angle
  const q = m.qexp(0.4, [1, 0, 0]);
  close(m.trace(m.rot3(q)), 1 + 2 * Math.cos(0.8));
});

test('S³ × S³ → SO(4): (q_L, q_R) recovered from a random rotation, kernel ±(1, 1)', () => {
  for (let s = 1; s <= 50; s++) {
    const A = m.randomOrthogonal(4, s);
    const f = m.factorSO4(A);
    assert.ok(f.residual < 1e-12, `residual ${f.residual}`);
    close(f.det3, 1, 1e-12);
    // both representatives work, a single sign flip does not
    assert.ok(m.matDiff(A, m.so4(m.qneg(f.qL), m.qneg(f.qR))) < 1e-12);
    assert.ok(m.matDiff(A, m.so4(m.qneg(f.qL), f.qR)) > 1);
  }
  // reflections: A(v) = q_L v̄ q̄_R
  for (let s = 1; s <= 20; s++) {
    const A = m.randomOrthogonal(4, 100 + s, -1);
    const f = m.factorSO4(A);
    close(f.det, -1, 1e-12);
    assert.ok(f.residual < 1e-12);
    assert.ok(m.matDiff(A, m.matMul(m.so4(f.qL, f.qR), m.CONJ)) < 1e-12);
  }
  // the map is a homomorphism
  const r = m.rng(7);
  const [a, b, c, d] = [m.randomUnitQ(r), m.randomUnitQ(r), m.randomUnitQ(r), m.randomUnitQ(r)];
  assert.ok(m.matDiff(m.matMul(m.so4(a, b), m.so4(c, d)), m.so4(m.qmul(a, c), m.qmul(b, d))) < 1e-12);
});

test('the two rotation angles are θ_L + θ_R and θ_L − θ_R', () => {
  const r = m.rng(3);
  for (let t = 0; t < 100; t++) {
    const qL = m.randomUnitQ(r), qR = m.randomUnitQ(r);
    const M = m.so4(qL, qR);
    const [al, be] = m.rotationAngles(qL, qR);
    close(m.trace(M), 2 * Math.cos(al) + 2 * Math.cos(be), 1e-12);
    close(m.trace(m.matMul(M, M)), 2 * Math.cos(2 * al) + 2 * Math.cos(2 * be), 1e-12);
    close(m.trace(M), 4 * qL[0] * qR[0], 1e-12);
  }
  // invariant planes: the j,k-plane turns by θ_L + θ_R, the 1,i-plane by θ_L − θ_R
  const n = m.qunit([0, 1, 2, -1]).slice(1), mm = m.qunit([0, -1, 0.5, 2]).slice(1);
  const tl = 0.7, tr = 0.25;
  const qL = m.qexp(tl, n.map((x) => x / m.norm(n))), qR = m.qexp(tr, mm.map((x) => x / m.norm(mm)));
  const P = m.invariantPlanes(n.map((x) => x / m.norm(n)), mm.map((x) => x / m.norm(mm)));
  for (const [plane, ang] of [[P.sum, tl + tr], [P.diff, tl - tr]]) {
    const [u, w] = plane;
    const img = m.applyPair(qL, qR, u);
    close(m.dot(img, u), Math.cos(ang), 1e-12);
    close(m.dot(img, w), Math.sin(ang), 1e-12);
  }
  // left isoclinic: every unit vector moves by the same angle (Clifford translation)
  for (let t = 0; t < 50; t++) {
    const v = m.randomUnitQ(r);
    close(m.dot(m.applyPair(qL, [1, 0, 0, 0], v), v), Math.cos(tl), 1e-12);
  }
});

test('Hodge star on Λ²ℝ⁴: ⋆² = 1, eigenspaces of dimension 3 + 3, left/right multiplications', () => {
  const H = m.hodgeMatrix();
  assert.ok(m.matDiff(m.matMul(H, H), m.eye(6)) === 0);
  assert.equal(m.intRank(m.matAdd(H, m.eye(6), -1)), 3); // kernel of ⋆ − 1 has dim 6 − 3
  assert.equal(m.intRank(m.matAdd(H, m.eye(6))), 3);
  // left multiplications by Im ℍ are self-dual, right ones anti-self-dual
  for (const u of [[0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]) {
    const L = m.leftMat(u), R = m.rightMat(u);
    assert.ok(m.matDiff(m.hodge(L), L) < 1e-15);
    assert.ok(m.matDiff(m.hodge(R), m.matScale(R, -1)) < 1e-15);
  }
  // any generator splits as v ↦ a v − v b and integrates to (e^a, e^b)
  for (let s = 1; s <= 20; s++) {
    const O = m.randomSkew(4, s);
    const sp = m.splitForm(O);
    assert.ok(sp.residualL < 1e-14 && sp.residualR < 1e-14);
    const [ea, eb] = m.expPair(sp.a, sp.b);
    assert.ok(m.matDiff(m.expm(O), m.so4(ea, eb)) < 1e-12);
    // ω ∧ ω = 2 Pf vol = ⟨ω, ⋆ω⟩ vol = |ω₊|² − |ω₋|² = 2(|a|² − |b|²)
    close(2 * m.pfaffian(O), m.formNorm2(sp.plus) - m.formNorm2(sp.minus), 1e-12);
    close(2 * m.pfaffian(O), 2 * (m.dot(sp.a, sp.a) - m.dot(sp.b, sp.b)), 1e-12);
  }
  // a single plane e₀ ∧ e₁ has equal halves
  const sp = m.splitForm(m.formFromCoeffs([1, 0, 0, 0, 0, 0]));
  close(m.norm(sp.a), m.norm(sp.b));
});

test('quaternionic 2-forms and the instanton: dx ∧ dx̄ ∈ Λ²₊, dx̄ ∧ dx ∈ Λ²₋, F = dx̄ ∧ dx/(1 + |x|²)²', () => {
  const { dxdxbar, dxbardx } = m.quaternionicForms();
  for (const O of dxdxbar) assert.ok(m.matDiff(m.hodge(O), O) === 0);
  for (const O of dxbardx) assert.ok(m.matDiff(m.hodge(O), m.matScale(O, -1)) === 0);
  for (const x of [[0, 0, 0, 0], [0.3, -0.2, 0.5, 0.1], [1.5, 0.7, -1.1, 2.0]]) {
    const { F, closed } = m.instantonCurvature(x);
    let err = 0;
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) err = Math.max(err, Math.abs(F[a][b][c] - closed[a][b][c]));
    assert.ok(err < 1e-8, `curvature mismatch ${err}`);
    // each Im ℍ component of F is anti-self-dual
    for (const c of [1, 2, 3]) {
      const O = F.map((row) => row.map((q) => q[c]));
      assert.ok(m.matDiff(m.hodge(O), m.matScale(O, -1)) < 1e-8);
    }
  }
});

test('D₄: 24 weights in three 16-cells, triality T of order 3 permuting them, T = (q_L, q_R) Hurwitz', () => {
  const W = m.d4Weights();
  assert.equal(W.length, 24);
  for (const rep of ['V', 'S+', 'S-']) assert.equal(W.filter((w) => w.rep === rep).length, 8);
  for (const w of W) assert.equal(m.dot(w.v2, w.v2), 4); // all of norm 1: the 24-cell
  assert.equal(m.d4Roots().length, 24);
  const t = m.trialityMap();
  assert.ok(t.orthogonal && t.order3 && t.rootsPreserved);
  assert.equal(t.det, 1);
  assert.deepEqual(t.simpleImages, [3, 1, 0, 2]);
  assert.deepEqual(t.repMap, { V: 'S+', 'S+': 'S-', 'S-': 'V' });
  assert.ok(t.residual < 1e-12);
  close(t.angles[0], (2 * Math.PI) / 3, 1e-12); // a simple rotation by 120°
  close(t.angles[1], 0, 1e-12);
  for (const q of [t.qL, t.qR]) for (const x of q) close(Math.abs(x), 0.5, 1e-12);
  // fundamental weights: ⟨ωᵢ, αⱼ⟩ = δᵢⱼ
  m.FUNDAMENTAL2.forEach((w, i) => assert.deepEqual(m.dynkinLabels(w), [0, 1, 2, 3].map((j) => (i === j ? 1 : 0))));
  // equal dimensions 2n = 2^{n−1} only for n = 4
  const eq = [];
  for (let n = 2; n <= 12; n++) if (m.dnDims(n).vector === m.dnDims(n).halfSpinor) eq.push(n);
  assert.deepEqual(eq, [4]);
});

test('Spin(8) triality: g(xy) = g₁(x) g₂(y) with residual < 1e-10, unique up to a common sign', () => {
  for (let s = 1; s <= 30; s++) {
    const g = m.randomOrthogonal(8, s);
    const sol = m.solveTriality(g);
    assert.ok(sol.residual < 1e-10, `residual ${sol.residual}`);
    assert.ok(sol.signResidual < 1e-10);
    assert.ok(sol.rebuild < 1e-12);
    assert.equal(sol.reflections.length % 2, 0);
    close(sol.det1, 1, 1e-10);
    close(sol.det2, 1, 1e-10);
    assert.ok(sol.abResidual < 1e-12, 'g₁(1) g₂(1) = g(1)');
    // a single sign flip fails, and g₁ = g fails for a generic g
    assert.ok(m.trialityResidual(g, m.matScale(sol.g1, -1), sol.g2) > 0.1);
    assert.ok(m.trialityResidual(g, g, g) > 0.1);
  }
  // uniqueness: (x c̄)(c y) = xy for all x, y only for c = ±1 (the nucleus of 𝕆 is ℝ)
  const r = m.rng(5);
  const c = m.ounit(Array.from({ length: 8 }, () => m.gauss(r)));
  const Rc = m.oRight(m.oconj(c)), Lc = m.oLeft(c);
  assert.ok(m.trialityResidual(m.eye(8), Rc, Lc) > 0.1);
  // a second method agrees: exp of the infinitesimal triple
  for (let s = 1; s <= 5; s++) {
    const A = m.randomSkew(8, s, 0.6);
    const { B, C, residual } = m.infinitesimalTriality(A);
    assert.ok(residual < 1e-10);
    const g = m.expm(A), g1 = m.expm(B), g2 = m.expm(C);
    assert.ok(m.trialityResidual(g, g1, g2) < 1e-10);
    const sol = m.solveTriality(g);
    const d = Math.min(m.matDiff(g1, sol.g1) + m.matDiff(g2, sol.g2), m.matDiff(g1, m.matScale(sol.g1, -1)) + m.matDiff(g2, m.matScale(sol.g2, -1)));
    assert.ok(d < 1e-10, `methods differ by ${d}`);
  }
  // the centre: (1, −1, −1) is a triple over the identity
  assert.ok(m.trialityResidual(m.eye(8), m.matScale(m.eye(8), -1), m.matScale(m.eye(8), -1)) === 0);
  assert.ok(m.trialityResidual(m.matScale(m.eye(8), -1), m.matScale(m.eye(8), -1), m.eye(8)) === 0);
});

test('the triple algebra has dimension 28 = dim so(8), the diagonal A = B = C dimension 14 = dim g₂ (exact rank)', () => {
  const free = m.tripleDimension(false);
  assert.equal(free.unknowns, 84);
  assert.equal(free.dim, 28);
  assert.equal(m.tripleDimension(false, true).dim, 0, 'A = 0 forces B = C = 0');
  const tie = m.tripleDimension(true);
  assert.equal(tie.unknowns, 28);
  assert.equal(tie.dim, 14);
  // Schafer's derivations D_{x,y} span the same 14
  const ims = m.E8.slice(1);
  const D = [];
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) D.push(m.schaferDerivation(ims[a], ims[b]));
  for (const d of D) assert.ok(m.derivationDefect(d) < 1e-12);
  assert.equal(m.generatedDimension(D), 14);
  // the bimultiplications generate all of so(8)
  assert.equal(m.generatedDimension(ims.map((u) => m.matAdd(m.oLeft(u), m.oRight(u)))), 28);
  // an automorphism exp(D): g = g₁ = g₂ up to the common sign
  const g = m.expm(D.reduce((S, d, k) => m.matAdd(S, d, Math.sin(k + 1) * 0.3), m.zeros(8)));
  const sol = m.solveTriality(g);
  assert.ok(Math.min(m.matDiff(sol.g1, g), m.matDiff(sol.g1, m.matScale(g, -1))) < 1e-10);
  assert.ok(Math.min(m.matDiff(sol.g2, g), m.matDiff(sol.g2, m.matScale(g, -1))) < 1e-10);
});

test('D_n diagram symmetries: 6 for n = 4, 2 otherwise', () => {
  const counts = [3, 4, 5, 6, 7].map((n) => m.diagramAutomorphisms(n));
  assert.deepEqual(counts, [2, 6, 2, 2, 2]);
});

test('uniqueness of the triality pair: (x c̄)(c y) = xy for all x, y only when c = ±1', () => {
  // The set of such c is invariant under automorphisms, and G₂ moves e₁ to any
  // unit imaginary octonion, so c = cos θ + sin θ e₁ covers every unit c
  for (let k = 1; k < 180; k++) {
    const th = (k * Math.PI) / 180;
    const c = [Math.cos(th), Math.sin(th), 0, 0, 0, 0, 0, 0];
    const res = m.trialityResidual(m.eye(8), m.oRight(m.oconj(c)), m.oLeft(c));
    assert.ok(res > 1e-3, `θ = ${k}°: ${res}`);
  }
  for (const th of [0, Math.PI]) {
    const c = [Math.cos(th), Math.sin(th), 0, 0, 0, 0, 0, 0];
    assert.ok(m.trialityResidual(m.eye(8), m.oRight(m.oconj(c)), m.oLeft(c)) < 1e-12);
  }
});
