// Pure math for the Sendov demo (no three.js, so it can be checked from node).
//
// Complex numbers are stored as flat arrays [re0, im0, re1, im1, ...].
// p(z) = Π (z − r_k) is monic of degree n; its critical points are the n − 1
// roots of p′. We find them with the Aberth–Ehrlich iteration on the
// coefficients of p′ (simultaneous Newton with mutual repulsion), warm-started
// from the previous frame so the points move continuously while roots move.
//
// Clusters: an m-fold root of p′ is only determined to about ε^{1/m} in double
// precision (for zⁿ − 1, n = 12 that is ~0.04, clearly visible). The centroid
// of such a cluster is well conditioned, so groups of critical points whose
// spread is at the rounding level for their size are snapped to their centroid.

export type C = Float64Array;

// Coefficients of Π (z − r_k), lowest degree first: out[2i], out[2i+1] = a_i, length n + 1
export function polyFromRoots(roots: ArrayLike<number>, n: number, out = new Float64Array(2 * (n + 1))): Float64Array {
	out.fill(0);
	out[0] = 1;
	for (let k = 0; k < n; k++) {
		const rr = roots[2 * k], ri = roots[2 * k + 1];
		// multiply by (z − r): new a_i = a_{i−1} − r a_i, from the top down
		for (let i = k + 1; i >= 0; i--) {
			let re = i > 0 ? out[2 * (i - 1)] : 0;
			let im = i > 0 ? out[2 * (i - 1) + 1] : 0;
			if (i <= k) {
				const ar = out[2 * i], ai = out[2 * i + 1];
				re -= rr * ar - ri * ai;
				im -= rr * ai + ri * ar;
			}
			out[2 * i] = re;
			out[2 * i + 1] = im;
		}
	}
	return out;
}

// Derivative coefficients: degree d -> d − 1
export function derivative(a: ArrayLike<number>, d: number, out = new Float64Array(2 * d)): Float64Array {
	for (let i = 1; i <= d; i++) {
		out[2 * (i - 1)] = i * a[2 * i];
		out[2 * (i - 1) + 1] = i * a[2 * i + 1];
	}
	return out;
}

// Horner: p(z) and p′(z) for coefficients a of degree d. Writes [pr, pi, dr, di] into out.
export function hornerWithDerivative(a: ArrayLike<number>, d: number, zr: number, zi: number, out: number[]): void {
	let pr = a[2 * d], pi = a[2 * d + 1];
	let dr = 0, di = 0;
	for (let i = d - 1; i >= 0; i--) {
		// d = d z + p ; p = p z + a_i
		const ndr = dr * zr - di * zi + pr;
		const ndi = dr * zi + di * zr + pi;
		dr = ndr;
		di = ndi;
		const npr = pr * zr - pi * zi + a[2 * i];
		const npi = pr * zi + pi * zr + a[2 * i + 1];
		pr = npr;
		pi = npi;
	}
	out[0] = pr;
	out[1] = pi;
	out[2] = dr;
	out[3] = di;
}

const tmp4 = [0, 0, 0, 0];

// Rounding-error bound for |p(z)| from Horner: ~ ε Σ |a_i| |z|^i
function hornerBound(a: ArrayLike<number>, d: number, r: number): number {
	let b = Math.hypot(a[2 * d], a[2 * d + 1]);
	for (let i = d - 1; i >= 0; i--) b = b * r + Math.hypot(a[2 * i], a[2 * i + 1]);
	return b;
}

// Aberth–Ehrlich on coefficients a (degree d, a_d ≠ 0); z holds d initial
// guesses and receives the roots. Returns the number of iterations used,
// or −1 if it did not converge.
export function aberth(a: ArrayLike<number>, d: number, z: Float64Array, maxIter = 300, tol = 1e-12): number {
	if (d === 0) return 0;
	if (d === 1) {
		// −a0 / a1
		const ar = a[0], ai = a[1], br = a[2], bi = a[3];
		const den = br * br + bi * bi;
		z[0] = -(ar * br + ai * bi) / den;
		z[1] = -(ai * br - ar * bi) / den;
		return 0;
	}
	for (let it = 0; it < maxIter; it++) {
		let maxStep = 0;
		let active = 0;
		for (let j = 0; j < d; j++) {
			const zr = z[2 * j], zi = z[2 * j + 1];
			hornerWithDerivative(a, d, zr, zi, tmp4);
			const pr = tmp4[0], pi = tmp4[1], dr = tmp4[2], di = tmp4[3];
			if (pr === 0 && pi === 0) continue;
			// Count roots whose |p(z)| is not yet at the rounding level (we keep
			// refining all of them so clusters stay centred)
			if (Math.hypot(pr, pi) > 8e-16 * (2 * d + 1) * hornerBound(a, d, Math.hypot(zr, zi))) active++;
			// w = p / p′
			const dd = dr * dr + di * di;
			if (dd === 0) {
				// stationary point of p: nudge
				z[2 * j] += 1e-3;
				z[2 * j + 1] += 1e-3;
				maxStep = Math.max(maxStep, 1e-3);
				continue;
			}
			const wr = (pr * dr + pi * di) / dd;
			const wi = (pi * dr - pr * di) / dd;
			// s = Σ_{i≠j} 1 / (z_j − z_i)
			let sr = 0, si = 0;
			for (let i = 0; i < d; i++) {
				if (i === j) continue;
				const xr = zr - z[2 * i], xi = zi - z[2 * i + 1];
				const xx = xr * xr + xi * xi;
				if (xx === 0) continue;
				sr += xr / xx;
				si -= xi / xx;
			}
			// step = w / (1 − w s)
			const qr = 1 - (wr * sr - wi * si);
			const qi = -(wr * si + wi * sr);
			const qq = qr * qr + qi * qi;
			if (qq === 0) continue;
			const stepR = (wr * qr + wi * qi) / qq;
			const stepI = (wi * qr - wr * qi) / qq;
			z[2 * j] = zr - stepR;
			z[2 * j + 1] = zi - stepI;
			const s = Math.hypot(stepR, stepI) / Math.max(1, Math.hypot(zr, zi));
			if (s > maxStep) maxStep = s;
		}
		if (!(maxStep === maxStep)) return -1; // NaN
		if (active === 0 || maxStep < tol) return it + 1;
	}
	return -1;
}

// Initial guesses: a circle around the centroid (critical points share the roots' centroid)
export function initialGuesses(roots: ArrayLike<number>, n: number, z: Float64Array): void {
	let cr = 0, ci = 0;
	for (let k = 0; k < n; k++) {
		cr += roots[2 * k];
		ci += roots[2 * k + 1];
	}
	cr /= n;
	ci /= n;
	const m = n - 1;
	for (let j = 0; j < m; j++) {
		const t = (2 * Math.PI * j) / m + 0.4;
		z[2 * j] = cr + 0.6 * Math.cos(t);
		z[2 * j + 1] = ci + 0.6 * Math.sin(t);
	}
}

// Snap clusters of nearly coincident critical points (spread at the rounding
// level for their multiplicity) to their centroid. In place.
export function snapClusters(z: Float64Array, m: number): void {
	if (m < 2) return;
	const parent = new Int32Array(m);
	for (let i = 0; i < m; i++) parent[i] = i;
	const find = (i: number): number => {
		while (parent[i] !== i) i = parent[i] = parent[parent[i]];
		return i;
	};
	// Link pairs closer than the loosest possible threshold, then validate per group
	const loose = 0.12;
	for (let i = 0; i < m; i++)
		for (let j = i + 1; j < m; j++)
			if (Math.hypot(z[2 * i] - z[2 * j], z[2 * i + 1] - z[2 * j + 1]) < loose) parent[find(i)] = find(j);
	const size = new Int32Array(m);
	const cx = new Float64Array(m), cy = new Float64Array(m);
	for (let i = 0; i < m; i++) {
		const r = find(i);
		size[r]++;
		cx[r] += z[2 * i];
		cy[r] += z[2 * i + 1];
	}
	for (let r = 0; r < m; r++) {
		if (size[r] < 2 || find(r) !== r) continue;
		const gx = cx[r] / size[r], gy = cy[r] / size[r];
		let spread = 0;
		for (let i = 0; i < m; i++) if (find(i) === r) spread = Math.max(spread, Math.hypot(z[2 * i] - gx, z[2 * i + 1] - gy));
		// an s-fold root moves by ~ (relative coefficient error)^{1/s}
		if (spread < 2 * Math.pow(4e-15, 1 / size[r])) {
			for (let i = 0; i < m; i++)
				if (find(i) === r) {
					z[2 * i] = gx;
					z[2 * i + 1] = gy;
				}
		}
	}
}

// Critical point solver with warm start. Keeps its own buffers.
export class CriticalSolver {
	n = 0;
	coeffs = new Float64Array(0);
	dcoeffs = new Float64Array(0);
	crit = new Float64Array(0); // n − 1 critical points (snapped)
	raw = new Float64Array(0); // unsnapped Aberth state used for warm start
	iterations = 0;

	solve(roots: ArrayLike<number>, n: number): Float64Array {
		if (n !== this.n) {
			this.n = n;
			this.coeffs = new Float64Array(2 * (n + 1));
			this.dcoeffs = new Float64Array(2 * n);
			this.raw = new Float64Array(2 * Math.max(0, n - 1));
			this.crit = new Float64Array(2 * Math.max(0, n - 1));
			initialGuesses(roots, n, this.raw);
		}
		polyFromRoots(roots, n, this.coeffs);
		derivative(this.coeffs, n, this.dcoeffs);
		const m = n - 1;
		// Separate exact coincidences in the warm start (Aberth needs distinct guesses)
		for (let i = 0; i < m; i++)
			for (let j = 0; j < i; j++)
				if (Math.hypot(this.raw[2 * i] - this.raw[2 * j], this.raw[2 * i + 1] - this.raw[2 * j + 1]) < 1e-9) {
					const t = 2.399 * i;
					this.raw[2 * i] += 1e-4 * Math.cos(t);
					this.raw[2 * i + 1] += 1e-4 * Math.sin(t);
				}
		let it = aberth(this.dcoeffs, m, this.raw);
		if (it < 0 || !this.raw.every(Number.isFinite)) {
			initialGuesses(roots, n, this.raw);
			it = aberth(this.dcoeffs, m, this.raw, 1000);
		}
		this.iterations = it;
		this.crit.set(this.raw);
		snapClusters(this.crit, m);
		return this.crit;
	}
}

export interface Distances {
	d: Float64Array; // per root: distance to the nearest critical point
	nearest: Int32Array; // index of that critical point
	worst: number; // root attaining the max
	max: number;
}

export function sendovDistances(roots: ArrayLike<number>, n: number, crit: ArrayLike<number>, out?: Distances): Distances {
	const res = out ?? { d: new Float64Array(12), nearest: new Int32Array(12), worst: 0, max: 0 };
	if (res.d.length < n) {
		res.d = new Float64Array(n);
		res.nearest = new Int32Array(n);
	}
	res.max = -1;
	res.worst = 0;
	for (let k = 0; k < n; k++) {
		let best = Infinity, bi = -1;
		for (let j = 0; j < n - 1; j++) {
			const dist = Math.hypot(roots[2 * k] - crit[2 * j], roots[2 * k + 1] - crit[2 * j + 1]);
			if (dist < best) {
				best = dist;
				bi = j;
			}
		}
		res.d[k] = best;
		res.nearest[k] = bi;
		if (best > res.max) {
			res.max = best;
			res.worst = k;
		}
	}
	return res;
}

// Convex hull (Andrew's monotone chain) of n points; returns indices counter-clockwise
export function convexHull(pts: ArrayLike<number>, n: number): number[] {
	const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => pts[2 * a] - pts[2 * b] || pts[2 * a + 1] - pts[2 * b + 1]);
	if (n < 3) return idx;
	const cross = (o: number, a: number, b: number): number =>
		(pts[2 * a] - pts[2 * o]) * (pts[2 * b + 1] - pts[2 * o + 1]) - (pts[2 * a + 1] - pts[2 * o + 1]) * (pts[2 * b] - pts[2 * o]);
	const lower: number[] = [];
	for (const i of idx) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], i) <= 1e-15) lower.pop();
		lower.push(i);
	}
	const upper: number[] = [];
	for (let t = idx.length - 1; t >= 0; t--) {
		const i = idx[t];
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], i) <= 1e-15) upper.pop();
		upper.push(i);
	}
	lower.pop();
	upper.pop();
	return lower.concat(upper);
}

// Signed distance-ish test: is (x, y) inside the CCW hull (with tolerance)?
export function insideHull(pts: ArrayLike<number>, hull: number[], x: number, y: number, tol = 1e-9): boolean {
	const h = hull.length;
	if (h === 0) return false;
	if (h === 1) return Math.hypot(x - pts[2 * hull[0]], y - pts[2 * hull[0] + 1]) < tol * 10 + 1e-7;
	if (h === 2) {
		const ax = pts[2 * hull[0]], ay = pts[2 * hull[0] + 1], bx = pts[2 * hull[1]], by = pts[2 * hull[1] + 1];
		const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey);
		const t = ((x - ax) * ex + (y - ay) * ey) / (L * L);
		const dist = Math.abs((x - ax) * ey - (y - ay) * ex) / L;
		return t > -1e-7 && t < 1 + 1e-7 && dist < 1e-7;
	}
	for (let i = 0; i < h; i++) {
		const a = hull[i], b = hull[(i + 1) % h];
		const ax = pts[2 * a], ay = pts[2 * a + 1];
		const ex = pts[2 * b] - ax, ey = pts[2 * b + 1] - ay;
		const c = (ex * (y - ay) - ey * (x - ax)) / Math.hypot(ex, ey);
		if (c < -tol) return false;
	}
	return true;
}

// Small seeded PRNG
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

export function clampToDisk(roots: Float64Array, k: number): void {
	const x = roots[2 * k], y = roots[2 * k + 1];
	const r = Math.hypot(x, y);
	if (r > 1) {
		roots[2 * k] = x / r;
		roots[2 * k + 1] = y / r;
	}
}

// --- Presets -------------------------------------------------------------------

export type PresetName = 'roots of unity' | 'zⁿ − z' | 'random' | 'clustered' | 'boundary root' | 'two clusters' | 'near-extremal';

export function makePreset(name: PresetName, n: number, rand: () => number): Float64Array {
	const r = new Float64Array(2 * n);
	const gauss = (): number => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
	const put = (k: number, x: number, y: number): void => {
		r[2 * k] = x;
		r[2 * k + 1] = y;
		clampToDisk(r, k);
	};
	const uniformDisk = (k: number): void => {
		const rad = Math.sqrt(rand()), t = 2 * Math.PI * rand();
		put(k, rad * Math.cos(t), rad * Math.sin(t));
	};
	switch (name) {
		case 'roots of unity':
			// zⁿ − 1: the equality case, all critical points at 0
			for (let k = 0; k < n; k++) put(k, Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n));
			break;
		case 'zⁿ − z':
			// z(z^{n−1} − 1): the root at 0 has its nearest critical point at distance n^{−1/(n−1)}
			put(0, 0, 0);
			for (let k = 1; k < n; k++) put(k, Math.cos((2 * Math.PI * k) / (n - 1)), Math.sin((2 * Math.PI * k) / (n - 1)));
			break;
		case 'random':
			for (let k = 0; k < n; k++) uniformDisk(k);
			break;
		case 'clustered': {
			const t = 2 * Math.PI * rand();
			const cx = 0.45 * Math.cos(t), cy = 0.45 * Math.sin(t);
			for (let k = 0; k < n - 1; k++) put(k, cx + 0.12 * gauss(), cy + 0.12 * gauss());
			// one root far from the cluster, on the opposite side
			put(n - 1, -Math.cos(t) * 0.97, -Math.sin(t) * 0.97);
			break;
		}
		case 'boundary root': {
			put(0, 1, 0);
			for (let k = 1; k < n; k++) uniformDisk(k);
			break;
		}
		case 'two clusters': {
			const t = 2 * Math.PI * rand();
			for (let k = 0; k < n; k++) {
				const s = k % 2 ? 1 : -1;
				put(k, s * 0.7 * Math.cos(t) + 0.1 * gauss(), s * 0.7 * Math.sin(t) + 0.1 * gauss());
			}
			break;
		}
		case 'near-extremal': {
			// zⁿ − 1 with every root nudged inward a little
			for (let k = 0; k < n; k++) {
				const t = (2 * Math.PI * k) / n + 0.05 * gauss();
				const rad = 1 - 0.08 * rand();
				put(k, rad * Math.cos(t), rad * Math.sin(t));
			}
			break;
		}
	}
	return r;
}

// --- Adversary ------------------------------------------------------------------

// Simulated annealing on root positions to maximise D = max_k dist(z_k, crit).
// Single-root Gaussian moves (sometimes pushed onto the unit circle), step size
// and temperature shrinking over a fixed budget. Plain search, no knowledge of
// the extremal polynomials is built in.
export class Adversary {
	readonly n: number;
	readonly total: number;
	x: Float64Array; // current state
	cur: number;
	best: Float64Array;
	bestD: number;
	steps = 0;
	private solver = new CriticalSolver();
	private y: Float64Array;
	private dist?: Distances;
	private rand: () => number;
	private T0: number;

	constructor(roots: ArrayLike<number>, n: number, seed = 1, total = 30000, T0 = 0.05) {
		this.n = n;
		this.T0 = T0;
		this.total = total;
		this.x = Float64Array.from({ length: 2 * n }, (_, i) => roots[i]);
		this.y = new Float64Array(2 * n);
		this.best = this.x.slice();
		this.rand = mulberry32(seed);
		this.cur = this.bestD = this.evaluate(this.x);
	}

	get done(): boolean {
		return this.steps >= this.total;
	}

	evaluate(r: Float64Array): number {
		const crit = this.solver.solve(r, this.n);
		this.dist = sendovDistances(r, this.n, crit, this.dist);
		return this.dist.max;
	}

	step(count: number): void {
		const { n, x, y, rand } = this;
		for (let s = 0; s < count && this.steps < this.total; s++, this.steps++) {
			const f = 1 - this.steps / this.total;
			const T = this.T0 * f * f * f;
			y.set(x);
			const k = Math.floor(rand() * n);
			const g = Math.sqrt(-2 * Math.log(1 - rand())), t = 2 * Math.PI * rand();
			const sigma = 0.2 * (0.05 + f * f);
			y[2 * k] += sigma * g * Math.cos(t);
			y[2 * k + 1] += sigma * g * Math.sin(t);
			if (rand() < 0.2) {
				const m = Math.hypot(y[2 * k], y[2 * k + 1]) || 1;
				y[2 * k] /= m;
				y[2 * k + 1] /= m;
			}
			clampToDisk(y, k);
			const d = this.evaluate(y);
			if (d >= this.cur || rand() < Math.exp((d - this.cur) / Math.max(T, 1e-12))) {
				x.set(y);
				this.cur = d;
				if (d > this.bestD) {
					this.bestD = d;
					this.best.set(y);
				}
			}
		}
	}
}
