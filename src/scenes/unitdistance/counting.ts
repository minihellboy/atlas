// Exact unit-distance counting with integer arithmetic only.
//
// Every point set here lives on a lattice and is stored by integer lattice
// coordinates (i, j). The squared length of a difference vector (a, b) is an
// integer quadratic form:
//   square lattice      Z[i]:  N(a, b) = a² + b²         basis (1, 0), (0, 1)
//   triangular lattice  Z[ω]:  N(a, b) = a² + ab + b²    basis (1, 0), (½, √3/2)
// so "distance √m" is the exact test N(a, b) === m, and rescaling the plane by
// 1/√m turns those pairs into unit-distance pairs. No floating tolerance.
//
// Kept free of three.js imports so a plain node script can check it.

export type LatticeName = 'square' | 'triangular' | 'random';

export function quadraticForm(lattice: LatticeName, a: number, b: number): number {
	return lattice === 'triangular' ? a * a + a * b + b * b : a * a + b * b;
}

// Largest value of the form over differences of a k×k patch, i.e. |a|, |b| < k
export function maxNorm(lattice: LatticeName, k: number): number {
	const d = k - 1;
	return lattice === 'triangular' ? 3 * d * d : 2 * d * d;
}

// --- Patch histogram ---------------------------------------------------------

// For the patch P = {(i, j) : 0 ≤ i, j < k}, the number of ordered pairs (p, q)
// with q - p = (a, b) is (k - |a|)(k - |b|): the overlap of P with P shifted by
// (a, b). Each unordered pair is counted once by keeping only the "positive"
// half of the difference vectors (a > 0, or a = 0 and b > 0). So
//   hist[m] = Σ_{(a,b) positive, N(a,b) = m} (k - |a|)(k - |b|)
// is the exact number of pairs at squared distance m, in O(k²) time.
export function patchHistogram(lattice: 'square' | 'triangular', k: number): Float64Array {
	const hist = new Float64Array(maxNorm(lattice, k) + 1);
	for (let a = 0; a < k; a++) {
		for (let b = a === 0 ? 1 : 1 - k; b < k; b++) {
			hist[quadraticForm(lattice, a, b)] += (k - a) * (k - Math.abs(b));
		}
	}
	return hist;
}

// The most popular squared distance (smallest one on ties) and its pair count
export function bestNorm(hist: ArrayLike<number>): { m: number; count: number } {
	let m = 1;
	let count = 0;
	for (let i = 1; i < hist.length; i++) {
		if (hist[i] > count) {
			count = hist[i];
			m = i;
		}
	}
	return { m, count };
}

// --- Explicit point sets -------------------------------------------------------

// Small deterministic PRNG so the random set is reproducible
export function mulberry32(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Side of the box for the random set: n = k² distinct integer points in a
// (2k)×(2k) box, i.e. density 1/4 — still integer points, so the comparison
// with the full grid is fair, but with no arithmetic structure
export function randomBoxSide(k: number): number {
	return 2 * k;
}

// Lattice coordinates as a flat Int32Array [i0, j0, i1, j1, ...] of n = k² points
export function makePoints(lattice: LatticeName, k: number, seed = 1): Int32Array {
	const n = k * k;
	const out = new Int32Array(2 * n);
	if (lattice !== 'random') {
		for (let i = 0, p = 0; i < k; i++) {
			for (let j = 0; j < k; j++, p++) {
				out[2 * p] = i;
				out[2 * p + 1] = j;
			}
		}
		return out;
	}

	// Partial Fisher–Yates over the s² cells: the first n picks are distinct
	const s = randomBoxSide(k);
	const cells = new Int32Array(s * s);
	for (let c = 0; c < cells.length; c++) cells[c] = c;
	const rand = mulberry32(seed);
	for (let p = 0; p < n; p++) {
		const r = p + Math.floor(rand() * (cells.length - p));
		const c = cells[r];
		cells[r] = cells[p];
		cells[p] = c;
		out[2 * p] = Math.floor(c / s);
		out[2 * p + 1] = c % s;
	}
	return out;
}

// Brute force over all n(n-1)/2 pairs: works for any point set, O(n²)
export function bruteHistogram(lattice: LatticeName, points: Int32Array, maxM: number): Float64Array {
	const hist = new Float64Array(maxM + 1);
	const n = points.length / 2;
	for (let p = 0; p < n; p++) {
		const pi = points[2 * p];
		const pj = points[2 * p + 1];
		for (let q = p + 1; q < n; q++) {
			const m = quadraticForm(lattice, points[2 * q] - pi, points[2 * q + 1] - pj);
			if (m <= maxM) hist[m]++;
		}
	}
	return hist;
}

// Index pairs (p, q), p < q, at squared distance exactly m
export function unitPairs(lattice: LatticeName, points: Int32Array, m: number): Uint32Array {
	const n = points.length / 2;
	const pairs: number[] = [];
	for (let p = 0; p < n; p++) {
		const pi = points[2 * p];
		const pj = points[2 * p + 1];
		for (let q = p + 1; q < n; q++) {
			if (quadraticForm(lattice, points[2 * q] - pi, points[2 * q + 1] - pj) === m) pairs.push(p, q);
		}
	}
	return Uint32Array.from(pairs);
}

// Lattice vectors of norm m: the points on the circle of radius √m around a
// lattice point. Their number r(m) is the degree of an interior vertex
export function circleVectors(lattice: LatticeName, m: number): number[] {
	const out: number[] = [];
	const r = Math.ceil(2 * Math.sqrt(m)) + 1; // |a|, |b| ≤ 2√(m/3) for Z[ω]
	for (let a = -r; a <= r; a++) {
		for (let b = -r; b <= r; b++) {
			if (quadraticForm(lattice, a, b) === m) out.push(a, b);
		}
	}
	return out;
}

// --- Growth series for the chart -----------------------------------------------

export interface SeriesPoint {
	n: number;
	m: number;
	count: number;
}

// Best unit-distance count of the k×k patch for roughly log-spaced k
export function latticeSeries(lattice: 'square' | 'triangular', kMax: number, steps: number): SeriesPoint[] {
	const out: SeriesPoint[] = [];
	let last = 0;
	for (let s = 0; s < steps; s++) {
		const k = Math.round(2 * Math.pow(kMax / 2, s / (steps - 1)));
		if (k === last) continue;
		last = k;
		const { m, count } = bestNorm(patchHistogram(lattice, k));
		out.push({ n: k * k, m, count });
	}
	return out;
}

export function randomSeries(ks: number[], seed = 1): SeriesPoint[] {
	return ks.map((k) => {
		const s = randomBoxSide(k);
		const { m, count } = bestNorm(bruteHistogram('random', makePoints('random', k, seed), 2 * (s - 1) * (s - 1)));
		return { n: k * k, m, count };
	});
}
