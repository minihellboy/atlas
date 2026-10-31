// Complex differential forms for the S⁶ deep dive (no DOM).
//
// Part 1, exact: polynomial forms Σ f dz_I ∧ dz̄_J on ℂⁿ with Gaussian-integer
// coefficients in BigInt, the operators ∂ and ∂̄, and the (p, q) dimensions.
// On ℂⁿ, ∂̄² = 0 holds identically and the code checks it term by term.
//
// Part 2, numerical: an almost complex manifold M ⊂ ℝᴺ (S², S⁶ or S² × S² × S²),
// a 1-form field γ on it given by an ambient formula, dγ by central
// differences, and the type components of dγ at a point. With the conventions
//   dγ(X, Y) = Xγ(Y) − Yγ(X) − γ([X, Y]),
//   N(X, Y) = [JX, JY] − J[JX, Y] − J[X, JY] − [X, Y],
//   Λ^{1,0} = {α : α(JX) = iα(X)},
// a (1,0)-form α satisfies, for real tangent vectors X, Y,
//   (dα)^{0,2}(X + iJX, Y + iJY) = α(N(X, Y)),
// and for a function f, ∂̄∂̄f(X + iJX, Y + iJY) = −(∂f)(N(X, Y)).
// Derivation: X + iJX and Y + iJY span T^{0,1}, which α kills, so
// dα(Z̄, W̄) = −α([Z̄, W̄]). Expanding the bracket, its (1,0) part is
// −½(N − iJN), and α(N − iJN) = 2α(N).

import { add, dot, nijenhuis, norm, proj, randomPoint, scale, S2, S6, sub, cross3, type Vec } from './math';

// --- Gaussian integers -----------------------------------------------------------------

export type Gauss = [bigint, bigint];
export const gAdd = (a: Gauss, b: Gauss): Gauss => [a[0] + b[0], a[1] + b[1]];
export const gMul = (a: Gauss, b: Gauss): Gauss => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const gIsZero = (a: Gauss): boolean => a[0] === 0n && a[1] === 0n;

// --- Polynomial forms on ℂⁿ -------------------------------------------------------------

// One term c · z^a z̄^b dz_I ∧ dz̄_J. I and J are bitmasks over 1..n (bit k−1
// for index k); the wedge is written with every dz before every dz̄, each in
// increasing order.
export interface Term {
	c: Gauss;
	a: number[];
	b: number[];
	I: number;
	J: number;
}

export interface Form {
	n: number;
	terms: Map<string, Term>;
}

const key = (t: Term): string => `${t.I}|${t.J}|${t.a.join(',')}|${t.b.join(',')}`;
export const popcount = (m: number): number => {
	let c = 0;
	for (; m; m &= m - 1) c++;
	return c;
};
// Number of set bits of m strictly below bit k
const below = (m: number, k: number): number => popcount(m & ((1 << k) - 1));

export const emptyForm = (n: number): Form => ({ n, terms: new Map() });

export function addTerm(f: Form, t: Term): void {
	const k = key(t);
	const old = f.terms.get(k);
	const c = old ? gAdd(old.c, t.c) : t.c;
	if (gIsZero(c)) f.terms.delete(k);
	else f.terms.set(k, { ...t, c });
}

export function formOf(n: number, terms: Term[]): Form {
	const f = emptyForm(n);
	for (const t of terms) addTerm(f, t);
	return f;
}

export function addForms(...fs: Form[]): Form {
	const out = emptyForm(fs[0].n);
	for (const f of fs) for (const t of f.terms.values()) addTerm(out, t);
	return out;
}

export const isZero = (f: Form): boolean => f.terms.size === 0;

// Bidegrees present in a form
export function types(f: Form): [number, number][] {
	const s = new Map<string, [number, number]>();
	for (const t of f.terms.values()) {
		const pq: [number, number] = [popcount(t.I), popcount(t.J)];
		s.set(pq.join(','), pq);
	}
	return [...s.values()];
}

// Counts the terms an operator generates before like terms are collected, so
// the figure can show ∂̄∂̄ω vanishing by cancellation rather than by fiat
export interface OpStats {
	generated: number;
}

// ∂(f dz_I ∧ dz̄_J) = Σ_k ∂f/∂z_k dz_k ∧ dz_I ∧ dz̄_J; moving dz_k into place
// past the dz_i with i < k costs (−1)^{#}. ∂̄ is the same with z̄_k, and dz̄_k
// must also pass every dz in I.
function op(f: Form, bar: boolean, stats?: OpStats): Form {
	const out = emptyForm(f.n);
	for (const t of f.terms.values()) {
		for (let k = 0; k < f.n; k++) {
			const e = bar ? t.b[k] : t.a[k];
			if (!e) continue;
			const mask = bar ? t.J : t.I;
			if (mask & (1 << k)) continue;
			const sign = (bar ? popcount(t.I) : 0) + below(mask, k);
			const m = BigInt(sign % 2 ? -e : e);
			const a = t.a.slice(), b = t.b.slice();
			if (bar) b[k]--;
			else a[k]--;
			if (stats) stats.generated++;
			addTerm(out, { c: [t.c[0] * m, t.c[1] * m], a, b, I: bar ? t.I : t.I | (1 << k), J: bar ? t.J | (1 << k) : t.J });
		}
	}
	return out;
}

export const del = (f: Form, stats?: OpStats): Form => op(f, false, stats);
export const delbar = (f: Form, stats?: OpStats): Form => op(f, true, stats);
export const dForm = (f: Form): Form => addForms(del(f), delbar(f));

// dim Λ^{p,q} = C(n, p) · C(n, q)
export function binom(n: number, k: number): number {
	if (k < 0 || k > n) return 0;
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return r;
}
export const bidegreeDim = (n: number, p: number, q: number): number => binom(n, p) * binom(n, q);

// Seeded random polynomial form of type (p, q) with small Gaussian-integer
// coefficients and degree ≤ 2 in each of z, z̄
export function randomForm(n: number, p: number, q: number, seed: number, nTerms = 3): Form {
	let s = seed >>> 0 || 1;
	const rnd = (m: number): number => {
		s = (s * 48271) % 2147483647;
		return s % m;
	};
	const subset = (size: number): number => {
		let m = 0;
		while (popcount(m) < size) m |= 1 << rnd(n);
		return m;
	};
	const terms: Term[] = [];
	for (let i = 0; i < nTerms; i++) {
		let re = rnd(7) - 3, im = rnd(5) - 2;
		if (!re && !im) re = 1;
		const a = Array.from({ length: n }, () => (rnd(3) === 0 ? rnd(3) : 0));
		const b = Array.from({ length: n }, () => (rnd(3) === 0 ? rnd(3) : 0));
		// Keep every term non-holomorphic in z̄ or z so both ∂ and ∂̄ act
		a[rnd(n)] += 1;
		b[rnd(n)] += 1;
		terms.push({ c: [BigInt(re), BigInt(im)], a, b, I: subset(p), J: subset(q) });
	}
	return formOf(n, terms);
}

// LaTeX for a form, grouped by the basis form dz_I ∧ dz̄_J
function gaussTex(c: Gauss, leading: boolean, bare: boolean): string {
	const [re, im] = c;
	let s: string;
	if (im === 0n) s = re === 1n && bare ? '' : re === -1n && bare ? '-' : String(re);
	else if (re === 0n) s = im === 1n ? 'i' : im === -1n ? '-i' : `${im}i`;
	else if (re < 0n && im < 0n) s = `-(${-re}+${im === -1n ? '' : -im}i)`;
	else s = `(${re}${im > 0n ? '+' : '-'}${im === 1n || im === -1n ? '' : (im > 0n ? im : -im)}i)`;
	if (leading) return s;
	return s.startsWith('-') ? ` - ${s.slice(1)}` : ` + ${s}`;
}

function monoTex(a: number[], b: number[]): string {
	let s = '';
	a.forEach((e, k) => { if (e) s += `z_{${k + 1}}${e > 1 ? `^{${e}}` : ''}`; });
	b.forEach((e, k) => { if (e) s += `\\bar z_{${k + 1}}${e > 1 ? `^{${e}}` : ''}`; });
	return s;
}

export function basisTex(I: number, J: number, n: number): string {
	const parts: string[] = [];
	for (let k = 0; k < n; k++) if (I & (1 << k)) parts.push(`dz_{${k + 1}}`);
	for (let k = 0; k < n; k++) if (J & (1 << k)) parts.push(`d\\bar z_{${k + 1}}`);
	return parts.join('\\wedge ');
}

export function formTex(f: Form): string {
	if (isZero(f)) return '0';
	const groups = new Map<string, Term[]>();
	for (const t of [...f.terms.values()].sort((x, y) => x.I - y.I || x.J - y.J)) {
		const g = `${t.I}|${t.J}`;
		if (!groups.has(g)) groups.set(g, []);
		groups.get(g)!.push(t);
	}
	const out: string[] = [];
	for (const ts of groups.values()) {
		const basis = basisTex(ts[0].I, ts[0].J, f.n);
		const poly = ts.map((t, i) => {
			const m = monoTex(t.a, t.b);
			return gaussTex(t.c, i === 0, m !== '') + m;
		}).join('');
		const single = ts.length === 1;
		const coef = single ? poly : `(${poly})`;
		out.push(basis ? `${coef === '' ? '' : coef === '-' ? '-' : coef}\\,${basis}` : poly);
	}
	return out.map((s, i) => (i === 0 || s.startsWith('-') ? s : `+${s}`)).join(' ');
}

// --- Numerical: almost complex submanifolds of ℝᴺ --------------------------------------

export interface AlmostComplex {
	name: string;
	n: number; // complex dimension
	dim: number; // ambient ℝᴺ
	// J at the nearest point of M to p, applied to any vector v of ℝᴺ; on M and
	// for tangent v this is the almost complex structure
	J: (p: Vec, v: Vec) => Vec;
	point: (seed: number) => Vec;
	basis: (x: Vec, seed: number) => Vec[]; // orthonormal e₁, Je₁, …, e_n, Je_n
	nijenhuis: (x: Vec, X: Vec, Y: Vec) => Vec;
}

const unit = (p: Vec): Vec => scale(1 / norm(p), p);

function gramBasis(n: number, x: Vec, Jx: (v: Vec) => Vec, tangent: (v: Vec) => Vec, seed: number): Vec[] {
	let s = seed;
	const rnd = (): number => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
	const out: Vec[] = [];
	while (out.length < 2 * n) {
		let v = tangent(Array.from({ length: x.length }, rnd));
		for (const b of out) v = sub(v, scale(dot(v, b), b));
		const l = norm(v);
		if (l < 1e-6) continue;
		v = scale(1 / l, v);
		out.push(v, Jx(v));
	}
	return out;
}

function sphereAC(name: string, S: typeof S6): AlmostComplex {
	return {
		name,
		n: (S.dim - 1) / 2,
		dim: S.dim,
		J: (p, v) => S.cross(unit(p), v),
		point: (seed) => randomPoint(S.dim, seed),
		basis: (x, seed) => gramBasis((S.dim - 1) / 2, x, (v) => S.cross(x, v), (v) => proj(x, v), seed),
		nijenhuis: (x, X, Y) => nijenhuis(S, x, X, Y),
	};
}

export const S6AC = sphereAC('S⁶', S6);
export const S2AC = sphereAC('S²', S2);

// S² × S² × S² ⊂ ℝ⁹ with J acting on each factor: integrable (a product of
// Riemann spheres), complex dimension 3 like S⁶
const split = (v: Vec): Vec[] => [v.slice(0, 3), v.slice(3, 6), v.slice(6, 9)];
export const S2CubedAC: AlmostComplex = {
	name: 'S² × S² × S²',
	n: 3,
	dim: 9,
	J: (p, v) => {
		const P = split(p), V = split(v);
		return P.flatMap((pi, i) => cross3(unit(pi), V[i]));
	},
	point: (seed) => [0, 1, 2].flatMap((i) => randomPoint(3, seed * 3 + i + 1)),
	basis: (x, seed) => {
		const X = split(x);
		const out: Vec[] = [];
		X.forEach((xi, i) => {
			const [e, f] = gramBasis(1, xi, (v) => cross3(xi, v), (v) => proj(xi, v), seed + 7 * i);
			const pad = (w: Vec): Vec => [0, 1, 2].flatMap((j) => (j === i ? w : [0, 0, 0]));
			out.push(pad(e), pad(f));
		});
		return out;
	},
	// The product of the S² formula on each factor
	nijenhuis: (x, X, Y) => {
		const P = split(x), A = split(X), B = split(Y);
		return P.flatMap((xi, i) => nijenhuis(S2, xi, A[i], B[i]));
	},
};

// Complex numbers as [re, im]
export type Cx = [number, number];
const cAdd = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
const cSub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
const cMul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cAbs = (a: Cx): number => Math.hypot(a[0], a[1]);

// A complex 1-form field on a neighbourhood of M: γ_p(v) ∈ ℂ for v ∈ ℝᴺ
export type OneForm = (p: Vec, v: Vec) => Cx;

// The data of a real 1-form β = ⟨c + Bp, dp⟩ or of a function f = ⟨c, p⟩ + ⟨p, Bp⟩
export interface FieldData {
	c: Vec;
	B: Vec[];
}

export function randomField(dim: number, seed: number): FieldData {
	let s = seed;
	const rnd = (): number => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1;
	return { c: Array.from({ length: dim }, rnd), B: Array.from({ length: dim }, () => Array.from({ length: dim }, () => 0.6 * rnd())) };
}

const matVec = (B: Vec[], p: Vec): Vec => B.map((row) => dot(row, p));
const matTVec = (B: Vec[], p: Vec): Vec => B[0].map((_, j) => B.reduce((s, row, i) => s + row[j] * p[i], 0));

// β_p = c + Bp as a covector; α = β − i β∘J is of type (1,0) on M
export const beta = (F: FieldData, p: Vec): Vec => add(F.c, matVec(F.B, p));
export const alpha10 = (M: AlmostComplex, F: FieldData): OneForm => (p, v) => {
	const b = beta(F, p);
	return [dot(b, v), -dot(b, M.J(p, v))];
};

// f(p) = ⟨c, p⟩ + ⟨p, Bp⟩ and its gradient c + (B + Bᵀ)p
export const fValue = (F: FieldData, p: Vec): number => dot(F.c, p) + dot(p, matVec(F.B, p));
export const fGrad = (F: FieldData, p: Vec): Vec => add(F.c, add(matVec(F.B, p), matTVec(F.B, p)));
// ∂f = ½(df − i df∘J), ∂̄f = ½(df + i df∘J)
export const delF = (M: AlmostComplex, F: FieldData): OneForm => (p, v) => {
	const g = fGrad(F, p);
	return [dot(g, v) / 2, -dot(g, M.J(p, v)) / 2];
};
export const delbarF = (M: AlmostComplex, F: FieldData): OneForm => (p, v) => {
	const g = fGrad(F, p);
	return [dot(g, v) / 2, dot(g, M.J(p, v)) / 2];
};

// dγ(X, Y) at x for constant ambient X, Y: D_X γ(Y) − D_Y γ(X), central differences
export function dOneForm(g: OneForm, x: Vec, X: Vec, Y: Vec, h = 1e-4): Cx {
	const dX = cSub(g(add(x, scale(h, X)), Y), g(sub(x, scale(h, X)), Y));
	const dY = cSub(g(add(x, scale(h, Y)), X), g(sub(x, scale(h, Y)), X));
	const r = cSub(dX, dY);
	return [r[0] / (2 * h), r[1] / (2 * h)];
}

// A real 2-form ω (given on real vectors, complex valued) evaluated on
// complex vectors X₁ + iX₂, Y₁ + iY₂ by complex bilinearity
export function onComplex(w: (X: Vec, Y: Vec) => Cx, X1: Vec, X2: Vec, Y1: Vec, Y2: Vec): Cx {
	const a = w(X1, Y1), b = w(X2, Y2), c = w(X1, Y2), d = w(X2, Y1);
	return cAdd(cSub(a, b), cMul([0, 1], cAdd(c, d)));
}

// The type components of a 2-form at x in the basis e_k, f_k = Je_k, as
// values on Z_k = e_k − i f_k ∈ T^{1,0} and Z̄_k = e_k + i f_k ∈ T^{0,1}:
//   (2,0): ω(Z_j, Z_k), (1,1): ω(Z_j, Z̄_k), (0,2): ω(Z̄_j, Z̄_k)
export interface TypeParts {
	p20: Cx[];
	p11: Cx[];
	p02: Cx[];
	pairs: [number, number][]; // the (j, k), j < k, indexing p20 and p02
}

export function typeParts(w: (X: Vec, Y: Vec) => Cx, B: Vec[]): TypeParts {
	const n = B.length / 2;
	const e = (k: number): Vec => B[2 * k], f = (k: number): Vec => B[2 * k + 1];
	const neg = (v: Vec): Vec => scale(-1, v);
	const pairs: [number, number][] = [];
	for (let j = 0; j < n; j++) for (let k = j + 1; k < n; k++) pairs.push([j, k]);
	return {
		pairs,
		p20: pairs.map(([j, k]) => onComplex(w, e(j), neg(f(j)), e(k), neg(f(k)))),
		p02: pairs.map(([j, k]) => onComplex(w, e(j), f(j), e(k), f(k))),
		p11: Array.from({ length: n * n }, (_, i) => onComplex(w, e(Math.floor(i / n)), neg(f(Math.floor(i / n))), e(i % n), f(i % n))),
	};
}

export const partNorm = (v: Cx[]): number => Math.sqrt(v.reduce((s, z) => s + z[0] * z[0] + z[1] * z[1], 0));

export type Mode = 'alpha' | 'function';

export interface ZeroTwoCheck {
	x: Vec;
	basis: Vec[];
	parts: TypeParts; // of dα, or of d∂̄f
	predicted: Cx[]; // α(N(e_j, e_k)), or −(∂f)(N(e_j, e_k))
	maxError: number;
	maxValue: number;
}

// The (0,2) part of dα (for α = β − iβ∘J) or of d∂̄f (that is, ∂̄∂̄f), by
// finite differences, against the Nijenhuis contraction at the same point
export function zeroTwoCheck(M: AlmostComplex, F: FieldData, mode: Mode, x: Vec, basis: Vec[], h = 1e-4): ZeroTwoCheck {
	const g = mode === 'alpha' ? alpha10(M, F) : delbarF(M, F);
	const contract = mode === 'alpha' ? alpha10(M, F) : delF(M, F);
	const parts = typeParts((X, Y) => dOneForm(g, x, X, Y, h), basis);
	const predicted = parts.pairs.map(([j, k]) => {
		const v = contract(x, M.nijenhuis(x, basis[2 * j], basis[2 * k]));
		return (mode === 'alpha' ? v : [-v[0], -v[1]]) as Cx;
	});
	let maxError = 0, maxValue = 0;
	parts.p02.forEach((z, i) => {
		maxError = Math.max(maxError, cAbs(cSub(z, predicted[i])));
		maxValue = Math.max(maxValue, cAbs(z));
	});
	return { x, basis, parts, predicted, maxError, maxValue };
}

// --- μ̄ as a derivation of the exterior algebra at a point -----------------------------

// μ̄ on Λ^{1,0}_x in the coframe θ_a = ⟨e_a, ·⟩ − i⟨e_a, J ·⟩ (dual to
// ½(e_a − i Je_a)): μ̄θ_a = Σ_{j<k} m[a][jk] θ̄_j ∧ θ̄_k with
// m[a][jk] = ¼ θ_a(N(e_j, e_k)), the ¼ from θ̄_j ∧ θ̄_k(Z̄_j, Z̄_k) = 4 on
// Z̄ = e + iJe
export function muBarMatrix(M: AlmostComplex, x: Vec, basis: Vec[]): { m: Cx[][]; pairs: [number, number][] } {
	const n = M.n;
	const pairs: [number, number][] = [];
	for (let j = 0; j < n; j++) for (let k = j + 1; k < n; k++) pairs.push([j, k]);
	const m = Array.from({ length: n }, (_, a) => pairs.map(([j, k]) => {
		const N = M.nijenhuis(x, basis[2 * j], basis[2 * k]);
		const e = basis[2 * a];
		return [dot(e, N) / 4, -dot(e, M.J(x, N)) / 4] as Cx;
	}));
	return { m, pairs };
}

// Rank of a complex matrix by Gaussian elimination with partial pivoting
export function cRank(rows: Cx[][], tol = 1e-9): number {
	const A = rows.map((r) => r.map((z) => [z[0], z[1]] as Cx));
	const m = A.length, n = A[0]?.length ?? 0;
	const scaleMax = Math.max(1e-300, ...A.flat().map(cAbs));
	let r = 0;
	for (let c = 0; c < n && r < m; c++) {
		let p = r;
		for (let i = r + 1; i < m; i++) if (cAbs(A[i][c]) > cAbs(A[p][c])) p = i;
		if (cAbs(A[p][c]) < tol * scaleMax) continue;
		[A[r], A[p]] = [A[p], A[r]];
		const piv = A[r][c];
		const inv: Cx = [piv[0] / (piv[0] ** 2 + piv[1] ** 2), -piv[1] / (piv[0] ** 2 + piv[1] ** 2)];
		for (let i = r + 1; i < m; i++) {
			const fct = cMul(A[i][c], inv);
			for (let j = c; j < n; j++) A[i][j] = cSub(A[i][j], cMul(fct, A[r][j]));
		}
		r++;
	}
	return r;
}

// Rank of μ̄ : Λ^{p,q} → Λ^{p−1,q+2} at a point, for every (p, q). The
// generators are θ₁…θ_n (bits 0…n−1) and θ̄₁…θ̄_n (bits n…2n−1); μ̄ kills θ̄
// and functions and is extended as an odd derivation.
export function muBarRanks(n: number, m: Cx[][], pairs: [number, number][]): number[][] {
	const gens = 2 * n;
	const monos: number[][] = Array.from({ length: gens + 1 }, () => []);
	for (let s = 0; s < 1 << gens; s++) monos[popcount(s)].push(s);
	const pq = (s: number): [number, number] => [popcount(s & ((1 << n) - 1)), popcount(s >> n)];
	const ranks = Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(0));
	for (let p = 0; p <= n; p++)
		for (let q = 0; q <= n; q++) {
			if (p < 1 || q + 2 > n) continue;
			const src = monos[p + q].filter((s) => pq(s)[0] === p && pq(s)[1] === q);
			const dst = monos[p + q + 1].filter((s) => pq(s)[0] === p - 1 && pq(s)[1] === q + 2);
			const col = new Map(dst.map((s, i) => [s, i]));
			const rows = src.map((s) => {
				const row: Cx[] = dst.map(() => [0, 0]);
				// μ̄ applied to the generator at bit a, in position (number of
				// generators of s before it); the (0,2) form θ̄_jθ̄_k replaces it
				for (let a = 0; a < n; a++) {
					if (!(s & (1 << a))) continue;
					const pos = below(s, a);
					const rest = s & ~(1 << a);
					pairs.forEach(([j, k], i) => {
						const bj = n + j, bk = n + k;
						if (rest & (1 << bj) || rest & (1 << bk)) return;
						// The even block θ̄_jθ̄_k moves freely to just after the θ's of
						// rest; then θ̄_k and θ̄_j pass the θ̄'s of rest below them. Those
						// counts are below(rest, b) minus the θ's of rest, an even
						// correction in total, so the parity is pos + below + below.
						const t = rest | (1 << bj) | (1 << bk);
						const sign = (pos + below(rest, bj) + below(rest, bk)) % 2 ? -1 : 1;
						const z = m[a][i];
						const c = col.get(t)!;
						row[c] = cAdd(row[c], [sign * z[0], sign * z[1]]);
					});
				}
				return row;
			});
			ranks[p][q] = rows.length && dst.length ? cRank(rows) : 0;
		}
	return ranks;
}
