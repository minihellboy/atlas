// Exact integer linear algebra for the monodromy computations of the 2026
// construction: small matrices over ℤ, exterior powers, Hermite and Smith
// normal forms. Entries stay far below 2^53, so plain numbers are exact.

export type Mat = number[][]; // rows
export type Vec = number[];

export const identity = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const transpose = (M: Mat): Mat => (M.length ? M[0].map((_, j) => M.map((r) => r[j])) : []);
export const mul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
export const apply = (A: Mat, v: Vec): Vec => A.map((r) => r.reduce((s, a, k) => s + a * v[k], 0));
export const sub = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((a, j) => a - B[i][j]));
export const fromColumns = (cols: Vec[]): Mat => transpose(cols);
export const column = (M: Mat, j: number): Vec => M.map((r) => r[j]);
export const equal = (A: Mat, B: Mat): boolean => A.length === B.length && A.every((r, i) => r.length === B[i].length && r.every((a, j) => a === B[i][j]));
export const power = (A: Mat, k: number): Mat => (k === 0 ? identity(A.length) : mul(A, power(A, k - 1)));
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

// Determinant by cofactor expansion (sizes here are at most 6)
export function det(M: Mat): number {
	if (M.length === 0) return 1;
	if (M.length === 1) return M[0][0];
	let d = 0;
	for (let j = 0; j < M.length; j++) {
		if (M[0][j] === 0) continue;
		const minor = M.slice(1).map((r) => r.filter((_, k) => k !== j));
		d += (j % 2 ? -1 : 1) * M[0][j] * det(minor);
	}
	return d;
}

// Inverse of a matrix of determinant ±1, by the adjugate
export function inverse(M: Mat): Mat {
	const d = det(M);
	if (Math.abs(d) !== 1) throw new Error(`inverse: determinant ${d} is not a unit`);
	const n = M.length;
	return Array.from({ length: n }, (_, i) =>
		Array.from({ length: n }, (_, j) => {
			const minor = M.filter((_, r) => r !== j).map((r) => r.filter((_, c) => c !== i));
			return ((i + j) % 2 ? -1 : 1) * det(minor) * d;
		}),
	);
}

// Row Hermite normal form: unimodular row operations bring the rows to
// echelon form with positive pivots and reduced entries above each pivot.
// Zero rows are dropped, so the result is a canonical basis of the row lattice.
export function hermite(rows: Mat): Mat {
	const A = rows.map((r) => [...r]);
	const n = A.length ? A[0].length : 0;
	let top = 0;
	for (let c = 0; c < n && top < A.length; c++) {
		for (;;) {
			let best = -1;
			for (let r = top; r < A.length; r++) if (A[r][c] !== 0 && (best < 0 || Math.abs(A[r][c]) < Math.abs(A[best][c]))) best = r;
			if (best < 0) break;
			[A[top], A[best]] = [A[best], A[top]];
			let clean = true;
			for (let r = top + 1; r < A.length; r++) {
				const q = Math.trunc(A[r][c] / A[top][c]);
				if (q !== 0) for (let k = 0; k < n; k++) A[r][k] -= q * A[top][k];
				if (A[r][c] !== 0) clean = false;
			}
			if (clean) break;
		}
		if (top < A.length && A[top][c] !== 0) {
			if (A[top][c] < 0) A[top] = A[top].map((x) => -x);
			for (let r = 0; r < top; r++) {
				const q = Math.floor(A[r][c] / A[top][c]);
				if (q !== 0) for (let k = 0; k < n; k++) A[r][k] -= q * A[top][k];
			}
			top++;
		}
	}
	return A.slice(0, top).map((r) => r.map((x) => x + 0));
}

// The lattice spanned by a list of vectors, as a canonical basis
export const span = (vectors: Vec[]): Mat => hermite(vectors);
export const sameLattice = (A: Vec[], B: Vec[]): boolean => equal(span(A), span(B));

// A basis of {x ∈ ℤⁿ : Mx = 0}. The kernel of an integer matrix is saturated.
export function kernel(M: Mat): Vec[] {
	const m = M.length, n = M[0].length;
	const aug = Array.from({ length: n }, (_, j) => [...M.map((r) => r[j]), ...identity(n)[j]]);
	// echelon form on the first m coordinates; pivots further right are in the identity block
	return hermite(aug).filter((r) => r.slice(0, m).every((x) => x === 0)).map((r) => r.slice(m));
}

// Invariant factors d₁ | d₂ | … of an integer matrix (zeros included), so
// that coker M ≅ ⊕ ℤ/dᵢ ⊕ ℤ^(rows − rank)
export function smith(M: Mat): number[] {
	const A = M.map((r) => [...r]);
	const m = A.length, n = m ? A[0].length : 0;
	const out: number[] = [];
	for (let t = 0; t < Math.min(m, n); t++) {
		for (;;) {
			let pr = -1, pc = -1;
			for (let i = t; i < m; i++) for (let j = t; j < n; j++) if (A[i][j] !== 0 && (pr < 0 || Math.abs(A[i][j]) < Math.abs(A[pr][pc]))) [pr, pc] = [i, j];
			if (pr < 0) break;
			[A[t], A[pr]] = [A[pr], A[t]];
			for (const r of A) [r[t], r[pc]] = [r[pc], r[t]];
			let clean = true;
			for (let i = t + 1; i < m; i++) {
				const q = Math.trunc(A[i][t] / A[t][t]);
				for (let j = t; j < n; j++) A[i][j] -= q * A[t][j];
				if (A[i][t] !== 0) clean = false;
			}
			for (let j = t + 1; j < n; j++) {
				const q = Math.trunc(A[t][j] / A[t][t]);
				for (let i = t; i < m; i++) A[i][j] -= q * A[i][t];
				if (A[t][j] !== 0) clean = false;
			}
			if (!clean) continue;
			// the pivot must divide everything that remains
			let bad = -1;
			for (let i = t + 1; i < m && bad < 0; i++) for (let j = t + 1; j < n; j++) if (A[i][j] % A[t][t] !== 0) { bad = i; break; }
			if (bad < 0) break;
			for (let j = t; j < n; j++) A[t][j] += A[bad][j];
		}
		out.push(Math.abs(A[t]?.[t] ?? 0));
	}
	return out;
}

// k-element subsets of {0, …, n−1} in lexicographic order: the basis
// e_{i₁} ∧ … ∧ e_{i_k} of the k-th exterior power
export function subsets(n: number, k: number): number[][] {
	if (k === 0) return [[]];
	const out: number[][] = [];
	const rec = (start: number, acc: number[]): void => {
		if (acc.length === k) { out.push(acc); return; }
		for (let i = start; i < n; i++) rec(i + 1, [...acc, i]);
	};
	rec(0, []);
	return out;
}

// The matrix of ∧ᵏM in the subset basis: its entries are the k×k minors
export function exterior(M: Mat, k: number): Mat {
	const S = subsets(M.length, k);
	return S.map((rows) => S.map((cols) => det(rows.map((i) => cols.map((j) => M[i][j])))));
}

// Wedge product of a k-form and an l-form on ℤⁿ, as coefficient vectors
export function wedge(a: Vec, k: number, b: Vec, l: number, n: number): Vec {
	const A = subsets(n, k), B = subsets(n, l), C = subsets(n, k + l);
	const index = new Map(C.map((s, i) => [s.join(), i]));
	const out = new Array<number>(C.length).fill(0);
	A.forEach((s, i) => {
		if (a[i] === 0) return;
		B.forEach((t, j) => {
			if (b[j] === 0 || s.some((x) => t.includes(x))) return;
			const merged = [...s, ...t];
			let sign = 1;
			for (let p = 0; p < merged.length; p++) for (let q = p + 1; q < merged.length; q++) if (merged[p] > merged[q]) sign = -sign;
			out[index.get([...merged].sort((x, y) => x - y).join())!] += sign * a[i] * b[j];
		});
	});
	return out;
}
