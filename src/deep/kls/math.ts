// Pure maths behind the KLS deep dive (no DOM): exact halving cuts of convex
// polygons, a grid discretisation of the Neumann Laplacian with its Fiedler
// vector and sweep cuts, isotropic samplers in high dimension, the history of
// bounds on the KLS constant, iterated logarithms, and one step of Eldan's
// stochastic localization on a grid.

export type Pt = [number, number];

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

export function gauss(r: () => number): number {
	let u = 0;
	while (u === 0) u = r();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

// --- Convex polygons --------------------------------------------------------------

export function convexHull(points: Pt[]): Pt[] {
	const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	if (p.length < 3) return p;
	const cross = (o: Pt, a: Pt, b: Pt): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lower: Pt[] = [], upper: Pt[] = [];
	for (const q of p) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
		lower.push(q);
	}
	for (let i = p.length - 1; i >= 0; i--) {
		const q = p[i];
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
		upper.push(q);
	}
	return lower.slice(0, -1).concat(upper.slice(0, -1)); // counter-clockwise
}

export function area(poly: Pt[]): number {
	let s = 0;
	for (let i = 0; i < poly.length; i++) {
		const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
		s += x0 * y1 - x1 * y0;
	}
	return s / 2;
}

// Mean and covariance of the uniform measure on a polygon (exact, by fan triangulation)
export function moments(poly: Pt[]): { area: number; mean: Pt; cov: [number, number, number] } {
	let A = 0, mx = 0, my = 0, sxx = 0, sxy = 0, syy = 0;
	const [ox, oy] = poly[0];
	for (let i = 1; i + 1 < poly.length; i++) {
		const P = [poly[0], poly[i], poly[i + 1]];
		const a = ((P[1][0] - ox) * (P[2][1] - oy) - (P[2][0] - ox) * (P[1][1] - oy)) / 2;
		const cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3;
		A += a;
		mx += a * cx;
		my += a * cy;
		// ∫ x x^T over a triangle = a/12 (Σ v v^T + 9 c c^T)
		let xx = 0, xy = 0, yy = 0;
		for (const [x, y] of P) {
			xx += x * x;
			xy += x * y;
			yy += y * y;
		}
		sxx += (a / 12) * (xx + 9 * cx * cx);
		sxy += (a / 12) * (xy + 9 * cx * cy);
		syy += (a / 12) * (yy + 9 * cy * cy);
	}
	mx /= A;
	my /= A;
	return { area: A, mean: [mx, my], cov: [sxx / A - mx * mx, sxy / A - mx * my, syy / A - my * my] };
}

// Eigenvalues (descending) and the top eigenvector of a symmetric 2×2 [a, b, c] = [[a, b], [b, c]]
export function eig2([a, b, c]: [number, number, number]): { l1: number; l2: number; v: Pt } {
	const m = (a + c) / 2, d = Math.hypot((a - c) / 2, b);
	const l1 = m + d, l2 = m - d;
	const v: Pt = Math.abs(b) > 1e-14 ? [l1 - c, b] : a >= c ? [1, 0] : [0, 1];
	const n = Math.hypot(v[0], v[1]);
	return { l1, l2, v: [v[0] / n, v[1] / n] };
}

// Part of the polygon with ⟨x, u⟩ ≤ s (Sutherland–Hodgman against one half-plane)
export function clipHalf(poly: Pt[], u: Pt, s: number): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i < poly.length; i++) {
		const P = poly[i], Q = poly[(i + 1) % poly.length];
		const dp = P[0] * u[0] + P[1] * u[1] - s, dq = Q[0] * u[0] + Q[1] * u[1] - s;
		if (dp <= 0) out.push(P);
		if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
			const t = dp / (dp - dq);
			out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
		}
	}
	return out;
}

// Chord of the convex polygon on the line ⟨x, u⟩ = s
export function chord(poly: Pt[], u: Pt, s: number): [Pt, Pt] | null {
	const hits: Pt[] = [];
	for (let i = 0; i < poly.length; i++) {
		const P = poly[i], Q = poly[(i + 1) % poly.length];
		const dp = P[0] * u[0] + P[1] * u[1] - s, dq = Q[0] * u[0] + Q[1] * u[1] - s;
		if ((dp <= 0 && dq > 0) || (dp > 0 && dq <= 0)) {
			const t = dp / (dp - dq);
			hits.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
		}
	}
	return hits.length >= 2 ? [hits[0], hits[1]] : null;
}

export interface FlatCut {
	theta: number; // direction of the normal u = (cos θ, sin θ)
	s: number; // the halving line is ⟨x, u⟩ = s
	length: number; // chord length
	h: number; // Cheeger ratio of the cut: (length / area) / (1/2)
	sigma: number; // standard deviation of ⟨X, u⟩
	ends: [Pt, Pt];
}

// The halving line in direction θ, by bisection on the offset (area is monotone in s)
export function halvingCut(poly: Pt[], theta: number, mom = moments(poly)): FlatCut {
	const u: Pt = [Math.cos(theta), Math.sin(theta)];
	let lo = Infinity, hi = -Infinity;
	for (const [x, y] of poly) {
		const p = x * u[0] + y * u[1];
		lo = Math.min(lo, p);
		hi = Math.max(hi, p);
	}
	for (let k = 0; k < 60; k++) {
		const mid = (lo + hi) / 2;
		if (area(clipHalf(poly, u, mid)) < mom.area / 2) lo = mid;
		else hi = mid;
	}
	const s = (lo + hi) / 2;
	const ends = chord(poly, u, s)!;
	const length = Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]);
	const [a, b, c] = mom.cov;
	const sigma = Math.sqrt(a * u[0] * u[0] + 2 * b * u[0] * u[1] + c * u[1] * u[1]);
	return { theta, s, length, h: (2 * length) / mom.area, sigma, ends };
}

export function regularPolygon(k: number, r: number, rot = 0, sx = 1, sy = 1): Pt[] {
	return Array.from({ length: k }, (_, i) => {
		const a = rot + (2 * Math.PI * i) / k;
		return [sx * r * Math.cos(a), sy * r * Math.sin(a)] as Pt;
	});
}

export function insideConvex(poly: Pt[], x: number, y: number): boolean {
	for (let i = 0; i < poly.length; i++) {
		const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
		if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) return false;
	}
	return true;
}

// --- Grid discretisation: Neumann Laplacian, Fiedler vector, sweep cuts --------------

// N × N cell centres over [-R, R]²; cells whose centre is inside belong to the domain
export interface Grid {
	N: number;
	R: number;
	h: number; // cell side
	mask: Uint8Array; // N*N
	cells: Int32Array; // grid index of each domain cell
	index: Int32Array; // grid index -> domain cell, or -1
	nbr: Int32Array; // 4 neighbours per domain cell (domain indices, -1 if absent)
}

export function makeGrid(inside: (x: number, y: number) => boolean, N: number, R: number): Grid {
	const h = (2 * R) / N;
	const mask = new Uint8Array(N * N);
	const index = new Int32Array(N * N).fill(-1);
	const list: number[] = [];
	for (let j = 0; j < N; j++)
		for (let i = 0; i < N; i++)
			if (inside(-R + (i + 0.5) * h, -R + (j + 0.5) * h)) {
				mask[j * N + i] = 1;
				index[j * N + i] = list.length;
				list.push(j * N + i);
			}
	const cells = Int32Array.from(list);
	const nbr = new Int32Array(cells.length * 4).fill(-1);
	cells.forEach((g, k) => {
		const i = g % N, j = (g / N) | 0;
		const cand = [i > 0 ? g - 1 : -1, i < N - 1 ? g + 1 : -1, j > 0 ? g - N : -1, j < N - 1 ? g + N : -1];
		cand.forEach((c, q) => (nbr[k * 4 + q] = c >= 0 ? index[c] : -1));
	});
	return { N, R, h, mask, cells, index, nbr };
}

export const cellXY = (g: Grid, k: number): Pt => {
	const c = g.cells[k];
	return [-g.R + ((c % g.N) + 0.5) * g.h, -g.R + (((c / g.N) | 0) + 0.5) * g.h];
};

// y = L x for the graph Laplacian with Neumann (missing-neighbour) boundary, scaled by 1/h²
export function applyLaplacian(g: Grid, x: Float64Array, y: Float64Array): void {
	const inv = 1 / (g.h * g.h);
	for (let k = 0; k < g.cells.length; k++) {
		let s = 0;
		for (let q = 0; q < 4; q++) {
			const m = g.nbr[k * 4 + q];
			if (m >= 0) s += x[k] - x[m];
		}
		y[k] = s * inv;
	}
}

const dot = (a: Float64Array, b: Float64Array): number => {
	let s = 0;
	for (let i = 0; i < a.length; i++) s += a[i] * b[i];
	return s;
};
const center = (a: Float64Array): void => {
	let m = 0;
	for (let i = 0; i < a.length; i++) m += a[i];
	m /= a.length;
	for (let i = 0; i < a.length; i++) a[i] -= m;
};

// Conjugate gradients for L x = b on the mean-zero subspace (L is PSD with kernel = constants
// on a connected domain)
function cg(g: Grid, b: Float64Array, x: Float64Array, tol: number, maxIt: number): number {
	const n = b.length;
	const r = new Float64Array(n), p = new Float64Array(n), Ap = new Float64Array(n);
	applyLaplacian(g, x, Ap);
	for (let i = 0; i < n; i++) r[i] = b[i] - Ap[i];
	center(r);
	p.set(r);
	let rr = dot(r, r);
	const bb = dot(b, b);
	let it = 0;
	for (; it < maxIt && rr > tol * tol * bb; it++) {
		applyLaplacian(g, p, Ap);
		const alpha = rr / dot(p, Ap);
		for (let i = 0; i < n; i++) {
			x[i] += alpha * p[i];
			r[i] -= alpha * Ap[i];
		}
		const rr2 = dot(r, r);
		const beta = rr2 / rr;
		rr = rr2;
		for (let i = 0; i < n; i++) p[i] = r[i] + beta * p[i];
	}
	return it;
}

export interface Fiedler {
	f: Float64Array; // unit-norm, mean-zero eigenvector on the domain cells
	lambda: number; // Rayleigh quotient ≈ smallest non-zero Neumann eigenvalue
	residual: number; // ‖L f − λ f‖ / λ
	orth: number; // |mean of f| (should be ~0)
}

// Inverse iteration started from a linear function along `start`
export function fiedler(g: Grid, start: Pt, iters = 12): Fiedler {
	const n = g.cells.length;
	let f = new Float64Array(n);
	const r = rng(7);
	for (let k = 0; k < n; k++) {
		const [x, y] = cellXY(g, k);
		f[k] = x * start[0] + y * start[1] + 0.05 * (r() - 0.5);
	}
	center(f);
	let norm = Math.sqrt(dot(f, f));
	for (let i = 0; i < n; i++) f[i] /= norm;
	const Lf = new Float64Array(n);
	for (let it = 0; it < iters; it++) {
		const x = new Float64Array(n);
		cg(g, f, x, 1e-7, 4000);
		center(x);
		norm = Math.sqrt(dot(x, x));
		for (let i = 0; i < n; i++) x[i] /= norm;
		f = x;
	}
	applyLaplacian(g, f, Lf);
	const lambda = dot(f, Lf);
	let res = 0, mean = 0;
	for (let i = 0; i < n; i++) {
		res += (Lf[i] - lambda * f[i]) ** 2;
		mean += f[i];
	}
	return { f, lambda, residual: Math.sqrt(res) / lambda, orth: Math.abs(mean / n) };
}

// Euclidean length of the level set {f = s} inside the domain, by marching squares over the
// dual squares whose four corners are domain cells (linear interpolation along edges)
export function levelLength(g: Grid, f: Float64Array, s: number): number {
	const { N, index, h } = g;
	let L = 0;
	const xs = [0, 0, 0, 0], ys = [0, 0, 0, 0];
	for (let j = 0; j + 1 < N; j++)
		for (let i = 0; i + 1 < N; i++) {
			const a = index[j * N + i], b = index[j * N + i + 1], c = index[(j + 1) * N + i + 1], d = index[(j + 1) * N + i];
			if (a < 0 || b < 0 || c < 0 || d < 0) continue;
			const v = [f[a] - s, f[b] - s, f[c] - s, f[d] - s];
			const cx = [0, 1, 1, 0], cy = [0, 0, 1, 1];
			let m = 0;
			for (let e = 0; e < 4; e++) {
				const p = v[e], q = v[(e + 1) & 3];
				if ((p < 0) !== (q < 0)) {
					const t = p / (p - q);
					xs[m] = cx[e] + t * (cx[(e + 1) & 3] - cx[e]);
					ys[m] = cy[e] + t * (cy[(e + 1) & 3] - cy[e]);
					m++;
				}
			}
			if (m === 2) L += Math.hypot(xs[1] - xs[0], ys[1] - ys[0]);
			else if (m === 4) L += Math.hypot(xs[1] - xs[0], ys[1] - ys[0]) + Math.hypot(xs[3] - xs[2], ys[3] - ys[2]);
		}
	return L * h;
}

// Segments of the level set {f = s} as flat [x0, y0, x1, y1, ...] in world coordinates
export function levelSegments(g: Grid, f: Float64Array, s: number): number[] {
	const { N, index, h, R } = g;
	const out: number[] = [];
	const cx = [0, 1, 1, 0], cy = [0, 0, 1, 1];
	for (let j = 0; j + 1 < N; j++)
		for (let i = 0; i + 1 < N; i++) {
			const ids = [index[j * N + i], index[j * N + i + 1], index[(j + 1) * N + i + 1], index[(j + 1) * N + i]];
			if (ids.some((k) => k < 0)) continue;
			const v = ids.map((k) => f[k] - s);
			for (let e = 0; e < 4; e++) {
				const p = v[e], q = v[(e + 1) & 3];
				if ((p < 0) !== (q < 0)) {
					const t = p / (p - q);
					out.push(-R + (i + 0.5 + cx[e] + t * (cx[(e + 1) & 3] - cx[e])) * h, -R + (j + 0.5 + cy[e] + t * (cy[(e + 1) & 3] - cy[e])) * h);
				}
			}
			if (out.length % 4) out.length -= 2; // odd crossings cannot happen; keep pairs aligned
		}
	return out;
}

export interface Sweep {
	mass: number[]; // μ{f < s}
	ratio: number[]; // Cheeger ratio μ⁺ / min(μ, 1 − μ)
	levels: number[];
	best: number; // index of the smallest ratio
}

// Sweep the level sets {f < s} at mass fractions between lo and hi
export function sweep(g: Grid, f: Float64Array, steps = 60, lo = 0.08, hi = 0.92): Sweep {
	const sorted = Float64Array.from(f).sort();
	const n = sorted.length;
	const total = n * g.h * g.h;
	const out: Sweep = { mass: [], ratio: [], levels: [], best: 0 };
	for (let k = 0; k <= steps; k++) {
		const q = lo + ((hi - lo) * k) / steps;
		const idx = Math.min(n - 2, Math.max(0, Math.round(q * n)));
		const s = (sorted[idx] + sorted[idx + 1]) / 2;
		const m = (idx + 1) / n;
		const ratio = levelLength(g, f, s) / total / Math.min(m, 1 - m);
		out.mass.push(m);
		out.ratio.push(ratio);
		out.levels.push(s);
		if (ratio < out.ratio[out.best]) out.best = k;
	}
	return out;
}

export function gridMoments(g: Grid): { mean: Pt; cov: [number, number, number]; diam: number } {
	const n = g.cells.length;
	let mx = 0, my = 0;
	for (let k = 0; k < n; k++) {
		const [x, y] = cellXY(g, k);
		mx += x;
		my += y;
	}
	mx /= n;
	my /= n;
	let a = 0, b = 0, c = 0;
	for (let k = 0; k < n; k++) {
		const [x, y] = cellXY(g, k);
		a += (x - mx) ** 2;
		b += (x - mx) * (y - my);
		c += (y - my) ** 2;
	}
	// Diameter over boundary cells (cells with a missing neighbour), corners included
	const bnd: Pt[] = [];
	for (let k = 0; k < n; k++) {
		let edge = false;
		for (let q = 0; q < 4; q++) if (g.nbr[k * 4 + q] < 0) edge = true;
		if (edge) bnd.push(cellXY(g, k));
	}
	let diam = 0;
	for (let i = 0; i < bnd.length; i++) for (let j = i + 1; j < bnd.length; j++) diam = Math.max(diam, Math.hypot(bnd[i][0] - bnd[j][0], bnd[i][1] - bnd[j][1]));
	return { mean: [mx, my], cov: [a / n, b / n, c / n], diam: diam + g.h };
}

// --- Shapes in the plane ---------------------------------------------------------------

export type Inside = (x: number, y: number) => boolean;

// Two discs of radius r at (±c, 0) joined by a corridor of half-width w
export const dumbbell = (r: number, c: number, w: number): Inside => (x, y) =>
	(x + c) ** 2 + y * y <= r * r || (x - c) ** 2 + y * y <= r * r || (Math.abs(x) <= c && Math.abs(y) <= w);

// Its convex hull: a stadium
export const stadium = (r: number, c: number): Inside => (x, y) => (Math.abs(x) <= c ? Math.abs(y) <= r : (Math.abs(x) - c) ** 2 + y * y <= r * r);

// --- High-dimensional isotropic samplers -----------------------------------------------

export type Dist = 'cube' | 'gauss' | 'ball' | 'l1' | 'exp';

export const DISTS: { id: Dist; label: string }[] = [
	{ id: 'ball', label: 'ball' },
	{ id: 'cube', label: 'cube' },
	{ id: 'gauss', label: 'Gaussian' },
	{ id: 'l1', label: 'ℓ₁ ball (cross-polytope)' },
	{ id: 'exp', label: 'exponential coordinates' },
];

// One isotropic sample (mean 0, covariance I) written into x
export function sample(dist: Dist, x: Float64Array, r: () => number): void {
	const n = x.length;
	if (dist === 'cube') for (let i = 0; i < n; i++) x[i] = Math.sqrt(3) * (2 * r() - 1);
	else if (dist === 'gauss') for (let i = 0; i < n; i++) x[i] = gauss(r);
	else if (dist === 'exp') for (let i = 0; i < n; i++) x[i] = -Math.log(1 - r()) - 1;
	else if (dist === 'ball') {
		// Uniform direction times radius U^{1/n}; E x₁² = 1/(n+2) on the unit ball
		let s = 0;
		for (let i = 0; i < n; i++) {
			x[i] = gauss(r);
			s += x[i] * x[i];
		}
		const k = (Math.pow(r(), 1 / n) * Math.sqrt(n + 2)) / Math.sqrt(s);
		for (let i = 0; i < n; i++) x[i] *= k;
	} else {
		// Uniform on the unit ℓ₁ ball: (Y₁..Yₙ)/(Σ|Yᵢ| + Z), Yᵢ Laplace, Z exponential
		// (Barthe–Guédon–Mendelson–Naor); E x₁² = 2/((n+1)(n+2))
		let s = -Math.log(1 - r());
		for (let i = 0; i < n; i++) {
			const e = -Math.log(1 - r());
			x[i] = r() < 0.5 ? e : -e;
			s += e;
		}
		const k = Math.sqrt(((n + 1) * (n + 2)) / 2) / s;
		for (let i = 0; i < n; i++) x[i] *= k;
	}
}

export type Quad = 'id' | 'diag' | 'rank';

export interface QuadForm {
	// Q(x) = xᵀ M x for a symmetric M, and ‖M‖²_HS = tr M²
	q: (x: Float64Array) => number;
	hs2: number;
}

export function quadForm(kind: Quad, n: number, seed: number): QuadForm {
	const r = rng(seed);
	if (kind === 'id') return { q: (x) => dot(x, x), hs2: n };
	if (kind === 'diag') {
		const m = Float64Array.from({ length: n }, () => 2 * r() - 1);
		return { q: (x) => x.reduce((s, v, i) => s + m[i] * v * v, 0), hs2: dot(m, m) };
	}
	// M = Σ d_k v_k v_kᵀ with orthonormal v_k (Gram–Schmidt), so tr M² = Σ d_k²
	const K = Math.min(4, n);
	const V: Float64Array[] = [];
	for (let k = 0; k < K; k++) {
		const v = Float64Array.from({ length: n }, () => gauss(r));
		for (const w of V) {
			const c = dot(v, w);
			for (let i = 0; i < n; i++) v[i] -= c * w[i];
		}
		const nv = Math.sqrt(dot(v, v));
		for (let i = 0; i < n; i++) v[i] /= nv;
		V.push(v);
	}
	const d = Array.from({ length: K }, (_, k) => (k % 2 ? -1 : 1) * (0.5 + r()));
	return { q: (x) => V.reduce((s, v, k) => s + d[k] * dot(v, x) ** 2, 0), hs2: d.reduce((s, v) => s + v * v, 0) };
}

// --- History of the bound on ψₙ (universal constants set to 1) ---------------------------

const ln = Math.log;
export const logStar = (x: number): number => {
	let k = 0;
	while (x > 1) {
		x = ln(x);
		k++;
	}
	return k;
};

// ln n is passed instead of n so that n = 10^200 stays representable
export interface Bound {
	year: string;
	who: string;
	text: string;
	lnPsi: (lnN: number) => number;
}

export const BOUNDS: Bound[] = [
	{ year: '1995', who: 'Kannan–Lovász–Simonovits', text: '√n', lnPsi: (L) => L / 2 },
	{ year: '2011', who: 'Bobkov; Guédon–Milman', text: 'n^(5/12)', lnPsi: (L) => (5 / 12) * L },
	{ year: '2013', who: 'Eldan', text: 'n^(1/3) √log n', lnPsi: (L) => L / 3 + 0.5 * ln(L) },
	{ year: '2017', who: 'Lee–Vempala', text: 'n^(1/4)', lnPsi: (L) => L / 4 },
	{ year: '2021', who: 'Chen', text: 'e^√(log n·loglog n)', lnPsi: (L) => Math.sqrt(L * ln(Math.max(L, Math.E))) },
	{ year: '2022', who: 'Klartag–Lehec', text: 'log⁵ n', lnPsi: (L) => 5 * ln(L) },
	{ year: '2022', who: 'Jambulapati–Lee–Vempala', text: 'log^3.2226 n', lnPsi: (L) => 3.2226 * ln(L) },
	{ year: '2023', who: 'Klartag', text: '√log n', lnPsi: (L) => 0.5 * ln(L) },
	{ year: 'Jul 2026', who: 'Letwin', text: 'log^(1/4) n', lnPsi: (L) => 0.25 * ln(L) },
	{ year: '1 Oct 2026', who: 'Song–Zhang v1', text: '4^(log* n)', lnPsi: (L) => logStar(L) * ln(4) + ln(4) }, // log*(n) = 1 + log*(ln n)
	{ year: '4 Oct 2026', who: 'Song–Zhang v2; Bizeul–Klartag–Lehec', text: 'O(1)', lnPsi: () => 0 },
];

// --- Iterated logarithms of the 2026 proof -----------------------------------------------

// ℓ₀(x) = x, ℓᵣ₊₁(x) = log(e + ℓᵣ(x)); takes ln x to handle huge x
export function iterLog(r: number, lnX: number): number {
	if (r === 0) return Math.exp(lnX);
	let v = Math.log(Math.E + Math.exp(Math.min(lnX, 700)));
	if (lnX > 700) v = lnX; // log(e + x) = log x to double precision here
	for (let k = 1; k < r; k++) v = Math.log(Math.E + v);
	return v;
}

// --- Stochastic localization on a grid ----------------------------------------------------

export interface Localizer {
	t: number;
	c: Pt; // the tilt: density ∝ p(x) exp(⟨c, x⟩ − t|x|²/2)
	w: Float64Array; // current normalised weights on the grid
	mean: Pt;
	cov: [number, number, number];
}

// Weights, barycentre and covariance of the tilted measure
export function tilt(logp: Float64Array, xs: Float64Array, ys: Float64Array, L: Localizer): void {
	const n = logp.length;
	let mx = -Infinity;
	for (let i = 0; i < n; i++) {
		const v = logp[i] + L.c[0] * xs[i] + L.c[1] * ys[i] - (L.t / 2) * (xs[i] * xs[i] + ys[i] * ys[i]);
		L.w[i] = v;
		if (v > mx) mx = v;
	}
	let s = 0, ax = 0, ay = 0;
	for (let i = 0; i < n; i++) {
		const e = L.w[i] === -Infinity ? 0 : Math.exp(L.w[i] - mx);
		L.w[i] = e;
		s += e;
		ax += e * xs[i];
		ay += e * ys[i];
	}
	ax /= s;
	ay /= s;
	let a = 0, b = 0, c = 0;
	for (let i = 0; i < n; i++) {
		const e = (L.w[i] /= s);
		const dx = xs[i] - ax, dy = ys[i] - ay;
		a += e * dx * dx;
		b += e * dx * dy;
		c += e * dy * dy;
	}
	L.mean = [ax, ay];
	L.cov = [a, b, c];
}

// One Euler–Maruyama step of Eldan's process with C_t = I (Lee–Vempala / Klartag form):
// dc = a_t dt + dW_t, where a_t is the barycentre of the current measure
export function localizeStep(logp: Float64Array, xs: Float64Array, ys: Float64Array, L: Localizer, dt: number, r: () => number): void {
	const sq = Math.sqrt(dt);
	L.c = [L.c[0] + L.mean[0] * dt + sq * gauss(r), L.c[1] + L.mean[1] * dt + sq * gauss(r)];
	L.t += dt;
	tilt(logp, xs, ys, L);
}
