// Statistics of the velocity cloud, compared with the Maxwell–Boltzmann law.
//
// With temperature θ = kT/m = ⟨|v|²⟩/3 the Maxwellian is the Gaussian
// M(v) = (2πθ)^(−3/2) exp(−|v|²/2θ); the speed s = |v| then has density
//   p(s) = 4π s² (2πθ)^(−3/2) exp(−s²/2θ)
// and distribution function
//   F(s) = erf(s/√(2θ)) − √(2/π) (s/√θ) exp(−s²/2θ).
// Boltzmann's H = ∫ f log f dv is minimised, at fixed mass, momentum and
// energy, by the Maxwellian: H_M = −(3/2) log(2πeθ).

// erf with |error| < 1.2e-7 (Numerical Recipes erfc Chebyshev fit)
export function erf(x: number): number {
	const z = Math.abs(x);
	const t = 1 / (1 + 0.5 * z);
	const r =
		t *
		Math.exp(
			-z * z -
				1.26551223 +
				t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))
		);
	return x >= 0 ? 1 - r : r - 1;
}

export const maxwellPdf = (s: number, theta: number): number =>
	4 * Math.PI * s * s * Math.pow(2 * Math.PI * theta, -1.5) * Math.exp((-s * s) / (2 * theta));

export const maxwellCdf = (s: number, theta: number): number =>
	erf(s / Math.sqrt(2 * theta)) - Math.sqrt(2 / Math.PI) * (s / Math.sqrt(theta)) * Math.exp((-s * s) / (2 * theta));

export const maxwellH = (theta: number): number => -1.5 * Math.log(2 * Math.PI * Math.E * theta);

// Kolmogorov–Smirnov distance sup |F_N − F| between the empirical speed
// distribution and Maxwell's. `sorted` must be ascending. For an exact
// Maxwell sample of size N it is typically ≈ 0.87/√N
export function ksDistance(sorted: Float64Array, theta: number): number {
	const N = sorted.length;
	let d = 0;
	for (let i = 0; i < N; i++) {
		const F = maxwellCdf(sorted[i], theta);
		d = Math.max(d, Math.abs(F - i / N), Math.abs((i + 1) / N - F));
	}
	return d;
}

// Plug-in estimate of H = ∫ f log f from a 3D histogram of the velocities
// with cubic bins of side h on [−B, B]³ (points outside go to the edge bins):
//   H ≈ Σ_b p_b log(p_b / h³).
export class VelocityEntropy {
	readonly bins: number;
	readonly h: number;
	readonly B: number;
	private readonly counts: Uint32Array;

	constructor(theta: number, bins = 14, extent = 3.6) {
		this.bins = bins;
		this.B = extent * Math.sqrt(theta);
		this.h = (2 * this.B) / bins;
		this.counts = new Uint32Array(bins * bins * bins);
	}

	estimate(v: Float64Array, N: number): number {
		const { bins, h, B, counts } = this;
		counts.fill(0);
		const idx = (x: number): number => Math.min(bins - 1, Math.max(0, Math.floor((x + B) / h)));
		for (let i = 0; i < N; i++) counts[idx(v[3 * i]) + bins * (idx(v[3 * i + 1]) + bins * idx(v[3 * i + 2]))]++;
		let H = 0;
		const vol = h * h * h;
		for (let b = 0; b < counts.length; b++) {
			if (!counts[b]) continue;
			const p = counts[b] / N;
			H += p * Math.log(p / vol);
		}
		return H;
	}
}

// The same estimator applied to exact Maxwell samples of size N: its mean is
// the level that a fully relaxed finite gas should fluctuate around (the plug-in
// estimator is biased upwards for finite N, so this differs from H_M a little)
export function maxwellBaseline(N: number, theta: number, rng: () => number, gauss: (rng: () => number) => number, trials = 8): number {
	const est = new VelocityEntropy(theta);
	const v = new Float64Array(3 * N);
	const s = Math.sqrt(theta);
	let sum = 0;
	for (let t = 0; t < trials; t++) {
		for (let k = 0; k < 3 * N; k++) v[k] = s * gauss(rng);
		sum += est.estimate(v, N);
	}
	return sum / trials;
}

// --- Boltzmann's H for the one-particle density f(x, v) -----------------------------
//
// H[f] = ∫∫ f log f dx dv over the box and velocity space. At fixed mass and
// energy its minimum is the global equilibrium: uniform in the box (volume V)
// times the Maxwellian, H_eq = −log V − (3/2) log(2πeθ). We estimate it from
// the particles with the Kozachenko–Leonenko k-nearest-neighbour estimator in
// the 6D phase space (x, v), d = 6:
//   −H ≈ ψ(M) − ψ(k) + log c_6 + (6/M) Σ_i log ε_i,  c_6 = π³/6,
// where ε_i is the distance from point i to its k-th nearest neighbour.
// Velocities are scaled by `vScale` (then H is shifted back by 3 log vScale).

const digamma = (n: number): number => {
	// ψ(n) for integer n ≥ 1: −γ + Σ_{j<n} 1/j; for large n the asymptotic series
	if (n < 20) {
		let s = -0.5772156649015329;
		for (let j = 1; j < n; j++) s += 1 / j;
		return s;
	}
	return Math.log(n) - 1 / (2 * n) - 1 / (12 * n * n);
};

export function phaseSpaceH(x: ArrayLike<number>, v: ArrayLike<number>, M: number, vScale: number, k = 3): number {
	const P = new Float64Array(6 * M);
	for (let i = 0; i < M; i++) {
		for (let a = 0; a < 3; a++) {
			P[6 * i + a] = x[3 * i + a];
			P[6 * i + 3 + a] = v[3 * i + a] * vScale;
		}
	}
	// Brute force k-NN: keep the k smallest squared distances per point
	const best = new Float64Array(M * k).fill(Infinity);
	for (let i = 0; i < M; i++) {
		const o = 6 * i;
		for (let j = i + 1; j < M; j++) {
			const q = 6 * j;
			const d0 = P[o] - P[q], d1 = P[o + 1] - P[q + 1], d2 = P[o + 2] - P[q + 2];
			const d3 = P[o + 3] - P[q + 3], d4 = P[o + 4] - P[q + 4], d5 = P[o + 5] - P[q + 5];
			const d = d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3 + d4 * d4 + d5 * d5;
			insert(best, i * k, k, d);
			insert(best, j * k, k, d);
		}
	}
	let sumLog = 0;
	for (let i = 0; i < M; i++) sumLog += 0.5 * Math.log(Math.max(best[i * k + k - 1], 1e-300));
	const S = digamma(M) - digamma(k) + Math.log(Math.PI ** 3 / 6) + (6 / M) * sumLog;
	return -S + 3 * Math.log(vScale);
}

function insert(best: Float64Array, o: number, k: number, d: number): void {
	if (d >= best[o + k - 1]) return;
	let p = o + k - 1;
	while (p > o && best[p - 1] > d) {
		best[p] = best[p - 1];
		p--;
	}
	best[p] = d;
}

export const equilibriumH = (volume: number, theta: number): number => -Math.log(volume) + maxwellH(theta);
