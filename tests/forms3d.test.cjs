const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the 3D discrete exterior calculus lab demo: Kuhn meshes of the
// cube, T³ and a cube with a tunnel; d∘d = 0 and Betti numbers in exact
// arithmetic; exact divergence, Stokes and gradient theorems; sampling
// commutes with d; the Hodge decomposition and the harmonic count
const buildDir = mkdtempSync(join(tmpdir(), 'forms3d-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/scenes/forms3d/dec3.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/scenes', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'forms3d/dec3.js'));
const BETTI = { cube: [1, 0, 0, 0], torus: [1, 3, 3, 1], tunnel: [1, 1, 0, 0] };
const CHI = { cube: 1, torus: 0, tunnel: 0 };

test('counts, Euler characteristic and d∘d = 0 on integer incidences', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    const T3 = m.build('torus', n);
    // Per vertex of T³: 7 edge types (nonempty S), 12 face types (S ⊊ T), 6 tetrahedra (flags)
    assert.deepEqual(m.counts(T3), [n ** 3, 7 * n ** 3, 12 * n ** 3, 6 * n ** 3]);
    const C = m.build('cube', n);
    assert.deepEqual(m.counts(C).slice(0, 1), [(n + 1) ** 3]);
    assert.equal(m.counts(C)[3], 6 * n ** 3);
    for (const c of n >= 3 ? [T3, C, m.build('tunnel', n)] : [T3, C]) {
      assert.equal(m.euler(c), CHI[c.kind], `${c.kind} n=${n}`);
      assert.ok(m.ddZero(c, 0), 'd₁d₀ = 0');
      assert.ok(m.ddZero(c, 1), 'd₂d₁ = 0');
      // A pure 3-manifold with boundary: every face lies in 1 or 2 tetrahedra
      assert.ok(c.faceTets.every((ts) => ts.length === 1 || ts.length === 2));
      if (c.kind === 'torus') assert.ok(c.faceTets.every((ts) => ts.length === 2), 'T³ is closed');
    }
  }
});

test('consistent orientation: the two tetrahedra on an interior face induce opposite orientations', () => {
  for (const kind of ['cube', 'torus', 'tunnel']) {
    const c = m.build(kind, 4);
    c.faceTets.forEach((ts, f) => {
      if (ts.length !== 2) return;
      const s = ts.map((t) => c.tets[t].o * m.T_SIGNS[c.tets[t].f.indexOf(f)]);
      assert.equal(s[0] + s[1], 0);
    });
    // and the stored orientation sign is the sign of the determinant
    c.tets.forEach((t, i) => {
      const p = m.tetPts(c, i);
      assert.equal(Math.sign(m.dot(m.sub(p[1], p[0]), m.cross(m.sub(p[2], p[0]), m.sub(p[3], p[0])))), t.o);
    });
  }
});

test('Betti numbers from exact ranks over ℚ', () => {
  for (const [kind, ns] of [['cube', [1, 2, 3, 4]], ['torus', [1, 2, 3, 4]], ['tunnel', [3, 4, 5, 6]]]) {
    for (const n of ns) {
      const c = m.build(kind, n);
      const h = m.homology(c);
      assert.deepEqual(h.betti, BETTI[kind], `${kind} n=${n}`);
      // Euler–Poincaré as a consistency check on the ranks
      assert.equal(h.betti[0] - h.betti[1] + h.betti[2] - h.betti[3], m.euler(c));
    }
  }
});

test('rankQ is exact on matrices whose rank differs over ℚ and over 𝔽₂', () => {
  // [[1,1],[1,−1]] has rank 2 over ℚ, rank 1 mod 2; [[2,4],[1,2]] has rank 1
  assert.equal(m.rankQ({ rows: 2, cols: 2, idx: [[0, 1], [0, 1]], val: [[1, 1], [1, -1]] }), 2);
  assert.equal(m.rankQ({ rows: 2, cols: 2, idx: [[0, 1], [0, 1]], val: [[2, 4], [1, 2]] }), 1);
  // A 3×3 with a dependency: r₃ = 2r₁ − 3r₂
  assert.equal(m.rankQ({ rows: 3, cols: 3, idx: [[0, 1, 2], [0, 1, 2], [0, 1, 2]], val: [[1, 2, 3], [4, 5, 6], [-10, -11, -12]] }), 2);
});

test('quadrature rules are exact: sampling commutes with d (Stokes on every simplex)', () => {
  for (const kind of ['cube', 'torus', 'tunnel']) {
    const c = m.build(kind, 3);
    for (const s of m.SOURCES) {
      if (!s.meshes.includes(kind) || !s.poly || s.deg === 3) continue;
      assert.equal(m.commutes(c, s), true, `${kind}/${s.id}`);
    }
  }
  // The rotation's curl sampled as fluxes equals d₁ of its sampled edge integrals
  const c = m.build('cube', 4);
  const A = m.SOURCES.find((s) => s.id === 'rotation').sample(c);
  const B = m.SOURCES.find((s) => s.id === 'curlrot').sample(c);
  assert.ok(m.d(c, A).q.every((x, i) => m.qeq(x, B.q[i])));
  // The density equals d₂ of the sampled source field
  const F = m.SOURCES.find((s) => s.id === 'source').sample(c);
  const rho = m.SOURCES.find((s) => s.id === 'density').sample(c);
  assert.ok(m.d(c, F).q.every((x, i) => m.qeq(x, rho.q[i])));
});

test('quadrature exactness, monomial by monomial: d R₁ A = R₂ curl A and d R₂ F = R₃ div F for all degree ≤ 3', () => {
  const c = m.build('cube', 2);
  const X = m.P.v(0), Y = m.P.v(1), Z = m.P.v(2);
  const monos = [];
  for (let a = 0; a <= 3; a++) for (let b = 0; a + b <= 3; b++) for (let k = 0; a + b + k <= 3; k++) {
    let p = m.P.c(1);
    for (let i = 0; i < a; i++) p = m.P.mul(p, X);
    for (let i = 0; i < b; i++) p = m.P.mul(p, Y);
    for (let i = 0; i < k; i++) p = m.P.mul(p, Z);
    monos.push(p);
  }
  assert.equal(monos.length, 20);
  const zero = m.P.c(0);
  for (const p of monos) for (const ax of [0, 1, 2]) {
    const F = [0, 1, 2].map((i) => (i === ax ? p : zero));
    const B = m.R2(c, m.curl(F)).q, rho = m.R3(c, m.div(F)).q;
    assert.ok(m.d(c, m.R1(c, F)).q.every((x, i) => m.qeq(x, B[i])), 'Simpson on edges, 7-point rule on faces');
    assert.ok(m.d(c, m.R2(c, F)).q.every((x, i) => m.qeq(x, rho[i])), '7-point rule on faces, 10-point rule in tets');
  }
});

test('exact divergence theorem on balls of tetrahedra', () => {
  for (const kind of ['cube', 'torus', 'tunnel']) {
    const c = m.build(kind, 4);
    const F = m.SOURCES.find((s) => s.id === 'source').sample(c);
    for (const [centre, r] of [[[0, 0, 0], 0.5], [[0.2, -0.3, 0.1], 0.9], [[0, 0, 0], 5]]) {
      const D = m.divergence(c, F, m.ball(c, centre, r));
      assert.ok(m.qeq(D.interior.q, D.flux.q), `${kind} r=${r}: ${m.qstr(D.interior.q)} vs ${m.qstr(D.flux.q)}`);
    }
    // Whole closed T³: no boundary, total divergence exactly 0
    if (kind === 'torus') {
      const D = m.divergence(c, F, c.tets.map((_, t) => t));
      assert.equal(D.boundary.length, 0);
      assert.ok(m.qzero(D.interior.q));
    }
  }
  // On the cube, the whole-box flux of F = (s(x), s(y), s(z)) is 0 because s(±1) = 0, and the
  // integral of div F = 3 − 3r² over [−1, 1]³ is 24 − 3·3·(2·2·2/3) = 0 as well
  const c = m.build('cube', 3);
  const F = m.SOURCES.find((s) => s.id === 'source').sample(c);
  const D = m.divergence(c, F, c.tets.map((_, t) => t));
  assert.ok(m.qzero(D.interior.q) && m.qzero(D.flux.q));
  // A ball around the centre has net positive outflow
  const D2 = m.divergence(c, F, m.ball(c, [0, 0, 0], 0.6));
  assert.ok(D2.interior.x > 0);
});

test('exact Stokes on planar patches, and closed surfaces have no boundary', () => {
  for (const kind of ['cube', 'torus', 'tunnel']) {
    const c = m.build(kind, 4);
    const A = m.SOURCES.find((s) => s.id === 'rotation').sample(c);
    for (const axis of [0, 1, 2])
      for (const r of [0.3, 0.8, 1.4]) {
        const S = m.stokesPatch(c, A, m.patch(c, axis, 1, [0.1, -0.2, 0.05], r));
        assert.ok(m.qeq(S.interior.q, S.circulation.q), `${kind} axis ${axis} r=${r}`);
      }
    // The circulation of the swirl around a horizontal disc is positive (anticlockwise seen from +z)
    if (kind !== 'tunnel') {
      const S = m.stokesPatch(c, A, m.patch(c, 2, 2, [0, 0, 0], 0.7));
      assert.ok(S.circulation.x > 0 && S.boundary.length > 0);
    }
  }
  // On T³ a whole horizontal layer is a closed 2-torus: no boundary edges
  const c = m.build('torus', 4);
  const A = m.SOURCES.find((s) => s.id === 'rotation').sample(c);
  const S = m.stokesPatch(c, A, m.patch(c, 2, 1, [0, 0, 0], 99));
  assert.equal(S.boundary.length, 0);
  assert.equal(S.faces.length, 2 * 16);
});

test('fundamental theorem for grad along edge paths, exactly; loops detect H¹', () => {
  const c = m.build('cube', 4);
  const f = m.SOURCES.find((s) => s.id === 'bump').sample(c);
  const df = m.d(c, f);
  const a = m.nearestVertex(c, [-1, -1, -1]), b = m.nearestVertex(c, [0.5, 1, 0]);
  const path = m.edgePath(c, a, b);
  assert.ok(path.length >= 4);
  const verts = m.pathVerts(c, a, path);
  assert.equal(verts[verts.length - 1], b);
  assert.ok(m.qeq(m.pathSum(df, path).q, m.qsub(f.q[b], f.q[a])));
  // On T³: the gradient has zero period on every loop, dz has period 2 on the z-loop
  const t = m.build('torus', 4);
  const loops = m.cycles(t);
  const dft = m.d(t, m.SOURCES.find((s) => s.id === 'bump').sample(t));
  const dz = m.SOURCES.find((s) => s.id === 'dz').sample(t);
  for (const L of loops) assert.ok(m.qzero(m.pathSum(dft, L.steps).q));
  assert.deepEqual(loops.map((L) => m.qstr(m.pathSum(dz, L.steps).q)), ['0', '0', '2']);
  // On the tunnel: the cut cocycle is closed, has period 1 around the hole, and is not exact
  const u = m.build('tunnel', 6);
  const cut = m.tunnelCut(u);
  assert.ok(m.d(u, cut).q.every(m.qzero));
  for (const level of [0, 3, 6]) assert.equal(m.qstr(m.pathSum(cut, m.cycles(u, level)[0].steps).q), '1');
});

test('Whitney interpolation reproduces constant fields', () => {
  const c = m.build('torus', 3);
  const G = [0.3, -1.2, 0.7];
  const w1 = Float64Array.from(c.edges, (_, e) => { const [p, q] = m.edgePts(c, e); return m.dot(G, m.sub(q, p)); });
  const w2 = Float64Array.from(c.faces, (_, f) => m.dot(G, m.areaVec(c, f)));
  for (let t = 0; t < c.tets.length; t += 7) {
    const u1 = m.whitney1(c, t, w1), u2 = m.whitney2(c, t, w2);
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(u1[k] - G[k]) < 1e-12);
      assert.ok(Math.abs(u2[k] - G[k]) < 1e-12);
    }
  }
});

test('monopole: d₂B = 4π in one tetrahedron; d₁ of the Dirac potential differs from B by 4π on the string', () => {
  const c = m.build('cube', 4);
  const B = m.monopoleFlux(c);
  const dB = m.d(c, B);
  const big = [...dB.x].map((v, t) => [v * c.tets[t].o, t]).filter(([v]) => Math.abs(v) > 1e-9);
  assert.equal(big.length, 1);
  assert.ok(Math.abs(big[0][0] - 4 * Math.PI) < 1e-9);
  const A = m.diracPotential(c);
  const dA = m.d(c, A);
  const string = new Map(m.diracStringFaces(c).map(({ face, sign }) => [face, sign]));
  assert.equal(string.size > 0, true);
  c.faces.forEach((_, f) => {
    const expect = B.x[f] + 4 * Math.PI * (string.get(f) ?? 0);
    assert.ok(Math.abs(dA.x[f] - expect) < 1e-9, `face ${f}: ${dA.x[f]} vs ${expect}`);
  });
});

test('circumcentric dual is degenerate on the Kuhn mesh; barycentric stars are positive', () => {
  for (const n of [2, 3]) {
    const c = m.build('torus', n);
    const z = m.circumDegeneracy(c);
    assert.ok(z.verified, 'circumcentre = midpoint of the first-to-last edge');
    // 4 of the 7 edge types (face and body diagonals), 6 of the 12 face types (inside a cube)
    assert.equal(z.zeroEdges, 4 * n ** 3);
    assert.equal(z.zeroFaces, 6 * n ** 3);
    const st = m.barycentricStars(c);
    for (const s of st.s) assert.ok(s.every((v) => v > 0));
    // ⋆₀ sums to the volume 8
    assert.ok(Math.abs(st.s[0].reduce((a, b) => a + b, 0) - 8) < 1e-12);
  }
});

test('Hodge decomposition: residuals, and harmonic count = Betti number', () => {
  for (const [kind, n] of [['torus', 3], ['tunnel', 4], ['cube', 3]]) {
    const c = m.build(kind, n);
    const st = m.barycentricStars(c);
    const h = m.homology(c);
    for (const k of [1, 2]) {
      const basis = m.harmonicBasis(c, st, k);
      assert.equal(basis.length, h.betti[k], `${kind}: one representative per Betti number`);
      if (basis.length) assert.ok(m.gram(basis.map((b) => b.h), st.s[k]).det > 1e-6, 'independent');
      // A pseudo-random cochain: its harmonic part lies in the span of the basis
      let seed = 12345;
      const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5;
      const w = { deg: k, x: Float64Array.from({ length: m.size(c, k) }, rnd) };
      const H = m.hodge(c, st, w);
      assert.ok(H.residuals.reconstruct < 1e-12);
      assert.ok(H.residuals.dh < 1e-8, `${kind} k=${k} dh ${H.residuals.dh}`);
      assert.ok(H.residuals.deltah < 1e-8, `${kind} k=${k} δh ${H.residuals.deltah}`);
      assert.ok(H.residuals.orth < 1e-8, `${kind} k=${k} orth ${H.residuals.orth}`);
      // Remove the span of the basis from h (⋆-orthogonal projection): nothing is left
      const S = st.s[k];
      const hs = basis.map((b) => b.h);
      let rest = Float64Array.from(H.harmonic);
      if (hs.length) {
        const { G } = m.gram(hs, S);
        const rhs = hs.map((b) => m.inner(b, rest, S));
        // solve G y = rhs (small)
        const N = hs.length, M = G.map((r, i) => [...r, rhs[i]]);
        for (let i = 0; i < N; i++) for (let r = 0; r < N; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let s = i; s <= N; s++) M[r][s] -= f * M[i][s]; }
        const y = M.map((r, i) => r[N] / r[i]);
        rest = rest.map((v, j) => v - hs.reduce((s, b, i) => s + y[i] * b[j], 0));
      }
      const sizeH = Math.sqrt(m.inner(H.harmonic, H.harmonic, S));
      const left = Math.sqrt(m.inner(rest, rest, S));
      assert.ok(left < 1e-8 * Math.max(1, sizeH), `${kind} k=${k}: ${left} left of ${sizeH}`);
      if (h.betti[k] === 0) assert.ok(sizeH < 1e-8, `${kind} k=${k}: no harmonic part`);
    }
  }
});

test('on T³ the harmonic 1-forms are the constant cochains dx, dy, dz exactly (up to rounding)', () => {
  const c = m.build('torus', 4);
  const st = m.barycentricStars(c);
  for (const b of m.harmonicBasis(c, st, 1)) assert.ok(m.maxAbs(b.h.map((v, i) => v - b.rep.x[i])) < 1e-12);
  // and, for this star, so are the constant 2-cochains dy∧dz, dz∧dx, dx∧dy
  for (const b of m.harmonicBasis(c, st, 2)) assert.ok(m.maxAbs(b.h.map((v, i) => v - b.rep.x[i])) < 1e-10, b.name);
  // Harmonic 2-forms keep the periods of their classes: flux 4 through the matching coordinate 2-torus
  for (const [a, b] of m.harmonicBasis(c, st, 2).entries()) {
    const faces = m.patch(c, a, 1, [0, 0, 0], 99);
    const flux = faces.reduce((s, { i, s: sg }) => s + sg * b.h[i], 0);
    assert.ok(Math.abs(flux - 4) < 1e-9, `${b.name}: ${flux}`);
  }
});
