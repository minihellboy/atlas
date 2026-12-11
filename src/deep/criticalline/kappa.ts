// Main terms of the mollified second moment in Levinson's method, and the
// lower bound for the proportion of zeros on the critical line they give.
//
//   κ ≥ 1 − (1/R) log c + o(1),     c = lim (1/T) ∫_1^T |V ψ(σ0 + it)|² dt,
//
// with V(s) = Q(−(1/L) d/ds) ζ(s), L = log T, σ0 = 1/2 − R/L and ψ a mollifier
// of length y = T^θ. Formulas are transcribed from
//   Bui, Conrey, Young, "More than 41% of the zeros of the zeta function are on
//   the critical line", Acta Arith. 150 (2011), arXiv:1002.4127v2:
//   (3.2) = Conrey's c1 (Theorem 2 of Conrey 1989, as quoted by BCY Theorem 3.1).
// Multi-piece main terms (BCY (3.4), (3.6); Kühn–Robles–Zeindler (1.6)–(1.8)) are
// not implemented: a transcription did not reproduce the published constants.
// Young, "A short proof of Levinson's theorem", arXiv:1002.4403v1, (1.3), writes
// c1 as 1 + (1/θ) ∫∫ e^{2Rv} (d/dx [e^{Rθx} P(x+u) Q(v+θx)]_{x=0})² du dv.

// --- polynomials -----------------------------------------------------------------

// Coefficients in increasing degree: [a0, a1, a2, ...]
export type Poly = number[];

export function pval(p: Poly, x: number): number {
	let v = 0;
	for (let i = p.length - 1; i >= 0; i--) v = v * x + p[i];
	return v;
}

export function pder(p: Poly): Poly {
	const d: Poly = [];
	for (let i = 1; i < p.length; i++) d.push(i * p[i]);
	return d.length ? d : [0];
}

export function padd(a: Poly, b: Poly): Poly {
	const n = Math.max(a.length, b.length);
	return Array.from({ length: n }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));
}

export function pscale(a: Poly, k: number): Poly {
	return a.map((c) => c * k);
}

export function pmul(a: Poly, b: Poly): Poly {
	const out = new Array(a.length + b.length - 1).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
	return out;
}

export function ppow(a: Poly, k: number): Poly {
	let r: Poly = [1];
	for (let i = 0; i < k; i++) r = pmul(r, a);
	return r;
}

// Σ c_k (1 − 2x)^{k}: the basis BCY and PRZZ use for Q
export function fromOneMinusTwoX(coeffs: Record<number, number>): Poly {
	let r: Poly = [0];
	for (const [k, c] of Object.entries(coeffs)) r = padd(r, pscale(ppow([1, -2], Number(k)), c));
	return r;
}

// Σ c_k x(1 − x)^{k-1} + ...: PRZZ write P1 as x + Σ a_k x(1−x)^k
export function fromXOneMinusX(coeffs: Record<number, number>): Poly {
	let r: Poly = [0];
	for (const [k, c] of Object.entries(coeffs)) r = padd(r, pscale(pmul([0, 1], ppow([1, -1], Number(k))), c));
	return r;
}

// --- Gauss–Legendre on [0, 1] ---------------------------------------------------------

const glCache = new Map<number, [Float64Array, Float64Array]>();

export function gaussLegendre(n: number): [Float64Array, Float64Array] {
	const hit = glCache.get(n);
	if (hit) return hit;
	const x = new Float64Array(n), w = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
		let dp = 0;
		for (let it = 0; it < 100; it++) {
			let p0 = 1, p1 = z;
			for (let k = 2; k <= n; k++) {
				const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k;
				p0 = p1;
				p1 = p2;
			}
			dp = (n * (z * p1 - p0)) / (z * z - 1);
			const dz = p1 / dp;
			z -= dz;
			if (Math.abs(dz) < 1e-16) break;
		}
		// map [-1, 1] → [0, 1]
		x[i] = (1 - z) / 2;
		w[i] = 1 / ((1 - z * z) * dp * dp);
	}
	glCache.set(n, [x, w]);
	return [x, w];
}

// --- Conrey's single-piece constant c1 (BCY (3.2)) ------------------------------------

export interface Mollifier {
	P: Poly; // P(0) = 0, P(1) = 1
	Q: Poly; // Q(0) = 1, Q(x) + Q(1 − x) constant
	R: number;
	theta: number;
}

export function c1(m: Mollifier, n = 40): number {
	const [x, w] = gaussLegendre(n);
	const dP = pder(m.P), dQ = pder(m.Q);
	const { R, theta: th } = m;
	let s = 0;
	for (let j = 0; j < n; j++) {
		const v = x[j];
		const q = pval(m.Q, v), dq = pval(dQ, v), e = Math.exp(2 * R * v);
		let inner = 0;
		for (let i = 0; i < n; i++) {
			const u = x[i];
			const p = pval(m.P, u);
			const f = q * pval(dP, u) + th * dq * p + th * R * q * p;
			inner += w[i] * f * f;
		}
		s += w[j] * e * inner;
	}
	return 1 + s / th;
}

export const kappaFrom = (c: number, R: number): number => 1 - Math.log(c) / R;

export const kappa1 = (m: Mollifier): number => kappaFrom(c1(m), m.R);

// --- published parameter sets --------------------------------------------------------------

// Levinson's setting as Young states it: P(x) = x, Q(x) = 1 − x, θ = 1/2, R = 1.3,
// "c(P, Q, R, θ) = 2.35…, and κ ≥ 0.34…" (arXiv:1002.4403v1, after (1.3)).
export const LEVINSON: Mollifier = { P: [0, 1], Q: [1, -1], R: 1.3, theta: 0.5 };

// --- optimisation ------------------------------------------------------------------------------

// Nelder–Mead on a few parameters; deterministic, no allocation tricks
export function nelderMead(f: (x: number[]) => number, x0: number[], step: number[], iters = 2000, tol = 1e-13): { x: number[]; f: number } {
	const n = x0.length;
	let pts = [x0.slice()];
	for (let i = 0; i < n; i++) {
		const p = x0.slice();
		p[i] += step[i];
		pts.push(p);
	}
	let vals = pts.map(f);
	for (let k = 0; k < iters; k++) {
		const order = vals.map((v, i) => [v, i] as [number, number]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
		pts = order.map((i) => pts[i]);
		vals = order.map((i) => vals[i]);
		if (Math.abs(vals[n] - vals[0]) < tol) break;
		const cen = new Array(n).fill(0);
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cen[j] += pts[i][j] / n;
		const along = (t: number) => cen.map((c, j) => c + t * (pts[n][j] - c));
		const xr = along(-1), fr = f(xr);
		if (fr < vals[0]) {
			const xe = along(-2), fe = f(xe);
			if (fe < fr) { pts[n] = xe; vals[n] = fe; } else { pts[n] = xr; vals[n] = fr; }
		} else if (fr < vals[n - 1]) {
			pts[n] = xr; vals[n] = fr;
		} else {
			const xc = fr < vals[n] ? along(-0.5) : along(0.5);
			const fc = f(xc);
			if (fc < Math.min(fr, vals[n])) { pts[n] = xc; vals[n] = fc; } else {
				for (let i = 1; i <= n; i++) {
					pts[i] = pts[i].map((v, j) => pts[0][j] + 0.5 * (v - pts[0][j]));
					vals[i] = f(pts[i]);
				}
			}
		}
	}
	let best = 0;
	for (let i = 1; i <= n; i++) if (vals[i] < vals[best]) best = i;
	return { x: pts[best], f: vals[best] };
}

// Conrey's parametrisation: P(x) = x + Σ_{k=1}^{p} a_k x(1−x)^k (so P(0) = 0, P(1) = 1),
// Q(x) = q0 + Σ_{odd k ≤ 2q−1} q_k (1 − 2x)^k with Q(0) = 1 (so Q(x) + Q(1−x) = 2 q0).
export interface Shape {
	pTerms: number;
	qTerms: number; // number of odd powers; 1 gives a linear Q (simple zeros)
}

export function buildP(a: number[]): Poly {
	const c: Record<number, number> = { 0: 1 };
	a.forEach((v, i) => (c[i + 1] = (c[i + 1] ?? 0) + v));
	return fromXOneMinusX(c);
}

export function buildQ(q: number[]): Poly {
	// q = odd coefficients q1, q3, ...; q0 fixed by Q(0) = 1
	const c: Record<number, number> = {};
	let sum = 0;
	q.forEach((v, i) => {
		c[2 * i + 1] = v;
		sum += v;
	});
	c[0] = 1 - sum;
	return fromOneMinusTwoX(c);
}

export interface Optimum {
	kappa: number;
	R: number;
	P: Poly;
	Q: Poly;
	a: number[];
	q: number[];
}

export function optimise(theta: number, shape: Shape, start?: { R: number; a: number[]; q: number[] }, iters = 3000): Optimum {
	const a0 = start?.a ?? new Array(shape.pTerms).fill(0);
	const q0 = start?.q ?? [0.5, ...new Array(shape.qTerms - 1).fill(0)];
	const x0 = [start?.R ?? 1.3, ...a0.slice(0, shape.pTerms), ...q0.slice(0, shape.qTerms)];
	while (x0.length < 1 + shape.pTerms + shape.qTerms) x0.push(0);
	const split = (x: number[]) => ({ R: x[0], a: x.slice(1, 1 + shape.pTerms), q: x.slice(1 + shape.pTerms) });
	const f = (x: number[]): number => {
		const s = split(x);
		if (s.R <= 0.05 || s.R > 5) return 10;
		const k = kappa1({ P: buildP(s.a), Q: buildQ(s.q), R: s.R, theta });
		return Number.isFinite(k) ? -k : 10;
	};
	let r = nelderMead(f, x0, x0.map((_, i) => (i === 0 ? 0.2 : 0.3)), iters);
	r = nelderMead(f, r.x, r.x.map((_, i) => (i === 0 ? 0.05 : 0.05)), iters);
	const s = split(r.x);
	return { kappa: -r.f, R: s.R, P: buildP(s.a), Q: buildQ(s.q), a: s.a, q: s.q };
}
