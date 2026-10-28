// Pure 2D geometry for the Kakeya demo (no three.js, so it can be checked
// numerically on its own). Angles are in radians; a "direction" ψ is the
// angle of a unit vector (cos ψ, sin ψ), and a needle of direction ψ is the
// same line as one of direction ψ + π.

export interface Vec2 {
	x: number;
	y: number;
}

// --- Deltoid -----------------------------------------------------------------

// Hypocycloid with three cusps traced by a circle of radius r rolling inside
// one of radius 3r:  P(t) = (2r cos t + r cos 2t, 2r sin t − r sin 2t).
// Its tangent at P(t) has direction (−cos t/2, sin t/2) and cuts the curve
// again at P(−t/2) and P(π − t/2), and that chord always has length 4r. So
// with r = 1/4 a unit needle turns inside it: as t runs over [0, 2π] the
// chord turns by exactly π. Area = 2πr² = π/8 (half the disk of diameter 1).
export const DELTOID_R = 0.25;

export function deltoidPoint(t: number, out: Vec2): Vec2 {
	const r = DELTOID_R;
	out.x = 2 * r * Math.cos(t) + r * Math.cos(2 * t);
	out.y = 2 * r * Math.sin(t) - r * Math.sin(2 * t);
	return out;
}

// Endpoints of the unit chord tangent at P(t)
export function deltoidNeedle(t: number, a: Vec2, b: Vec2): void {
	deltoidPoint(-t / 2, a);
	deltoidPoint(Math.PI - t / 2, b);
}

// --- Perron tree -------------------------------------------------------------

// Start from a triangle T with apex (0, 1) and base on y = 0 whose apex angle
// is 60° (an equilateral triangle of height 1). Every segment from the apex to
// the base has length ≥ 1, so T contains a unit needle for every direction
// ψ ∈ [−120°, −60°]. Split the base into 2^k equal parts, giving 2^k thin
// triangles T_i that share the apex, then translate each T_i horizontally.
// Translations never change which directions a triangle contains, so the
// union still holds a unit needle in each direction — but it can overlap a lot.
//
// Overlap lemma (Stein–Shakarchi / Falconer): take a triangle with base [A, B]
// on the line y = 0, split it at the midpoint into halves L, R, and slide R to
// the left by 2(1 − α)·|AB|/2. The union is the "heart" — the original
// triangle scaled by α about A — plus two slivers of area (1−α)²·|T| each
// (the parts of L and R that stick out across the heart's sides).
//
// Iterate over stages j = 1..k. At stage j consecutive groups of 2^j thin
// triangles are paired as (left half, right half). From the earlier stages each
// half has shrunk to a heart scaled by α^(j−1) sitting at its left end; slide
// the right half so the two hearts touch (they then form a single triangle
// similar to the group's), then apply the lemma once more. Total slide of the
// right half of a group of base width W at stage j:
//     W/2 · (1 − α^(j−1))  +  (1 − α)·α^(j−1)·W  =  W/2 · (1 + α^(j−1) − 2α^j)
// Stage j splits triangles of total area α^(2(j−1))·|T|, so
//     area ≤ (α^(2k) + Σ_j 2(1−α)² α^(2(j−1)))·|T| ≤ (α^(2k) + 2(1−α)/(1+α))·|T|,
// which → 0 when α → 1 slowly enough (e.g. 1 − α ≈ log k / k). The decay is
// slow, roughly log k / k, and that is no accident: by Córdoba's bound the
// δ-neighbourhood of any planar Kakeya set has area ≳ 1/log(1/δ).
//
// Three copies of the tree rotated by 0°, 60°, 120° cover all 180° of
// directions.

export const COPIES = 3;
const HALF_BASE = Math.tan(Math.PI / 6); // half of the base width 2/√3

// A good overlap factor for depth k: a fit to the α that minimises the area of
// a single tree, found by scanning α numerically (within a few % for k ≤ 12)
export function autoAlpha(k: number): number {
	if (k <= 0) return 1;
	return 1 - 0.7 / Math.pow(k + 3, 0.6);
}

export interface PerronTree {
	k: number;
	count: number; // number of thin triangles = COPIES · 2^k
	// Per triangle: apex, base-left, base-right (6 floats)
	triangles: Float64Array;
	// Direction range of needles from the apex into the triangle
	psiLo: Float64Array;
	psiHi: Float64Array;
}

// Horizontal slide of thin triangle i (of 2^k) for a single tree
export function perronOffsets(k: number, alpha: number, out: Float64Array): Float64Array {
	const n = 1 << k;
	const w = (2 * HALF_BASE) / n; // base width of one thin triangle
	for (let i = 0; i < n; i++) {
		let v = 0;
		for (let j = 1; j <= k; j++) {
			// Is triangle i in the right half of its stage-j group?
			if ((i >> (j - 1)) & 1) {
				const W = w * (1 << j);
				v -= (W / 2) * (1 + Math.pow(alpha, j - 1) - 2 * Math.pow(alpha, j));
			}
		}
		out[i] = v;
	}
	return out;
}

// Build the three rotated trees. `slide` ∈ [0, 1] scales the translations
// (0 = the plain split triangles, 1 = the finished Perron tree). The result is
// centred on the origin (bounding-box centre).
export function perronTree(k: number, alpha: number, slide: number): PerronTree {
	const n = 1 << k;
	const count = COPIES * n;
	const triangles = new Float64Array(count * 6);
	const psiLo = new Float64Array(count);
	const psiHi = new Float64Array(count);
	const offsets = perronOffsets(k, alpha, new Float64Array(n));

	// Centre of a single tree (so the rotated copies overlap around it)
	let minX = Infinity;
	let maxX = -Infinity;
	for (let i = 0; i < n; i++) {
		const v = offsets[i] * slide;
		minX = Math.min(minX, v - HALF_BASE + (2 * HALF_BASE * i) / n, v);
		maxX = Math.max(maxX, v - HALF_BASE + (2 * HALF_BASE * (i + 1)) / n, v);
	}
	const cx = (minX + maxX) / 2;
	const cy = 1 / 3;

	for (let c = 0; c < COPIES; c++) {
		const rot = (c * Math.PI) / 3;
		const cos = Math.cos(rot);
		const sin = Math.sin(rot);
		for (let i = 0; i < n; i++) {
			const t = c * n + i;
			const v = offsets[i] * slide;
			const x0 = -HALF_BASE + (2 * HALF_BASE * i) / n;
			const x1 = -HALF_BASE + (2 * HALF_BASE * (i + 1)) / n;
			const pts = [v, 1, v + x0, 0, v + x1, 0];
			for (let p = 0; p < 3; p++) {
				const x = pts[2 * p] - cx;
				const y = pts[2 * p + 1] - cy;
				triangles[t * 6 + 2 * p] = cos * x - sin * y;
				triangles[t * 6 + 2 * p + 1] = sin * x + cos * y;
			}
			psiLo[t] = Math.atan2(-1, x0) + rot;
			psiHi[t] = Math.atan2(-1, x1) + rot;
		}
	}

	// Recentre the union on its bounding box
	let bx0 = Infinity;
	let bx1 = -Infinity;
	let by0 = Infinity;
	let by1 = -Infinity;
	for (let i = 0; i < count * 3; i++) {
		const x = triangles[2 * i];
		const y = triangles[2 * i + 1];
		bx0 = Math.min(bx0, x);
		bx1 = Math.max(bx1, x);
		by0 = Math.min(by0, y);
		by1 = Math.max(by1, y);
	}
	const ox = (bx0 + bx1) / 2;
	const oy = (by0 + by1) / 2;
	for (let i = 0; i < count * 3; i++) {
		triangles[2 * i] -= ox;
		triangles[2 * i + 1] -= oy;
	}

	return { k, count, triangles, psiLo, psiHi };
}

// Directions covered by the trees, in order: ψ ∈ [PSI_START, PSI_START + π]
export const PSI_START = (-2 * Math.PI) / 3;

// Index of the thin triangle whose needle fan contains direction ψ
export function triangleForDirection(tree: PerronTree, psi: number): number {
	// psiLo/psiHi increase with the index, so binary search
	let lo = 0;
	let hi = tree.count - 1;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (psi > tree.psiHi[mid]) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

// --- Union area by scanlines -------------------------------------------------

// Exact in x: each horizontal line cuts every triangle in an interval; merge
// the intervals and add up their lengths. Midpoint rule in y.
export function unionArea(triangles: Float64Array, count: number, rows: number): number {
	let y0 = Infinity;
	let y1 = -Infinity;
	for (let i = 0; i < count * 3; i++) {
		y0 = Math.min(y0, triangles[2 * i + 1]);
		y1 = Math.max(y1, triangles[2 * i + 1]);
	}
	const dy = (y1 - y0) / rows;

	const starts = new Float64Array(count);
	const ends = new Float64Array(count);
	const order = new Uint32Array(count);
	let area = 0;

	for (let r = 0; r < rows; r++) {
		const y = y0 + (r + 0.5) * dy;
		let m = 0;
		for (let t = 0; t < count; t++) {
			const o = t * 6;
			let lo = Infinity;
			let hi = -Infinity;
			for (let e = 0; e < 3; e++) {
				const ax = triangles[o + 2 * e];
				const ay = triangles[o + 2 * e + 1];
				const bx = triangles[o + ((2 * e + 2) % 6)];
				const by = triangles[o + ((2 * e + 3) % 6)];
				if ((ay <= y && by > y) || (by <= y && ay > y)) {
					const x = ax + ((y - ay) / (by - ay)) * (bx - ax);
					if (x < lo) lo = x;
					if (x > hi) hi = x;
				}
			}
			if (hi > lo) {
				starts[m] = lo;
				ends[m] = hi;
				order[m] = m;
				m++;
			}
		}

		const idx = order.subarray(0, m).sort((a, b) => starts[a] - starts[b]);
		let curS = -Infinity;
		let curE = -Infinity;
		for (let q = 0; q < m; q++) {
			const s = starts[idx[q]];
			const e = ends[idx[q]];
			if (s > curE) {
				if (curE > curS) area += (curE - curS) * dy;
				curS = s;
				curE = e;
			} else if (e > curE) {
				curE = e;
			}
		}
		if (curE > curS) area += (curE - curS) * dy;
	}

	return area;
}

// Point-in-union test (used by the numeric check)
export function inUnion(triangles: Float64Array, count: number, x: number, y: number, eps = 1e-9): boolean {
	for (let t = 0; t < count; t++) {
		const o = t * 6;
		let neg = false;
		let pos = false;
		for (let e = 0; e < 3; e++) {
			const ax = triangles[o + 2 * e];
			const ay = triangles[o + 2 * e + 1];
			const bx = triangles[o + ((2 * e + 2) % 6)];
			const by = triangles[o + ((2 * e + 3) % 6)];
			const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
			if (cross < -eps) neg = true;
			if (cross > eps) pos = true;
		}
		if (!(neg && pos)) return true;
	}
	return false;
}
