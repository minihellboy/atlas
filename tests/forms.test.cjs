const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the differential forms lab demo: meshes, d∘d = 0, discrete
// Stokes, closed-but-not-exact dθ on the torus, the monopole's 2π
const buildDir = mkdtempSync(join(tmpdir(), 'forms-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/scenes/forms/dec.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/scenes', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'forms/dec.js'));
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
  for (const [k, forms] of Object.entries(m.FORMS_FOR)) {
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
