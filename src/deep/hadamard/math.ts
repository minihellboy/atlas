import { SIGNS, SLOTS, type Slot } from './data';

// Hadamard matrices in exact arithmetic: ±1 matrices stored as rows of bits
// (bit 1 = +1), so the inner product of two rows of length n is
// n − 2·popcount(xor). Classical constructions (Sylvester, Paley, Williamson),
// the Goethals–Seidel array with an optional border of width 4 used by the
// 2026 matrices, and the check H·Hᵀ = n·I over every pair of rows.

export type Signs = Int8Array; // entries ±1
export interface Matrix {
	n: number;
	words: number; // 32-bit words per row
	bits: Uint32Array; // n rows of `words` words
}

export function fromRows(rows: ArrayLike<number>[]): Matrix {
	const n = rows.length, words = Math.ceil(n / 32);
	const bits = new Uint32Array(n * words);
	rows.forEach((row, i) => {
		if (row.length !== n) throw new Error('fromRows: not square');
		for (let j = 0; j < n; j++) {
			if (row[j] === 1) bits[i * words + (j >>> 5)] |= 1 << (j & 31);
			else if (row[j] !== -1) throw new Error('fromRows: entry is not ±1');
		}
	});
	return { n, words, bits };
}
export const entry = (M: Matrix, i: number, j: number): number => ((M.bits[i * M.words + (j >>> 5)] >>> (j & 31)) & 1 ? 1 : -1);
export function flip(M: Matrix, i: number, j: number): void {
	M.bits[i * M.words + (j >>> 5)] ^= 1 << (j & 31);
}

const popcount = (x: number): number => {
	x -= (x >>> 1) & 0x55555555;
	x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
	return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};
export function dot(M: Matrix, a: number, b: number): number {
	let differ = 0;
	const A = a * M.words, B = b * M.words;
	for (let w = 0; w < M.words; w++) differ += popcount(M.bits[A + w] ^ M.bits[B + w]);
	return M.n - 2 * differ;
}

export interface Check {
	n: number;
	pairs: number; // row pairs examined, n(n − 1)/2
	bad: number; // pairs with nonzero inner product
	worst: number; // largest |inner product| off the diagonal
	first: [number, number] | null;
	hadamard: boolean;
}
// Every pair of distinct rows must be orthogonal; the diagonal of H·Hᵀ is n for any ±1 matrix
export function check(M: Matrix): Check {
	let bad = 0, worst = 0, first: [number, number] | null = null;
	for (let a = 0; a < M.n; a++)
		for (let b = a + 1; b < M.n; b++) {
			const d = dot(M, a, b);
			if (d !== 0) {
				bad++;
				if (Math.abs(d) > worst) worst = Math.abs(d);
				first ??= [a, b];
			}
		}
	return { n: M.n, pairs: (M.n * (M.n - 1)) / 2, bad, worst, first, hadamard: bad === 0 };
}

// ---- classical constructions ----

export const kronecker = (A: number[][], B: number[][]): number[][] =>
	A.flatMap((ra) => B.map((rb) => ra.flatMap((a) => rb.map((b) => a * b))));

// Sylvester: the k-fold Kronecker power of [[1, 1], [1, −1]], order 2ᵏ
export function sylvester(k: number): number[][] {
	let H = [[1]];
	for (let i = 0; i < k; i++) H = kronecker([[1, 1], [1, -1]], H);
	return H;
}

export const isPrime = (n: number): boolean => {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
};
// The quadratic character mod a prime p: 0, +1 on nonzero squares, −1 otherwise
export function legendre(p: number): Int8Array {
	const chi = new Int8Array(p).fill(-1);
	chi[0] = 0;
	for (let x = 1; x < p; x++) chi[(x * x) % p] = 1;
	return chi;
}
// The Jacobsthal matrix Q[x][y] = χ(y − x), with Q·Qᵀ = p·I − J
export function jacobsthal(p: number): number[][] {
	const chi = legendre(p);
	return Array.from({ length: p }, (_, x) => Array.from({ length: p }, (_, y) => chi[(((y - x) % p) + p) % p]));
}
// Paley I: p ≡ 3 mod 4 prime gives a (skew) Hadamard matrix of order p + 1
export function paley1(p: number): number[][] {
	if (!isPrime(p) || p % 4 !== 3) throw new Error('paley1: need a prime p ≡ 3 mod 4');
	const Q = jacobsthal(p);
	return [new Array<number>(p + 1).fill(1), ...Q.map((row, x) => [-1, ...row.map((q, y) => (x === y ? 1 : q))])];
}
// Paley II: p ≡ 1 mod 4 prime gives a symmetric Hadamard matrix of order 2(p + 1),
// from the symmetric conference matrix C by C ⊗ [[1, 1], [1, −1]] + I ⊗ [[1, −1], [−1, −1]]
export function paley2(p: number): number[][] {
	if (!isPrime(p) || p % 4 !== 1) throw new Error('paley2: need a prime p ≡ 1 mod 4');
	const Q = jacobsthal(p);
	const C = [[0, ...new Array<number>(p).fill(1)], ...Q.map((row) => [1, ...row])];
	const m = p + 1;
	const H = Array.from({ length: 2 * m }, () => new Array<number>(2 * m).fill(0));
	for (let i = 0; i < m; i++)
		for (let j = 0; j < m; j++) {
			const block = i === j ? [[1, -1], [-1, -1]] : [[C[i][j], C[i][j]], [C[i][j], -C[i][j]]];
			for (const a of [0, 1]) for (const b of [0, 1]) H[2 * i + a][2 * j + b] = block[a][b];
		}
	return H;
}

// ---- which orders the classical constructions reach ----

const primePower = (q: number): boolean => {
	for (let p = 2; p * p <= q; p++) if (q % p === 0) {
		while (q % p === 0) q /= p;
		return q === 1;
	}
	return q > 1;
};
export interface Reach {
	order: number;
	how: string; // empty when Sylvester, Paley and Kronecker products do not reach it
}
// Orders 4t ≤ limit obtained from H(1), H(2), Paley I (q + 1 for a prime power
// q ≡ 3 mod 4), Paley II (2(q + 1) for q ≡ 1 mod 4) and Kronecker products
export function classicalReach(limit: number): Reach[] {
	const how = new Map<number, string>([[1, 'trivial'], [2, 'Sylvester']]);
	for (let q = 3; q + 1 <= limit; q++) {
		if (!primePower(q)) continue;
		if (q % 4 === 3 && !how.has(q + 1)) how.set(q + 1, `Paley I, q = ${q}`);
		if (q % 4 === 1 && 2 * (q + 1) <= limit && !how.has(2 * (q + 1))) how.set(2 * (q + 1), `Paley II, q = ${q}`);
	}
	for (let k = 2; 2 ** k <= limit; k++) how.set(2 ** k, how.get(2 ** k) ?? `Sylvester, 2^${k}`);
	// close under products, smallest orders first
	for (let n = 4; n <= limit; n += 4) {
		if (how.has(n)) continue;
		for (let a = 2; a * a <= n; a++)
			if (n % a === 0 && how.has(a) && how.has(n / a)) {
				how.set(n, `product ${a} × ${n / a}`);
				break;
			}
	}
	const out: Reach[] = [];
	for (let n = 4; n <= limit; n += 4) out.push({ order: n, how: how.get(n) ?? '' });
	return out;
}

// ---- autocorrelation ----

// Periodic autocorrelation P_a(s) = Σ a_i·a_{i+s}, indices mod the length
export function paf(a: Signs, s: number): number {
	let sum = 0;
	for (let i = 0; i < a.length; i++) sum += a[i] * a[(i + s) % a.length];
	return sum;
}
export const pafSum = (seqs: Signs[], s: number): number => seqs.reduce((t, a) => t + paf(a, s), 0);
export const rowSum = (a: Signs): number => a.reduce((t, x) => t + x, 0);

// ---- Williamson ----

// Left multiplication by the quaternion a + bi + cj + dk on (1, i, j, k):
// the sign pattern of the Williamson array
export const QUATERNION_ARRAY: [number, number][][] = [
	[[0, 1], [1, 1], [2, 1], [3, 1]],
	[[1, -1], [0, 1], [3, -1], [2, 1]],
	[[2, -1], [3, 1], [0, 1], [1, -1]],
	[[3, -1], [2, -1], [1, 1], [0, 1]],
];
const circulant = (a: Signs): number[][] => Array.from({ length: a.length }, (_, i) => Array.from({ length: a.length }, (_, j) => a[(((j - i) % a.length) + a.length) % a.length]));
// [[A, B, C, D], [−B, A, −D, C], [−C, D, A, −B], [−D, −C, B, A]] with circulant blocks
export function williamsonArray(seqs: Signs[]): number[][] {
	const blocks = seqs.map(circulant), m = seqs[0].length;
	const H = Array.from({ length: 4 * m }, () => new Array<number>(4 * m).fill(0));
	QUATERNION_ARRAY.forEach((row, I) => row.forEach(([k, sign], J) => {
		for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) H[I * m + i][J * m + j] = sign * blocks[k][i][j];
	}));
	return H;
}

// Four symmetric ±1 sequences of odd length m whose periodic autocorrelations
// cancel at every nonzero shift: Williamson matrices of order m, found by
// search. Sequences failing the power-spectrum bound |â(k)|² ≤ 4m are dropped
// first; pairs are then matched through a table keyed by their autocorrelations.
export function williamsonSearch(m: number): Signs[] | null {
	if (m % 2 === 0) throw new Error('williamsonSearch: odd lengths only');
	if (m === 1) return [0, 1, 2, 3].map(() => Int8Array.of(1));
	const h = (m - 1) / 2;
	interface Cand { seq: Signs; paf: number[] }
	const cands: Cand[] = [];
	for (let mask = 0; mask < 1 << h; mask++) {
		const seq = new Int8Array(m).fill(1);
		for (let i = 1; i <= h; i++) if ((mask >> (i - 1)) & 1) seq[i] = seq[m - i] = -1;
		// a symmetric sequence has a real spectrum â(k) = a₀ + 2Σ aᵢ cos(2πik/m)
		let ok = true;
		for (let k = 0; k <= h && ok; k++) {
			let re = seq[0];
			for (let i = 1; i <= h; i++) re += 2 * seq[i] * Math.cos((2 * Math.PI * i * k) / m);
			if (re * re > 4 * m + 1e-9) ok = false;
		}
		if (ok) cands.push({ seq, paf: Array.from({ length: h }, (_, s) => paf(seq, s + 1)) });
	}
	const table = new Map<string, [number, number]>();
	for (let i = 0; i < cands.length; i++) for (let j = i; j < cands.length; j++) {
		const key = cands[i].paf.map((x, s) => x + cands[j].paf[s]).join();
		if (!table.has(key)) table.set(key, [i, j]);
	}
	for (const [key, [i, j]] of table) {
		const other = table.get(key.split(',').map((x) => -Number(x)).join());
		if (other) return [cands[i].seq, cands[j].seq, cands[other[0]].seq, cands[other[1]].seq];
	}
	return null;
}

// ---- the Goethals–Seidel array, with the border of the 2026 matrices ----

export const parseSigns = (s: string): Signs => Int8Array.from(s, (c) => (c === '+' ? 1 : -1));

// Block rows [A, BR, CR, DR], [−BR, A, DᵀR, −CᵀR], [−CR, −DᵀR, A, BᵀR],
// [−DR, CᵀR, −BᵀR, A] for circulants A, B, C, D with first rows X₀, …, X₃ and
// R the back-diagonal: A[i][j] = X₀[j − i], (BR)[i][j] = X₁[v − 1 − i − j],
// (BᵀR)[i][j] = X₁[i + j + 1]. With `border`, four constant columns and four
// rows are added, as in the matrices of orders 668, 716, 1676 and 1772.
const BORDER_COLUMNS = ['+++-', '--+-', '-+--', '+---'].map(parseSigns);
const BORDER_ROWS: [string, number[]][] = [['-++-', [-1, -1, -1, 1]], ['+-+-', [-1, -1, 1, -1]], ['++--', [-1, 1, -1, -1]], ['----', [1, -1, -1, -1]]];

export function goethalsSeidel(X: Signs[], border: boolean): Matrix {
	const v = X[0].length, b = border ? 4 : 0, n = 4 * v + b;
	const at = (k: number, i: number): number => X[k][((i % v) + v) % v];
	const A = (i: number, j: number): number => at(0, j - i);
	const R = (k: number, i: number, j: number): number => at(k, v - 1 - i - j); // (X_k R)
	const TR = (k: number, i: number, j: number): number => at(k, i + j + 1); // (X_kᵀ R)
	const block: ((i: number, j: number) => number)[][] = [
		[A, (i, j) => R(1, i, j), (i, j) => R(2, i, j), (i, j) => R(3, i, j)],
		[(i, j) => -R(1, i, j), A, (i, j) => TR(3, i, j), (i, j) => -TR(2, i, j)],
		[(i, j) => -R(2, i, j), (i, j) => -TR(3, i, j), A, (i, j) => TR(1, i, j)],
		[(i, j) => -R(3, i, j), (i, j) => TR(2, i, j), (i, j) => -TR(1, i, j), A],
	];
	const rows: Int8Array[] = [];
	if (border)
		for (const [corner, signs] of BORDER_ROWS) {
			const row = new Int8Array(n);
			row.set(parseSigns(corner));
			signs.forEach((s, k) => row.fill(s, b + k * v, b + (k + 1) * v));
			rows.push(row);
		}
	for (let I = 0; I < 4; I++)
		for (let i = 0; i < v; i++) {
			const row = new Int8Array(n);
			if (border) row.set(BORDER_COLUMNS[I]);
			for (let J = 0; J < 4; J++) for (let j = 0; j < v; j++) row[b + J * v + j] = block[I][J](i, j);
			rows.push(row);
		}
	return fromRows(rows);
}

// ---- the twelve orders of August 2026 ----

export const slot = (order: number): Slot => {
	const s = SLOTS.find((t) => t.order === order);
	if (!s) throw new Error(`no data for order ${order}`);
	return s;
};
// The four generators of a cyclic order, cut from the published string
export function generators(order: number): Signs[] {
	const s = slot(order);
	if (!s.cyclic) throw new Error(`order ${order} is over a non-cyclic group and is not reconstructed here`);
	const v = s.signs / 4;
	return [0, 1, 2, 3].map((k) => parseSigns(SIGNS.slice(s.offset + k * v, s.offset + (k + 1) * v)));
}
export const build2026 = (order: number): Matrix => goethalsSeidel(generators(order), slot(order).border === 4);
export const CYCLIC_ORDERS = SLOTS.filter((s) => s.cyclic).map((s) => s.order);

// log₁₀ |det| of a real matrix by Gaussian elimination with partial pivoting
// (floating point; used only to compare random sign matrices with the bound)
export function logAbsDet(rows: number[][]): number {
	const M = rows.map((r) => r.slice()), n = M.length;
	let log = 0;
	for (let c = 0; c < n; c++) {
		let p = c;
		for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
		if (Math.abs(M[p][c]) < 1e-12) return -Infinity;
		[M[c], M[p]] = [M[p], M[c]];
		log += Math.log10(Math.abs(M[c][c]));
		for (let r = c + 1; r < n; r++) {
			const f = M[r][c] / M[c][c];
			if (f !== 0) for (let k = c; k < n; k++) M[r][k] -= f * M[c][k];
		}
	}
	return log;
}
