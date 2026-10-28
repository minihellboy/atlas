// Pure geometry for the Ehrhart volume demo (no three.js, testable with tsx).
//
// Ehrhart's volume conjecture: if the centroid of a convex body K ⊂ Rⁿ is a
// lattice point and it is the ONLY lattice point in the interior of K, then
// vol(K) ≤ (n+1)ⁿ/n!. Equality holds for the simplex
//   Δₙ = conv{ −𝟙, −𝟙 + (n+1)e₁, …, −𝟙 + (n+1)eₙ },
// whose centroid is the origin and whose interior lattice points are the x ∈ Zⁿ
// with xᵢ > −1 and Σxᵢ < 1, i.e. only x = 0. n = 2: area 9/2; n = 3: 32/3.
//
// Everything here works with explicit vertex lists: convex hulls (2D monotone
// chain, 3D incremental), exact volume/centroid by triangle/tetrahedron
// decomposition, lattice point classification against the facet half-spaces,
// and a simple randomized hill-climber that maximises the volume subject to
// the hypothesis (after translating the centroid to the origin).

export type Vec = number[];

export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function gaussian(rng: () => number): number {
	const u = Math.max(rng(), 1e-12);
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

export function factorial(n: number): number {
	let f = 1;
	for (let i = 2; i <= n; i++) f *= i;
	return f;
}

// (n+1)ⁿ / n!
export const ehrhartBound = (n: number): number => (n + 1) ** n / factorial(n);

// The extremal simplex, centroid at the origin
export function extremalSimplex(n: number): Vec[] {
	const pts: Vec[] = [new Array(n).fill(-1)];
	for (let i = 0; i < n; i++) {
		const v = new Array(n).fill(-1);
		v[i] = n;
		pts.push(v);
	}
	return pts;
}

// A convex polytope in hull form: vertices and facet half-spaces n·x ≤ d
// (n unit). In 3D `faces` are outward triangles (coplanar ones allowed); in
// 2D `faces` are the CCW edges.
export interface Body {
	dim: number;
	verts: Vec[];
	faces: number[][];
	normals: Vec[];
	offsets: number[];
	volume: number;
	centroid: Vec;
}

const EPS = 1e-9;

// --- 2D ----------------------------------------------------------------------

export function hull2(points: Vec[]): Vec[] {
	const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	if (p.length < 3) return p;
	const cross = (o: Vec, a: Vec, b: Vec): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lower: Vec[] = [];
	for (const q of p) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= EPS) lower.pop();
		lower.push(q);
	}
	const upper: Vec[] = [];
	for (let i = p.length - 1; i >= 0; i--) {
		const q = p[i];
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= EPS) upper.pop();
		upper.push(q);
	}
	lower.pop();
	upper.pop();
	return lower.concat(upper); // CCW
}

export function body2(points: Vec[]): Body | null {
	const verts = hull2(points);
	if (verts.length < 3) return null;
	const m = verts.length;
	const faces: number[][] = [];
	const normals: Vec[] = [];
	const offsets: number[] = [];
	let area = 0, cx = 0, cy = 0;
	for (let i = 0; i < m; i++) {
		const a = verts[i], b = verts[(i + 1) % m];
		const cr = a[0] * b[1] - b[0] * a[1];
		area += cr;
		cx += (a[0] + b[0]) * cr;
		cy += (a[1] + b[1]) * cr;
		const ex = b[0] - a[0], ey = b[1] - a[1];
		const len = Math.hypot(ex, ey);
		const n = [ey / len, -ex / len]; // outward for CCW
		faces.push([i, (i + 1) % m]);
		normals.push(n);
		offsets.push(n[0] * a[0] + n[1] * a[1]);
	}
	area /= 2;
	if (area < 1e-9) return null;
	return { dim: 2, verts, faces, normals, offsets, volume: area, centroid: [cx / (6 * area), cy / (6 * area)] };
}

// --- 3D ----------------------------------------------------------------------

function sub3(a: Vec, b: Vec): Vec {
	return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross3(a: Vec, b: Vec): Vec {
	return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot3(a: Vec, b: Vec): number {
	return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// Incremental convex hull. Returns outward triangles indexing into `points`
// (interior points are simply unused), or null if the points are (nearly) flat.
export function hull3(points: Vec[]): number[][] | null {
	const n = points.length;
	if (n < 4) return null;
	// Initial tetrahedron from extreme points
	let i0 = 0;
	for (let i = 1; i < n; i++) if (points[i][0] < points[i0][0]) i0 = i;
	let i1 = -1, best = -1;
	for (let i = 0; i < n; i++) {
		const d = Math.hypot(...sub3(points[i], points[i0]));
		if (d > best) (best = d), (i1 = i);
	}
	let i2 = -1;
	best = -1;
	const e01 = sub3(points[i1], points[i0]);
	for (let i = 0; i < n; i++) {
		const d = Math.hypot(...cross3(e01, sub3(points[i], points[i0])));
		if (d > best) (best = d), (i2 = i);
	}
	if (best < 1e-9) return null;
	const nrm = cross3(e01, sub3(points[i2], points[i0]));
	let i3 = -1;
	best = -1;
	for (let i = 0; i < n; i++) {
		const d = Math.abs(dot3(nrm, sub3(points[i], points[i0])));
		if (d > best) (best = d), (i3 = i);
	}
	if (best < 1e-9) return null;

	type Face = { v: number[]; n: Vec; d: number; alive: boolean };
	const faces: Face[] = [];
	const inner = [0, 1, 2].map((k) => (points[i0][k] + points[i1][k] + points[i2][k] + points[i3][k]) / 4);
	const makeFace = (a: number, b: number, c: number): Face => {
		const nn = cross3(sub3(points[b], points[a]), sub3(points[c], points[a]));
		const len = Math.hypot(nn[0], nn[1], nn[2]) || 1;
		const u = [nn[0] / len, nn[1] / len, nn[2] / len];
		return { v: [a, b, c], n: u, d: dot3(u, points[a]), alive: true };
	};
	for (const [a, b, c] of [
		[i0, i1, i2],
		[i0, i1, i3],
		[i0, i2, i3],
		[i1, i2, i3],
	]) {
		let f = makeFace(a, b, c);
		if (dot3(f.n, inner) > f.d) f = makeFace(a, c, b);
		faces.push(f);
	}

	const scale = Math.max(1, ...points.map((p) => Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2])));
	const tol = 1e-10 * scale;
	for (let p = 0; p < n; p++) {
		if (p === i0 || p === i1 || p === i2 || p === i3) continue;
		const P = points[p];
		const visible: Face[] = [];
		for (const f of faces) if (f.alive && dot3(f.n, P) - f.d > tol) visible.push(f);
		if (!visible.length) continue;
		const edges = new Map<number, [number, number]>();
		for (const f of visible) {
			f.alive = false;
			for (let k = 0; k < 3; k++) {
				const a = f.v[k], b = f.v[(k + 1) % 3];
				const rev = b * n + a;
				if (edges.has(rev)) edges.delete(rev);
				else edges.set(a * n + b, [a, b]);
			}
		}
		for (const [a, b] of edges.values()) faces.push(makeFace(a, b, p));
	}
	return faces.filter((f) => f.alive).map((f) => f.v);
}

export function body3(points: Vec[]): Body | null {
	const tris = hull3(points);
	if (!tris) return null;
	// Reindex to the hull vertices only
	const map = new Map<number, number>();
	const verts: Vec[] = [];
	for (const t of tris) for (const i of t) if (!map.has(i)) map.set(i, verts.length), verts.push(points[i].slice());
	const faces = tris.map((t) => t.map((i) => map.get(i)!));
	const o = [0, 1, 2].map((k) => verts.reduce((s, v) => s + v[k], 0) / verts.length);
	let vol = 0;
	const c = [0, 0, 0];
	const normals: Vec[] = [];
	const offsets: number[] = [];
	for (const [a, b, cc] of faces) {
		const A = verts[a], B = verts[b], C = verts[cc];
		const nn = cross3(sub3(B, A), sub3(C, A));
		const len = Math.hypot(nn[0], nn[1], nn[2]) || 1;
		const u = [nn[0] / len, nn[1] / len, nn[2] / len];
		normals.push(u);
		offsets.push(dot3(u, A));
		const v = dot3(sub3(A, o), cross3(sub3(B, o), sub3(C, o))) / 6;
		vol += v;
		for (let k = 0; k < 3; k++) c[k] += (v * (o[k] + A[k] + B[k] + C[k])) / 4;
	}
	if (vol < 1e-9) return null;
	return { dim: 3, verts, faces, normals, offsets, volume: vol, centroid: c.map((x) => x / vol) };
}

export function makeBody(points: Vec[], dim: number): Body | null {
	return dim === 2 ? body2(points) : body3(points);
}

// Translate so the centroid is at the origin (volume, shape unchanged)
export function centered(b: Body): Body {
	const c = b.centroid;
	const verts = b.verts.map((v) => v.map((x, k) => x - c[k]));
	const offsets = b.offsets.map((d, i) => d - b.normals[i].reduce((s, nk, k) => s + nk * c[k], 0));
	return { ...b, verts, offsets, centroid: c.map(() => 0) };
}

// Max over facets of n·x − d: < 0 inside, 0 on the boundary, > 0 outside
export function slack(b: Body, x: ArrayLike<number>): number {
	let s = -Infinity;
	for (let f = 0; f < b.normals.length; f++) {
		const n = b.normals[f];
		let v = -b.offsets[f];
		for (let k = 0; k < b.dim; k++) v += n[k] * x[k];
		if (v > s) s = v;
	}
	return s;
}

export interface LatticeCount {
	interior: Vec[];
	boundary: Vec[];
}

// Lattice points of b, split into interior and boundary (|slack| ≤ tol)
export function latticePoints(b: Body, tol = 1e-7): LatticeCount {
	const lo: number[] = [], hi: number[] = [];
	for (let k = 0; k < b.dim; k++) {
		lo.push(Math.ceil(Math.min(...b.verts.map((v) => v[k])) - tol));
		hi.push(Math.floor(Math.max(...b.verts.map((v) => v[k])) + tol));
	}
	const interior: Vec[] = [], boundary: Vec[] = [];
	const x = lo.slice();
	const visit = (k: number): void => {
		if (k === b.dim) {
			const s = slack(b, x);
			if (s < -tol) interior.push(x.slice());
			else if (s <= tol) boundary.push(x.slice());
			return;
		}
		for (x[k] = lo[k]; x[k] <= hi[k]; x[k]++) visit(k + 1);
	};
	visit(0);
	return { interior, boundary };
}

// Hypothesis for a body centred at the origin: no interior lattice point
// other than 0 (0 itself is interior since it is the centroid). The tolerance
// is in favour of the body: a lattice point within tol of the boundary counts
// as boundary, so the volume can exceed the true optimum only by O(tol).
export function satisfiesHypothesis(b: Body, tol = 1e-9): boolean {
	const lo: number[] = [], hi: number[] = [];
	for (let k = 0; k < b.dim; k++) {
		lo.push(Math.ceil(Math.min(...b.verts.map((v) => v[k])) - tol));
		hi.push(Math.floor(Math.max(...b.verts.map((v) => v[k])) + tol));
	}
	const x = lo.slice();
	const visit = (k: number): boolean => {
		if (k === b.dim) {
			let zero = true;
			for (let j = 0; j < b.dim; j++) if (x[j] !== 0) zero = false;
			return zero || slack(b, x) >= -tol;
		}
		for (x[k] = lo[k]; x[k] <= hi[k]; x[k]++) if (!visit(k + 1)) return false;
		return true;
	};
	return visit(0);
}

// A centred body scaled by s about its centroid (same facets, offsets × s)
export function scaled(b: Body, s: number): Body {
	return {
		...b,
		verts: b.verts.map((v) => v.map((x) => x * s)),
		offsets: b.offsets.map((d) => d * s),
		volume: b.volume * s ** b.dim,
	};
}

// Gauge function of a centred body: g(x) = max_f (n_f·x)/d_f, so that x lies
// in the interior of sK iff g(x) < s (all offsets d_f > 0 as 0 is interior)
export function gauge(b: Body, x: ArrayLike<number>): number {
	let g = -Infinity;
	for (let f = 0; f < b.normals.length; f++) {
		const n = b.normals[f];
		let v = 0;
		for (let k = 0; k < b.dim; k++) v += n[k] * x[k];
		v /= b.offsets[f];
		if (v > g) g = v;
	}
	return g;
}

// Blow a body up about its centroid as far as the hypothesis allows. Exact:
// the largest admissible scale is s* = min over x ∈ Zⁿ \ {0} of g(x), at which
// the minimising lattice points sit on the boundary. Returned centred.
export function maximalScale(points: Vec[], dim: number): Body | null {
	const b0 = makeBody(points, dim);
	if (!b0) return null;
	const c0 = centered(b0);
	if (Math.min(...c0.offsets) <= 1e-12) return null;
	// Upper bound from the unit vectors, then search the box around s_up·K
	let sUp = Infinity;
	const e = new Array(dim).fill(0);
	for (let k = 0; k < dim; k++) {
		for (const sign of [1, -1]) {
			e[k] = sign;
			sUp = Math.min(sUp, gauge(c0, e));
		}
		e[k] = 0;
	}
	const lo: number[] = [], hi: number[] = [];
	for (let k = 0; k < dim; k++) {
		lo.push(Math.ceil(sUp * Math.min(...c0.verts.map((v) => v[k])) - 1e-9));
		hi.push(Math.floor(sUp * Math.max(...c0.verts.map((v) => v[k])) + 1e-9));
	}
	let best = sUp;
	const x = lo.slice();
	const visit = (k: number): void => {
		if (k === dim) {
			if (x.some((v) => v !== 0)) best = Math.min(best, gauge(c0, x));
			return;
		}
		for (x[k] = lo[k]; x[k] <= hi[k]; x[k]++) visit(k + 1);
	};
	visit(0);
	return scaled(c0, best);
}

// Reference version of maximalScale by bisection (used to cross-check it).
// Scale a body about its centroid as far as the hypothesis allows (bisection
// on the scale factor; the set of interior lattice points only grows with s
// because the centroid stays at the origin). Returned centred.
export function maximalScaleBisect(points: Vec[], dim: number, iters = 30): Body | null {
	const b0 = makeBody(points, dim);
	if (!b0) return null;
	const c0 = centered(b0);
	let lo = 0, hi = 1;
	while (satisfiesHypothesis(scaled(c0, hi))) {
		lo = hi;
		hi *= 2;
		if (hi > 64) return scaled(c0, lo);
	}
	if (lo === 0) {
		lo = hi / 2;
		while (lo > 1e-3 && !satisfiesHypothesis(scaled(c0, lo))) (hi = lo), (lo /= 2);
	}
	for (let i = 0; i < iters; i++) {
		const m = (lo + hi) / 2;
		if (satisfiesHypothesis(scaled(c0, m))) lo = m;
		else hi = m;
	}
	return scaled(c0, lo);
}

export function randomPoints(rng: () => number, dim: number, count: number, radius: number): Vec[] {
	const pts: Vec[] = [];
	for (let i = 0; i < count; i++) {
		const v: Vec = [];
		for (let k = 0; k < dim; k++) v.push(gaussian(rng));
		const len = Math.hypot(...v) || 1;
		const r = radius * (0.6 + 0.4 * rng());
		pts.push(v.map((x) => (x / len) * r));
	}
	return pts;
}

// A random body satisfying the hypothesis, blown up as far as it can go
export function randomCandidate(rng: () => number, dim: number, count = dim + 1 + Math.floor(rng() * (dim === 2 ? 5 : 8))): Body {
	for (;;) {
		const b = maximalScale(randomPoints(rng, dim, count, 1), dim);
		if (b) return b;
	}
}

// --- Hill-climber --------------------------------------------------------------

// Randomised local search (simulated annealing) on vertex lists. A proposal
// moves one vertex, re-centres at the centroid and blows the body up about
// its centroid as far as the hypothesis allows; it is kept if its volume is
// not much smaller than the current one. When a run stops improving it
// restarts from a fresh random body. Every body it ever holds satisfies the
// hypothesis (up to the 1e-9 boundary tolerance).
export class Climber {
	readonly dim: number;
	readonly rng: () => number;
	readonly count: number; // vertex budget
	current!: Body;
	runBest!: Body;
	best!: Body; // over all runs
	sigma = 0.3;
	temperature = 0.15;
	steps = 0;
	accepted = 0;
	restarts = 0;
	patience: number;
	private sinceImprove = 0;

	constructor(dim: number, seed: number, count = dim + 3) {
		this.dim = dim;
		this.count = count;
		this.rng = mulberry32(seed);
		this.patience = dim === 2 ? 500 : 900;
		this.restart();
		this.best = this.current;
	}

	restart(): void {
		this.current = randomCandidate(this.rng, this.dim, this.count);
		this.runBest = this.current;
		this.sigma = 0.3;
		this.temperature = 0.15;
		this.sinceImprove = 0;
		if (this.best) this.restarts++;
	}

	// One proposal; returns true if accepted
	step(): boolean {
		const { rng, dim } = this;
		this.steps++;
		const verts = this.current.verts.map((v) => v.slice());
		// Refill vertices that were swallowed by the hull
		while (verts.length < this.count) {
			const v = verts[Math.floor(rng() * verts.length)];
			verts.push(v.map((x) => 0.7 * x + 0.2 * gaussian(rng)));
		}
		const j = Math.floor(rng() * verts.length);
		for (let k = 0; k < dim; k++) verts[j][k] += this.sigma * gaussian(rng);
		const b = maximalScale(verts, dim);
		let ok = false;
		if (b && b.volume > this.current.volume * (1 - this.temperature * rng())) {
			this.current = b;
			this.accepted++;
			ok = true;
			if (b.volume > this.runBest.volume * 1.001) this.sinceImprove = 0;
			if (b.volume > this.runBest.volume) this.runBest = b;
			if (b.volume > this.best.volume) this.best = b;
		}
		this.sinceImprove++;
		this.sigma = Math.min(0.8, Math.max(0.01, this.sigma * (ok ? 1.05 : 0.98)));
		this.temperature *= 0.998;
		if (this.sinceImprove > this.patience) this.restart();
		return ok;
	}
}

// Points of the Minkowski combination (1−t)A + tB (its hull is convex and
// interpolates the two bodies)
export function minkowskiPoints(a: Vec[], b: Vec[], t: number): Vec[] {
	if (t <= 0) return a;
	if (t >= 1) return b;
	const out: Vec[] = [];
	for (const p of a) for (const q of b) out.push(p.map((x, k) => (1 - t) * x + t * q[k]));
	return out;
}

// A cheap visual morph between two vertex lists: pair every point with the
// nearest point of the other list and interpolate the pairs; the hull of the
// result is hull(A) at t = 0 and hull(B) at t = 1
export function matchedPoints(a: Vec[], b: Vec[], t: number): Vec[] {
	if (t <= 0) return a;
	if (t >= 1) return b;
	const d2 = (p: Vec, q: Vec): number => p.reduce((s, x, k) => s + (x - q[k]) ** 2, 0);
	const nearest = (p: Vec, list: Vec[]): Vec => list.reduce((best, q) => (d2(p, q) < d2(p, best) ? q : best), list[0]);
	const out: Vec[] = [];
	for (const p of a) {
		const q = nearest(p, b);
		out.push(p.map((x, k) => (1 - t) * x + t * q[k]));
	}
	for (const q of b) {
		const p = nearest(q, a);
		out.push(p.map((x, k) => (1 - t) * x + t * q[k]));
	}
	return out;
}
