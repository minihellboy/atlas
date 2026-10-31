// Exact arithmetic for the Fermat's Last Theorem deep dive. No DOM: the
// figures and tests/flt.test.cjs both import this module.
//   - integers: BigInt square roots, gcd, Miller–Rabin and Pollard rho
//   - Fermat's descent for x⁴ + y⁴ = z² on Euclid's parametrisation
//   - which theorem disposes of each exponent n
//   - the Frey curve: integral model, invariants, discriminant, semistability,
//     Serre's conductor of the mod-p representation (Ribet's level lowering)
//   - point counts a_p = p + 1 − #E(𝔽_p) and η-product q-expansions
//   - the genus of X₀(N): index, elliptic points, cusps

// --- Integers -------------------------------------------------------------------

export const babs = (x: bigint): bigint => (x < 0n ? -x : x);

export function bgcd(a: bigint, b: bigint): bigint {
	a = babs(a);
	b = babs(b);
	while (b) [a, b] = [b, a % b];
	return a;
}

export function gcd(a: number, b: number): number {
	a = Math.abs(a);
	b = Math.abs(b);
	while (b) [a, b] = [b, a % b];
	return a;
}

// Floor of the square root of n ≥ 0, by Newton's method
export function isqrt(n: bigint): bigint {
	if (n < 0n) throw new RangeError('isqrt of a negative number');
	if (n < 2n) return n;
	let x = BigInt(Math.floor(Math.sqrt(Number(n))));
	for (;;) {
		const y = (x + n / x) >> 1n;
		if (y >= x && x * x <= n && (x + 1n) * (x + 1n) > n) return x;
		x = y;
	}
}

export const isSquare = (n: bigint): boolean => n >= 0n && isqrt(n) ** 2n === n;

// Floor of the k-th root of n ≥ 0
export function iroot(n: bigint, k: number): bigint {
	if (n < 2n) return n;
	let lo = 0n, hi = 1n;
	while (hi ** BigInt(k) <= n) hi <<= 1n;
	while (hi - lo > 1n) {
		const mid = (lo + hi) >> 1n;
		if (mid ** BigInt(k) <= n) lo = mid;
		else hi = mid;
	}
	return lo;
}

function powmod(b: bigint, e: bigint, m: bigint): bigint {
	let r = 1n;
	b %= m;
	while (e > 0n) {
		if (e & 1n) r = (r * b) % m;
		b = (b * b) % m;
		e >>= 1n;
	}
	return r;
}

// Deterministic for n < 3.3·10²⁴ with these twelve bases
export function isPrime(n: bigint): boolean {
	if (n < 2n) return false;
	const bases = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
	for (const p of bases) if (n % p === 0n) return n === p;
	let d = n - 1n, s = 0;
	while (!(d & 1n)) {
		d >>= 1n;
		s++;
	}
	outer: for (const a of bases) {
		let x = powmod(a, d, n);
		if (x === 1n || x === n - 1n) continue;
		for (let i = 1; i < s; i++) {
			x = (x * x) % n;
			if (x === n - 1n) continue outer;
		}
		return false;
	}
	return true;
}

function rho(n: bigint): bigint {
	if (!(n & 1n)) return 2n;
	for (let c = 1n; ; c++) {
		let x = 2n, y = 2n, d = 1n;
		const f = (v: bigint): bigint => (v * v + c) % n;
		while (d === 1n) {
			x = f(x);
			y = f(f(y));
			d = bgcd(x - y, n);
		}
		if (d !== n) return d;
	}
}

// Prime factorisation of |n| as [prime, exponent][] in increasing order
export function factor(n: bigint): [bigint, number][] {
	n = babs(n);
	const out = new Map<bigint, number>();
	const add = (p: bigint): void => void out.set(p, (out.get(p) ?? 0) + 1);
	for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n]) {
		while (n % p === 0n) {
			add(p);
			n /= p;
		}
	}
	const stack = n > 1n ? [n] : [];
	while (stack.length) {
		const m = stack.pop()!;
		if (isPrime(m)) add(m);
		else {
			const d = rho(m);
			stack.push(d, m / d);
		}
	}
	return [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

export const radical = (n: bigint): bigint => factor(n).reduce((r, [p]) => r * p, 1n);

export function valuation(n: bigint, p: bigint): number {
	n = babs(n);
	if (!n) return Infinity;
	let v = 0;
	while (n % p === 0n) {
		n /= p;
		v++;
	}
	return v;
}

export function primesBelow(n: number): number[] {
	const sieve = new Uint8Array(n);
	const out: number[] = [];
	for (let i = 2; i < n; i++) {
		if (sieve[i]) continue;
		out.push(i);
		for (let j = i * i; j < n; j += i) sieve[j] = 1;
	}
	return out;
}

// --- Descent for x⁴ + y⁴ = z² ----------------------------------------------------

// Euclid: for coprime m > n > 0 of opposite parity, (m² − n², 2mn, m² + n²) is a
// primitive Pythagorean triple, and every primitive triple arises once this way
export function pythagorean(m: bigint, n: bigint): [bigint, bigint, bigint] {
	return [m * m - n * n, 2n * m * n, m * m + n * n];
}

// The (m, n) of a primitive triple with odd leg X and even leg Y
export function euclidParams(X: bigint, Y: bigint, Z: bigint): [bigint, bigint] | null {
	if (X * X + Y * Y !== Z * Z || !(X & 1n) || Y & 1n) return null;
	const m2 = (Z + X) / 2n, n2 = (Z - X) / 2n;
	if (!isSquare(m2) || !isSquare(n2)) return null;
	return [isqrt(m2), isqrt(n2)];
}

export interface DescentCheck {
	label: string; // what must be a perfect square
	value: bigint;
	ok: boolean;
}

export interface DescentChain {
	triple: [bigint, bigint, bigint]; // (x², y², z) would have to be this
	checks: DescentCheck[]; // all must hold for a solution of x⁴ + y⁴ = z²
	rs: [bigint, bigint] | null; // Euclid parameters of (x, n, m), when x² = m² − n² is a square
	smaller: [bigint, bigint, bigint] | null; // (u, v, w) with u⁴ + v⁴ = w², when every check passes
}

// Fermat's argument run on the triple with parameters (m, n). A solution
// x⁴ + y⁴ = z² makes (x², y², z) primitive with x odd, so x² = m² − n²,
// y² = 2mn, z = m² + n². Then (x, n, m) is a primitive triple, n = 2rs and
// m = r² + s², so y² = 4rs(r² + s²) with r, s, r² + s² pairwise coprime:
// each must be a square, u², v², w², and u⁴ + v⁴ = w² with w ≤ √m < z.
export function descentChain(m: bigint, n: bigint): DescentChain {
	const triple = pythagorean(m, n);
	const [X, Y] = triple;
	const checks: DescentCheck[] = [{ label: 'x² = m² − n²', value: X, ok: isSquare(X) }];
	let rs: [bigint, bigint] | null = null;
	let smaller: [bigint, bigint, bigint] | null = null;
	if (checks[0].ok) {
		rs = euclidParams(isqrt(X), n, m);
		if (rs) {
			const [r, s] = rs;
			checks.push({ label: 'r', value: r, ok: isSquare(r) }, { label: 's', value: s, ok: isSquare(s) }, { label: 'm = r² + s²', value: m, ok: isSquare(m) });
		}
	}
	checks.push({ label: 'y² = 2mn', value: Y, ok: isSquare(Y) });
	if (checks.every((c) => c.ok) && rs) smaller = [isqrt(rs[0]), isqrt(rs[1]), isqrt(m)];
	return { triple, checks, rs, smaller };
}

// The descent run backwards, as a polynomial identity: put a = u⁴, b = v⁴.
// Then (a − b)⁴ + 16ab(a + b)² = ((a + b)² + 4ab)², so a solution (u, v, w)
// with w² = a + b gives (x, y, z) = (u⁴ − v⁴, 2uvw, w⁴ + 4u⁴v⁴)
export function ascent(u: bigint, v: bigint, w: bigint): [bigint, bigint, bigint] {
	return [u ** 4n - v ** 4n, 2n * u * v * w, w ** 4n + 4n * u ** 4n * v ** 4n];
}

export interface TripleTally {
	triples: number;
	oddSquare: number; // odd leg a square
	evenSquare: number; // even leg a square
	both: number; // both legs squares: a solution of x⁴ + y⁴ = z²
	hypSquare: number; // hypotenuse a square
}

export function tallyTriples(M: number): TripleTally {
	const t: TripleTally = { triples: 0, oddSquare: 0, evenSquare: 0, both: 0, hypSquare: 0 };
	const sq = (k: number): boolean => Number.isSafeInteger(k) && Math.round(Math.sqrt(k)) ** 2 === k;
	for (let m = 2; m <= M; m++)
		for (let n = 1 + (m % 2); n < m; n += 2) {
			if (gcd(m, n) !== 1) continue;
			t.triples++;
			const a = sq(m * m - n * n), b = sq(2 * m * n);
			if (a) t.oddSquare++;
			if (b) t.evenSquare++;
			if (a && b) t.both++;
			if (sq(m * m + n * n)) t.hypSquare++;
		}
	return t;
}

// --- Exponents ------------------------------------------------------------------

export type Route = 4 | 3 | 5 | 7 | 11 | 13 | 'frey';

// Which case of the proof handles exponent n ≥ 3: a solution for n gives one
// for every divisor d of n, so it is enough to take d = 4 or an odd prime.
// The order follows the 2026 Lean proof (Mathlib for 4 and 3, descent for 5,
// Kummer's regular primes for 7, 11, 13, the Frey curve beyond).
export function route(n: number): { route: Route; d: number } {
	if (n % 4 === 0) return { route: 4, d: 4 };
	const ps = primesBelow(n + 1).filter((p) => p > 2 && n % p === 0);
	for (const p of [3, 5, 7, 11, 13]) if (ps.includes(p)) return { route: p as Route, d: p };
	return { route: 'frey', d: ps[0] };
}

// --- Weierstrass curves -----------------------------------------------------------

// y² + a1·xy + a3·y = x³ + a2·x² + a4·x + a6
export type Curve = [bigint, bigint, bigint, bigint, bigint];

export interface Invariants {
	b2: bigint;
	b4: bigint;
	b6: bigint;
	b8: bigint;
	c4: bigint;
	c6: bigint;
	disc: bigint;
}

export function invariants([a1, a2, a3, a4, a6]: Curve): Invariants {
	const b2 = a1 * a1 + 4n * a2;
	const b4 = 2n * a4 + a1 * a3;
	const b6 = a3 * a3 + 4n * a6;
	const b8 = a1 * a1 * a6 + 4n * a2 * a6 - a1 * a3 * a4 + a2 * a3 * a3 - a4 * a4;
	const c4 = b2 * b2 - 24n * b4;
	const c6 = -b2 * b2 * b2 + 36n * b2 * b4 - 216n * b6;
	const disc = -b2 * b2 * b8 - 8n * b4 * b4 * b4 - 27n * b6 * b6 + 9n * b2 * b4 * b6;
	return { b2, b4, b6, b8, c4, c6, disc };
}

// --- The Frey curve ---------------------------------------------------------------

export interface PrimeRow {
	l: bigint;
	v: number; // valuation of the minimal discriminant at ℓ
	divides: string; // which of A, B, C the prime divides
	removable: boolean; // p | v: ρ̄ is unramified at ℓ (finite at ℓ = p), so Ribet removes ℓ
}

export interface Frey {
	a: bigint;
	b: bigint;
	p: number;
	A: bigint; // A + B = C, A ≡ −1 (mod 4), 16 | B
	B: bigint;
	C: bigint;
	cRoot: bigint; // ⌊|C|^(1/p)⌋
	isPower: boolean; // whether ±C is a p-th power, which FLT forbids
	legendre: Curve; // y² = x(x − A)(x + B)
	model: Curve; // y² + xy = x³ + ((B − A − 1)/4)x² − (AB/16)x
	legendreDisc: bigint;
	inv: Invariants; // of the integral model
	semistable: boolean; // gcd(c4, Δ) = 1
	conductor: bigint; // rad(Δ) for a semistable model
	rows: PrimeRow[];
	serreLevel: bigint; // ∏ ℓ over p ∤ v_ℓ(Δ): the level Ribet lowers to
	szpiro: number; // log|Δ| / log N
}

// The Frey–Hellegouarch curve of a^p + b^p = C, for coprime a, b with b even
// and p ≥ 5. When C = c^p this is the curve of a counterexample to FLT; when
// it is not, the same formulas still give a semistable curve, and the table
// shows which primes Ribet's theorem could not remove.
export function frey(a: bigint, b: bigint, p: number): Frey {
	if (p < 5 || bgcd(a, b) !== 1n || b % 2n !== 0n || a % 2n === 0n) throw new RangeError('need coprime a odd, b even, p ≥ 5');
	const P = BigInt(p);
	const ap = a ** P, bp = b ** P, sum = ap + bp;
	// Normalise so that A ≡ −1 (mod 4) and B = b^p (divisible by 2⁵): if
	// a^p ≡ 1 (mod 4) use −C + b^p = −a^p instead of a^p + b^p = C
	const [A, B] = ((ap % 4n) + 4n) % 4n === 3n ? [ap, bp] : [-sum, bp];
	const C = A + B;
	const cRoot = iroot(babs(sum), p);
	const legendre: Curve = [0n, B - A, 0n, -A * B, 0n];
	const model: Curve = [1n, (B - A - 1n) / 4n, 0n, -(A * B) / 16n, 0n];
	const inv = invariants(model);
	const legendreDisc = invariants(legendre).disc;
	const semistable = bgcd(inv.c4, inv.disc) === 1n;
	// Factor Δ = (ABC)²/2⁸ through a, b and a^p + b^p, which are small enough
	// for Pollard rho, rather than through Δ itself
	const vs = new Map<bigint, number>();
	for (const [n, k] of [[a, 2 * p], [b, 2 * p], [sum, 2]] as [bigint, number][]) for (const [l, e] of factor(n)) vs.set(l, (vs.get(l) ?? 0) + k * e);
	vs.set(2n, vs.get(2n)! - 8);
	const fs = [...vs].filter(([, v]) => v > 0).sort((x, y) => (x[0] < y[0] ? -1 : 1));
	if (fs.reduce((r, [l, v]) => r * l ** BigInt(v), 1n) !== babs(inv.disc)) throw new Error('discriminant factorisation mismatch');
	const rows: PrimeRow[] = fs.map(([l, v]) => ({
		l,
		v,
		divides: [A % l === 0n ? 'A' : '', B % l === 0n ? 'B' : '', C % l === 0n ? 'C' : ''].join(''),
		removable: v % p === 0,
	}));
	const conductor = fs.reduce((r, [l]) => r * l, 1n);
	const serreLevel = rows.filter((r) => !r.removable).reduce((r, row) => r * row.l, 1n);
	const lg = (x: bigint): number => {
		const s = babs(x).toString();
		return Math.log(Number('0.' + s.slice(0, 15))) + s.length * Math.LN10;
	};
	return { a, b, p, A, B, C, cRoot, isPower: cRoot ** P === babs(sum), legendre, model, legendreDisc, inv, semistable, conductor, rows, serreLevel, szpiro: lg(inv.disc) / lg(conductor) };
}

// --- Point counts -----------------------------------------------------------------

// #E(𝔽_p) including the point at infinity, for the reduction of an integral
// model (singular points included, so a_p = p + 1 − #E is right at bad primes
// too when the model is minimal: 1 split, −1 non-split, 0 additive)
export function countPoints(E: Curve, p: number): number {
	const [a1, a2, a3, a4, a6] = E.map((c) => ((Number(c % BigInt(p)) % p) + p) % p);
	let count = 1;
	if (p === 2) {
		for (let x = 0; x < 2; x++)
			for (let y = 0; y < 2; y++) if ((y * y + a1 * x * y + a3 * y - (x * x * x + a2 * x * x + a4 * x + a6)) % 2 === 0) count++;
		return count;
	}
	const chi = new Int8Array(p).fill(-1);
	chi[0] = 0;
	for (let y = 1; y < p; y++) chi[(y * y) % p] = 1;
	for (let x = 0; x < p; x++) {
		const h = (a1 * x + a3) % p;
		const f = (((x * x) % p) * x + ((a2 * x) % p) * x + a4 * x + a6) % p;
		count += 1 + chi[(h * h + 4 * f) % p];
	}
	return count;
}

export const ap = (E: Curve, p: number): number => p + 1 - countPoints(E, p);

// The affine points of E over 𝔽_p, for drawing
export function points(E: Curve, p: number): [number, number][] {
	const [a1, a2, a3, a4, a6] = E.map((c) => ((Number(c % BigInt(p)) % p) + p) % p);
	const out: [number, number][] = [];
	for (let x = 0; x < p; x++)
		for (let y = 0; y < p; y++) if ((((y * y + a1 * x * y + a3 * y - (x * x * x + a2 * x * x + a4 * x + a6)) % p) + p) % p === 0) out.push([x, y]);
	return out;
}

// --- q-series ---------------------------------------------------------------------

// ∏_{n≥1} (1 − qⁿ) to q^M as a sparse list, by Euler's pentagonal theorem:
// Σ_k (−1)^k q^{k(3k−1)/2} over all integers k
export function eulerSparse(M: number): [number, bigint][] {
	const out: [number, bigint][] = [[0, 1n]];
	for (let k = 1; ; k++) {
		const e1 = (k * (3 * k - 1)) / 2, e2 = (k * (3 * k + 1)) / 2;
		if (e1 > M) break;
		const s = k % 2 ? -1n : 1n;
		out.push([e1, s]);
		if (e2 <= M) out.push([e2, s]);
	}
	return out.sort((a, b) => a[0] - b[0]);
}

// Coefficients c_0..c_M of the η-quotient ∏ η(dτ)^e = q^{Σde/24} ∏ (1 − q^{dn})^e,
// as a series in q starting at q^{Σde/24} (which must be a whole number)
export function etaProduct(factors: [d: number, e: number][], M: number): bigint[] {
	const shift = factors.reduce((s, [d, e]) => s + d * e, 0);
	if (shift % 24) throw new RangeError('Σ d·e must be divisible by 24');
	const lead = shift / 24;
	let series = new Array<bigint>(M + 1).fill(0n);
	if (lead <= M) series[lead] = 1n;
	for (const [d, e] of factors) {
		if (e < 0) throw new RangeError('only η-products, not quotients');
		const sparse = eulerSparse(Math.floor(M / d)).map(([k, c]) => [k * d, c] as [number, bigint]);
		for (let i = 0; i < e; i++) {
			const next = new Array<bigint>(M + 1).fill(0n);
			for (let j = 0; j <= M; j++) {
				const s = series[j];
				if (!s) continue;
				for (const [k, c] of sparse) {
					if (j + k > M) break;
					next[j + k] += s * c;
				}
			}
			series = next;
		}
	}
	return series;
}

export interface Newform {
	label: string; // Cremona label of the curve, which is also the level
	level: number;
	curve: Curve;
	eta: [number, number][];
	etaTex: string;
}

// Eight elliptic curves whose newforms are η-products. Martin and Ono (Proc.
// AMS 125, 1997) list the weight-2 newforms that are η-quotients, at levels
// 11, 14, 15, 20, 24, 27, 32, 36, 48, 64, 80 and 144; these are the first
// eight. The test checks a_p against the η-coefficient for every p < 200,
// good and bad primes alike, so the pairing is verified here, not assumed.
export const NEWFORMS: Newform[] = [
	{ label: '11a1', level: 11, curve: [0n, -1n, 1n, -10n, -20n], eta: [[1, 2], [11, 2]], etaTex: '\\eta(\\tau)^2\\eta(11\\tau)^2' },
	{ label: '14a1', level: 14, curve: [1n, 0n, 1n, 4n, -6n], eta: [[1, 1], [2, 1], [7, 1], [14, 1]], etaTex: '\\eta(\\tau)\\eta(2\\tau)\\eta(7\\tau)\\eta(14\\tau)' },
	{ label: '15a1', level: 15, curve: [1n, 1n, 1n, -10n, -10n], eta: [[1, 1], [3, 1], [5, 1], [15, 1]], etaTex: '\\eta(\\tau)\\eta(3\\tau)\\eta(5\\tau)\\eta(15\\tau)' },
	{ label: '20a1', level: 20, curve: [0n, 1n, 0n, 4n, 4n], eta: [[2, 2], [10, 2]], etaTex: '\\eta(2\\tau)^2\\eta(10\\tau)^2' },
	{ label: '24a1', level: 24, curve: [0n, -1n, 0n, -4n, 4n], eta: [[2, 1], [4, 1], [6, 1], [12, 1]], etaTex: '\\eta(2\\tau)\\eta(4\\tau)\\eta(6\\tau)\\eta(12\\tau)' },
	{ label: '27a1', level: 27, curve: [0n, 0n, 1n, 0n, -7n], eta: [[3, 2], [9, 2]], etaTex: '\\eta(3\\tau)^2\\eta(9\\tau)^2' },
	{ label: '32a1', level: 32, curve: [0n, 0n, 0n, 4n, 0n], eta: [[4, 2], [8, 2]], etaTex: '\\eta(4\\tau)^2\\eta(8\\tau)^2' },
	{ label: '36a1', level: 36, curve: [0n, 0n, 0n, 0n, 1n], eta: [[6, 4]], etaTex: '\\eta(6\\tau)^4' },
];

// The primes of bad reduction, which must be the primes of the level
export const discPrimes = (E: Curve): bigint[] => factor(invariants(E).disc).map(([p]) => p);

// --- Genus of X₀(N) ---------------------------------------------------------------

export interface Genus {
	N: number;
	mu: number; // index of Γ₀(N) in SL₂(ℤ): N ∏_{p|N} (1 + 1/p)
	nu2: number; // elliptic points of order 2: solutions of x² + 1 ≡ 0 (mod N)
	nu3: number; // elliptic points of order 3: solutions of x² + x + 1 ≡ 0 (mod N)
	cusps: number; // Σ_{d|N} φ(gcd(d, N/d))
	twelveG: number; // 12g = 12 + μ − 3ν₂ − 4ν₃ − 6ν∞, kept integral
	g: number;
}

export function phi(n: number): number {
	let r = n;
	for (let p = 2; p * p <= n; p++) {
		if (n % p) continue;
		while (n % p === 0) n /= p;
		r -= r / p;
	}
	if (n > 1) r -= r / n;
	return r;
}

export function primeFactors(n: number): number[] {
	const out: number[] = [];
	for (let p = 2; p * p <= n; p++) {
		if (n % p) continue;
		out.push(p);
		while (n % p === 0) n /= p;
	}
	if (n > 1) out.push(n);
	return out;
}

// Legendre symbol (a/p) for an odd prime p
function legendre(a: number, p: number): number {
	a = ((a % p) + p) % p;
	if (!a) return 0;
	let r = 1, b = a, e = (p - 1) / 2;
	while (e) {
		if (e & 1) r = (r * b) % p;
		b = (b * b) % p;
		e >>= 1;
	}
	return r === 1 ? 1 : -1;
}

// Diamond–Shurman, ch. 3: g = 1 + μ/12 − ν₂/4 − ν₃/3 − ν∞/2, with ν₂ and ν₃
// from the product formulas (0 if 4 | N, resp. 9 | N; the factor at 2 is
// 1 for ν₂ and 0 for ν₃, since (−1/2) = 0 and (−3/2) = −1)
export function genus(N: number): Genus {
	const ps = primeFactors(N);
	const mu = ps.reduce((m, p) => (m / p) * (p + 1), N);
	const nu2 = N % 4 === 0 ? 0 : ps.reduce((s, p) => s * (p === 2 ? 1 : 1 + legendre(-1, p)), 1);
	const nu3 = N % 9 === 0 ? 0 : ps.reduce((s, p) => s * (p === 3 ? 1 : p === 2 ? 0 : 1 + legendre(-3, p)), 1);
	let cusps = 0;
	for (let d = 1; d <= N; d++) if (N % d === 0) cusps += phi(gcd(d, N / d));
	const twelveG = 12 + mu - 3 * nu2 - 4 * nu3 - 6 * cusps;
	return { N, mu, nu2, nu3, cusps, twelveG, g: twelveG / 12 };
}

// The same elliptic-point counts by brute force, as an independent check
export function nuBrute(N: number): [number, number] {
	let n2 = 0, n3 = 0;
	for (let x = 0; x < N; x++) {
		if ((x * x + 1) % N === 0) n2++;
		if ((x * x + x + 1) % N === 0) n3++;
	}
	return [n2, n3];
}

// The index by counting 𝐏¹(ℤ/N): pairs (c : d) with gcd(c, d, N) = 1 up to units
export function indexBrute(N: number): number {
	let pairs = 0;
	for (let c = 0; c < N; c++) for (let d = 0; d < N; d++) if (gcd(gcd(c, d), N) === 1) pairs++;
	return pairs / phi(N);
}
