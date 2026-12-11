const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the Kakeya deep dive: exact Perron-tree areas, Córdoba's L²
// argument on real tube configurations, voxel volumes and stickiness in ℝ³,
// finite fields, minimal planar Kakeya sets (Faber; Blokhuis–Mazzocca), Dvir's
// interpolation step, the DKSS bound, and the Heisenberg set in F_{q²}³
// (Katz–Zahl, arXiv:1704.07210v3 §1.2.1).
const buildDir = mkdtempSync(join(tmpdir(), 'kakeya-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/deep/kakeya/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src/deep', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'kakeya/math.js'));

test('Perron trees: exact areas agree with a fine midpoint rule, obey the lemma, and decrease with depth', () => {
  // depth 1 is the halving lemma exactly: α² + 2(1 − α)²
  for (const a of [0.5, 0.7, 0.8, 0.95]) {
    const r = m.treeArea(m.perronTree(1, a)).area / m.TRIANGLE_AREA;
    assert.ok(Math.abs(r - (a * a + 2 * (1 - a) ** 2)) < 1e-12, `α = ${a}`);
  }
  assert.ok(Math.abs(m.treeArea(m.perronTree(0, 1)).area - m.TRIANGLE_AREA) < 1e-12);
  let prev = Infinity;
  for (let k = 0; k <= 9; k++) {
    const t = m.perronTree(k, m.autoAlpha(k));
    const exact = m.treeArea(t).area / m.TRIANGLE_AREA;
    const scan = m.treeAreaScan(t, 20000) / m.TRIANGLE_AREA;
    assert.ok(Math.abs(exact - scan) < 1e-6, `k = ${k}: ${exact} vs ${scan}`);
    assert.ok(exact <= m.treeBound(k, m.autoAlpha(k)) + 1e-12, `lemma bound at k = ${k}`);
    assert.ok(exact < prev, `area decreases at k = ${k}`);
    prev = exact;
  }
  assert.ok(prev < 0.21 && prev > 0.2); // about a fifth after nine halvings
  // sliding keeps every direction: each needle from an apex reaches the base inside its triangle
  const t = m.perronTree(6, m.autoAlpha(6));
  for (let s = 0; s < 500; s++) {
    const a = -m.HALF_BASE + (2 * m.HALF_BASE * (s + 0.5)) / 500, i = m.triangleOf(6, a);
    assert.ok(t.apex[i] + a >= t.x0[i] - 1e-12 && t.apex[i] + a <= t.x1[i] + 1e-12);
  }
});

test('tubes in the plane: overlaps lie under δ²/sin θ and Córdoba’s bound lies under the union', () => {
  for (const c of ['bush', 'random', 'perron']) {
    for (const delta of [1 / 16, 1 / 64]) {
      const T = m.tubes2(c, delta, 3);
      assert.equal(T.n, Math.floor(1 / delta));
      const P = m.pairIntersections(T);
      for (let i = 0; i < P.area.length; i++)
        assert.ok(P.area[i] <= (delta * delta) / Math.sin(Math.max(P.angle[i], 1e-9)) * (1 + 1e-4) + 1e-12);
      const R = m.rasterUnion(T, delta / 8);
      const C = m.cordoba(T, P);
      assert.ok(Math.abs(C.total - T.n * delta) < 1e-12);
      assert.ok(C.bound <= R.area * 1.02, `${c} δ = ${delta}: bound ${C.bound} vs union ${R.area}`);
      // the union is at most the sum of the parts, and at least the largest part
      assert.ok(R.area <= C.total * 1.03 && R.area >= delta * 0.9);
    }
  }
  // the bush has every tube through the centre; the Perron union shrinks as δ does
  const bush = m.rasterUnion(m.tubes2('bush', 1 / 64, 1), 1 / 512);
  assert.equal(bush.maxMult, 64);
  const big = m.rasterUnion(m.tubes2('perron', 1 / 16, 1), 1 / 96).area, small = m.rasterUnion(m.tubes2('perron', 1 / 256, 1), 1 / 1536).area;
  assert.ok(small < big * 0.85, `${small} vs ${big}`);
});

test('tubes in ℝ³: voxel volumes, the bush multiplicity, and covering numbers (sticky or not)', () => {
  const d = 1 / 32;
  const vol = {};
  for (const c of ['random', 'bush', 'hairbrush', 'product']) {
    const L = m.lines3(c, d, 2);
    const v = m.voxelUnion(L, d);
    vol[c] = v.volume;
    assert.ok(Math.abs(v.tubeVolume - (L.n * Math.PI * d * d) / 4) < 1e-12);
    assert.ok(v.volume <= v.tubeVolume * 1.15, `${c}: union below the sum`);
    if (c === 'bush') assert.equal(v.maxMult, L.n); // every tube through the centre voxel
  }
  assert.ok(vol.product < vol.hairbrush && vol.hairbrush < vol.random);
  // the product set shrinks with δ (a Kakeya set for its patch of directions)
  const p8 = m.voxelUnion(m.lines3('product', 1 / 8, 2), 1 / 8).volume, p32 = vol.product;
  assert.ok(p32 < p8 * 0.8);
  // a single tube: volume π δ²/4 up to pixel error
  const one = { n: 1, x: new Float64Array(1), y: new Float64Array(1), a: new Float64Array([0.3]), b: new Float64Array([-0.2]) };
  const v1 = m.voxelUnion(one, 1 / 32);
  assert.ok(Math.abs(v1.volume / v1.tubeVolume - 1) < 0.15);
  // covering numbers of the line sets at ρ = 1/8 and 1/32. Directions alone need about
  // (2·tan30°/ρ)² boxes; sticky sets (bush, product) need about that many, growing ×16 from
  // 1/8 to 1/32 (slope 2); random positions already need a box for most lines at 1/8
  const cover = (c, e) => m.lineCover3(m.lines3(c, 1 / 64, 2), 2 ** -e);
  const n = m.lines3('bush', 1 / 64, 2).n;
  for (const c of ['bush', 'product']) {
    assert.ok(cover(c, 3) < 2 * (2 * m.HALF_BASE * 8) ** 2, `${c} sticky at 1/8`);
    const ratio = cover(c, 5) / cover(c, 3);
    assert.ok(ratio > 10 && ratio < 20, `${c}: ×${ratio}`);
  }
  assert.ok(cover('random', 3) > 0.6 * n);
  assert.ok(cover('hairbrush', 3) > 5 * cover('bush', 3));
});

test('finite fields GF(q) for every prime power up to 49 satisfy the field axioms', () => {
  for (const q of [2, 3, 4, 5, 7, 8, 9, 11, 13, 16, 25, 27, 49]) {
    const F = m.gf(q);
    for (let a = 0; a < q; a++) {
      assert.equal(m.fadd(F, a, F.neg[a]), 0);
      if (a) assert.equal(m.fmul(F, a, F.inv[a]), 1);
      for (let b = 0; b < q; b++) {
        assert.equal(m.fadd(F, a, b), m.fadd(F, b, a));
        assert.equal(m.fmul(F, a, b), m.fmul(F, b, a));
        const c = (a * 7 + b * 3) % q;
        assert.equal(m.fmul(F, a, m.fadd(F, b, c)), m.fadd(F, m.fmul(F, a, b), m.fmul(F, a, c)));
        assert.equal(m.fmul(F, m.fmul(F, a, b), c), m.fmul(F, a, m.fmul(F, b, c)));
      }
    }
    // the characteristic: p·1 = 0, and Frobenius x ↦ x^p is additive
    let s = 0;
    for (let i = 0; i < F.p; i++) s = m.fadd(F, s, 1);
    assert.equal(s, 0);
    for (let a = 0; a < q; a++) for (let b = 0; b < q; b += 3) assert.equal(m.fpow(F, m.fadd(F, a, b), F.p), m.fadd(F, m.fpow(F, a, F.p), m.fpow(F, b, F.p)));
  }
});

test('minimal Kakeya sets in F_q²: Faber’s formula, the extremal examples, and exhaustive search for q ≤ 9', () => {
  for (const q of [2, 3, 4, 5, 7, 8, 9, 11, 13]) {
    const F = m.gf(q);
    // Faber: |K| = q(q+1)/2 + σ on random choices
    const r = m.rng(q);
    for (let s = 0; s < 20; s++) {
      const c = Array.from({ length: q + 1 }, () => Math.floor(r() * q));
      const K = m.planeKakeya(F, c);
      assert.equal(K.size, (q * (q + 1)) / 2 + K.sigma);
    }
    const ex = m.planeKakeya(F, m.conicKakeya(F));
    assert.equal(ex.size, m.planeMinimum(q), `example for q = ${q}`);
    const inK = Uint8Array.from(ex.mult, (v) => (v ? 1 : 0));
    assert.ok(m.isKakeya(F, 2, inK));
    if (q <= 9) {
      const res = m.minimalPlaneSearch(F, ex.sigma + 1);
      assert.equal(res.sigma, ex.sigma, `nothing smaller than the Blokhuis–Mazzocca value for q = ${q}`);
    }
  }
  // the formula itself: q(q+1)/2 + (q−1)/2 for odd q, q(q+1)/2 for even q
  assert.deepEqual([3, 5, 7, 9].map(m.planeMinimum), [7, 17, 31, 49]);
  assert.deepEqual([2, 4, 8].map(m.planeMinimum), [3, 10, 36]);
  // the bush has q² points
  const F5 = m.gf(5);
  assert.equal(m.bushKakeya(F5, 2).reduce((s, v) => s + v, 0), 25);
});

test('Dvir’s step 1: Kakeya sets have full-rank evaluation matrices; small sets have kernels of the predicted size', () => {
  for (const [q, n] of [[3, 2], [4, 2], [5, 2], [7, 2], [3, 3], [5, 3]]) {
    const F = m.gf(q);
    const sets = [m.bushKakeya(F, n)];
    if (q % 2) sets.push(m.dvirConstruction(F, n));
    if (n === 2) sets.push(Uint8Array.from(m.planeKakeya(F, m.conicKakeya(F)).mult, (v) => (v ? 1 : 0)));
    for (const inK of sets) {
      assert.ok(m.isKakeya(F, n, inK));
      const pts = [];
      inK.forEach((v, i) => v && pts.push(m.pointOf(q, n, i)));
      assert.ok(pts.length >= m.dvirBound(q, n));
      const I = m.interpolate(F, n, pts);
      assert.equal(I.mons.length, m.binom(q + n - 1, n));
      assert.equal(I.rank, I.mons.length, `q = ${q}, n = ${n}: full column rank`);
      assert.equal(I.basis.length, 0);
    }
  }
  // remove points from a minimal Kakeya set until it is smaller than C(q+1, 2)
  for (const q of [5, 7]) {
    const F = m.gf(q), r = m.rng(q * 13);
    const inK = Uint8Array.from(m.planeKakeya(F, m.conicKakeya(F)).mult, (v) => (v ? 1 : 0));
    let size = inK.reduce((s, v) => s + v, 0);
    while (size >= m.binom(q + 1, 2)) {
      const i = Math.floor(r() * q * q);
      if (inK[i]) { inK[i] = 0; size--; }
    }
    const pts = [];
    inK.forEach((v, i) => v && pts.push(m.pointOf(q, 2, i)));
    const I = m.interpolate(F, 2, pts);
    assert.equal(I.basis.length, I.mons.length - I.rank);
    assert.ok(I.basis.length >= I.mons.length - pts.length);
    for (const P of I.basis) {
      for (const p of pts) assert.equal(m.evalPoly(F, P, I.mons, p), 0);
      const d = m.degreeOf(P, I.mons), top = m.topPart(P, I.mons);
      assert.ok(d >= 1 && d <= q - 1);
      let intact = 0, zeros = 0;
      for (let s = 0; s <= q; s++) {
        const b = s === q ? [0, 1] : [1, s];
        const a = m.hasLineInDirection(F, 2, inK, b);
        const v = m.evalPoly(F, top, I.mons, b);
        if (v === 0) zeros++;
        if (a) {
          intact++;
          const coeffs = m.restrictToLine(F, P, I.mons, a, b);
          assert.ok(coeffs.every((c) => c === 0), 'P vanishes on every intact line');
          assert.equal(v, 0, 'so its top part vanishes on that direction');
        }
      }
      assert.ok(intact <= zeros && zeros <= d);
    }
  }
});

test('DKSS bound increases to qⁿ/(2 − 1/q)ⁿ; Dvir’s construction has about qⁿ/2ⁿ⁻¹ points', () => {
  for (const [q, n] of [[5, 2], [7, 3], [11, 4]]) {
    let prev = 0;
    for (let l = q; l <= 40 * q; l += q) {
      const b = m.dkssBound(q, n, l);
      assert.ok(b > prev);
      assert.ok(b <= m.dkssLimit(q, n) * (1 + 1e-9));
      prev = b;
    }
    assert.ok(prev > 0.97 * m.dkssLimit(q, n));
  }
  // in the plane Dvir’s bound is larger; from n = 4 the multiplicity bound wins
  assert.ok(m.dvirBound(101, 2) > m.dkssLimit(101, 2));
  assert.ok(m.dvirBound(101, 3) > m.dkssLimit(101, 3));
  assert.ok(m.dvirBound(1009, 4) < m.dkssLimit(1009, 4));
  for (const [q, n] of [[5, 2], [7, 2], [5, 3], [7, 3]]) {
    const size = m.dvirConstruction(m.gf(q), n).reduce((s, v) => s + v, 0);
    assert.ok(m.isKakeya(m.gf(q), n, m.dvirConstruction(m.gf(q), n)));
    assert.ok(size >= m.dvirBound(q, n) && size <= q ** n);
    // q·((q+1)/2)^(n−1) points on the lines with direction (b, 1), plus a smaller set in t = 0
    const main = q * ((q + 1) / 2) ** (n - 1);
    assert.ok(size >= main && size <= main + q ** (n - 1));
  }
  assert.equal(m.dvirConstruction(m.gf(5), 2).reduce((s, v) => s + v, 0), m.planeMinimum(5));
});

test('the Heisenberg set in F_{q²}³: q⁵ points, q⁴ + q³ lines, coplanar at every point, few directions', () => {
  for (const q of [2, 3, 4, 5]) {
    const H = m.heisenberg(q), s = m.heisenbergStats(H, true), Q = q * q;
    assert.equal(s.size, q ** 5);
    assert.equal(s.lines, q ** 4 + q ** 3);
    assert.ok(s.allInside);
    assert.deepEqual(s.linesPerPoint, [q + 1, q + 1]);
    assert.ok(s.coplanarEverywhere);
    assert.equal(s.directions, q ** 3 + q ** 2);
    assert.deepEqual(s.perDirection, [q, q]);
    assert.ok(s.formVanishes);
    assert.equal(s.maxInPlane, q + 1);
    assert.equal(s.allDirections, Q * Q + Q + 1);
    assert.ok(s.lines > s.allDirections); // as many lines as a Kakeya set needs
    // the per-point helper agrees, without enumeration
    const p = [...H.inH.keys()].find((i) => H.inH[i] && i > 7);
    const at = m.heisenbergAt(q, [p % Q, Math.floor(p / Q) % Q, Math.floor(p / (Q * Q))]);
    assert.ok(at.inside);
    assert.equal(at.dirs.length, q + 1);
    assert.equal(at.rank, 2);
  }
  // the two families are all the lines of H (brute force over every line of F_Q³)
  for (const q of [2, 3]) assert.equal(m.countLinesInH(m.heisenberg(q)), q ** 4 + q ** 3);
  // for q ≥ 7 the set is smaller than any Kakeya set in F_Q³ (Dvir), though it has more lines than there are directions
  const s7 = m.heisenbergStats(m.heisenberg(7), false);
  assert.ok(s7.size < m.dvirBound(49, 3));
});
