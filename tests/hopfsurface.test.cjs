const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Hopf surface deep dive: the elliptic curve ℂ*/αᶻ, the
// dilation-invariant metric with dω = θ∧ω, weighted circle actions on S³,
// principal elliptic bundles over ℙ¹ and the Hodge diamonds
const buildDir = mkdtempSync(join(tmpdir(), 'hopfsurface-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/hopfsurface/math.ts', 'src/deep/sphere3.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'hopfsurface/math.js'));
const s3 = require(join(buildDir, 'sphere3.js'));
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test('τ = log(1/α)/2πi lies in the upper half-plane, and e^{−2πiτ} = α', () => {
  for (const [r, a] of [[2, 0], [1.3, 1], [5, -2.5], [8, 3]]) {
    const alpha = [r * Math.cos(a), r * Math.sin(a)];
    const tau = m.tauOf(alpha);
    assert.ok(tau[1] > 0);
    // e^{−2πiτ} = e^{2π Im τ}·e^{−2πi Re τ}
    close(Math.exp(2 * Math.PI * tau[1]) * Math.cos(-2 * Math.PI * tau[0]), alpha[0]);
    close(Math.exp(2 * Math.PI * tau[1]) * Math.sin(-2 * Math.PI * tau[0]), alpha[1]);
  }
  assert.throws(() => m.tauOf([0.5, 0]));
});

test('reduceTau lands in the modular fundamental domain and fixes points already there', () => {
  for (const tau of [[0.37, 0.05], [3.2, 0.4], [-0.49, 0.2], [0.1, 2], [0.5, 0.11]]) {
    const [x, y] = m.reduceTau(tau);
    assert.ok(Math.abs(x) <= 0.5 + 1e-9 && x * x + y * y >= 1 - 1e-9 && y > 0, `${x}, ${y}`);
  }
  const fixed = m.reduceTau([0.2, 1.5]);
  close(fixed[0], 0.2); close(fixed[1], 1.5);
});

test('the invariant metric: dω = θ∧ω ≠ 0, ω is dilation invariant, and ∮θ = −2 log λ', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const x = m.randomPoint(seed);
    if (x.reduce((s, t) => s + t * t, 0) < 0.05) continue;
    const d = m.dOmega(x), w = m.leeWedgeOmega(x);
    d.forEach((t, i) => close(t, w[i], 1e-5));
    assert.ok(Math.hypot(...d) > 1e-3);
    for (const lambda of [1.5, 2, 7]) {
      close(m.dilationDefect(x, m.randomPoint(seed + 40), m.randomPoint(seed + 80), lambda), 0, 1e-12);
      close(m.leePeriod(x, lambda), -2 * Math.log(lambda), 1e-6);
    }
  }
});

test('weighted orbits lie on S³, close after one turn, and wrap the axes p and q times', () => {
  for (const [p, q] of m.WEIGHTS) {
    assert.equal(m.gcd(p, q), 1);
    assert.equal(m.stabiliser(p, q, false, true), p);
    assert.equal(m.stabiliser(p, q, true, false), q);
    assert.equal(m.stabiliser(p, q, false, false), 1);
    for (const eta of [0, 0.4, 1.1, Math.PI / 2]) {
      const start = s3.orbitPoint(p, q, eta, 0.3, 0);
      close(start.reduce((s, t) => s + t * t, 0), 1);
      s3.orbitPoint(p, q, eta, 0.3, 2 * Math.PI).forEach((t, i) => close(t, start[i], 1e-9));
      // a general orbit first returns at s = 2π; the circle w = 0 already at 2π/p, the circle z = 0 at 2π/q
      const period = eta === 0 ? p : eta === Math.PI / 2 ? q : 1;
      for (let k = 1; k < p * q; k++) {
        const again = s3.orbitPoint(p, q, eta, 0.3, (2 * Math.PI * k) / (p * q));
        const back = again.every((t, i) => Math.abs(t - start[i]) < 1e-9);
        assert.equal(back, (k * period) % (p * q) === 0, `weights (${p}, ${q}), η = ${eta}, k = ${k}`);
      }
    }
  }
});

test('principal elliptic bundles over ℙ¹: the product for v = 0, S¹ × lens space otherwise', () => {
  const product = m.bundle(0, 0);
  assert.deepEqual(product.betti, [1, 2, 2, 2, 1]);
  assert.ok(product.kaehler);
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
    if (!a && !b) continue;
    const X = m.bundle(a, b);
    assert.deepEqual(X.betti, [1, 1, 0, 1, 1]);
    assert.ok(!X.kaehler);
    assert.equal(X.divisibility, m.gcd(a, b));
    assert.equal(X.manifold, X.divisibility === 1 ? 'S¹ × S³' : `S¹ × L(${X.divisibility}, 1)`);
    // Euler number 0 for every torus bundle
    assert.equal(X.betti.reduce((s, t, k) => s + (k % 2 ? -t : t), 0), 0);
  }
  assert.match(m.bundle(1, 0).complex, /Hopf surface/);
});

test('Hodge diamonds: Serre duality, row sums against Betti numbers, symmetry only for the Kähler ones', () => {
  for (const d of m.DIAMONDS) {
    const n = d.n;
    let symmetric = true;
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n; q++) {
      assert.equal(d.h[p][q], d.h[n - p][n - q], `${d.name}: Serre duality`);
      if (d.h[p][q] !== d.h[q][p]) symmetric = false;
    }
    for (let k = 0; k <= 2 * n; k++) {
      let sum = 0;
      for (let p = 0; p <= n; p++) if (k - p >= 0 && k - p <= n) sum += d.h[p][k - p];
      assert.equal(sum, d.betti[k], `${d.name}: row ${k}`); // Frölicher degenerates on surfaces
    }
    assert.equal(symmetric, d.name !== 'Hopf surface');
  }
});
