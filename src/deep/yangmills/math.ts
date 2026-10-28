// Pure maths behind the Yang–Mills deep dive (no DOM): quaternion algebra
// for SU(2), the heat-bath and overrelaxation updates of Creutz and
// Kennedy–Pendleton, a periodic D-dimensional lattice with SU(2) links,
// Wilson loops, gauge transformations, modified Bessel functions for the
// exact 2D results, and one/two-loop running of the coupling.
//
// Conventions. A unit quaternion q = w + xi + yj + zk is the SU(2) matrix
// w·1 − i(xσ₁ + yσ₂ + zσ₃), so ½ Tr U = w = Re q. The Wilson action is
// S = β Σ_p (1 − ½ Tr U_p) with β = 4/g² for SU(2).

export type Q = [number, number, number, number]; // w, x, y, z

// --- Quaternions ---------------------------------------------------------------

export const qmul = (a: ArrayLike<number>, b: ArrayLike<number>): Q => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const qconj = (a: ArrayLike<number>): Q => [a[0], -a[1], -a[2], -a[3]];
export const qnorm = (a: ArrayLike<number>): number => Math.hypot(a[0], a[1], a[2], a[3]);
export const qunit = (a: ArrayLike<number>): Q => {
	const l = qnorm(a);
	return [a[0] / l, a[1] / l, a[2] / l, a[3] / l];
};
export const qdist = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);

// Rotation angle in [0, 2π] of the SO(3) image (2 acos w) and the unit axis
export function axisAngle(q: ArrayLike<number>): { angle: number; axis: [number, number, number] } {
	const s = Math.hypot(q[1], q[2], q[3]);
	const angle = 2 * Math.atan2(s, q[0]);
	return { angle, axis: s > 1e-12 ? [q[1] / s, q[2] / s, q[3] / s] : [0, 0, 1] };
}

// Rotate the vector v by q: v ↦ q v q̄
export function qrotate(q: ArrayLike<number>, v: [number, number, number]): [number, number, number] {
	const r = qmul(qmul(q, [0, v[0], v[1], v[2]]), qconj(q));
	return [r[1], r[2], r[3]];
}

// Great-circle slerp on S³. shortest = true flips the sign of b when that is
// shorter (same rotation, ends at −b); false always ends exactly at b, which
// matters when the quaternion itself (not just its rotation) is meaningful.
export function qslerp(a: ArrayLike<number>, b: ArrayLike<number>, t: number, shortest = true): Q {
	if (t <= 0) return [a[0], a[1], a[2], a[3]];
	if (t >= 1 && !shortest) return [b[0], b[1], b[2], b[3]];
	let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
	const s = shortest && d < 0 ? -1 : 1;
	d *= s;
	if (d > 0.9995) return qunit([0, 1, 2, 3].map((i) => a[i] + (s * b[i] - a[i]) * t));
	if (d < -0.9995) {
		// Nearly antipodal: go through o = a·i, which is orthogonal to a
		const o = [-a[1], a[0], -a[3], a[2]];
		const ang = Math.PI * t;
		return qunit([0, 1, 2, 3].map((i) => Math.cos(ang) * a[i] + Math.sin(ang) * o[i]));
	}
	const th = Math.acos(d);
	const wa = Math.sin((1 - t) * th) / Math.sin(th), wb = (s * Math.sin(t * th)) / Math.sin(th);
	return [0, 1, 2, 3].map((i) => wa * a[i] + wb * b[i]) as Q;
}

// --- Random numbers --------------------------------------------------------------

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

// Haar-random SU(2): a uniform point on S³ (normalised Gaussian 4-vector)
export function randomSU2(r: () => number): Q {
	for (;;) {
		const g = [0, 0, 0, 0].map(() => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
		const l = Math.hypot(g[0], g[1], g[2], g[3]);
		if (l > 1e-9) return [g[0] / l, g[1] / l, g[2] / l, g[3] / l];
	}
}

// Element near the identity: exp of a random Lie-algebra vector of size ~eps
export function nearIdentity(r: () => number, eps: number): Q {
	const v = randomSU2(r);
	const s = Math.hypot(v[1], v[2], v[3]) || 1;
	const th = eps * r();
	return [Math.cos(th), (Math.sin(th) * v[1]) / s, (Math.sin(th) * v[2]) / s, (Math.sin(th) * v[3]) / s];
}

// Sample a₀ ∈ [−1, 1] with density ∝ √(1 − a₀²) e^{α a₀}.
// α < 2: Creutz (1980): a₀ = 1 + ln(x)/α with x uniform on (e^{−2α}, 1], accept with √(1 − a₀²).
// α ≥ 2: Kennedy–Pendleton (1985): δ = λ² from a Gamma(3/2)-like proposal, accept with √(1 − δ/2).
export function sampleA0(alpha: number, r: () => number): number {
	if (alpha < 2) {
		if (alpha < 1e-9) {
			// Haar: density ∝ √(1 − a₀²), Wigner semicircle
			for (;;) {
				const a = 2 * r() - 1;
				if (r() <= Math.sqrt(1 - a * a)) return a;
			}
		}
		const e = Math.exp(-2 * alpha);
		for (;;) {
			const x = e + (1 - e) * (1 - r());
			const a = 1 + Math.log(x) / alpha;
			if (r() <= Math.sqrt(1 - a * a)) return a;
		}
	}
	for (;;) {
		const x1 = -Math.log(1 - r()) / alpha;
		const x2 = -Math.log(1 - r()) / alpha;
		const c = Math.cos(2 * Math.PI * r());
		const delta = x2 + x1 * c * c;
		const r4 = r();
		if (r4 * r4 <= 1 - delta / 2) return 1 - delta;
	}
}

// --- Lattice -----------------------------------------------------------------------

// Periodic L^D lattice; link (site, μ) stored at u[(site·D + μ)·4 .. +3]
export class Lattice {
	readonly D: number;
	readonly L: number;
	readonly V: number;
	readonly u: Float64Array;
	private readonly stride: number[];
	private readonly fwd: Int32Array; // fwd[site·D + μ] = site + μ̂
	private readonly bwd: Int32Array;
	r: () => number;

	constructor(D: number, L: number, seed = 1) {
		this.D = D;
		this.L = L;
		this.V = L ** D;
		this.u = new Float64Array(this.V * D * 4);
		this.stride = Array.from({ length: D }, (_, m) => L ** m);
		this.fwd = new Int32Array(this.V * D);
		this.bwd = new Int32Array(this.V * D);
		for (let s = 0; s < this.V; s++)
			for (let m = 0; m < D; m++) {
				const c = Math.floor(s / this.stride[m]) % L;
				this.fwd[s * D + m] = s + (((c + 1) % L) - c) * this.stride[m];
				this.bwd[s * D + m] = s + (((c - 1 + L) % L) - c) * this.stride[m];
			}
		this.r = rng(seed);
		this.cold();
	}

	site(coords: number[]): number {
		let s = 0;
		for (let m = 0; m < this.D; m++) s += (((coords[m] % this.L) + this.L) % this.L) * this.stride[m];
		return s;
	}
	coords(s: number): number[] {
		return this.stride.map((st) => Math.floor(s / st) % this.L);
	}
	up(s: number, m: number): number {
		return this.fwd[s * this.D + m];
	}
	down(s: number, m: number): number {
		return this.bwd[s * this.D + m];
	}

	cold(): void {
		for (let i = 0; i < this.u.length; i += 4) this.u.set([1, 0, 0, 0], i);
	}
	hot(): void {
		for (let i = 0; i < this.u.length; i += 4) this.u.set(randomSU2(this.r), i);
	}

	link(s: number, m: number): Q {
		const o = (s * this.D + m) * 4;
		return [this.u[o], this.u[o + 1], this.u[o + 2], this.u[o + 3]];
	}
	setLink(s: number, m: number, q: ArrayLike<number>): void {
		this.u.set(q as ArrayLike<number>, (s * this.D + m) * 4);
	}

	// Plaquette U_μν(s) = U_μ(s) U_ν(s+μ) U_μ(s+ν)⁻¹ U_ν(s)⁻¹ as a quaternion
	plaquette(s: number, m: number, n: number): Q {
		const sm = this.up(s, m), sn = this.up(s, n);
		return qmul(qmul(this.link(s, m), this.link(sm, n)), qmul(qconj(this.link(sn, m)), qconj(this.link(s, n))));
	}

	// Sum of the 2(D−1) staples A such that Re(U_μ(s) A) collects every
	// plaquette containing this link: S = −β Re(U A) + const. Written into
	// this.A without allocating (this is the inner loop of every update).
	readonly A = new Float64Array(4);
	stapleInto(s: number, m: number): Float64Array {
		const D = this.D, u = this.u, A = this.A, fwd = this.fwd, bwd = this.bwd;
		A[0] = A[1] = A[2] = A[3] = 0;
		const sm = fwd[s * D + m];
		for (let n = 0; n < D; n++) {
			if (n === m) continue;
			// up: U_ν(s+μ) U_μ(s+ν)⁻¹ U_ν(s)⁻¹
			const sn = fwd[s * D + n];
			let o = (sm * D + n) * 4;
			let a0 = u[o], a1 = u[o + 1], a2 = u[o + 2], a3 = u[o + 3];
			o = (sn * D + m) * 4;
			let b0 = u[o], b1 = -u[o + 1], b2 = -u[o + 2], b3 = -u[o + 3];
			let c0 = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
			let c1 = a0 * b1 + a1 * b0 + a2 * b3 - a3 * b2;
			let c2 = a0 * b2 - a1 * b3 + a2 * b0 + a3 * b1;
			let c3 = a0 * b3 + a1 * b2 - a2 * b1 + a3 * b0;
			o = (s * D + n) * 4;
			b0 = u[o], b1 = -u[o + 1], b2 = -u[o + 2], b3 = -u[o + 3];
			A[0] += c0 * b0 - c1 * b1 - c2 * b2 - c3 * b3;
			A[1] += c0 * b1 + c1 * b0 + c2 * b3 - c3 * b2;
			A[2] += c0 * b2 - c1 * b3 + c2 * b0 + c3 * b1;
			A[3] += c0 * b3 + c1 * b2 - c2 * b1 + c3 * b0;
			// down: U_ν(s+μ−ν)⁻¹ U_μ(s−ν)⁻¹ U_ν(s−ν)
			const smn = bwd[sm * D + n], sdn = bwd[s * D + n];
			o = (smn * D + n) * 4;
			a0 = u[o], a1 = -u[o + 1], a2 = -u[o + 2], a3 = -u[o + 3];
			o = (sdn * D + m) * 4;
			b0 = u[o], b1 = -u[o + 1], b2 = -u[o + 2], b3 = -u[o + 3];
			c0 = a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3;
			c1 = a0 * b1 + a1 * b0 + a2 * b3 - a3 * b2;
			c2 = a0 * b2 - a1 * b3 + a2 * b0 + a3 * b1;
			c3 = a0 * b3 + a1 * b2 - a2 * b1 + a3 * b0;
			o = (sdn * D + n) * 4;
			b0 = u[o], b1 = u[o + 1], b2 = u[o + 2], b3 = u[o + 3];
			A[0] += c0 * b0 - c1 * b1 - c2 * b2 - c3 * b3;
			A[1] += c0 * b1 + c1 * b0 + c2 * b3 - c3 * b2;
			A[2] += c0 * b2 - c1 * b3 + c2 * b0 + c3 * b1;
			A[3] += c0 * b3 + c1 * b2 - c2 * b1 + c3 * b0;
		}
		return A;
	}
	staple(s: number, m: number): Q {
		const A = this.stapleInto(s, m);
		return [A[0], A[1], A[2], A[3]];
	}

	// Heat bath: draw U from ∝ exp(β Re(U A)) dU exactly. With A = k V,
	// X = U V is distributed ∝ e^{βk Re X}, so sample X and set U = X V̄.
	heatbath(s: number, m: number, beta: number): void {
		const A = this.stapleInto(s, m), u = this.u, r = this.r;
		const o = (s * this.D + m) * 4;
		const k = Math.hypot(A[0], A[1], A[2], A[3]);
		if (k < 1e-12) {
			u.set(randomSU2(r), o);
			return;
		}
		const v0 = A[0] / k, v1 = -A[1] / k, v2 = -A[2] / k, v3 = -A[3] / k; // V̄
		const x0 = sampleA0(beta * k, r);
		const rad = Math.sqrt(Math.max(0, 1 - x0 * x0));
		const ct = 2 * r() - 1, ph = 2 * Math.PI * r();
		const st = Math.sqrt(1 - ct * ct);
		const x1 = rad * st * Math.cos(ph), x2 = rad * st * Math.sin(ph), x3 = rad * ct;
		u[o] = x0 * v0 - x1 * v1 - x2 * v2 - x3 * v3;
		u[o + 1] = x0 * v1 + x1 * v0 + x2 * v3 - x3 * v2;
		u[o + 2] = x0 * v2 - x1 * v3 + x2 * v0 + x3 * v1;
		u[o + 3] = x0 * v3 + x1 * v2 - x2 * v1 + x3 * v0;
	}

	// Overrelaxation: U → V̄ Ū V̄ keeps Re(U A) (the action) fixed and moves far
	overrelax(s: number, m: number): void {
		const A = this.stapleInto(s, m), u = this.u;
		const k = Math.hypot(A[0], A[1], A[2], A[3]);
		if (k < 1e-12) return;
		const o = (s * this.D + m) * 4;
		const v0 = A[0] / k, v1 = -A[1] / k, v2 = -A[2] / k, v3 = -A[3] / k; // V̄
		const a0 = u[o], a1 = -u[o + 1], a2 = -u[o + 2], a3 = -u[o + 3]; // Ū
		// c = V̄ Ū
		const c0 = v0 * a0 - v1 * a1 - v2 * a2 - v3 * a3;
		const c1 = v0 * a1 + v1 * a0 + v2 * a3 - v3 * a2;
		const c2 = v0 * a2 - v1 * a3 + v2 * a0 + v3 * a1;
		const c3 = v0 * a3 + v1 * a2 - v2 * a1 + v3 * a0;
		// (c V̄), renormalised against rounding drift
		const w0 = c0 * v0 - c1 * v1 - c2 * v2 - c3 * v3;
		const w1 = c0 * v1 + c1 * v0 + c2 * v3 - c3 * v2;
		const w2 = c0 * v2 - c1 * v3 + c2 * v0 + c3 * v1;
		const w3 = c0 * v3 + c1 * v2 - c2 * v1 + c3 * v0;
		const l = Math.hypot(w0, w1, w2, w3);
		u[o] = w0 / l, u[o + 1] = w1 / l, u[o + 2] = w2 / l, u[o + 3] = w3 / l;
	}

	sweep(beta: number, overrelax = 0): void {
		for (let s = 0; s < this.V; s++) for (let m = 0; m < this.D; m++) this.heatbath(s, m, beta);
		for (let k = 0; k < overrelax; k++) for (let s = 0; s < this.V; s++) for (let m = 0; m < this.D; m++) this.overrelax(s, m);
	}

	// ⟨½ Tr U_p⟩ over all plaquettes in all planes
	meanPlaquette(): number {
		let sum = 0, n = 0;
		for (let s = 0; s < this.V; s++)
			for (let m = 0; m < this.D; m++)
				for (let nn = m + 1; nn < this.D; nn++) {
					sum += this.plaquette(s, m, nn)[0];
					n++;
				}
		return sum / n;
	}

	// Path-ordered product along R steps of μ from s; returns [product, end site]
	line(s: number, m: number, R: number): [Q, number] {
		let q: Q = [1, 0, 0, 0];
		for (let i = 0; i < R; i++) {
			q = qmul(q, this.link(s, m));
			s = this.up(s, m);
		}
		return [q, s];
	}

	// ½ Tr of the R×T rectangular loop in the (μ, ν) plane starting at s
	wilsonLoop(s: number, m: number, n: number, R: number, T: number): number {
		const [a, s1] = this.line(s, m, R);
		const [b, s2] = this.line(s1, n, T);
		const [c] = this.line(this.siteOffset(s, n, T), m, R); // bottom→top edge, traversed backwards
		const [d] = this.line(s, n, T);
		void s2;
		return qmul(qmul(a, b), qmul(qconj(c), qconj(d)))[0];
	}

	siteOffset(s: number, m: number, k: number): number {
		for (let i = 0; i < k; i++) s = this.up(s, m);
		return s;
	}

	// Gauge transformation at one site: U_μ(s) → g U_μ(s), U_μ(s−μ) → U_μ(s−μ) ḡ
	gauge(s: number, g: ArrayLike<number>): void {
		const gb = qconj(g);
		for (let m = 0; m < this.D; m++) {
			this.setLink(s, m, qmul(g, this.link(s, m)));
			const b = this.down(s, m);
			this.setLink(b, m, qmul(this.link(b, m), gb));
		}
	}
}

// --- Modified Bessel functions I_n(x), n integer ≥ 0 -----------------------------

// Power series Σ (x/2)^{2k+n} / (k!(k+n)!) for moderate x, the asymptotic
// expansion e^x/√(2πx) Σ (−1)^k a_k(n)/x^k beyond. Both are accurate to
// ~1e-14 relative in their ranges (checked against each other and against
// the Wronskian-type recurrence in the Node checks).
export function besselI(n: number, x: number): number {
	if (x < 0) return (n % 2 ? -1 : 1) * besselI(n, -x);
	if (x === 0) return n === 0 ? 1 : 0;
	if (x < 30 + n * n) {
		let term = (x / 2) ** n;
		for (let k = 1; k <= n; k++) term /= k;
		let sum = term;
		const q = (x * x) / 4;
		for (let k = 1; k < 500; k++) {
			term *= q / (k * (k + n));
			sum += term;
			if (term < sum * 1e-17) break;
		}
		return sum;
	}
	const mu = 4 * n * n;
	let term = 1, sum = 1;
	for (let k = 1; k < 40; k++) {
		const next = (term * -(mu - (2 * k - 1) ** 2)) / (k * 8 * x);
		if (Math.abs(next) > Math.abs(term)) break;
		term = next;
		sum += term;
		if (Math.abs(term) < 1e-17) break;
	}
	return (Math.exp(x) / Math.sqrt(2 * Math.PI * x)) * sum;
}

// Exact 2D infinite-volume plaquette expectation ⟨½ Tr U_p⟩ = I₂(β)/I₁(β)
export const plaq2D = (beta: number): number => (beta < 1e-9 ? beta / 4 : besselI(2, beta) / besselI(1, beta));

// String tension in lattice units for 2D SU(2): W(R,T) = u^{RT}, σ = −ln u
export const sigma2D = (beta: number): number => -Math.log(plaq2D(beta));

// Normalised density of a = ½ Tr U_p for one 2D plaquette: (β/π I₁(β)) √(1−a²) e^{βa}
export function plaqDensity2D(beta: number, a: number): number {
	if (beta < 1e-9) return (2 / Math.PI) * Math.sqrt(Math.max(0, 1 - a * a));
	// Scale out e^β to avoid overflow: I₁(β)e^{−β}
	const i1s = besselI(1, beta) * Math.exp(-beta);
	return (beta / (Math.PI * i1s)) * Math.sqrt(Math.max(0, 1 - a * a)) * Math.exp(beta * (a - 1));
}

// 4D asymptotes for SU(2): strong coupling β/4, weak coupling 1 − 3/(4β)
export const plaq4DStrong = (beta: number): number => beta / 4;
export const plaq4DWeak = (beta: number): number => 1 - 3 / (4 * beta);

// --- Running coupling ----------------------------------------------------------------

// β-function coefficients for SU(N) with n_f Dirac fermions in the fundamental:
// μ dg/dμ = −b₀ g³ − b₁ g⁵, b₀ = (11N/3 − 2n_f/3)/(16π²),
// b₁ = (34N²/3 − 10N n_f/3 − (N²−1) n_f/N)/(16π²)²
export const b0 = (N: number, nf: number): number => (11 * N - 2 * nf) / 3 / (16 * Math.PI ** 2);
export const b1 = (N: number, nf: number): number => ((34 / 3) * N * N - (10 / 3) * N * nf - ((N * N - 1) / N) * nf) / (16 * Math.PI ** 2) ** 2;

// One loop: α(μ) = α₀ / (1 + α₀ (β₀/2π) ln(μ/μ₀)), β₀ = (11N − 2n_f)/3.
// Returns NaN past the Landau pole.
export function alphaOneLoop(N: number, nf: number, alpha0: number, mu0: number, mu: number): number {
	const B = (11 * N - 2 * nf) / 3;
	const d = 1 + ((alpha0 * B) / (2 * Math.PI)) * Math.log(mu / mu0);
	return d > 0 ? alpha0 / d : NaN;
}

// Lattice spacing from the bare coupling (two-loop asymptotic scaling):
// aΛ_L = (b₀g²)^{−b₁/(2b₀²)} exp(−1/(2b₀g²)), pure SU(N), β = 2N/g²
export function latticeSpacing(N: number, beta: number): number {
	const g2 = (2 * N) / beta;
	const B0 = b0(N, 0), B1 = b1(N, 0);
	return (B0 * g2) ** (-B1 / (2 * B0 * B0)) * Math.exp(-1 / (2 * B0 * g2));
}

// --- Statistics ------------------------------------------------------------------------

// Running mean and standard error with binning to absorb autocorrelation
export class Series {
	private xs: number[] = [];
	push(x: number): void {
		this.xs.push(x);
	}
	get n(): number {
		return this.xs.length;
	}
	reset(): void {
		this.xs.length = 0;
	}
	mean(): number {
		let s = 0;
		for (const x of this.xs) s += x;
		return this.xs.length ? s / this.xs.length : NaN;
	}
	// Standard error of the mean from bins of at least 10 consecutive
	// measurements (absorbing short autocorrelations), between 4 and 50 bins
	error(): number {
		const n = this.xs.length;
		if (n < 4) return NaN;
		const nb = Math.max(Math.min(4, n), Math.min(50, Math.floor(n / 10)));
		const b = Math.floor(n / nb);
		const means: number[] = [];
		for (let i = 0; i < nb; i++) {
			let s = 0;
			for (let j = 0; j < b; j++) s += this.xs[i * b + j];
			means.push(s / b);
		}
		const m = means.reduce((a, c) => a + c, 0) / nb;
		const v = means.reduce((a, c) => a + (c - m) ** 2, 0) / (nb - 1);
		return Math.sqrt(v / nb);
	}
}
