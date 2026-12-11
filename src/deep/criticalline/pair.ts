// Montgomery's pair-correlation count and its 2026 unconditional form, in finite
// pieces that can be checked exactly.
//
// Sources: Alpöge–Furman, arXiv:2608.13637v2 (Lemma 3.2 rank–trace inequality,
// Lemma 5.6 window constant R(ψ), Proposition 4.1 block structure); Lamzouri,
// arXiv:2609.02882v2 (Proposition 2.1: for a finite multiset Z closed under
// conjugation, #simple real elements ≥ 2|Z| − Σ_{z,s∈Z} K(z − s)²).

import { gaussLegendre } from './kappa';
import type { Cx } from './math';

// --- windows ψ on [−1/2, 1/2] ---------------------------------------------------------------

// The cosine family ψ_a(s) = cos(a s): a = 0 is the indicator ψ0 (R = 4/3), a = √2 the
// Montgomery–Taylor window ψ_MT (R = 1/2 + (1/√2) cot(1/√2)).
export const windowCos = (a: number) => (s: number): number => (Math.abs(s) <= 0.5 ? Math.cos(a * s) : 0);

// R(ψ) = [∫ψ² + ∫∫|u − v| ψ(u)ψ(v)] / (∫ψ)²  (Alpöge–Furman (5.13))
export function windowR(psi: (s: number) => number, n = 48): number {
	const [x, w] = gaussLegendre(n);
	const at = (a: number, b: number, i: number) => a + (b - a) * x[i];
	let I1 = 0, I2 = 0, D = 0;
	for (let i = 0; i < n; i++) {
		const u = at(-0.5, 0.5, i), pu = psi(u);
		I1 += w[i] * pu;
		I2 += w[i] * pu * pu;
		// ∫|u − v| ψ(v) dv, split at v = u
		let inner = 0;
		for (let j = 0; j < n; j++) {
			const v1 = at(-0.5, u, j), v2 = at(u, 0.5, j);
			inner += w[j] * ((u + 0.5) * (u - v1) * psi(v1) + (0.5 - u) * (v2 - u) * psi(v2));
		}
		D += w[i] * pu * inner;
	}
	return (I2 + D) / (I1 * I1);
}

export const R_MT = 0.5 + Math.SQRT1_2 / Math.tan(Math.SQRT1_2);
export const C_MT = 2 - R_MT; // 0.67250… = 3/2 − (1/√2) cot(1/√2) (Lamzouri (1.1))

// K(ξ) = ∫ψ(u) e^{−2πiξu} du / ∫ψ for the cosine window ψ_a, in closed form (the
// integrand oscillates too fast for quadrature at large |ξ|). With ω = 2πξ:
//   ∫_{−1/2}^{1/2} cos(au) cos(ωu) du = h(a − ω) + h(a + ω),  h(z) = sin(z/2)/z,  h(0) = 1/2.
function csin(z: Cx): Cx {
	return { re: Math.sin(z.re) * Math.cosh(z.im), im: Math.cos(z.re) * Math.sinh(z.im) };
}
function hc(z: Cx): Cx {
	const r2 = z.re * z.re + z.im * z.im;
	if (r2 < 1e-12) return { re: 0.5 - r2 / 48, im: 0 };
	const s = csin({ re: z.re / 2, im: z.im / 2 });
	return { re: (s.re * z.re + s.im * z.im) / r2, im: (s.im * z.re - s.re * z.im) / r2 };
}
export function kernelCos(a: number): (xi: Cx) => Cx {
	const norm = 2 * hc({ re: a, im: 0 }).re;
	return (xi: Cx): Cx => {
		const w = { re: 2 * Math.PI * xi.re, im: 2 * Math.PI * xi.im };
		const p = hc({ re: a - w.re, im: -w.im }), q = hc({ re: a + w.re, im: w.im });
		return { re: (p.re + q.re) / norm, im: (p.im + q.im) / norm };
	};
}

// --- finite configurations ----------------------------------------------------------------

// A point of the multiset in normalised units (mean spacing 1): x + i y with
// multiplicity m. Off-line zeros are entered once with y > 0; the conjugate is implied.
export interface Pt {
	x: number;
	y: number;
	m: number;
}

export function expand(Z: Pt[]): Pt[] {
	const out: Pt[] = [];
	for (const p of Z) {
		out.push(p);
		if (p.y !== 0) out.push({ x: p.x, y: -p.y, m: p.m });
	}
	return out;
}

export interface Certificate {
	N: number; // Σ m
	energy: number; // Σ_{z,s} K(z − s)²  (counted with multiplicity)
	bound: number; // 2N − energy  (Lamzouri (2.4))
	distinctBound: number; // 3N/2 − energy/2  (Lamzouri (2.5))
	simpleReal: number; // the true count
	distinct: number;
}

export function certificate(Z: Pt[], K: (xi: Cx) => Cx): Certificate {
	const all = expand(Z);
	let N = 0, E = 0, simpleReal = 0;
	for (const z of all) {
		N += z.m;
		if (z.y === 0 && z.m === 1) simpleReal++;
		for (const s of all) {
			const k = K({ re: z.x - s.x, im: z.y - s.y });
			E += z.m * s.m * (k.re * k.re - k.im * k.im);
		}
	}
	return { N, energy: E, bound: 2 * N - E, distinctBound: 1.5 * N - 0.5 * E, simpleReal, distinct: all.length };
}

// --- the Alpöge–Furman matrix ---------------------------------------------------------------

// G̃_{kk'} = (1/a) Σ_ρ m_ρ φ̂(z_ρ − k) φ̂(z_ρ − k'), k = 0..d−1, with φ = √ψ, a = ∫ψ and
// φ̂(ξ) = ∫ φ(u) e^{−2πiξu} du. Off-line pairs enter as v v^T + v̄ v̄^T, a real form of
// signature (1, 1). P collects the simple on-line points.
export function gramMatrix(Z: Pt[], psi: (s: number) => number, d: number, n = 160): { G: Float64Array[]; P1: Float64Array[]; a: number } {
	const [x, w] = gaussLegendre(n);
	const us = Array.from(x, (v) => v - 0.5);
	const phi = us.map((u) => Math.sqrt(Math.max(0, psi(u))));
	const a = us.reduce((s, u, i) => s + w[i] * psi(u), 0);
	const phat = (re: number, im: number): Cx => {
		let r = 0, i2 = 0;
		for (let i = 0; i < n; i++) {
			const u = us[i], m = phi[i] * w[i] * Math.exp(2 * Math.PI * im * u);
			r += m * Math.cos(2 * Math.PI * re * u);
			i2 -= m * Math.sin(2 * Math.PI * re * u);
		}
		return { re: r, im: i2 };
	};
	const G = Array.from({ length: d }, () => new Float64Array(d));
	const P1 = Array.from({ length: d }, () => new Float64Array(d));
	for (const p of Z) {
		const v = Array.from({ length: d }, (_, k) => phat(p.x - k, p.y));
		const target = p.y === 0 && p.m === 1 ? [G, P1] : [G];
		for (const M of target)
			for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) {
				// real part of v_i v_j (times 2 for the conjugate pair)
				const re = v[i].re * v[j].re - v[i].im * v[j].im;
				M[i][j] += ((p.y === 0 ? 1 : 2) * p.m * re) / a;
			}
	}
	return { G, P1, a };
}

// Eigenvalues of a real symmetric matrix by cyclic Jacobi rotations
export function symEig(A: Float64Array[]): number[] {
	const n = A.length;
	const a = A.map((r) => Float64Array.from(r));
	for (let sweep = 0; sweep < 60; sweep++) {
		let off = 0;
		for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
		if (off < 1e-26) break;
		for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
			if (Math.abs(a[p][q]) < 1e-300) continue;
			const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
			const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
			const c = 1 / Math.sqrt(t * t + 1), s = t * c;
			for (let k = 0; k < n; k++) {
				const akp = a[k][p], akq = a[k][q];
				a[k][p] = c * akp - s * akq;
				a[k][q] = s * akp + c * akq;
			}
			for (let k = 0; k < n; k++) {
				const apk = a[p][k], aqk = a[q][k];
				a[p][k] = c * apk - s * aqk;
				a[q][k] = s * apk + c * aqk;
			}
		}
	}
	return a.map((r, i) => r[i]).sort((x, y) => y - x);
}

export const trace = (A: Float64Array[]): number => A.reduce((s, r, i) => s + r[i], 0);
export const hs2 = (A: Float64Array[]): number => A.reduce((s, r) => s + r.reduce((t, v) => t + v * v, 0), 0);

// Lemma 3.2 (Alpöge–Furman): for Hermitian P ⪰ 0 of rank ≤ r and Q with n₊(Q) ≤ b,
//   r ≥ 2 tr P + 4 tr Q − 4b − ‖P + Q‖²_HS.
export function rankTraceRHS(P: Float64Array[], Q: Float64Array[], b: number): number {
	const S = P.map((row, i) => row.map((v, j) => v + Q[i][j]) as Float64Array);
	return 2 * trace(P) + 4 * trace(Q) - 4 * b - hs2(S);
}

// --- real zeros: the energy against R(ψ) --------------------------------------------------------

// Unfolded ordinates x = θ(γ)/π + 1 have mean spacing 1. Energy per zero:
// (1/|X|) Σ_{x∈X} Σ_{x'∈partners} K(x − x')², partners defaulting to X itself. Taking the
// partners from a margin around X removes the loss at the two ends of the window.
export function energyPerZero(x: number[], K: (xi: Cx) => Cx, partners: number[] = x, cutoff = 80): number {
	let E = 0;
	for (const u of x) for (const v of partners) {
		const d = u - v;
		if (Math.abs(d) > cutoff) continue;
		const k = K({ re: d, im: 0 });
		E += k.re * k.re - k.im * k.im;
	}
	return E / x.length;
}
