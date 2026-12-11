const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Crouzeix deep dive: the Schur form and pseudospectra against
// closed forms and dense computations, the numerical range against the
// elliptical range theorem, the numerical abscissa as the initial slope of
// ‖e^{tA}‖, the Kreiss constants and transient peaks quoted by Trefethen and
// Embree, the Choi–Crouzeix matrices of Greenbaum and Overton, von Neumann's
// inequality, and the boundary integrals of Crouzeix–Palencia and
// Lorist–Schwenninger.
const buildDir = mkdtempSync(join(tmpdir(), 'crouzeix-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/crouzeix/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'deep/crouzeix/math.js'));

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg ?? ''} ${a} vs ${b}`);

test('Schur form: A = QTQ*, T triangular, Q unitary; eigenvalue sums and products', () => {
  const rand = m.mulberry32(11);
  for (const n of [3, 8, 20]) {
    const a = m.randomGaussian(n, rand);
    const { t, q } = m.schur(a);
    const back = m.product(m.product(q, t), m.adjoint(q));
    assert.ok(m.frobenius(m.add(back, a, -1)) < 1e-11 * m.frobenius(a), `reconstruction n=${n}`);
    const qq = m.add(m.product(m.adjoint(q), q), m.identity(n), -1);
    assert.ok(m.frobenius(qq) < 1e-12, 'unitary');
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) assert.equal(t.re[i * n + j], 0);
    let tr = 0, ti = 0;
    for (let i = 0; i < n; i++) { tr += t.re[i * n + i]; ti += t.im[i * n + i]; }
    let ar = 0, ai = 0;
    for (let i = 0; i < n; i++) { ar += a.re[i * n + i]; ai += a.im[i * n + i]; }
    close(tr, ar, 1e-11, 'trace'); close(ti, ai, 1e-11, 'trace');
  }
  // the Grcar matrix of dimension 32: the eigenvalues it is known for come in conjugate pairs
  const e = m.eigs(m.grcar(32));
  const im = Array.from(e.im).sort((x, y) => x - y);
  for (let k = 0; k < 16; k++) close(im[k], -im[31 - k], 1e-6, 'conjugate pairs');
});

test('pseudospectra: σ_min(zI − J₂) in closed form, and inverse Lanczos against dense SVD', () => {
  const J = m.jordan(2);
  const s = m.schur(J);
  for (const r of [0.05, 0.3, 1, 2.5]) {
    for (const ang of [0, 1, 2.5]) {
      const v = m.sigmaMinTriangular(s.t, r * Math.cos(ang), r * Math.sin(ang));
      close(v, m.jordan2SigmaMin(r), 1e-10, `J2 at r=${r}`);
    }
  }
  // J_n: at |z| = r < 1, ‖(z − J)^{-1}‖ ≥ r^{-n}; the ε-pseudospectrum swells like ε^{1/n}
  const J8 = m.schur(m.jordan(8));
  for (const r of [0.2, 0.5, 0.8]) assert.ok(m.sigmaMinTriangular(J8.t, r, 0) <= r ** 8 * (1 + 1e-9));
  const rand = m.mulberry32(3);
  for (const n of [4, 12]) {
    const a = m.randomGaussian(n, rand);
    const sch = m.schur(a);
    for (let k = 0; k < 6; k++) {
      const zr = 2 * rand() - 1, zi = 2 * rand() - 1;
      close(m.sigmaMinTriangular(sch.t, zr, zi), m.sigmaMinDense(a, zr, zi), 1e-7, 'Lanczos vs dense');
    }
  }
});

test('numerical range and pseudospectra: σ_min(zI − A) ≥ dist(z, W(A)) and σ_ε ⊂ Λ + Δ_{εκ(V)}', () => {
  const rand = m.mulberry32(5);
  const a = m.randomGaussian(6, rand);
  const { b } = m.rangeOf(a, 512);
  const sch = m.schur(a);
  const kappa = m.eigenvectorCondition(sch);
  const e = m.eigs(a);
  for (let k = 0; k < 40; k++) {
    const zr = 4 * rand() - 2, zi = 4 * rand() - 2;
    const smin = m.sigmaMinTriangular(sch.t, zr, zi);
    assert.ok(smin >= m.distToRange(b, zr, zi) - 1e-9, 'resolvent bound (17.8)');
    let d = Infinity;
    for (let i = 0; i < 6; i++) d = Math.min(d, Math.hypot(zr - e.re[i], zi - e.im[i]));
    assert.ok(smin <= d + 1e-12, 'σ_min ≤ distance to the spectrum');
    assert.ok(smin >= d / kappa - 1e-12, 'Bauer–Fike');
  }
  // a normal matrix: σ_min(zI − A) is exactly the distance to the spectrum, κ(V) = 1
  const nrm = m.normalPart(sch);
  const ns = m.schur(nrm);
  close(m.eigenvectorCondition(ns), 1, 1e-8, 'κ(V) of a normal matrix');
  for (let k = 0; k < 10; k++) {
    const zr = 4 * rand() - 2, zi = 4 * rand() - 2;
    let d = Infinity;
    for (let i = 0; i < 6; i++) d = Math.min(d, Math.hypot(zr - e.re[i], zi - e.im[i]));
    close(m.sigmaMinTriangular(ns.t, zr, zi), d, 1e-9, 'normal');
  }
  assert.equal(m.eigenvectorCondition(m.schur(m.jordan(3))), Infinity);
});

test('elliptical range theorem: W of a 2 × 2 matrix has foci at the eigenvalues and minor axis sqrt(‖A‖_F² − |λ₁|² − |λ₂|²)', () => {
  const rand = m.mulberry32(9);
  for (let trial = 0; trial < 5; trial++) {
    const a = m.randomGaussian(2, rand);
    const e = m.eigs(a);
    const fro2 = m.frobenius(a) ** 2;
    const minor = Math.sqrt(Math.max(0, fro2 - (e.re[0] ** 2 + e.im[0] ** 2) - (e.re[1] ** 2 + e.im[1] ** 2)));
    const c = Math.hypot(e.re[0] - e.re[1], e.im[0] - e.im[1]);
    const major = Math.sqrt(minor * minor + c * c);
    const { b } = m.rangeOf(a, 360);
    for (let k = 0; k < b.count; k++) {
      // on an ellipse the sum of distances to the foci is the major axis
      const s = Math.hypot(b.x[k] - e.re[0], b.y[k] - e.im[0]) + Math.hypot(b.x[k] - e.re[1], b.y[k] - e.im[1]);
      close(s, major, 1e-9, 'focal sum');
    }
  }
});

test('numerical abscissa = λ_max of the Hermitian part = d/dt ‖e^{tA}‖ at 0 (Trefethen–Embree (17.7): ω ≈ 2.11, α = −0.3)', () => {
  const a = m.fromRows([[-5, 4, 4], [0, [-2, -2], 4], [0, 0, [-0.3, 1]]]);
  const omega = m.numericalAbscissa(a);
  close(omega, 2.11, 0.005 / 2.11, 'ω(A)');
  close(m.spectralAbscissa(m.eigs(a)), -0.3, 1e-12, 'α(A)');
  const h = 1e-6;
  const slope = (m.norm2(m.expm(m.scaled(a, h))) - 1) / h;
  close(slope, omega, 1e-4, 'initial slope');
  // and ‖e^{tA}‖ ≤ e^{tω} for all t (Theorem 17.1)
  const norms = m.expNorms(a, 0.05, 80);
  for (let k = 0; k < norms.length; k++) assert.ok(norms[k] <= Math.exp(0.05 * k * omega) * (1 + 1e-10));
});

test('Kreiss constants and transient peaks (Trefethen–Embree (14.17): K ≈ 300.3, max ‖e^{tA}‖ ≈ 600.7 at t ≈ 30.7)', () => {
  const a = m.fromRows([[0, 1, 2], [-0.01, 0, 3], [0, 0, 0]]);
  // α(A) = 0 here (eigenvalues 0, ±i/10); the book's figures are for this matrix
  const norms = m.expNorms(a, 0.1, 600);
  let best = 0, at = 0;
  norms.forEach((v, k) => { if (v > best) { best = v; at = k * 0.1; } });
  close(best, 600.7, 0.5 / 600.7, 'peak');
  close(at, 30.7, 0.15 / 30.7, 'time of the peak');
  // shift slightly to make the Kreiss constant finite: A − 10⁻⁹ I changes nothing visible
  const k = m.kreissConstant(m.shifted(a, -1e-9), false);
  close(k.value, 300.3, 0.6 / 300.3, 'Kreiss constant');
  assert.ok(k.value <= best && best <= Math.E * 3 * k.value, 'Kreiss matrix theorem');
  // normal stable matrices have Kreiss constant 1
  const rand = m.mulberry32(2);
  const nrm = m.normalPart(m.schur(m.shifted(m.randomGaussian(5, rand), -3)));
  close(m.kreissConstant(nrm, false).value, 1, 1e-3, 'normal: K = 1');
});

test('powers: 0.4 × Grcar(100) has ρ ≈ 0.9052 and ‖A¹⁰⁴‖ ≈ 6.006·10⁷ (Trefethen–Embree §42)', () => {
  const a = m.scaled(m.grcar(100), 0.4);
  close(m.spectralRadius(m.eigs(a)), 0.9052, 1e-4, 'ρ');
  const norms = m.powerNorms(a, 104);
  close(norms[104], 60060433, 1e-5, '‖A^104‖');
});

test('the Jordan block attains 2; the Choi–Crouzeix matrices have W = unit disc and ratio 2', () => {
  close(m.crouzeixRatio(m.jordan(2), m.monomial(1), 720), 2, 1e-4, 'J2, p = z');
  for (const k of [2, 3, 4, 6]) {
    const X = m.choiCrouzeix(k);
    const { b, radius } = m.rangeOf(X, 720);
    for (let i = 0; i < b.count; i++) close(Math.hypot(b.x[i], b.y[i]), 1, 1e-9, `W(Ξ_${k}) is the unit disc`);
    close(radius, 1, 1e-9);
    const P = m.polyMat(m.monomial(k - 1), X);
    close(P.re[k - 1], 2, 1e-12, 'Ξ^{k−1} = 2 e₁e_kᵀ');
    close(m.norm2(P), 2, 1e-12);
    close(m.crouzeixRatio(X, m.monomial(k - 1), 720), 2, 1e-4);
  }
  // random matrices and polynomials never exceed 2
  const rand = m.mulberry32(17);
  for (let t = 0; t < 200; t++) {
    const n = 2 + (t % 4);
    const a = m.randomGaussian(n, rand);
    const deg = 1 + (t % 5);
    const p = m.fromRoots(Array.from({ length: deg }, () => 2 * rand() - 1), Array.from({ length: deg }, () => 2 * rand() - 1));
    assert.ok(m.crouzeixRatio(a, p, 256) <= 2 + 1e-6);
  }
});

test('von Neumann: ‖p(A)‖ ≤ max_{|z|≤1}|p| for contractions; w(A) ≤ 1 only gives 2 (Okubo–Ando)', () => {
  const rand = m.mulberry32(23);
  for (let t = 0; t < 300; t++) {
    const n = 2 + (t % 5);
    const a = m.randomContraction(n, rand);
    assert.ok(m.norm2(a) <= 1 + 1e-12);
    const deg = 1 + (t % 6);
    const p = m.fromRoots(Array.from({ length: deg }, () => 3 * rand() - 1.5), Array.from({ length: deg }, () => 3 * rand() - 1.5));
    assert.ok(m.norm2(m.polyMat(p, a)) <= m.maxOnCircle(p) * (1 + 1e-9), 'von Neumann');
    const b = m.scaled(a, 1 / m.numericalRadius(a));
    assert.ok(m.norm2(m.polyMat(p, b)) <= 2 * m.maxOnCircle(p) * (1 + 1e-6), 'Okubo–Ando');
  }
  // the Jordan block scaled to numerical radius 1 needs the 2
  const J = m.scaled(m.jordan(2), 2);
  close(m.numericalRadius(J), 1, 1e-9);
  close(m.norm2(J) / m.maxOnCircle(m.monomial(1)), 2, 1e-12);
});

test('Crouzeix–Palencia on W(A) + δD: positive double layer of mass 2, |g| ≤ 1, ‖f(A) + g(A)*‖ ≤ 2, κ ≤ 1 + √2', () => {
  const cases = [
    [m.jordan(2), m.monomial(1)],
    [m.fromRows([[-5, 4, 4], [0, [-2, -2], 4], [0, 0, [-0.3, 1]]]), m.fromRoots([-1, 0.5], [0.5, -1])],
    [m.choiCrouzeix(3), m.monomial(2)],
  ];
  for (const [a, p] of cases) {
    const scale = m.numericalRadius(a);
    const r = m.crouzeixPalencia(a, p, 0.05 * scale, 6, 0.01 * scale);
    assert.ok(r.minEig > -1e-9, 'μ(σ, A) ≥ 0');
    assert.ok(r.massError < 2e-3, `∫μ ds = 2I (error ${r.massError})`);
    assert.ok(r.consistency < 2e-3 * Math.max(1, r.kappa), `Cauchy integral reproduces f(A) (${r.consistency})`);
    assert.ok(r.gMax <= 1 + 1e-6, 'Lemma 1');
    assert.ok(r.sNorm <= 2 + 5e-3, 'Lemma 3');
    assert.ok(r.kappa <= 2, 'Crouzeix');
    assert.ok(r.rsLeft <= r.rsRight * (1 + 1e-3), 'Ransford–Schwenninger inequality');
    assert.ok(r.u2 <= r.upper4 + 5e-3, 'Lorist–Schwenninger (4)');
  }
  // the Jordan block: on the disc of radius 1/2 + δ, ‖f(A)‖ = 1/(1/2 + δ)
  const r = m.crouzeixPalencia(m.jordan(2), m.monomial(1), 0.02, 4, 0.004);
  close(r.kappa, 1 / 0.52, 1e-3, 'κ for J₂');
});

test('TTRD model: e^{tA} in closed form, peak ∝ R, and a stable origin with a shrinking basin', () => {
  for (const R of [5, 20]) {
    const A = m.ttrdLinear(R);
    for (const t of [0.5, R, 3 * R]) close(m.norm2(m.expm(m.scaled(A, t))), m.ttrdExpNorm(R, t), 1e-9, 'closed form');
  }
  let p10 = 0, p20 = 0;
  for (let t = 0; t < 200; t += 0.01) { p10 = Math.max(p10, m.ttrdExpNorm(10, t)); p20 = Math.max(p20, m.ttrdExpNorm(20, t)); }
  close(p20 / p10, 2, 0.02, 'max ‖e^{tA}‖ ∝ R');
  const t5 = m.ttrdThreshold(5, 16).amplitude, t10 = m.ttrdThreshold(10, 16).amplitude;
  assert.ok(t5 > 0 && t10 > 0 && t10 < t5 / 4, `threshold shrinks faster than 1/R² (${t5}, ${t10})`);
});

test('GMRES: residuals decrease monotonically and obey ‖r_k‖ ≤ 2 ρ_W^k', () => {
  const rand = m.mulberry32(41);
  const n = 60;
  const a = m.shifted(m.scaled(m.randomGaussian(n, rand), 0.5), 2);
  const br = new Float64Array(n).fill(1), bi = new Float64Array(n);
  const res = m.gmres(a, br, bi, 30);
  for (let k = 1; k < res.length; k++) assert.ok(res[k] <= res[k - 1] + 1e-14);
  const { b } = m.rangeOf(a, 256);
  const { rho } = m.diskRate(b);
  assert.ok(rho < 1);
  for (let k = 0; k < res.length; k++) assert.ok(res[k] <= 2 * rho ** k * (1 + 1e-6), `k = ${k}`);
});

test('Lorist–Schwenninger: a 3 × 3 pair with m₁ < 0 and ‖f(A)‖ > 1; inequalities (3) and (4) and the telescoping terms', () => {
  const a = { n: 3, re: Float64Array.from([-0.226, -0.262, 0.313, 0.039, 0.898, 0.059, -0.661, 0.305, -0.309]), im: Float64Array.from([-0.591, 0.755, 0.425, -0.241, 0.71, -0.606, -0.993, -0.008, 0.468]) };
  const p = { re: Float64Array.from([-1.107, 1.675, 1]), im: Float64Array.from([-0.358, 0.016, 0]) };
  const mu = m.numericalRadius(a);
  for (const [d, h] of [[0.05, 0.01], [0.02, 0.005]]) {
    const r = m.crouzeixPalencia(a, p, d * mu, 9, h * mu);
    const k = r.kappa;
    assert.ok(r.massError < 1e-4 && r.minEig > -1e-9);
    assert.ok(r.m[0] < -0.02, `m₁ = ${r.m[0]}`);
    assert.ok(k > 1.3 && k <= 2, `κ = ${k}`);
    assert.ok(r.u2 <= r.upper4 + 1e-9, '(4)');
    assert.ok(r.telescope >= -r.u2 / (k - 1) ** 2, '(3)');
    for (let n = 0; n + 1 < r.m.length; n++) assert.ok(k * r.m[n] - r.m[n + 1] >= -r.u2 / (k * (k - 1)) - 1e-9, `n = ${n + 1}`);
  }
});

test('beyond polynomials: ‖e^A − p_k(A)‖ ≤ 2 max_W |e^z − p_k| while the eigenvalues see nothing (3·J₁₂)', () => {
  const a = m.scaled(m.jordan(12), 3);
  const { b } = m.rangeOf(a, 360);
  const e = m.expTaylorErrors(a, 20, b, m.eigs(a));
  for (let k = 0; k <= 20; k++) {
    assert.ok(e.err[k] <= 2 * e.onW[k] * (1 + 1e-6) + 1e-13, `k = ${k}`);
    assert.ok(e.onSpec[k] < 1e-12);
  }
  assert.ok(e.err[5] > 1);
});

test('matrix parser accepts real and complex entries', () => {
  const a = m.parseMatrix('1 2i; -1+0.5i −3');
  assert.deepEqual(Array.from(a.re), [1, 0, -1, -3]);
  assert.deepEqual(Array.from(a.im), [0, 2, 0.5, 0]);
  assert.equal(m.parseMatrix('1 2; 3'), null);
  assert.deepEqual(m.parseComplex('-i'), [0, -1]);
  assert.deepEqual(m.parseComplex('2-3.5j'), [2, -3.5]);
});
