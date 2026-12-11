// The rational elliptic surface the 2026 construction starts from,
//   S :  y² = x³ − 3t³(t − 1)·x + 2t⁴(t − 1)²        over the t-line,
// in exact arithmetic: polynomials in t with BigInt coefficients and reduced
// rational functions. Used to read off the Kodaira fibres and to compute the
// multiples nP of the section P = (0, √2·t²(t − 1)) with their intersection
// numbers, which is where the single zero of the linearisation comes from.

export type Poly = bigint[]; // coefficients of 1, t, t², …; no trailing zeros; [] is 0

const trim = (p: Poly): Poly => {
	let n = p.length;
	while (n > 0 && p[n - 1] === 0n) n--;
	return n === p.length ? p : p.slice(0, n);
};
export const poly = (...c: number[]): Poly => trim(c.map(BigInt));
export const degree = (p: Poly): number => p.length - 1;
const padd = (a: Poly, b: Poly): Poly => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0n) + (b[i] ?? 0n)));
const pscale = (a: Poly, k: bigint): Poly => trim(a.map((x) => x * k));
export function pmul(a: Poly, b: Poly): Poly {
	if (!a.length || !b.length) return [];
	const out = new Array<bigint>(a.length + b.length - 1).fill(0n);
	a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
	return out;
}
const ppow = (a: Poly, k: number): Poly => (k === 0 ? [1n] : pmul(a, ppow(a, k - 1)));
const bgcd = (a: bigint, b: bigint): bigint => {
	while (b !== 0n) [a, b] = [b, a % b];
	return a < 0n ? -a : a;
};
const content = (p: Poly): bigint => p.reduce((g, x) => bgcd(g, x), 0n);
const primitive = (p: Poly): Poly => {
	const c = content(p);
	return c > 1n ? p.map((x) => x / c) : p;
};

// Remainder of a by b up to a nonzero constant (pseudo-division), and the gcd
// in ℚ[t] returned as a primitive integer polynomial
function prem(a: Poly, b: Poly): Poly {
	let r = a;
	const lead = b[b.length - 1];
	while (r.length >= b.length && r.length) {
		const k = r[r.length - 1], shift = r.length - b.length;
		r = trim(r.map((x, i) => x * lead - (i >= shift ? k * b[i - shift] : 0n)));
		r = primitive(r);
	}
	return r;
}
export function pgcd(a: Poly, b: Poly): Poly {
	let x = primitive(a), y = primitive(b);
	while (y.length) [x, y] = [y, prem(x, y)];
	return x.length && x[x.length - 1] < 0n ? x.map((c) => -c) : x;
}
// Exact quotient a / b in ℤ[t]. When b is primitive and divides a in ℚ[t],
// Gauss's lemma puts the quotient in ℤ[t], so every step divides evenly.
function pdivExact(a: Poly, b: Poly): Poly {
	let r = a;
	const q = new Array<bigint>(Math.max(0, a.length - b.length + 1)).fill(0n);
	const lead = b[b.length - 1];
	while (r.length >= b.length && r.length) {
		const shift = r.length - b.length;
		if (r[r.length - 1] % lead !== 0n) throw new Error('pdivExact: not divisible over ℤ');
		const k = r[r.length - 1] / lead;
		q[shift] = k;
		r = trim(r.map((x, i) => (i >= shift ? x - k * b[i - shift] : x)));
	}
	if (r.length) throw new Error('pdivExact: nonzero remainder');
	return trim(q);
}

// A reduced rational function n/d: gcd(n, d) = 1, integer coefficients with no
// common factor, leading coefficient of d positive
export interface Rat {
	n: Poly;
	d: Poly;
}
export function rat(n: Poly, d: Poly = [1n]): Rat {
	if (!d.length) throw new Error('rat: zero denominator');
	if (!n.length) return { n: [], d: [1n] };
	const g = pgcd(n, d);
	let nn = pdivExact(n, g), dd = pdivExact(d, g);
	const c = bgcd(content(nn), content(dd));
	const sign = dd[dd.length - 1] < 0n ? -1n : 1n;
	nn = nn.map((x) => (x / c) * sign);
	dd = dd.map((x) => (x / c) * sign);
	return { n: nn, d: dd };
}
export const radd = (a: Rat, b: Rat): Rat => rat(padd(pmul(a.n, b.d), pmul(b.n, a.d)), pmul(a.d, b.d));
export const rneg = (a: Rat): Rat => ({ n: a.n.map((x) => -x), d: a.d });
export const rsub = (a: Rat, b: Rat): Rat => radd(a, rneg(b));
export const rmul = (a: Rat, b: Rat): Rat => rat(pmul(a.n, b.n), pmul(a.d, b.d));
export const rdiv = (a: Rat, b: Rat): Rat => rat(pmul(a.n, b.d), pmul(a.d, b.n));
export const rzero = (a: Rat): boolean => a.n.length === 0;
const rconst = (k: number): Rat => rat(poly(k));

// Order of vanishing of a polynomial at t = c (c an integer)
export function orderAt(p: Poly, c: bigint): number {
	if (!p.length) return Infinity;
	let k = 0, q = p;
	for (;;) {
		const value = q.reduceRight((s, x) => s * c + x, 0n);
		if (value !== 0n) return k;
		q = pdivExact(q, [-c, 1n]);
		k++;
	}
}
export const ratOrderAt = (r: Rat, c: bigint): number => orderAt(r.n, c) - orderAt(r.d, c);

// ---- the surface ----

const T = poly(0, 1), T1 = poly(-1, 1);
export const A: Poly = pscale(pmul(ppow(T, 3), T1), -3n); // −3t³(t − 1)
export const B: Poly = pscale(pmul(ppow(T, 4), ppow(T1, 2)), 2n); // 2t⁴(t − 1)²
const FOUR_A3 = pscale(ppow(A, 3), 4n), TWENTY7_B2 = pscale(ppow(B, 2), 27n);
export const DISCRIMINANT: Poly = pscale(padd(FOUR_A3, TWENTY7_B2), -16n); // −16(4a³ + 27b²)
export const J: Rat = rmul(rconst(1728), rat(FOUR_A3, padd(FOUR_A3, TWENTY7_B2))); // 1728·4a³/(4a³ + 27b²)

// Kodaira's type from the vanishing orders of (a, b, Δ) in a minimal
// Weierstrass model (Tate's algorithm in characteristic 0); e is the Euler
// number of the fibre, which equals ord Δ
export function kodaira(a: number, b: number, d: number): { type: string; euler: number } {
	const e = d;
	if (d === 0) return { type: 'I₀', euler: 0 };
	if (a === 0 && b === 0) return { type: `I${sub(d)}`, euler: e };
	if (a >= 1 && b === 1 && d === 2) return { type: 'II', euler: e };
	if (a === 1 && b >= 2 && d === 3) return { type: 'III', euler: e };
	if (a >= 2 && b === 2 && d === 4) return { type: 'IV', euler: e };
	if (a === 2 && b === 3 && d >= 6) return { type: d === 6 ? 'I₀*' : `I${sub(d - 6)}*`, euler: e };
	if (a >= 2 && b >= 3 && d === 6) return { type: 'I₀*', euler: e };
	if (a >= 3 && b === 4 && d === 8) return { type: 'IV*', euler: e };
	if (a === 3 && b >= 5 && d === 9) return { type: 'III*', euler: e };
	if (a >= 4 && b === 5 && d === 10) return { type: 'II*', euler: e };
	throw new Error(`kodaira: unexpected orders (${a}, ${b}, ${d})`);
}
const sub = (n: number): string => String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]).join('');

export interface Fibre {
	at: string;
	orders: [number, number, number];
	type: string;
	euler: number;
}
// The singular fibres. On a rational elliptic surface a, b, Δ are sections of
// O(4), O(6), O(12), so the orders at t = ∞ are 4 − deg a, 6 − deg b, 12 − deg Δ.
export function singularFibres(): Fibre[] {
	const at = (label: string, o: [number, number, number]): Fibre => ({ at: label, orders: o, ...kodaira(...o) });
	return [
		at('0', [orderAt(A, 0n), orderAt(B, 0n), orderAt(DISCRIMINANT, 0n)]),
		at('1', [orderAt(A, 1n), orderAt(B, 1n), orderAt(DISCRIMINANT, 1n)]),
		at('∞', [4 - degree(A), 6 - degree(B), 12 - degree(DISCRIMINANT)]),
	];
}

// ---- sections ----
// P = (0, √2·t²(t − 1)) lies on S because b = 2t⁴(t − 1)². Writing y = √2·Y
// keeps everything rational: points (X, Y) on 2Y² = X³ + aX + b.

export type Point = { x: Rat; y: Rat } | null; // null is the zero section O
export const P: Point = { x: rconst(0), y: rat(pmul(ppow(T, 2), T1)) };
const ra = rat(A), rb = rat(B);
export const onSurface = (p: Point): boolean =>
	p === null || rzero(rsub(rmul(rconst(2), rmul(p.y, p.y)), radd(rmul(p.x, rmul(p.x, p.x)), radd(rmul(ra, p.x), rb))));

export function add(p: Point, q: Point): Point {
	if (p === null) return q;
	if (q === null) return p;
	let slope: Rat;
	if (rzero(rsub(p.x, q.x))) {
		if (rzero(radd(p.y, q.y))) return null;
		slope = rdiv(radd(rmul(rconst(3), rmul(p.x, p.x)), ra), rmul(rconst(4), p.y));
	} else slope = rdiv(rsub(q.y, p.y), rsub(q.x, p.x));
	const x = rsub(rsub(rmul(rconst(2), rmul(slope, slope)), p.x), q.x);
	return { x, y: rsub(rmul(slope, rsub(p.x, x)), p.y) };
}

export interface Multiple {
	n: number;
	point: Point;
	degrees: [number, number]; // of the numerator and denominator of x(nP)
	meetsO: number; // the intersection number (nP · O)
	offIdentity: [boolean, boolean]; // meets a non-identity component over t = 0, over t = 1
	sixHeight: number; // 6⟨nP, nP⟩ by Shioda's formula: 12 + 12(nP·O) − 8[t = 0] − 3[t = 1]
}

// nP for n = 1, …, count. Poles of x at finite t are intersections with O,
// each of order twice the intersection multiplicity; at t = ∞ the coordinate
// is x/t², so nP meets O there when deg(num) − deg(den) > 2.
export function multiples(count: number): Multiple[] {
	const out: Multiple[] = [];
	let q: Point = null;
	for (let n = 1; n <= count; n++) {
		q = add(q, P);
		if (q === null) throw new Error('P is torsion');
		const dn = degree(q.x.n), dd = degree(q.x.d);
		const meetsO = dd / 2 + Math.max(0, (dn - dd - 2) / 2);
		const offIdentity: [boolean, boolean] = [ratOrderAt(q.x, 0n) > 0, ratOrderAt(q.x, 1n) > 0];
		out.push({ n, point: q, degrees: [dn, dd], meetsO, offIdentity, sixHeight: 12 + 12 * meetsO - (offIdentity[0] ? 8 : 0) - (offIdentity[1] ? 3 : 0) });
	}
	return out;
}

// A polynomial as text, for the figure; with maxTerms only the leading terms are written out
export function show(p: Poly, limit = 60, maxTerms = Infinity): string {
	if (!p.length) return '0';
	const sup = (n: number): string => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');
	const terms: string[] = [];
	for (let i = p.length - 1; i >= 0; i--) {
		const c = p[i];
		if (c === 0n) continue;
		const abs = c < 0n ? -c : c;
		const mono = i === 0 ? '' : i === 1 ? 't' : `t${sup(i)}`;
		if (terms.length === maxTerms) {
			terms.push('+ …');
			break;
		}
		terms.push(`${c < 0n ? '−' : terms.length ? '+' : ''}${abs === 1n && mono ? '' : abs}${mono}`);
	}
	const s = terms.join(' ').replace(/^− /, '−');
	return s.length > limit ? `${s.slice(0, limit)}… (degree ${degree(p)})` : s;
}

// ---- the j-line ----
// j(τ) = 1728·t recovers the shape τ of the fibre over a real t: on the arc
// |τ| = 1 for 0 ≤ t ≤ 1, on the imaginary axis for t ≥ 1 and on Re τ = ½ for
// t ≤ 0. j is real and monotone along each piece, so bisection inverts it.

type Cx = [number, number];
const cmul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const sigma = (n: number, k: number): number => {
	let s = 0;
	for (let d = 1; d <= n; d++) if (n % d === 0) s += d ** k;
	return s;
};
const TERMS = 40;
const S3 = Array.from({ length: TERMS + 1 }, (_, n) => (n ? sigma(n, 3) : 0)), S5 = Array.from({ length: TERMS + 1 }, (_, n) => (n ? sigma(n, 5) : 0));

// j(τ)/1728 from the Eisenstein series; real on the three curves above
export function jOver1728(tau: Cx): number {
	const q: Cx = [Math.exp(-2 * Math.PI * tau[1]) * Math.cos(2 * Math.PI * tau[0]), Math.exp(-2 * Math.PI * tau[1]) * Math.sin(2 * Math.PI * tau[0])];
	let e4: Cx = [1, 0], e6: Cx = [1, 0], qn: Cx = [1, 0];
	for (let n = 1; n <= TERMS; n++) {
		qn = cmul(qn, q);
		e4 = [e4[0] + 240 * S3[n] * qn[0], e4[1] + 240 * S3[n] * qn[1]];
		e6 = [e6[0] - 504 * S5[n] * qn[0], e6[1] - 504 * S5[n] * qn[1]];
	}
	const e43 = cmul(e4, cmul(e4, e4)), e62 = cmul(e6, e6);
	const den: Cx = [e43[0] - e62[0], e43[1] - e62[1]];
	const m = den[0] * den[0] + den[1] * den[1];
	return (e43[0] * den[0] + e43[1] * den[1]) / m;
}

export function tauOf(t: number): Cx {
	const solve = (curve: (s: number) => Cx, lo: number, hi: number): Cx => {
		// j/1728 − t changes sign between lo and hi
		const sign = Math.sign(jOver1728(curve(lo)) - t) || 1;
		for (let i = 0; i < 60; i++) {
			const mid = (lo + hi) / 2;
			if (Math.sign(jOver1728(curve(mid)) - t) === sign) lo = mid;
			else hi = mid;
		}
		return curve((lo + hi) / 2);
	};
	if (t >= 0 && t <= 1) return solve((s) => [Math.cos(s), Math.sin(s)], Math.PI / 3, Math.PI / 2);
	if (t > 1) return solve((s) => [0, s], 1, 6);
	return solve((s) => [0.5, s], Math.sqrt(3) / 2, 6);
}
