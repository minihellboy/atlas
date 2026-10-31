const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Exact checks for the Borsuk deep dive: planar diameter graphs on the
// Eisenstein lattice, the x ⊗ x embedding and the Frankl–Wilson polynomial
// method mod p, the record counts with BigInt, the G₂(4) graph from PG(2, 16),
// its clique number, the partition B₁ ⊔ B₂ ⊔ B₃ ⊔ C, the dimension drops
// 65 → 64 → 63, and the extra point of the 63-dimensional construction
const buildDir = mkdtempSync(join(tmpdir(), 'borsuk-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/borsuk/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'borsuk/math.js'));

test('planar sets: diameter graphs and their chromatic numbers', () => {
  const tri = [[0, 0], [6, 0], [6, 6]];
  const dt = m.diameterGraph(tri);
  assert.equal(dt.d2, 36);
  assert.equal(dt.edges.length, 3);
  assert.equal(m.chromatic(3, dt.edges).chi, 3, 'a simplex needs n + 1 pieces');
  const r = 5;
  const hex = [[r, 0], [r, r], [0, r], [-r, 0], [-r, -r], [0, -r]];
  const dh = m.diameterGraph(hex);
  assert.equal(dh.d2, 4 * r * r);
  assert.equal(dh.edges.length, 3);
  assert.equal(m.chromatic(6, dh.edges).chi, 2);
  const reu = m.reuleaux(7);
  const dr = m.diameterGraph(reu);
  assert.equal(dr.d2, 49, 'the Reuleaux triangle of width 7 has diameter 7');
  assert.equal(m.chromatic(reu.length, dr.edges).chi, 3);
  // Hopf–Pannwitz: a planar diameter graph has at most as many edges as points
  for (const pts of [tri, hex, reu, m.latticeDisk(30)]) assert.ok(m.diameterGraph(pts).edges.length <= pts.length);
});

test('Pál: a regular hexagon of width D covers the set; its three pieces have smaller diameter', () => {
  const sets = [m.reuleaux(7), m.latticeDisk(30), [[0, 0], [6, 0], [6, 6]], m.reuleaux(10)];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let s = 0; s < 20; s++) sets.push(Array.from({ length: 12 }, () => [Math.floor(rnd() * 14), Math.floor(rnd() * 14)]));
  for (const pts of sets) {
    const { d2 } = m.diameterGraph(pts);
    const cover = m.palCover(pts.map(m.ecart), Math.sqrt(d2));
    assert.ok(cover && cover.margin >= -1e-9);
    for (let k = 0; k < 3; k++) {
      const piece = pts.filter((_, i) => cover.piece[i] === k);
      for (const a of piece) for (const b of piece) assert.ok(m.enorm(a, b) < d2, 'each piece has smaller diameter, exactly');
    }
  }
});

test('the tetrahedral cut of the sphere: four pieces of squared diameter 2 + 2/√3 < 4', () => {
  const T = m.TETRA;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const d = T[i].reduce((s, x, k) => s + (x - T[j][k]) ** 2, 0);
    assert.ok(Math.abs(d - 8 / 3) < 1e-12);
  }
  // Voronoi cells of the four vertices of the dual tetrahedron −T (the radial
  // projections of the faces of T): sampled diameters reach 2 + 2/√3, never more
  const cells = [[], [], [], []];
  for (let k = 0; k < 4000; k++) {
    const z = 1 - (2 * (k + 0.5)) / 4000, r = Math.sqrt(1 - z * z), a = k * 2.399963229728653;
    const p = [r * Math.cos(a), r * Math.sin(a), z];
    let best = 0, bd = -Infinity;
    T.forEach((t, i) => { const d = -(t[0] * p[0] + t[1] * p[1] + t[2] * p[2]); if (d > bd) (bd = d, best = i); });
    cells[best].push(p);
  }
  for (const c of cells) {
    let mx = 0;
    for (const a of c) for (const b of c) mx = Math.max(mx, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
    assert.ok(mx <= m.TETRA_PIECE_D2 + 1e-9);
    assert.ok(mx > m.TETRA_PIECE_D2 - 0.25 && mx > 3, "sampled diameter approaches the bound and exceeds the edge 8/3");
    assert.ok(m.TETRA_PIECE_D2 < 4);
  }
});

test('x ⊗ x turns inner products into their squares', () => {
  const n = 12;
  const Q = m.cubeQ(n);
  assert.equal(Q.length, 1 << (n - 2));
  for (let s = 0; s < 200; s++) {
    const x = Q[(s * 37) % Q.length], y = Q[(s * 101 + 5) % Q.length];
    const vx = m.signs(n, x), vy = m.signs(n, y);
    const dot = vx.reduce((a, v, i) => a + v * vy[i], 0);
    assert.equal(dot, m.cubeDot(n, x, y));
    assert.equal(Math.abs(dot) % 4, 0, 'inner products in Q_n are multiples of 4');
    const tx = m.tensorSquare(vx), ty = m.tensorSquare(vy);
    // full n×n Frobenius inner product = n + 2·(off-diagonal half)
    const off = tx.reduce((a, v, i) => a + v * ty[i], 0);
    assert.equal(n + 2 * off, dot * dot);
    assert.equal(tx.length, (n * (n - 1)) / 2);
  }
});

test('Frankl–Wilson mod p: the polynomial bound is sharp for p = 3 and 5', () => {
  for (const [p, size] of [[3, 67], [5, 5036]]) {
    const n = 4 * p;
    const fam = m.extremalFamily(p);
    assert.equal(fam.length, size);
    assert.equal(BigInt(size), m.cubeCount(p).alpha);
    assert.equal(m.hasOrthogonalPair(n, fam), null);
  }
  // p = 3: every F_x is zero on the rest of the family and nonzero at x, and
  // the coefficient vectors over the 67 monomials have full rank mod 3
  const p = 3, n = 12;
  const fam = m.extremalFamily(p);
  const mons = m.monomials(n, p);
  assert.equal(mons.length, 67);
  const polys = fam.map((x) => m.fwPoly(n, p, x));
  for (const f of polys) for (const mono of f.keys()) assert.ok(m.popcount(mono) < p, 'degree < p after multilinear reduction');
  fam.forEach((x, i) => fam.forEach((y, j) => assert.equal(m.polyEval(n, polys[i], y, p) !== 0, i === j)));
  assert.equal(m.rankModP(polys.map((f) => mons.map((mo) => f.get(mo) ?? 0)), p), 67);
  // and the family is maximal: every other vector of Q_12 is orthogonal to a member
  const inFam = new Set(fam);
  for (const y of m.cubeQ(n)) if (!inFam.has(y)) assert.ok(fam.some((x) => m.cubeDot(n, x, y) === 0));
  // p = 2 fails: every inner product is ≡ 0 mod 2
  for (const y of m.cubeQ(8)) assert.equal(Math.abs(m.cubeDot(8, 0, y)) % 2, 0);
});

test('counting: the ±1 version first beats n + 1 at p = 11 (dimension 946)', () => {
  const rows = [3, 5, 7, 11, 13].map(m.cubeCount);
  assert.deepEqual(rows.map((r) => r.beats), [false, false, false, true, true]);
  const r11 = m.cubeCount(11);
  assert.equal(r11.dim, 946);
  assert.equal(r11.points, 1n << 42n);
  assert.equal(r11.pieces, 1650n);
  assert.equal(m.cubeCount(7).pieces, 169n);
  assert.equal(m.cubeCount(3).pieces, 16n);
});

test('Kahn–Kalai: dimension 1325 needs the corrected count', () => {
  const k = m.kkCount(13);
  assert.equal(k.m, 52);
  assert.equal(k.dim, 1325);
  assert.equal(k.cuts, m.binom(52, 26) / 2n);
  assert.equal(k.printed, 781n, 'the 1993 formula gives 781 < 1326');
  assert.equal(k.corrected, 1562n, 'the corrected one gives 1562: counterexamples for 1325 ≤ d ≤ 1560');
  assert.ok(Math.abs(m.KK_BASE - 1.2032) < 1e-4);
  assert.ok(m.isPrimePower(13) && m.isPrimePower(16) && !m.isPrimePower(12));
});

const g = m.g24();
const P = m.partition(g);

test('G₂(4) from PG(2, 16): 273 points, 65 isotropic, 416 triples, srg(416, 100, 36, 20)', () => {
  assert.equal(g.points.length, 273);
  assert.equal(g.isotropic.length, 65);
  assert.equal(g.nonisotropic.length, 208);
  assert.equal(g.n, 416);
  for (const s of g.iso15) assert.equal(s.length, 15);
  const s = m.srgCheck(g);
  assert.deepEqual(s.degrees, [100]);
  assert.equal(s.edges, 20800);
  assert.deepEqual(s.lambdas, [36]);
  assert.deepEqual(s.mus, [20]);
  const x = m.isoIntersections(g);
  assert.deepEqual(x.adjacent, { 3: 20800 });
  assert.deepEqual(x.non, { 2: 31200, 5: 34320 });
});

test('clique number 5, two ways', () => {
  const scan = m.newScan();
  m.scanTriangles(g, scan, 416);
  assert.equal(scan.triangles, (416 * 100 * 36) / 6);
  assert.deepEqual([...scan.commonSizes], [14]);
  assert.ok(scan.k5);
  assert.ok(!scan.k6);
  const all = [...Array(416).keys()];
  assert.equal(m.findClique(g, all, 6), null);
  assert.ok(m.findClique(g, all, 5));
  // The local graph of a triangle is the co-Heawood graph: 14 vertices, 4-regular, bipartite
  const v = m.vlist(m.row(g, 0))[0], w = m.vlist(m.vand(m.row(g, 0), m.row(g, v)))[0];
  const L = m.triangleLocal(g, 0, v, w);
  assert.equal(L.common.length, 14);
  assert.equal(L.edges.length, 28);
  assert.deepEqual([...new Set(L.degrees)], [4]);
  assert.ok(L.side);
});

test('the Euclidean representation: G = 96I + 24A − 6J has G² = 576G, rank 65', () => {
  const r = m.gramSquareCheck(g);
  assert.ok(r.ok);
  assert.equal(r.rank, 65);
  assert.equal(m.gramRankModP(g, [...Array(416).keys()]), 65);
  // distances: 2·90 − 2·18 = 144 on edges, 2·90 + 2·6 = 192 off edges
  assert.equal(2 * 90 - 2 * 18, 144);
  assert.equal(2 * 90 + 2 * 6, 192);
  assert.equal(Math.ceil(416 / 5), 84);
});

test('the partition B₁ ⊔ B₂ ⊔ B₃ ⊔ C is equitable with the published degrees', () => {
  assert.deepEqual(P.B.map((b) => b.length), [32, 32, 32]);
  assert.equal(P.C.length, 320);
  assert.ok(P.equitable);
  assert.deepEqual(P.quotient, [[20, 0, 0, 80], [0, 20, 0, 80], [0, 0, 20, 80], [8, 8, 8, 76]]);
});

test('Jenrich–Brouwer: B₁ ∪ C lies in the hyperplane ⟂ S₂ − S₃ (352 points, rank 64)', () => {
  const T = [...P.B[0], ...P.C];
  for (const x of T) assert.equal(m.dotSum(g, x, P.B[1]) - m.dotSum(g, x, P.B[2]), 0);
  const uu = m.sumSum(g, P.B[1], P.B[1]) - 2 * m.sumSum(g, P.B[1], P.B[2]) + m.sumSum(g, P.B[2], P.B[2]);
  assert.equal(uu, 64 * 576);
  assert.equal(m.gramRankModP(g, T), 64);
  assert.equal(Math.ceil(352 / 5), 71);
});

test('Grinsztajn: C lies in a 63-dimensional subspace, and the extra point fits', () => {
  const E = m.extraPoint(g, P);
  assert.deepEqual(E.SS, [[12288, -6144, -6144], [-6144, 12288, -6144], [-6144, -6144, 12288]]);
  // The Gram matrix of S₁, S₂, S₃ has eigenvalues 0, 18432, 18432: rank 2
  assert.equal(E.SS[0][0] + E.SS[0][1] + E.SS[0][2], 0);
  assert.equal(E.SS[0][0] - E.SS[0][1], 18432);
  assert.ok(E.cPerp);
  assert.ok(E.zPerp);
  assert.equal(m.rstr(E.zNorm), '78');
  assert.deepEqual([...E.zDots].sort(), ['-6', '18']);
  assert.equal(E.neighboursInC, 80);
  assert.equal(m.gramRankModP(g, P.C), 63);
  // C has no K6, and b together with its 80 neighbours in C has no K6 either
  assert.equal(m.findClique(g, P.C, 6), null);
  const b = E.b;
  const NbC = P.C.filter((c) => m.bitHas(g.adj, b, c));
  assert.equal(m.findClique(g, [b, ...NbC], 6), null);
  assert.equal(m.findClique(g, NbC, 5), null, 'consistency check from the repository script');
});

test('the extra point in Q(√222): t = (√222 − 1)/13 puts p exactly at the diameter', () => {
  const t = m.T_STAR;
  // 78t² + 12t = 102
  assert.ok(m.qeq(m.qadd(m.qscale(m.qmul(t, t), m.rat(78)), m.qscale(t, m.rat(12))), m.qs(m.rat(102))));
  assert.ok(m.qeq(m.farDist(t), m.qs(m.rat(192))));
  assert.equal(m.qsign(m.qsub(m.nearDist(t), m.qs(m.rat(192)))), -1);
  assert.equal(m.qsign(t), 1);
  // p is not one of the x_c: 78t² ≠ 90
  assert.ok(!m.qeq(m.qscale(m.qmul(t, t), m.rat(78)), m.qs(m.rat(90))));
  assert.ok(Math.abs(m.qnum(t) - 1.0692049558) < 1e-9);
  // No rational t works: 78t² + 12t − 102 has discriminant 144·222, not a square
  assert.ok(!Number.isInteger(Math.sqrt(222)));
  assert.equal(Math.ceil(321 / 5), 65);
});

test('C splits into 64 five-cliques (Jenrich), so 320 points need exactly 64 pieces and X needs exactly 65', () => {
  const J = m.jenrichCliques(g, P.C);
  assert.equal(J.length, 64);
  assert.equal(new Set(J.flat()).size, 320);
  for (const c of J) for (const a of c) for (const b of c) if (a !== b) assert.ok(m.bitHas(g.adj, a, b));
});

test('record table is ordered and ends at 63 (finite) and 9 (claimed, infinite)', () => {
  const dims = m.RECORDS.filter((r) => !r.claim).map((r) => r.dim);
  assert.deepEqual(dims, [1325, 946, 561, 560, 323, 321, 298, 65, 64, 63]);
  for (let i = 1; i < dims.length; i++) assert.ok(dims[i] < dims[i - 1]);
});
