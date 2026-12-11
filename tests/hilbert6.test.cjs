const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Hilbert's-sixth deep dive: the hard-disk collision law and
// event times, conservation over long event-driven runs, the Boltzmann–Grad
// collision rate with Enskog's correction, Bird's DSMC relaxing to a
// Maxwellian, recollision counts as circuit ranks, the arithmetic of Lanford's
// series, the collision integral behind the viscosity, and the viscosity
// measured from a decaying shear wave against Chapman–Enskog–Enskog.
const buildDir = mkdtempSync(join(tmpdir(), 'hilbert6-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/hilbert6/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'deep/hilbert6/math.js'));

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b} (tol ${tol})`);

test('collision law: momentum and energy conserved, normal component exchanged, an involution', () => {
  const rng = m.mulberry32(7);
  for (let k = 0; k < 1000; k++) {
    const vi = [m.gaussian(rng), m.gaussian(rng)], vj = [m.gaussian(rng), m.gaussian(rng)];
    const a = 2 * Math.PI * rng(), om = [Math.cos(a), Math.sin(a)];
    const [wi, wj] = m.collisionLaw(vi, vj, om);
    close(wi[0] + wj[0], vi[0] + vj[0], 1e-14, 'px');
    close(wi[1] + wj[1], vi[1] + vj[1], 1e-14, 'py');
    close(wi[0] ** 2 + wi[1] ** 2 + wj[0] ** 2 + wj[1] ** 2, vi[0] ** 2 + vi[1] ** 2 + vj[0] ** 2 + vj[1] ** 2, 1e-12, 'energy');
    // the relative velocity's normal component changes sign, its tangential part is kept
    const gn = (vi[0] - vj[0]) * om[0] + (vi[1] - vj[1]) * om[1], hn = (wi[0] - wj[0]) * om[0] + (wi[1] - wj[1]) * om[1];
    close(hn, -gn, 1e-13, 'normal');
    const [ui, uj] = m.collisionLaw(wi, wj, om);
    close(ui[0], vi[0], 1e-13);
    close(uj[1], vj[1], 1e-13);
  }
});

test('event times: pairs reach distance ε exactly at the computed time, and receding pairs never collide', () => {
  const rng = m.mulberry32(3);
  const eps = 0.01;
  let hits = 0;
  for (let k = 0; k < 2000; k++) {
    const dx = (rng() - 0.5) * 0.2, dy = (rng() - 0.5) * 0.2, ux = m.gaussian(rng), uy = m.gaussian(rng);
    if (Math.hypot(dx, dy) <= eps) continue;
    const t = m.pairCollisionTime(dx, dy, ux, uy, eps);
    if (!Number.isFinite(t)) {
      // no root: either receding, or the closest approach exceeds ε
      const b = dx * ux + dy * uy, uu = ux * ux + uy * uy;
      if (b < 0) assert.ok(dx * dx + dy * dy - (b * b) / uu >= eps * eps - 1e-15);
      continue;
    }
    hits++;
    assert.ok(t > 0);
    close(Math.hypot(dx + ux * t, dy + uy * t), eps, 1e-12, 'contact distance');
    // and they were apart before
    assert.ok(Math.hypot(dx + ux * t * 0.999, dy + uy * t * 0.999) > eps);
  }
  assert.ok(hits > 50);
  assert.equal(m.pairCollisionTime(0.05, 0, 1, 0, 0.01), Infinity);
});

test('event-driven run: momentum and energy conserved, no overlaps, every collision at contact', () => {
  const g = m.initialGas(1500, 0.05, 'equilibrium', 4);
  const gas = m.makeGas(g);
  const p0 = gas.momentum(), e0 = gas.energy();
  gas.log = m.emptyLog();
  gas.advance(40 * 0.05 / m.meanSpeed(1));
  assert.ok(gas.collisions > 25000, `collisions ${gas.collisions}`);
  const p1 = gas.momentum();
  close(p1[0], p0[0], 1e-9, 'px');
  close(p1[1], p0[1], 1e-9, 'py');
  close(gas.energy(), e0, 1e-9 * e0, 'energy');
  assert.ok(gas.maxEnergyError < 1e-12 && gas.maxMomentumError < 1e-12);
  assert.ok(gas.minGap() >= g.eps * (1 - 1e-9), `min gap ${gas.minGap()} vs ε ${g.eps}`);
  const L = gas.log;
  for (let k = 0; k < L.t.length; k += 97) {
    const dx = m.wrapDelta(L.xi[k] - L.xj[k]), dy = m.wrapDelta(L.yi[k] - L.yj[k]);
    close(Math.hypot(dx, dy), g.eps, 1e-9 * g.eps + 1e-12, 'logged contact');
    if (k) assert.ok(L.t[k] >= L.t[k - 1]);
  }
});

test('Boltzmann–Grad: the measured mean free path is λ/χ(φ) within 3%, and χ → 1 as N grows', () => {
  const lambda = 0.05;
  for (const N of [500, 4000]) {
    const g = m.initialGas(N, lambda, 'equilibrium', 10 + N);
    const gas = m.makeGas(g);
    const tau = lambda / m.meanSpeed(1);
    gas.advance(tau);
    const c0 = gas.collisions, d0 = gas.distance(), s0 = gas.t;
    gas.advance(s0 + Math.max(6, 60000 / N) * tau);
    const coll = gas.collisions - c0;
    const lam = (gas.distance() - d0) / (2 * coll);
    const chi = m.chiHenderson(m.areaFraction(N, g.eps));
    close(lam, lambda / chi, 0.03 * lambda, `N=${N}: mean free path`);
    const nu = (2 * coll) / (N * (gas.t - s0));
    close(nu / m.collisionRate(N, g.eps, m.temperature(gas.v, N)), chi, 0.03 * chi, `N=${N}: rate ratio`);
  }
  assert.ok(m.chiHenderson(m.areaFraction(1e6, m.epsFor(1e6, lambda))) - 1 < 1e-4);
  // the 2D formulas: ν = 2nε√(πT) and λ = ⟨|v|⟩/ν = 1/(2√2 nε)
  close(m.meanSpeed(1.7) / m.collisionRate(300, 0.002, 1.7), m.meanFreePath(300, 0.002), 1e-12);
});

test('DSMC: from equal speeds to a Maxwellian, H decreasing to its Maxwellian value, energy conserved', () => {
  const N = 20000;
  const v = m.homogeneousVelocities('samespeed', N, m.mulberry32(5));
  const ds = new m.HomogeneousDSMC(v, m.mulberry32(6));
  const e0 = m.temperature(ds.v, N);
  assert.ok(m.fourthMomentRatio(ds.v, N) < 1.01);
  const dt = 0.02 / m.collisionRate(1, 1, 1);
  const Hs = [];
  for (const c of [0, 1, 2, 4, 8]) {
    while ((2 * ds.collisions) / N < c) ds.step(dt);
    Hs.push(m.velocityH(ds.v, N));
  }
  for (let k = 1; k < Hs.length; k++) assert.ok(Hs[k] < Hs[k - 1] + 0.01, `H not decreasing: ${Hs}`);
  assert.ok(Hs[0] - Hs[4] > 1, `H dropped only ${Hs[0] - Hs[4]}`);
  close(m.fourthMomentRatio(ds.v, N), 2, 0.06, 'fourth moment ratio');
  close(m.temperature(ds.v, N), e0, 1e-9, 'temperature');
  // compare with the same histogram estimator on exact Gaussian samples
  const g = new Float64Array(2 * N), rng = m.mulberry32(8);
  for (let k = 0; k < 2 * N; k++) g[k] = m.gaussian(rng);
  close(Hs[4], m.velocityH(g, N), 0.03, 'H against Gaussian samples');
  close(m.velocityH(g, N), m.maxwellH2D(1), 0.06, 'estimator bias');
});

test('backward clusters: recollisions equal the circuit rank; they become rarer as N grows', () => {
  const lambda = 0.1;
  const mean = [];
  for (const N of [500, 8000]) {
    const gas = m.makeGas(m.initialGas(N, lambda, 'equilibrium', 21 + N));
    const tau = lambda / m.meanSpeed(1);
    gas.advance(2 * tau);
    gas.log = m.emptyLog();
    gas.advance(5 * tau);
    let rho = 0, any = 0;
    for (let p = 0; p < 400; p++) {
      const c = m.backwardCluster(gas.log, p, gas.t, 2 * tau);
      assert.equal(c.rho, m.circuitRank(c.atoms));
      assert.equal(c.rho, c.atoms.filter((a) => a.recollision).length);
      // every atom that is not a recollision brings in one new disk
      assert.equal(c.members.length, 1 + c.atoms.length - c.rho);
      rho += c.rho;
      if (c.rho) any++;
    }
    mean.push(rho / 400);
    if (N === 500) assert.ok(any > 0);
  }
  assert.ok(mean[1] < mean[0] / 3, `mean recollisions ${mean}`);
});

test('Lanford series: Σ C(s+k−1,k) x^k = (1−x)^(−s), radius τ/2, while tree probabilities sum to 1', () => {
  for (const s of [1, 2, 3]) {
    for (const t of [0.1, 0.3, 0.45]) {
      let sum = 0;
      for (let k = 0; k < 2000; k++) sum += m.lanfordTerm(s, k, 2 * t);
      close(sum, m.lanfordSum(s, 2 * t), 1e-9 * sum);
    }
    // at and beyond t = τ/2 the partial sums grow without bound
    let p1 = 0, p2 = 0;
    for (let k = 0; k < 200; k++) p1 += m.lanfordTerm(s, k, 2 * m.LANFORD_RADIUS);
    for (let k = 0; k < 400; k++) p2 += m.lanfordTerm(s, k, 2 * m.LANFORD_RADIUS);
    assert.ok(p2 > p1 + 100);
    assert.equal(m.lanfordSum(s, 1), Infinity);
    for (const t of [0.2, 0.5, 1, 2]) {
      let P = 0, mean = 0;
      for (let k = 0; k < 5000; k++) {
        const p = m.yuleProbability(s, k, t);
        P += p;
        mean += k * p;
      }
      close(P, 1, 1e-9, 'probabilities');
      close(s + mean, s * Math.exp(t), 1e-6 * s * Math.exp(t), 'mean size');
    }
  }
  assert.equal(m.binomial(10, 3), 120);
});

test('collision integral: ν_η = ν = 2√π for disks and ν_η = (4/5)ν for spheres; η₀ formulas', () => {
  const d2 = m.collisionIntegralMC(2, 400000, m.mulberry32(1));
  const d3 = m.collisionIntegralMC(3, 400000, m.mulberry32(2));
  close(d2.nu, 2 * Math.sqrt(Math.PI), 0.02 * 2 * Math.sqrt(Math.PI), 'ν (2D)');
  close(d2.nuEta, 2 * Math.sqrt(Math.PI), 0.03 * 2 * Math.sqrt(Math.PI), 'ν_η (2D)');
  close(d3.nu, 4 * Math.sqrt(Math.PI), 0.02 * 4 * Math.sqrt(Math.PI), 'ν (3D)');
  close(d3.nuEta / d3.nu, 0.8, 0.03, 'ν_η/ν (3D)');
  // η = nT/ν_η at n = T = ε = 1 reproduces the closed forms
  close(m.eta0(2, 1, 1), 1 / (2 * Math.sqrt(Math.PI)), 1e-15);
  close(m.eta0(3, 1, 1), 5 / (16 * Math.sqrt(Math.PI)), 1e-15);
  close(m.eta0(3, 1, 1), 1 / ((16 / 5) * Math.sqrt(Math.PI)), 1e-15);
  // Enskog's value tends to Boltzmann's as the density vanishes
  close(m.etaEnskog2D(1e-4, 1, 1e-9) / m.etaBoltzmann2D(1e-4, 1), 1, 1e-6);
});

test('shear wave: measured viscosity within 8% of Enskog at area fraction 2% (mean of 3 seeds)', () => {
  const N = 8000, lambda = 0.025, U = 0.8, frames = 60, tMax = 1.5 / (32 * lambda);
  const tau = lambda / m.meanSpeed(1);
  const ratios = [];
  for (const seed of [101, 202, 303]) {
    const g = m.initialGas(N, lambda, 'shear', seed, U);
    const gas = m.makeGas(g);
    const E = gas.energy() / N;
    const ts = [], As = [], Ts = [];
    for (let k = 0; k <= frames; k++) {
      gas.advance((k / frames) * tMax);
      const A = m.shearAmplitude(gas.positions(), gas.v, N);
      ts.push(gas.t);
      As.push(A);
      Ts.push(E - (A * A) / 4);
    }
    const teff = [0];
    for (let k = 1; k < ts.length; k++) teff.push(teff[k - 1] + (ts[k] - ts[k - 1]) * 0.5 * (Math.sqrt(Ts[k]) + Math.sqrt(Ts[k - 1])));
    const idx = ts.map((_, k) => k).filter((k) => ts[k] > 3 * tau);
    const f = m.fitExponential(idx.map((k) => teff[k]), idx.map((k) => As[k]));
    const eta = (f.rate * N) / (4 * Math.PI * Math.PI);
    const phi = m.areaFraction(N, g.eps);
    close(phi, 0.02, 0.002, 'area fraction');
    ratios.push(eta / m.etaEnskog2D(g.eps, 1, phi));
  }
  const mean = ratios.reduce((a, b) => a + b) / ratios.length;
  console.log(`η/η_Enskog per seed: ${ratios.map((r) => r.toFixed(3)).join(", ")}`);
  close(mean, 1, 0.08, `η/η_Enskog per seed ${ratios.map((r) => r.toFixed(3))}`);
});
