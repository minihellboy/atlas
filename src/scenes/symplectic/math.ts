// Pure math for the standard-map demo (no three.js), so it can be checked in isolation

export const TWO_PI = 2 * Math.PI;

// θ lives in [0, 2π)
export function wrapAngle(x: number): number {
	x %= TWO_PI;
	return x < 0 ? x + TWO_PI : x;
}

// p lives in [-π, π), which puts the main island (θ, p) = (π, 0) mid-picture
export function wrapCentered(x: number): number {
	return wrapAngle(x + Math.PI) - Math.PI;
}

// --- Chirikov standard map ---------------------------------------------------

// T²  ->  T²
//   p' = p + K sin θ
//   θ' = θ + p'          (both mod 2π)
//
// Its Jacobian in (p, θ) coordinates is
//   J = | 1   K cos θ     |
//       | 1   1 + K cos θ |
// with det J = (1 + K cos θ) - K cos θ = 1: the map preserves area (and
// orientation), which in two dimensions is exactly what "symplectic" means.

export function jacobian(theta: number, K: number): [number, number, number, number] {
	const c = K * Math.cos(theta);
	return [1, c, 1, 1 + c];
}

export interface Orbits {
	theta: Float64Array;
	p: Float64Array;
	// Tangent vector (dp, dθ), renormalised every step; its accumulated log
	// growth over n steps gives the finite-time Lyapunov exponent logSum / n
	dp: Float64Array;
	dtheta: Float64Array;
	logSum: Float64Array;
	steps: Uint32Array;
}

export function createOrbits(count: number): Orbits {
	return {
		theta: new Float64Array(count),
		p: new Float64Array(count),
		dp: new Float64Array(count),
		dtheta: new Float64Array(count),
		logSum: new Float64Array(count),
		steps: new Uint32Array(count),
	};
}

export function seedOrbit(o: Orbits, i: number, theta: number, p: number): void {
	o.theta[i] = wrapAngle(theta);
	o.p[i] = wrapCentered(p);
	// A generic start direction; any vector not exactly on the stable
	// direction converges to the most expanding one
	o.dp[i] = Math.SQRT1_2;
	o.dtheta[i] = Math.SQRT1_2;
	o.logSum[i] = 0;
	o.steps[i] = 0;
}

// Advance orbit i by one step of the map, carrying the tangent vector along
// with the Jacobian evaluated at the *old* point
export function stepOrbit(o: Orbits, i: number, K: number): void {
	const theta = o.theta[i];
	const c = K * Math.cos(theta);

	const p1 = wrapCentered(o.p[i] + K * Math.sin(theta));
	// Wrapping p' only shifts θ' by a multiple of 2π, so this stays exact on T²
	o.p[i] = p1;
	o.theta[i] = wrapAngle(theta + p1);

	const dp1 = o.dp[i] + c * o.dtheta[i];
	const dt1 = o.dtheta[i] + dp1;
	const n = Math.sqrt(dp1 * dp1 + dt1 * dt1);
	o.dp[i] = dp1 / n;
	o.dtheta[i] = dt1 / n;
	o.logSum[i] += Math.log(n);
	o.steps[i]++;
}

export function lyapunov(o: Orbits, i: number): number {
	return o.steps[i] > 0 ? o.logSum[i] / o.steps[i] : 0;
}

// Low-discrepancy initial conditions spread evenly over the torus (Roberts'
// R2 sequence, built on the plastic number)
const PLASTIC = 1.324717957244746;
export function seedPoint(n: number): [theta: number, p: number] {
	const x = (0.5 + n / PLASTIC) % 1;
	const y = (0.5 + n / (PLASTIC * PLASTIC)) % 1;
	return [TWO_PI * x, TWO_PI * y - Math.PI];
}

// --- Square <-> torus morph ----------------------------------------------------

// Normalised coordinates u = θ/2π - 1/2, v = p/2π, both in [-1/2, 1/2).
// Stage 1 rolls the p direction of the flat square into a tube, stage 2 bends
// the tube's axis into a ring. Bending a strip of length L through a total
// angle α means following a circle of radius L/α; as α -> 0 this tends to
// the flat strip, so the morph is continuous at both ends. At m = 1 we get the
// standard torus with major radius R (θ around the z axis) and minor radius r
// (p around the tube), centred at the origin.

export interface MorphShape {
	a1: number; // roll angle of the p direction, 0..2π
	a2: number; // bend angle of the θ direction, 0..2π
	lp: number; // length of the p side
	lt: number; // length of the θ side
	offY: number;
	offZ: number;
}

const smooth = (t: number): number => {
	t = Math.min(Math.max(t, 0), 1);
	return t * t * (3 - 2 * t);
};

export function morphShape(m: number, side: number, R: number, r: number, out: MorphShape): MorphShape {
	const s1 = smooth(2 * m);
	const s2 = smooth(2 * m - 1);
	out.a1 = TWO_PI * s1;
	out.a2 = TWO_PI * s2;
	out.lp = side + (TWO_PI * r - side) * s1;
	out.lt = side + (TWO_PI * R - side) * s2;
	// Keep the shape roughly centred; exact at m = 0 and m = 1
	out.offZ = r * s1;
	out.offY = R * s2;
	return out;
}

export const BEND_EPS = 1e-5;

// Must match the GLSL version in the point shader
export function morphPoint(u: number, v: number, s: MorphShape, out: Float32Array | number[], o = 0): void {
	let y: number;
	let z: number;
	if (s.a1 < BEND_EPS) {
		y = v * s.lp;
		z = 0;
	} else {
		const rho = s.lp / s.a1;
		y = rho * Math.sin(s.a1 * v);
		z = -rho * (1 - Math.cos(s.a1 * v));
	}

	let x: number;
	if (s.a2 < BEND_EPS) {
		x = u * s.lt;
	} else {
		const rb = s.lt / s.a2;
		const phi = s.a2 * u;
		const d = rb + y;
		x = d * Math.sin(phi);
		y = d * Math.cos(phi) - rb;
	}

	out[o] = x;
	out[o + 1] = y + s.offY;
	out[o + 2] = z + s.offZ;
}
