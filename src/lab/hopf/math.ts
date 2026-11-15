// Pure math for the Hopf page (no three.js, so tests/hopf.test.cjs can
// compile and check it): quaternions as [w, x, y, z], points of R³ as
// [x, y, z].
//
//   h(q) = q k q̄                      the Hopf map S³ → S²
//   fibre over p = { q0 e^(kφ) }       q0 any rotation taking ẑ to p
//   stereo(q) = (x, y, z) / (1 − w)    projection S³ → R³ from q = 1
//
// In complex coordinates q = (a, b) with a = w + z i and b = x + y i, the
// fibre is (a e^(iφ), b e^(−iφ)), h(q) has height |a|² − |b|² and longitude
// arg a + arg b − π/2, so a circle of latitude lifts to the torus |a| = cos η.

export type Q = [number, number, number, number];
export type V3 = [number, number, number];

export const qmul = (a: Q, b: Q): Q => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const qconj = (q: Q): Q => [q[0], -q[1], -q[2], -q[3]];
export const qdot = (a: Q, b: Q): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export const qunit = (q: Q): Q => {
	const n = Math.hypot(...q);
	return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};
export const expK = (phi: number): Q => [Math.cos(phi), 0, 0, Math.sin(phi)];

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const norm = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
	const n = norm(a);
	return [a[0] / n, a[1] / n, a[2] / n];
};

export const fromLatLon = (lat: number, lon: number): V3 => [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];

// h(q) = q k q̄: where the rotation q sends the z axis
export const hopf = (q: Q): V3 => {
	const [w, x, y, z] = q;
	return [2 * (x * z + w * y), 2 * (y * z - w * x), w * w - x * x - y * y + z * z];
};

// The shortest rotation taking unit a to unit b: (1 + a·b, a × b), normalised;
// half a turn about a perpendicular axis when b = −a
export function rotBetween(a: V3, b: V3): Q {
	const d = dot(a, b);
	if (d < -1 + 1e-12) {
		const axis = unit(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]));
		return [0, ...axis];
	}
	return qunit([1 + d, ...cross(a, b)]);
}

export const fiberStart = (p: V3): Q => rotBetween([0, 0, 1], p);
export const fiberPoint = (q0: Q, phi: number): Q => qmul(q0, expK(phi));

// Stereographic projection from q = 1; null at the pole itself
export function stereo(q: Q): V3 | null {
	const d = 1 - q[0];
	return d < 1e-9 ? null : [q[1] / d, q[2] / d, q[3] / d];
}

// --- Horizontal lift and holonomy ---------------------------------------------------

// Lift a path on S² to S³ moving perpendicular to the fibres: each step
// applies the shortest rotation between consecutive points on the left,
// q ← r q. Its angular velocity is perpendicular to p, which makes q̄ q̇ have
// no k part, i.e. no motion along the fibre.
export function horizontalLift(path: V3[], q0: Q = fiberStart(path[0])): Q[] {
	const out: Q[] = [q0];
	let q = q0;
	for (let i = 1; i < path.length; i++) {
		q = qunit(qmul(rotBetween(path[i - 1], path[i]), q));
		out.push(q);
	}
	return out;
}

// The lift of a closed loop ends on the fibre it started from, at q0 e^(kγ),
// with γ = Ω/2 mod 2π for Ω the area on the loop's left (signedArea; checked
// in tests/hopf.test.cjs). Returns γ in (−π, π]
export function liftGap(q0: Q, q1: Q): number {
	const r = qmul(qconj(q0), q1); // = e^(kγ) up to rounding
	return Math.atan2(r[3], r[0]);
}

// Signed solid angle enclosed by a closed polygon on S² (positive when it
// runs counterclockwise around the region, seen from outside), as a fan of
// triangles from an apex c (Van Oosterom–Strackee). Any apex gives the same
// value mod 4π; the mean direction keeps the fan thin for convex loops.
export function signedArea(loop: V3[], apex?: V3): number {
	let c = apex;
	if (!c) {
		const s: V3 = [0, 0, 0];
		for (const p of loop) for (let k = 0; k < 3; k++) s[k] += p[k];
		c = norm(s) > 1e-6 ? unit(s) : [0, 0, 1];
	}
	let omega = 0;
	for (let i = 0; i < loop.length; i++) {
		const a = loop[i];
		const b = loop[(i + 1) % loop.length];
		omega += 2 * Math.atan2(dot(c, cross(a, b)), 1 + dot(c, a) + dot(a, b) + dot(b, c));
	}
	return omega;
}

// Wrap an angle to (−π, π]
export const wrap = (x: number): number => {
	const t = (x + Math.PI) % (2 * Math.PI);
	return (t <= 0 ? t + 2 * Math.PI : t) - Math.PI;
};

// --- Linking ----------------------------------------------------------------------------

// Gauss linking integral of two closed polylines in R³, midpoint rule:
// (1/4π) ΣΣ (a − b)·(da × db) / |a − b|³
export function gaussLinking(A: V3[], B: V3[]): number {
	let s = 0;
	for (let i = 0; i < A.length; i++) {
		const a0 = A[i];
		const a1 = A[(i + 1) % A.length];
		const da = sub(a1, a0);
		const am: V3 = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (a0[2] + a1[2]) / 2];
		for (let j = 0; j < B.length; j++) {
			const b0 = B[j];
			const b1 = B[(j + 1) % B.length];
			const db = sub(b1, b0);
			const r = sub(am, [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, (b0[2] + b1[2]) / 2]);
			const d = norm(r);
			s += dot(r, cross(da, db)) / (d * d * d);
		}
	}
	return s / (4 * Math.PI);
}

// The projected fibre over p as a closed polyline (null if it runs through ∞)
export function fiberCurve(p: V3, n: number): V3[] | null {
	const q0 = fiberStart(p);
	const pts: V3[] = [];
	for (let k = 0; k < n; k++) {
		const v = stereo(fiberPoint(q0, (2 * Math.PI * k) / n));
		if (!v || norm(v) > 1e4) return null;
		pts.push(v);
	}
	return pts;
}

// A projected fibre is a round circle; its centre, normal and radius from
// three of its points
export function circleThrough(a: V3, b: V3, c: V3): { center: V3; normal: V3; radius: number } {
	const ab = sub(b, a);
	const ac = sub(c, a);
	const n = cross(ab, ac);
	const n2 = dot(n, n);
	const t1 = cross(n, ab).map((x) => x * dot(ac, ac)) as V3;
	const t2 = cross(ac, n).map((x) => x * dot(ab, ab)) as V3;
	const off: V3 = [(t1[0] + t2[0]) / (2 * n2), (t1[1] + t2[1]) / (2 * n2), (t1[2] + t2[2]) / (2 * n2)];
	return { center: [a[0] + off[0], a[1] + off[1], a[2] + off[2]], normal: unit(n), radius: norm(off) };
}

// Where a closed polyline B pierces the flat disc bounded by circle A, with
// the sign of each crossing; the signed count is the linking number
export function discCrossings(disc: { center: V3; normal: V3; radius: number }, B: V3[]): { point: V3; sign: number }[] {
	const out: { point: V3; sign: number }[] = [];
	for (let j = 0; j < B.length; j++) {
		const b0 = B[j];
		const b1 = B[(j + 1) % B.length];
		const s0 = dot(sub(b0, disc.center), disc.normal);
		const s1 = dot(sub(b1, disc.center), disc.normal);
		if (s0 === s1 || s0 * s1 > 0) continue;
		const t = s0 / (s0 - s1);
		const point: V3 = [b0[0] + t * (b1[0] - b0[0]), b0[1] + t * (b1[1] - b0[1]), b0[2] + t * (b1[2] - b0[2])];
		if (norm(sub(point, disc.center)) < disc.radius) out.push({ point, sign: s0 < s1 ? 1 : -1 });
	}
	return out;
}

// --- Tori over circles of latitude ---------------------------------------------------

// The circle of latitude lat lifts to |a| = cos η, |b| = sin η with
// sin(lat) = cos 2η. Projected, it is a torus of revolution about the z axis
// with tube radius r = cot η around a core circle of radius R = 1/sin η, so
// R² − r² = 1 for every latitude: the tori are nested around the unit circle
// (the fibre over the south pole), toroidal coordinates.
export function torusOf(lat: number): { eta: number; R: number; r: number; flat: [number, number] } {
	const eta = Math.acos(Math.max(-1, Math.min(1, Math.sin(lat)))) / 2;
	return { eta, R: 1 / Math.sin(eta), r: Math.cos(eta) / Math.sin(eta), flat: [2 * Math.PI * Math.cos(eta), 2 * Math.PI * Math.sin(eta)] };
}

// The point (cos η e^(iα), sin η e^(iβ)) of S³ as a quaternion
export const torusPoint = (eta: number, alpha: number, beta: number): Q => [
	Math.cos(eta) * Math.cos(alpha),
	Math.sin(eta) * Math.cos(beta),
	Math.sin(eta) * Math.sin(beta),
	Math.cos(eta) * Math.sin(alpha),
];
