// Pure maths behind the local smoothing deep dive (no DOM): the radial
// focusing wave of Proposition 8.1 computed by radial Fourier integration,
// the exponents of the conjecture, the Gaussian direction filter of an
// imaginary light ray, quaternion arithmetic and Gram matrices, the
// determinant with a rank-one background, the two logarithmic passages of
// Lemma 6.1 with the explicit supersolution of Remark 6.2, and spherical caps
// whose extensions are tubes (Section 9.2).

// --- Random numbers -------------------------------------------------------------

export function rng(seed: number): () => number {
	let s = seed >>> 0 || 1;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// --- Exponents ---------------------------------------------------------------------

// Critical exponent p_c = 2n/(n−1)
export const pCrit = (n: number): number => (2 * n) / (n - 1);

// Sharp fixed-time Sobolev order (n−1)(1/2 − 1/p) (Peral, Miyachi, Seeger–Sogge–Stein)
export const sFixed = (n: number, p: number): number => (n - 1) * (0.5 - 1 / p);

// The local smoothing threshold s₊(p) = max(0, (n−1)/2 − n/p)
export const sPlus = (n: number, p: number): number => Math.max(0, (n - 1) / 2 - n / p);

// --- The focusing wave (Proposition 8.1) -----------------------------------------
// Data f̂_N(ξ) = e^{i t₀|ξ|} ψ(|ξ|/N) with ψ a bump on (5/4, 7/4), t₀ = 3/2. The
// half-wave U(t) = e^{−it|D|} turns it into e^{i(t₀−t)|ξ|}ψ(|ξ|/N): a radial wave
// that focuses at the origin at t = t₀ and spreads out again. For a radial
// multiplier m(|ξ|) the inverse Fourier transform is radial:
//   u(r) = (2π)^{−n} ∫₀^∞ ρ^{n−1} m(ρ) σ̂(rρ) dρ,
//   σ̂(k) = ∫_{S^{n−1}} e^{ik ω₁} dσ(ω) = |S^{n−2}| ∫₀^π cos(k cos θ) sin^{n−2}θ dθ.

export const T0 = 1.5;

// Smooth bump supported on (5/4, 7/4), peak 1 at 3/2. A larger A gives a
// narrower Gaussian core: its Fourier transform is then smaller far from 0 (the
// incoming shell leaks less mass to the origin at moderate N), but the focus
// lasts longer, about 1/(N · bandwidth)
export function bump(s: number, A = 8): number {
	const x = (s - 1.5) / 0.25;
	return Math.abs(x) >= 1 ? 0 : Math.exp((-A * x * x) / (1 - x * x));
}

// Area of the unit sphere S^{m} in R^{m+1}
export function sphereArea(m: number): number {
	// |S^m| = 2 π^{(m+1)/2} / Γ((m+1)/2)
	return (2 * Math.PI ** ((m + 1) / 2)) / gamma((m + 1) / 2);
}

export function gamma(x: number): number {
	// Lanczos approximation, plenty for half-integers ≤ 10
	if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
	const g = 7;
	const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
	x -= 1;
	let a = c[0];
	const t = x + g + 0.5;
	for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
	return Math.sqrt(2 * Math.PI) * t ** (x + 0.5) * Math.exp(-t) * a;
}

// σ̂_n(k) tabulated on [0, kMax] with step 1/20 and evaluated by cubic
// (Catmull–Rom) interpolation; the table is computed once per dimension
const hatCache = new Map<number, { step: number; tab: Float64Array }>();
const HAT_KMAX = 520; // enough for N ≤ 128

function hatTable(n: number): { step: number; tab: Float64Array } {
	let t = hatCache.get(n);
	if (t) return t;
	const step = 0.05;
	const K = Math.ceil(HAT_KMAX / step) + 3;
	const tab = new Float64Array(K);
	const Q = 1200; // trapezoid in θ on [0, π]
	const cs = new Float64Array(Q + 1), w = new Float64Array(Q + 1);
	const area = sphereArea(n - 2);
	for (let q = 0; q <= Q; q++) {
		const th = (Math.PI * q) / Q;
		cs[q] = Math.cos(th);
		w[q] = (q === 0 || q === Q ? 0.5 : 1) * (Math.PI / Q) * Math.sin(th) ** (n - 2) * area;
	}
	if (n === 2) w[0] = w[Q] = 0.5 * (Math.PI / Q) * area; // sin⁰ = 1 at the ends
	for (let i = 0; i < K; i++) {
		const k = i * step;
		let s = 0;
		for (let q = 0; q <= Q; q++) s += w[q] * Math.cos(k * cs[q]);
		tab[i] = s;
	}
	t = { step, tab };
	hatCache.set(n, t);
	return t;
}

export function sphereHat(n: number, k: number): number {
	if (n === 3) return k < 1e-8 ? 4 * Math.PI : (4 * Math.PI * Math.sin(k)) / k; // exact
	const { step, tab } = hatTable(n);
	const x = Math.abs(k) / step;
	const i = Math.floor(x);
	if (i + 2 >= tab.length) return 0;
	const f = x - i;
	const p0 = i > 0 ? tab[i - 1] : tab[1]; // σ̂ is even in k
	const p1 = tab[i], p2 = tab[i + 1], p3 = tab[i + 2];
	return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
}

export interface FocusWave {
	n: number;
	N: number;
	r: Float64Array; // radial grid
	dr: number;
	deltas: number[]; // the values Δ = t − t₀ ≥ 0 that were computed
	re: Float32Array[]; // u(r, t₀ + Δ), one array per Δ
	im: Float32Array[];
}

// u(r, t₀ + Δ) on a radial grid for each Δ ≥ 0. Since σ̂ and ψ are real,
// u(r, t₀ − Δ) is the complex conjugate, so |u| is symmetric about the focus.
// Substituting ρ = Nσ:
//   u(r, t₀+Δ) = (N/2π)^n ∫ σ^{n−1} ψ(σ) σ̂(N r σ) e^{−iNΔσ} dσ
export function focusWave(n: number, N: number, deltas: number[], rMax = 1.5 + 30 / N, perWave = 4, sharp = 8): FocusWave {
	const dr = 1 / (perWave * N);
	const R = Math.ceil(rMax / dr) + 1;
	const r = new Float64Array(R);
	for (let i = 0; i < R; i++) r[i] = i * dr;
	// σ quadrature: trapezoid on the support of ψ (spectrally accurate for a smooth bump)
	const M = Math.ceil(1.6 * N * (rMax + 1.5)) + 40;
	const sg = new Float64Array(M), wt = new Float64Array(M);
	const pref = (N / (2 * Math.PI)) ** n;
	for (let m = 0; m < M; m++) {
		const s = 1.25 + (0.5 * (m + 0.5)) / M;
		sg[m] = s;
		wt[m] = (0.5 / M) * pref * s ** (n - 1) * bump(s, sharp);
	}
	// A[i][m] = weight · σ̂(N r_i σ_m)
	const A = new Float64Array(R * M);
	for (let i = 0; i < R; i++) for (let m = 0; m < M; m++) A[i * M + m] = wt[m] * sphereHat(n, N * r[i] * sg[m]);
	const re: Float32Array[] = [], im: Float32Array[] = [];
	const c = new Float64Array(M), s = new Float64Array(M);
	for (const D of deltas) {
		for (let m = 0; m < M; m++) {
			c[m] = Math.cos(N * D * sg[m]);
			s[m] = -Math.sin(N * D * sg[m]);
		}
		const a = new Float32Array(R), b = new Float32Array(R);
		for (let i = 0; i < R; i++) {
			let x = 0, y = 0;
			const o = i * M;
			for (let m = 0; m < M; m++) {
				x += A[o + m] * c[m];
				y += A[o + m] * s[m];
			}
			a[i] = x;
			b[i] = y;
		}
		re.push(a);
		im.push(b);
	}
	return { n, N, r, dr, deltas, re, im };
}

// ∫ |u|^p r^{n−1} dr for the k-th Δ (the factor |S^{n−1}| is common to all
// norms and cancels in every ratio shown)
export function radialPow(F: FocusWave, k: number, p: number): number {
	const { r, dr, n } = F;
	const a = F.re[k], b = F.im[k];
	let s = 0;
	for (let i = 1; i < r.length; i++) s += Math.hypot(a[i], b[i]) ** p * r[i] ** (n - 1);
	return s * dr;
}

// Ratios for Proposition 8.1: ‖U(t₀)f‖_p/‖f‖_p at the focus, and the
// spacetime ‖U(t)f‖_{L^p(R^n × [1,2])}/‖f‖_p. deltas must contain 0, 1.5 and
// a uniform grid on [0, 1/2] (as made by scalingDeltas)
export function scalingDeltas(N: number, perWave = 4): number[] {
	const K = Math.ceil(0.5 * perWave * N);
	const d: number[] = [];
	for (let k = 0; k <= K; k++) d.push((0.5 * k) / K);
	d.push(1.5);
	return d;
}

export function focusRatios(F: FocusWave, p: number): { fixed: number; averaged: number; data: number } {
	const K = F.deltas.length - 2; // uniform grid 0..K on [0, 1/2], then Δ = 1.5
	const data = radialPow(F, K + 1, p);
	let tInt = 0;
	for (let k = 0; k <= K; k++) tInt += (k === 0 || k === K ? 0.5 : 1) * radialPow(F, k, p);
	tInt *= (2 * 0.5) / K; // both sides of the focus, Δ ∈ [−1/2, 1/2]
	return { fixed: (radialPow(F, 0, p) / data) ** (1 / p), averaged: (tInt / data) ** (1 / p), data };
}

// --- The imaginary light ray -------------------------------------------------------
// Translating (T, X) by −iℓ(1, ω) multiplies a plane wave of frequency ξ by
// exp(ℓ(ξ·ω − |ξ|)) = exp(−ℓ|ξ| |ω − ξ/|ξ||²/2): a Gaussian in direction of
// angular width (|ξ|ℓ)^{−1/2}.
export const rayWeight = (N: number, ell: number, dTheta: number): number => Math.exp(-N * ell * (1 - Math.cos(dTheta)));

// --- Quaternions --------------------------------------------------------------------
// [w, x, y, z] = w + x i + y j + z k

export type Quat = [number, number, number, number];

export const qmul = (a: Quat, b: Quat): Quat => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const qconj = (a: Quat): Quat => [a[0], -a[1], -a[2], -a[3]];
export const qdot = (a: Quat, b: Quat): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; // = Re(a b̄)
export const qnorm = (a: Quat): number => Math.sqrt(qdot(a, a));
export const qscale = (a: Quat, s: number): Quat => [a[0] * s, a[1] * s, a[2] * s, a[3] * s];
export const Q1: Quat = [1, 0, 0, 0], QI: Quat = [0, 1, 0, 0], QJ: Quat = [0, 0, 1, 0], QK: Quat = [0, 0, 0, 1];

// exp(t u) for a unit pure quaternion u
export const qexp = (u: Quat, t: number): Quat => [Math.cos(t), u[1] * Math.sin(t), u[2] * Math.sin(t), u[3] * Math.sin(t)];

// The rows ē_α χ_µ = Q, −iQ, −jQ of Section 2.3 for each entry Q = χ_µ
export function gramRows(chi: Quat[]): Quat[] {
	const rows: Quat[] = [];
	for (const q of chi) rows.push(q, qmul(qscale(QI, -1), q), qmul(qscale(QJ, -1), q));
	return rows;
}

// Gram matrix of real inner products Re(r s̄) = Re(ē_α A_µν e_β) with A = χχ*
export function gram(rows: Quat[]): number[][] {
	return rows.map((a) => rows.map((b) => qdot(a, b)));
}

// --- Determinant with a rank-one background ------------------------------------------
// The spatial background λ|Φ|² has one non-zero eigenvalue β ≍ λ. Adding αI gives
// det = (β + α) α^{n−1}. Solve (β + α) α^{n−1} = λ m for α > 0 (bisection in log α).
export function curvature(n: number, beta: number, lambda: number, m: number): number {
	const target = Math.log(lambda * m);
	const f = (la: number): number => Math.log(beta + Math.exp(la)) + (n - 1) * la - target;
	let lo = -200, hi = 200;
	for (let i = 0; i < 200; i++) {
		const mid = (lo + hi) / 2;
		if (f(mid) > 0) hi = mid;
		else lo = mid;
	}
	return Math.exp((lo + hi) / 2);
}

// --- Two circles, two logarithms (Lemma 6.1, Remark 6.2) -------------------------------
// Radial harmonic functions in the plane are a + b log s. With b the inner radius:
//   outward passage, values 1 at s = b and 0 at s = 3, read at s = 1: log 3 / log(3/b)
//   return passage, values 0 at s = b and 1 at s = 1, read at s = 2b: log 2 / log(1/b)
export const outwardFactor = (b: number): number => Math.log(3) / Math.log(3 / b);
export const returnFactor = (b: number): number => Math.log(2) / Math.log(1 / b);

// Remark 6.2: with D = log(3/b), p(s) = log(3/s)/D, g(s) = s²(1 + log(3/s))/(4D) and
// L(s) = p(s) g(b) + (1 − p(s)) g(3), the function
//   E(T, s) = (1 − cos T) p(s) + L(s) − g(s)
// is ≥ 0 with Δ_{T,τ}E = (cos T − 1) p ≤ 0 (a supersolution with zero potential),
// trace 1 − cos T at s = b, and E(0, r) ≤ 9 log(r/b)/(4D²).
export function remarkE(b: number): { E: (T: number, s: number) => number; lap: (T: number, s: number) => number; D: number } {
	const D = Math.log(3 / b);
	const p = (s: number): number => Math.log(3 / s) / D;
	const g = (s: number): number => (s * s * (1 + Math.log(3 / s))) / (4 * D);
	const L = (s: number): number => p(s) * g(b) + (1 - p(s)) * g(3);
	const E = (T: number, s: number): number => (1 - Math.cos(T)) * p(s) + L(s) - g(s);
	// Δ_{T,τ} = ∂_T² + ∂_s² + s⁻¹∂_s: p and L are radial harmonic, Δg = p
	const lap = (T: number, s: number): number => (Math.cos(T) - 1) * p(s);
	return { E, lap, D };
}

// --- Caps and tubes (Section 9.2), in the plane ---------------------------------------
// Extension E h(X) = ∫ e^{iX·ω} h(ω) dσ(ω) from a cap of angular radius cδ about ω_j,
// modulated by e^{−iδ^{−2} x_j·ω}: |E h(δ^{−2}Y)| is about σ(cap) on the tube
// T_{2δ}(ω_j, x_j). Returns E h on a grid of points (complex, interleaved).
export function capExtension(theta: number, half: number, shift: [number, number], xs: Float64Array, ys: Float64Array, q = 24): Float64Array {
	const out = new Float64Array(xs.length * 2);
	const dth = (2 * half) / q;
	for (let k = 0; k < q; k++) {
		const th = theta - half + (k + 0.5) * dth;
		const wx = Math.cos(th), wy = Math.sin(th);
		const ph0 = -(shift[0] * wx + shift[1] * wy);
		for (let i = 0; i < xs.length; i++) {
			const ph = xs[i] * wx + ys[i] * wy + ph0;
			out[2 * i] += Math.cos(ph) * dth;
			out[2 * i + 1] += Math.sin(ph) * dth;
		}
	}
	return out;
}
