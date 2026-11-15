// Unit quaternions as rotations, and the ways of interpolating between two of
// them: slerp, normalised and plain lerp, Euler angles, and squad through
// three or more keyframes. Quaternions are [w, x, y, z]; free of three.js so
// the tests can load it.

export type Q = [number, number, number, number];
export type V3 = [number, number, number];

export const ONE: Q = [1, 0, 0, 0];
export const mul = (a: Q, b: Q): Q => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const conj = (q: Q): Q => [q[0], -q[1], -q[2], -q[3]];
export const neg = (q: Q): Q => [-q[0], -q[1], -q[2], -q[3]];
export const dot = (a: Q, b: Q): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export const norm = (q: Q): number => Math.sqrt(dot(q, q));
export const normalize = (q: Q): Q => {
	const n = norm(q);
	return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};
const clamp = (x: number, lo = -1, hi = 1): number => Math.min(hi, Math.max(lo, x));

export function fromAxisAngle(axis: V3, angle: number): Q {
	const n = Math.hypot(...axis), s = Math.sin(angle / 2) / (n || 1);
	return [Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s];
}

// v ↦ q v q̄ for a unit quaternion
export function rotate(q: Q, v: V3): V3 {
	const p = mul(mul(q, [0, v[0], v[1], v[2]]), conj(q));
	return [p[1], p[2], p[3]];
}

// exp of a pure quaternion v: cos|v| + (v/|v|) sin|v|, and its inverse on unit quaternions
export function exp(v: V3): Q {
	const a = Math.hypot(...v);
	const s = a < 1e-12 ? 1 : Math.sin(a) / a;
	return [Math.cos(a), v[0] * s, v[1] * s, v[2] * s];
}
export function log(q: Q): V3 {
	const s = Math.hypot(q[1], q[2], q[3]);
	if (s < 1e-12) return [0, 0, 0];
	const a = Math.atan2(s, q[0]) / s;
	return [q[1] * a, q[2] * a, q[3] * a];
}

// The rotation as a vector: axis times angle, with the angle in [0, π]. It
// uses the representative with w ≥ 0, so q and −q give the same vector.
export function rotationVector(q: Q): V3 {
	const p = q[0] < 0 ? neg(q) : q;
	const v = log(p);
	return [2 * v[0], 2 * v[1], 2 * v[2]];
}
// The angle of the rotation taking orientation a to orientation b, in [0, π]
export const rotationAngle = (a: Q, b: Q): number => 2 * Math.acos(clamp(Math.abs(dot(a, b))));

// ---- interpolation ----

export const lerp = (a: Q, b: Q, t: number): Q => [0, 1, 2, 3].map((i) => (1 - t) * a[i] + t * b[i]) as Q;
export const nlerp = (a: Q, b: Q, t: number): Q => normalize(lerp(a, b, t));

// Great-circle interpolation on S³: sin((1−t)Ω)/sin Ω · a + sin(tΩ)/sin Ω · b with cos Ω = a·b
export function slerp(a: Q, b: Q, t: number): Q {
	const c = clamp(dot(a, b));
	const omega = Math.acos(c);
	if (omega < 1e-6) return nlerp(a, b, t); // the two formulas agree to first order
	const s = Math.sin(omega);
	const wa = Math.sin((1 - t) * omega) / s, wb = Math.sin(t * omega) / s;
	return [0, 1, 2, 3].map((i) => wa * a[i] + wb * b[i]) as Q;
}
// b or −b, whichever is nearer to a: the same rotation, reached the short way round
export const nearer = (a: Q, b: Q): Q => (dot(a, b) < 0 ? neg(b) : b);

// The angle from a reached by nlerp at parameter t, when a and b are an angle Ω apart on S³
export const nlerpAngle = (omega: number, t: number): number => Math.atan2(t * Math.sin(omega), 1 - t + t * Math.cos(omega));

// Euler angles, three.js order 'XYZ': q = q_x q_y q_z
export function fromEuler(e: V3): Q {
	return mul(mul(fromAxisAngle([1, 0, 0], e[0]), fromAxisAngle([0, 1, 0], e[1])), fromAxisAngle([0, 0, 1], e[2]));
}
export function toEuler(q: Q): V3 {
	const [w, x, y, z] = q;
	const m13 = 2 * (x * z + w * y), m23 = 2 * (y * z - w * x), m33 = 1 - 2 * (x * x + y * y);
	const m12 = 2 * (x * y - w * z), m11 = 1 - 2 * (y * y + z * z);
	const ey = Math.asin(clamp(m13));
	if (Math.abs(m13) < 0.9999999) return [Math.atan2(-m23, m33), ey, Math.atan2(-m12, m11)];
	const m32 = 2 * (y * z + w * x), m22 = 1 - 2 * (x * x + z * z);
	return [Math.atan2(m32, m22), ey, 0];
}
// Interpolate the three angles separately, each the short way round its own circle
export function eulerLerp(a: Q, b: Q, t: number): Q {
	const ea = toEuler(a), eb = toEuler(b);
	const wrap = (d: number): number => d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
	return fromEuler([0, 1, 2].map((i) => ea[i] + t * wrap(eb[i] - ea[i])) as V3);
}

export type Method = 'slerp' | 'nlerp' | 'lerp' | 'euler';
export const METHODS: Method[] = ['slerp', 'nlerp', 'lerp', 'euler'];
export function interpolate(method: Method, a: Q, b: Q, t: number): Q {
	return method === 'slerp' ? slerp(a, b, t) : method === 'nlerp' ? nlerp(a, b, t) : method === 'lerp' ? lerp(a, b, t) : eulerLerp(a, b, t);
}

// Angular velocity ω of a path of unit quaternions, in the fixed frame:
// q′ = ½ ω q, so ω = 2 q′ q̄, by a central difference
export function angularVelocity(path: (t: number) => Q, t: number, h = 1e-4): V3 {
	const a = normalize(path(t - h)), b = normalize(path(t + h)), q = normalize(path(t));
	const d: Q = [0, 1, 2, 3].map((i) => (b[i] - a[i]) / (2 * h)) as Q;
	const w = mul(d, conj(q));
	return [2 * w[1], 2 * w[2], 2 * w[3]];
}

// ---- squad: a smooth path through several keyframes (Shoemake 1987) ----

// The inner control point at keyframe i: sᵢ = qᵢ exp(−(log(qᵢ⁻¹qᵢ₊₁) + log(qᵢ⁻¹qᵢ₋₁))/4)
export function squadControl(prev: Q, q: Q, next: Q): Q {
	const inv = conj(q);
	const a = log(mul(inv, next)), b = log(mul(inv, prev));
	return mul(q, exp([-(a[0] + b[0]) / 4, -(a[1] + b[1]) / 4, -(a[2] + b[2]) / 4]));
}
// Keys must already be sign-aligned (each nearer to the one before). u ∈ [0, keys.length − 1].
export function squadPath(keys: Q[]): (u: number) => Q {
	const n = keys.length;
	const s = keys.map((q, i) => (i === 0 || i === n - 1 ? q : squadControl(keys[i - 1], q, keys[i + 1])));
	return (u) => {
		const i = Math.min(n - 2, Math.max(0, Math.floor(u))), t = u - i;
		return slerp(slerp(keys[i], keys[i + 1], t), slerp(s[i], s[i + 1], t), 2 * t * (1 - t));
	};
}
export function slerpPath(keys: Q[]): (u: number) => Q {
	return (u) => {
		const i = Math.min(keys.length - 2, Math.max(0, Math.floor(u)));
		return slerp(keys[i], keys[i + 1], u - i);
	};
}
export const alignSigns = (keys: Q[]): Q[] => keys.reduce<Q[]>((out, q) => [...out, out.length ? nearer(out[out.length - 1], q) : q], []);

// ---- pairs of orientations used on the page ----

export interface Pair {
	name: string;
	a: Q;
	b: Q;
	note: string;
}
export const PAIRS: Pair[] = [
	{ name: 'a third of a turn about the diagonal', a: ONE, b: fromAxisAngle([1, 1, 1], (2 * Math.PI) / 3), note: 'x → y → z → x: one rotation, though it moves all three axes.' },
	{ name: 'tumble: 150° between tilted poses', a: fromAxisAngle([1, 0.2, 0], 0.5), b: fromAxisAngle([0.2, 1, 0.6], 2.6), note: 'Far apart, with no coordinate axis in common.' },
	{ name: 'near gimbal lock', a: fromEuler([-0.5, 1.4, -1.5]), b: fromEuler([1.5, 1.45, 1.5]), note: 'Both poses have the middle Euler angle near 80°, close to gimbal lock, where the first and third angles turn about almost the same axis. The poses are 75° apart.' },
	{ name: 'opposite signs: 100° stored as −q', a: ONE, b: neg(fromAxisAngle([0, 1, 0], (100 * Math.PI) / 180)), note: 'The second quaternion has a negative dot product with the first. It is the same pose as +q.' },
	{ name: 'almost a half turn (178°)', a: ONE, b: fromAxisAngle([0.3, 1, 0.1], (178 * Math.PI) / 180), note: 'Close to the surface of the ball of rotations, where the short and the long way are nearly equal.' },
];

export function randomUnit(seed: number): Q {
	let s = (seed * 2654435761) % 4294967296;
	const u = (): number => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
	// Shoemake's uniform random rotation
	const [u1, u2, u3] = [u(), u(), u()];
	const a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
	return [b * Math.cos(2 * Math.PI * u3), a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2), b * Math.sin(2 * Math.PI * u3)];
}
