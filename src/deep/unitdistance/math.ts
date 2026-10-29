// Exact arithmetic behind the unit distance deep dive. Everything that decides
// whether two points are at distance exactly 1 is done with integers; floats
// are only used to draw. Kept free of DOM and three.js so node can check it.

// --- Sums of two squares -----------------------------------------------------

export function divisors(m: number): number[] {
	const out: number[] = [];
	for (let d = 1; d * d <= m; d++) {
		if (m % d) continue;
		out.push(d);
		if (d * d !== m) out.push(m / d);
	}
	return out.sort((a, b) => a - b);
}

// r₂(m) = #{(a, b) ∈ ℤ² : a² + b² = m} = 4(d₁(m) − d₃(m)), Jacobi
export function r2(m: number): number {
	let d1 = 0, d3 = 0;
	for (const d of divisors(m)) {
		if (d % 4 === 1) d1++;
		else if (d % 4 === 3) d3++;
	}
	return 4 * (d1 - d3);
}

export function factor(m: number): [number, number][] {
	const out: [number, number][] = [];
	for (let p = 2; p * p <= m; p++) {
		let e = 0;
		while (m % p === 0) {
			m /= p;
			e++;
		}
		if (e) out.push([p, e]);
	}
	if (m > 1) out.push([m, 1]);
	return out;
}

// The vectors (a, b) with a² + b² = m, sorted by angle
export function circlePoints(m: number): [number, number][] {
	const out: [number, number][] = [];
	const s = Math.ceil(Math.sqrt(m));
	for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (a * a + b * b === m) out.push([a, b]);
	return out.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
}

// Pairs of the k×k grid at squared distance m, for every m at once: a
// difference (a, b) occurs (k − |a|)(k − |b|) times; one of ±(a, b) is kept
export function gridHistogram(k: number): Float64Array {
	const h = new Float64Array(2 * (k - 1) ** 2 + 1);
	for (let a = 0; a < k; a++) for (let b = a === 0 ? 1 : 1 - k; b < k; b++) h[a * a + b * b] += (k - a) * (k - Math.abs(b));
	return h;
}

// --- The toy CM field K = ℚ(ζ₈) ------------------------------------------------
// O_K = ℤ[ζ], ζ = ζ₈, basis 1, ζ, ζ², ζ³ (ζ⁴ = −1); disc 256. Two complex places:
//   σ₁: ζ ↦ e^{iπ/4},  σ₂: ζ ↦ e^{3iπ/4}   (the other two are their conjugates)
// Complex conjugation is ζ ↦ ζ⁻¹. The real subfield is L = ℚ(√2), √2 = ζ − ζ³,
// with σ₁(√2) = √2 and σ₂(√2) = −√2. For x = (a, b, c, d):
//   x·x̄ = A + B√2,  A = a² + b² + c² + d²,  B = ab + bc + cd − ad
// so |σ₁(x)|² = A + B√2 and |σ₂(x)|² = A − B√2 (exact integer data).

export type Z4 = [number, number, number, number];

export const normParts = (a: number, b: number, c: number, d: number): [number, number] => [a * a + b * b + c * c + d * d, a * b + b * c + c * d - a * d];

const C1 = Math.SQRT1_2;
// σ₁ and σ₂ of a + bζ + cζ² + dζ³, as [Re z₁, Im z₁, Re z₂, Im z₂]
export function embed(a: number, b: number, c: number, d: number, s = 1, out: number[] = [0, 0, 0, 0]): number[] {
	// ζ = (1 + i)/√2, ζ² = i, ζ³ = (−1 + i)/√2; σ₂: ζ³ = (−1 + i)/√2, ζ⁶ = −i, ζ⁹ = ζ = (1 + i)/√2
	out[0] = (a + C1 * (b - d)) * s;
	out[1] = (C1 * (b + d) + c) * s;
	out[2] = (a + C1 * (d - b)) * s;
	out[3] = (C1 * (b + d) - c) * s;
	return out;
}

// Product in ℤ[ζ] (ζ⁴ = −1)
export function zmul(p: ArrayLike<number>, q: ArrayLike<number>): Z4 {
	const r: Z4 = [0, 0, 0, 0];
	for (let i = 0; i < 4; i++)
		for (let j = 0; j < 4; j++) {
			if (i + j < 4) r[i + j] += p[i] * q[j];
			else r[i + j - 4] -= p[i] * q[j];
		}
	return r;
}

// All u = x/D ∈ D⁻¹O_K with |σ₁(u)| = |σ₂(u)| = 1, i.e. A = D², B = 0
export function unitModulus(D: number): Z4[] {
	const out: Z4[] = [];
	for (let a = -D; a <= D; a++)
		for (let b = -D; b <= D; b++)
			for (let c = -D; c <= D; c++)
				for (let d = -D; d <= D; d++) {
					const [A, B] = normParts(a, b, c, d);
					if (A === D * D && B === 0) out.push([a, b, c, d]);
				}
	return out;
}

// Points x/D of the window {|σ₁| ≤ R₁, |σ₂| ≤ R₂} of D⁻¹O_K, as integer 4-vectors
export function windowPoints(D: number, R1: number, R2: number): Int32Array {
	const m1 = (D * R1) ** 2, m2 = (D * R2) ** 2;
	const lim = Math.floor(Math.sqrt((m1 + m2) / 2)); // A = (|σ₁|² + |σ₂|²)/2 bounds every coordinate
	const out: number[] = [];
	for (let a = -lim; a <= lim; a++)
		for (let b = -lim; b <= lim; b++) {
			const ab = a * a + b * b;
			if (ab > lim * lim) continue;
			for (let c = -lim; c <= lim; c++)
				for (let d = -lim; d <= lim; d++) {
					const [A, B] = normParts(a, b, c, d);
					if (A + Math.SQRT2 * B <= m1 + 1e-9 && A - Math.SQRT2 * B <= m2 + 1e-9) out.push(a, b, c, d);
				}
		}
	return Int32Array.from(out);
}

const key = (a: number, b: number, c: number, d: number): number => (((a + 512) * 1024 + (b + 512)) * 1024 + (c + 512)) * 1024 + (d + 512);

// Index pairs (p, q) with x_q − x_p ∈ U (one of ±u per pair). Since |σ₁(w)| = 1
// for w ∈ K forces w·w̄ = 1 (σ₁ is injective on ℚ(√2)), these are exactly the
// unit-distance pairs of the projection to the first coordinate.
export function shadowPairs(pts: Int32Array, U: Z4[]): Uint32Array {
	const index = new Map<number, number>();
	const n = pts.length / 4;
	for (let i = 0; i < n; i++) index.set(key(pts[4 * i], pts[4 * i + 1], pts[4 * i + 2], pts[4 * i + 3]), i);
	const half = U.filter(([a, b, c, d]) => a > 0 || (a === 0 && (b > 0 || (b === 0 && (c > 0 || (c === 0 && d > 0))))));
	const out: number[] = [];
	for (let i = 0; i < n; i++) {
		const a = pts[4 * i], b = pts[4 * i + 1], c = pts[4 * i + 2], d = pts[4 * i + 3];
		for (const u of half) {
			const j = index.get(key(a + u[0], b + u[1], c + u[2], d + u[3]));
			if (j !== undefined) out.push(i, j);
		}
	}
	return Uint32Array.from(out);
}

// --- Quaternions: ℂ² = ℍ, (z₁, z₂) ↦ z₁ + z₂j -----------------------------------
// e^{iα} q e^{iβ} = e^{i(α+β)} z₁ + e^{i(α−β)} z₂ j, so multiplying by u with
// σ₁(u) = e^{iθ₁}, σ₂(u) = e^{iθ₂} is v ↦ q_L v q_R with α = (θ₁+θ₂)/2, β = (θ₁−θ₂)/2

export type Q = [number, number, number, number]; // w, x, y, z

export function qmul(p: ArrayLike<number>, q: ArrayLike<number>, out: number[] = [0, 0, 0, 0]): number[] {
	const w = p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3];
	const x = p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2];
	const y = p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1];
	const z = p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0];
	out[0] = w;
	out[1] = x;
	out[2] = y;
	out[3] = z;
	return out;
}

export const expi = (t: number): Q => [Math.cos(t), Math.sin(t), 0, 0];

// --- Ideal classes (stylized) ------------------------------------------------------
// A cyclic class group ℤ/h. P_j lies in class g_j; P̄_j in −g_j since P_j·P̄_j = (p).
// I_a = ∏ P_j^{a_j} P̄_j^{k−a_j} then lies in class Σ (2a_j − k) g_j mod h.
export function idealClasses(j: number, k: number, h: number, g: number[]): Int32Array {
	const total = (k + 1) ** j;
	const out = new Int32Array(total);
	for (let t = 0; t < total; t++) {
		let s = 0, x = t;
		for (let i = 0; i < j; i++) {
			s += (2 * (x % (k + 1)) - k) * g[i];
			x = Math.floor(x / (k + 1));
		}
		out[t] = ((s % h) + h) % h;
	}
	return out;
}

// --- The paper's parameters (arXiv:2605.20695, §2) ----------------------------------
// r = 2·3·5·7·11·13·17, v = r/2, x = 18r³/π, k = ⌈x⌉ − 1, u = (k+1)/r², δ = p^{−2k}.
// Checked with BigInt and 80 digits of π: r³ = 133049351085651000,
// x = 762316628416213961.3307, k = 762316628416213961. Then uπ/(36v) = ⌈x⌉/x and
// ε = ln(⌈x⌉/x) / ln(36/δ²) = ln(⌈x⌉/x) / (ln 36 + 4k ln p) = 6.239·10⁻³⁸ at p = 101.
export const PAPER = {
	r: 510510,
	r3: '133049351085651000',
	x: '762316628416213961.33',
	k: '762316628416213961',
	margin: 8.780132e-19, // ln(⌈x⌉/x) = (1 − {x})/x
	eps: (p: number): number => 8.780132e-19 / (Math.log(36) + 4 * 762316628416213961 * Math.log(p)),
};
