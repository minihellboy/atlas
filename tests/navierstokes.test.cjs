const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Compile the pure numerical module with the project's TypeScript compiler.
// No browser, extra runtime dependency, or generated files in the checkout.
const buildDir = mkdtempSync(join(tmpdir(), 'navierstokes-math-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/navierstokes/math.ts', '--module', 'commonjs',
  '--target', 'es2022', '--skipLibCheck', '--outDir', buildDir,
]);
const { fft2, NS2D, initialVorticity, hilbert, clmExact, clmBlowupTime,
  CLMSolver, bkmExact, bkmNumeric, coreNorms, logSlope } = require(join(buildDir, 'math.js'));

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `expected ${expected}, received ${actual}`);
}

test('the complex 2D FFT preserves a field through a round trip', () => {
  const n = 16;
  const re = Float64Array.from({ length: n * n }, (_, i) => Math.cos(i * 0.7));
  const im = Float64Array.from(re, (_, i) => Math.sin(i * 0.3));
  const beforeRe = re.slice(), beforeIm = im.slice();
  fft2(re, im, n);
  fft2(re, im, n, true);
  re.forEach((x, i) => close(x, beforeRe[i]));
  im.forEach((x, i) => close(x, beforeIm[i]));
});

test('Taylor–Green vorticity and energy obey their distinct exact decay rates', () => {
  const n = 32, nu = 0.03, solver = new NS2D(n, nu);
  const initial = initialVorticity('taylor', n);
  solver.setVorticity(initial);
  const before = solver.diagnostics();
  for (let i = 0; i < 40; i++) solver.step(0.025);
  const field = new Float64Array(n * n);
  solver.vorticity(field);
  field.forEach((x, i) => close(x, initial[i] * Math.exp(-8 * nu * solver.t)));
  close(solver.diagnostics().energy / before.energy, Math.exp(-16 * nu * solver.t));
  close(solver.diagnostics().enstrophy / before.enstrophy, Math.exp(-16 * nu * solver.t));
});

test('unforced inviscid 2D evolution conserves energy and enstrophy', () => {
  const solver = new NS2D(32, 0);
  solver.setVorticity(initialVorticity('vortices', 32));
  const before = solver.diagnostics();
  for (let i = 0; i < 100; i++) solver.step(0.001);
  close(solver.diagnostics().energy, before.energy, 1e-9);
  close(solver.diagnostics().enstrophy, before.enstrophy, 1e-9);
});

test('viscosity dissipates energy and enstrophy for each nonlinear preset', () => {
  for (const preset of ['vortices', 'shear', 'merger']) {
    const solver = new NS2D(32, 0.01);
    solver.setVorticity(initialVorticity(preset, 32));
    const before = solver.diagnostics();
    for (let i = 0; i < 100; i++) solver.step(0.002);
    const after = solver.diagnostics();
    assert.ok(after.energy > 0 && after.energy < before.energy, preset);
    assert.ok(after.enstrophy > 0 && after.enstrophy < before.enstrophy, preset);
  }
});

test('Hilbert transform has the sign convention used by the CLM formula', () => {
  const n = 256;
  const field = Float64Array.from({ length: n }, (_, i) => Math.cos(2 * Math.PI * i / n));
  const transformed = hilbert(field);
  transformed.forEach((x, i) => close(x, Math.sin(2 * Math.PI * i / n)));
  hilbert(transformed).forEach((x, i) => close(x, -field[i]));
  close(clmBlowupTime(field, transformed), 2);
});

test('numerical CLM agrees with the independent exact solution before loss of resolution', () => {
  const n = 512;
  for (const mixed of [false, true]) {
    const field = Float64Array.from({ length: n }, (_, i) => {
      const x = 2 * Math.PI * i / n;
      return Math.cos(x) + (mixed ? 0.6 * Math.sin(2 * x) : 0);
    });
    const solver = new CLMSolver(field);
    assert.ok(solver.advance(0.75));
    assert.ok(solver.resolved);
    const exact = clmExact(field, hilbert(field), 0.75, new Float64Array(n));
    solver.w.forEach((x, i) => close(x, exact[i], 1e-8));
  }
});

test('CLM stops trusting a grid before the analytic singularity', () => {
  const n = 64;
  const solver = new CLMSolver(Float64Array.from({ length: n }, (_, i) => Math.cos(2 * Math.PI * i / n)));
  assert.equal(solver.advance(1.999), false);
  assert.equal(solver.resolved, false);
  assert.ok(solver.t < 1.999);
});

test('BKM quadrature agrees with closed forms on both sides of the critical exponent', () => {
  for (const alpha of [0.3, 0.5, 0.999999999, 1, 1.009, 1.6]) {
    close(bkmExact(alpha, 2, 1.9999), bkmNumeric(alpha, 2, 1.9999), 1e-10);
    close(bkmExact(alpha, 2, 0), 0);
  }
  close(bkmExact(1, 1, 1 - 1e-12), Math.log(1 / (1 - (1 - 1e-12))));
  close(bkmExact(0.5, 1, 1), 2);
  assert.equal(bkmExact(1, 1, 1), Infinity);
  assert.equal(bkmExact(1.6, 1, 1), Infinity);
});

test('BKM integral approaches the logarithmic case continuously as alpha approaches one', () => {
  const T = 1, t = 1 - 1e-12, expected = -Math.log1p(-t);
  close(bkmExact(1 - 1e-10, T, t), expected, 2e-9);
  close(bkmExact(1 + 1e-10, T, t), expected, 2e-9);
});

test('integrated core norms have the paper’s anisotropic exponents', () => {
  const taus = [1, 0.1, 0.01, 0.001];
  for (const h of [0, 0.009, 0.08]) {
    const norms = taus.map(tau => coreNorms(tau, h));
    for (const [key, exponent] of Object.entries({
      linf: -0.5 - h, energy: 0.5 - 3 * h, l3: -4 * h / 3, re: -h,
    })) close(logSlope(taus, norms.map(n => n[key])), exponent);
    assert.ok(norms.at(-1).linf > norms[0].linf);
    assert.ok(norms.at(-1).energy < norms[0].energy);
  }
});
