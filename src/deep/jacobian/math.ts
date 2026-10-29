// Mathematics for the Jacobian deep dive: exact rationals and polynomials
// (BigInt), the 2026 counterexample F : C³ → C³ in floating point, its
// Jacobian, and its fibres, which are cut out by a cubic in x.
//
// This file has no imports so that it can also be run by node for checks.

// --- Exact rationals -----------------------------------------------------------------

export interface Rat {
	n: bigint;
	d: bigint; // > 0, gcd(n, d) = 1
}

const babs = (a: bigint): bigint => (a < 0n ? -a : a);
function gcd(a: bigint, b: bigint): bigint {
	a = babs(a);
	b = babs(b);
	while (b) [a, b] = [b, a % b];
	return a;
}

export function rat(n: bigint | number, d: bigint | number = 1n): Rat {
	let N = BigInt(n), D = BigInt(d);
	if (D === 0n) throw new Error('division by zero');
	if (D < 0n) (N = -N), (D = -D);
	const g = gcd(N, D) || 1n;
	return { n: N / g, d: D / g };
}

export const radd = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const rsub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const rmul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
export const rdiv = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
export const req = (a: Rat, b: Rat): boolean => a.n === b.n && a.d === b.d;
export const rnum = (a: Rat): number => Number(a.n) / Number(a.d);

// "−13/2" with a real minus sign
export function rstr(a: Rat): string {
	const s = a.d === 1n ? babs(a.n).toString() : `${babs(a.n)}/${a.d}`;
	return a.n < 0n ? `−${s}` : s;
}

// --- Exact polynomials in x, y, z ---------------------------------------------------
// A polynomial is a map from the exponent triple "i,j,k" (for x^i y^j z^k) to
// its integer coefficient; zero coefficients are never stored.

export type Poly = Map<string, bigint>;

const key = (i: number, j: number, k: number): string => `${i},${j},${k}`;
const unkey = (s: string): [number, number, number] => s.split(',').map(Number) as [number, number, number];

export const pconst = (c: bigint | number): Poly => (BigInt(c) ? new Map([[key(0, 0, 0), BigInt(c)]]) : new Map());
export const pvar = (v: 0 | 1 | 2): Poly => new Map([[key(v === 0 ? 1 : 0, v === 1 ? 1 : 0, v === 2 ? 1 : 0), 1n]]);

function accumulate(p: Poly, k: string, c: bigint): void {
	const s = (p.get(k) ?? 0n) + c;
	if (s) p.set(k, s);
	else p.delete(k);
}

export function padd(...ps: Poly[]): Poly {
	const out: Poly = new Map();
	for (const p of ps) for (const [k, c] of p) accumulate(out, k, c);
	return out;
}

export const pscale = (p: Poly, s: bigint | number): Poly => {
	const out: Poly = new Map();
	if (BigInt(s)) for (const [k, c] of p) out.set(k, c * BigInt(s));
	return out;
};

export const psub = (a: Poly, b: Poly): Poly => padd(a, pscale(b, -1));

// Product; counts the term products formed (before cancellation) in stats.products
export function pmul(a: Poly, b: Poly, stats?: { products: number }): Poly {
	const out: Poly = new Map();
	for (const [ka, ca] of a) {
		const [i, j, k] = unkey(ka);
		for (const [kb, cb] of b) {
			const [p, q, r] = unkey(kb);
			accumulate(out, key(i + p, j + q, k + r), ca * cb);
		}
	}
	if (stats) stats.products += a.size * b.size;
	return out;
}

export const pmulAll = (...ps: Poly[]): Poly => ps.reduce((a, b) => pmul(a, b), pconst(1));

export function ppow(p: Poly, e: number): Poly {
	let out = pconst(1);
	for (let i = 0; i < e; i++) out = pmul(out, p);
	return out;
}

// ∂p/∂v
export function pdiff(p: Poly, v: 0 | 1 | 2): Poly {
	const out: Poly = new Map();
	for (const [k, c] of p) {
		const e = unkey(k);
		if (!e[v]) continue;
		const n = e[v];
		e[v]--;
		accumulate(out, key(...e), c * BigInt(n));
	}
	return out;
}

export const pdegree = (p: Poly): number => Math.max(-1, ...[...p.keys()].map((k) => unkey(k).reduce((s, e) => s + e, 0)));

// Substitute three polynomials for x, y, z
export function pcompose(p: Poly, sub: [Poly, Poly, Poly]): Poly {
	const powers = sub.map(() => [pconst(1)]);
	const pw = (v: number, e: number): Poly => {
		while (powers[v].length <= e) powers[v].push(pmul(powers[v][powers[v].length - 1], sub[v]));
		return powers[v][e];
	};
	let out: Poly = new Map();
	for (const [k, c] of p) {
		const [i, j, l] = unkey(k);
		out = padd(out, pscale(pmulAll(pw(0, i), pw(1, j), pw(2, l)), c));
	}
	return out;
}

export function peval(p: Poly, pt: [Rat, Rat, Rat]): Rat {
	let s = rat(0);
	for (const [k, c] of p) {
		const [i, j, l] = unkey(k);
		let t = rat(c);
		for (let r = 0; r < i; r++) t = rmul(t, pt[0]);
		for (let r = 0; r < j; r++) t = rmul(t, pt[1]);
		for (let r = 0; r < l; r++) t = rmul(t, pt[2]);
		s = radd(s, t);
	}
	return s;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => (n === 1 ? '' : String(n).replace(/\d/g, (d) => SUP[Number(d)]));

// "x³y³z + 3x²y²z − 2" (terms by decreasing total degree)
export function pstr(p: Poly, vars: [string, string, string] = ['x', 'y', 'z']): string {
	if (!p.size) return '0';
	const terms = [...p].map(([k, c]) => ({ e: unkey(k), c })).sort((s, t) => t.e[0] + t.e[1] + t.e[2] - (s.e[0] + s.e[1] + s.e[2]) || t.e[0] - s.e[0] || t.e[1] - s.e[1]);
	return terms
		.map(({ e, c }, i) => {
			const mono = e.map((n, v) => (n ? vars[v] + sup(n) : '')).join('');
			const mag = babs(c);
			const body = mono ? (mag === 1n ? mono : `${mag}${mono}`) : `${mag}`;
			return i ? `${c < 0n ? ' − ' : ' + '}${body}` : `${c < 0n ? '−' : ''}${body}`;
		})
		.join('');
}

// --- The counterexample, as exact polynomials ----------------------------------------
//   u  = 1 + xy
//   F₁ = u³z + y²u(4 + 3xy)
//   F₂ = y + 3xu²z + 3xy²(4 + 3xy)
//   F₃ = 2x − 3x²y − x³z

export function counterexample(): [Poly, Poly, Poly] {
	const x = pvar(0), y = pvar(1), z = pvar(2);
	const xy = pmul(x, y);
	const u = padd(pconst(1), xy);
	const w = padd(pconst(4), pscale(xy, 3)); // 4 + 3xy
	const F1 = padd(pmul(ppow(u, 3), z), pmulAll(y, y, u, w));
	const F2 = padd(y, pscale(pmulAll(x, u, u, z), 3), pscale(pmulAll(x, y, y, w), 3));
	const F3 = padd(pscale(x, 2), pscale(pmulAll(x, x, y), -3), pscale(pmulAll(x, x, x, z), -1));
	return [F1, F2, F3];
}

// det of a 3 × 3 matrix of polynomials by cofactor expansion along the third row
export function pdet3(J: Poly[][], stats?: { products: number }): Poly {
	const minor = (r0: number, r1: number, c0: number, c1: number): Poly => psub(pmul(J[r0][c0], J[r1][c1], stats), pmul(J[r0][c1], J[r1][c0], stats));
	return padd(pmul(J[2][0], minor(0, 1, 1, 2), stats), pscale(pmul(J[2][1], minor(0, 1, 0, 2), stats), -1), pmul(J[2][2], minor(0, 1, 0, 1), stats));
}

// --- Floating point ------------------------------------------------------------------

export type V3 = [number, number, number];

export function F(x: number, y: number, z: number, out: number[] = [0, 0, 0]): number[] {
	const u = 1 + x * y, w = 4 + 3 * x * y;
	out[0] = u * u * u * z + y * y * u * w;
	out[1] = y + 3 * x * u * u * z + 3 * x * y * y * w;
	out[2] = 2 * x - 3 * x * x * y - x * x * x * z;
	return out;
}

// The Jacobian matrix, row-major (rows as in the Isabelle formalization)
export function jac(x: number, y: number, z: number): number[] {
	const u = 1 + x * y, w = 4 + 3 * x * y;
	return [
		3 * y * u * u * z + y * y * y * w + 3 * y * y * y * u,
		3 * x * u * u * z + 2 * y * u * w + x * y * y * w + 3 * x * y * y * u,
		u * u * u,
		3 * u * u * z + 6 * x * y * u * z + 3 * y * y * w + 9 * x * y * y * y,
		1 + 6 * x * x * u * z + 6 * x * y * w + 9 * x * x * y * y,
		3 * x * u * u,
		2 - 6 * x * y - 3 * x * x * z,
		-3 * x * x,
		-x * x * x,
	];
}

export const det3 = (m: ArrayLike<number>): number =>
	m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);

// Solve m·v = r for 3 × 3 m (Cramer's rule; m is never singular here, det = −2)
export function solve3(m: ArrayLike<number>, r: ArrayLike<number>): V3 {
	const D = det3(m);
	const col = (c: number): number[] => Array.from({ length: 9 }, (_, i) => (i % 3 === c ? r[(i / 3) | 0] : m[i]));
	return [det3(col(0)) / D, det3(col(1)) / D, det3(col(2)) / D];
}

// --- Fibres ---------------------------------------------------------------------------
// For a target (a, b, c) the x-coordinates of the preimages are the roots of
//   Q·x³ + (4 − 3bc)·x − 2c = 0,   Q = 27a²c² − 18abc + 16a + b³c − b²,
// with discriminant −4(27ac² − 9bc + 8)²·Q. Given x, y and z follow rationally.

export const quartic = (a: number, b: number, c: number): number => 27 * a * a * c * c - 18 * a * b * c + 16 * a + b * b * b * c - b * b;
export const branchFactor = (a: number, b: number, c: number): number => 27 * a * c * c - 9 * b * c + 8;

export interface Root {
	re: number;
	im: number;
}

// Roots of q x³ + p x + r (q may be 0), real ones first and sorted, each real
// root polished by Newton's method on the original cubic
export function cubicRoots(q: number, p: number, r: number): Root[] {
	const polish = (x: number): number => {
		// a step is taken only if it reduces |f|: at a double root df ≈ 0 too
		const f = (t: number): number => (q * t * t + p) * t + r;
		for (let i = 0; i < 8; i++) {
			const nx = x - f(x) / (3 * q * x * x + p);
			if (!(Math.abs(f(nx)) < Math.abs(f(x)))) break;
			x = nx;
		}
		return x;
	};
	const scale = Math.max(Math.abs(p), Math.abs(r), 1e-300);
	if (Math.abs(q) < 1e-14 * scale) return p ? [{ re: -r / p, im: 0 }] : [];
	const P = p / q, R = r / q;
	const disc = -(4 * P * P * P + 27 * R * R);
	if (disc > 0) {
		// three real roots, trigonometric form
		const m = 2 * Math.sqrt(-P / 3);
		const th = Math.acos(Math.max(-1, Math.min(1, (3 * R) / (P * m)))) / 3;
		return [0, 1, 2].map((k) => ({ re: polish(m * Math.cos(th - (2 * Math.PI * k) / 3)), im: 0 })).sort((s, t) => s.re - t.re);
	}
	// one real root (Cardano), the other two from x² + x₀x + (P + x₀²) = 0
	const s = Math.sqrt(Math.max(0, R * R / 4 + P * P * P / 27));
	let x0 = Math.cbrt(-R / 2 + s) + Math.cbrt(-R / 2 - s);
	x0 = polish(x0);
	const re = -x0 / 2, d = P + x0 * x0 - re * re;
	const im = Math.sqrt(Math.max(0, d));
	return [{ re: x0, im: 0 }, { re, im }, { re, im: -im }];
}

// Newton's method on F(v) = target; det J ≡ −2, so steps are always defined
export function newton(v: V3, target: ArrayLike<number>, steps = 4): V3 {
	const f = [0, 0, 0];
	for (let i = 0; i < steps; i++) {
		F(v[0], v[1], v[2], f);
		const d = solve3(jac(v[0], v[1], v[2]), [f[0] - target[0], f[1] - target[1], f[2] - target[2]]);
		const nv: V3 = [v[0] - d[0], v[1] - d[1], v[2] - d[2]];
		if (!nv.every(Number.isFinite)) break;
		v = nv;
	}
	return v;
}

// The (y, z) above a simple root x of the cubic
export function lift(a: number, b: number, c: number, x: number): V3 {
	if (Math.abs(x) < 1e-12) return [0, b, a - 4 * b * b]; // then c = 0 and F(0, y, z) = (z + 4y², y, 0)
	const num = 81 * a * a * c * c * x * x - 54 * a * b * c * x * x - 18 * a * c * x + 48 * a * x * x + 3 * b * b * b * c * x * x - 3 * b * b * x * x - 3 * b * c + 2 * b * x;
	const y = -num / (2 * (3 * b * c * x + 3 * c - 4 * x));
	return [x, y, (2 * x - 3 * x * x * y - c) / (x * x * x)];
}

// Candidates above a double root x. The y-formula is then 0/0: this happens
// on the surface 27ac² − 9bc + 8 = 0, where two different preimages share the
// same x (F never folds, det J ≡ −2). Eliminating z through F₃ = c turns
// F₂ = b into a quadratic in y (the y³ terms cancel); both real roots are
// candidates, to be checked against F₁ = a by the caller.
function liftDouble(b: number, c: number, x: number): V3[] {
	// x²·(F₂ − b) with z = (2x − 3x²y − c)/x³ and u = 1 + xy:
	//   x²y + 3u²(2x − 3x²y − c) + 3x³y²(4 + 3xy) − bx²  =  k₂y² + k₁y + k₀
	const k2 = 3 * x * x * (2 * x - c) - 18 * x * x * x + 12 * x * x * x;
	const k1 = x * x + 6 * x * (2 * x - c) - 9 * x * x;
	const k0 = 3 * (2 * x - c) - b * x * x;
	const toPoint = (y: number): V3 => [x, y, (2 * x - 3 * x * x * y - c) / (x * x * x)];
	// when c → 0 the quadratic degenerates (k₂ = −3x²c) and only the linear root is real
	if (Math.abs(k2) < 1e-12 * (Math.abs(k1) + Math.abs(k0))) return k1 ? [toPoint(-k0 / k1)] : [];
	const d = k1 * k1 - 4 * k2 * k0;
	if (d < 0) return [];
	// the numerically stable pair of roots
	const qq = -0.5 * (k1 + Math.sign(k1 || 1) * Math.sqrt(d));
	return [qq / k2, qq ? k0 / qq : 0].map(toPoint);
}

// All real preimages of (a, b, c), sorted by x: one above each real root of
// the cubic, two above a double root. Candidates above every real root (the
// rational lift and the points of the curve F₂ = b, F₃ = c) are polished by
// Newton's method; the converged ones, deduplicated, are the preimages. Far
// out, near Q = 0, the problem is ill-conditioned (det J is fixed while J
// grows), so convergence is measured relative to |v|.
export function preimages(a: number, b: number, c: number): V3[] {
	return quickPreimages(a, b, c) ?? robustPreimages(a, b, c);
}

function robustPreimages(a: number, b: number, c: number): V3[] {
	const roots = cubicRoots(quartic(a, b, c), 4 - 3 * b * c, -2 * c);
	// numerically real roots: a double root may come out as a pair with tiny imaginary parts
	const xs = roots.filter((r) => Math.abs(r.im) < 1e-5 * (1 + Math.abs(r.re))).map((r) => r.re);
	const target = [a, b, c], f = [0, 0, 0];
	const scored: { v: V3; size: number; err: number }[] = [];
	for (const x of xs)
		for (const v0 of [lift(a, b, c, x), ...(Math.abs(x) > 1e-9 ? liftDouble(b, c, x) : [])]) {
			const v = newton(v0, target, 5);
			F(v[0], v[1], v[2], f);
			const d = solve3(jac(v[0], v[1], v[2]), [f[0] - a, f[1] - b, f[2] - c]);
			const size = 1 + Math.hypot(...v);
			// spurious candidates wander off the roots of the cubic
			const onRoot = xs.some((t) => Math.abs(v[0] - t) <= 1e-3 * (1 + Math.abs(t)));
			const err = Math.hypot(...d) / size;
			if (onRoot && err < 1e-4 && size < 1e6) scored.push({ v, size, err });
		}
	scored.sort((s, t) => s.err - t.err);
	const out: V3[] = [];
	for (const s of scored) {
		if (out.length >= xs.length) break;
		if (out.some((w) => Math.hypot(w[0] - s.v[0], w[1] - s.v[1], w[2] - s.v[2]) < 1e-4 * s.size)) continue;
		out.push(s.v);
	}
	return out.sort((s, t) => s[0] - t[0]);
}

// The common case, about ten times cheaper: well separated real roots, each
// lifted by the rational formula and confirmed by two Newton steps. Returns
// null whenever anything looks delicate, and the robust search takes over.
function quickPreimages(a: number, b: number, c: number): V3[] | null {
	const q = quartic(a, b, c), roots = cubicRoots(q, 4 - 3 * b * c, -2 * c);
	const xs = roots.filter((r) => r.im === 0).map((r) => r.re);
	if (xs.length !== (q < 0 ? 3 : 1) || roots.some((r) => r.im !== 0 && Math.abs(r.im) < 1e-3 * (1 + Math.abs(r.re)))) return null;
	for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i] - xs[i - 1]) < 1e-3 * (1 + Math.abs(xs[i]))) return null;
	const target = [a, b, c], f = [0, 0, 0], out: V3[] = [];
	for (const x of xs) {
		if (Math.abs(x) < 1e-6 && Math.abs(c) > 1e-12) return null; // x = 0 is a root only when c = 0
		const v = newton(lift(a, b, c, x), target, 2);
		F(v[0], v[1], v[2], f);
		const d = solve3(jac(v[0], v[1], v[2]), [f[0] - a, f[1] - b, f[2] - c]);
		const size = 1 + Math.hypot(...v);
		if (!(Math.hypot(...d) <= 1e-9 * size) || !(Math.abs(v[0] - x) <= 1e-6 * (1 + Math.abs(x)))) return null;
		out.push(v);
	}
	return out;
}
