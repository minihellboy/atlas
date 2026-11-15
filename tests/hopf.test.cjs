const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the /lab/hopf/ page: the fibres are fibres, any two link once,
// horizontal lifts of loops close up to half the enclosed solid angle, and
// the projected tori over latitudes have R² − r² = 1
const buildDir = mkdtempSync(join(tmpdir(), 'hopf-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/lab/hopf/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--rootDir', 'src/lab/hopf', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'math.js'));

let seed = 2026;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const randomPoint = () => m.fromLatLon(Math.asin(2 * rand() - 1), 2 * Math.PI * rand());
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);

test('every point of a fibre maps to its base point', () => {
  for (let t = 0; t < 50; t++) {
    const p = randomPoint();
    const q0 = m.fiberStart(p);
    for (let k = 0; k < 12; k++) {
      const h = m.hopf(m.fiberPoint(q0, (2 * Math.PI * k) / 12));
      for (let c = 0; c < 3; c++) close(h[c], p[c], 1e-12, 'h(q0 e^kφ) = p');
    }
  }
  const s = m.hopf(m.fiberStart([0, 0, -1]));
  close(s[2], -1, 1e-12, 'south pole');
});

test('projected fibres are round circles, and any two link once', () => {
  for (let t = 0; t < 40; t++) {
    const p = randomPoint();
    const q = randomPoint();
    if (p[2] > 0.9 || q[2] > 0.9 || m.dot(p, q) > 0.995) continue;
    const A = m.fiberCurve(p, 256);
    const B = m.fiberCurve(q, 256);
    const c = m.circleThrough(A[0], A[85], A[170]);
    for (const a of A) close(m.norm(m.sub(a, c.center)), c.radius, 1e-9 * Math.max(1, c.radius), 'round');
    close(Math.abs(m.gaussLinking(A, B)), 1, 0.02, 'Gauss linking integral');
    const crossings = m.discCrossings(c, B);
    assert.equal(crossings.length, 1, 'B pierces the disc of A once');
  }
});

test('the lift of a loop is horizontal and closes up to half its area', () => {
  // latitude circles: area of the cap to the left (north) is 2π(1 − sin λ)
  for (const latDeg of [-70, -30, 0, 20, 60]) {
    const lat = (latDeg * Math.PI) / 180;
    const n = 4000;
    const loop = Array.from({ length: n }, (_, i) => m.fromLatLon(lat, (2 * Math.PI * i) / n));
    const lift = m.horizontalLift([...loop, loop[0]]);
    // horizontal: no component of q̄ q̇ along k
    for (let i = 1; i < lift.length; i += 97) {
      const v = m.qmul(m.qconj(lift[i - 1]), lift[i]);
      assert.ok(Math.abs(v[3]) < 1e-9, 'no motion along the fibre');
    }
    const area = m.signedArea(loop);
    // the cap on either side gives the same area mod 4π
    close(2 * m.wrap((area - 2 * Math.PI * (1 - Math.sin(lat))) / 2), 0, 1e-6, 'signed area mod 4π');
    const gap = m.liftGap(lift[0], lift[lift.length - 1]);
    close(m.wrap(gap - area / 2), 0, 2e-3, `γ = Ω/2 at ${latDeg}°`);
  }
  // the octant triangle encloses π/2
  const tri = [];
  const arc = (a, b) => { for (let i = 0; i < 1000; i++) { const t = (i / 1000) * Math.PI / 2; tri.push([a[0] * Math.cos(t) + b[0] * Math.sin(t), a[1] * Math.cos(t) + b[1] * Math.sin(t), a[2] * Math.cos(t) + b[2] * Math.sin(t)]); } };
  arc([1, 0, 0], [0, 1, 0]); arc([0, 1, 0], [0, 0, 1]); arc([0, 0, 1], [1, 0, 0]);
  close(m.signedArea(tri), Math.PI / 2, 1e-9, 'octant');
  const lift = m.horizontalLift([...tri, tri[0]]);
  close(m.wrap(m.liftGap(lift[0], lift[lift.length - 1]) - Math.PI / 4), 0, 1e-3, 'octant gap');
});

test('tori over latitudes: R² − r² = 1, and the torus points lie over the latitude', () => {
  for (const latDeg of [-80, -45, 0, 45, 80]) {
    const lat = (latDeg * Math.PI) / 180;
    const { eta, R, r } = m.torusOf(lat);
    close(R * R - r * r, 1, 1e-9, 'focal circle');
    for (let t = 0; t < 20; t++) {
      const q = m.torusPoint(eta, 2 * Math.PI * rand(), 2 * Math.PI * rand());
      close(m.hopf(q)[2], Math.sin(lat), 1e-12, 'height');
      const v = m.stereo(q);
      const rho = Math.hypot(v[0], v[1]);
      close(Math.hypot(rho - R, v[2]), r, 1e-9, 'on the torus of revolution');
    }
  }
});
