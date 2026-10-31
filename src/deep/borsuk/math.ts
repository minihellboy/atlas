// Exact arithmetic behind the Borsuk deep dive: planar sets on the Eisenstein
// lattice (integer squared distances), diameter graphs and their colourings,
// the ±1 cube and the x ⊗ x embedding of Kahn and Kalai, the Frankl–Wilson
// polynomial method modulo p, BigInt counting for the record dimensions, the
// G₂(4) graph built from PG(2, 16), its Euclidean representation, and the
// 63-dimensional construction with its extra point in Q(√222).
// Kept free of DOM imports so the Node tests can compile it on its own.

// --- Planar sets on the Eisenstein lattice ----------------------------------------

// A point a + bω with ω = e^{2πi/3}; |a + bω|² = a² − ab + b² is an integer, so
// diameters and the diameter graph are exact
export type EPoint = [number, number];

export const enorm = (p: EPoint, q: EPoint): number => {
	const a = p[0] - q[0], b = p[1] - q[1];
	return a * a - a * b + b * b;
};

export const ecart = (p: EPoint): [number, number] => [p[0] - p[1] / 2, (p[1] * Math.sqrt(3)) / 2];

// Inverse of ecart, rounded to the nearest lattice point
export function enearest(x: number, y: number): EPoint {
	const b0 = (2 * y) / Math.sqrt(3);
	const a0 = x + b0 / 2;
	let best: EPoint = [Math.round(a0), Math.round(b0)], bd = Infinity;
	for (let da = -1; da <= 1; da++)
		for (let db = -1; db <= 1; db++) {
			const c: EPoint = [Math.round(a0) + da, Math.round(b0) + db];
			const [cx, cy] = ecart(c);
			const d = (cx - x) ** 2 + (cy - y) ** 2;
			if (d < bd) (bd = d, best = c);
		}
	return best;
}

export interface DiameterGraph {
	d2: number; // squared diameter
	edges: [number, number][]; // pairs at distance exactly the diameter
}

export function diameterGraph(pts: EPoint[]): DiameterGraph {
	let d2 = 0;
	for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) d2 = Math.max(d2, enorm(pts[i], pts[j]));
	const edges: [number, number][] = [];
	for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (enorm(pts[i], pts[j]) === d2) edges.push([i, j]);
	return { d2, edges };
}

// A finite set splits into pieces of smaller diameter exactly when each piece
// avoids every diameter pair: the Borsuk number of a finite set is the
// chromatic number of its diameter graph. Exact, by backtracking (DSATUR order).
export function chromatic(n: number, edges: [number, number][]): { chi: number; colour: number[] } {
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [a, b] of edges) (adj[a].push(b), adj[b].push(a));
	if (n === 0) return { chi: 0, colour: [] };
	for (let k = 1; k <= n; k++) {
		const colour = new Array<number>(n).fill(-1);
		let steps = 0;
		const pick = (): number => {
			let best = -1, bs = -1, bd = -1;
			for (let v = 0; v < n; v++) {
				if (colour[v] >= 0) continue;
				const seen = new Set<number>();
				for (const w of adj[v]) if (colour[w] >= 0) seen.add(colour[w]);
				if (seen.size > bs || (seen.size === bs && adj[v].length > bd)) (best = v, bs = seen.size, bd = adj[v].length);
			}
			return best;
		};
		const go = (left: number): boolean => {
			if (left === 0) return true;
			if (++steps > 2e6) return false;
			const v = pick();
			const used = new Set(adj[v].map((w) => colour[w]));
			const maxUsed = Math.max(-1, ...colour);
			for (let c = 0; c < k && c <= maxUsed + 1; c++) {
				if (used.has(c)) continue;
				colour[v] = c;
				if (go(left - 1)) return true;
				colour[v] = -1;
			}
			return false;
		};
		if (go(n)) return { chi: k, colour };
	}
	return { chi: n, colour: [...Array(n).keys()] };
}

// Pál (1920): every planar set of diameter D lies in a regular hexagon of
// width D. Three slabs of width D with normals at θ, θ + 60°, θ + 120° meet
// in a regular hexagon centred at c iff n₁·c, n₂·c, n₃·c can be chosen in the
// allowed windows with n₂ = n₁ + n₃; scan θ for the widest margin. Cutting
// the hexagon from c to three alternate edge midpoints gives three pentagons of
// diameter (√3/2)·D. Floating point; the resulting pieces are checked exactly.
export interface PalCover {
	theta: number;
	center: [number, number];
	margin: number;
	hexagon: [number, number][];
	cuts: [number, number][]; // the three edge midpoints joined to the centre
	piece: number[]; // 0, 1, 2 for each point
}

export function palCover(pts: [number, number][], D: number): PalCover | null {
	if (pts.length < 2) return null;
	const nrm = (a: number): [number, number] => [Math.cos(a), Math.sin(a)];
	let best: PalCover | null = null;
	for (let s = 0; s < 720; s++) {
		const theta = (s / 720) * (Math.PI / 3);
		const n1 = nrm(theta), n2 = nrm(theta + Math.PI / 3), n3 = nrm(theta + (2 * Math.PI) / 3);
		const win = [n1, n2, n3].map((n) => {
			let lo = Infinity, hi = -Infinity;
			for (const [x, y] of pts) {
				const t = n[0] * x + n[1] * y;
				lo = Math.min(lo, t);
				hi = Math.max(hi, t);
			}
			return [hi - D / 2, lo + D / 2];
		});
		const lo2 = Math.max(win[1][0], win[0][0] + win[2][0]);
		const hi2 = Math.min(win[1][1], win[0][1] + win[2][1]);
		const margin = hi2 - lo2;
		if (best && margin <= best.margin) continue;
		if (margin < -1e-9) continue;
		const a2 = (lo2 + hi2) / 2;
		const l1 = Math.max(win[0][0], a2 - win[2][1]), u1 = Math.min(win[0][1], a2 - win[2][0]);
		const a1 = (l1 + u1) / 2, a3 = a2 - a1;
		// Solve n1·c = a1, n3·c = a3
		const det = n1[0] * n3[1] - n1[1] * n3[0];
		const c: [number, number] = [(a1 * n3[1] - n1[1] * a3) / det, (n1[0] * a3 - a1 * n3[0]) / det];
		const R = D / Math.sqrt(3);
		const hexagon: [number, number][] = [];
		for (let k = 0; k < 6; k++) {
			const a = theta + Math.PI / 6 + (k * Math.PI) / 3;
			hexagon.push([c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]);
		}
		const cuts: [number, number][] = [0, 2, 4].map((k) => {
			const a = theta + (k * Math.PI) / 3;
			return [c[0] + (D / 2) * Math.cos(a), c[1] + (D / 2) * Math.sin(a)];
		});
		const piece = pts.map(([x, y]) => {
			let a = Math.atan2(y - c[1], x - c[0]) - theta;
			a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
			return Math.min(2, Math.floor(a / ((2 * Math.PI) / 3)));
		});
		best = { theta, center: c, margin, hexagon, cuts, piece };
	}
	return best;
}

// Lattice points of the Reuleaux triangle with corners 0, r, r + rω (width r)
export function reuleaux(r: number): EPoint[] {
	const V: EPoint[] = [[0, 0], [r, 0], [r, r]];
	const out: EPoint[] = [];
	for (let a = -r; a <= 2 * r; a++) for (let b = -r; b <= 2 * r; b++) if (V.every((v) => enorm([a, b], v) <= r * r)) out.push([a, b]);
	return out;
}

export function latticeDisk(r2: number): EPoint[] {
	const out: EPoint[] = [];
	const R = Math.ceil(Math.sqrt(r2)) + 2;
	for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (enorm([a, b], [0, 0]) <= r2) out.push([a, b]);
	return out;
}

// --- The sphere in R³: four pieces suffice, three do not --------------------------

// The radial projection of the faces of a regular tetrahedron cuts the unit
// sphere into four spherical triangles with corners at the vertices (pairwise
// |t_i − t_j|² = 8/3). The farthest pair in a piece is a corner and the
// midpoint of the opposite side: squared diameter 2 + 2/√3 ≈ 3.155 < 4.
export const TETRA: [number, number, number][] = [
	[1, 1, 1],
	[1, -1, -1],
	[-1, 1, -1],
	[-1, -1, 1],
].map(([x, y, z]) => [x / Math.sqrt(3), y / Math.sqrt(3), z / Math.sqrt(3)] as [number, number, number]);
export const TETRA_PIECE_D2 = 2 + 2 / Math.sqrt(3);

// --- The ±1 cube and x ⊗ x ----------------------------------------------------------

// Q_n (n = 4p): vectors x ∈ {±1}ⁿ with x₁ = +1 and an even number of −1s,
// stored as the bitmask of the −1 positions among coordinates 2..n (bits
// 0..n−2). |Q_n| = 2^{n−2}.
export function cubeQ(n: number): number[] {
	const out: number[] = [];
	for (let m = 0; m < 1 << (n - 1); m++) if (popcount(m) % 2 === 0) out.push(m);
	return out;
}

export function popcount(x: number): number {
	x = x - ((x >>> 1) & 0x55555555);
	x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
	return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

// ⟨x, y⟩ = n − 2·#{coordinates where they differ}
export const cubeDot = (n: number, x: number, y: number): number => n - 2 * popcount(x ^ y);

// ±1 entries of a mask vector (coordinate 1 is always +1)
export const signs = (n: number, x: number): number[] => Array.from({ length: n }, (_, i) => (i === 0 ? 1 : (x >> (i - 1)) & 1 ? -1 : 1));

// x ⊗ x as the list of its off-diagonal entries x_i x_j, i < j (the diagonal is
// all ones and carries no information): C(n, 2) coordinates
export function tensorSquare(v: number[]): number[] {
	const out: number[] = [];
	for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) out.push(v[i] * v[j]);
	return out;
}

// ‖x⊗x − y⊗y‖² in the full n×n (Frobenius) form: 2n² − 2⟨x, y⟩²
export const tensorDist2 = (n: number, dot: number): number => 2 * n * n - 2 * dot * dot;

// The extremal family with no orthogonal pair: −1-sets of size < p, or whose
// complement in {2..n} has size < p − 1. Pairwise differences stay below 2p
// within each half and above 2p across; size Σ_{i<p} C(n−1, i).
export function extremalFamily(p: number): number[] {
	const n = 4 * p;
	return cubeQ(n).filter((m) => popcount(m) < p || n - 1 - popcount(m) < p - 1);
}

export function hasOrthogonalPair(n: number, fam: number[]): [number, number] | null {
	for (let i = 0; i < fam.length; i++) for (let j = i + 1; j < fam.length; j++) if (popcount(fam[i] ^ fam[j]) * 2 === n) return [fam[i], fam[j]];
	return null;
}

// --- Polynomial method mod p ----------------------------------------------------------

// Multilinear polynomials in y₂..y_n over F_p (y_i² = 1 on the cube), as a map
// from monomial mask to coefficient
export type Poly = Map<number, number>;

const mod = (a: number, p: number): number => ((a % p) + p) % p;

function polyMul(a: Poly, b: Poly, p: number): Poly {
	const out: Poly = new Map();
	for (const [ma, ca] of a)
		for (const [mb, cb] of b) {
			const m = ma ^ mb;
			out.set(m, mod((out.get(m) ?? 0) + ca * cb, p));
		}
	for (const [m, c] of out) if (c === 0) out.delete(m);
	return out;
}

// F_x(y) = Π_{i=1}^{p−1} (⟨x, y⟩ − i) mod p, expanded and reduced; ⟨x, y⟩ =
// 1 + Σ_{j≥2} x_j y_j because x₁ = y₁ = 1
export function fwPoly(n: number, p: number, x: number): Poly {
	const v = signs(n, x);
	let out: Poly = new Map([[0, 1]]);
	for (let i = 1; i < p; i++) {
		const lin: Poly = new Map([[0, mod(1 - i, p)]]);
		for (let j = 1; j < n; j++) lin.set(1 << (j - 1), mod(v[j], p));
		out = polyMul(out, lin, p);
	}
	return out;
}

export function polyEval(n: number, f: Poly, y: number, p: number): number {
	let s = 0;
	for (const [m, c] of f) s += popcount(m & y) % 2 ? -c : c;
	void n;
	return mod(s, p);
}

// All monomials of degree < p in n − 1 variables, in degree order
export function monomials(n: number, p: number): number[] {
	const out: number[] = [];
	for (let m = 0; m < 1 << (n - 1); m++) if (popcount(m) < p) out.push(m);
	return out.sort((a, b) => popcount(a) - popcount(b) || a - b);
}

// Rank over F_p of an integer matrix (rows), by Gaussian elimination
export function rankModP(rows: number[][], p: number): number {
	const A = rows.map((r) => r.map((x) => mod(x, p)));
	const cols = A.length ? A[0].length : 0;
	let rank = 0;
	const inv = (a: number): number => {
		let r = 1, b = a, e = p - 2;
		while (e > 0) {
			if (e & 1) r = Number((BigInt(r) * BigInt(b)) % BigInt(p));
			b = Number((BigInt(b) * BigInt(b)) % BigInt(p));
			e >>= 1;
		}
		return r;
	};
	for (let c = 0; c < cols && rank < A.length; c++) {
		let piv = -1;
		for (let r = rank; r < A.length; r++) if (A[r][c]) { piv = r; break; }
		if (piv < 0) continue;
		[A[rank], A[piv]] = [A[piv], A[rank]];
		const iv = inv(A[rank][c]);
		for (let r = rank + 1; r < A.length; r++) {
			const f = A[r][c];
			if (!f) continue;
			const g = (f * iv) % p;
			for (let k = c; k < cols; k++) A[r][k] = mod(A[r][k] - g * A[rank][k], p);
		}
		rank++;
	}
	return rank;
}

// --- Counting with BigInt -------------------------------------------------------------

export function binom(n: number, k: number): bigint {
	if (k < 0 || k > n) return 0n;
	let r = 1n;
	for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1);
	return r;
}

const ceilDiv = (a: bigint, b: bigint): bigint => (a + b - 1n) / b;

export const isPrime = (n: number): boolean => {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
};

export const isPrimePower = (n: number): boolean => {
	if (n < 2) return false;
	let d = 2;
	while (n % d) d++;
	while (n % d === 0) n /= d;
	return n === 1;
};

// The ±1 version: Q_n with n = 4p, p an odd prime, embedded by x ↦ x ⊗ x in
// dimension C(n, 2). Any piece of smaller diameter has no orthogonal pair, so
// at most α = Σ_{i<p} C(n−1, i) points (sharp, by extremalFamily).
export interface CubeCount {
	p: number;
	n: number;
	dim: number;
	points: bigint;
	alpha: bigint;
	pieces: bigint; // ⌈points / α⌉
	beats: boolean; // pieces > dim + 1
}

export function cubeCount(p: number): CubeCount {
	const n = 4 * p;
	const points = 1n << BigInt(n - 2);
	let alpha = 0n;
	for (let i = 0; i < p; i++) alpha += binom(n - 1, i);
	const dim = (n * (n - 1)) / 2;
	const pieces = ceilDiv(points, alpha);
	return { p, n, dim, points, alpha, pieces, beats: pieces > BigInt(dim + 1) };
}

// Kahn–Kalai (1993): balanced cuts of K_m, m = 4k with k a prime power, in
// dimension C(m, 2) − 1. Frankl–Wilson bounds a family of 2k-subsets with no
// intersection of size k by 2·C(m−1, k−1) sets, i.e. C(m−1, k−1) cuts (each
// cut is two complementary sets). The printed formula divided by 2 once more;
// with the correct count, m = 52 gives 1562 > 1326 (Jenrich 2018, after
// Weißbach and Kretschmer).
export interface KKCount {
	k: number;
	m: number;
	dim: number;
	cuts: bigint;
	printed: bigint; // ⌈cuts / (2·C(m−1, k−1))⌉, the 1993 formula
	corrected: bigint; // ⌈cuts / C(m−1, k−1)⌉
}

export function kkCount(k: number): KKCount {
	const m = 4 * k;
	const cuts = binom(m, 2 * k) / 2n;
	const fw = binom(m - 1, k - 1);
	return { k, m, dim: (m * (m - 1)) / 2 - 1, cuts, printed: ceilDiv(cuts, 2n * fw), corrected: ceilDiv(cuts, fw) };
}

// Both families grow like (27/16)^k with dimension ≈ 8k², so the number of
// pieces grows like c^{√d} with c = (27/16)^{1/√8} ≈ 1.2032
export const KK_BASE = (27 / 16) ** (1 / Math.sqrt(8));

export const log10Big = (x: bigint): number => {
	const s = x.toString();
	return Math.log10(Number(s.slice(0, 15))) + s.length - Math.min(15, s.length);
};

// --- The record descent ---------------------------------------------------------------

export interface RecordStep {
	year: number;
	dim: number;
	who: string;
	how: string;
	url?: string;
	claim?: boolean; // not a finite set, or not independently checked
}

export const RECORDS: RecordStep[] = [
	{ year: 1993, dim: 1325, who: 'Kahn–Kalai', how: 'cuts of K₅₂ and the Frankl–Wilson theorem; the numerical claim needed a corrected count (Jenrich 2018)', url: 'https://arxiv.org/abs/math/9307229v1' },
	{ year: 1994, dim: 946, who: 'Nilli', how: 'a two-page refinement of the Kahn–Kalai argument (Contemp. Math. 178)' },
	{ year: 1997, dim: 561, who: 'Raigorodskii', how: 'refined vector families', url: 'https://www.mathnet.ru/eng/rm912' },
	{ year: 2000, dim: 560, who: 'Weißbach', how: 'refined vector families' },
	{ year: 2002, dim: 323, who: 'Hinrichs', how: 'spherical codes from the Leech lattice' },
	{ year: 2002.4, dim: 321, who: 'Pikhurko', how: 'a refinement of Hinrichs’s Leech-lattice code', url: 'https://arxiv.org/abs/math/0202112v1' },
	{ year: 2003, dim: 298, who: 'Hinrichs–Richter', how: 'spherical codes; every n ≥ 298', url: 'https://doi.org/10.1016/S0012-365X(02)00833-6' },
	{ year: 2013, dim: 65, who: 'Bondarenko', how: 'the G₂(4) graph: 416 points, two distances, at least 84 pieces', url: 'https://arxiv.org/abs/1305.2584v3' },
	{ year: 2013.6, dim: 64, who: 'Jenrich–Brouwer', how: '352 of the 416 points lie in a hyperplane: at least 71 pieces', url: 'https://arxiv.org/abs/1308.0206v6' },
	{ year: 2026.4, dim: 63, who: 'Grinsztajn (with GPT-5.5 Pro)', how: '320 of the points lie in codimension 2, plus one projected point: at least 65 pieces', url: 'https://github.com/maaxgrin/borsuk-63-counterexample' },
	{ year: 2026.73, dim: 9, who: 'OpenAI (claim)', how: 'all rank-one projectors on R⁴: a compact infinite set, claimed to need more than 10 pieces; not independently confirmed', url: 'https://github.com/openai/math/blob/main/preprints/A-nine-dimensional-counterexample-to-Borsuks-covering-assertion-September-23-2026/paper.pdf', claim: true },
];

// --- GF(16) and PG(2, 16) ------------------------------------------------------------

// GF(16) = F₂[α]/(α⁴ + α + 1), elements as 4-bit integers
export function gfMul(a: number, b: number): number {
	let out = 0;
	while (b) {
		if (b & 1) out ^= a;
		b >>= 1;
		a <<= 1;
		if (a & 16) a ^= 0b10011;
	}
	return out & 15;
}

const GF_MUL: number[] = [];
for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) GF_MUL[a * 16 + b] = gfMul(a, b);
const gm = (a: number, b: number): number => GF_MUL[a * 16 + b];
const gpow = (a: number, e: number): number => {
	let r = 1;
	for (let i = 0; i < e; i++) r = gm(r, a);
	return r;
};
const GF_INV: number[] = [0];
for (let a = 1; a < 16; a++) GF_INV[a] = gpow(a, 14);

// α-power name of a field element (0, 1, α, …, α¹⁴)
export function gfName(a: number): string {
	if (a === 0) return '0';
	if (a === 1) return '1';
	for (let e = 1; e < 15; e++) if (gpow(2, e) === a) return e === 1 ? 'α' : `α${String(e).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`;
	return '?';
}

export type P3 = [number, number, number];

function normalize3(v: P3): P3 {
	for (const x of v) if (x) {
		const iv = GF_INV[x];
		return [gm(iv, v[0]), gm(iv, v[1]), gm(iv, v[2])];
	}
	throw new Error('zero vector');
}

const key3 = (v: P3): number => v[0] * 256 + v[1] * 16 + v[2];

// Hermitian form h(u, w) = Σ u_i w_i⁴ (w ↦ w⁴ is the involution of GF(16)/GF(4))
export const herm = (u: P3, w: P3): number => gm(u[0], gpow(w[0], 4)) ^ gm(u[1], gpow(w[1], 4)) ^ gm(u[2], gpow(w[2], 4));

// --- The G₂(4) graph -----------------------------------------------------------------

export const WORDS = 13; // 416 vertices in 13 words of 32 bits

export interface G24 {
	points: P3[]; // the 273 points of PG(2, 16), sorted as tuples
	isotropic: P3[]; // the 65 points with h(p, p) = 0 (the Hermitian unital)
	nonisotropic: P3[]; // the other 208
	vertices: [number, number, number][]; // orthogonal triples of non-isotropic points (indices into nonisotropic)
	iso15: number[][]; // T(A): the 15 isotropic points on the three sides of each triple
	adj: Uint32Array; // 416 × 13 words
	n: number;
}

export const bitHas = (adj: Uint32Array, v: number, w: number): boolean => ((adj[v * WORDS + (w >>> 5)] >>> (w & 31)) & 1) === 1;

export function buildG24(): G24 {
	const points: P3[] = [];
	const seen = new Set<number>();
	for (let a = 0; a < 16; a++)
		for (let b = 0; b < 16; b++)
			for (let c = 0; c < 16; c++) {
				if (!a && !b && !c) continue;
				const p = normalize3([a, b, c]);
				const k = key3(p);
				if (!seen.has(k)) (seen.add(k), points.push(p));
			}
	points.sort((u, w) => key3(u) - key3(w));
	const isotropic = points.filter((p) => herm(p, p) === 0);
	const nonisotropic = points.filter((p) => herm(p, p) !== 0);
	const isoIndex = new Map(isotropic.map((p, i) => [key3(p), i]));
	const N = nonisotropic.length;
	const orth: boolean[][] = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
	for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (herm(nonisotropic[i], nonisotropic[j]) === 0) orth[i][j] = orth[j][i] = true;
	const vertices: [number, number, number][] = [];
	for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (orth[i][j]) for (let k = j + 1; k < N; k++) if (orth[i][k] && orth[j][k]) vertices.push([i, j, k]);
	// Isotropic points on the line through a and b
	const onLine = (a: P3, b: P3): number[] => {
		const out = new Set<number>();
		for (let l = 0; l < 16; l++)
			for (let m = 0; m < 16; m++) {
				if (!l && !m) continue;
				const v: P3 = [gm(l, a[0]) ^ gm(m, b[0]), gm(l, a[1]) ^ gm(m, b[1]), gm(l, a[2]) ^ gm(m, b[2])];
				const i = isoIndex.get(key3(normalize3(v)));
				if (i !== undefined) out.add(i);
			}
		return [...out];
	};
	const iso15 = vertices.map(([i, j, k]) => {
		const s = new Set<number>([...onLine(nonisotropic[i], nonisotropic[j]), ...onLine(nonisotropic[i], nonisotropic[k]), ...onLine(nonisotropic[j], nonisotropic[k])]);
		return [...s].sort((a, b) => a - b);
	});
	const n = vertices.length;
	// 65-bit masks of T(A) as three words
	const tm = new Uint32Array(n * 3);
	iso15.forEach((s, v) => s.forEach((i) => (tm[v * 3 + (i >>> 5)] |= 1 << (i & 31))));
	const adj = new Uint32Array(n * WORDS);
	for (let u = 0; u < n; u++)
		for (let v = u + 1; v < n; v++) {
			const c = popcount(tm[u * 3] & tm[v * 3]) + popcount(tm[u * 3 + 1] & tm[v * 3 + 1]) + popcount(tm[u * 3 + 2] & tm[v * 3 + 2]);
			if (c === 3) {
				adj[u * WORDS + (v >>> 5)] |= 1 << (v & 31);
				adj[v * WORDS + (u >>> 5)] |= 1 << (u & 31);
			}
		}
	return { points, isotropic, nonisotropic, vertices, iso15, adj, n };
}

let cached: G24 | null = null;
export const g24 = (): G24 => (cached ??= buildG24());

// Bitset helpers on vertex sets of the 416-vertex graph
export type VSet = Uint32Array;
export const vset = (items: Iterable<number> = []): VSet => {
	const s = new Uint32Array(WORDS);
	for (const v of items) s[v >>> 5] |= 1 << (v & 31);
	return s;
};
export const row = (g: G24, v: number): VSet => g.adj.subarray(v * WORDS, v * WORDS + WORDS);
export const vand = (a: VSet, b: VSet): VSet => a.map((x, i) => x & b[i]);
export const vcount = (a: VSet): number => {
	let c = 0;
	for (let i = 0; i < WORDS; i++) c += popcount(a[i]);
	return c;
};
export const vlist = (a: VSet): number[] => {
	const out: number[] = [];
	for (let i = 0; i < WORDS; i++) for (let w = a[i]; w; w &= w - 1) out.push(i * 32 + (31 - Math.clz32(w & -w)));
	return out;
};
const countAnd = (g: G24, u: number, v: number): number => {
	let c = 0;
	for (let i = 0; i < WORDS; i++) c += popcount(g.adj[u * WORDS + i] & g.adj[v * WORDS + i]);
	return c;
};

export interface SRGCheck {
	v: number;
	degrees: number[];
	edges: number;
	lambdas: number[];
	mus: number[];
}

export function srgCheck(g: G24): SRGCheck {
	const degrees = new Set<number>(), lambdas = new Set<number>(), mus = new Set<number>();
	let edges = 0;
	for (let u = 0; u < g.n; u++) {
		degrees.add(vcount(row(g, u)));
		for (let v = u + 1; v < g.n; v++) {
			const c = countAnd(g, u, v);
			if (bitHas(g.adj, u, v)) (lambdas.add(c), edges++);
			else mus.add(c);
		}
	}
	const s = (x: Set<number>): number[] => [...x].sort((a, b) => a - b);
	return { v: g.n, degrees: s(degrees), edges, lambdas: s(lambdas), mus: s(mus) };
}

// Sizes of T(A) ∩ T(A′) over all pairs, split by adjacency
export function isoIntersections(g: G24): { adjacent: Record2; non: Record2 } {
	const adjacent: Record2 = {}, non: Record2 = {};
	for (let u = 0; u < g.n; u++) {
		const su = new Set(g.iso15[u]);
		for (let v = u + 1; v < g.n; v++) {
			const c = g.iso15[v].filter((i) => su.has(i)).length;
			const h = bitHas(g.adj, u, v) ? adjacent : non;
			h[c] = (h[c] ?? 0) + 1;
		}
	}
	return { adjacent, non };
}
type Record2 = { [size: number]: number };

// The local tower: the common neighbourhood of a triangle has 14 vertices,
// and the graph it induces is 4-regular and bipartite (the co-Heawood graph),
// so it has no triangle: no clique can have more than 3 + 2 = 5 vertices.
export interface Local {
	common: number[];
	edges: [number, number][]; // inside common, as indices into common
	degrees: number[];
	side: number[] | null; // a 2-colouring if bipartite
}

export function triangleLocal(g: G24, u: number, v: number, w: number): Local {
	const common = vlist(vand(vand(row(g, u), row(g, v)), row(g, w)));
	const edges: [number, number][] = [];
	for (let i = 0; i < common.length; i++) for (let j = i + 1; j < common.length; j++) if (bitHas(g.adj, common[i], common[j])) edges.push([i, j]);
	const degrees = common.map((_, i) => edges.filter(([a, b]) => a === i || b === i).length);
	const side = new Array<number>(common.length).fill(-1);
	let ok = true;
	for (let s = 0; s < common.length && ok; s++) {
		if (side[s] >= 0) continue;
		side[s] = 0;
		const queue = [s];
		while (queue.length && ok) {
			const a = queue.shift()!;
			for (const [x, y] of edges) {
				const b = x === a ? y : y === a ? x : -1;
				if (b < 0) continue;
				if (side[b] < 0) (side[b] = 1 - side[a], queue.push(b));
				else if (side[b] === side[a]) ok = false;
			}
		}
	}
	return { common, edges, degrees, side: ok ? side : null };
}

// Exhaustive clique bound: visit every triangle u < v < w and test whether its
// common neighbourhood contains an edge (a K₅) or a triangle (a K₆). Resumable,
// so a figure can run it in slices.
export interface TriangleScan {
	u: number;
	triangles: number;
	commonSizes: Set<number>;
	k5: boolean;
	k6: boolean;
	done: boolean;
}

export const newScan = (): TriangleScan => ({ u: 0, triangles: 0, commonSizes: new Set(), k5: false, k6: false, done: false });

export function scanTriangles(g: G24, s: TriangleScan, uStop: number): void {
	const A = g.adj;
	const cn = new Uint32Array(WORDS);
	for (; s.u < Math.min(uStop, g.n); s.u++) {
		const u = s.u;
		for (const v of vlist(row(g, u))) {
			if (v <= u) continue;
			for (let i = 0; i < WORDS; i++) cn[i] = A[u * WORDS + i] & A[v * WORDS + i];
			for (const w of vlist(cn)) {
				if (w <= v) continue;
				s.triangles++;
				// common neighbourhood of u, v, w
				const c: number[] = [];
				for (let i = 0; i < WORDS; i++) for (let x = cn[i] & A[w * WORDS + i]; x; x &= x - 1) c.push(i * 32 + (31 - Math.clz32(x & -x)));
				s.commonSizes.add(c.length);
				for (let a = 0; a < c.length; a++)
					for (let b = a + 1; b < c.length; b++) {
						if (!bitHas(A, c[a], c[b])) continue;
						s.k5 = true;
						for (let d = b + 1; d < c.length; d++) if (bitHas(A, c[a], c[d]) && bitHas(A, c[b], c[d])) s.k6 = true;
					}
			}
		}
	}
	if (s.u >= g.n) s.done = true;
}

// A clique search by bitset branch and bound (independent of the scan): is
// there a clique of the given size inside the vertex set?
export function findClique(g: G24, within: number[], size: number): number[] | null {
	const allowed = vset(within);
	const go = (cands: VSet, chosen: number[]): number[] | null => {
		if (chosen.length === size) return chosen;
		if (vcount(cands) < size - chosen.length) return null;
		const c = cands.slice();
		for (const v of vlist(cands)) {
			c[v >>> 5] &= ~(1 << (v & 31));
			const r = go(vand(c, row(g, v)), [...chosen, v]);
			if (r) return r;
		}
		return null;
	};
	return go(allowed, []);
}

// --- The partition B₁ ⊔ B₂ ⊔ B₃ ⊔ C ------------------------------------------------------

export interface Partition {
	B: number[][]; // B₁, B₂, B₃ (32 each)
	C: number[]; // 320
	quotient: number[][]; // neighbours of a vertex of part i in part j (constant: an equitable partition)
	equitable: boolean;
}

// Fix the first isotropic point q₀; B is the set of triples containing a point
// orthogonal to q₀ (in the Suzuki-graph picture, the 96 common neighbours of
// two non-adjacent vertices). B falls into three components of 32.
export function partition(g: G24): Partition {
	const q0 = g.isotropic[0];
	const inB = g.vertices.map((t) => t.some((i) => herm(g.nonisotropic[i], q0) === 0));
	const Bv = g.vertices.map((_, i) => i).filter((i) => inB[i]);
	const C = g.vertices.map((_, i) => i).filter((i) => !inB[i]);
	const Bmask = vset(Bv);
	const comp = new Map<number, number>();
	const comps: number[][] = [];
	for (const s of Bv) {
		if (comp.has(s)) continue;
		const c: number[] = [];
		const queue = [s];
		comp.set(s, comps.length);
		while (queue.length) {
			const a = queue.shift()!;
			c.push(a);
			for (const b of vlist(vand(row(g, a), Bmask))) if (!comp.has(b)) (comp.set(b, comps.length), queue.push(b));
		}
		comps.push(c.sort((a, b) => a - b));
	}
	comps.sort((a, b) => a.length - b.length || a[0] - b[0]);
	const parts = [...comps, C];
	const masks = parts.map((p) => vset(p));
	let equitable = true;
	const quotient = parts.map((pi) =>
		masks.map((mj) => {
			const ds = new Set(pi.map((v) => vcount(vand(row(g, v), mj))));
			if (ds.size !== 1) equitable = false;
			return [...ds][0];
		}),
	);
	return { B: comps, C, quotient, equitable };
}

// --- The Euclidean representation -----------------------------------------------------

// G = 96I + 24A − 6J: the Gram matrix of vectors x_v ∈ R⁶⁵ with x·x = 90,
// 18 on edges and −6 on non-edges
export const gram = (g: G24, u: number, v: number): number => (u === v ? 90 : bitHas(g.adj, u, v) ? 18 : -6);

// (G²)_{uv} from common-neighbour counts: G² = 576·G exactly, so G/576 is an
// orthogonal projection and rank G = tr G / 576 = 416·90/576 = 65
export function gramSquareCheck(g: G24): { ok: boolean; rank: number } {
	const deg = vcount(row(g, 0));
	let ok = true;
	for (let u = 0; u < g.n && ok; u++)
		for (let v = u; v < g.n; v++) {
			// Σ_w G_uw G_wv with G = 96I + 24A − 6J: expand using A², AJ = kJ, J² = nJ
			const a = u === v ? 1 : 0, e = u !== v && bitHas(g.adj, u, v) ? 1 : 0;
			const a2 = u === v ? deg : countAnd(g, u, v);
			const s = 96 * 96 * a + 2 * 96 * 24 * e - 2 * 96 * 6 + 576 * a2 - 2 * 24 * 6 * deg + 36 * g.n;
			if (s !== 576 * gram(g, u, v)) { ok = false; break; }
		}
	return { ok, rank: (g.n * 90) / 576 };
}

// Exact rank lower bound: the rank modulo a prime of the Gram matrix of a
// vertex subset (≤ the rational rank). Combined with an explicit orthogonal
// complement this pins the dimension exactly.
export function gramRankModP(g: G24, verts: number[], p = 1000003): number {
	const rows = verts.map((u) => verts.map((v) => gram(g, u, v)));
	const A = rows.map((r) => Float64Array.from(r, (x) => ((x % p) + p) % p));
	const n = verts.length;
	let rank = 0;
	const inv = (a: number): number => {
		let r = 1n, b = BigInt(a), e = BigInt(p - 2);
		const P = BigInt(p);
		while (e > 0n) {
			if (e & 1n) r = (r * b) % P;
			b = (b * b) % P;
			e >>= 1n;
		}
		return Number(r);
	};
	// products stay below p² ≈ 10¹² < 2⁵³
	for (let c = 0; c < n && rank < n; c++) {
		let piv = -1;
		for (let r = rank; r < n; r++) if (A[r][c]) { piv = r; break; }
		if (piv < 0) continue;
		[A[rank], A[piv]] = [A[piv], A[rank]];
		const iv = inv(A[rank][c]);
		const P = A[rank];
		for (let r = rank + 1; r < n; r++) {
			const f = A[r][c];
			if (!f) continue;
			const gfac = (f * iv) % p;
			const R = A[r];
			for (let k = c; k < n; k++) {
				let x = (R[k] - gfac * P[k]) % p;
				if (x < 0) x += p;
				R[k] = x;
			}
		}
		rank++;
	}
	return rank;
}

// Inner products with the block sums S_i = Σ_{y ∈ B_i} x_y, from G alone
export const dotSum = (g: G24, v: number, block: number[]): number => block.reduce((s, y) => s + gram(g, v, y), 0);
export const sumSum = (g: G24, a: number[], b: number[]): number => a.reduce((s, x) => s + dotSum(g, x, b), 0);

// Jenrich (arXiv 1308.0206v6, §8): C splits into 64 cliques of size 5, so the
// 320 points alone need only 64 = 63 + 1 pieces. Found here greedily: group C
// by the 3-set T(A) ∩ T(A′) shared along edges inside C, keep the groups that
// are 5-cliques, and check they partition C.
export function jenrichCliques(g: G24, C: number[]): number[][] {
	const inC = new Set(C);
	const groups = new Map<string, Set<number>>();
	for (const u of C) {
		const su = new Set(g.iso15[u]);
		for (const v of vlist(row(g, u))) {
			if (v <= u || !inC.has(v)) continue;
			const k = g.iso15[v].filter((i) => su.has(i)).join(',');
			if (!groups.has(k)) groups.set(k, new Set());
			groups.get(k)!.add(u).add(v);
		}
	}
	const cliques = [...groups.values()].map((s) => [...s].sort((a, b) => a - b)).filter((c) => c.length === 5 && c.every((a, i) => c.every((b, j) => i === j || bitHas(g.adj, a, b))));
	// Keep a set of disjoint ones covering C, if the groups do so
	const used = new Set<number>();
	const out: number[][] = [];
	for (const c of cliques) if (c.every((v) => !used.has(v))) (c.forEach((v) => used.add(v)), out.push(c));
	return out;
}

// --- Q(√222): the extra point ----------------------------------------------------------

// Numbers a + b√222 with rational a, b (BigInt numerator / denominator)
export interface Rat {
	n: bigint;
	d: bigint;
}
const gcd = (a: bigint, b: bigint): bigint => {
	a = a < 0n ? -a : a;
	b = b < 0n ? -b : b;
	while (b) [a, b] = [b, a % b];
	return a;
};
export const rat = (n: bigint | number, d: bigint | number = 1n): Rat => {
	let N = BigInt(n), D = BigInt(d);
	if (D < 0n) (N = -N, D = -D);
	const g = gcd(N, D) || 1n;
	return { n: N / g, d: D / g };
};
export const radd = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const rsub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const rmul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
export const rcmp = (a: Rat, b: Rat): number => {
	const x = a.n * b.d - b.n * a.d;
	return x > 0n ? 1 : x < 0n ? -1 : 0;
};
export const rnum = (a: Rat): number => Number(a.n) / Number(a.d);
export const rstr = (a: Rat): string => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);

export interface QS {
	a: Rat;
	b: Rat;
} // a + b√222
export const R222 = 222n;
export const qs = (a: Rat, b: Rat = rat(0)): QS => ({ a, b });
export const qadd = (x: QS, y: QS): QS => qs(radd(x.a, y.a), radd(x.b, y.b));
export const qsub = (x: QS, y: QS): QS => qs(rsub(x.a, y.a), rsub(x.b, y.b));
export const qmul = (x: QS, y: QS): QS => qs(radd(rmul(x.a, y.a), rmul(rmul(x.b, y.b), rat(R222))), radd(rmul(x.a, y.b), rmul(x.b, y.a)));
export const qscale = (x: QS, r: Rat): QS => qs(rmul(x.a, r), rmul(x.b, r));
export const qnum = (x: QS): number => rnum(x.a) + rnum(x.b) * Math.sqrt(222);
// Sign of a + b√222, exactly: compare a² with 222·b² when signs differ
export function qsign(x: QS): number {
	const sa = rcmp(x.a, rat(0)), sb = rcmp(x.b, rat(0));
	if (sa >= 0 && sb >= 0) return sa || sb ? 1 : 0;
	if (sa <= 0 && sb <= 0) return -1;
	const a2 = rmul(x.a, x.a), b2 = rmul(rmul(x.b, x.b), rat(R222));
	const c = rcmp(a2, b2);
	return c === 0 ? 0 : sa > 0 ? c : -c;
}
export const qeq = (x: QS, y: QS): boolean => qsign(qsub(x, y)) === 0;
export const qcmpInt = (x: QS, n: number): number => qsign(qsub(x, qs(rat(n))));

// t = (√222 − 1)/13, the positive root of 78t² + 12t = 102
export const T_STAR: QS = qs(rat(-1, 13), rat(1, 13));

// Squared distances from p = t·z_b (‖z_b‖² = 78, z_b·x_c = 18 or −6, ‖x_c‖² = 90)
export const farDist = (t: QS): QS => qadd(qadd(qscale(qmul(t, t), rat(78)), qs(rat(90))), qscale(t, rat(12))); // b ≁ c
export const nearDist = (t: QS): QS => qsub(qadd(qscale(qmul(t, t), rat(78)), qs(rat(90))), qscale(t, rat(36))); // b ∼ c
export const DIAM2 = 192;

// The construction checked from the graph: z_b ⟂ S₁, S₂, S₃ and its inner
// products, computed from G and the partition alone (rationals)
export interface ExtraPoint {
	b: number;
	SS: number[][]; // Gram matrix of S₁, S₂, S₃
	cPerp: boolean; // every x_c ⟂ S₁, S₂, S₃
	zPerp: boolean; // z_b ⟂ S₁, S₂, S₃
	zNorm: Rat; // ‖z_b‖²
	zDots: Set<string>; // values of z_b · x_c
	neighboursInC: number;
}

export function extraPoint(g: G24, P: Partition, b = P.B[0][0]): ExtraPoint {
	const SS = P.B.map((Bi) => P.B.map((Bj) => sumSum(g, Bi, Bj)));
	const cPerp = P.C.every((c) => P.B.every((Bi) => dotSum(g, c, Bi) === 0));
	// z_b = x_b − S₁/32
	const zDotS = (i: number): Rat => rsub(rat(dotSum(g, b, P.B[i])), rat(SS[0][i], 32));
	const zPerp = [0, 1, 2].every((i) => zDotS(i).n === 0n);
	const zNorm = radd(rsub(rat(90), rat(2 * dotSum(g, b, P.B[0]), 32)), rat(SS[0][0], 32 * 32));
	const zDots = new Set(P.C.map((c) => rstr(rsub(rat(gram(g, b, c)), rat(dotSum(g, c, P.B[0]), 32)))));
	const neighboursInC = P.C.filter((c) => bitHas(g.adj, b, c)).length;
	return { b, SS, cPerp, zPerp, zNorm, zDots, neighboursInC };
}
