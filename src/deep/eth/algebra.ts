// The algebra behind the ETH deep dive (no DOM): the swap polynomial M₀ of
// the OpenAI paper (§2.7, §4.2), its three-cost parameter choice (§2.6,
// (2.19)), the Beigel–Tarui parity polynomial (§5.1), the eight-square
// identity of the Anthropic paper (§2.4) and growth functions.

export const binom = (n: number, k: number): number => {
	if (k < 0 || k > n) return 0;
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return r;
};

// --- The swap polynomial ---------------------------------------------------------
//
// Coordinates are u = ((a(1), d(1)), …, (a(Q), d(Q))) ∈ ([r] × [r])^Q, D = r^{2Q}.
// Π_s swaps the pair at position s. With W₀ = ½ Σ (I − Π_s) and V₀ = Π Π_s,
// M₀ = V₀ f(W₀) where f interpolates (−1)^j on R consecutive integers I near Qp,
// p = (r − 1)/(2r). On a product eigenvector with j factors of eigenvalue −1,
// M₀ acts by g(j) = (−1)^j f(j), which is 1 for j ∈ I.

export interface SwapPoly {
	Q: number;
	r: number;
	R: number;
	p: number;
	I: [number, number]; // inclusive interval of R integers
	f: (j: number) => number;
	g: number[]; // eigenvalue of M₀ on level j = 0 … Q
	level: number[]; // fraction of the D basis vectors at level j
	measured: number; // fraction with g(j) ≠ 1: rows of C, i.e. rank(I − M₀)/D
	tail: number; // the paper's bound 2·exp(−R²/(8Q)) on that fraction
	coef: number[]; // (Q ≤ 64 only) c(w): coefficient of each Π_mask with |mask| = w in M₀ = Σ c Π_mask
}

export function swapPoly(Q: number, r: number, R: number): SwapPoly {
	const p = (r - 1) / (2 * r);
	R = Math.max(1, Math.min(R, Q + 1));
	const A0 = Math.max(0, Math.min(Q - R + 1, Math.ceil(Q * p - (R - 1) / 2)));
	const I: [number, number] = [A0, A0 + R - 1];
	const xs = Array.from({ length: R }, (_, i) => A0 + i);
	// Lagrange form of the degree ≤ R − 1 interpolant of (−1)^j on I
	const f = (j: number): number => {
		let s = 0;
		for (let i = 0; i < R; i++) {
			let t = (-1) ** xs[i];
			for (let k = 0; k < R; k++) if (k !== i) t *= (j - xs[k]) / (xs[i] - xs[k]);
			s += t;
		}
		return s;
	};
	const g = Array.from({ length: Q + 1 }, (_, j) => (-1) ** j * f(j));
	const level = Array.from({ length: Q + 1 }, (_, j) => binom(Q, j) * p ** j * (1 - p) ** (Q - j));
	const measured = level.reduce((s, x, j) => (Math.abs(g[j] - 1) > 1e-9 ? s + x : s), 0);
	// c(w) = 2^{−Q} Σ_j g(j) K_j(w), K_j(w) = Σ_i (−1)^i C(w, i) C(Q − w, j − i) (Krawtchouk)
	// O(Q⁴) with these binomials; only computed for the small Q the figure draws
	const coef = Array.from({ length: Q <= 64 ? Q + 1 : 0 }, (_, w) => {
		let s = 0;
		for (let j = 0; j <= Q; j++) {
			let K = 0;
			for (let i = 0; i <= Math.min(w, j); i++) K += (-1) ** i * binom(w, i) * binom(Q - w, j - i);
			s += g[j] * K;
		}
		return s / 2 ** Q;
	});
	return { Q, r, R, p, I, f, g, level, measured, tail: Math.min(1, 2 * Math.exp((-R * R) / (8 * Q))), coef };
}

// The explicit D × D matrix M₀ = Σ_mask c(|mask|) Π_mask, for small D, with the
// three properties the paper needs, checked directly.
export interface SwapCheck {
	D: number;
	M: Float64Array; // row-major D × D
	fixedOk: number; // basis vectors at levels j ∈ I with M₀ψ = ψ
	fixedTotal: number;
	rank: number; // rank of I − M₀
	expectedRank: number; // D · measured
	supportOk: boolean; // M₀[u, w] ≠ 0 ⇒ |E_{u,w}| ≤ R − 1
	nonzeros: number;
	maxE: number; // largest |E_{u,w}| over nonzero entries
}

// Index u: base-r digits, position s holds a = digit 2s, d = digit 2s + 1
export const digits = (u: number, r: number, len: number): number[] => {
	const out: number[] = [];
	for (let i = 0; i < len; i++, u = Math.floor(u / r)) out.push(u % r);
	return out;
};
const undigits = (ds: number[], r: number): number => ds.reduceRight((s, x) => s * r + x, 0);

export function swapMatrix(sp: SwapPoly): SwapCheck {
	const { Q, r, R } = sp;
	const D = r ** (2 * Q);
	const M = new Float64Array(D * D);
	for (let u = 0; u < D; u++) {
		const du = digits(u, r, 2 * Q);
		for (let mask = 0; mask < 1 << Q; mask++) {
			const c = sp.coef[popcount(mask)];
			if (!c) continue;
			const dw = du.slice();
			for (let s = 0; s < Q; s++) if ((mask >> s) & 1) [dw[2 * s], dw[2 * s + 1]] = [dw[2 * s + 1], dw[2 * s]];
			M[u * D + undigits(dw, r)] += c; // row u of Π_mask has its 1 at column swap(u)
		}
	}
	const rows: [number, number][][] = Array.from({ length: D }, (_, u) => {
		const row: [number, number][] = [];
		for (let w = 0; w < D; w++) if (Math.abs(M[u * D + w]) > 1e-12) row.push([w, M[u * D + w]]);
		return row;
	});
	// Support: |E_{u,w}| = #{s : a_w(s) ≠ d_u(s)}
	let supportOk = true, nonzeros = 0, maxE = 0;
	for (let u = 0; u < D; u++) {
		const du = digits(u, r, 2 * Q);
		for (let w = 0; w < D; w++) {
			if (Math.abs(M[u * D + w]) < 1e-9) continue;
			nonzeros++;
			const dw = digits(w, r, 2 * Q);
			let E = 0;
			for (let s = 0; s < Q; s++) if (dw[2 * s] !== du[2 * s + 1]) E++;
			maxE = Math.max(maxE, E);
			if (E > R - 1) supportOk = false;
		}
	}
	// Product eigenbasis: per position e_aa (+1), e_ab + e_ba (+1), e_ab − e_ba (−1)
	const local: { v: [number, number][]; sign: number }[] = [];
	for (let a = 0; a < r; a++) local.push({ v: [[a * 1 + a * r, 1]], sign: 1 });
	for (let a = 0; a < r; a++)
		for (let b = a + 1; b < r; b++) {
			local.push({ v: [[a + b * r, 1], [b + a * r, 1]], sign: 1 });
			local.push({ v: [[a + b * r, 1], [b + a * r, -1]], sign: -1 });
		}
	let fixedOk = 0, fixedTotal = 0;
	const L = local.length; // = r²
	const psi = new Float64Array(D), out = new Float64Array(D);
	for (let idx = 0; idx < L ** Q; idx++) {
		const choice = digits(idx, L, Q);
		const j = choice.reduce((s, c) => s + (local[c].sign < 0 ? 1 : 0), 0);
		if (j < sp.I[0] || j > sp.I[1]) continue;
		fixedTotal++;
		psi.fill(0);
		// Expand the tensor product: position s contributes a pair digit index a + d·r
		const expand = (s: number, index: number, scale: number, weight: number): void => {
			if (s === Q) {
				psi[index] += weight;
				return;
			}
			for (const [pair, x] of local[choice[s]].v) expand(s + 1, index + pair * scale, scale * r * r, weight * x);
		};
		expand(0, 0, 1, 1);
		// Sparse product: each row has at most 2^Q nonzeros
		for (let u = 0; u < D; u++) {
			let s = 0;
			for (const [w, c] of rows[u]) s += c * psi[w];
			out[u] = s;
		}
		let err = 0;
		for (let u = 0; u < D; u++) err = Math.max(err, Math.abs(out[u] - psi[u]));
		if (err < 1e-7) fixedOk++;
	}
	// rank(I − M₀) by Gaussian elimination with partial pivoting
	const A = new Float64Array(D * D);
	for (let i = 0; i < D * D; i++) A[i] = -M[i];
	for (let i = 0; i < D; i++) A[i * D + i] += 1;
	let rank = 0;
	for (let col = 0; col < D && rank < D; col++) {
		let piv = rank, best = Math.abs(A[rank * D + col]);
		for (let i = rank + 1; i < D; i++) if (Math.abs(A[i * D + col]) > best) [piv, best] = [i, Math.abs(A[i * D + col])];
		if (best < 1e-8) continue;
		if (piv !== rank) for (let k = 0; k < D; k++) [A[piv * D + k], A[rank * D + k]] = [A[rank * D + k], A[piv * D + k]];
		for (let i = rank + 1; i < D; i++) {
			const t = A[i * D + col] / A[rank * D + col];
			if (!t) continue;
			for (let k = col; k < D; k++) A[i * D + k] -= t * A[rank * D + k];
		}
		rank++;
	}
	return { D, M, fixedOk, fixedTotal, rank, expectedRank: Math.round(D * sp.measured), supportOk, nonzeros, maxE };
}

export const popcount = (x: number): number => {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
};

// --- The three costs (§2.6) and the paper's parameter choice (2.19) ------------------
//
// Bounded-occurrence 3-CNF: cost ≈ C_q · (2D + 1)^{2τn} · 2^{2n/r}, polynomial
// factors dropped, with q = ⌊3nR/Q⌋ Taylor coefficients per point. Exponents
// per variable (log₂ cost / n), with C_q bounded as in (3.15) at η = R/Q.

export interface Params {
	lambda: number; // ⌈log₂ n⌉
	nu: number;
	r: number;
	Q: number;
	R: number;
	tau: number;
	log2D: number; // D = r^{2Q}
}

export function paperParams(lambda: number): Params {
	const nu = Math.ceil(Math.log2(lambda));
	const r = Math.floor(Math.sqrt(lambda) / (nu * nu));
	const Q = Math.floor(lambda / (128 * nu));
	const R = 4 * Math.ceil(Math.sqrt(lambda));
	return { lambda, nu, r, Q, R, tau: 1 / (r * lambda), log2D: 2 * Q * Math.log2(Math.max(r, 1)) };
}

export interface Costs {
	taylor: number;
	measure: number;
	group: number;
	total: number;
	ok: { r2: boolean; R32: boolean; sixR: boolean; dim: boolean; tail: boolean };
}

export function costs(P: Params): Costs {
	const { r, Q, R, tau, lambda, log2D } = P;
	const eta = R / Q;
	const taylor = 3 * eta * Math.log2(1 / eta) + Math.log2(1 + 2 * eta);
	const measure = 2 * tau * (log2D + Math.log2(2 + 2 ** -log2D)); // log₂(2D + 1), without constructing D
	const group = 2 / r;
	return {
		taylor,
		measure,
		group,
		total: taylor + measure + group,
		ok: {
			r2: r >= 2,
			R32: R >= 32,
			sixR: 6 * R <= Q,
			dim: log2D <= lambda / 128 + 1e-9,
			tail: Math.log(2) - (R * R) / (8 * Q) <= Math.log(tau / (3 * r)),
		},
	};
}

// --- The Beigel–Tarui parity polynomial (§5.1, Lemma 5.1) ------------------------------
//
// p_ℓ(Y) = (1 − Y)^ℓ Σ_{j<ℓ} C(ℓ + j − 1, j) Y^j ≡ 1 (mod 2^ℓ) at even integers and
// ≡ 0 at odd ones. Coefficients are BigInt, lowest degree first.

export type Poly = bigint[];

const bigBinom = (n: number, k: number): bigint => {
	let r = 1n;
	for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
	return r;
};

export const polyMul = (a: Poly, b: Poly): Poly => {
	const out: Poly = new Array(a.length + b.length - 1).fill(0n);
	a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
	return out;
};

export function beigelTarui(l: number): Poly {
	let base: Poly = [1n];
	for (let i = 0; i < l; i++) base = polyMul(base, [1n, -1n]);
	const sum: Poly = Array.from({ length: l }, (_, j) => bigBinom(l + j - 1, j));
	return polyMul(base, sum);
}

export const polyEval = (p: Poly, y: bigint): bigint => p.reduceRight((s, c) => s * y + c, 0n);
export const mod = (x: bigint, m: bigint): bigint => ((x % m) + m) % m;

// p = Σ_j e_j(Y) h(Y)^j with h = Y² − Y and deg e_j ≤ 1: repeated division by h
export function hExpansion(p: Poly): [bigint, bigint][] {
	let rest = p.slice();
	const out: [bigint, bigint][] = [];
	while (rest.length) {
		// Divide rest by Y² − Y: quotient q, remainder a + bY
		const q: Poly = new Array(Math.max(0, rest.length - 2)).fill(0n);
		const r = rest.slice();
		for (let d = r.length - 1; d >= 2; d--) {
			const c = r[d];
			if (!c) continue;
			q[d - 2] += c;
			r[d] -= c;
			r[d - 1] += c; // c·Y^{d−2}(Y² − Y) = c Y^d − c Y^{d−1}
		}
		out.push([r[0] ?? 0n, r[1] ?? 0n]);
		while (q.length && q[q.length - 1] === 0n) q.pop();
		rest = q;
	}
	return out;
}

// Counting common zeros of F₂ equations the way §5.2 does: for each x, form
// Π_i Σ_j e_j(L_i) h(L_i)^j V^j in Z[V]/(V^ℓ) (L_i = integer number of monomials
// of equation i equal to 1), add the retained coefficients, reduce mod 2^ℓ.
export interface ParitySystem {
	n: number;
	eqs: number[][][]; // eqs[i] = list of monomials, each a list of variables
}

export function parityCount(sys: ParitySystem, l: number): { truncated: bigint; direct: number; perX: bigint[] } {
	const e = hExpansion(beigelTarui(l)).slice(0, l);
	const M = 1n << BigInt(l);
	const perX: bigint[] = [];
	let truncated = 0n, direct = 0;
	for (let x = 0; x < 1 << sys.n; x++) {
		const bit = (v: number): number => (x >> v) & 1;
		const Ls = sys.eqs.map((eq) => eq.reduce((s, mono) => s + (mono.every((v) => bit(v)) ? 1 : 0), 0));
		if (Ls.every((L) => L % 2 === 0)) direct++;
		// Product in Z[V]/(V^ℓ), coefficients mod 2^ℓ
		let prod: bigint[] = [1n, ...new Array(l - 1).fill(0n)];
		for (const L of Ls) {
			const y = BigInt(L), h = y * (y - 1n);
			const factor = e.map(([a, b], j) => mod((a + b * y) * h ** BigInt(j), M));
			const next = new Array(l).fill(0n);
			for (let i = 0; i < l; i++) if (prod[i]) for (let j = 0; i + j < l; j++) next[i + j] = mod(next[i + j] + prod[i] * factor[j], M);
			prod = next;
		}
		const v = mod(prod.reduce((s, c) => s + c, 0n), M);
		perX.push(v);
		truncated = mod(truncated + v, M);
	}
	return { truncated, direct, perX };
}

// --- The eight-square identity (Anthropic paper, §2.4) ----------------------------------
//
// σ(p, q) = (−1)^φ, φ = Σ_{k≤k'} p_k q_k' + q₁p₂p₃ + p₁q₂p₃ + p₁p₂q₃ on 3-bit p, q.
// 2[x = v][y = u] = [x⊕y⊕u⊕v = 0](σ(x, y)σ(v, u) + σ(x, u)σ(v, y)).

export function sigma(p: number, q: number): number {
	const P = [(p >> 0) & 1, (p >> 1) & 1, (p >> 2) & 1], Qb = [(q >> 0) & 1, (q >> 1) & 1, (q >> 2) & 1];
	let phi = 0;
	for (let k = 0; k < 3; k++) for (let k2 = k; k2 < 3; k2++) phi += P[k] * Qb[k2];
	phi += Qb[0] * P[1] * P[2] + P[0] * Qb[1] * P[2] + P[0] * P[1] * Qb[2];
	return phi % 2 ? -1 : 1;
}

export const eightSquare = (x: number, y: number, u: number, v: number): { left: number; row: number; col: number } => {
	const gate = (x ^ y ^ u ^ v) === 0 ? 1 : 0;
	return { left: 2 * (x === v ? 1 : 0) * (y === u ? 1 : 0), row: gate * sigma(x, y) * sigma(v, u), col: gate * sigma(x, u) * sigma(v, y) };
};

export function checkEightSquare(): number {
	let ok = 0;
	for (let s = 0; s < 4096; s++) {
		const x = s & 7, y = (s >> 3) & 7, u = (s >> 6) & 7, v = (s >> 9) & 7;
		const { left, row, col } = eightSquare(x, y, u, v);
		if (left === row + col) ok++;
	}
	return ok;
}

// --- Growth: log₂ T(n) / n as a function of ln n, so n can be astronomically large -------
//
// Each curve gives ln(log₂ T / n) from L = ln n; exp() would overflow beyond n ≈ e⁷⁰⁹.

export interface Growth {
	id: string;
	label: string;
	color: string;
	lnRatio: (L: number, c: number) => number;
	note: string;
	claim?: boolean;
}

const LN2 = Math.LN2;
// ln(n + 16) from ln n, as in Lean's runtimeScale
const lnPlus16 = (L: number): number => (L > 40 ? L : Math.log(Math.exp(L) + 16));
const atLeast = (L: number): number => Math.max(L, Math.log(20)); // the paper assumes n ≥ 20

export const GROWTH: Growth[] = [
	{ id: 'brute', label: '2ⁿ', color: '#8a8a9a', lnRatio: () => 0, note: 'exhaustive search' },
	{ id: 'ppsz', label: '1.307ⁿ', color: '#6fb3f2', lnRatio: () => Math.log(Math.log2(1.307)), note: 'best randomized 3-SAT bound before 2026' },
	{ id: 'lean', label: 'Lean bound', color: '#f2c14e', lnRatio: (L, c) => Math.log(c) + 2 * Math.log(Math.log(lnPlus16(L))) - 0.5 * Math.log(lnPlus16(L)), note: 'n(log log n)²/√log n', claim: true },
	{ id: 'paper', label: 'paper, any m', color: '#f07a6e', lnRatio: (L, c) => Math.log(c) + Math.log(Math.log(atLeast(L))) - 0.5 * Math.log(atLeast(L)), note: 'n log log n/√log n', claim: true },
	{ id: 'sparse', label: 'paper, m ≤ Dn', color: '#5fd3a6', lnRatio: (L, c) => Math.log(c) - 0.5 * Math.log(atLeast(L)), note: 'n/√log n', claim: true },
	{ id: 'sqrt', label: '2^√n', color: '#b48cf2', lnRatio: (L) => -L / 2, note: 'subexponential, far smaller' },
	{ id: 'quasi', label: 'n^log₂n', color: '#c9b98a', lnRatio: (L) => 2 * Math.log(Math.max(L, 1e-9) / LN2) - L, note: 'quasi-polynomial' },
	{ id: 'poly', label: 'n¹⁰', color: '#e0a3c8', lnRatio: (L) => Math.log((10 * Math.max(L, 1e-9)) / LN2) - L, note: 'polynomial' },
];

// log₁₀ log₂ T(n) at n = e^L
export const log10Log2T = (g: Growth, L: number, c: number): number => (L + g.lnRatio(L, c)) / Math.LN10;
// log₂ T(n) for moderate n (may be Infinity)
export const log2T = (g: Growth, L: number, c: number): number => Math.exp(L + g.lnRatio(L, c));

// Largest ln n with log₂ T(n) ≤ bits (T increasing in n for every curve here)
export function largestN(g: Growth, bits: number, c: number): number {
	const target = Math.log10(bits);
	let lo = 0, hi = 1e15;
	if (log10Log2T(g, lo, c) > target) return 0;
	if (log10Log2T(g, hi, c) <= target) return Infinity;
	for (let it = 0; it < 200; it++) {
		const mid = (lo + hi) / 2;
		if (log10Log2T(g, mid, c) <= target) lo = mid;
		else hi = mid;
	}
	return lo;
}

// Smallest ln n beyond which g stays below a reference ratio (scan down from the top, then bisect)
export function crossover(g: Growth, refRatio: number, c: number, maxLn = 1e14): number | null {
	const ref = Math.log(refRatio);
	if (g.lnRatio(maxLn, c) >= ref) return null;
	let lo = 0;
	for (let x = maxLn; x > 1; x /= 1.2)
		if (g.lnRatio(x, c) >= ref) {
			lo = x;
			break;
		}
	if (!lo) return 0;
	let hi = lo * 1.2;
	for (let it = 0; it < 200; it++) {
		const mid = (lo + hi) / 2;
		if (g.lnRatio(mid, c) >= ref) lo = mid;
		else hi = mid;
	}
	return hi;
}
