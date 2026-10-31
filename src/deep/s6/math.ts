// The algebra behind the S⁶ deep dive (no DOM): the Cayley–Dickson ladder and
// the properties it loses, the octonions from the Fano plane, the derivation
// algebra (G₂ has dimension 14), the almost complex structure J_x(v) = x × v
// on S⁶ ⊂ Im 𝕆 and its Nijenhuis tensor, and the characteristic-class sieve
// that leaves S² and S⁶ as the only almost complex spheres.

export type Vec = number[];

export const dot = (a: Vec, b: Vec): number => a.reduce((s, x, i) => s + x * b[i], 0);
export const add = (a: Vec, b: Vec): Vec => a.map((x, i) => x + b[i]);
export const sub = (a: Vec, b: Vec): Vec => a.map((x, i) => x - b[i]);
export const scale = (c: number, a: Vec): Vec => a.map((x) => c * x);
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));

// --- Cayley–Dickson ------------------------------------------------------------------

// Conjugate: negate every coordinate except the real one
export const cdConj = (x: Vec): Vec => x.map((t, i) => (i ? -t : t));

// (a, b)(c, d) = (ac − d̄ b, d a + b c̄) on vectors of length 2^k
export function cdMul(x: Vec, y: Vec): Vec {
	const n = x.length;
	if (n === 1) return [x[0] * y[0]];
	const h = n / 2;
	const a = x.slice(0, h), b = x.slice(h), c = y.slice(0, h), d = y.slice(h);
	return [...sub(cdMul(a, c), cdMul(cdConj(d), b)), ...add(cdMul(d, a), cdMul(b, cdConj(c)))];
}

export const CD_NAMES = ['ℝ', 'ℂ', 'ℍ', '𝕆', '𝕊'];

export interface CdReport {
	dim: number;
	name: string;
	trials: number;
	ordered: boolean; // only ℝ: real and ordered
	commutative: number; // failures of xy = yx
	associative: number; // failures of (xy)z = x(yz)
	alternative: number; // failures of x(xy) = (xx)y
	composition: number; // failures of |xy|² = |x|²|y|²
	zeroDivisor?: [Vec, Vec]; // a pair with xy = 0, for the sedenions
}

// Random integer vectors keep everything exact: products of small integers
// stay far below 2^53, so a failure is a genuine failure
export function cdReport(k: number, trials = 300, seed = 7): CdReport {
	const n = 2 ** k;
	let s = seed;
	const rnd = (): number => {
		s = (s * 1103515245 + 12345) % 2147483648;
		return Math.floor((s / 2147483648) * 7) - 3;
	};
	const v = (): Vec => Array.from({ length: n }, rnd);
	const neq = (a: Vec, b: Vec): boolean => a.some((x, i) => x !== b[i]);
	const r: CdReport = { dim: n, name: CD_NAMES[k], trials, ordered: k === 0, commutative: 0, associative: 0, alternative: 0, composition: 0 };
	for (let t = 0; t < trials; t++) {
		const x = v(), y = v(), z = v();
		if (neq(cdMul(x, y), cdMul(y, x))) r.commutative++;
		if (neq(cdMul(cdMul(x, y), z), cdMul(x, cdMul(y, z)))) r.associative++;
		if (neq(cdMul(x, cdMul(x, y)), cdMul(cdMul(x, x), y))) r.alternative++;
		const xy = cdMul(x, y);
		if (dot(xy, xy) !== dot(x, x) * dot(y, y)) r.composition++;
	}
	if (n === 16) r.zeroDivisor = sedenionZeroDivisor();
	return r;
}

// (e₃ + e₁₀)(e₆ − e₁₅) = 0 in the sedenions (Cayley–Dickson indexing)
export function sedenionZeroDivisor(): [Vec, Vec] {
	const e = (i: number): Vec => Array.from({ length: 16 }, (_, j) => (j === i ? 1 : 0));
	for (let a = 1; a < 16; a++)
		for (let b = a + 1; b < 16; b++)
			for (let c = 1; c < 16; c++)
				for (let d = c + 1; d < 16; d++)
					for (const sb of [1, -1])
						for (const sd of [1, -1]) {
							const x = add(e(a), scale(sb, e(b))), y = add(e(c), scale(sd, e(d)));
							if (cdMul(x, y).every((t) => t === 0)) return [x, y];
						}
	throw new Error('no zero divisor found');
}

// --- Octonions from the Fano plane ----------------------------------------------------

// Lines of the Fano plane, each cyclically ordered: e_i e_j = e_k along a line,
// e_j e_i = −e_k. This is the triple rule e_i e_{i+1} = e_{i+3} (mod 7).
export const FANO: [number, number, number][] = [
	[1, 2, 4], [2, 3, 5], [3, 4, 6], [4, 5, 7], [5, 6, 1], [6, 7, 2], [7, 1, 3],
];

// Product of basis units: [sign, index], index 0 the real unit
export function unitMul(i: number, j: number): [number, number] {
	if (i === 0) return [1, j];
	if (j === 0) return [1, i];
	if (i === j) return [-1, 0];
	for (const [a, b, c] of FANO) {
		const t = [a, b, c];
		const p = t.indexOf(i), q = t.indexOf(j);
		if (p >= 0 && q >= 0) {
			const r = t[3 - p - q];
			return [(q - p + 3) % 3 === 1 ? 1 : -1, r];
		}
	}
	throw new Error(`no line through ${i}, ${j}`);
}

export function octMul(x: Vec, y: Vec): Vec {
	const out = new Array<number>(8).fill(0);
	for (let i = 0; i < 8; i++) {
		if (!x[i]) continue;
		for (let j = 0; j < 8; j++) {
			if (!y[j]) continue;
			const [s, k] = unitMul(i, j);
			out[k] += s * x[i] * y[j];
		}
	}
	return out;
}

// Cross product on R⁷ = Im 𝕆: x × y = Im(xy) for imaginary x, y (7-vectors)
export function cross7(x: Vec, y: Vec): Vec {
	return octMul([0, ...x], [0, ...y]).slice(1);
}

// Cross product on R³ = Im ℍ, for comparison
export const cross3 = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// --- Derivations: the Lie algebra of the automorphism group ---------------------------

// Rank of an integer matrix by fraction-free (Bareiss) elimination in BigInt
export function rank(rows: number[][]): number {
	const M = rows.map((r) => r.map(BigInt));
	const m = M.length, n = M[0]?.length ?? 0;
	let r = 0;
	let prev = 1n;
	for (let c = 0; c < n && r < m; c++) {
		let p = r;
		while (p < m && M[p][c] === 0n) p++;
		if (p === m) continue;
		[M[r], M[p]] = [M[p], M[r]];
		for (let i = r + 1; i < m; i++) {
			for (let j = c + 1; j < n; j++) M[i][j] = (M[r][c] * M[i][j] - M[i][c] * M[r][j]) / prev;
			M[i][c] = 0n;
		}
		prev = M[r][c];
		r++;
	}
	return r;
}

// Dimension of the space of derivations D (D(xy) = D(x)y + xD(y)) of the
// algebra spanned by 1, e₁, …, e_n with product unit(i, j); D(1) = 0 and D
// is an n × n matrix on the imaginary units
export function derivationDimension(n: number, unit: (i: number, j: number) => [number, number]): number {
	const rows: number[][] = [];
	const idx = (r: number, c: number): number => (r - 1) * n + (c - 1); // D e_c has component r
	for (let i = 1; i <= n; i++)
		for (let j = 1; j <= n; j++) {
			// Component t of D(e_i e_j) − D(e_i) e_j − e_i D(e_j)
			for (let t = 0; t <= n; t++) {
				const row = new Array<number>(n * n).fill(0);
				const [s, k] = unit(i, j);
				if (k > 0 && t > 0) row[idx(t, k)] += s;
				for (let r = 1; r <= n; r++) {
					const [s1, k1] = unit(r, j);
					if (k1 === t) row[idx(r, i)] -= s1;
					const [s2, k2] = unit(i, r);
					if (k2 === t) row[idx(r, j)] -= s2;
				}
				if (row.some((x) => x)) rows.push(row);
			}
		}
	return n * n - rank(rows);
}

// Quaternion units for comparison: i j = k cyclically
export function quatUnit(i: number, j: number): [number, number] {
	if (i === 0) return [1, j];
	if (j === 0) return [1, i];
	if (i === j) return [-1, 0];
	const k = 6 - i - j;
	return [(j - i + 3) % 3 === 1 ? 1 : -1, k];
}

// --- The almost complex structure and its Nijenhuis tensor ----------------------------

export interface Sphere {
	dim: number; // ambient dimension: 3 (S² ⊂ Im ℍ) or 7 (S⁶ ⊂ Im 𝕆)
	cross: (a: Vec, b: Vec) => Vec;
}

export const S2: Sphere = { dim: 3, cross: cross3 };
export const S6: Sphere = { dim: 7, cross: cross7 };

// Tangent projection at x on the unit sphere
export const proj = (x: Vec, v: Vec): Vec => sub(v, scale(dot(x, v), x));
// J_x(v) = x × v; for tangent v this is tangent, and J² = −1
export const J = (S: Sphere, x: Vec, v: Vec): Vec => S.cross(x, v);

// (∇_X J)Y = P(X × Y) for the round metric: the ambient derivative of
// x ↦ x × Y in direction X is X × Y, and the normal parts cancel
export const nablaJ = (S: Sphere, x: Vec, X: Vec, Y: Vec): Vec => proj(x, S.cross(X, Y));

// N(X, Y) = (∇_{JX}J)Y − (∇_{JY}J)X + J(∇_Y J)X − J(∇_X J)Y
export function nijenhuis(S: Sphere, x: Vec, X: Vec, Y: Vec): Vec {
	const JX = J(S, x, X), JY = J(S, x, Y);
	return add(sub(nablaJ(S, x, JX, Y), nablaJ(S, x, JY, X)), sub(J(S, x, nablaJ(S, x, Y, X)), J(S, x, nablaJ(S, x, X, Y))));
}

// The same tensor from its definition, [JX, JY] − J[JX, Y] − J[X, JY] − [X, Y],
// with X, Y extended to the vector fields P(a), P(b) and Lie brackets of
// tangent fields taken as ambient derivatives by central differences. Used by
// the tests to check the formula above.
export function nijenhuisByBrackets(S: Sphere, x: Vec, a: Vec, b: Vec, h = 1e-5): Vec {
	const unit = (p: Vec): Vec => scale(1 / norm(p), p);
	type Field = (p: Vec) => Vec; // defined near the sphere, tangent on it
	const A: Field = (p) => proj(unit(p), a);
	const B: Field = (p) => proj(unit(p), b);
	const Jf = (F: Field): Field => (p) => S.cross(unit(p), F(p));
	const deriv = (F: Field, p: Vec, v: Vec): Vec => scale(1 / (2 * h), sub(F(add(p, scale(h, v))), F(sub(p, scale(h, v)))));
	const bracket = (F: Field, G: Field): Field => (p) => sub(deriv(G, p, F(p)), deriv(F, p, G(p)));
	const JA = Jf(A), JB = Jf(B);
	const t1 = bracket(JA, JB)(x);
	const t2 = S.cross(x, bracket(JA, B)(x));
	const t3 = S.cross(x, bracket(A, JB)(x));
	const t4 = bracket(A, B)(x);
	return proj(x, sub(sub(sub(t1, t2), t3), t4));
}

// A random point of the unit sphere and an orthonormal tangent basis adapted
// to J: e₁, Je₁, e₂, Je₂, …
export function adaptedBasis(S: Sphere, x: Vec, seed = 1): Vec[] {
	let s = seed;
	const rnd = (): number => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
	const basis: Vec[] = [];
	while (basis.length < S.dim - 1) {
		let v = proj(x, Array.from({ length: S.dim }, rnd));
		for (const b of basis) v = sub(v, scale(dot(v, b), b));
		const n = norm(v);
		if (n < 1e-6) continue;
		v = scale(1 / n, v);
		basis.push(v, J(S, x, v));
	}
	return basis;
}

export function randomPoint(dim: number, seed: number): Vec {
	let s = seed;
	const rnd = (): number => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1;
	const v = Array.from({ length: dim }, rnd);
	return scale(1 / norm(v), v);
}

// --- Which spheres can be almost complex ----------------------------------------------

export interface SphereTest {
	n: number;
	even: boolean; // an almost complex manifold has even dimension
	divisible: boolean; // c_k[S^{2k}] = χ = 2 must be divisible by (k − 1)! (Borel–Serre)
	fourCheck: boolean; // n = 4: c₁² = 2χ + 3σ fails since c₁ = 0, χ = 2, σ = 0
	survives: boolean;
}

export function sphereSieve(maxN = 16): SphereTest[] {
	const fact = (m: number): number => (m <= 1 ? 1 : m * fact(m - 1));
	return Array.from({ length: maxN }, (_, i) => {
		const n = i + 1;
		const even = n % 2 === 0;
		const k = n / 2;
		const divisible = even && 2 % fact(k - 1) === 0;
		const fourCheck = n !== 4; // 0 = c₁² ≠ 2·2 + 3·0 = 4
		return { n, even, divisible, fourCheck, survives: even && divisible && fourCheck };
	});
}
