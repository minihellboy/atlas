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
  '--ignoreConfig', 'src/deep/e8/math.ts', 'src/deep/e8/su2.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'e8/math.js'));
const su2 = require(join(buildDir, 'e8/su2.js'));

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

// The McKay correspondence for every family of finite subgroups of SU(2)
const SPECS = [
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => ({ family: 'cyclic', n, order: n, type: `Ã${su2.sub(n - 1)}` })),
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ family: 'dihedral', n, order: 4 * n, type: `D̃${su2.sub(n + 2)}` })),
  { family: '2T', n: 0, order: 24, type: 'Ẽ₆' },
  { family: '2O', n: 0, order: 48, type: 'Ẽ₇' },
  { family: '2I', n: 0, order: 120, type: 'Ẽ₈' },
];
const mckays = new Map(SPECS.map((s) => [s, su2.mckayData(su2.su2Group(s))]));
const byFamily = (fam) => mckays.get(SPECS.find((s) => s.family === fam));

test('cyclotomic arithmetic: Φ_M, ζ^M = 1, and the named constants', () => {
  assert.deepEqual(su2.cyclotomicPolynomial(12), [1, 0, -1, 0, 1]);
  assert.deepEqual(su2.cyclotomicPolynomial(15), [1, -1, 0, 1, -1, 1, 0, -1, 1]);
  const K = new su2.Cyclo(60);
  assert.equal(K.deg, 16);
  assert.ok(K.eq(K.mul(K.root(7), K.root(53)), K.int(1)));
  const phi = K.add(K.int(1), K.add(K.root(12), K.root(-12)));
  assert.ok(K.eq(K.mul(phi, phi), K.add(phi, K.int(1))), 'φ² = φ + 1 in Q(ζ60)');
  const K24 = new su2.Cyclo(24);
  const r2 = K24.add(K24.root(3), K24.root(-3));
  assert.ok(K24.eq(K24.mul(r2, r2), K24.int(2)));
  const w = K24.root(8);
  assert.ok(K24.eq(K24.add(K24.add(K24.int(1), w), K24.mul(w, w)), K24.zero()), '1 + ω + ω² = 0');
  assert.equal(su2.cycName(K24, w), 'ω');
  assert.equal(su2.cycName(K24, K24.neg(w)), '−ω');
  assert.equal(su2.cycName(K24, K24.neg(r2)), '−√2');
  assert.equal(su2.cycName(K, K.sub(K.int(1), phi)), '1 − φ');
  assert.throws(() => K.scale(2 ** -10, K.int(1)), /exact range/);
});

test('the groups: orders, exact closure, and agreement with the Hurwitz units and icosians', () => {
  for (const s of SPECS) {
    const g = mckays.get(s).group;
    assert.equal(g.elems.length, s.order, g.name);
    // every element is a unit: q q̄ = α ᾱ + β β̄ = 1
    const K = g.K;
    for (const q of g.elems) assert.ok(K.eq(K.add(K.mul(q.a, K.conj(q.a)), K.mul(q.b, K.conj(q.b))), K.int(1)));
    // the filled-in table is a group table: associativity spot checks, inverses
    for (let x = 0; x < g.elems.length; x += 3)
      for (let y = 0; y < g.elems.length; y += 5)
        for (let z = 0; z < g.elems.length; z += 7) assert.equal(g.table[g.table[x][y]][z], g.table[x][g.table[y][z]]);
    g.inv.forEach((v, x) => assert.equal(g.table[x][v], 0));
  }
  const key = (q) => q.map((x) => (Math.abs(x) < 1e-12 ? 0 : x).toFixed(9)).join(',');
  const fromGold = (us) => new Set(us.map((u) => key(m.gqnum(u))));
  const asSet = (fam) => {
    const g = byFamily(fam).group;
    return new Set(g.elems.map((q) => key(su2.qnum(g.K, q))));
  };
  assert.deepEqual(asSet('2T'), fromGold(m.hurwitzUnits()));
  assert.deepEqual(asSet('2I'), fromGold(m.icosianUnits()));
  const ords = {};
  for (const o of byFamily('2O').group.order) ords[o] = (ords[o] ?? 0) + 1;
  assert.deepEqual(ords, { 1: 1, 2: 1, 3: 8, 4: 18, 6: 8, 8: 12 });
});

test('character tables: classes = irreps, Σ d² = |G|, both orthogonality relations exactly', () => {
  for (const s of SPECS) {
    const r = mckays.get(s), name = r.group.name;
    assert.equal(r.classes.length, r.irreps.length, name);
    assert.equal(r.irreps.reduce((a, x) => a + x.dim * x.dim, 0), s.order, name);
    assert.equal(r.classes.reduce((a, c) => a + c.size, 0), s.order, name);
    const o = su2.orthogonality(r);
    assert.ok(o.rows && o.columns, name);
    assert.ok(su2.columnsAreEigenvectors(r), name);
    // each value is a sum of d roots of unity of the element's order
    r.irreps.forEach((ir) => ir.eig.forEach((e) => assert.equal(e.reduce((a, b) => a + b, 0), ir.dim)));
  }
  const dims = (fam) => byFamily(fam).irreps.map((x) => x.dim).sort((a, b) => a - b);
  assert.deepEqual(dims('2T'), [1, 1, 1, 2, 2, 2, 3]);
  assert.deepEqual(dims('2O'), [1, 1, 2, 2, 2, 3, 3, 4]);
  assert.deepEqual(dims('2I'), [1, 2, 2, 3, 3, 4, 4, 5, 6]);
  assert.equal(byFamily('2I').classes.length, 9);
});

test('complex characters: 2T needs ω, 2O needs √2, 2I needs φ', () => {
  const names = (fam) => {
    const r = byFamily(fam);
    return new Set(r.irreps.flatMap((ir) => ir.chi.map((x, k) => su2.charName(r.group.K, x, ir.eig[k]))));
  };
  const t = names('2T');
  for (const v of ['ω', 'ω²', '−ω', '−ω²']) assert.ok(t.has(v), v);
  const o = names('2O');
  assert.ok(o.has('√2') && o.has('−√2'));
  const i = names('2I');
  for (const v of ['φ', '1 − φ', '−φ', 'φ − 1']) assert.ok(i.has(v), v);
  for (const r of mckays.values())
    r.irreps.forEach((ir) => ir.chi.forEach((x, k) => assert.ok(su2.charName(r.group.K, x, ir.eig[k]).length > 0)));
  // Frobenius–Schur: four complex characters of 2T; V quaternionic for every non-cyclic group
  assert.equal(byFamily('2T').irreps.filter((x) => x.fs === 0).length, 4);
  for (const s of SPECS) {
    const d = mckays.get(s);
    if (s.family === 'cyclic') assert.equal(d.V, -1);
    else assert.equal(d.irreps[d.V].fs, -1, d.group.name);
  }
});

test('McKay graphs are the extended Dynkin diagrams, with dims the null vector of the affine Cartan matrix', () => {
  for (const s of SPECS) {
    const r = mckays.get(s), name = r.group.name;
    const t = su2.affineType(r.A);
    assert.ok(t, name);
    assert.equal(t.label, s.type.normalize('NFC'), name);
    // 2 d_i = Σ_j A_ij d_j
    r.irreps.forEach((ri, i) => assert.equal(2 * ri.dim, r.irreps.reduce((a, rj, j) => a + r.A[i][j] * rj.dim, 0), name));
    // Σ d_i = h, the Coxeter number of the finite diagram
    assert.equal(r.irreps.reduce((a, x) => a + x.dim, 0), t.h, name);
    // bipartite ⇔ −1 ∈ G ⇔ |G| even
    const colour = r.irreps.map((x) => x.depth % 2);
    const bip = r.A.every((row, i) => row.every((x, j) => !x || colour[i] !== colour[j]));
    assert.equal(bip, s.order % 2 === 0, name);
    // V^{⊗k} has dimension 2^k, Sym^k V has dimension k + 1
    su2.tensorPowers(r.A, 10).forEach((mult, k) => assert.equal(mult.reduce((a, x, i) => a + x * r.irreps[i].dim, 0), 2 ** k));
    su2.symPowers(r.A, 40).forEach((mult, k) => {
      assert.equal(mult.reduce((a, x, i) => a + x * r.irreps[i].dim, 0), k + 1);
      assert.ok(mult.every((x) => x >= 0));
    });
    // D and E: deleting the trivial node leaves T_{p,q,r} and |G| = 4/(1/p + 1/q + 1/r − 1)
    if (s.family !== 'cyclic') {
      const [p, q, rr] = su2.finiteArms(r.A, 0);
      assert.equal(4 * p * q * rr, s.order * (q * rr + p * rr + p * q - p * q * rr), name);
    }
  }
  const e8 = byFamily('2I');
  const deg = e8.A.map((row) => row.reduce((a, b) => a + b, 0));
  assert.equal(e8.irreps[deg.indexOf(3)].dim, 6);
  assert.deepEqual(su2.finiteArms(e8.A, 0), [2, 3, 5]);
  // shapes that are not affine diagrams are rejected
  assert.equal(su2.affineType([[0, 1, 0], [1, 0, 1], [0, 1, 0]]), null);
});

test('T_{p,q,r}: det(2I − A) = qr + pr + pq − pqr, positive definite exactly when 1/p + 1/q + 1/r > 1', () => {
  for (let p = 2; p <= 8; p++)
    for (let q = p; q <= 8; q++)
      for (let r = q; r <= 9; r++) {
        const C = su2.cartan(su2.treeT(p, q, r));
        const D = q * r + p * r + p * q - p * q * r;
        assert.equal(su2.det(C), D, `T${p}${q}${r}`);
        // Sylvester: all leading principal minors positive
        const pd = C.every((_, k) => su2.det(C.slice(0, k + 1).map((row) => row.slice(0, k + 1))) > 0);
        assert.equal(pd, D > 0, `T${p}${q}${r}`);
      }
  assert.equal(su2.det(su2.cartan(su2.treeT(2, 3, 5))), 1);
  assert.equal(su2.det(su2.cartan(su2.treeT(2, 3, 4))), 2);
  assert.equal(su2.det(su2.cartan(su2.treeT(2, 3, 3))), 3);
  for (let n = 2; n <= 9; n++) assert.equal(su2.det(su2.cartan(su2.treeT(2, 2, n))), 4);
  assert.equal(su2.det(su2.cartan(su2.treeT(2, 3, 7))), -1);
  assert.equal(su2.det(su2.cartan(su2.treeT(3, 3, 4))), -3);
  // the McKay graph with its trivial node deleted is that tree, for every D and E group
  for (const s of SPECS) {
    if (s.family === 'cyclic') continue;
    const r = mckays.get(s);
    const [p, q, rr] = su2.finiteArms(r.A, 0);
    const sub = r.A.slice(1).map((row) => row.slice(1));
    assert.equal(su2.det(su2.cartan(sub)), q * rr + p * rr + p * q - p * q * rr, r.group.name);
    // the affine Cartan matrix itself is singular
    assert.equal(su2.det(su2.cartan(r.A)), 0, r.group.name);
  }
});

test('Molien series from the McKay graph: Klein invariants of degrees a, b, c with one relation in degree 2c', () => {
  const N = 90;
  for (const s of SPECS) {
    const r = mckays.get(s);
    const molien = su2.symPowers(r.A, N - 1).map((mult) => mult[0]);
    const [a, b, c] = su2.invariantDegrees(s);
    // (1 − t^{2c}) / ((1 − t^a)(1 − t^b)(1 − t^c)) as a power series
    const f = new Array(N).fill(0);
    f[0] = 1;
    if (2 * c < N) f[2 * c] = -1;
    for (const e of [a, b, c]) for (let i = e; i < N; i++) f[i] += f[i - e];
    assert.deepEqual(molien, f, r.group.name);
    assert.equal(a * b, 2 * s.order);
    assert.equal(a + b, c + 2);
  }
  // For 2I the only monomials of weighted degree 60 in x, y, z of weights 12, 20, 30 are x⁵, y³, z²
  const mono = [];
  for (let i = 0; 12 * i <= 60; i++) for (let j = 0; 12 * i + 20 * j <= 60; j++) if ((60 - 12 * i - 20 * j) % 30 === 0) mono.push([i, j, (60 - 12 * i - 20 * j) / 30]);
  assert.deepEqual(mono, [[0, 0, 2], [0, 3, 0], [5, 0, 0]]);
});

test('why restricting Sym^k cannot finish the job for 2T: complex-conjugate irreps always arrive together', () => {
  const r = byFamily('2T'), K = r.group.K;
  const conjOf = (i) => r.irreps.findIndex((x) => x.chi.every((v, k) => K.eq(v, K.conj(r.irreps[i].chi[k]))));
  const complex = r.irreps.map((x, i) => i).filter((i) => r.irreps[i].fs === 0);
  assert.equal(complex.length, 4);
  for (const mult of su2.symPowers(r.A, 60)) for (const i of complex) assert.equal(mult[i], mult[conjOf(i)]);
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
