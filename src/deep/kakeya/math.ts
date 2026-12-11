// Pure mathematics for the Kakeya deep dive (no DOM, so the tests can run it
// under node): exact areas of Perron trees, tubes in the plane and in space,
// finite fields GF(p^k), Kakeya sets over them, Dvir's interpolation step in
// exact arithmetic, and the Heisenberg set in F_{q²}³.

// ---------------------------------------------------------------- utilities

// Deterministic generator (mulberry32) so every figure and test is repeatable
export function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function binom(n: number, k: number): number {
	if (k < 0 || k > n) return 0;
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return Math.round(r);
}

// Least-squares slope of y against x
export function slope(xs: number[], ys: number[]): number {
	const n = xs.length;
	const mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
	let sxy = 0, sxx = 0;
	for (let i = 0; i < n; i++) {
		sxy += (xs[i] - mx) * (ys[i] - my);
		sxx += (xs[i] - mx) ** 2;
	}
	return sxy / sxx;
}

// ------------------------------------------------------------- Perron trees

// One tree, as in the lab's Kakeya scene (src/scenes/kakeya/geometry.ts):
// the equilateral triangle of height 1 with apex (0, 1) and base on y = 0,
// apex angle 60°, cut into 2^k thin triangles that are slid horizontally.
// Stage j pairs consecutive groups of 2^j triangles; the right half of a
// group of base width W slides left by W/2·(1 + α^(j−1) − 2α^j). After the
// first stage this is the classical lemma: the two halves cover the original
// triangle scaled by α plus two slivers of area (1 − α)²|T| each.
export const HALF_BASE = Math.tan(Math.PI / 6);
export const TRIANGLE_AREA = HALF_BASE; // ½ · base 2/√3 · height 1

export function perronOffsets(k: number, alpha: number): Float64Array {
	const n = 1 << k, w = (2 * HALF_BASE) / n, out = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		let v = 0;
		for (let j = 1; j <= k; j++)
			if ((i >> (j - 1)) & 1) v -= ((w * (1 << j)) / 2) * (1 + alpha ** (j - 1) - 2 * alpha ** j);
		out[i] = v;
	}
	return out;
}

// A good α for depth k, the fit used by the lab scene
export const autoAlpha = (k: number): number => (k <= 0 ? 1 : 1 - 0.7 / Math.pow(k + 3, 0.6));

export interface Tree {
	k: number;
	alpha: number;
	apex: Float64Array; // apex x of each thin triangle (apex height 1)
	x0: Float64Array; // base interval [x0, x1] at height 0
	x1: Float64Array;
}

export function perronTree(k: number, alpha: number, slide = 1): Tree {
	const n = 1 << k, off = perronOffsets(k, alpha);
	const apex = new Float64Array(n), x0 = new Float64Array(n), x1 = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		const v = off[i] * slide;
		apex[i] = v;
		x0[i] = v - HALF_BASE + (2 * HALF_BASE * i) / n;
		x1[i] = v - HALF_BASE + (2 * HALF_BASE * (i + 1)) / n;
	}
	return { k, alpha, apex, x0, x1 };
}

// Length of the union of the tree's horizontal sections at depth s below the
// apex (height 1 − s): triangle i is the interval [apex + s(x0 − apex), apex + s(x1 − apex)]
export function treeSection(t: Tree, s: number, order?: Int32Array, left?: Float64Array): number {
	const n = t.apex.length;
	const idx = order ?? Int32Array.from({ length: n }, (_, i) => i);
	const L = left ?? new Float64Array(n);
	for (let i = 0; i < n; i++) L[i] = t.apex[i] + s * (t.x0[i] - t.apex[i]);
	// insertion sort by left end (nearly sorted between nearby s)
	for (let a = 1; a < n; a++) {
		const v = idx[a], lv = L[v];
		let b = a - 1;
		while (b >= 0 && L[idx[b]] > lv) {
			idx[b + 1] = idx[b];
			b--;
		}
		idx[b + 1] = v;
	}
	let total = 0, lo = -Infinity, hi = -Infinity;
	for (let a = 0; a < n; a++) {
		const i = idx[a], l = L[i], r = t.apex[i] + s * (t.x1[i] - t.apex[i]);
		if (l > hi) {
			if (hi > lo) total += hi - lo;
			lo = l;
			hi = r;
		} else if (r > hi) hi = r;
	}
	if (hi > lo) total += hi - lo;
	return total;
}

// Exact area of the union of the 2^k triangles. Every section is a union of
// intervals whose ends move linearly in s, so the section length is linear in
// s between consecutive crossings of two end lines; the midpoint rule is exact
// on each such piece. (Exact up to floating-point rounding.)
export function treeArea(t: Tree): { area: number; pieces: number } {
	const n = t.apex.length;
	const c: number[] = [], m: number[] = [];
	for (let i = 0; i < n; i++) {
		c.push(t.apex[i], t.apex[i]);
		m.push(t.x0[i] - t.apex[i], t.x1[i] - t.apex[i]);
	}
	const cutList: number[] = [0, 1];
	for (let a = 0; a < c.length; a++)
		for (let b = a + 1; b < c.length; b++) {
			const dm = m[a] - m[b];
			if (dm === 0) continue;
			const s = (c[b] - c[a]) / dm;
			if (s > 1e-12 && s < 1 - 1e-12) cutList.push(s);
		}
	const cuts = Float64Array.from(cutList).sort();
	const order = Int32Array.from({ length: n }, (_, i) => i), left = new Float64Array(n);
	let area = 0, pieces = 0;
	for (let i = 0; i + 1 < cuts.length; i++) {
		const a = cuts[i], b = cuts[i + 1];
		if (b - a < 1e-13) continue;
		area += (b - a) * treeSection(t, (a + b) / 2, order, left);
		pieces++;
	}
	return { area, pieces };
}

// Independent check by the midpoint rule on `rows` sections
export function treeAreaScan(t: Tree, rows: number): number {
	let a = 0;
	for (let r = 0; r < rows; r++) a += treeSection(t, (r + 0.5) / rows);
	return a / rows;
}

// Upper bound from the lemma: α^(2k) + Σ_j 2(1 − α)² α^(2(j−1)), in units of |T|
export function treeBound(k: number, alpha: number): number {
	let s = alpha ** (2 * k);
	for (let j = 1; j <= k; j++) s += 2 * (1 - alpha) ** 2 * alpha ** (2 * (j - 1));
	return s;
}

// Index of the thin triangle whose fan contains the needle from its apex to
// base offset a (relative to the apex), a ∈ [−H, H]
export const triangleOf = (k: number, a: number): number =>
	Math.min((1 << k) - 1, Math.max(0, Math.floor(((a + HALF_BASE) / (2 * HALF_BASE)) * (1 << k))));

// ------------------------------------------------------- tubes in the plane

export interface Tubes2 {
	n: number;
	delta: number;
	cx: Float64Array; // centre
	cy: Float64Array;
	ux: Float64Array; // unit direction
	uy: Float64Array;
	theta: Float64Array; // direction angle in [0, π)
}

export type Config2 = 'bush' | 'random' | 'perron';

// N = ⌊1/δ⌋ unit segments with directions π/N apart, thickened to 1 × δ
// rectangles. bush: all centred at 0. random: centres uniform in [−½, ½]².
// perron: three Perron trees rotated by 0°, 60°, 120° (each covering 60° of
// directions), each segment running from the apex of its thin triangle.
export function tubes2(config: Config2, delta: number, seed = 1): Tubes2 {
	const n = Math.floor(1 / delta);
	const T: Tubes2 = { n, delta, cx: new Float64Array(n), cy: new Float64Array(n), ux: new Float64Array(n), uy: new Float64Array(n), theta: new Float64Array(n) };
	const r = rng(seed);
	const k = Math.max(0, Math.round(Math.log2(n / 3)));
	const off = perronOffsets(k, autoAlpha(k));
	let lo = Infinity, hi = -Infinity;
	off.forEach((v, i) => {
		lo = Math.min(lo, v - HALF_BASE + (2 * HALF_BASE * i) / off.length);
		hi = Math.max(hi, v - HALF_BASE + (2 * HALF_BASE * (i + 1)) / off.length);
	});
	const treeMid = (lo + hi) / 2;
	for (let i = 0; i < n; i++) {
		const th = ((i + 0.5) * Math.PI) / n;
		T.theta[i] = th;
		T.ux[i] = Math.cos(th);
		T.uy[i] = Math.sin(th);
		if (config === 'bush') continue;
		if (config === 'random') {
			T.cx[i] = r() - 0.5;
			T.cy[i] = r() - 0.5;
			continue;
		}
		// Three copies of one tree, rotated by 0°, 60°, 120°. In the tree's frame the
		// needle runs down from the apex (v, 1) to the base point (v + a, 0), as an
		// undirected line at angle 60° + φ with φ ∈ [0°, 60°); copy c turns it by c·60°.
		const local = (((th - Math.PI / 3) % Math.PI) + Math.PI) % Math.PI;
		const c = Math.min(2, Math.floor(local / (Math.PI / 3)));
		const psi = (4 * Math.PI) / 3 + (local - (c * Math.PI) / 3); // downward direction
		const a = -Math.cos(psi) / Math.sin(psi);
		const mx = off[triangleOf(k, a)] + 0.5 * Math.cos(psi) - treeMid, my = 1 + 0.5 * Math.sin(psi) - 1 / 3;
		const cr = Math.cos((c * Math.PI) / 3), sr = Math.sin((c * Math.PI) / 3);
		T.cx[i] = cr * mx - sr * my;
		T.cy[i] = sr * mx + cr * my;
	}
	if (config === 'perron') {
		// centre on the bounding box of the segment ends
		let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
		for (let i = 0; i < n; i++)
			for (const s of [-0.5, 0.5]) {
				const x = T.cx[i] + s * T.ux[i], y = T.cy[i] + s * T.uy[i];
				x0 = Math.min(x0, x);
				x1 = Math.max(x1, x);
				y0 = Math.min(y0, y);
				y1 = Math.max(y1, y);
			}
		for (let i = 0; i < n; i++) {
			T.cx[i] -= (x0 + x1) / 2;
			T.cy[i] -= (y0 + y1) / 2;
		}
	}
	return T;
}

// Corners of tube i, counterclockwise
export function tubeCorners(T: Tubes2, i: number): number[] {
	const hx = 0.5 * T.ux[i], hy = 0.5 * T.uy[i], wx = (-T.uy[i] * T.delta) / 2, wy = (T.ux[i] * T.delta) / 2;
	const x = T.cx[i], y = T.cy[i];
	return [x - hx - wx, y - hy - wy, x + hx - wx, y + hy - wy, x + hx + wx, y + hy + wy, x - hx + wx, y - hy + wy];
}

export function polygonArea(p: number[]): number {
	let s = 0;
	const n = p.length / 2;
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		s += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1];
	}
	return Math.abs(s) / 2;
}

// Sutherland–Hodgman: the intersection of two convex polygons (ccw)
export function clipConvex(subject: number[], clip: number[]): number[] {
	let out = subject;
	const m = clip.length / 2;
	for (let e = 0; e < m && out.length; e++) {
		const ax = clip[2 * e], ay = clip[2 * e + 1], bx = clip[(2 * e + 2) % clip.length], by = clip[(2 * e + 3) % clip.length];
		const side = (x: number, y: number): number => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
		const inp = out;
		out = [];
		const n = inp.length / 2;
		for (let i = 0; i < n; i++) {
			const px = inp[2 * i], py = inp[2 * i + 1], qx = inp[(2 * i + 2) % inp.length], qy = inp[(2 * i + 3) % inp.length];
			const sp = side(px, py), sq = side(qx, qy);
			if (sp >= 0) out.push(px, py);
			if ((sp >= 0) !== (sq >= 0)) {
				const t = sp / (sp - sq);
				out.push(px + t * (qx - px), py + t * (qy - py));
			}
		}
	}
	return out;
}

export interface Pairs {
	sum: number; // Σ_{i≠j} |T_i ∩ T_j| (each unordered pair counted twice)
	angle: Float32Array; // angle between the pair, for the pairs that meet
	area: Float32Array;
}

// Every pairwise intersection, exactly (convex clipping)
export function pairIntersections(T: Tubes2): Pairs {
	const n = T.n, corners = Array.from({ length: n }, (_, i) => tubeCorners(T, i));
	const angles: number[] = [], areas: number[] = [];
	let sum = 0;
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) {
			const dx = T.cx[i] - T.cx[j], dy = T.cy[i] - T.cy[j];
			if (dx * dx + dy * dy > (1 + T.delta) ** 2) continue;
			const a = polygonArea(clipConvex(corners[i], corners[j]));
			if (a <= 0) continue;
			sum += 2 * a;
			let th = Math.abs(T.theta[i] - T.theta[j]);
			if (th > Math.PI / 2) th = Math.PI - th;
			angles.push(th);
			areas.push(a);
		}
	return { sum, angle: Float32Array.from(angles), area: Float32Array.from(areas) };
}

// Union area and multiplicities on a grid of pixel size h: each pixel centre
// is tested against the rectangles crossing its row
export interface Raster {
	area: number;
	maxMult: number;
	w: number;
	h: number;
	x0: number;
	y0: number;
	px: number;
	mult: Uint16Array;
}

export function rasterUnion(T: Tubes2, px: number, extent?: number): Raster {
	let R = extent ?? 0;
	if (!extent) for (let i = 0; i < T.n; i++) R = Math.max(R, Math.abs(T.cx[i]) + 0.5 + T.delta, Math.abs(T.cy[i]) + 0.5 + T.delta);
	const w = Math.ceil((2 * R) / px), x0 = -R, y0 = -R;
	const mult = new Uint16Array(w * w);
	for (let i = 0; i < T.n; i++) {
		const c = tubeCorners(T, i);
		let ylo = Infinity, yhi = -Infinity;
		for (let k = 1; k < 8; k += 2) {
			ylo = Math.min(ylo, c[k]);
			yhi = Math.max(yhi, c[k]);
		}
		const r0 = Math.max(0, Math.ceil((ylo - y0) / px - 0.5)), r1 = Math.min(w - 1, Math.floor((yhi - y0) / px - 0.5));
		for (let r = r0; r <= r1; r++) {
			const y = y0 + (r + 0.5) * px;
			// x-interval of the convex quadrilateral on this row
			let xl = Infinity, xr = -Infinity;
			for (let e = 0; e < 4; e++) {
				const ax = c[2 * e], ay = c[2 * e + 1], bx = c[(2 * e + 2) % 8], by = c[(2 * e + 3) % 8];
				if ((ay <= y && by >= y) || (by <= y && ay >= y)) {
					if (ay === by) {
						xl = Math.min(xl, ax, bx);
						xr = Math.max(xr, ax, bx);
					} else {
						const x = ax + ((y - ay) / (by - ay)) * (bx - ax);
						xl = Math.min(xl, x);
						xr = Math.max(xr, x);
					}
				}
			}
			const c0 = Math.max(0, Math.ceil((xl - x0) / px - 0.5)), c1 = Math.min(w - 1, Math.floor((xr - x0) / px - 0.5));
			for (let col = c0; col <= c1; col++) mult[r * w + col]++;
		}
	}
	let count = 0, maxMult = 0;
	for (let i = 0; i < mult.length; i++) {
		if (mult[i]) count++;
		if (mult[i] > maxMult) maxMult = mult[i];
	}
	return { area: count * px * px, maxMult, w, h: w, x0, y0, px, mult };
}

// Córdoba's L² inequality: |⋃T| ≥ (Σ|T|)² / ∫(Σ 1_T)², and ∫(Σ 1_T)² = Σ|T| + Σ_{i≠j}|T_i ∩ T_j|
export function cordoba(T: Tubes2, pairs: Pairs): { total: number; l2: number; bound: number } {
	const total = T.n * T.delta;
	const l2 = total + pairs.sum;
	return { total, l2, bound: (total * total) / l2 };
}

// ------------------------------------------------------- tubes in space

export type Config3 = 'random' | 'bush' | 'hairbrush' | 'product';

export interface Lines3 {
	n: number;
	// the line through (x, y, ½) with direction (a, b, 1); its point at height z
	// is (x + (z − ½)a, y + (z − ½)b, z)
	x: Float64Array;
	y: Float64Array;
	a: Float64Array;
	b: Float64Array;
}

// Directions (a, b, 1) with a, b on a grid of spacing δ in [−H, H] (H = tan 30°,
// the fan of one Perron tree), so neighbouring directions are about δ apart.
// random: (x, y) uniform in [−½, ½]². bush: every line through (0, 0, ½).
// hairbrush: every line meets the stem {y = 0, z = ½} at a random point.
// product: the line of slope a in a Perron tree in the xz-plane times the line
// of slope b in one in the yz-plane; every horizontal section is a product of
// two tree sections, so its area is the square of a length.
export function lines3(config: Config3, delta: number, seed = 1): Lines3 {
	const M = Math.max(2, Math.round((2 * HALF_BASE) / delta));
	const n = M * M;
	const L: Lines3 = { n, x: new Float64Array(n), y: new Float64Array(n), a: new Float64Array(n), b: new Float64Array(n) };
	const r = rng(seed);
	const k = Math.max(0, Math.min(12, Math.round(Math.log2(M))));
	const off = perronOffsets(k, autoAlpha(k));
	// tree section centre: apex of the middle at height ½ is around mean offset
	let mean = 0;
	for (const v of off) mean += v;
	mean /= off.length;
	for (let i = 0; i < M; i++)
		for (let j = 0; j < M; j++) {
			const t = i * M + j;
			const a = -HALF_BASE + ((i + 0.5) * 2 * HALF_BASE) / M;
			const b = -HALF_BASE + ((j + 0.5) * 2 * HALF_BASE) / M;
			L.a[t] = a;
			L.b[t] = b;
			if (config === 'random') {
				L.x[t] = r() - 0.5;
				L.y[t] = r() - 0.5;
			} else if (config === 'hairbrush') {
				L.x[t] = r() - 0.5;
				L.y[t] = 0;
			} else if (config === 'product') {
				// tree with apex at z = 1: x(z) = v + (1 − z)·a, so at z = ½: v + a/2.
				// Directions here are (a, b, 1) going up; the tree line goes (−a) per unit
				// height upwards, i.e. direction (−a, ·, 1): reflect a ↦ −a in the slope.
				L.x[t] = off[triangleOf(k, -a)] - a / 2 - mean;
				L.y[t] = off[triangleOf(k, -b)] - b / 2 - mean;
			}
		}
	return L;
}

export interface Voxel3 {
	delta: number;
	n: number;
	volume: number; // |⋃ T| with T = {|(x, y) − p(z)| ≤ δ/2, 0 ≤ z ≤ 1}
	tubeVolume: number; // Σ|T| = n·π δ²/4
	maxMult: number;
}

// One horizontal layer of the union at height z ∈ [0, 1]: pixels of side δ/4,
// a pixel is in tube T when its centre is within δ/2 of the line's point
export interface Layer {
	w: number;
	px: number;
	x0: number;
	mult: Uint16Array;
}

export function extent3(L: Lines3, delta: number): number {
	let R = 0;
	for (let t = 0; t < L.n; t++) R = Math.max(R, Math.abs(L.x[t]) + Math.abs(L.a[t]) / 2, Math.abs(L.y[t]) + Math.abs(L.b[t]) / 2);
	return R + delta;
}

export function voxelLayer(L: Lines3, delta: number, z: number, R = extent3(L, delta), into?: Uint16Array): Layer {
	const px = delta / 4, rad = delta / 2, r2 = rad * rad;
	const w = Math.ceil((2 * R) / px), x0 = -R;
	const mult = into && into.length === w * w ? into.fill(0) : new Uint16Array(w * w);
	const span = Math.ceil(rad / px) + 1, zz = z - 0.5;
	for (let t = 0; t < L.n; t++) {
		const cx = L.x[t] + zz * L.a[t], cy = L.y[t] + zz * L.b[t];
		const ci = Math.floor((cx - x0) / px), cj = Math.floor((cy - x0) / px);
		for (let dj = -span; dj <= span; dj++) {
			const j = cj + dj;
			if (j < 0 || j >= w) continue;
			const yy = x0 + (j + 0.5) * px - cy;
			for (let di = -span; di <= span; di++) {
				const i = ci + di;
				if (i < 0 || i >= w) continue;
				const xx = x0 + (i + 0.5) * px - cx;
				if (xx * xx + yy * yy <= r2) mult[j * w + i]++;
			}
		}
	}
	return { w, px, x0, mult };
}

// Voxel count of the union of the tubes T = {|(x, y) − p(z)| ≤ δ/2, 0 ≤ z ≤ 1}
// (horizontal sections are discs, so |T| = πδ²/4 whatever the direction):
// layers of thickness δ/2, each counted by voxelLayer
export function voxelUnion(L: Lines3, delta: number, onLayer?: (done: number, total: number) => void): Voxel3 {
	const dz = delta / 2, layers = Math.round(1 / dz), R = extent3(L, delta);
	let count = 0, maxMult = 0, buf: Uint16Array | undefined;
	for (let l = 0; l < layers; l++) {
		const layer = voxelLayer(L, delta, (l + 0.5) * dz, R, buf);
		buf = layer.mult;
		for (let i = 0; i < buf.length; i++) {
			const m = buf[i];
			if (m) {
				count++;
				if (m > maxMult) maxMult = m;
			}
		}
		onLayer?.(l + 1, layers);
	}
	const px = delta / 4;
	return { delta, n: L.n, volume: count * px * px * dz, tubeVolume: (L.n * Math.PI * delta * delta) / 4, maxMult };
}

// Covering number of a set of lines at scale ρ: boxes of side ρ in the
// parameters (x, y, a, b), the distance used by Wang–Zahl being comparable
export function lineCover3(L: Lines3, rho: number): number {
	const seen = new Set<string>();
	for (let t = 0; t < L.n; t++)
		seen.add(`${Math.floor(L.x[t] / rho)},${Math.floor(L.y[t] / rho)},${Math.floor(L.a[t] / rho)},${Math.floor(L.b[t] / rho)}`);
	return seen.size;
}

// The same in the plane: a line is (angle θ, signed offset p = x·n), boxes of side ρ
export function lineCover2(T: Tubes2, rho: number): Map<string, number[]> {
	const groups = new Map<string, number[]>();
	for (let i = 0; i < T.n; i++) {
		const p = -T.uy[i] * T.cx[i] + T.ux[i] * T.cy[i];
		const key = `${Math.floor(T.theta[i] / rho)},${Math.floor(p / rho)}`;
		const g = groups.get(key);
		if (g) g.push(i);
		else groups.set(key, [i]);
	}
	return groups;
}

// ------------------------------------------------------------ finite fields

export interface GF {
	q: number;
	p: number;
	k: number;
	add: Uint16Array;
	mul: Uint16Array;
	neg: Uint16Array;
	inv: Uint16Array;
	exp: Uint16Array; // powers of a primitive element
	log: Int32Array;
	poly: number[]; // the primitive polynomial (coefficients, low to high, monic)
}

function primePower(q: number): [number, number] {
	for (let p = 2; p <= q; p++)
		if (q % p === 0) {
			let k = 0, r = q;
			while (r % p === 0) {
				r /= p;
				k++;
			}
			if (r !== 1) throw new Error(`${q} is not a prime power`);
			return [p, k];
		}
	throw new Error(`bad field size ${q}`);
}

const fieldCache = new Map<number, GF>();

// GF(p^k): elements 0..q−1 are coefficient vectors in base p of polynomials
// in x of degree < k, reduced modulo a primitive polynomial found by search
export function gf(q: number): GF {
	const hit = fieldCache.get(q);
	if (hit) return hit;
	const [p, k] = primePower(q);
	const digits = (a: number): number[] => Array.from({ length: k }, (_, i) => Math.floor(a / p ** i) % p);
	const enc = (d: number[]): number => d.reduce((s, v, i) => s + ((v % p) + p) % p * p ** i, 0);
	const addRaw = (a: number, b: number): number => {
		const da = digits(a), db = digits(b);
		return enc(da.map((v, i) => v + db[i]));
	};
	// multiply by x modulo f (f monic of degree k, given by its low coefficients)
	const timesX = (a: number, f: number[]): number => {
		const d = digits(a), top = d[k - 1];
		const s = [0, ...d.slice(0, k - 1)];
		return enc(s.map((v, i) => v - top * f[i]));
	};
	let poly: number[] = [];
	const exp = new Uint16Array(q - 1);
	const one = 1;
	for (let code = 0; code < p ** k; code++) {
		const f = digits(code);
		if (f[0] === 0) continue;
		const x = k === 1 ? ((-f[0] % p) + p) % p : p; // the element "x"
		let cur = one, ok = true;
		for (let i = 0; i < q - 1; i++) {
			exp[i] = cur;
			cur = k === 1 ? (cur * x) % p : timesX(cur, f);
			if (cur === one && i < q - 2) {
				ok = false;
				break;
			}
		}
		if (ok && cur === one) {
			poly = [...f, 1];
			break;
		}
	}
	if (!poly.length) throw new Error(`no primitive polynomial for ${q}`);
	const log = new Int32Array(q).fill(-1);
	for (let i = 0; i < q - 1; i++) log[exp[i]] = i;
	const add = new Uint16Array(q * q), mul = new Uint16Array(q * q), neg = new Uint16Array(q), inv = new Uint16Array(q);
	for (let a = 0; a < q; a++) {
		neg[a] = enc(digits(a).map((v) => -v));
		inv[a] = a ? exp[(q - 1 - log[a]) % (q - 1)] : 0;
		for (let b = 0; b < q; b++) {
			add[a * q + b] = addRaw(a, b);
			mul[a * q + b] = a && b ? exp[(log[a] + log[b]) % (q - 1)] : 0;
		}
	}
	const F: GF = { q, p, k, add, mul, neg, inv, exp, log, poly };
	fieldCache.set(q, F);
	return F;
}

export const fadd = (F: GF, a: number, b: number): number => F.add[a * F.q + b];
export const fsub = (F: GF, a: number, b: number): number => F.add[a * F.q + F.neg[b]];
export const fmul = (F: GF, a: number, b: number): number => F.mul[a * F.q + b];
export function fpow(F: GF, a: number, e: number): number {
	if (e === 0) return 1;
	if (a === 0) return 0;
	return F.exp[(F.log[a] * e) % (F.q - 1)];
}

// ------------------------------------------------ Kakeya sets in F_q^n

// Projective directions of F_q^n: vectors whose first nonzero entry is 1
export function directions(F: GF, n: number): number[][] {
	const out: number[][] = [];
	const rec = (prefix: number[]): void => {
		if (prefix.length === n) {
			const first = prefix.find((v) => v !== 0);
			if (first === 1) out.push(prefix);
			return;
		}
		for (let a = 0; a < F.q; a++) rec([...prefix, a]);
	};
	rec([]);
	return out;
}

export const pointIndex = (q: number, v: number[]): number => v.reduce((s, x, i) => s + x * q ** i, 0);
export const pointOf = (q: number, n: number, idx: number): number[] => Array.from({ length: n }, (_, i) => Math.floor(idx / q ** i) % q);

// The q points of the line a + t·b
export function linePoints(F: GF, a: number[], b: number[]): number[] {
	const out: number[] = [];
	for (let t = 0; t < F.q; t++) out.push(pointIndex(F.q, a.map((ai, i) => fadd(F, ai, fmul(F, t, b[i])))));
	return out;
}

// Does the set (indicator over q^n points) contain a full line in direction b?
export function hasLineInDirection(F: GF, n: number, inK: Uint8Array, b: number[]): number[] | null {
	for (let idx = 0; idx < F.q ** n; idx++) {
		if (!inK[idx]) continue;
		const pts = linePoints(F, pointOf(F.q, n, idx), b);
		if (pts.every((p) => inK[p])) return pointOf(F.q, n, idx);
	}
	return null;
}

export function isKakeya(F: GF, n: number, inK: Uint8Array): boolean {
	return directions(F, n).every((b) => hasLineInDirection(F, n, inK, b) !== null);
}

// Plane: direction m < q is slope m, i.e. (1, m); m = q is vertical (0, 1).
// A choice of one line per direction is an intercept c[m]; the line of slope m
// is y = m x + c, the vertical one is x = c.
export function planeLine(F: GF, m: number, c: number): number[] {
	const q = F.q, out: number[] = [];
	for (let t = 0; t < q; t++) out.push(m === q ? c + q * t : t + q * fadd(F, fmul(F, m, t), c));
	return out;
}

export interface PlaneKakeya {
	size: number;
	mult: Uint8Array; // number of chosen lines through each point
	sigma: number; // Σ_A C(m_A − 1, 2), Faber's excess
}

export function planeKakeya(F: GF, c: number[]): PlaneKakeya {
	const q = F.q, mult = new Uint8Array(q * q);
	for (let m = 0; m <= q; m++) for (const p of planeLine(F, m, c[m])) mult[p]++;
	let size = 0, sigma = 0;
	for (const v of mult)
		if (v) {
			size++;
			sigma += ((v - 1) * (v - 2)) / 2;
		}
	return { size, mult, sigma };
}

// Blokhuis–Mazzocca: the minimum is q(q+1)/2 + (q−1)/2 for odd q; for even q
// it is q(q+1)/2 (a dual hyperoval)
export const planeMinimum = (q: number): number => (q * (q + 1)) / 2 + (q % 2 ? (q - 1) / 2 : 0);

// The extremal examples. Odd q: the tangents y = 2a x − a² to the parabola
// y = x², one for each slope 2a, and the vertical line x = 0. Even q: the
// lines y = m x + m², no three concurrent, and the vertical line x = 0.
export function conicKakeya(F: GF): number[] {
	const q = F.q, c: number[] = new Array(q + 1).fill(0);
	if (F.p === 2) {
		for (let m = 0; m < q; m++) c[m] = fmul(F, m, m);
	} else {
		const two = fadd(F, 1, 1), half = F.inv[two];
		for (let m = 0; m < q; m++) {
			const a = fmul(F, m, half); // slope 2a = m
			c[m] = F.neg[fmul(F, a, a)];
		}
	}
	c[q] = 0;
	return c;
}

// Exhaustive search for the smallest σ (hence |K| = q(q+1)/2 + σ) below
// `upper`. By translation, the lines of slope 0 and slope ∞ pass through 0.
export function minimalPlaneSearch(F: GF, upper: number): { sigma: number; nodes: number; example: number[] | null } {
	const q = F.q, mult = new Uint8Array(q * q);
	const lines: number[][][] = [];
	for (let m = 0; m <= q; m++) lines.push(Array.from({ length: q }, (_, c) => planeLine(F, m, c)));
	const c = new Array(q + 1).fill(0);
	let best = upper, nodes = 0, example: number[] | null = null;
	const place = (pts: number[]): number => {
		let d = 0;
		for (const p of pts) {
			if (mult[p] >= 2) d += mult[p] - 1;
			mult[p]++;
		}
		return d;
	};
	const remove = (pts: number[]): void => {
		for (const p of pts) mult[p]--;
	};
	const order = [0, q, ...Array.from({ length: q - 1 }, (_, i) => i + 1)];
	const s0 = place(lines[0][0]) + place(lines[q][0]);
	const rec = (depth: number, sigma: number): void => {
		nodes++;
		if (sigma >= best) return;
		if (depth === order.length) {
			best = sigma;
			example = c.slice();
			return;
		}
		const m = order[depth];
		for (let ci = 0; ci < q; ci++) {
			const d = place(lines[m][ci]);
			c[m] = ci;
			if (sigma + d < best) rec(depth + 1, sigma + d);
			remove(lines[m][ci]);
		}
	};
	rec(2, s0);
	return { sigma: best, nodes, example };
}

// Dvir's construction in F_q^n (q odd), as described by Saraf–Sudan and DKSS:
// the lines {(b² + t b, t)} (coordinatewise squares) for directions (b, 1), all
// inside {(x, t) : x_i + t²/4 is a square or 0 for every i}, plus a Kakeya set of
// one dimension less in the hyperplane t = 0 for the directions (b, 0).
export function dvirConstruction(F: GF, n: number): Uint8Array {
	const q = F.q, inK = new Uint8Array(q ** n);
	if (n === 1) return inK.fill(1);
	const lower = dvirConstruction(F, n - 1);
	const rec = (b: number[]): void => {
		if (b.length === n - 1) {
			for (let t = 0; t < q; t++) {
				const x = b.map((bi) => fadd(F, fmul(F, bi, bi), fmul(F, t, bi)));
				inK[pointIndex(q, [...x, t])] = 1;
			}
			return;
		}
		for (let v = 0; v < q; v++) rec([...b, v]);
	};
	rec([]);
	for (let i = 0; i < q ** (n - 1); i++) if (lower[i]) inK[i] = 1; // last coordinate t = 0
	return inK;
}

// One line per direction through a common point: the bush, q^n points
export function bushKakeya(F: GF, n: number): Uint8Array {
	const inK = new Uint8Array(F.q ** n);
	for (const b of directions(F, n)) for (const p of linePoints(F, new Array(n).fill(0), b)) inK[p] = 1;
	return inK;
}

// Lower bounds
export const dvirBound = (q: number, n: number): number => binom(q + n - 1, n);
// DKSS, Theorem 11: |K| ≥ C(d+n, n)/C(m+n−1, n) with m = 2ℓ − ℓ/q, d = ℓq − 1 (ℓ a multiple of q)
export function dkssBound(q: number, n: number, l: number): number {
	const m = 2 * l - l / q, d = l * q - 1;
	let r = 1;
	for (let i = 1; i <= n; i++) r *= (d + i) / (m - 1 + i);
	return r;
}
export const dkssLimit = (q: number, n: number): number => q ** n / (2 - 1 / q) ** n;

// ------------------------------------------- polynomials over GF, Dvir's step

// Exponent vectors of total degree ≤ D, ordered by degree then lexicographically
export function monomials(n: number, D: number): number[][] {
	const out: number[][] = [];
	for (let d = 0; d <= D; d++) {
		const rec = (prefix: number[], left: number): void => {
			if (prefix.length === n - 1) {
				out.push([...prefix, left]);
				return;
			}
			for (let e = left; e >= 0; e--) rec([...prefix, e], left - e);
		};
		rec([], d);
	}
	return out;
}

export function evalMonomial(F: GF, e: number[], x: number[]): number {
	let v = 1;
	for (let i = 0; i < e.length; i++) v = fmul(F, v, fpow(F, x[i], e[i]));
	return v;
}

export function evalPoly(F: GF, coeffs: number[], mons: number[][], x: number[]): number {
	let s = 0;
	for (let j = 0; j < mons.length; j++) if (coeffs[j]) s = fadd(F, s, fmul(F, coeffs[j], evalMonomial(F, mons[j], x)));
	return s;
}

// Row reduction over GF; returns rank, pivot columns and a basis of the kernel
export function kernel(F: GF, rows: number[][], cols: number): { rank: number; pivots: number[]; basis: number[][] } {
	const A = rows.map((r) => r.slice());
	const pivots: number[] = [];
	let r = 0;
	for (let c = 0; c < cols && r < A.length; c++) {
		let piv = -1;
		for (let i = r; i < A.length; i++)
			if (A[i][c]) {
				piv = i;
				break;
			}
		if (piv < 0) continue;
		[A[r], A[piv]] = [A[piv], A[r]];
		const inv = F.inv[A[r][c]];
		for (let j = c; j < cols; j++) A[r][j] = fmul(F, A[r][j], inv);
		for (let i = 0; i < A.length; i++) {
			if (i === r || !A[i][c]) continue;
			const f = A[i][c];
			for (let j = c; j < cols; j++) if (A[r][j]) A[i][j] = fsub(F, A[i][j], fmul(F, f, A[r][j]));
		}
		pivots.push(c);
		r++;
	}
	const free = Array.from({ length: cols }, (_, c) => c).filter((c) => !pivots.includes(c));
	const basis = free.map((fc) => {
		const v = new Array(cols).fill(0);
		v[fc] = 1;
		pivots.forEach((pc, i) => (v[pc] = F.neg[A[i][fc]]));
		return v;
	});
	return { rank: r, pivots, basis };
}

// Dvir's first step on a set K ⊂ F_q^n: the evaluation matrix of all monomials
// of degree ≤ q − 1 on K, its rank and kernel
export function interpolate(F: GF, n: number, points: number[][]): { mons: number[][]; rank: number; basis: number[][] } {
	const mons = monomials(n, F.q - 1);
	const rows = points.map((x) => mons.map((e) => evalMonomial(F, e, x)));
	const { rank, basis } = kernel(F, rows, mons.length);
	return { mons, rank, basis };
}

// P(a + t b) as a polynomial in t (coefficients low to high, degree ≤ deg P)
export function restrictToLine(F: GF, coeffs: number[], mons: number[][], a: number[], b: number[]): number[] {
	const D = Math.max(0, ...mons.map((e, j) => (coeffs[j] ? e.reduce((s, v) => s + v, 0) : 0)));
	const out = new Array(D + 1).fill(0);
	const mulPoly = (u: number[], v: number[]): number[] => {
		const w = new Array(u.length + v.length - 1).fill(0);
		for (let i = 0; i < u.length; i++) if (u[i]) for (let j = 0; j < v.length; j++) w[i + j] = fadd(F, w[i + j], fmul(F, u[i], v[j]));
		return w;
	};
	mons.forEach((e, j) => {
		if (!coeffs[j]) return;
		let acc = [coeffs[j]];
		e.forEach((ei, i) => {
			for (let r = 0; r < ei; r++) acc = mulPoly(acc, [a[i], b[i]]);
		});
		acc.forEach((v, i) => (out[i] = fadd(F, out[i], v)));
	});
	return out;
}

export const degreeOf = (coeffs: number[], mons: number[][]): number =>
	Math.max(-1, ...mons.map((e, j) => (coeffs[j] ? e.reduce((s, v) => s + v, 0) : -1)));

// The homogeneous part of top degree
export function topPart(coeffs: number[], mons: number[][]): number[] {
	const d = degreeOf(coeffs, mons);
	return coeffs.map((c, j) => (mons[j].reduce((s, v) => s + v, 0) === d ? c : 0));
}

// ------------------------------------------------ the Heisenberg set in F_{q²}³

// With Q = q², conjugation z̄ = z^q fixes the subfield F_q. The analogue of
// {Im z = Im(x ȳ)} is H = {(x, y, z) : z − z̄ = x ȳ − x̄ y}. Katz–Zahl list the
// lines L_{a,b,w} = {(s, w + a s, s w̄ + b)} for real a, b; here a, b ∈ F_q.
export interface Heisenberg {
	q: number;
	F: GF;
	conj: (a: number) => number;
	subfield: number[];
	inH: Uint8Array; // over Q³ points, index x + Q y + Q² z
	size: number;
	lines: { dir: number[]; pts: number[] }[];
}

export function heisenberg(q: number): Heisenberg {
	const Q = q * q, F = gf(Q);
	const conj = (a: number): number => fpow(F, a, q);
	const subfield = Array.from({ length: Q }, (_, a) => a).filter((a) => conj(a) === a);
	const inH = new Uint8Array(Q * Q * Q);
	let size = 0;
	for (let x = 0; x < Q; x++)
		for (let y = 0; y < Q; y++) {
			const rhs = fsub(F, fmul(F, x, conj(y)), fmul(F, conj(x), y));
			for (let z = 0; z < Q; z++)
				if (fsub(F, z, conj(z)) === rhs) {
					inH[x + Q * y + Q * Q * z] = 1;
					size++;
				}
		}
	const lines: Heisenberg['lines'] = [];
	for (const a of subfield)
		for (const b of subfield)
			for (let w = 0; w < Q; w++) {
				const pts: number[] = [];
				for (let s = 0; s < Q; s++) pts.push(s + Q * fadd(F, w, fmul(F, a, s)) + Q * Q * fadd(F, fmul(F, s, conj(w)), b));
				lines.push({ dir: [1, a, conj(w)], pts });
			}
	// the lines with x constant: (x0, y0 + t, z0 − x̄0 t), one through each point
	const seen = new Set<string>();
	for (let x0 = 0; x0 < Q; x0++)
		for (let y0 = 0; y0 < Q; y0++)
			for (let z0 = 0; z0 < Q; z0++) {
				if (!inH[x0 + Q * y0 + Q * Q * z0]) continue;
				const pts: number[] = [];
				for (let t = 0; t < Q; t++) pts.push(x0 + Q * fadd(F, y0, t) + Q * Q * fsub(F, z0, fmul(F, conj(x0), t)));
				const key = pts.slice().sort((u, v) => u - v).join(',');
				if (seen.has(key)) continue;
				seen.add(key);
				lines.push({ dir: [0, 1, F.neg[conj(x0)]], pts });
			}
	return { q, F, conj, subfield, inH, size, lines };
}

// Statistics: lines through each point, coplanarity of those lines, the
// direction set, and the most lines of H in one plane
export interface HeisenbergStats {
	Q: number;
	size: number;
	lines: number;
	allInside: boolean;
	linesPerPoint: [number, number]; // min, max
	coplanarEverywhere: boolean;
	directions: number; // projective directions used
	allDirections: number; // Q² + Q + 1
	perDirection: [number, number];
	formVanishes: boolean; // d1 d2^q − d1^q d2 = 0 on every direction used
	maxInPlane: number;
	dvirKakeya: number; // Dvir's lower bound for a genuine Kakeya set in F_Q³
}

const normDir = (F: GF, d: number[]): number[] => {
	const f = d.find((v) => v !== 0)!;
	const inv = F.inv[f];
	return d.map((v) => fmul(F, v, inv));
};

export function heisenbergStats(H: Heisenberg, planes = true): HeisenbergStats {
	const { F, q } = H, Q = q * q;
	const allInside = H.lines.every((l) => l.pts.every((p) => H.inH[p]));
	const through: number[][] = Array.from({ length: Q ** 3 }, () => []);
	H.lines.forEach((l, i) => l.pts.forEach((p) => through[p].push(i)));
	let lo = Infinity, hi = 0, coplanar = true;
	for (let p = 0; p < Q ** 3; p++) {
		if (!H.inH[p]) continue;
		const ls = through[p];
		lo = Math.min(lo, ls.length);
		hi = Math.max(hi, ls.length);
		const rows = ls.map((i) => H.lines[i].dir);
		if (kernel(F, rows, 3).rank > 2) coplanar = false;
	}
	const dirCount = new Map<string, number>();
	let formVanishes = true;
	for (const l of H.lines) {
		const d = normDir(F, l.dir);
		const key = d.join(',');
		dirCount.set(key, (dirCount.get(key) ?? 0) + 1);
		const v = fsub(F, fmul(F, d[0], fpow(F, d[1], q)), fmul(F, fpow(F, d[0], q), d[1]));
		if (v !== 0) formVanishes = false;
	}
	const counts = [...dirCount.values()];
	let maxInPlane = 0;
	if (planes) {
		// a plane n·X = c contains the line iff n·dir = 0 and n·p = c
		for (const nv of directions(F, 3)) {
			const byC = new Map<number, number>();
			for (const l of H.lines) {
				const d = l.dir;
				if (fadd(F, fadd(F, fmul(F, nv[0], d[0]), fmul(F, nv[1], d[1])), fmul(F, nv[2], d[2])) !== 0) continue;
				const p = l.pts[0], x = p % Q, y = Math.floor(p / Q) % Q, z = Math.floor(p / (Q * Q));
				const c = fadd(F, fadd(F, fmul(F, nv[0], x), fmul(F, nv[1], y)), fmul(F, nv[2], z));
				byC.set(c, (byC.get(c) ?? 0) + 1);
			}
			for (const v of byC.values()) maxInPlane = Math.max(maxInPlane, v);
		}
	}
	return {
		Q,
		size: H.size,
		lines: H.lines.length,
		allInside,
		linesPerPoint: [lo, hi],
		coplanarEverywhere: coplanar,
		directions: dirCount.size,
		allDirections: Q * Q + Q + 1,
		perDirection: [Math.min(...counts), Math.max(...counts)],
		formVanishes,
		maxInPlane,
		dvirKakeya: dvirBound(Q, 3),
	};
}

// Brute force: every line of F_Q³ contained in H (for small q, to check that
// the two families above are all of them)
export function countLinesInH(H: Heisenberg): number {
	const { F } = H, Q = F.q;
	let count = 0;
	for (const b of directions(F, 3)) {
		const done = new Uint8Array(Q ** 3);
		for (let p = 0; p < Q ** 3; p++) {
			if (done[p]) continue;
			const pts = linePoints(F, pointOf(Q, 3, p), b);
			for (const r of pts) done[r] = 1;
			if (pts.every((r) => H.inH[r])) count++;
		}
	}
	return count;
}

// The q + 1 lines of H through one of its points, found from the formulas
// (no enumeration): L_{a,b,w} with a ∈ F_q, w = y − a x, b = z − x w̄, and the
// line with x constant. Returns their directions, the rank of the direction
// matrix (2 means coplanar) and the normal of that plane.
export function heisenbergAt(q: number, p: [number, number, number]): { dirs: number[][]; inside: boolean; rank: number; normal: number[] } {
	const Q = q * q, F = gf(Q);
	const conj = (a: number): number => fpow(F, a, q);
	const [x, y, z] = p;
	const inH = (u: number, v: number, w: number): boolean => fsub(F, w, conj(w)) === fsub(F, fmul(F, u, conj(v)), fmul(F, conj(u), v));
	const dirs: number[][] = [];
	let inside = inH(x, y, z);
	for (let a = 0; a < Q; a++) {
		if (conj(a) !== a) continue;
		const w = fsub(F, y, fmul(F, a, x)), b = fsub(F, z, fmul(F, x, conj(w)));
		if (conj(b) !== b) inside = false; // b must lie in F_q when p ∈ H
		dirs.push([1, a, conj(w)]);
		for (let s = 0; s < Q; s++) if (!inH(s, fadd(F, w, fmul(F, a, s)), fadd(F, fmul(F, s, conj(w)), b))) inside = false;
	}
	dirs.push([0, 1, F.neg[conj(x)]]);
	for (let t = 0; t < Q; t++) if (!inH(x, fadd(F, y, t), fsub(F, z, fmul(F, conj(x), t)))) inside = false;
	const { rank } = kernel(F, dirs, 3);
	const [u, v] = [dirs[0], dirs[dirs.length - 1]];
	const normal = [
		fsub(F, fmul(F, u[1], v[2]), fmul(F, u[2], v[1])),
		fsub(F, fmul(F, u[2], v[0]), fmul(F, u[0], v[2])),
		fsub(F, fmul(F, u[0], v[1]), fmul(F, u[1], v[0])),
	];
	return { dirs, inside, rank, normal };
}

// Lines of H counted by direction: index u·Q + v for (1, u, v), Q² + v for
// (0, 1, v), Q² + Q for (0, 0, 1)
export function heisenbergDirectionCounts(H: Heisenberg): Uint16Array {
	const { F } = H, Q = F.q;
	const out = new Uint16Array(Q * Q + Q + 1);
	for (const l of H.lines) {
		const d = normDir(F, l.dir);
		out[d[0] ? d[1] * Q + d[2] : d[1] ? Q * Q + d[2] : Q * Q + Q]++;
	}
	return out;
}
