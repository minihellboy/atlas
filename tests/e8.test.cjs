const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Exact checks for the E8 deep dive: the icosian group, E8 from icosians,
// the McKay graph of 2I, theta series and j, the Golay code, the Leech
// lattice and the sporadic group orders
const buildDir = mkdtempSync(join(tmpdir(), 'e8-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/e8/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'e8/math.js'));

test('Z[φ] arithmetic: φ² = φ + 1 and conjugation', () => {
  const phi = m.gold(0, 1);
  assert.ok(m.geq(m.gmul(phi, phi), m.gold(1, 1)));
  assert.ok(m.geq(m.gmul(phi, m.gconj(phi)), m.gold(-1, 0)));
  assert.ok(m.geq(m.gmul(phi, m.gold(-1, 1)), m.gold(1, 0)), 'φ(φ − 1) = 1');
});

test('Hurwitz units and icosians are groups, exactly', () => {
  const h = m.hurwitzUnits(), ic = m.icosianUnits();
  assert.equal(h.length, 24);
  assert.equal(ic.length, 120);
  assert.equal(new Set(ic.map(m.gqkey)).size, 120);
  for (const units of [h, ic]) {
    const c = m.closure(units);
    assert.ok(c.closed && c.identity && c.inverses);
  }
  for (const u of ic) assert.equal(m.gval(m.gqdot(u, u)), 1);
  const orders = {};
  for (const u of ic) orders[m.order(u)] = (orders[m.order(u)] ?? 0) + 1;
  assert.deepEqual(orders, { 1: 1, 2: 1, 3: 20, 4: 30, 5: 24, 6: 20, 10: 24 });
});

test('2I has 9 classes and its McKay graph is the affine E8 diagram', () => {
  const r = m.mckay(m.icosianUnits());
  assert.equal(r.classes.length, 9);
  assert.equal(r.irreps.length, 9);
  assert.equal(r.sumSquares, 120);
  assert.deepEqual(r.irreps.map((x) => x.dim).sort((a, b) => a - b), [1, 2, 2, 3, 3, 4, 4, 5, 6]);
  const deg = r.adjacency.map((row) => row.reduce((a, b) => a + b, 0));
  // A tree with 9 nodes, 8 edges, one branch point of degree 3, three leaves
  assert.equal(deg.reduce((a, b) => a + b, 0), 16);
  assert.deepEqual(deg.slice().sort(), [1, 1, 1, 2, 2, 2, 2, 2, 3]);
  r.adjacency.forEach((row, i) => assert.equal(row[i], 0));
  // 2·dim(ρ_i) = Σ_j A_ij dim(ρ_j): the dims are the null vector of the affine Cartan matrix
  r.irreps.forEach((ri, i) => assert.equal(2 * ri.dim, r.irreps.reduce((s, rj, j) => s + r.adjacency[i][j] * rj.dim, 0)));
  const branch = deg.indexOf(3);
  assert.equal(r.irreps[branch].dim, 6);
});

test('E8 from icosians: 240 roots, norm 1, profile 1 · 56 · 126 · 56 · 1', () => {
  const { roots } = m.icosianE8();
  assert.equal(roots.length, 240);
  const p = m.innerProductProfile(roots);
  assert.ok(p.uniform && p.norms);
  assert.deepEqual(p.counts, [1, 56, 126, 56, 1]);
  const v = roots.map(m.embedR8);
  for (let a = 0; a < 240; a += 17)
    for (let b = 0; b < 240; b += 13) {
      const d = v[a].reduce((s, x, i) => s + x * v[b][i], 0);
      assert.ok(Math.abs(d - m.e8dot(roots[a], roots[b])) < 1e-12);
    }
  const { simple, c } = m.coxeterMatrix(v);
  assert.equal(simple.length, 8);
  // The Coxeter element has order h = 30
  let p30 = c;
  for (let k = 1; k < 30; k++) p30 = p30.map((row) => c[0].map((_, j) => row.reduce((s, x, i) => s + x * c[i][j], 0)));
  p30.forEach((row, i) => row.forEach((x, j) => assert.ok(Math.abs(x - (i === j ? 1 : 0)) < 1e-9)));
});

test('theta series: θ_E8 = E4 and the Leech series has no roots', () => {
  const N = 12;
  const e8 = m.e8Counts(N), e4 = m.eisenstein(4, N);
  assert.deepEqual(e8, e4);
  assert.equal(e8[1], 240n);
  assert.equal(e8[2], 2160n);
  const e6 = m.eisenstein(6, N), d = m.delta(N);
  const lhs = m.smul(m.smul(e4, e4), e4).map((x, i) => x - m.smul(e6, e6)[i]);
  assert.deepEqual(lhs, d.map((x) => 1728n * x));
  assert.deepEqual(d.slice(0, 6), [0n, 1n, -24n, 252n, -1472n, 4830n]);
  const leech = m.leechTheta(N);
  assert.deepEqual(leech.slice(0, 4), [1n, 0n, 196560n, 16773120n]);
  const j = m.jCoefficients(5);
  assert.deepEqual(j, [1n, 744n, 196884n, 21493760n, 864299970n]);
  for (const t of [0.5, 0.8, 1.3]) {
    assert.ok(Math.abs(m.thetaAt(e8, 1 / t) / (t ** 4 * m.thetaAt(m.e8Counts(40), t)) - 1) < 1e-9);
  }
});

test('moonshine: j coefficients are sums of Monster dimensions', () => {
  const j = m.jCoefficients(6);
  assert.equal(j[5], 20245856256n);
  assert.deepEqual(m.MOONSHINE.map((x) => x.n), [1, 2, 3, 4]);
  for (const { n, parts } of m.MOONSHINE) {
    const s = parts.reduce((acc, [mult, k]) => acc + BigInt(mult) * m.MONSTER_DIMS[k], 0n);
    assert.equal(s, j[n + 1]);
  }
  // OEIS A001379 (ATLAS): the six smallest irreducible degrees of the Monster
  assert.deepEqual(m.MONSTER_DIMS, [1n, 196883n, 21296876n, 842609326n, 18538750076n, 19360062527n]);
  // Multiplicities of χ₁ … χ₇ in V₁ … V₄, OEIS A055791 (McKay–Strauss 1990)
  const rows = m.MOONSHINE.map(({ parts }) => {
    const r = new Array(6).fill(0);
    for (const [mult, k] of parts) r[k] += mult;
    return r;
  });
  assert.deepEqual(rows, [[1, 1, 0, 0, 0, 0], [1, 1, 1, 0, 0, 0], [2, 2, 1, 1, 0, 0], [2, 3, 2, 1, 0, 1]]);
  // From q⁴ on the number alone does not fix the decomposition: χ₁ − χ₃ + χ₄ + χ₅ − χ₆ = 0
  const d = m.MONSTER_DIMS;
  assert.equal(d[0] - d[2] + d[3] + d[4] - d[5], 0n);
  assert.equal(3n * d[0] + 3n * d[1] + d[2] + 2n * d[3] + d[4], j[5]);
  // The greedy split agrees with the module through q³ and fails at q⁴
  for (const { n, parts } of m.MOONSHINE.slice(0, 3)) assert.deepEqual(m.greedyParts(j[n + 1]), parts);
  assert.deepEqual(m.greedyParts(j[5]), [[3, 0], [3, 1], [1, 2], [2, 3], [1, 4]]);
});

test('Golay code from the icosahedron: weights 1, 759, 2576, 759, 1 and S(5,8,24)', () => {
  assert.equal(m.icosahedronEdges().length, 30);
  const words = m.golayCode();
  const w = m.weightDistribution(words);
  assert.equal(w[0], 1); assert.equal(w[8], 759); assert.equal(w[12], 2576); assert.equal(w[16], 759); assert.equal(w[24], 1);
  assert.equal(w.reduce((a, b) => a + b, 0), 4096);
  const s = m.steinerCheck(words);
  assert.ok(s.exact);
  const leech = m.leechMinimal(words);
  assert.deepEqual(leech.map((x) => x.count), [97152, 98304, 1104]);
  assert.equal(leech.reduce((a, x) => a + x.count, 0), 196560);
});

test('sporadic group orders: factorisations agree with the published decimals', () => {
  assert.equal(m.SPORADICS.length, 26);
  for (const g of m.SPORADICS) assert.equal(m.orderFromFactors(g.factors).toString(), g.order, g.name);
  const fam = {};
  for (const g of m.SPORADICS) fam[g.family] = (fam[g.family] ?? 0) + 1;
  assert.deepEqual(fam, { Mathieu: 5, Leech: 7, Monster: 8, Pariah: 6 });
});

test('packing densities', () => {
  assert.ok(Math.abs(m.ballVolume(8) - Math.PI ** 4 / 24) < 1e-12);
  assert.ok(Math.abs(m.ballVolume(3) - (4 * Math.PI) / 3) < 1e-12);
  assert.ok(Math.abs(m.ballVolume(24) - Math.PI ** 12 / 479001600) < 1e-15);
  const d = (n) => { const p = m.PACKINGS.find((x) => x.n === n); return m.density(n, p.delta); };
  assert.ok(Math.abs(d(8) - Math.PI ** 4 / 384) < 1e-12);
  assert.ok(Math.abs(d(2) - Math.PI / Math.sqrt(12)) < 1e-12);
  assert.ok(Math.abs(d(3) - Math.PI / Math.sqrt(18)) < 1e-12);
});
