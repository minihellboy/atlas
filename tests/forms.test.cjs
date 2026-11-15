const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the differential forms lab (src/lab/forms/dec.ts): meshes,
// d∘d = 0, discrete Stokes, closed-but-not-exact dθ on the torus, the
// monopole's 2π; the genus-two surface, tree–cotree, the Hodge
// decomposition, drawn forms, Whitney fields, Poincaré–Hopf and the torus's
// conformal modulus
const buildDir = mkdtempSync(join(tmpdir(), 'forms-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/lab/forms/dec.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/lab/forms', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'dec.js'));
const meshes = (n) => ({ hill: m.orient(m.hill(n)), torus: m.orient(m.torus(n)), sphere: m.orient(m.sphere(n)) });

test('meshes are manifolds with the right Euler characteristic, and d∘d = 0', () => {
  for (const n of [6, 12, 20]) {
    const M = meshes(n);
    assert.equal(m.euler(M.hill), 1);
    assert.equal(m.euler(M.torus), 0);
    assert.equal(m.euler(M.sphere), 2);
    for (const k of ['torus', 'sphere']) assert.ok(M[k].edgeTris.every((f) => f.length === 2), `${k} closed`);
    for (const k in M) assert.ok(m.ddZero(M[k]));
    // Consistent orientation: each interior edge is traversed in opposite directions by its two faces
    for (const k in M) {
      const mesh = M[k];
      const sgn = mesh.edges.map(() => []);
      mesh.triEdges.forEach((es, t) => es.forEach((e, j) => sgn[e].push(mesh.triSigns[t][j])));
      sgn.forEach((s) => s.length === 2 && assert.equal(s[0] + s[1], 0, k));
    }
  }
});

test('discrete Stokes is exact, and the discrete flux approximates the continuous one', () => {
  // Forms with a smooth curl and no singularity on the region tested
  const SMOOTH = { hill: ['rotation', 'wavy'], torus: ['angle', 'mixed', 'wavy', 'rotation'], sphere: ['monopole', 'wavy', 'rotation'] };
  for (const [k, forms] of Object.entries(SMOOTH)) {
    const mesh = meshes(24)[k];
    for (const name of forms) {
      const f = m.FORMS[name];
      const a = m.cochain1(mesh, f), d = m.dOf(mesh, a);
      const centre = k === 'sphere' ? [0, 0, 1] : k === 'torus' ? [1.7, 0, 0.65] : [0.3, -0.2, 0.9];
      for (const r of [0.4, 0.9, 1.5]) {
        const s = m.stokes(mesh, f, a, d, m.region(mesh, centre, r));
        assert.ok(Math.abs(s.interior - s.circulation) < 1e-12, `${k}/${name} r=${r}`);
        assert.ok(Math.abs(s.interior - s.flux) < 0.02 * Math.max(1, Math.abs(s.flux)), `${k}/${name} r=${r}: ${s.interior} vs ${s.flux}`);
      }
    }
  }
});

test('dθ on the torus: closed, 2π around the hole, 0 through it', () => {
  const mesh = meshes(16).torus;
  const a = m.cochain1(mesh, m.FORMS.angle), d = m.dOf(mesh, a);
  assert.ok(d.every((x) => Math.abs(x) < 1e-12));
  const [lon, mer] = mesh.cycles;
  assert.ok(Math.abs(Math.abs(m.loopIntegral(mesh, a, lon.verts)) - 2 * Math.PI) < 1e-12);
  assert.ok(Math.abs(m.loopIntegral(mesh, a, mer.verts)) < 1e-12);
});

test('monopole: continuous flux 2π over the sphere, discrete total 0, the difference at the south pole', () => {
  const mesh = meshes(24).sphere;
  const f = m.FORMS.monopole;
  const a = m.cochain1(mesh, f), d = m.dOf(mesh, a);
  const all = mesh.tris.map((_, t) => t);
  const s = m.stokes(mesh, f, a, d, all);
  assert.equal(s.boundary.length, 0);
  assert.ok(Math.abs(s.interior) < 1e-10);
  // The inscribed polyhedron has slightly less area than the sphere
  assert.ok(Math.abs(s.flux - 2 * Math.PI) < 0.1);
  const southPole = mesh.pos.length - 1;
  const fan = all.filter((t) => mesh.tris[t].includes(southPole));
  const fanSum = fan.reduce((x, t) => x + d[t], 0);
  assert.ok(Math.abs(fanSum + 2 * Math.PI) < 0.05, `fan carries ≈ −2π: ${fanSum}`);
});

test('fundamental theorem: Σ df along a path = f(end) − f(start)', () => {
  const mesh = meshes(16).hill;
  const p = m.edgePath(mesh, 0, mesh.pos.length - 1);
  assert.ok(p.length > 2);
  let s = 0;
  for (let i = 0; i + 1 < p.length; i++) s += m.potential(mesh.pos[p[i + 1]]) - m.potential(mesh.pos[p[i]]);
  assert.ok(Math.abs(s - (m.potential(mesh.pos[p[p.length - 1]]) - m.potential(mesh.pos[0]))) < 1e-12);
});

// --- The lab's additions ----------------------------------------------------------------

const SURF = ['hill', 'sphere', 'torus', 'pretzel'];
const CHI = { hill: 1, sphere: 2, torus: 0, pretzel: -2 };
const B1 = { hill: 0, sphere: 0, torus: 2, pretzel: 4 };
const cache = {};
const mesh = (k, n = 12) => (cache[k + n] ??= m.surface(k, n));

test('genus two: a closed, consistently oriented manifold with χ = −2', () => {
  for (const n of [10, 14]) {
    const M = mesh('pretzel', n);
    assert.equal(m.euler(M), -2);
    assert.ok(M.edgeTris.every((f) => f.length === 2), 'closed');
    assert.ok(m.ddZero(M));
    const sgn = M.edges.map(() => []);
    M.triEdges.forEach((es, t) => es.forEach((e, j) => sgn[e].push(M.triSigns[t][j])));
    assert.ok(sgn.every((x) => x[0] + x[1] === 0), 'oriented');
    assert.ok(M.tris.every((_, t) => m.triArea(M, t) > 1e-6), 'no degenerate triangles');
  }
});

test('Gauss–Bonnet: Σ angle defect = 2πχ on every surface, before and after a shake', () => {
  for (const k of SURF) {
    const M = mesh(k);
    assert.ok(Math.abs(m.angleDefects(M).defect.reduce((a, b) => a + b, 0) - 2 * Math.PI * CHI[k]) < 1e-9, k);
    const shaken = { ...M, pos: M.pos.map((p, i) => p.map((x, j) => x + 0.03 * Math.sin(7 * i + 3 * j))) };
    assert.ok(Math.abs(m.angleDefects(shaken).defect.reduce((a, b) => a + b, 0) - 2 * Math.PI * CHI[k]) < 1e-9, `${k} shaken`);
  }
});

test('tree–cotree leaves 2g edges, whose dual loops are closed forms pairing unimodularly with the loops', () => {
  for (const k of SURF) {
    const M = mesh(k);
    const tc = m.treeCotree(M);
    const T = tc.tree.reduce((a, b) => a + b, 0), C = tc.cotree.reduce((a, b) => a + b, 0);
    assert.equal(T, M.pos.length - 1, `${k} tree`);
    assert.equal(tc.leftover.length, B1[k], `${k} b1`);
    assert.equal(T + C + tc.leftover.length, M.edges.length);
    for (const L of tc.loops) assert.equal(L[0], L[L.length - 1]);
    const forms = tc.dualLoops.map((fl) => {
      const w = new Float64Array(M.edges.length);
      m.addCrossings(M, w, fl);
      assert.ok(m.dOf(M, w).every((x) => x === 0), `${k}: a dual loop gives a closed form`);
      return w;
    });
    const P = tc.loops.map((L) => forms.map((w) => Math.round(m.loopIntegral(M, w, L))));
    // |det P| = 1
    const det = (A) => (A.length === 0 ? 1 : A[0].reduce((s, a, j) => s + (j % 2 ? -1 : 1) * a * det(A.slice(1).map((r) => r.filter((_, c) => c !== j))), 0));
    assert.equal(Math.abs(det(P)), 1, `${k}: ${JSON.stringify(P)}`);
  }
});

test('Hodge decomposition: orthogonal parts, closed and co-closed h, of dimension b₁', () => {
  for (const k of SURF) {
    const M = mesh(k);
    const s = m.stars(M, 'barycentric');
    assert.equal(s.negative, 0);
    const w = m.cochain1(M, m.FORMS.wavy);
    const h = m.hodge(M, s, w);
    assert.ok(h.overlap < 1e-9, `${k} overlap ${h.overlap}`);
    const e = h.energy;
    assert.ok(Math.abs(e.exact + e.coexact + e.harmonic - e.total) < 1e-9 * e.total, `${k} Pythagoras`);
    // h is closed (dh = 0) and co-closed (d₀ᵀ ⋆1 h = 0)
    assert.ok(Math.max(...m.dOf(M, h.harmonic).map(Math.abs)) < 1e-8, `${k} dh`);
    const co = new Float64Array(M.pos.length);
    M.edges.forEach(([a, b], i) => ((co[b] += s.s1[i] * h.harmonic[i]), (co[a] -= s.s1[i] * h.harmonic[i])));
    assert.ok(Math.max(...co.map(Math.abs)) < 1e-8, `${k} δh`);
    if (B1[k] === 0) assert.ok(e.harmonic < 1e-16 * e.total, `${k}: no harmonic part`);
    else assert.ok(e.harmonic > 1e-3 * e.total, `${k}: a harmonic part`);
  }
});

test('drawn loops: bounding on the sphere gives an exact form; around the tube, period ±1', () => {
  const S = mesh('sphere', 14);
  const nearest = (M, p) => M.tris.reduce((best, _, t) => (m.norm(m.sub(m.centroid(M, t), p)) < m.norm(m.sub(m.centroid(M, best), p)) ? t : best), 0);
  const drawLoop = (M, curve) => {
    let faces = [nearest(M, curve(0))];
    for (let i = 1; i <= 120; i++) {
      const t = nearest(M, curve(i / 120));
      if (t !== faces[faces.length - 1]) faces.push(...m.facePath(M, faces[faces.length - 1], t).slice(1));
    }
    if (faces[faces.length - 1] !== faces[0]) faces.push(...m.facePath(M, faces[faces.length - 1], faces[0]).slice(1));
    const w = new Float64Array(M.edges.length);
    m.addCrossings(M, w, faces);
    return w;
  };
  const r = Math.sqrt(1 - 0.35 ** 2);
  const ws = drawLoop(S, (t) => [r * Math.cos(2 * Math.PI * t), r * Math.sin(2 * Math.PI * t), 0.35]);
  assert.ok(m.dOf(S, ws).every((x) => x === 0));
  const hs = m.hodge(S, m.stars(S, 'barycentric'), ws);
  assert.ok(hs.energy.exact > (1 - 1e-9) * hs.energy.total, 'exact');
  const T = mesh('torus', 14);
  const wt = drawLoop(T, (t) => [(1.7 + 0.65 * Math.cos(2 * Math.PI * t)) * Math.cos(0.35), (1.7 + 0.65 * Math.cos(2 * Math.PI * t)) * Math.sin(0.35), 0.65 * Math.sin(2 * Math.PI * t)]);
  assert.ok(m.dOf(T, wt).every((x) => x === 0));
  const [lon, mer] = T.cycles;
  assert.equal(Math.abs(Math.round(m.loopIntegral(T, wt, lon.verts))), 1);
  const ht = m.hodge(T, m.stars(T, 'barycentric'), wt);
  assert.ok(Math.abs(Math.abs(m.loopIntegral(T, ht.harmonic, lon.verts)) - 1) < 1e-8, 'h keeps the period');
  assert.ok(Math.abs(m.loopIntegral(T, ht.harmonic, mer.verts)) < 1e-8);
});

test('Whitney sharp reproduces a constant field', () => {
  const M = m.orient(m.hill(6));
  const flat = { ...M, pos: M.pos.map(([x, y]) => [x, y, 0]) };
  const c = [0.7, -1.3, 0];
  const w = Float64Array.from(flat.edges, ([a, b]) => m.dot(c, m.sub(flat.pos[b], flat.pos[a])));
  const X = m.sharp(flat, w);
  for (let t = 0; t < flat.tris.length; t++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(X[3 * t + k] - c[k]) < 1e-12);
});

test('Poincaré–Hopf: indices sum to χ; harmonic fields have no zeros on the torus and two saddles on genus two', () => {
  for (const k of ['sphere', 'torus', 'pretzel']) {
    const M = mesh(k, 14);
    const s = m.stars(M, 'barycentric');
    const { defect } = m.angleDefects(M);
    const h = m.hodge(M, s, m.cochain1(M, m.FORMS.wavy));
    for (const part of ['exact', 'coexact'].concat(B1[k] ? ['harmonic'] : [])) {
      const idx = m.indices(M, m.sharp(M, h[part]), defect);
      assert.ok(idx.every((x) => !Number.isNaN(x)), `${k} ${part}: field nonzero near every vertex`);
      assert.equal(idx.reduce((a, b) => a + b, 0), CHI[k], `${k} ${part}`);
    }
    if (B1[k]) {
      const idx = Array.from(m.indices(M, m.sharp(M, h.harmonic), defect)).filter((x) => x);
      assert.deepEqual(idx, k === 'torus' ? [] : [-1, -1], `${k} harmonic zeros`);
    }
  }
});

test('the torus modulus: cotan converges to r/√(R² − r²), barycentric does not', () => {
  const target = m.torusModulus(1.7, 0.65);
  const c = m.torusEnergies(32, 1.7, 0.65, 'cotan'), b = m.torusEnergies(32, 1.7, 0.65, 'barycentric');
  assert.ok(Math.abs(c.eu - target) / target < 1e-3, `cotan ${c.eu}`);
  assert.ok(Math.abs(c.cross) < 1e-12);
  assert.ok(Math.abs(c.eu * c.ev - 1) < 3e-3);
  assert.ok(Math.abs(b.eu - target) / target > 0.1, `barycentric ${b.eu}`);
});

test('stacks: a closed form has layers without ends, crossing a loop period/Δ times; a generic form has ends', () => {
  const T = mesh('torus', 14);
  const a = m.cochain1(T, m.FORMS.angle);
  const st = m.stacks(T, a, () => (2 * Math.PI) / 24);
  assert.equal(st.ends, 0);
  assert.ok(st.segs.length > 0);
  // the longitude crosses 24 layers: count level crossings edge by edge along it
  const [lon] = T.cycles;
  let crossed = 0, x = 0;
  for (let i = 0; i + 1 < lon.verts.length; i++) {
    const y = x + m.loopIntegral(T, a, [lon.verts[i], lon.verts[i + 1]]);
    crossed += Math.floor(y / st.step + 1e-9) - Math.floor(x / st.step + 1e-9);
    x = y;
  }
  assert.equal(Math.abs(crossed), 24);
  assert.ok(m.stacks(T, m.cochain1(T, m.FORMS.wavy), (r) => r / 20).ends > 0);
});
