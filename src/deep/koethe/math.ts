// Exact arithmetic for the Köthe deep dive: integer vectors in ℚ³, a toy
// schedule of weights for the shifts a₀, a₁, a₂, polynomials in t with
// bigint coefficients, and the domino tilings behind the powers of H

export type V3 = [number, number, number];

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const primitive = (w: V3): V3 => {
	const g = gcd(gcd(w[0], w[1]), w[2]) || 1;
	return w.map((x) => x / g + 0) as V3; // + 0 turns −0 into 0
};

// --- The toy schedule --------------------------------------------------------------
// Linear elements x = c₀a₀ + c₁a₁ + c₂a₂ (c ∈ ℚ³) are weighted shifts with
// weights ⟨c, v_n⟩. Listing targets c₀, c₁, … and choosing v_n ⊥ c_s where
// s = number of trailing zero bits of n, target s gets a zero weight every
// 2^(s+1) steps, so its element x satisfies x^(2^(s+1)) = 0. Target 0 is a₀,
// zero at every odd n, so a₀² = 0. This handles linear elements only.

export interface Target {
	c: V3;
	name: string;
}

export const TARGETS: Target[] = [
	{ c: [1, 0, 0], name: 'a₀' },
	{ c: [0, 1, 0], name: 'a₁' },
	{ c: [1, 1, 1], name: 'a₀ + a₁ + a₂' },
	{ c: [0, 0, 1], name: 'a₂' },
	{ c: [1, -1, 1], name: 'a₀ − a₁ + a₂' },
	{ c: [1, 2, 4], name: 'a₀ + 2a₁ + 4a₂' },
	{ c: [0, 1, -1], name: 'a₁ − a₂' },
	{ c: [1, 3, 9], name: 'a₀ + 3a₁ + 9a₂' },
	{ c: [1, -2, 4], name: 'a₀ − 2a₁ + 4a₂' },
	{ c: [1, 1, 0], name: 'a₀ + a₁' },
	{ c: [1, 0, 1], name: 'a₀ + a₂' },
	{ c: [1, -3, 9], name: 'a₀ − 3a₁ + 9a₂' },
];

// Number of trailing zero bits of n ≥ 1
export const slot = (n: number): number => {
	let s = 0;
	while (n % 2 === 0) {
		n /= 2;
		s++;
	}
	return s;
};

// v_n = c_slot(n) × u for a rotating helper u, made primitive: nonzero and ⊥ c
const U: V3[] = [[-1, -3, -2], [1, -3, -2], [-1, 3, -2], [-2, -1, 3], [3, 2, -3]]; // chosen to avoid accidental zeros
const cache = new Map<number, V3>();
export function v(n: number): V3 {
	let w = cache.get(n);
	if (w) return w;
	const c = TARGETS[Math.min(slot(n), TARGETS.length - 1)].c;
	for (let i = 0; i < U.length; i++) {
		w = cross(c, U[(n + i) % U.length]);
		if (w.some((x) => x !== 0)) break;
	}
	w = primitive(w!);
	cache.set(n, w);
	return w;
}

// Entry (n, n + k) of the word a_{i₁}⋯a_{i_k}: v_n(i₁)·v_{n+1}(i₂)⋯
export function wordEntry(word: number[], n: number): bigint {
	let p = 1n;
	for (let j = 0; j < word.length; j++) p *= BigInt(v(n + j)[word[j]]);
	return p;
}

// --- Polynomials in t (coefficients low → high) -------------------------------------

export type Poly = bigint[];

export const polyMul = (p: Poly, q: Poly): Poly => {
	const r: Poly = Array.from({ length: p.length + q.length - 1 }, () => 0n);
	for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) r[i + j] += p[i] * q[j];
	return r;
};

export const degree = (p: Poly): number => {
	for (let i = p.length - 1; i >= 0; i--) if (p[i] !== 0n) return i;
	return -1;
};

// p_n(t) = ⟨(1, t, t²), v_n⟩, the weight of f = a₀ + t a₁ + t² a₂ at step n
export const pn = (n: number): Poly => v(n).map(BigInt);

export function polyStr(p: Poly, x = 't'): string {
	const sup = (k: number): string => (k === 1 ? '' : String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]));
	const terms: string[] = [];
	for (let i = degree(p); i >= 0; i--) {
		const c = p[i];
		if (c === 0n) continue;
		const a = c < 0n ? -c : c;
		const body = i === 0 ? String(a) : `${a === 1n ? '' : a}${x}${sup(i)}`;
		terms.push(`${terms.length ? (c < 0n ? ' − ' : ' + ') : c < 0n ? '−' : ''}${body}`);
	}
	return terms.join('') || '0';
}

// Compact display of a big integer
export function bigStr(x: bigint): string {
	const s = (x < 0n ? -x : x).toString();
	const sign = x < 0n ? '−' : '';
	return s.length <= 7 ? sign + s : `${sign}${s[0]}.${s.slice(1, 3)}e${s.length - 1}`;
}

// --- Tilings and Fibonacci ------------------------------------------------------------

// Tilings of a 1 × n strip by squares (b) and dominoes (c), read left to right.
// (Hⁿ)₁₁ for H = [[b, c], [1, 0]] is the sum of these words: P_n = b P_{n−1} + c P_{n−2}
export function tilings(n: number): string[] {
	if (n < 0) return [];
	if (n === 0) return [''];
	return [...tilings(n - 1).map((w) => 'b' + w), ...tilings(n - 2).map((w) => 'c' + w)];
}

export const fib = (n: number): number => {
	let a = 0, b = 1;
	for (let i = 0; i < n; i++) [a, b] = [b, a + b];
	return a;
};
