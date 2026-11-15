const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

// Checks for the slerp lab page: quaternion algebra, the double cover, the
// interpolation methods and their angular velocities, Euler angles and squad
const buildDir = mkdtempSync(join(tmpdir(), 'slerp-'));
after(() => rmSync(buildDir, { recursive: true, force: true }));
execFileSync(resolve('node_modules/.bin/tsc'), [
  '--ignoreConfig', 'src/lab/slerp/math.ts', '--module', 'commonjs', '--target', 'es2022',
  '--skipLibCheck', '--strict', '--rootDir', 'src/lab', '--outDir', buildDir,
]);
const m = require(join(buildDir, 'slerp/math.js'));
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
const closeV = (a, b, tol = 1e-9) => a.forEach((x, i) => close(x, b[i], tol));
const pairs = Array.from({ length: 12 }, (_, i) => [m.randomUnit(i + 1), m.randomUnit(i + 101)]);

test('quaternions: unit norm, associativity, and v ↦ q v q̄ is a rotation that q and −q share', () => {
  for (const [a, b] of pairs) {
    close(m.norm(a), 1);
    close(m.norm(m.mul(a, b)), 1);
    closeV(m.mul(m.mul(a, b), a), m.mul(a, m.mul(b, a)));
    const v = [0.3, -1.2, 0.7], w = [1.1, 0.4, -0.2];
    const rv = m.rotate(a, v), rw = m.rotate(a, w);
    close(rv[0] * rw[0] + rv[1] * rw[1] + rv[2] * rw[2], v[0] * w[0] + v[1] * w[1] + v[2] * w[2]); // preserves inner products
    closeV(m.rotate(m.neg(a), v), rv);
    closeV(m.rotate(m.mul(a, b), v), m.rotate(a, m.rotate(b, v))); // composition
  }
  // a rotation by θ is the quaternion at half the angle; a full turn is −1
  closeV(m.fromAxisAngle([0, 0, 1], 2 * Math.PI), [-1, 0, 0, 0], 1e-12);
  closeV(m.rotate(m.fromAxisAngle([0, 0, 1], Math.PI / 2), [1, 0, 0]), [0, 1, 0], 1e-12);
});

test('exp and log are inverse, and the rotation vector has length the rotation angle', () => {
  for (const [a] of pairs) {
    closeV(m.exp(m.log(a)), a, 1e-9);
    const v = m.rotationVector(a);
    close(Math.hypot(...v), m.rotationAngle(m.ONE, a), 1e-9);
    assert.ok(Math.hypot(...v) <= Math.PI + 1e-12);
    closeV(m.rotationVector(m.neg(a)), v, 1e-9);
  }
});

test('slerp: endpoints, unit length, constant angular speed about one fixed axis', () => {
  for (const [a, b0] of pairs) {
    const b = m.nearer(a, b0);
    closeV(m.slerp(a, b, 0), a);
    closeV(m.slerp(a, b, 1), b);
    const path = (t) => m.slerp(a, b, t);
    const w0 = m.angularVelocity(path, 0.5);
    for (const t of [0.1, 0.3, 0.7, 0.9]) {
      close(m.norm(path(t)), 1);
      closeV(m.angularVelocity(path, t), w0, 1e-6); // same axis, same speed
    }
    close(Math.hypot(...w0), m.rotationAngle(a, b), 1e-6); // total angle in unit time
    // the same as a ↦ a·exp(t·log(a⁻¹b)) and as exp(t·log(b a⁻¹))·a
    closeV(m.slerp(a, b, 0.37), m.mul(a, m.exp(m.log(m.mul(m.conj(a), b)).map((x) => 0.37 * x))), 1e-9);
    closeV(m.slerp(a, b, 0.37), m.mul(m.exp(m.log(m.mul(b, m.conj(a))).map((x) => 0.37 * x)), a), 1e-9);
  }
});

test('nlerp traces the same arc at a different speed; plain lerp dips to cos(Ω/2)', () => {
  for (const [a, b0] of pairs) {
    const b = m.nearer(a, b0);
    const omega = Math.acos(m.dot(a, b));
    for (const t of [0.2, 0.5, 0.8]) {
      // nlerp(t) is the slerp point at fraction nlerpAngle/Ω
      closeV(m.nlerp(a, b, t), m.slerp(a, b, m.nlerpAngle(omega, t) / omega), 1e-9);
    }
    close(m.nlerpAngle(omega, 0.5), omega / 2); // symmetric
    close(m.norm(m.lerp(a, b, 0.5)), Math.cos(omega / 2));
    // speed at the middle over speed at the ends is 1/cos²(Ω/2)
    const path = (t) => m.nlerp(a, b, t);
    const mid = Math.hypot(...m.angularVelocity(path, 0.5)), end = Math.hypot(...m.angularVelocity(path, 1e-3));
    close(mid / end, 1 / Math.cos(omega / 2) ** 2, 2e-2);
  }
});

test('short way: nearer() never turns more than 180°, and the long way is the complement', () => {
  for (const [a, b] of pairs) {
    const near = m.nearer(a, b), far = m.neg(near);
    assert.ok(m.dot(a, near) >= 0);
    const short = 2 * Math.acos(m.dot(a, near)), long = 2 * Math.acos(m.dot(a, far));
    assert.ok(short <= Math.PI + 1e-12);
    close(short + long, 2 * Math.PI);
    closeV(m.rotate(near, [1, 2, 3]), m.rotate(far, [1, 2, 3])); // same end pose either way
  }
});

test('Euler angles: round trip, and their interpolation is not a single rotation', () => {
  for (const [a] of pairs) {
    const back = m.fromEuler(m.toEuler(a));
    close(Math.abs(m.dot(a, back)), 1, 1e-9);
  }
  const { a, b } = m.PAIRS[1];
  closeV(m.rotate(m.eulerLerp(a, b, 1), [1, 0, 0]), m.rotate(b, [1, 0, 0]), 1e-9);
  const path = (t) => m.eulerLerp(a, b, t);
  const w1 = m.angularVelocity(path, 0.2), w2 = m.angularVelocity(path, 0.8);
  const cos = (w1[0] * w2[0] + w1[1] * w2[1] + w1[2] * w2[2]) / (Math.hypot(...w1) * Math.hypot(...w2));
  assert.ok(cos < 0.999, 'the axis of rotation moves');
});

test('squad passes through the keyframes with continuous angular velocity; piecewise slerp has a corner', () => {
  const keys = m.alignSigns([m.randomUnit(3), m.randomUnit(8), m.randomUnit(21), m.randomUnit(34)]);
  const squad = m.squadPath(keys), piecewise = m.slerpPath(keys);
  keys.forEach((q, i) => closeV(squad(i), q, 1e-9));
  for (const i of [1, 2]) {
    const h = 1e-3;
    const before = m.angularVelocity(squad, i - 2 * h, h), after = m.angularVelocity(squad, i + 2 * h, h);
    assert.ok(Math.hypot(before[0] - after[0], before[1] - after[1], before[2] - after[2]) < 0.05 * Math.hypot(...before), 'squad is C¹ at a keyframe');
    const b2 = m.angularVelocity(piecewise, i - 2 * h, h), a2 = m.angularVelocity(piecewise, i + 2 * h, h);
    assert.ok(Math.hypot(b2[0] - a2[0], b2[1] - a2[1], b2[2] - a2[2]) > 0.2, 'slerp changes axis abruptly');
  }
});
