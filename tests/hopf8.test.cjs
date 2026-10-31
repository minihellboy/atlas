const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the #hopf8 lab demo: the Hopf maps over ℂ, ℍ, 𝕆, the octonionic
// lines against the naive orbits (exactly, in integers), the 3-sphere slices,
// linking certificates, frames on S¹, S³, S⁷ and Radon–Hurwitz fields
const buildDir = mkdtempSync(join(tmpdir(), 'hopf8-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/scenes/hopf8/octo.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/scenes', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'hopf8/octo.js'));
const r = m.rng(2026);
const D = [2, 4, 8];
const zero = (v) => v.every((x) => x === 0);

test('the doubling gives ℂ, ℍ, 𝕆: norm multiplicative, alternative; only 𝕆 non-associative', () => {
  for (const d of [2, 4, 8, 16]) {
    let comp = 0, alt = 0, assoc = 0;
    for (let t = 0; t < 200; t++) {
      const x = m.randomInt(d, r), y = m.randomInt(d, r), z = m.randomInt(d, r);
      if (m.norm2(m.mul(x, y)) !== m.norm2(x) * m.norm2(y)) comp++;
      if (!zero(m.sub(m.mul(x, m.mul(x, y)), m.mul(m.mul(x, x), y)))) alt++;
      if (!zero(m.associator(x, y, z))) assoc++;
    }
    assert.equal(comp > 0, d === 16, `composition in dim ${d}`);
    assert.equal(alt > 0, d === 16, `alternativity in dim ${d}`);
    assert.equal(assoc > 0, d >= 8, `associativity in dim ${d}`);
  }
});

test('h(a, b) = (2 ā b, |a|² − |b|²) lands on S^d', () => {
  for (const d of D) {
    for (let t = 0; t < 200; t++) {
      const p = m.randomUnit(2 * d, r);
      const [a, b] = m.split(p);
      assert.ok(Math.abs(m.norm(m.hopf(a, b)) - 1) < 1e-14);
    }
    // exactly, in integers: |h(a, b)|² = (|a|² + |b|²)²
    for (let t = 0; t < 200; t++) {
      const a = m.randomInt(d, r), b = m.randomInt(d, r);
      assert.equal(m.norm2(m.hopf(a, b)), (m.norm2(a) + m.norm2(b)) ** 2);
    }
  }
});

test('the fibre is the line {(α, α s)}: exact integer identities', () => {
  for (const d of D) {
    let naiveFails = 0;
    for (let t = 0; t < 300; t++) {
      const a = m.randomInt(d, r), b = m.randomInt(d, r), u = m.randomInt(d, r);
      if (zero(a)) continue;
      const { naive, line } = m.exactDefects(a, b, u);
      assert.ok(zero(line), `line defect in dim ${d}`);
      if (!zero(naive)) naiveFails++;
    }
    if (d < 8) assert.equal(naiveFails, 0, `the orbit (ua, ub) is a fibre in dim ${d}`);
    else assert.ok(naiveFails > 250, `the orbit drifts in 𝕆 (${naiveFails} of 300)`);
  }
});

test('every unit point with the same image lies on the line (so the fibre is exactly S^{d−1})', () => {
  for (const d of D) {
    for (let t = 0; t < 50; t++) {
      const p = m.randomUnit(2 * d, r);
      const [a, b] = m.split(p);
      const s = m.baseToSlope(m.hopf(a, b));
      // the slope from the base point is a⁻¹ b, and (a, b) itself is on its line
      assert.ok(m.norm(m.sub(s, m.mul(m.inv(a), b))) < 1e-12);
      assert.ok(m.norm(m.sub(b, m.mul(a, s))) < 1e-12);
      assert.ok(m.norm(m.sub(m.slopeToBase(s), m.hopf(a, b))) < 1e-12);
      // α ↦ (α, α s)/N is onto the fibre and constant under h
      for (let k = 0; k < 5; k++) {
        const q = m.fibrePoint(s, m.randomUnit(d, r));
        const [x, y] = m.split(q);
        assert.ok(m.norm(m.sub(m.hopf(x, y), m.hopf(a, b))) < 1e-13);
      }
    }
  }
});

test('naive orbit drift in 𝕆: zero for u in the subalgebra of a, b, positive off it', () => {
  for (let t = 0; t < 30; t++) {
    const [a, b] = m.split(m.randomUnit(16, r));
    const basis = m.subalgebraBasis(a, b);
    assert.equal(basis.length, 4);
    const out = m.orthogonalUnit(basis, 8);
    let maxIn = 0, maxOut = 0, maxLine = 0;
    for (let k = 0; k < 64; k++) {
      const th = (2 * Math.PI * k) / 64;
      const uin = m.add(m.scale(Math.cos(th), basis[0]), m.scale(Math.sin(th), basis[1]));
      const uout = m.add(m.scale(Math.cos(th), basis[0]), m.scale(Math.sin(th), out));
      const di = m.drifts(a, b, uin), dout = m.drifts(a, b, uout);
      maxIn = Math.max(maxIn, di.naive);
      maxOut = Math.max(maxOut, dout.naive);
      maxLine = Math.max(maxLine, di.line, dout.line);
    }
    assert.ok(maxIn < 1e-13, `inside: ${maxIn}`);
    assert.ok(maxLine < 1e-13, `line: ${maxLine}`);
    assert.ok(maxOut > 1e-3, `outside: ${maxOut}`);
  }
  // ℍ: no drift for any u
  for (let t = 0; t < 30; t++) {
    const [a, b] = m.split(m.randomUnit(8, r));
    assert.ok(m.drifts(a, b, m.randomUnit(4, r)).naive < 1e-14);
  }
});

test('slices: fibres over P ∪ ∞ meet S(W) in great circles, other fibres miss it', () => {
  for (const d of [4, 8]) {
    for (let t = 0; t < 20; t++) {
      const p = m.randomUnit(d, r);
      const K = 1 + Math.floor(r() * (d - 1));
      const W = m.sliceBasis(d, K, p);
      const G = W.map((v) => W.map((w) => m.dot(v, w)));
      G.forEach((row, i) => row.forEach((x, j) => assert.ok(Math.abs(x - (i === j ? 1 : 0)) < 1e-14)));
      const [X, Y, Z] = m.randomUnit(3, r);
      const s = m.sigmaSlope(X, Y, Z, K, p);
      for (let k = 0; k < 16; k++) {
        const ph = (2 * Math.PI * k) / 16;
        const alpha = m.add(m.scale(Math.cos(ph), m.unit(d, 0)), m.scale(Math.sin(ph), m.unit(d, K)));
        assert.ok(m.coords(W, m.fibrePoint(s, alpha)).off < 1e-14);
      }
      const cos = m.principalCosines(s, W);
      assert.ok(Math.abs(cos[0] - 1) < 1e-12 && Math.abs(cos[1] - 1) < 1e-12 && cos[2] < 1 - 1e-6, `in Σ: ${cos}`);
      const cosInf = m.principalCosines(null, W);
      assert.ok(Math.abs(cosInf[1] - 1) < 1e-12);
      // a generic slope is not in P, and its fibre misses S(W)
      const g = m.randomUnit(d, r);
      const pr = m.principal(g, W);
      assert.ok(pr.cos[0] < 1 - 1e-6);
      // the nearest circle lies on the fibre, is orthonormal, and sits at the first principal angle
      const [gu, gv] = [pr.u, pr.v];
      assert.ok(Math.abs(m.dot(gu, gu) - 1) < 1e-12 && Math.abs(m.dot(gv, gv) - 1) < 1e-12 && Math.abs(m.dot(gu, gv)) < 1e-12);
      [gu, gv].forEach((q, i) => {
        const [x, y] = m.split(q);
        assert.ok(m.norm(m.sub(y, m.mul(x, g))) < 1e-12, 'on the line of slope g');
        assert.ok(Math.abs(m.norm(m.coords(W, q).c) - pr.cos[i]) < 1e-9);
      });
    }
  }
});

test('the slice picture is the complex Hopf fibration: Gauss linking of two circles is ±1', () => {
  const stereo = (c) => [c[1] / (1 - c[0]), c[2] / (1 - c[0]), c[3] / (1 - c[0])];
  for (const d of D) {
    const p = d === 2 ? [1, 0] : m.randomUnit(d, r);
    const W = m.sliceBasis(d, 1, p);
    const circle = (s) =>
      Array.from({ length: 400 }, (_, k) => {
        const ph = (2 * Math.PI * k) / 400;
        const alpha = m.add(m.scale(Math.cos(ph), m.unit(d, 0)), m.scale(Math.sin(ph), m.unit(d, 1)));
        return stereo(m.coords(W, m.fibrePoint(s, alpha)).c);
      });
    const lk = m.gaussLinking(circle(m.sigmaSlope(0.6, 0, -0.8, 1, p)), circle(m.sigmaSlope(-0.3, 0.5, -Math.sqrt(1 - 0.34), 1, p)));
    assert.ok(Math.abs(Math.abs(lk) - 1) < 1e-3, `d = ${d}: lk = ${lk}`);
  }
});

test('full fibres link once: one transverse point with the disc spanning F₀, constant sign', () => {
  for (const d of D) {
    let sign = 0;
    for (let t = 0; t < 40; t++) {
      const s = m.scale(0.2 + 3 * r(), m.randomUnit(d, r));
      const c = m.discCertificate(s);
      assert.ok(c.onDisc < 1e-14 && c.onFibre < 1e-14);
      // with orthonormal tangents |det| = σ^{d−1}, σ = |s|/√(1 + |s|²) > 0: transverse
      const sigma = m.norm(s) / Math.sqrt(1 + m.norm2(s));
      assert.ok(Math.abs(Math.abs(c.ndet) - sigma ** (d - 1)) < 1e-12, `transverse: ${c.ndet}`);
      if (!sign) sign = Math.sign(c.ndet);
      assert.equal(Math.sign(c.ndet), sign, `d = ${d}`);
    }
  }
});

test('x ↦ x eᵢ frames S¹, S³, S⁷ and fails on S¹⁵', () => {
  for (const d of [2, 4, 8]) for (let t = 0; t < 100; t++) assert.ok(m.frameDefect(m.randomUnit(d, r)) < 1e-14);
  let worst = 0;
  for (let t = 0; t < 20; t++) worst = Math.max(worst, m.frameDefect(m.randomUnit(16, r)));
  assert.ok(worst > 0.1, `sedenions: ${worst}`);
});

test('Radon–Hurwitz numbers and explicit Clifford fields reach ρ(n) − 1', () => {
  const rho = [1, 2, 1, 4, 1, 2, 1, 8, 1, 2, 1, 4, 1, 2, 1, 9];
  rho.forEach((v, i) => assert.equal(m.radonHurwitz(i + 1).rho, v, `n = ${i + 1}`));
  assert.equal(m.radonHurwitz(32).rho, 10);
  assert.equal(m.radonHurwitz(64).rho, 12);
  assert.equal(m.radonHurwitz(128).rho, 16);
  for (const n of [2, 3, 4, 6, 8, 12, 16, 24, 32]) {
    const { count, mats } = m.cliffordFields(n);
    assert.equal(count, m.radonHurwitz(n).rho - 1, `n = ${n}`);
    for (let t = 0; t < 5; t++) assert.ok(m.fieldsDefect(mats, m.randomUnit(n, r)) < 1e-14);
    // and the matrices are skew, orthogonal, pairwise anticommuting, exactly
    const prod = (A, B) => A.map((row) => B[0].map((_, j) => row.reduce((s, x, k) => s + x * B[k][j], 0)));
    for (let i = 0; i < mats.length; i++)
      for (let j = 0; j < mats.length; j++) {
        const ij = prod(mats[i], mats[j]), ji = prod(mats[j], mats[i]);
        const s = ij.map((row, a) => row.map((x, b) => x + ji[a][b]));
        s.forEach((row, a) => row.forEach((x, b) => assert.equal(x, i === j && a === b ? -2 : 0)));
      }
  }
});
