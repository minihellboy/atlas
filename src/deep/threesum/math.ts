// Pure math behind the 3SUM deep dive (no DOM): Strassen's identity, the
// leaves of its recursion tree that a set of wanted output entries needs,
// lopsided tripartite graphs, and the speedup comparison.

export type Matrix = number[][];

// Lemma 6 of Alman–Vassilevska Williams. The outer outputs contain errors;
// only their sum with P0 cancels those errors to recover the inner product.
export function schonhage(x: number[], y: number[], p: number[], q: number[], t = 1) {
	const ph = [p[0], p[1], 0, p[2], p[3], 0, -p[0] - p[2], -p[1] - p[3], 0];
	const qh = [q[0], q[1], -q[0] - q[1], q[2], q[3], -q[2] - q[3], 0, 0, 0];
	const target = ph.map((_, k) => x[Math.floor(k / 3)] * y[k % 3]);
	const cross = ph.map((v, k) => x[Math.floor(k / 3)] * qh[k] + v * y[k % 3]);
	const quadratic = ph.map((v, k) => v * qh[k]);
	const products = target.map((v, k) => v + t * cross[k] + t * t * quadratic[k]);
	const correction = -x.reduce((a, b) => a + b, 0) * y.reduce((a, b) => a + b, 0);
	const inner = p.reduce((sum, v, i) => sum + v * q[i], 0);
	return { ph, qh, target, cross, quadratic, products, correction, inner,
		recovered: products.reduce((a, b) => a + b, correction), expected: t * t * inner };
}

export function sparseProductBudget(alpha: number, wanted: number) {
	const preprocessing = 2 - 0.063 * alpha;
	const queries = wanted + 0.437 * alpha;
	return { preprocessing, queries, total: Math.max(preprocessing, queries),
		allowed: alpha > 0 && alpha <= 1 / 18 + 1e-12 && wanted <= 2 - alpha / 2 + 1e-12 };
}

// Strassen's seven products of 2×2 blocks: M_k = (Σ a·A)(Σ b·B), with the
// coefficient vectors over (A11, A12, A21, A22) and (B11, B12, B21, B22)
export const STRASSEN_A = [
	[1, 0, 0, 1],
	[0, 0, 1, 1],
	[1, 0, 0, 0],
	[0, 0, 0, 1],
	[1, 1, 0, 0],
	[-1, 0, 1, 0],
	[0, 1, 0, -1],
];
export const STRASSEN_B = [
	[1, 0, 0, 1],
	[1, 0, 0, 0],
	[0, 1, 0, -1],
	[-1, 0, 1, 0],
	[0, 0, 0, 1],
	[1, 1, 0, 0],
	[0, 0, 1, 1],
];
// C_q = Σ_k STRASSEN_C[q][k] M_k for q = C11, C12, C21, C22
export const STRASSEN_C = [
	[1, 0, 0, 1, -1, 0, 1],
	[0, 0, 1, 0, 1, 0, 0],
	[0, 1, 0, 1, 0, 0, 0],
	[1, -1, 1, 0, 0, 1, 0],
];
// Which products each output block uses
export const USES: number[][] = STRASSEN_C.map((row) => row.flatMap((c, k) => (c ? [k] : [])));

export const STRASSEN_TEXT = {
	M: [
		'(A₁₁ + A₂₂)(B₁₁ + B₂₂)',
		'(A₂₁ + A₂₂) B₁₁',
		'A₁₁ (B₁₂ − B₂₂)',
		'A₂₂ (B₂₁ − B₁₁)',
		'(A₁₁ + A₁₂) B₂₂',
		'(A₂₁ − A₁₁)(B₁₁ + B₁₂)',
		'(A₁₂ − A₂₂)(B₂₁ + B₂₂)',
	],
	C: ['M₁ + M₄ − M₅ + M₇', 'M₃ + M₅', 'M₂ + M₄', 'M₁ − M₂ + M₃ + M₆'],
};

export function naiveProduct(a: Matrix, b: Matrix): Matrix {
	const n = a.length, m = b[0].length, k = b.length;
	return Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => {
		let s = 0;
		for (let t = 0; t < k; t++) s += a[i][t] * b[t][j];
		return s;
	}));
}

const block = (m: Matrix, q: number): Matrix => {
	const h = m.length / 2, r = q >> 1, c = q & 1;
	return m.slice(r * h, r * h + h).map((row) => row.slice(c * h, c * h + h));
};
const combo = (blocks: Matrix[], coef: number[]): Matrix =>
	blocks[0].map((row, i) => row.map((_, j) => coef.reduce((s, c, q) => s + c * blocks[q][i][j], 0)));

// Full recursive Strassen on 2^L × 2^L matrices; counts scalar multiplications
export function strassen(a: Matrix, b: Matrix, count = { mults: 0 }): Matrix {
	const n = a.length;
	if (n === 1) {
		count.mults++;
		return [[a[0][0] * b[0][0]]];
	}
	const A = [0, 1, 2, 3].map((q) => block(a, q));
	const B = [0, 1, 2, 3].map((q) => block(b, q));
	const M = STRASSEN_A.map((ca, k) => strassen(combo(A, ca), combo(B, STRASSEN_B[k]), count));
	const C = STRASSEN_C.map((cc) => combo(M, cc));
	const h = n / 2;
	return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => C[(i >= h ? 2 : 0) + (j >= h ? 1 : 0)][i % h][j % h]));
}

// Output (i, j) of a 2^L × 2^L product sits in block q_l at level l
export function blockPath(i: number, j: number, L: number): number[] {
	const path: number[] = [];
	for (let l = L - 1; l >= 0; l--) path.push((((i >> l) & 1) << 1) | ((j >> l) & 1));
	return path;
}

// Leaves (k_1 … k_L, encoded base 7) of the Strassen tree that the wanted
// entries need: leaf k is needed by (i, j) iff k_l ∈ USES[q_l] at every level
export function neededLeaves(wanted: Iterable<[number, number]>, L: number): Set<number> {
	const out = new Set<number>();
	for (const [i, j] of wanted) {
		const path = blockPath(i, j, L);
		const walk = (l: number, code: number): void => {
			if (l === L) {
				out.add(code);
				return;
			}
			for (const k of USES[path[l]]) walk(l + 1, code * 7 + k);
		};
		walk(0, 0);
	}
	return out;
}

// Pruned Strassen: computes only the wanted entries, multiplying only at
// needed leaves. Returns the entries and the number of multiplications.
export function prunedStrassen(a: Matrix, b: Matrix, wanted: [number, number][]): { values: Map<string, number>; mults: number } {
	const L = Math.log2(a.length);
	const need = neededLeaves(wanted, L);
	// Prefixes of needed leaves, to know which subtrees to enter
	const prefixes = new Set<string>();
	for (let code of need) {
		const digits: number[] = [];
		for (let l = 0; l < L; l++, code = Math.floor(code / 7)) digits.unshift(code % 7);
		for (let l = 1; l <= L; l++) prefixes.add(digits.slice(0, l).join(','));
	}
	let mults = 0;
	const rec = (x: Matrix, y: Matrix, prefix: number[]): Matrix | null => {
		if (prefix.length && !prefixes.has(prefix.join(','))) return null;
		if (x.length === 1) {
			mults++;
			return [[x[0][0] * y[0][0]]];
		}
		const A = [0, 1, 2, 3].map((q) => block(x, q));
		const B = [0, 1, 2, 3].map((q) => block(y, q));
		const M = STRASSEN_A.map((ca, k) => rec(combo(A, ca), combo(B, STRASSEN_B[k]), [...prefix, k]));
		const h = x.length / 2;
		const zero = Array.from({ length: h }, () => new Array(h).fill(0));
		const C = STRASSEN_C.map((cc) => combo(M.map((m) => m ?? zero), cc));
		return Array.from({ length: x.length }, (_, i) => Array.from({ length: x.length }, (_, j) => C[(i >= h ? 2 : 0) + (j >= h ? 1 : 0)][i % h][j % h]));
	};
	const full = rec(a, b, [])!;
	const values = new Map<string, number>();
	for (const [i, j] of wanted) values.set(`${i},${j}`, full[i][j]);
	return { values, mults };
}

// --- Lopsided tripartite graphs --------------------------------------------

export interface Lopsided {
	n: number; // size of the outer parts A and B
	m: number; // size of the small middle part C
	X: number[][]; // n × m: a ~ c
	Y: number[][]; // m × n: c ~ b
	W: [number, number][]; // the A–B edges, i.e. the wanted entries of XY
}

export function rng(seed: number): () => number {
	let s = seed >>> 0;
	return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export function lopsided(n: number, m: number, pAC: number, pCB: number, pAB: number, seed: number): Lopsided {
	const r = rng(seed);
	const X = Array.from({ length: n }, () => Array.from({ length: m }, () => (r() < pAC ? 1 : 0)));
	const Y = Array.from({ length: m }, () => Array.from({ length: n }, () => (r() < pCB ? 1 : 0)));
	const W: [number, number][] = [];
	for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (r() < pAB) W.push([a, b]);
	return { n, m, X, Y, W };
}

// (XY)[a][b] = number of triangles through the edge a–b
export const triangles = (g: Lopsided, a: number, b: number): number => g.X[a].reduce((s, x, c) => s + x * g.Y[c][b], 0);

// --- How big is n^ε? ----------------------------------------------------------

// Speedup factors as log₂, against x = log₂ n (constants ignored)
export const speed = {
	sum3Poly: (x: number): number => 0.0008 * x, // n² / n^1.9992
	sum3Log: (x: number): number => 2 * Math.log2(x), // ≈ log² n (Chan 2018, ignoring loglog factors)
	apspPoly: (x: number): number => 0.0005 * x, // n³ / n^2.9995
	apspLog: (x: number): number => Math.sqrt(x), // 2^{√log n} (Williams 2014, constant ignored)
};

// Smallest x = log₂ n where f overtakes g (bisection over a sign change)
export function crossover(f: (x: number) => number, g: (x: number) => number, lo = 16, hi = 1e9): number {
	for (let it = 0; it < 200; it++) {
		const mid = Math.sqrt(lo * hi);
		if (f(mid) > g(mid)) hi = mid;
		else lo = mid;
	}
	return hi;
}
