// Mathematics for the Hopf surface page: the elliptic curve ℂ*/α^ℤ, the
// invariant Hermitian form on ℂ² ∖ 0 and its failure to be closed, the
// weighted circle actions on S³, and principal elliptic bundles over ℙ¹.

export type Cx = [number, number];

// ---- ℂ*/α^ℤ as ℂ/(ℤ + ℤτ) ----
// With z = e^{2πiζ} the unit circle becomes the period 1, and dividing by α
// (|α| > 1) adds the period τ = log(1/α)/(2πi) in the upper half-plane.
export function tauOf(alpha: Cx): Cx {
	const modulus = Math.hypot(alpha[0], alpha[1]);
	if (modulus <= 1) throw new Error('tauOf: |α| must exceed 1');
	return [-Math.atan2(alpha[1], alpha[0]) / (2 * Math.PI), Math.log(modulus) / (2 * Math.PI)];
}

// The point of the modular fundamental domain equivalent to τ under SL₂(ℤ)
export function reduceTau(tau: Cx): Cx {
	let [x, y] = tau;
	for (let i = 0; i < 200; i++) {
		x -= Math.round(x);
		const n = x * x + y * y;
		if (n >= 1 - 1e-12) break;
		[x, y] = [-x / n, y / n]; // τ ↦ −1/τ
	}
	return [x, y];
}

// ---- the invariant metric ----
// On ℂ² ∖ 0 with real coordinates (x₁, y₁, x₂, y₂), the Hermitian form
//   ω = (dx₁∧dy₁ + dx₂∧dy₂) / |x|²
// is unchanged by every dilation x ↦ λx, so it lives on the Hopf surface.

type V4 = [number, number, number, number];
const OMEGA0 = [[0, 1, 0, 0], [-1, 0, 0, 0], [0, 0, 0, 1], [0, 0, -1, 0]];
const norm2 = (x: V4): number => x[0] * x[0] + x[1] * x[1] + x[2] * x[2] + x[3] * x[3];

export const omega = (x: V4): number[][] => OMEGA0.map((r) => r.map((v) => v / norm2(x)));
// The Lee form θ = −d log|x|²
export const lee = (x: V4): V4 => x.map((v) => (-2 * v) / norm2(x)) as V4;

export const TRIPLES: [number, number, number][] = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];

// (dω)_{abc} = ∂_a ω_{bc} + ∂_b ω_{ca} + ∂_c ω_{ab}, by central differences
export function dOmega(x: V4, h = 1e-5): number[] {
	const partial = (a: number): number[][] => {
		const plus = [...x] as V4, minus = [...x] as V4;
		plus[a] += h;
		minus[a] -= h;
		const P = omega(plus), M = omega(minus);
		return P.map((r, i) => r.map((v, j) => (v - M[i][j]) / (2 * h)));
	};
	const d = [0, 1, 2, 3].map(partial);
	return TRIPLES.map(([a, b, c]) => d[a][b][c] + d[b][c][a] + d[c][a][b]);
}

// (θ∧ω)_{abc} = θ_a ω_{bc} + θ_b ω_{ca} + θ_c ω_{ab}
export function leeWedgeOmega(x: V4): number[] {
	const t = lee(x), w = omega(x);
	return TRIPLES.map(([a, b, c]) => t[a] * w[b][c] + t[b] * w[c][a] + t[c] * w[a][b]);
}

// ω at λx evaluated on (λu, λv), minus ω at x on (u, v): zero when ω is dilation invariant
export function dilationDefect(x: V4, u: V4, v: V4, lambda: number): number {
	const pair = (w: number[][], a: V4, b: V4): number => a.reduce((s, ai, i) => s + ai * b.reduce((t, bj, j) => t + w[i][j] * bj, 0), 0);
	const scale = (a: V4): V4 => a.map((t) => lambda * t) as V4;
	return pair(omega(scale(x)), scale(u), scale(v)) - pair(omega(x), u, v);
}

// ∫θ along the ray from x to λx, by the midpoint rule: the period of the Lee
// form around the circle factor. It equals −2 log λ, so θ is closed but not exact.
export function leePeriod(x: V4, lambda: number, steps = 2000): number {
	let sum = 0;
	for (let k = 0; k < steps; k++) {
		const s = 1 + ((k + 0.5) / steps) * (lambda - 1);
		const t = lee(x.map((v) => s * v) as V4);
		sum += (t.reduce((acc, ti, i) => acc + ti * x[i], 0) * (lambda - 1)) / steps;
	}
	return sum;
}

export function randomPoint(seed: number): V4 {
	let s = seed * 2654435761 % 4294967296;
	const next = (): number => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) * 2 - 1;
	return [next() * 1.5, next() * 1.5, next() * 1.5, next() * 1.5];
}

// ---- weighted actions ----
// λ·(z₁, z₂) = (λᵖz₁, λ^q z₂) with p, q coprime. The stabiliser of a point is
// the group of λ with λᵖ = 1 where z₂ = 0, λ^q = 1 where z₁ = 0, trivial elsewhere.
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const stabiliser = (p: number, q: number, z1Zero: boolean, z2Zero: boolean): number => (z2Zero ? p : z1Zero ? q : gcd(p, q));
export const WEIGHTS: [number, number][] = [[1, 1], [1, 2], [2, 3], [3, 4], [2, 5], [3, 5]];

// ---- principal elliptic bundles over ℙ¹ ----
// Glue two copies of (disc × E) along the equator by translating the fibre by
// (log w / 2πi)·v with v = a + bτ in the period lattice. The total space is a
// principal torus bundle over S² with Chern class v ∈ H²(S²; ℤ²) = ℤ².
export interface Bundle {
	a: number;
	b: number;
	divisibility: number; // gcd(a, b); 0 for the product
	betti: [number, number, number, number, number];
	h1: string; // first homology
	manifold: string;
	kaehler: boolean;
	complex: string;
}

export function bundle(a: number, b: number): Bundle {
	const g = gcd(a, b);
	if (g === 0)
		return { a, b, divisibility: 0, betti: [1, 2, 2, 2, 1], h1: 'ℤ²', manifold: 'S² × T²', kaehler: true, complex: 'the product ℙ¹ × E' };
	return {
		a, b, divisibility: g,
		betti: [1, 1, 0, 1, 1],
		h1: g === 1 ? 'ℤ' : `ℤ ⊕ ℤ/${g}`,
		manifold: g === 1 ? 'S¹ × S³' : `S¹ × L(${g}, 1)`,
		kaehler: false,
		complex: b === 0 ? (Math.abs(a) === 1 ? 'the Hopf surface (ℂ² ∖ 0)/α^ℤ' : `(𝒪(−${Math.abs(a)}) minus its zero section)/α^ℤ`) : 'a principal E-bundle, not a product',
	};
}

// ---- Hodge numbers ----
export interface Diamond {
	name: string;
	n: number;
	h: number[][]; // h[p][q]
	betti: number[];
	note: string;
}
export const DIAMONDS: Diamond[] = [
	{ name: 'ℙ¹ × E', n: 2, h: [[1, 1, 0], [1, 2, 1], [0, 1, 1]], betti: [1, 2, 2, 2, 1], note: 'Kähler: the diamond is symmetric and each row adds up to a Betti number.' },
	{ name: 'complex torus ℂ²/Λ', n: 2, h: [[1, 2, 1], [2, 4, 2], [1, 2, 1]], betti: [1, 4, 6, 4, 1], note: 'Kähler (the flat metric), whether or not it is algebraic.' },
	{ name: 'Hopf surface', n: 2, h: [[1, 1, 0], [0, 0, 0], [0, 1, 1]], betti: [1, 1, 0, 1, 1], note: 'Rows still add up to Betti numbers, as on every compact complex surface, but h¹⁰ = 0 ≠ 1 = h⁰¹: no Hodge symmetry.' },
];
