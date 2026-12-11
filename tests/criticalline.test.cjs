const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the critical-line deep dive: Hardy's Z by Euler–Maclaurin and by
// Riemann–Siegel against Odlyzko's table of zeros, the Riemann–von Mangoldt count,
// winding numbers, Gram points, Levinson's identity, the mollifier coefficients,
// Conrey's mean-value constant against the published single-piece bounds, and the
// 2026 window constants and inequalities on finite configurations.
const buildDir = mkdtempSync(join(tmpdir(), 'criticalline-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/criticalline/math.ts', 'src/deep/criticalline/kappa.ts', 'src/deep/criticalline/pair.ts',
  '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck', '--strict', '--rootDir', 'src', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'deep/criticalline/math.js'));
const k = require(join(buildDir, 'deep/criticalline/kappa.js'));
const p = require(join(buildDir, 'deep/criticalline/pair.js'));

// A. Odlyzko, zeros1 (first 100,000 zeros, accurate to about 1e-9): zeros 1–10 and 640–649
const ODLYZKO_FIRST = [14.134725142, 21.022039639, 25.010857580, 30.424876126, 32.935061588,
  37.586178159, 40.918719012, 43.327073281, 48.005150881, 49.773832478];
const ODLYZKO_640 = [988.992622371, 990.223917804, 991.374294148, 992.728696337, 993.214580957,
  994.404590571, 996.205336164, 997.511934752, 998.827547137, 999.791571557];

test('zeros of Z below t = 50 by Euler–Maclaurin match Odlyzko to 1e-8', () => {
  const zs = m.signChangeZeros(10, 50, m.emZ);
  assert.equal(zs.length, 10);
  zs.forEach((z, i) => assert.ok(Math.abs(z - ODLYZKO_FIRST[i]) < 1e-8, `zero ${i + 1}: ${z}`));
});

test('zeros 640–649 by Riemann–Siegel match Odlyzko to 5e-6, and Riemann–Siegel agrees with Euler–Maclaurin', () => {
  const zs = m.signChangeZeros(988, 1000.5, (t) => m.rsZ(t));
  assert.equal(zs.length, 10);
  zs.forEach((z, i) => assert.ok(Math.abs(z - ODLYZKO_640[i]) < 5e-6, `zero ${640 + i}: ${z}`));
  for (const t of [300.3, 1000.7, 2500.1]) assert.ok(Math.abs(m.rsZ(t) - m.emZ(t)) < 1e-6, `t = ${t}`);
});

test('Riemann–von Mangoldt: N(T) = ϑ/π + 1 + S(T) is an integer equal to the number of sign changes', () => {
  for (const [T, n] of [[100, 29], [1000, 649]]) {
    const N = m.vonMangoldtN(T);
    assert.ok(Math.abs(N - n) < 1e-6, `N(${T}) = ${N}`);
    assert.equal(m.signChangeZeros(1, T).length, n);
  }
  assert.ok(Math.abs(m.smoothN(1000) - 648.616) < 1e-3);
});

test('argument principle: winding numbers count the zeros in boxes', () => {
  const z = (s, t) => m.zeta(s, t);
  assert.equal(Math.round(m.winding(z, { s0: 0.2, s1: 0.8, t0: 10, t1: 50 }).turns), 10);
  assert.ok(Math.abs(m.winding(z, { s0: 0.6, s1: 1.4, t0: 10, t1: 50 }).turns) < 1e-6); // misses the line
  const w = m.winding(z, { s0: 0.3, s1: 0.7, t0: 20, t1: 31 }).turns; // zeros 2, 3, 4
  assert.ok(Math.abs(w - 3) < 1e-6);
});

test('Gram points: g0 ≈ 17.8456, and Gram’s law first fails at g126', () => {
  assert.ok(Math.abs(m.gramPoint(0) - 17.8456) < 1e-4);
  assert.ok(Math.abs(m.gramPoint(126) - 282.4547) < 1e-4);
  let first = -1;
  for (let n = 0; n < 200 && first < 0; n++) if ((n % 2 ? -1 : 1) * m.hardyZ(m.gramPoint(n)) <= 0) first = n;
  assert.equal(first, 126);
});

test('ζ′ and ϑ′ agree with finite differences; Levinson’s identity Re(e^{iϑ}V) = (1 − bϑ′/L)Z holds', () => {
  for (const [s, t] of [[0.5, 30], [0.2, 101.5], [1.5, 7]]) {
    const h = 1e-6, d = m.zetaD(s, t).d;
    const a = m.zeta(s + h, t), b = m.zeta(s - h, t);
    assert.ok(Math.hypot(d.re - (a.re - b.re) / (2 * h), d.im - (a.im - b.im) / (2 * h)) < 1e-5);
  }
  const t = 200.3, h = 1e-5;
  assert.ok(Math.abs(m.thetaPrime(t) - (m.theta(t + h) - m.theta(t - h)) / (2 * h)) < 1e-6);
  for (const [b, L] of [[1, Math.log(1000)], [0.6, 5]]) {
    const v = m.rotatedV(t, b, L);
    assert.ok(Math.abs(v.re - (1 - (b * m.thetaPrime(t)) / L) * m.emZ(t)) < 1e-9);
  }
});

test('mollifier coefficients: Möbius values and b_n = μ(n) n^{−R/L} P(log(y/n)/log y)', () => {
  const mu = m.mobius(30);
  assert.deepEqual(Array.from(mu.slice(1, 31)), [1, -1, -1, 0, -1, 1, -1, 0, 0, 1, -1, 0, -1, 1, 1, 0, -1, 0, -1, 0, 1, 1, -1, 0, 0, 1, 0, 0, -1, -1]);
  const y = 50, R = 1.3, L = Math.log(1000), P = (x) => x;
  const b = m.mollifierCoeffs(y, P, R, L);
  assert.equal(b[1], 1);
  assert.equal(b[4], 0);
  const mu60 = m.mobius(60);
  for (const n of [2, 6, 30, 47]) assert.ok(Math.abs(b[n] - (mu60[n] * n ** (-R / L) * Math.log(y / n)) / Math.log(y)) < 1e-12);
  assert.ok(b.length <= 51 && (b[51] ?? 0) === 0);
});

test('Conrey’s c(P, Q, R, θ): Levinson’s choice gives c = 2.35… and κ ≥ 0.3427 (Young, arXiv:1002.4403)', () => {
  const c = k.c1(k.LEVINSON);
  assert.ok(Math.abs(c - 2.35) < 0.005, `c = ${c}`);
  assert.ok(Math.abs(k.kappa1(k.LEVINSON) - 0.342735) < 1e-5);
  // quadrature is converged
  assert.ok(Math.abs(k.c1(k.LEVINSON, 20) - k.c1(k.LEVINSON, 60)) < 1e-12);
});

test('optimising P and Q reaches the published single-piece bounds of Conrey (1983, 1989)', () => {
  const opt = (theta, qTerms) => {
    let o = k.optimise(theta, { pTerms: 3, qTerms });
    o = k.optimise(theta, { pTerms: 3, qTerms }, { R: o.R, a: o.a, q: o.q }, 4000);
    return o.kappa;
  };
  const half = opt(0.5, 4), four7 = opt(4 / 7, 4), lin = opt(4 / 7, 1);
  assert.ok(half >= 0.3658 && half < 0.3662, `θ = 1/2: ${half}`); // Conrey 1983: 0.3658
  assert.ok(four7 >= 0.4088 && four7 < 0.4095, `θ = 4/7: ${four7}`); // Conrey 1989: 0.4088
  assert.ok(lin >= 0.4013 && lin < 0.4030, `θ = 4/7, Q linear: ${lin}`); // Conrey 1989: κ* ≥ 0.4013
  // Q = 1 − x fixed, P free, θ = 1/2: Conrey's κ* ≥ 0.3485 for Levinson's V
  const P = k.buildP([-0.24056, 0.13522, -0.01105]);
  const kq = k.kappa1({ P, Q: [1, -1], R: 1.2928, theta: 0.5 });
  assert.ok(kq >= 0.3485 && kq < 0.349, `Q = 1 − x: ${kq}`);
});

test('window constants: R(indicator) = 4/3, Montgomery–Taylor R = 1/2 + cot(1/√2)/√2, C0 = 0.6725007', () => {
  assert.ok(Math.abs(p.windowR(p.windowCos(0)) - 4 / 3) < 1e-12);
  assert.ok(Math.abs(p.windowR(p.windowCos(Math.SQRT2)) - p.R_MT) < 1e-12);
  assert.ok(Math.abs(p.C_MT - 0.6725007) < 1e-7);
  // √2 maximises 2 − R(ψ_a) over the cosine family
  const f = (a) => 2 - p.windowR(p.windowCos(a));
  assert.ok(f(Math.SQRT2) > f(1.35) && f(Math.SQRT2) > f(1.48));
  // the closed-form kernel agrees with direct quadrature where quadrature is reliable
  const K = p.kernelCos(1.1);
  const [x, w] = k.gaussLegendre(40);
  for (const xi of [0, 0.3, 1.7]) {
    let num = 0, den = 0;
    for (let i = 0; i < 40; i++) { const u = x[i] - 0.5; num += w[i] * Math.cos(1.1 * u) * Math.cos(2 * Math.PI * xi * u); den += w[i] * Math.cos(1.1 * u); }
    assert.ok(Math.abs(K({ re: xi, im: 0 }).re - num / den) < 1e-12);
  }
});

test('Lamzouri’s Proposition 2.1 and the Alpöge–Furman rank–trace lemma hold on configurations', () => {
  const zs = m.signChangeZeros(1000, 1100).slice(0, 40);
  const x0 = m.smoothN(zs[0]) - 0.5;
  const xs = zs.map((t) => m.smoothN(t) - x0);
  const configs = [
    xs.map((x) => ({ x, y: 0, m: 1 })),
    xs.map((_, i) => ({ x: i + 0.5, y: 0, m: 1 })),
    [...xs.slice(4).map((x) => ({ x, y: 0, m: 1 })), { x: 1, y: 0.4, m: 1 }, { x: 3, y: 0.05, m: 1 }],
    [...xs.slice(4).map((x) => ({ x, y: 0, m: 1 })), { x: 1, y: 0, m: 2 }, { x: 3, y: 0, m: 2 }],
  ];
  for (const a of [0, Math.SQRT2, 2.5]) for (const Z of configs) {
    const c = p.certificate(Z, p.kernelCos(a));
    assert.equal(c.N, 40);
    assert.ok(c.bound <= c.simpleReal + 1e-9, `a = ${a}: ${c.bound} > ${c.simpleReal}`);
    assert.ok(c.distinctBound <= c.distinct + 1e-9);
    const g = p.gramMatrix(Z, p.windowCos(a), 40, 120);
    const Q = g.G.map((r, i) => r.map((v, j) => v - g.P1[i][j]));
    const b = p.symEig(Q).filter((v) => v > 1e-9).length;
    const r = Z.filter((q) => q.y === 0 && q.m === 1).length;
    assert.ok(r >= p.rankTraceRHS(g.P1, Q, b) - 1e-9);
  }
  // an equality case of the lemma: P a rank-one projection, Q = 2 × another, orthogonal
  const d = 3, P = [new Float64Array([1, 0, 0]), new Float64Array(d), new Float64Array(d)];
  const Q = [new Float64Array(d), new Float64Array([0, 2, 0]), new Float64Array(d)];
  assert.equal(p.rankTraceRHS(P, Q, 1), 1); // 2 + 8 − 4 − (1 + 4) = 1 = rank P
  // a lattice with the indicator window has K vanishing at nonzero integers: the bound is exact
  assert.ok(Math.abs(p.certificate(configs[1], p.kernelCos(0)).bound - 40) < 1e-9);
});
