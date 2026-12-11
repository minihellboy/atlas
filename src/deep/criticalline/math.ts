// Numerics for the critical-line deep dive: ζ and ζ' off the line, Hardy's Z by
// the Riemann–Siegel formula, Gram points, the Riemann–von Mangoldt count, the
// argument principle on a box, Levinson's V = ζ + (b/L) ζ', the Möbius mollifier
// and Littlewood's lemma. Plain numbers, no DOM, so node tests can load it.

import { theta } from '../../scenes/zeta/math';

export { theta };

export interface Cx {
	re: number;
	im: number;
}

export const cx = (re: number, im = 0): Cx => ({ re, im });
export const cmul = (a: Cx, b: Cx): Cx => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const cadd = (a: Cx, b: Cx): Cx => ({ re: a.re + b.re, im: a.im + b.im });
export const csub = (a: Cx, b: Cx): Cx => ({ re: a.re - b.re, im: a.im - b.im });
export const cscale = (a: Cx, k: number): Cx => ({ re: a.re * k, im: a.im * k });
export const cabs = (a: Cx): number => Math.hypot(a.re, a.im);
export const carg = (a: Cx): number => Math.atan2(a.im, a.re);
export function cdiv(a: Cx, b: Cx): Cx {
	const d = b.re * b.re + b.im * b.im;
	return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}
export const cexpi = (x: number): Cx => ({ re: Math.cos(x), im: Math.sin(x) });
function ccos(z: Cx): Cx {
	return { re: Math.cos(z.re) * Math.cosh(z.im), im: -Math.sin(z.re) * Math.sinh(z.im) };
}

// --- ζ and ζ' by Euler–Maclaurin ------------------------------------------------------------

// ζ(s) = Σ_{n<N} n^{-s} + N^{1-s}/(s-1) + N^{-s}/2 + Σ_{k≤M} B_{2k}/(2k)! · s(s+1)⋯(s+2k-2) N^{-s-2k+1}
// and its termwise derivative. N grows with |t| as in src/scenes/zeta/math.ts.
const EM_M = 10;
const EM_C = (() => {
	const b = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510, 43867 / 798, -174611 / 330];
	const out: number[] = [];
	let f = 1;
	for (let k = 1; k <= EM_M; k++) {
		f *= (2 * k - 1) * (2 * k);
		out.push(b[k - 1] / f);
	}
	return out;
})();

export const emTerms = (t: number): number => Math.ceil((1.5 * (Math.abs(t) + 2 * EM_M + 2)) / Math.PI) + 1;

export interface ZetaD {
	z: Cx; // ζ(s)
	d: Cx; // ζ'(s)
}

export function zetaD(sigma: number, t: number): ZetaD {
	const N = emTerms(t);
	let zr = 0, zi = 0, dr = 0, di = 0;
	for (let n = 1; n < N; n++) {
		const ln = Math.log(n), mag = Math.exp(-sigma * ln), c = mag * Math.cos(t * ln), s = -mag * Math.sin(t * ln);
		zr += c;
		zi += s;
		dr -= ln * c;
		di -= ln * s;
	}
	const lnN = Math.log(N), magN = Math.exp(-sigma * lnN);
	const ns = cx(magN * Math.cos(t * lnN), -magN * Math.sin(t * lnN)); // N^{-s}
	const s = cx(sigma, t), sm1 = cx(sigma - 1, t);
	// N^{1-s}/(s-1) and derivative N^{1-s}[−ln N/(s−1) − 1/(s−1)²]
	const n1s = cscale(ns, N);
	const inv = cdiv(cx(1), sm1);
	const a = cmul(n1s, inv);
	const da = cmul(n1s, csub(cscale(inv, -lnN), cmul(inv, inv)));
	// N^{-s}/2
	const b = cscale(ns, 0.5), db = cscale(ns, -0.5 * lnN);
	// Σ c_k P_k N^{-s-2k+1}
	let P = s, dP = cx(1);
	let acc = cx(0), dacc = cx(0);
	let invN = 1 / N;
	for (let k = 1; k <= EM_M; k++) {
		if (k > 1) {
			const q = cmul(cx(sigma + 2 * k - 3, t), cx(sigma + 2 * k - 2, t));
			const dq = cx(2 * sigma + 4 * k - 5, 2 * t);
			dP = cadd(cmul(dP, q), cmul(P, dq));
			P = cmul(P, q);
			invN /= N * N;
		}
		const ck = EM_C[k - 1] * invN;
		acc = cadd(acc, cscale(P, ck));
		dacc = cadd(dacc, cscale(csub(dP, cscale(P, lnN)), ck));
	}
	const tail = cmul(acc, ns), dtail = cmul(dacc, ns);
	return {
		z: cx(zr + a.re + b.re + tail.re, zi + a.im + b.im + tail.im),
		d: cx(dr + da.re + db.re + dtail.re, di + da.im + db.im + dtail.im),
	};
}

export const zeta = (sigma: number, t: number): Cx => zetaD(sigma, t).z;

// --- θ'(t) through the digamma function ---------------------------------------------------------

// θ(t) = arg Γ(1/4 + it/2) − (t/2) log π, so θ'(t) = ½ Re ψ(1/4 + it/2) − ½ log π.
function digamma(z: Cx): Cx {
	let acc = cx(0);
	let w = z;
	while (w.re < 8) {
		acc = csub(acc, cdiv(cx(1), w));
		w = cadd(w, cx(1));
	}
	const lw = cx(0.5 * Math.log(w.re * w.re + w.im * w.im), Math.atan2(w.im, w.re));
	const iw = cdiv(cx(1), w), iw2 = cmul(iw, iw);
	let r = csub(lw, cscale(iw, 0.5));
	const B = [1 / 12, -1 / 120, 1 / 252, -1 / 240, 1 / 132, -691 / 32760, 1 / 12];
	let p = iw2;
	for (const c of B) {
		r = csub(r, cscale(p, c));
		p = cmul(p, iw2);
	}
	return cadd(acc, r);
}

export const thetaPrime = (t: number): number => 0.5 * digamma(cx(0.25, t / 2)).re - 0.5 * Math.log(Math.PI);

// --- Riemann–Siegel ------------------------------------------------------------------------------

// Ψ(p) = cos(2π(p² − p − 1/16)) / cos(2πp), entire; its derivatives up to order 12 enter
// C0, …, C4. Taylor coefficients are precomputed at 257 centres in [0, 1] by Cauchy's
// formula on a circle of radius 1/2 (trapezoid rule, 64 nodes, rotated off the real axis).
const PSI_DEG = 28;
const PSI_CENTRES = 256;
function psiC(z: Cx): Cx {
	const zz = cmul(z, z);
	const num = ccos(cscale(cx(zz.re - z.re - 1 / 16, zz.im - z.im), 2 * Math.PI));
	const den = ccos(cscale(z, 2 * Math.PI));
	return cdiv(num, den);
}
let psiTable: Float64Array | null = null;
function psiTaylor(): Float64Array {
	if (psiTable) return psiTable;
	const M = 64, r = 0.5;
	const tab = new Float64Array((PSI_CENTRES + 1) * (PSI_DEG + 1));
	for (let j = 0; j <= PSI_CENTRES; j++) {
		const p = j / PSI_CENTRES;
		const vals: Cx[] = [];
		for (let m = 0; m < M; m++) {
			const ang = (2 * Math.PI * (m + 0.5)) / M;
			vals.push(psiC(cx(p + r * Math.cos(ang), r * Math.sin(ang))));
		}
		for (let k = 0; k <= PSI_DEG; k++) {
			// a_k = (1/M) Σ f(z_m) e^{-ik φ_m} / r^k
			let s = 0;
			for (let m = 0; m < M; m++) {
				const ang = (2 * Math.PI * (m + 0.5) * k) / M;
				s += vals[m].re * Math.cos(ang) + vals[m].im * Math.sin(ang);
			}
			tab[j * (PSI_DEG + 1) + k] = s / M / r ** k;
		}
	}
	psiTable = tab;
	return tab;
}

// Ψ^{(k)}(p) for k = 0..12
export function psiDerivs(p: number): Float64Array {
	const tab = psiTaylor();
	const j = Math.min(PSI_CENTRES, Math.max(0, Math.round(p * PSI_CENTRES)));
	const h = p - j / PSI_CENTRES;
	const a = tab.subarray(j * (PSI_DEG + 1), (j + 1) * (PSI_DEG + 1));
	const out = new Float64Array(13);
	for (let k = 0; k <= 12; k++) {
		// f^{(k)}(p) = Σ_m a_m m!/(m−k)! h^{m−k}
		let s = 0;
		for (let m = PSI_DEG; m >= k; m--) {
			let f = 1;
			for (let i = 0; i < k; i++) f *= m - i;
			s = s * h + a[m] * f;
		}
		out[k] = s;
	}
	return out;
}

const PI2 = Math.PI ** 2, PI4 = PI2 * PI2, PI6 = PI4 * PI2, PI8 = PI4 * PI4;

// Riemann–Siegel correction terms C0..C4 (Gabcke's form, as on the standard reference pages)
export function rsC(p: number): number[] {
	const d = psiDerivs(p);
	return [
		d[0],
		-d[3] / (96 * PI2),
		d[2] / (64 * PI2) + d[6] / (18432 * PI4),
		-d[1] / (64 * PI2) - d[5] / (3840 * PI4) - d[9] / (5308416 * PI6),
		d[0] / (128 * PI2) + (19 * d[4]) / (24576 * PI4) + (11 * d[8]) / (5898240 * PI6) + d[12] / (2038431744 * PI8),
	];
}

// Z(t) = 2 Σ_{n≤N} n^{-1/2} cos(θ − t log n) + (−1)^{N−1} (t/2π)^{−1/4} Σ_k C_k (t/2π)^{−k/2},
// N = ⌊√(t/2π)⌋, p = frac √(t/2π). terms = how many C_k to keep (0..5).
export function rsZ(t: number, terms = 5): number {
	const a = Math.sqrt(t / (2 * Math.PI));
	const N = Math.floor(a);
	const th = theta(t);
	let s = 0;
	for (let n = 1; n <= N; n++) s += Math.cos(th - t * Math.log(n)) / Math.sqrt(n);
	s *= 2;
	if (terms > 0) {
		const C = rsC(a - N);
		let r = 0;
		for (let k = terms - 1; k >= 0; k--) r = r / a + C[k];
		s += (N % 2 === 1 ? 1 : -1) * r / Math.sqrt(a);
	}
	return s;
}

// Z by Euler–Maclaurin (accurate at every height, slower): e^{iθ} ζ(1/2 + it)
export function emZ(t: number): number {
	const z = zeta(0.5, t), th = theta(t);
	return Math.cos(th) * z.re - Math.sin(th) * z.im;
}

// Z for general use: Euler–Maclaurin below t = 250 (where Riemann–Siegel's few terms
// are least accurate), Riemann–Siegel above
export const hardyZ = (t: number): number => (t < 250 ? emZ(t) : rsZ(t));

// --- zeros on the line ----------------------------------------------------------------------------

export const meanSpacing = (t: number): number => (2 * Math.PI) / Math.log(Math.max(t, 7) / (2 * Math.PI));

// Sign changes of Z on [t0, t1] refined by bisection. Cannot see a pair of zeros
// closer than the sampling step, nor any zero of even multiplicity.
export function signChangeZeros(t0: number, t1: number, Z: (t: number) => number = hardyZ, perSpacing = 12): number[] {
	const out: number[] = [];
	let a = t0, za = Z(a);
	while (a < t1) {
		const b = Math.min(t1, a + meanSpacing(a) / perSpacing);
		const zb = Z(b);
		if (za === 0) out.push(a);
		else if (za * zb < 0) {
			let lo = a, hi = b, zlo = za;
			for (let i = 0; i < 52; i++) {
				const m = 0.5 * (lo + hi), zm = Z(m);
				if (zlo * zm <= 0) hi = m;
				else {
					lo = m;
					zlo = zm;
				}
			}
			out.push(0.5 * (lo + hi));
		}
		a = b;
		za = zb;
	}
	return out;
}

// --- Gram points ------------------------------------------------------------------------------------

// g_n solves θ(g_n) = nπ (g_{-1} ≈ 9.67, g_0 ≈ 17.85, g_1 ≈ 23.17, …)
export function gramPoint(n: number): number {
	let t = Math.max(17, 2 * Math.PI * Math.exp(1 + lambertW((8 * n + 1) / (8 * Math.E))));
	for (let i = 0; i < 60; i++) {
		const dt = (theta(t) - n * Math.PI) / thetaPrime(t);
		t -= dt;
		if (Math.abs(dt) < 1e-13 * t) break;
	}
	return t;
}

function lambertW(x: number): number {
	let w = Math.log(1 + x);
	for (let i = 0; i < 50; i++) {
		const e = Math.exp(w);
		const dw = (w * e - x) / (e * (w + 1));
		w -= dw;
		if (Math.abs(dw) < 1e-15) break;
	}
	return w;
}

// Index of the last Gram point at or below t
export const gramIndexBelow = (t: number): number => Math.floor(theta(t) / Math.PI);

// --- the Riemann–von Mangoldt count ---------------------------------------------------------------

// N(T) = θ(T)/π + 1 + S(T), S(T) = (1/π) arg ζ(1/2 + iT) by continuous variation from 2 + iT
// (valid when T is not the ordinate of a zero). Smooth part: θ(T)/π + 1.
export const smoothN = (T: number): number => theta(T) / Math.PI + 1;

export function argAlong(f: (u: number) => Cx, u0: number, u1: number, maxStep: number): { total: number; samples: [number, number][] } {
	// continuous arg of f(u) for u from u0 to u1, with adaptive halving when the phase jumps
	const samples: [number, number][] = [];
	let u = u0, v = f(u), arg = carg(v);
	samples.push([u, arg]);
	const dir = Math.sign(u1 - u0);
	let h = Math.min(maxStep, Math.abs(u1 - u0));
	while (dir * (u1 - u) > 1e-15) {
		const step = Math.min(h, Math.abs(u1 - u));
		const un = u + dir * step;
		const vn = f(un);
		let d = carg(vn) - carg(v);
		d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
		if (Math.abs(d) > 0.5 && step > 1e-9) {
			h = step / 2;
			continue;
		}
		u = un;
		v = vn;
		arg += d;
		samples.push([u, arg]);
		h = Math.min(maxStep, h * 1.5);
	}
	return { total: arg - samples[0][1], samples };
}

export function S(T: number): number {
	const r = argAlong((s) => zeta(s, T), 3, 0.5, 0.05);
	return (carg(zeta(3, T)) + r.total) / Math.PI;
}

export const vonMangoldtN = (T: number): number => smoothN(T) + S(T);

// --- the argument principle on a box -------------------------------------------------------------

export interface Box {
	s0: number;
	s1: number;
	t0: number;
	t1: number;
}

// Winding of f around 0 along the boundary of the box, counterclockwise, with the image curve
export function winding(f: (s: number, t: number) => Cx, b: Box, maxStep = 0.05): { turns: number; curve: Cx[] } {
	const edges: [(u: number) => Cx, number, number][] = [
		[(u) => f(u, b.t0), b.s0, b.s1],
		[(u) => f(b.s1, u), b.t0, b.t1],
		[(u) => f(u, b.t1), b.s1, b.s0],
		[(u) => f(b.s0, u), b.t1, b.t0],
	];
	let total = 0;
	const curve: Cx[] = [];
	for (const [g, a, c] of edges) {
		const r = argAlong(g, a, c, maxStep);
		total += r.total;
		for (const [u] of r.samples) curve.push(g(u));
	}
	return { turns: total / (2 * Math.PI), curve };
}

// --- Levinson's V and the mollifier --------------------------------------------------------------

// V(s) = Q(−(1/L) d/ds) ζ(s) with Q(x) = 1 − b x: V = ζ + (b/L) ζ'. Levinson: b = 1.
export function V(sigma: number, t: number, b: number, L: number): Cx {
	const { z, d } = zetaD(sigma, t);
	return cadd(z, cscale(d, b / L));
}

// e^{iθ(t)} V(1/2 + it) = (1 − b θ'(t)/L) Z(t) − i (b/L) Z'(t): its real part vanishes
// exactly where Z does. Returns the left side computed directly from ζ and ζ'.
export function rotatedV(t: number, b: number, L: number): Cx {
	return cmul(cexpi(theta(t)), V(0.5, t, b, L));
}

// Möbius function up to n by a linear sieve
export function mobius(n: number): Int8Array {
	const mu = new Int8Array(n + 1);
	const comp = new Uint8Array(n + 1);
	const primes: number[] = [];
	mu[1] = 1;
	for (let i = 2; i <= n; i++) {
		if (!comp[i]) {
			primes.push(i);
			mu[i] = -1;
		}
		for (const p of primes) {
			if (i * p > n) break;
			comp[i * p] = 1;
			if (i % p === 0) {
				mu[i * p] = 0;
				break;
			}
			mu[i * p] = -mu[i];
		}
	}
	return mu;
}

// Coefficients b_n of ψ(s) = Σ_{n≤y} b_n n^{-s}: b_n = μ(n) n^{σ0−1/2} P(log(y/n)/log y), σ0 = 1/2 − R/L
export function mollifierCoeffs(y: number, P: (x: number) => number, R: number, L: number): Float64Array {
	const Y = Math.floor(y);
	const mu = mobius(Math.max(1, Y));
	const b = new Float64Array(Y + 1);
	const ly = Math.log(y);
	for (let n = 1; n <= Y; n++) if (mu[n]) b[n] = mu[n] * Math.exp((-R / L) * Math.log(n)) * P(Math.log(y / n) / ly);
	return b;
}

export function dirichlet(b: Float64Array, sigma: number, t: number): Cx {
	let re = 0, im = 0;
	for (let n = 1; n < b.length; n++) {
		if (!b[n]) continue;
		const ln = Math.log(n), m = b[n] * Math.exp(-sigma * ln);
		re += m * Math.cos(t * ln);
		im -= m * Math.sin(t * ln);
	}
	return cx(re, im);
}

// --- Littlewood's lemma --------------------------------------------------------------------------------

// For f holomorphic on the box and nonzero on its boundary,
//   2π ∫_{s0}^{s1} ν(σ) dσ = ∫ log|f(s0+it)| dt − ∫ log|f(s1+it)| dt
//                           + ∫ arg f(σ+it1) dσ − ∫ arg f(σ+it0) dσ,
// ν(σ) = number of zeros with real part > σ, arg continued from the right edge
// (Titchmarsh §9.9). The left side equals 2π Σ (β − s0) over the zeros in the box.
export function littlewoodRHS(f: (s: number, t: number) => Cx, b: Box, n = 400): { left: number; right: number; top: number; bottom: number; total: number } {
	const integ = (g: (u: number) => number, a: number, c: number): number => {
		// composite Simpson
		const m = n % 2 ? n + 1 : n;
		const h = (c - a) / m;
		let s = g(a) + g(c);
		for (let i = 1; i < m; i++) s += (i % 2 ? 4 : 2) * g(a + i * h);
		return (s * h) / 3;
	};
	const left = integ((t) => Math.log(cabs(f(b.s0, t))), b.t0, b.t1);
	const right = integ((t) => Math.log(cabs(f(b.s1, t))), b.t0, b.t1);
	// arg on the right edge, continued from the bottom corner
	const base = carg(f(b.s1, b.t0));
	const up = argAlong((t) => f(b.s1, t), b.t0, b.t1, 0.05);
	const argAt = (t: number, start: number): ((s: number) => number) => {
		const r = argAlong((s) => f(s, t), b.s1, b.s0, 0.02);
		const pts = r.samples.map(([s, a]) => [s, start + a - r.samples[0][1]] as [number, number]);
		return (s: number) => {
			// samples run from s1 down to s0; linear interpolation
			for (let i = 1; i < pts.length; i++) {
				if (s >= pts[i][0]) {
					const [sa, aa] = pts[i - 1], [sb, ab] = pts[i];
					return ab + ((s - sb) / (sa - sb)) * (aa - ab);
				}
			}
			return pts[pts.length - 1][1];
		};
	};
	const gBottom = argAt(b.t0, base);
	const gTop = argAt(b.t1, base + up.total);
	const bottom = integ(gBottom, b.s0, b.s1);
	const top = integ(gTop, b.s0, b.s1);
	return { left, right, top, bottom, total: left - right + top - bottom };
}

// ν(σ) by the argument principle on [σ, s1] × [t0, t1]
export function nuRight(f: (s: number, t: number) => Cx, b: Box, sigma: number): number {
	return Math.round(winding(f, { ...b, s0: sigma }).turns);
}
