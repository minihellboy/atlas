// Exact arithmetic on elliptic curves over Q, and on their reductions mod p,
// for the elliptic-curve deep dive. No DOM: everything here is tested in
// tests/elliptic.test.cjs.
//
//   rationals      BigInt fractions, always reduced with positive denominator
//   curves         general Weierstrass y² + a1xy + a3y = x³ + a2x² + a4x + a6
//   group law      chord and tangent, exact; multiples, orders, heights
//   mod p          point counts N_p = p + 1 − a_p (naive and baby-step giant-step),
//                  the group E(F_p) and its multiples
//   independence   2-descent quadratic characters at good primes: an exact
//                  certificate that given rational points are independent
//   2-descent      the 2-Selmer group of a curve with full rational 2-torsion,
//                  with exact local images at 2, at the odd bad primes and at ∞
//   Mestre–Nagao   partial sums of a_p log p / p

// --- Rationals ---------------------------------------------------------------

export interface Q {
	n: bigint;
	d: bigint;
}

const babs = (a: bigint): bigint => (a < 0n ? -a : a);

export function gcd(a: bigint, b: bigint): bigint {
	a = babs(a);
	b = babs(b);
	while (b) [a, b] = [b, a % b];
	return a;
}

export function q(n: bigint | number, d: bigint | number = 1n): Q {
	let N = BigInt(n), D = BigInt(d);
	if (D === 0n) throw new Error('zero denominator');
	if (D < 0n) {
		N = -N;
		D = -D;
	}
	const g = gcd(N, D);
	return g > 1n ? { n: N / g, d: D / g } : { n: N, d: D };
}

// "123", "-45/7"
export function parseQ(s: string): Q {
	const [a, b] = s.trim().split('/');
	return q(BigInt(a), b === undefined ? 1n : BigInt(b));
}

export const ZERO = q(0);
export const ONE = q(1);
export const qadd = (a: Q, b: Q): Q => (a.d === b.d ? q(a.n + b.n, a.d) : q(a.n * b.d + b.n * a.d, a.d * b.d));
export const qsub = (a: Q, b: Q): Q => (a.d === b.d ? q(a.n - b.n, a.d) : q(a.n * b.d - b.n * a.d, a.d * b.d));
export const qmul = (a: Q, b: Q): Q => q(a.n * b.n, a.d * b.d);
export const qneg = (a: Q): Q => ({ n: -a.n, d: a.d });
export const qeq = (a: Q, b: Q): boolean => a.n === b.n && a.d === b.d;
export const qzero = (a: Q): boolean => a.n === 0n;
export const qint = (a: Q): boolean => a.d === 1n;
export function qdiv(a: Q, b: Q): Q {
	if (b.n === 0n) throw new Error('division by zero');
	return q(a.n * b.d, a.d * b.n);
}
export const qpow = (a: Q, k: number): Q => {
	let r = ONE;
	for (let i = 0; i < k; i++) r = qmul(r, a);
	return r;
};
export const qstr = (a: Q): string => (a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`);

// Natural log of |n| for a BigInt of any size, to double precision
export function logAbs(n: bigint): number {
	n = babs(n);
	if (n === 0n) return -Infinity;
	const bits = n.toString(16).length * 4;
	if (bits <= 52) return Math.log(Number(n));
	const shift = BigInt(bits - 52);
	return Math.log(Number(n >> shift)) + Number(shift) * Math.LN2;
}

export const qnum = (a: Q): number => (a.n === 0n ? 0 : Math.sign(Number(a.n > 0n ? 1 : -1)) * Math.exp(logAbs(a.n) - logAbs(a.d)));

// Logarithmic height of a rational number: log max(|n|, |d|)
export const qheight = (a: Q): number => Math.max(logAbs(a.n), logAbs(a.d), 0);

export const digits = (n: bigint): number => babs(n).toString().length;

export function isqrt(n: bigint): bigint {
	if (n < 0n) throw new Error('negative');
	if (n < 2n) return n;
	if (n < 2n ** 52n) {
		let x = BigInt(Math.floor(Math.sqrt(Number(n))));
		while (x * x > n) x--;
		while ((x + 1n) * (x + 1n) <= n) x++;
		return x;
	}
	// Newton from above: start at a power of 2 that is at least √n
	let x = 1n << BigInt(Math.ceil((n.toString(16).length * 4) / 2) + 1);
	for (;;) {
		const y = (x + n / x) >> 1n;
		if (y >= x) return x;
		x = y;
	}
}

export const isSquare = (n: bigint): boolean => n >= 0n && isqrt(n) ** 2n === n;
export const qIsSquare = (a: Q): boolean => isSquare(a.n) && isSquare(a.d);

// --- Curves and the group law ------------------------------------------------

export interface Curve {
	a1: Q;
	a2: Q;
	a3: Q;
	a4: Q;
	a6: Q;
}

export type Point = { x: Q; y: Q } | null; // null is the point at infinity O

export function curve(a: (bigint | number | string | Q)[]): Curve {
	const v = a.map((c) => (typeof c === 'object' ? c : typeof c === 'string' ? parseQ(c) : q(c)));
	const [a1, a2, a3, a4, a6] = v.length === 2 ? [ZERO, ZERO, ZERO, v[0], v[1]] : v;
	return { a1, a2, a3, a4, a6 };
}

export const pt = (x: Q | number | string | bigint, y: Q | number | string | bigint): Point => ({
	x: typeof x === 'object' ? x : typeof x === 'string' ? parseQ(x) : q(x),
	y: typeof y === 'object' ? y : typeof y === 'string' ? parseQ(y) : q(y),
});

export interface Invariants {
	b2: Q;
	b4: Q;
	b6: Q;
	b8: Q;
	c4: Q;
	c6: Q;
	disc: Q;
}

export function invariants(E: Curve): Invariants {
	const { a1, a2, a3, a4, a6 } = E;
	const b2 = qadd(qmul(a1, a1), qmul(q(4), a2));
	const b4 = qadd(qmul(q(2), a4), qmul(a1, a3));
	const b6 = qadd(qmul(a3, a3), qmul(q(4), a6));
	const b8 = qsub(qadd(qsub(qadd(qmul(qmul(a1, a1), a6), qmul(qmul(q(4), a2), a6)), qmul(qmul(a1, a3), a4)), qmul(qmul(a2, a3), a3)), qmul(a4, a4));
	const c4 = qsub(qmul(b2, b2), qmul(q(24), b4));
	const c6 = qsub(qadd(qneg(qmul(qmul(b2, b2), b2)), qmul(qmul(q(36), b2), b4)), qmul(q(216), b6));
	const disc = qsub(qadd(qsub(qneg(qmul(qmul(b2, b2), b8)), qmul(q(8), qpow(b4, 3))), qmul(q(-27), qmul(b6, b6))), qmul(q(-9), qmul(qmul(b2, b4), b6)));
	return { b2, b4, b6, b8, c4, c6, disc };
}

export function onCurve(E: Curve, P: Point): boolean {
	if (!P) return true;
	const { x, y } = P;
	const lhs = qadd(qadd(qmul(y, y), qmul(qmul(E.a1, x), y)), qmul(E.a3, y));
	const rhs = qadd(qadd(qadd(qmul(qmul(x, x), x), qmul(E.a2, qmul(x, x))), qmul(E.a4, x)), E.a6);
	return qeq(lhs, rhs);
}

export const ptEq = (P: Point, Q: Point): boolean => (!P || !Q ? P === Q : qeq(P.x, Q.x) && qeq(P.y, Q.y));

export function neg(E: Curve, P: Point): Point {
	if (!P) return null;
	return { x: P.x, y: qsub(qsub(qneg(P.y), qmul(E.a1, P.x)), E.a3) };
}

// The line through P and Q (the tangent if P = Q): slope λ and intercept ν,
// or null when it is vertical (P + Q = O)
export function line(E: Curve, P: { x: Q; y: Q }, Q2: { x: Q; y: Q }): { lambda: Q; nu: Q } | null {
	const { a1, a2, a3, a4, a6 } = E;
	if (qeq(P.x, Q2.x)) {
		const den = qadd(qadd(qadd(P.y, Q2.y), qmul(a1, Q2.x)), a3);
		if (qzero(den)) return null;
		const x = P.x, y = P.y;
		const lambda = qdiv(qsub(qadd(qadd(qmul(q(3), qmul(x, x)), qmul(qmul(q(2), a2), x)), a4), qmul(a1, y)), den);
		const nu = qdiv(qsub(qadd(qadd(qneg(qmul(qmul(x, x), x)), qmul(a4, x)), qmul(q(2), a6)), qmul(a3, y)), den);
		return { lambda, nu };
	}
	const dx = qsub(Q2.x, P.x);
	return { lambda: qdiv(qsub(Q2.y, P.y), dx), nu: qdiv(qsub(qmul(P.y, Q2.x), qmul(Q2.y, P.x)), dx) };
}

export function add(E: Curve, P: Point, Q2: Point): Point {
	if (!P) return Q2;
	if (!Q2) return P;
	const l = line(E, P, Q2);
	if (!l) return null;
	const x3 = qsub(qsub(qsub(qadd(qmul(l.lambda, l.lambda), qmul(E.a1, l.lambda)), E.a2), P.x), Q2.x);
	const y3 = qsub(qsub(qneg(qmul(qadd(l.lambda, E.a1), x3)), l.nu), E.a3);
	return { x: x3, y: y3 };
}

export const sub = (E: Curve, P: Point, Q2: Point): Point => add(E, P, neg(E, Q2));

export function mul(E: Curve, n: number | bigint, P: Point): Point {
	let k = BigInt(n);
	if (k < 0n) {
		k = -k;
		P = neg(E, P);
	}
	let R: Point = null;
	let A = P;
	while (k > 0n) {
		if (k & 1n) R = add(E, R, A);
		k >>= 1n;
		if (k) A = add(E, A, A);
	}
	return R;
}

// Smallest n ≤ max with nP = O, or 0 if there is none (by Mazur, a rational
// torsion point has order at most 12)
export function order(E: Curve, P: Point, max = 12): number {
	let R = P;
	for (let n = 1; n <= max; n++) {
		if (!R) return n;
		R = add(E, R, P);
	}
	return 0;
}

// The multiples P, 2P, …, nP
export function multiples(E: Curve, P: Point, n: number): Point[] {
	const out: Point[] = [];
	let R: Point = null;
	for (let k = 1; k <= n; k++) {
		R = add(E, R, P);
		out.push(R);
	}
	return out;
}

// Short model Y² = X³ + AX + B, X = 36x + 3b2, Y = 108(2y + a1x + a3),
// A = −27c4, B = −54c6 (an isomorphism over any field of characteristic ≠ 2, 3)
export function shortModel(E: Curve): { A: Q; B: Q; map: (P: Point) => Point } {
	const { b2, c4, c6 } = invariants(E);
	return {
		A: qmul(q(-27), c4),
		B: qmul(q(-54), c6),
		map: (P) => (P ? { x: qadd(qmul(q(36), P.x), qmul(q(3), b2)), y: qmul(q(108), qadd(qadd(qmul(q(2), P.y), qmul(E.a1, P.x)), E.a3)) } : null),
	};
}

// An integral short model y² = x³ + Ax + B, scaled by u (x ↦ u²x, y ↦ u³y)
// and then made as small as trial division up to 1000 allows (removing p
// when p⁴ | A and p⁶ | B), as Nagell–Lutz needs
export function integralShort(E: Curve): { A: bigint; B: bigint; map: (P: Point) => Point } {
	const s = shortModel(E);
	let u = s.A.d * s.B.d; // A·u⁴ and B·u⁶ are integers
	let uNum = u, uDen = 1n;
	let A = (s.A.n * u ** 4n) / s.A.d, B = (s.B.n * u ** 6n) / s.B.d;
	for (let p = 2n; p < 1000n; p++) {
		while (A % p ** 4n === 0n && B % p ** 6n === 0n && (A !== 0n || B !== 0n)) {
			A /= p ** 4n;
			B /= p ** 6n;
			uDen *= p;
		}
	}
	const uq = q(uNum, uDen);
	return {
		A,
		B,
		map: (P) => {
			const Q2 = s.map(P);
			return Q2 ? { x: qmul(Q2.x, qmul(uq, uq)), y: qmul(Q2.y, qpow(uq, 3)) } : null;
		},
	};
}

// u² if E′ ≅ E over Q (c4′ = u⁴c4, c6′ = u⁶c6), else null; needs c4·c6 ≠ 0
export function isomorphic(E: Curve, F: Curve): Q | null {
	const a = invariants(E), b = invariants(F);
	if (qzero(a.c4) || qzero(a.c6) || qzero(b.c4) || qzero(b.c6)) return null;
	const u2 = qdiv(qmul(b.c6, a.c4), qmul(a.c6, b.c4));
	return qeq(b.c4, qmul(qmul(u2, u2), a.c4)) && qeq(b.c6, qmul(qpow(u2, 3), a.c6)) && qIsSquare(u2) ? u2 : null;
}

// Evaluate an integer polynomial (coefficients from the constant term up) at a rational
export const polyAt = (c: (number | bigint)[], t: Q): Q => c.reduceRight<Q>((acc, ci) => qadd(qmul(acc, t), q(BigInt(ci))), ZERO);

// The curve y² + s(Lx + B)y = x(x + D)(x + E) with B = pE + qD + pq(L − p − q)
// for s = +1, or y² − (Lx + B)y = … with B = pq(L + p + q) − pE − qD for s = −1:
// the shape of the rank-16 and rank-17 K3 fibrations whose specialisations
// gave the 2026 records (formulas as posted with the leaderboard curves)
export interface Family {
	s: 1 | -1;
	T: [number, number];
	L: number[];
	p: number[];
	q: number[];
	D: number[]; // including any constant factor
	E: number[];
}

export function familyCurve(f: Family): Curve {
	const T = q(f.T[0], f.T[1]);
	const [L, p, qq, D, E] = [f.L, f.p, f.q, f.D, f.E].map((c) => polyAt(c, T));
	const B =
		f.s === 1
			? qadd(qadd(qmul(p, E), qmul(qq, D)), qmul(qmul(p, qq), qsub(qsub(L, p), qq)))
			: qsub(qsub(qmul(qmul(p, qq), qadd(qadd(L, p), qq)), qmul(p, E)), qmul(qq, D));
	const s = q(f.s);
	return { a1: qmul(s, L), a2: qadd(D, E), a3: qmul(s, B), a4: qmul(D, E), a6: ZERO };
}

// --- Torsion -----------------------------------------------------------------

// Tate normal form E(b, c): y² + (1 − c)xy − by = x³ − bx², with (0, 0) on it
export const tateNormal = (b: Q, c: Q): Curve => ({ a1: qsub(ONE, c), a2: qneg(b), a3: qneg(b), a4: ZERO, a6: ZERO });

// One curve for each of Mazur's fifteen torsion groups. Z/N for 4 ≤ N ≤ 12 and
// Z/2 × Z/2N for N = 2, 3, 4 use Kubert's Tate normal forms (P = (0, 0) of order
// N), with parameters chosen to keep the numbers small; the rest are short
// models. `gens` generate the group: one point of order N, and for the
// product groups a 2-torsion point outside ⟨P⟩.
export interface MazurExample {
	group: string;
	order: number; // group order
	E: Curve;
	label: string; // how the curve is written in the figure
	gens: Point[];
}

export function mazurExamples(): MazurExample[] {
	const T = (b: Q, c: Q, label: string, group: string, n: number, extra?: (E: Curve) => Point): MazurExample => {
		const E = tateNormal(b, c);
		const gens: Point[] = [pt(0, 0)];
		if (extra) gens.push(extra(E));
		return { group, order: extra ? 2 * n : n, E, label, gens };
	};
	// a rational 2-torsion point other than those in ⟨P⟩, from the integer roots of
	// the integral short model (exact), mapped back
	const twoTorsionOff = (E: Curve): Point => {
		const P = pt(0, 0);
		const n = order(E, P);
		const half = mul(E, n / 2, P);
		for (const x of twoTorsionX(E)) {
			const y = qdiv(qneg(qadd(qmul(E.a1, x), E.a3)), q(2));
			const R = { x, y };
			if (onCurve(E, R) && !ptEq(R, half)) return R;
		}
		throw new Error('no second 2-torsion point');
	};
	return [
		{ group: 'trivial', order: 1, E: curve([0, -2]), label: 'y² = x³ − 2', gens: [] },
		{ group: 'Z/2', order: 2, E: curve([2, 0]), label: 'y² = x³ + 2x', gens: [pt(0, 0)] },
		{ group: 'Z/3', order: 3, E: curve([0, 4]), label: 'y² = x³ + 4', gens: [pt(0, 2)] },
		T(q(2), ZERO, 'b = 2, c = 0', 'Z/4', 4),
		T(q(2), q(2), 'b = c = 2', 'Z/5', 5),
		T(q(6), q(2), 'b = 6, c = 2', 'Z/6', 6),
		T(q(4), q(2), 'b = 4, c = 2', 'Z/7', 7),
		T(q(3), q(3, 2), 'b = 3, c = 3/2', 'Z/8', 8),
		T(q(12), q(4), 'b = 12, c = 4', 'Z/9', 9),
		T(q(24), q(6), 'b = 24, c = 6', 'Z/10', 10),
		T(q(702520, 6561), q(10808, 729), 'b = 702520/6561, c = 10808/729', 'Z/12', 12),
		{ group: 'Z/2 × Z/2', order: 4, E: curve([-1, 0]), label: 'y² = x³ − x', gens: [pt(1, 0), pt(-1, 0)] },
		T(q(3), ZERO, 'b = 3, c = 0', 'Z/2 × Z/4', 4, twoTorsionOff),
		T(q(18, 49), q(2, 7), 'b = 18/49, c = 2/7', 'Z/2 × Z/6', 6, twoTorsionOff),
		T(q(10), q(10, 3), 'b = 10, c = 10/3', 'Z/2 × Z/8', 8, twoTorsionOff),
	];
}

// x-coordinates of the rational 2-torsion points (2y + a1x + a3 = 0), the
// rational roots of g(x) = 4x³ + b2x² + 2b4x + b6: real roots in floating
// point, rationals recovered by continued fractions, only exact roots kept.
// Meant for curves with small coefficients (the torsion examples).
export function twoTorsionX(E: Curve): Q[] {
	const { b2, b4, b6 } = invariants(E);
	const g = (x: Q): Q => qadd(qadd(qadd(qmul(q(4), qpow(x, 3)), qmul(b2, qmul(x, x))), qmul(qmul(q(2), b4), x)), b6);
	// x = t + s with s = −b2/12 turns g/4 into t³ + Pt + R
	const B2 = qnum(b2), B4 = qnum(b4), B6 = qnum(b6);
	const s = -B2 / 12;
	const P = B4 / 2 - (B2 * B2) / 48;
	const R = B6 / 4 + (B4 * s) / 2 + (B2 * s * s) / 4 + s * s * s;
	const out: Q[] = [];
	for (const t of realRootsR(P, R)) {
		let [h0, h1, k0, k1] = [0, 1, 1, 0];
		let v = t + s;
		for (let i = 0; i < 30; i++) {
			const a = Math.floor(v);
			[h0, h1] = [h1, a * h1 + h0];
			[k0, k1] = [k1, a * k1 + k0];
			if (k1 > 1e9) break;
			const x = q(h1, k1);
			if (qzero(g(x))) {
				if (!out.some((y) => qeq(y, x))) out.push(x);
				break;
			}
			if (v === a) break;
			v = 1 / (v - a);
		}
	}
	return out;
}

// Upper bound for #E(Q)_tors: the gcd of N_p over good primes 5 ≤ p ≤ max
// (torsion injects into E(F_p) at good p ≥ 3)
export function torsionBound(E: Curve, max = 200): number {
	const s = shortModel(E), { disc } = invariants(E);
	let g = 0;
	for (const p of primes(max, 5)) {
		if (bmod(disc.n, p) === 0 || bmod(disc.d, p) === 0) continue;
		const Ep = reduceShort(s.A, s.B, p);
		if (Ep) g = gcdNum(g, countNaive(Ep));
	}
	return g;
}

// Nagell–Lutz on an integral short model y² = x³ + Ax + B: a torsion point
// has integer coordinates and y = 0 or y² | 4A³ + 27B²
export function nagellLutz(A: bigint, B: bigint, P: Point): { integral: boolean; divides: boolean } {
	if (!P) return { integral: true, divides: true };
	const D = 4n * A ** 3n + 27n * B ** 2n;
	const integral = qint(P.x) && qint(P.y);
	return { integral, divides: integral && (P.y.n === 0n || D % (P.y.n * P.y.n) === 0n) };
}

// --- Arithmetic mod p (p < 2²⁶ so that products stay exact in doubles) --------

export const mod = (a: number, p: number): number => ((a % p) + p) % p;
export const bmod = (a: bigint, p: number): number => Number(((a % BigInt(p)) + BigInt(p)) % BigInt(p));

export function powmod(b: number, e: number, p: number): number {
	let r = 1;
	b = mod(b, p);
	while (e > 0) {
		if (e & 1) r = (r * b) % p;
		b = (b * b) % p;
		e = Math.floor(e / 2);
	}
	return r;
}

export function invmod(a: number, p: number): number {
	let [r0, r1] = [mod(a, p), p];
	let [s0, s1] = [1, 0];
	while (r1) {
		const t = Math.floor(r0 / r1);
		[r0, r1] = [r1, r0 - t * r1];
		[s0, s1] = [s1, s0 - t * s1];
	}
	if (r0 !== 1) throw new Error('not invertible');
	return mod(s0, p);
}

// Legendre symbol (a/p) for odd prime p: 1, −1, or 0
export function legendre(a: number, p: number): number {
	a = mod(a, p);
	if (a === 0) return 0;
	return powmod(a, (p - 1) / 2, p) === 1 ? 1 : -1;
}

export function sqrtmod(a: number, p: number): number {
	a = mod(a, p);
	if (a === 0) return 0;
	if (p % 4 === 3) return powmod(a, (p + 1) / 4, p);
	// Tonelli–Shanks
	let Qv = p - 1, S = 0;
	while (Qv % 2 === 0) {
		Qv /= 2;
		S++;
	}
	let z = 2;
	while (legendre(z, p) !== -1) z++;
	let M = S, c = powmod(z, Qv, p), t = powmod(a, Qv, p), R = powmod(a, (Qv + 1) / 2, p);
	while (t !== 1) {
		let i = 0, t2 = t;
		while (t2 !== 1) {
			t2 = (t2 * t2) % p;
			i++;
		}
		let b = c;
		for (let j = 0; j < M - i - 1; j++) b = (b * b) % p;
		M = i;
		c = (b * b) % p;
		t = (t * c) % p;
		R = (R * b) % p;
	}
	return R;
}

export function primes(max: number, min = 2): number[] {
	const sieve = new Uint8Array(max + 1);
	const out: number[] = [];
	for (let i = 2; i <= max; i++) {
		if (sieve[i]) continue;
		if (i >= min) out.push(i);
		for (let j = i * i; j <= max; j += i) sieve[j] = 1;
	}
	return out;
}

export function isPrime(n: number): boolean {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
}

// A short curve y² = x³ + ax + b over F_p (p ≥ 5)
export interface CurveP {
	a: number;
	b: number;
	p: number;
}
export type PointP = [number, number] | null;

export function reduceShort(A: Q | bigint, B: Q | bigint, p: number): CurveP | null {
	const r = (v: Q | bigint): number | null => {
		if (typeof v === 'bigint') return bmod(v, p);
		const d = bmod(v.d, p);
		return d === 0 ? null : (bmod(v.n, p) * invmod(d, p)) % p;
	};
	const a = r(A), b = r(B);
	if (a === null || b === null) return null;
	if ((4 * powmod(a, 3, p) + 27 * ((b * b) % p)) % p === 0) return null; // singular
	return { a, b, p };
}

export function reducePoint(P: Point, p: number): PointP {
	if (!P) return null;
	const dx = bmod(P.x.d, p);
	if (dx === 0) return null; // p divides the denominator: P reduces to O
	const dy = bmod(P.y.d, p);
	return [(bmod(P.x.n, p) * invmod(dx, p)) % p, (bmod(P.y.n, p) * invmod(dy, p)) % p];
}

export const onCurveP = (E: CurveP, P: PointP): boolean =>
	!P || mod(P[1] * P[1] - ((((P[0] * P[0]) % E.p) * P[0]) % E.p) - E.a * P[0] - E.b, E.p) === 0;

export function addP(E: CurveP, P: PointP, Q2: PointP): PointP {
	if (!P) return Q2;
	if (!Q2) return P;
	const p = E.p;
	let l: number;
	if (P[0] === Q2[0]) {
		if ((P[1] + Q2[1]) % p === 0) return null;
		l = (((3 * ((P[0] * P[0]) % p) + E.a) % p) * invmod(2 * P[1], p)) % p;
	} else l = (mod(Q2[1] - P[1], p) * invmod(Q2[0] - P[0], p)) % p;
	const x = mod(l * l - P[0] - Q2[0], p);
	return [x, mod(l * (P[0] - x) - P[1], p)];
}

export const negP = (E: CurveP, P: PointP): PointP => (P ? [P[0], mod(-P[1], E.p)] : null);

export function mulP(E: CurveP, n: number, P: PointP): PointP {
	if (n < 0) return mulP(E, -n, negP(E, P));
	let R: PointP = null, A = P;
	while (n > 0) {
		if (n & 1) R = addP(E, R, A);
		n = Math.floor(n / 2);
		if (n) A = addP(E, A, A);
	}
	return R;
}

export function orderP(E: CurveP, P: PointP, N: number): number {
	// The order divides N: strip prime factors while the multiple stays O
	let n = N;
	for (const f of factor(N)) while (n % f === 0 && !mulP(E, n / f, P)) n /= f;
	return n;
}

export function factor(n: number): number[] {
	const out: number[] = [];
	for (let d = 2; d * d <= n; d++) if (n % d === 0) {
		out.push(d);
		while (n % d === 0) n /= d;
	}
	if (n > 1) out.push(n);
	return out;
}

// Every affine point of E(F_p), by Legendre symbols (for drawing, small p)
export function pointsP(E: CurveP): [number, number][] {
	const p = E.p, out: [number, number][] = [];
	const roots = new Map<number, number[]>();
	for (let y = 0; y < p; y++) {
		const s = (y * y) % p;
		roots.set(s, [...(roots.get(s) ?? []), y]);
	}
	for (let x = 0; x < p; x++) {
		const r = (((x * x) % p) * x + E.a * x + E.b) % p;
		for (const y of roots.get(r) ?? []) out.push([x, y]);
	}
	return out;
}

// N_p = #E(F_p) by summing Legendre symbols: O(p), exact
export function countNaive(E: CurveP): number {
	const p = E.p;
	const sq = new Int8Array(p).fill(-1);
	sq[0] = 0;
	for (let y = 1; y < p; y++) sq[(y * y) % p] = 1;
	let s = 0;
	for (let x = 0; x < p; x++) s += sq[(((((x * x) % p) * x) % p) + E.a * x + E.b) % p];
	return p + 1 + s;
}

// N_p by baby-step giant-step in the Hasse interval [p + 1 − 2√p, p + 1 + 2√p]:
// find M with M·P = O for random points P until only one M in the interval is
// a multiple of the lcm of their orders. Falls back to the naive count.
export function countBSGS(E: CurveP, rand: () => number = Math.random): number {
	const p = E.p;
	if (p < 400) return countNaive(E);
	const lo = Math.ceil(p + 1 - 2 * Math.sqrt(p)), hi = Math.floor(p + 1 + 2 * Math.sqrt(p));
	const w = hi - lo, s = Math.ceil(Math.sqrt(w + 1));
	let L = 1;
	for (let tries = 0; tries < 24; tries++) {
		let P: PointP = null;
		while (!P) {
			const x = Math.floor(rand() * p);
			const r = (((((x * x) % p) * x) % p) + E.a * x + E.b) % p;
			if (r !== 0 && legendre(r, p) === 1) P = [x, sqrtmod(r, p)];
		}
		// Baby steps j·P, j = 0..s−1, keyed by x (with y to tell ±)
		const baby = new Map<number, number>();
		let R: PointP = null;
		const zeroAt: number[] = [];
		for (let j = 0; j < s; j++) {
			if (!R) zeroAt.push(j);
			else baby.set(R[0] * p + R[1], j);
			R = addP(E, R, P);
		}
		const sP = mulP(E, s, P);
		const negSP = negP(E, sP);
		// Giant steps: −lo·P − i·s·P; a match j gives (lo + i·s + j)·P = O
		let G = negP(E, mulP(E, lo, P));
		const hits: number[] = [];
		for (let i = 0; i * s <= w; i++) {
			if (!G) for (const j of zeroAt) hits.push(lo + i * s + j);
			else {
				const j = baby.get(G[0] * p + G[1]);
				if (j !== undefined) hits.push(lo + i * s + j);
			}
			G = addP(E, G, negSP);
		}
		const M = hits.find((m) => m >= lo && m <= hi);
		if (M === undefined) continue;
		const o = orderP(E, P, M);
		L = (L / gcdNum(L, o)) * o;
		const first = Math.ceil(lo / L) * L;
		if (first + L > hi && first <= hi) return first;
	}
	return countNaive(E);
}

export const gcdNum = (a: number, b: number): number => {
	while (b) [a, b] = [b, a % b];
	return a;
};

// --- Independence by characters mod p -------------------------------------------

// Let ℓ be a prime with E(Q)[ℓ] = 0. A relation Σ m_i P_i = 0 in E(Q), divided
// by the largest power of ℓ dividing all m_i, leaves Σ (m_i mod ℓ) P_i in
// ℓE(Q) with some m_i ≢ 0. Any homomorphism χ: E(F_p) → Z/ℓ at a good prime p
// kills ℓE(F_p), hence kills that combination of the reductions. So if the
// matrix of χ values over F_ℓ, one row per character, has full column rank,
// no relation exists and rank E(Q) ≥ number of points.
//
//   ℓ = 2: for each root r of the cubic f(X) of the short model mod p,
//          χ_r(P) = Legendre(X(P) − r) (the 2-descent map over F_p; at the
//          point (r, 0) use f′(r); χ_r(O) = +1). No point count needed.
//   ℓ = 3: at primes p ≡ 2 mod 3 the 3-part of E(F_p) is cyclic (the Weil
//          pairing puts a full E[3] only over p ≡ 1 mod 3), so when 3 | N_p,
//          P ↦ (N_p/3)·P lands in a group {O, T, 2T} of order 3: χ(P) is the
//          index 0, 1 or 2. Needs N_p, counted exactly.
//
// E(Q)[ℓ] = 0 is certified by one good prime where it fails mod p: for ℓ = 2 a
// cubic with no root mod p (a rational root of the monic integral cubic would
// reduce to one); for ℓ = 3 a good p ≠ 3 with 3 ∤ N_p (prime-to-p torsion
// injects into E(F_p)).
export interface CertRow {
	p: number;
	bits: number[]; // χ(P_i) in F_ℓ
	gain: boolean; // raised the rank
}

export interface Certificate {
	ell: number;
	onCurve: boolean[];
	noTorsion: number; // a prime certifying E(Q)[ℓ] = 0, or 0 if none found yet
	rows: CertRow[];
	rank: number;
	primesTried: number;
}

export function cubicRootsP(A: number, B: number, p: number): number[] {
	const out: number[] = [];
	for (let x = 0; x < p; x++) if ((((((x * x) % p) * x) % p) + A * x + B) % p === 0) out.push(x);
	return out;
}

// Incremental row reduction over F_ℓ: add() returns true when the row is
// independent of the rows so far
export class FlBasis {
	rows = new Map<number, number[]>(); // pivot column → row with pivot 1
	constructor(readonly ell: number) {}
	add(v: number[]): boolean {
		const l = this.ell, r = v.map((x) => mod(x, l));
		for (let c = 0; c < r.length; c++) {
			if (!r[c]) continue;
			const b = this.rows.get(c);
			if (b) {
				const f = r[c];
				for (let k = c; k < r.length; k++) r[k] = mod(r[k] - f * b[k], l);
			} else {
				const inv = invmod(r[c], l);
				this.rows.set(c, r.map((x) => (x * inv) % l));
				return true;
			}
		}
		return false;
	}
	get rank(): number {
		return this.rows.size;
	}
}

// Step-by-step certificate; step() handles one prime and returns false when
// the primes run out
export function certifier(E: Curve, pts: Point[], opts: { ell?: number; maxPrime?: number } = {}) {
	const ell = opts.ell ?? 2;
	const s = shortModel(E);
	const { disc } = invariants(E);
	const P = pts.map(s.map);
	const cert: Certificate = { ell, onCurve: pts.map((x) => onCurve(E, x)), noTorsion: 0, rows: [], rank: 0, primesTried: 0 };
	const basis = new FlBasis(ell);
	const list = primes(opts.maxPrime ?? 50000, 5);
	let k = 0;
	const push = (p: number, bits: number[]): void => {
		cert.rows.push({ p, bits, gain: basis.add(bits) });
	};
	const step = (): boolean => {
		while (k < list.length) {
			const p = list[k++];
			if (bmod(disc.n, p) === 0 || bmod(disc.d, p) === 0) continue;
			const Ep = reduceShort(s.A, s.B, p);
			if (!Ep) continue;
			cert.primesTried++;
			const R = P.map((Pt) => reducePoint(Pt, p));
			if (ell === 2) {
				const roots = cubicRootsP(Ep.a, Ep.b, p);
				if (!roots.length) {
					cert.noTorsion ||= p;
					continue;
				}
				// with three roots only two characters are independent (the product is a square)
				for (const r of roots.slice(0, roots.length === 3 ? 2 : 1))
					push(
						p,
						R.map((Rp) => {
							if (!Rp) return 0;
							let v = mod(Rp[0] - r, p);
							if (v === 0) v = mod(3 * r * r + Ep.a, p);
							return legendre(v, p) === -1 ? 1 : 0;
						}),
					);
			} else {
				const N = p < 3000 ? countNaive(Ep) : countBSGS(Ep, mulberry(p));
				if (N % 3 !== 0) {
					cert.noTorsion ||= p;
					continue;
				}
				if (p % 3 !== 2) continue;
				const img = R.map((Rp) => mulP(Ep, N / 3, Rp));
				const T = img.find((x) => x);
				if (!T) continue;
				const T2 = addP(Ep, T, T);
				push(p, img.map((x) => (!x ? 0 : x[0] === T[0] && x[1] === T[1] ? 1 : x[0] === T2![0] && x[1] === T2![1] ? 2 : -1)));
				if (cert.rows.at(-1)!.bits.includes(-1)) throw new Error('3-part not cyclic');
			}
			cert.rank = basis.rank;
			return true;
		}
		return false;
	};
	return { cert, step, done: (): boolean => cert.rank === pts.length && cert.noTorsion > 0 };
}

export function certify(E: Curve, pts: Point[], ell = 2, maxPrime = 50000): Certificate {
	const c = certifier(E, pts, { ell, maxPrime });
	while (!c.done() && c.step());
	return c.cert;
}

// The F_ℓ relations left among the points: a basis of the kernel of the
// character matrix (empty once the rank is full)
export function kernel(cert: Certificate): number[][] {
	const l = cert.ell, n = cert.onCurve.length;
	const b = new FlBasis(l);
	for (const r of cert.rows) b.add(r.bits);
	// reduced row echelon form
	const piv = [...b.rows.keys()].sort((x, y) => x - y);
	const rows = piv.map((c) => b.rows.get(c)!.slice());
	for (let i = rows.length - 1; i >= 0; i--)
		for (let j = 0; j < i; j++) {
			const f = rows[j][piv[i]];
			if (f) rows[j] = rows[j].map((x, k) => mod(x - f * rows[i][k], l));
		}
	const free = Array.from({ length: n }, (_, c) => c).filter((c) => !piv.includes(c));
	return free.map((fc) => {
		const v = new Array(n).fill(0);
		v[fc] = 1;
		piv.forEach((pc, i) => (v[pc] = mod(-rows[i][fc], l)));
		return v;
	});
}

// --- 2-descent on y² = (x − e1)(x − e2)(x − e3), e_i integers ---------------------

// Square classes are vectors over F_2 indexed by S = [−1, primes...]; an
// element of the group generated by S is an array of exponents mod 2.
export interface Descent {
	e: [bigint, bigint, bigint];
	S: number[]; // −1 and the primes dividing 2·(e1−e2)(e1−e3)(e2−e3)
	selmer: number[][]; // pairs (d1, d2) as concatenated exponent vectors
	local: { place: number; image: number[][] }[]; // place 0 = ∞
	cells: { v: number[]; failsAt: number | null }[]; // all of G × G
}

export function primeFactors(n: bigint): number[] {
	n = babs(n);
	const out: number[] = [];
	for (let p = 2n; p * p <= n; p++)
		if (n % p === 0n) {
			out.push(Number(p));
			while (n % p === 0n) n /= p;
		}
	if (n > 1n) out.push(Number(n));
	return out;
}

const vp = (n: bigint, p: number): number => {
	if (n === 0n) return Infinity;
	let k = 0;
	const P = BigInt(p);
	while (n % P === 0n) {
		n /= P;
		k++;
	}
	return k;
};

// Exponent vector of a nonzero rational a over S, if a/∏ S^v is a square
export function squareClass(a: Q, S: number[]): number[] | null {
	if (a.n === 0n) return null;
	let n = babs(a.n), d = a.d;
	const v = S.map((s) => {
		if (s === -1) return a.n < 0n ? 1 : 0;
		const P = BigInt(s);
		let k = 0;
		while (n % P === 0n) {
			n /= P;
			k++;
		}
		while (d % P === 0n) {
			d /= P;
			k++;
		}
		return k % 2;
	});
	return isSquare(n) && isSquare(d) ? v : null;
}

// Class of a p-adic number in Q_p*/Q_p*²: [valuation mod 2, unit class]; for
// p odd the unit class is 0/1 (square or not mod p), for p = 2 it is the
// unit mod 8 as two bits (u ≡ 1, 3, 5, 7 ↦ 00, 01, 10, 11)
function localClass(a: Q, p: number): number[] {
	const v = vp(a.n, p) - vp(a.d, p);
	const P = BigInt(p);
	let n = a.n, d = a.d;
	while (n % P === 0n) n /= P;
	while (d % P === 0n) d /= P;
	if (p === 2) {
		const u = Number((((n * d) % 8n) + 8n) % 8n); // d⁻¹ ≡ d mod 8 for odd d
		return [v & 1, (u >> 2) & 1, (u >> 1) & 1];
	}
	return [v & 1, legendre(bmod(n, p) * bmod(d, p), p) === 1 ? 0 : 1];
}

// The class of an S-vector at a place (0 = ∞)
function classAt(vec: number[], S: number[], place: number): number[] {
	let a = q(1);
	S.forEach((s, i) => {
		if (vec[i]) a = qmul(a, q(s));
	});
	if (place === 0) return [a.n < 0n ? 1 : 0];
	return localClass(a, place);
}

const key = (v: number[]): string => v.join('');

// δ(P) = (x − e1, x − e2) mod squares, with the rule at the 2-torsion points
export function delta(e: [bigint, bigint, bigint], P: Point, cls: (a: Q) => number[] | null): number[] | null {
	if (!P) return null;
	const [e1, e2, e3] = e.map((x) => q(x));
	const a = qsub(P.x, e1), b = qsub(P.x, e2);
	const A = qzero(a) ? qmul(qsub(e1, e2), qsub(e1, e3)) : a;
	const B = qzero(b) ? qmul(qsub(e2, e1), qsub(e2, e3)) : b;
	const ca = cls(A), cb = cls(B);
	return ca && cb ? [...ca, ...cb] : null;
}

export function twoDescent(e: [bigint, bigint, bigint], rand: () => number = Math.random): Descent {
	const [e1, e2, e3] = e;
	const S = [-1, ...new Set([2, ...primeFactors((e1 - e2) * (e1 - e3) * (e2 - e3))])].sort((a, b) => a - b);
	const k = S.length;
	const E = curve([0, -(e1 + e2 + e3), 0, e1 * e2 + e1 * e3 + e2 * e3, -e1 * e2 * e3]);
	const f = (x: Q): Q => qmul(qmul(qsub(x, q(e1)), qsub(x, q(e2))), qsub(x, q(e3)));
	const T: Point[] = [pt(q(e1), ZERO), pt(q(e2), ZERO), pt(q(e3), ZERO)];
	// Local images: generated by δ of the 2-torsion and of sampled local points,
	// until they reach the known size #E(Q_v)/2E(Q_v) = #E(Q_v)[2] / |2|_v:
	// 2 at ∞ (= 4 / 2), 4 at odd p, 8 at p = 2
	const local: { place: number; image: number[][] }[] = [];
	for (const place of [0, ...S.filter((s) => s > 0)]) {
		const target = place === 0 ? 2 : place === 2 ? 8 : 4;
		const isLocalSquare = (a: Q): boolean => {
			if (qzero(a)) return true;
			if (place === 0) return a.n > 0n;
			const c = localClass(a, place);
			return c.every((b) => b === 0);
		};
		const cls = (a: Q): number[] => (place === 0 ? [a.n < 0n ? 1 : 0] : localClass(a, place));
		const span = new Map<string, number[]>();
		const width = place === 0 ? 2 : place === 2 ? 6 : 4;
		span.set(key(new Array(width).fill(0)), new Array(width).fill(0));
		const addGen = (g: number[]): void => {
			for (const v of [...span.values()]) {
				const w = v.map((b, i) => b ^ g[i]);
				span.set(key(w), w);
			}
		};
		for (const t of T) addGen(delta(e, t, cls)!);
		for (let tries = 0; span.size < target && tries < 20000; tries++) {
			// random rationals, dense near the 2-torsion and at all p-adic scales
			const scale = place === 0 ? 1 : place ** Math.floor(rand() * 7 - 3);
			const x = qadd(q(e[Math.floor(rand() * 3)]), q(Math.round((rand() - 0.5) * 2000 * (scale >= 1 ? scale : 1)), Math.round(scale < 1 ? 1 / scale : 1) * (1 + Math.floor(rand() * 50))));
			const y2 = f(x);
			if (qzero(y2) || !isLocalSquare(y2)) continue;
			const d = delta(e, { x, y: ONE }, cls);
			if (d && !span.has(key(d))) addGen(d);
		}
		local.push({ place, image: [...span.values()] });
	}
	const cells: { v: number[]; failsAt: number | null }[] = [];
	const selmer: number[][] = [];
	for (let m = 0; m < 1 << (2 * k); m++) {
		const v = Array.from({ length: 2 * k }, (_, i) => (m >> i) & 1);
		const d1 = v.slice(0, k), d2 = v.slice(k);
		let failsAt: number | null = null;
		for (const { place, image } of local) {
			const c = [...classAt(d1, S, place), ...classAt(d2, S, place)];
			if (!image.some((w) => key(w) === key(c))) {
				failsAt = place;
				break;
			}
		}
		cells.push({ v, failsAt });
		if (failsAt === null) selmer.push(v);
	}
	void E;
	return { e, S, selmer, local, cells };
}

// Rational points of small height on y² = (x − e1)(x − e2)(x − e3), x = a/b²
export function searchPoints(e: [bigint, bigint, bigint], maxA: number, maxB: number): Point[] {
	const out: Point[] = [];
	const [e1, e2, e3] = e;
	for (let b = 1n; b <= BigInt(maxB); b++) {
		const b2 = b * b;
		for (let a = -BigInt(maxA); a <= BigInt(maxA); a++) {
			if (b > 1n && gcd(a, b) !== 1n) continue;
			const v = (a - e1 * b2) * (a - e2 * b2) * (a - e3 * b2); // = y² b⁶
			if (v < 0n || !isSquare(v)) continue;
			const y = isqrt(v);
			out.push(pt(q(a, b2), q(y, b2 * b)));
			if (y) out.push(pt(q(a, b2), q(-y, b2 * b)));
		}
	}
	return out;
}

// The integer ∏ S_i^{v_i} of an exponent vector
export const classValue = (v: number[], S: number[]): bigint => S.reduce((a, s, i) => (v[i] ? a * BigInt(s) : a), 1n);

// Search one Selmer cell: x = d1·(u/w)² with x − e2 ∈ d2·Q², so only the
// square root of x's height needs to be searched, which is what descent buys
export function searchCell(e: [bigint, bigint, bigint], d1: bigint, d2: bigint, U: number): Point {
	const [e1, e2, e3] = e;
	for (let w = 1n; w <= BigInt(U); w++)
		for (let u = 1n; u <= BigInt(U); u++) {
			if (gcd(u, w) !== 1n) continue;
			const w2 = w * w;
			const X = d1 * u * u + e1 * w2; // x = X / w²
			const b = (X - e2 * w2) * d2; // (x − e2)·d2·w² must be a square
			if (b < 0n || !isSquare(b)) continue;
			const v = X * (X - e2 * w2) * (X - e3 * w2) * w2; // = y² w⁸
			if (v < 0n || !isSquare(v)) continue;
			return pt(q(X, w2), q(isqrt(v), w2 * w2));
		}
	return null;
}

// Tunnell's counts for squarefree n: odd n uses A = #{2x² + y² + 32z² = n},
// B = #{2x² + y² + 8z² = n}; even n uses 4x² + y² + 32z² and 4x² + y² + 8z²
// at n/2. If n is congruent then B = 2A (Tunnell 1983, through Coates–Wiles),
// so B ≠ 2A proves that y² = x³ − n²x has rank 0.
export function tunnell(n: number): { A: number; B: number } {
	const m = n % 2 ? n : n / 2;
	const a = n % 2 ? 2 : 4;
	let A = 0, B = 0;
	const R = Math.ceil(Math.sqrt(m));
	for (let x = -R; x <= R; x++)
		for (let y = -R; y <= R; y++) {
			const s = a * x * x + y * y;
			if (s > m) continue;
			for (let z = -R; z <= R; z++) {
				if (s + 32 * z * z === m) A++;
				if (s + 8 * z * z === m) B++;
			}
		}
	return { A, B };
}

// --- Heights -------------------------------------------------------------------

// h(x(nP)) for n = 1..N, exactly (the digits are real); h(nP)/n² tends to the
// canonical height, in the normalisation ĥ(P) = lim h(x(nP)) / n²
export function heightSeries(E: Curve, P: Point, N: number): { n: number; h: number; digits: number }[] {
	const out: { n: number; h: number; digits: number }[] = [];
	let R: Point = null;
	for (let n = 1; n <= N; n++) {
		R = add(E, R, P);
		if (!R) break;
		out.push({ n, h: qheight(R.x), digits: Math.max(digits(R.x.n), digits(R.x.d)) });
	}
	return out;
}

// --- Mestre–Nagao sums ---------------------------------------------------------

export interface ApSeries {
	p: number[];
	ap: number[];
}

// a_p for good primes p in [from, to] (p ≥ 5 and p ∤ Δ)
export function apSeries(E: Curve, from: number, to: number, rand?: () => number): ApSeries {
	const s = shortModel(E);
	const { disc } = invariants(E);
	const out: ApSeries = { p: [], ap: [] };
	for (const p of primes(to, Math.max(5, from))) {
		if (bmod(disc.n, p) === 0 || bmod(disc.d, p) === 0) continue;
		const Ep = reduceShort(s.A, s.B, p);
		if (!Ep) continue;
		out.p.push(p);
		out.ap.push(p + 1 - countBSGS(Ep, rand));
	}
	return out;
}

// Running values of S(x) = (1/log x) Σ_{p ≤ x good} a_p log p / p, whose limit,
// if it exists, is 1/2 − r (Kim–Murty), and of log ∏ N_p/p
export function nagaoSums(series: ApSeries): { x: number[]; S: number[]; logProd: number[] } {
	const x: number[] = [], S: number[] = [], logProd: number[] = [];
	let s = 0, lp = 0;
	series.p.forEach((p, i) => {
		const a = series.ap[i];
		s += (a * Math.log(p)) / p;
		lp += Math.log((p + 1 - a) / p);
		x.push(p);
		S.push(s / Math.log(p));
		logProd.push(lp);
	});
	return { x, S, logProd };
}

// Seeded generator for reproducible sampling
export function mulberry(seed: number): () => number {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// --- Real points, for drawing --------------------------------------------------

export const cubicR = (a: number, b: number, x: number): number => x * x * x + a * x + b;

// Real roots of x³ + ax + b, ascending
export function realRootsR(a: number, b: number): number[] {
	const D = -(4 * a * a * a + 27 * b * b);
	if (D > 0) {
		const r = 2 * Math.sqrt(-a / 3);
		const phi = Math.acos(Math.max(-1, Math.min(1, ((3 * b) / (2 * a)) * Math.sqrt(-3 / a)))) / 3;
		return [0, 1, 2].map((k) => r * Math.cos(phi - (2 * Math.PI * k) / 3)).sort((u, v) => u - v);
	}
	const s = Math.sqrt(Math.max(0, (b * b) / 4 + (a * a * a) / 27));
	return [Math.cbrt(-b / 2 + s) + Math.cbrt(-b / 2 - s)];
}
