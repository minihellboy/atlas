import { apply, det, equal, exterior, fromColumns, gcd, identity, inverse, kernel, type Mat, mul, power, sameLattice, smith, span, sub, subsets, transpose, type Vec, wedge } from './lattice';

// The integer data of the August 2026 construction, in the notation of
// P. Engel, Complex structures on S⁶ (arXiv:2609.38442v1), sections 5–7.
//
// Λ = H₁ of a smooth fibre, a rank-4 lattice with basis B₀ = (e₁, e₂, e₃, e₄).
// Matrices act on column vectors of Λ; forms on V = Hom(Λ, ℤ) are coefficient
// vectors in the subset basis of lattice.ts. Everything the paper states
// about these matrices is recomputed here from the three inputs T₀, T₁, C.

// Theorem 5.1: the local monodromies in their own bases, and the change of
// basis C whose columns express B₁ = (f₁, …, f₄) in B₀
export const T0: Mat = fromColumns([[0, 1, 0, 0], [-1, -1, 0, 0], [-1, 0, 1, 0], [0, 0, 0, 1]]);
export const T1_LOCAL: Mat = fromColumns([[0, -1, 0, 0], [1, 0, 0, 0], [0, -1, 1, 0], [0, 0, 0, 1]]);
export const C: Mat = fromColumns([[1, 0, 0, 0], [1, 1, -1, 0], [0, 0, 1, 0], [1, 0, 0, 1]]);

// The circle of the ℂ*-bundle M×, in each basis
export const DELTA0: Vec = [-2, -1, 3, 0];
export const DELTA1: Vec = [-1, -1, 2, 0];

// ψ = e₄*: the quotient Λ → ℤ by π₁ of the ℂ*-bundle (sequence 3.1)
export const PSI: Vec = [0, 0, 0, 1];
// ξ = 3e₁*∧e₂* + e₁*∧e₃* − 2e₂*∧e₃* − 2e₃*∧e₄* (Lemma 7.2); pairs are ordered 12, 13, 14, 23, 24, 34
export const XI: Vec = [3, 1, 0, -2, 0, -2];
export const THETA: Vec = wedge(XI, 2, PSI, 1, 4);

// Before the Mumford degeneration at ∞ is used, C is known only up to five
// integers (proof of Theorem 5.1). The paper's C is a = b = q = 0, p = 1, r = 0.
export function changeOfBasis(a: number, b: number, p: number, q: number, r: number): Mat {
	const d = DELTA0;
	const plus = (v: Vec, k: number): Vec => v.map((x, i) => x + k * d[i]);
	return fromColumns([plus([1, 0, 0, 0], a), plus([1, 1, -1, 0], 2 * b - a), plus([0, 0, 1, 0], b), [p, q, r, 1]]);
}

export interface Monodromy {
	T0: Mat;
	T1: Mat; // in the basis B₀
	Tinf: Mat; // (T₀T₁)⁻¹, so that γ₀γ₁γ∞ = 1
	N: Mat; // T∞ − I
}

export function monodromy(c: Mat = C): Monodromy {
	const T1 = mul(mul(c, T1_LOCAL), inverse(c));
	const Tinf = inverse(mul(T0, T1));
	return { T0, T1, Tinf, N: sub(Tinf, identity(4)) };
}

const columns = (M: Mat): Vec[] => transpose(M);
const isZero = (M: Mat): boolean => M.every((r) => r.every((x) => x === 0));

// gcd of the 2×2 minors of a matrix: 1 exactly when a rank-2 image is primitive
export function minorGcd(M: Mat): number {
	let g = 0;
	for (const [i, j] of subsets(M.length, 2)) for (const [k, l] of subsets(M[0].length, 2)) g = gcd(g, M[i][k] * M[j][l] - M[i][l] * M[j][k]);
	return g;
}

// What the Mumford degeneration demands of T∞ (Proposition 3.4): N² = 0 and
// im N a primitive rank-2 sublattice. Only a = b = 0, p − 2q = ±1, r = −3q pass.
export function cuspTest(a: number, b: number, p: number, q: number, r: number): { N: Mat; squareZero: boolean; rank: number; minorGcd: number; ok: boolean } {
	const { N } = monodromy(changeOfBasis(a, b, p, q, r));
	const squareZero = isZero(mul(N, N));
	const rank = span(columns(N)).length;
	const g = minorGcd(N);
	return { N, squareZero, rank, minorGcd: g, ok: squareZero && rank === 2 && g === 1 };
}

// The action on k-forms: ω is fixed by T exactly when (∧ᵏT)ᵗ ω = ω
const dualFix = (T: Mat, k: number): Mat => sub(transpose(exterior(T, k)), identity(subsets(4, k).length));
const stack = (...Ms: Mat[]): Mat => Ms.flat();

export const invariantForms = (k: number, ...Ts: Mat[]): Vec[] => kernel(stack(...Ts.map((T) => dualFix(T, k))));

// Coinvariants L/Σ(g − 1)L of L = ∧ᵏV: invariant factors of the generators' relations
export function coinvariantFactors(k: number, ...Ts: Mat[]): number[] {
	const acts = Ts.map((T) => sub(transpose(inverse(exterior(T, k))), identity(subsets(4, k).length)));
	return smith(acts[0].map((_, i) => acts.flatMap((A) => A[i])));
}

// The class of a form in the coinvariants, when these are ≅ ℤ: pair it with a
// generator of the invariants of the dual module ∧ᵏΛ
export function coinvariantClass(form: Vec, k: number, ...Ts: Mat[]): number {
	const fixed = kernel(stack(...Ts.map((T) => sub(exterior(T, k), identity(subsets(4, k).length)))));
	if (fixed.length !== 1) throw new Error('coinvariants are not of rank one');
	return form.reduce((s, x, i) => s + x * fixed[0][i], 0);
}

const pair = (a: Vec, k: number, b: Vec): number => wedge(a, k, b, 4 - k, 4)[0];
const gram = (basis: Vec[], k: number, other: Vec[] = basis): Mat => basis.map((a) => other.map((b) => pair(a, k, b)));

export interface Report {
	orders: [number, number]; // of T₀ and T₁
	determinants: number[];
	t1: Mat; // equation (6.1)
	circle: boolean; // C δ₁ = δ₀, and both monodromies fix it
	cusp: { squareZero: boolean; image: Vec[]; kernelEqualsImage: boolean; primitive: boolean };
	psiInvariant: boolean;
	invariants: Vec[][]; // (∧ᵏV)^G for k = 1, 2, 3
	xiInvariant: boolean;
	xiSquared: number; // ξ∧ξ = this · e₁*∧e₂*∧e₃*∧e₄*
	normalClosure: boolean; // the π₁(U)-module generated by the vanishing cycles is ker ψ
	coinvariants: number[][]; // invariant factors for k = 1, 2
	xiClass: number; // [ξ] as a multiple of the generator of (∧²V)_G
	generatorClasses: [number, number]; // classes of e₁* − e₂* and (e₁* − e₂*)∧ψ
	local: { v: Vec[][]; two: Vec[][]; three: Vec[][]; gram2: Mat[]; gram13: Mat[] }; // (7.2) and the pairings of Lemma 7.4
	h1: boolean[]; // H¹(P¹, j_*∧ᵏV) = 0 for k = 1, 2
	w1Top: boolean; // ∧³W₁ = ℤθ
}

export function report(): Report {
	const m = monodromy();
	const I = identity(4);
	const order = (T: Mat): number => [1, 2, 3, 4, 6, 12].find((k) => equal(power(T, k), I)) ?? 0;
	const image = span(columns(m.N));
	const G = [m.T0, m.T1];

	// Normal closure of the vanishing cycles: close im N under the monodromy
	let closure = image;
	for (;;) {
		const next = span([...closure, ...closure.flatMap((v) => [apply(m.T0, v), apply(m.T1, v), apply(inverse(m.T0), v), apply(inverse(m.T1), v)])]);
		if (equal(next, closure)) break;
		closure = next;
	}

	const invariants = [1, 2, 3].map((k) => invariantForms(k, ...G));
	const local = {
		v: [invariantForms(1, m.T0), invariantForms(1, m.T1)],
		two: [invariantForms(2, m.T0), invariantForms(2, m.T1)],
		three: [invariantForms(3, m.T0), invariantForms(3, m.T1)],
		gram2: [] as Mat[],
		gram13: [] as Mat[],
	};
	// The paper's bases of the local invariants, checked to span the computed lattices
	const e = (i: number): Vec => I[i - 1];
	const w2 = (a: Vec, b: Vec): Vec => wedge(a, 1, b, 1, 4);
	const e123 = wedge(w2(e(1), e(2)), 2, e(3), 1, 4), e234 = wedge(w2(e(2), e(3)), 2, e(4), 1, 4);
	const e23 = e(2).map((x, i) => x + e(3)[i]);
	const paper = {
		v: [[e(3), e(4)], [e23, e(4)]],
		two: [[w2(e(3), e(4)), XI], [w2(e23, e(4)), XI]],
		three: [[e123, THETA], [e123.map((x, i) => x - e234[i]), THETA]],
	};
	for (const key of ['v', 'two', 'three'] as const) for (const i of [0, 1]) if (!sameLattice(local[key][i], paper[key][i])) throw new Error(`local invariants ${key} at ${i} differ from (7.2)`);
	local.v = paper.v;
	local.two = paper.two;
	local.three = paper.three;
	local.gram2 = paper.two.map((b) => gram(b, 2));
	local.gram13 = paper.three.map((b, i) => gram(b, 3, paper.v[i]));

	// H¹(P¹, j_*L) = ((T₀ − 1)L ∩ (T∞ − 1)L) / (T₀ − 1)L^{T₁}, with the dual action on L = ∧ᵏV
	const h1 = [1, 2].map((k) => {
		const n = subsets(4, k).length;
		const act = (T: Mat): Mat => sub(transpose(inverse(exterior(T, k))), identity(n));
		const A = act(m.T0), B = act(m.Tinf);
		const meet = kernel(A.map((r, i) => [...r, ...B[i].map((x) => -x)])).map((x) => apply(A, x.slice(0, n)));
		const below = invariantForms(k, m.T1).map((x) => apply(A, x));
		return sameLattice(meet, below);
	});

	const w1 = [[1, -2, 0, 0], [0, 3, 1, 0], [0, 0, 0, 1]];
	const top = wedge(wedge(w1[0], 1, w1[1], 1, 4), 2, w1[2], 1, 4);

	return {
		orders: [order(m.T0), order(m.T1)],
		determinants: [m.T0, m.T1, m.Tinf, C].map(det),
		t1: m.T1,
		circle: equal([apply(C, DELTA1)], [DELTA0]) && G.every((T) => equal([apply(T, DELTA0)], [DELTA0])),
		cusp: {
			squareZero: isZero(mul(m.N, m.N)),
			image,
			kernelEqualsImage: sameLattice(kernel(m.N), image),
			primitive: minorGcd(m.N) === 1,
		},
		psiInvariant: G.every((T) => equal([apply(transpose(T), PSI)], [PSI])),
		invariants,
		xiInvariant: G.every((T) => equal([apply(transpose(exterior(T, 2)), XI)], [XI])),
		xiSquared: pair(XI, 2, XI),
		normalClosure: sameLattice(closure, [e(1), e(2), e(3)]),
		coinvariants: [1, 2].map((k) => coinvariantFactors(k, ...G)),
		xiClass: coinvariantClass(XI, 2, ...G),
		generatorClasses: [coinvariantClass([1, -1, 0, 0], 1, ...G), coinvariantClass(w2([1, -1, 0, 0], PSI), 2, ...G)],
		local,
		h1,
		w1Top: sameLattice([top], [THETA]),
	};
}

// The fundamental group after the three fillings (Proposition 6.1): generated
// by the central circle c and the meridian x₀, with relations x₀³ = cᵐ and
// x₀⁻⁴ = cⁿ, where m = 3ψ(a₀) and n = 4ψ(a₁) record the two logarithmic twists
export interface Twist {
	m: number;
	n: number;
	free: boolean; // Corollary 3.9: 3 ∤ m and n odd, so both twisted actions are free
	p: number; // 4m + 3n
	factors: number[]; // invariant factors of the relation matrix
	order: number; // |π₁|, or 0 when infinite
}

export function twist(m: number, n: number): Twist {
	const factors = smith([[3, -m], [-4, -n]]);
	const p = 4 * m + 3 * n;
	return { m, n, free: m % 3 !== 0 && Math.abs(n % 2) === 1, p, factors, order: factors.reduce((s, d) => s * d, 1) };
}
