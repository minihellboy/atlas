// Exact one-dimensional reference laws; these illustrate derivatives of the
// log-partition function, not the dimension-uniform estimates in the KLS proof.
export type Law = 'uniform' | 'gaussian' | 'exponential' | 'mixture';
export interface TiltResponse { logZ: number; mean: number; variance: number; k3: number; k4: number }
const A = Math.sqrt(3);
const SIGMA2 = 0.04, MIX = Math.sqrt(1 - SIGMA2);

export function tiltResponse(law: Law, z: number): TiltResponse {
	if (law === 'gaussian') return { logZ: z * z / 2, mean: z, variance: 1, k3: 0, k4: 0 };
	if (law === 'exponential') {
		if (z >= 1) throw new RangeError('The shifted exponential has a finite partition function only for z < 1');
		const r = 1 / (1 - z);
		return { logZ: -z - Math.log1p(-z), mean: r - 1, variance: r * r, k3: 2 * r ** 3, k4: 6 * r ** 4 };
	}
	if (law === 'mixture') {
		const u = MIX * z, t = Math.tanh(u), s = 1 / Math.cosh(u) ** 2;
		return { logZ: SIGMA2 * z * z / 2 + Math.log(Math.cosh(u)), mean: SIGMA2 * z + MIX * t,
			variance: SIGMA2 + MIX ** 2 * s, k3: -2 * MIX ** 3 * s * t, k4: MIX ** 4 * (4 * s * t * t - 2 * s * s) };
	}
	const u = A * z;
	if (Math.abs(u) < 0.05) {
		return { logZ: u ** 2 / 6 - u ** 4 / 180 + u ** 6 / 2835 - u ** 8 / 37800,
			mean: A * (u / 3 - u ** 3 / 45 + 2 * u ** 5 / 945 - u ** 7 / 4725),
			variance: A ** 2 * (1 / 3 - u ** 2 / 15 + 2 * u ** 4 / 189 - u ** 6 / 675),
			k3: A ** 3 * (-2 * u / 15 + 8 * u ** 3 / 189 - 2 * u ** 5 / 225),
			k4: A ** 4 * (-2 / 15 + 8 * u ** 2 / 63 - 2 * u ** 4 / 45) };
	}
	const c = 1 / Math.tanh(u), s = 1 / Math.sinh(u) ** 2;
	return { logZ: Math.log(Math.sinh(u) / u), mean: A * c - 1 / z, variance: 1 / z ** 2 - A ** 2 * s,
		k3: -2 / z ** 3 + 2 * A ** 3 * s * c, k4: 6 / z ** 4 - 4 * A ** 4 * s * c * c - 2 * A ** 4 * s * s };
}

export function tiltedDensity(law: Law, z: number, x: number): number {
	let base: number;
	if (law === 'uniform') base = Math.abs(x) <= A ? 1 / (2 * A) : 0;
	else if (law === 'gaussian') base = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
	else if (law === 'exponential') base = x >= -1 ? Math.exp(-x - 1) : 0;
	else base = (Math.exp(-((x - MIX) ** 2) / (2 * SIGMA2)) + Math.exp(-((x + MIX) ** 2) / (2 * SIGMA2))) / (2 * Math.sqrt(2 * Math.PI * SIGMA2));
	return base * Math.exp(z * x - tiltResponse(law, z).logZ);
}

export function observableResponse(law: Law, z: number, f: (x: number) => number) {
	const mean = tiltResponse(law, z).mean;
	let lo = -10, hi = 10;
	if (law === 'uniform') { lo = -A; hi = A; }
	if (law === 'exponential') { lo = -1; hi = -1 + 40 / (1 - z); }
	const steps = 2048, dx = (hi - lo) / steps;
	let mass = 0, average = 0, covariance = 0;
	for (let i = 0; i <= steps; i++) {
		const x = lo + i * dx, weight = (i === 0 || i === steps ? 1 : i % 2 ? 4 : 2) * tiltedDensity(law, z, x);
		mass += weight; average += weight * f(x); covariance += weight * f(x) * (x - mean);
	}
	return { average: average / mass, covariance: covariance / mass, mass: mass * dx / 3 };
}

const FACTORIAL = [1, 1, 2, 6, 24];
export function hermite(k: number, x: number): number {
	if (k === 0) return 1;
	let previous = 1, current = x;
	for (let j = 1; j < k; j++) [previous, current] = [current, x * current - j * previous];
	return current / Math.sqrt(FACTORIAL[k]);
}

export function ouBudget(coefficients: number[], t: number) {
	let variance = 0, energy = 0;
	coefficients.forEach((c, i) => { const k = i + 1, v = c * c * Math.exp(-2 * k * t); variance += v; energy += k * v; });
	return { variance, energy, ratio: energy ? variance / energy : 0 };
}
