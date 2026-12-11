// Numerical linear algebra for the Crouzeix deep dive. No DOM, no three.js;
// compiled and checked by tests/crouzeix.test.cjs.
//
// Matrices are the lab's CMat (row-major, separate real and imaginary
// Float64Arrays), so the numerical-range code of /lab/crouzeix/ is reused
// as it is. What is new here: a complex Schur form (Householder Hessenberg
// reduction and shifted QR), σ_min(zI − A) by inverse Lanczos on the Schur
// factor (the standard pseudospectra algorithm, Trefethen–Embree §39),
// Lanczos for extreme eigenvalues of Hermitian operators, the matrix
// exponential, Kreiss constants, the parallel domains W(A) + δ·D̄ with their
// exact normals, the boundary integrals of Crouzeix–Palencia and
// Lorist–Schwenninger, GMRES, and the Trefethen–Trefethen–Reddy–Driscoll
// model of transition.

import {
	cmat,
	copyMat,
	identity,
	jacobiHermitian,
	makeBoundary,
	maxOnW,
	mul,
	mulberry32,
	gauss,
	numericalRange,
	opNorm,
	polyAbs,
	polyEval,
	polyMat,
	polyRoots,
	randomUnitary,
	type Boundary,
	type CMat,
	type Poly,
} from '../../scenes/crouzeix/math';

export { cmat, copyMat, identity, makeBoundary, mul, mulberry32, gauss, numericalRange, opNorm, polyAbs, polyEval, polyMat, polyRoots, randomUnitary };
export type { Boundary, CMat, Poly };

// --- Construction ---------------------------------------------------------------

// Plain-array form for postMessage
export interface MatMsg {
	n: number;
	re: number[];
	im: number[];
}

export const toMsg = (a: CMat): MatMsg => ({ n: a.n, re: Array.from(a.re), im: Array.from(a.im) });

export function fromMsg(m: MatMsg): CMat {
	const a = cmat(m.n);
	a.re.set(m.re);
	a.im.set(m.im);
	return a;
}

export type Entry = number | [number, number];

export function fromRows(rows: Entry[][]): CMat {
	const n = rows.length;
	const m = cmat(n);
	rows.forEach((row, i) =>
		row.forEach((v, j) => {
			const [re, im] = typeof v === 'number' ? [v, 0] : v;
			m.re[i * n + j] = re;
			m.im[i * n + j] = im;
		}),
	);
	return m;
}

export function scaled(a: CMat, s: number): CMat {
	const m = copyMat(a);
	for (let k = 0; k < m.re.length; k++) {
		m.re[k] *= s;
		m.im[k] *= s;
	}
	return m;
}

export function shifted(a: CMat, zr: number, zi = 0): CMat {
	const m = copyMat(a);
	for (let i = 0; i < a.n; i++) {
		m.re[i * a.n + i] += zr;
		m.im[i * a.n + i] += zi;
	}
	return m;
}

export function adjoint(a: CMat): CMat {
	const n = a.n;
	const m = cmat(n);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			m.re[j * n + i] = a.re[i * n + j];
			m.im[j * n + i] = -a.im[i * n + j];
		}
	return m;
}

export function add(a: CMat, b: CMat, s = 1): CMat {
	const m = copyMat(a);
	for (let k = 0; k < m.re.length; k++) {
		m.re[k] += s * b.re[k];
		m.im[k] += s * b.im[k];
	}
	return m;
}

export function product(a: CMat, b: CMat): CMat {
	return mul(a, b, cmat(a.n));
}

export function frobenius(a: CMat): number {
	let s = 0;
	for (let k = 0; k < a.re.length; k++) s += a.re[k] ** 2 + a.im[k] ** 2;
	return Math.sqrt(s);
}

// Jordan block: λ on the diagonal, ones above it
export function jordan(n: number, lambda = 0): CMat {
	const m = cmat(n);
	for (let i = 0; i < n; i++) {
		m.re[i * n + i] = lambda;
		if (i + 1 < n) m.re[i * n + i + 1] = 1;
	}
	return m;
}

// Toeplitz matrix from its diagonals: c[k] sits on diagonal k (k > 0 above)
export function toeplitz(n: number, diagonals: Record<number, number>): CMat {
	const m = cmat(n);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			const v = diagonals[j - i];
			if (v !== undefined) m.re[i * n + j] = v;
		}
	return m;
}

// Grcar matrix: −1 below the diagonal, 1 on it and on three diagonals above
export const grcar = (n: number): CMat => toeplitz(n, { [-1]: -1, 0: 1, 1: 1, 2: 1, 3: 1 });

// Choi–Crouzeix matrix Ξ_k: superdiagonal (√2, 1, …, 1, √2); W(Ξ_k) is the unit
// disc and Ξ_k^{k−1} = 2 e₁e_kᵀ (Greenbaum–Overton 2018, §5)
export function choiCrouzeix(k: number): CMat {
	const m = cmat(k);
	if (k === 2) {
		m.re[1] = 2;
		return m;
	}
	for (let i = 0; i + 1 < k; i++) m.re[i * k + i + 1] = i === 0 || i === k - 2 ? Math.SQRT2 : 1;
	return m;
}

// Complex Gaussian matrix with entries of variance 1/n
export function randomGaussian(n: number, rand: () => number): CMat {
	const m = cmat(n);
	for (let k = 0; k < n * n; k++) {
		m.re[k] = gauss(rand) / Math.sqrt(2 * n);
		m.im[k] = gauss(rand) / Math.sqrt(2 * n);
	}
	return m;
}

// Random contraction U·diag(s)·V* with singular values s ∈ [0, 1]
export function randomContraction(n: number, rand: () => number): CMat {
	const u = randomUnitary(n, rand), v = randomUnitary(n, rand);
	const s = Array.from({ length: n }, () => Math.sqrt(rand()));
	s[0] = 1;
	const us = cmat(n);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			us.re[i * n + j] = u.re[i * n + j] * s[j];
			us.im[i * n + j] = u.im[i * n + j] * s[j];
		}
	return product(us, adjoint(v));
}

// Parse "1 2; 0 1+2i" (rows by ; or newline, entries by spaces or commas)
export function parseMatrix(src: string): CMat | null {
	const rows = src
		.split(/[;\n]+/)
		.map((r) => r.trim())
		.filter(Boolean)
		.map((r) => r.split(/[\s,]+/).filter(Boolean).map(parseComplex));
	const n = rows.length;
	if (n < 1 || n > 8 || rows.some((r) => r.length !== n || r.some((v) => v === null))) return null;
	return fromRows(rows as Entry[][]);
}

export function parseComplex(s: string): [number, number] | null {
	const t = s.replace(/−/g, '-').replace(/\s+/g, '').toLowerCase();
	if (!t) return null;
	const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?(?:([+-])((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?\*?[ij])?$/.exec(t);
	if (m && (m[1] !== undefined || m[2] !== undefined)) return [m[1] ? Number(m[1]) : 0, m[2] ? (m[2] === '-' ? -1 : 1) * (m[3] ? Number(m[3]) : 1) : 0];
	const im = /^([+-]?)((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?\*?[ij]$/.exec(t);
	if (im) return [0, (im[1] === '-' ? -1 : 1) * (im[2] ? Number(im[2]) : 1)];
	return null;
}

// --- Hermitian eigenvalues --------------------------------------------------------

// Eigenvalues (ascending) and eigenvectors (columns of v) of a Hermitian matrix
export function eigHermitian(h: CMat): { values: number[]; v: CMat } {
	const w = copyMat(h);
	const v = identity(h.n);
	jacobiHermitian(w, v, 60, 1e-15);
	const n = h.n;
	const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => w.re[a * n + a] - w.re[b * n + b]);
	const vs = cmat(n);
	order.forEach((src, dst) => {
		for (let i = 0; i < n; i++) {
			vs.re[i * n + dst] = v.re[i * n + src];
			vs.im[i * n + dst] = v.im[i * n + src];
		}
	});
	return { values: order.map((i) => w.re[i * n + i]), v: vs };
}

// Hermitian part (e^{iθ}A + e^{−iθ}A*)/2
export function hermitianPart(a: CMat, theta = 0): CMat {
	const n = a.n, c = Math.cos(theta), s = Math.sin(theta);
	const h = cmat(n);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			const ar = a.re[i * n + j], ai = a.im[i * n + j];
			const br = a.re[j * n + i], bi = -a.im[j * n + i];
			h.re[i * n + j] = 0.5 * (c * ar - s * ai + c * br + s * bi);
			h.im[i * n + j] = 0.5 * (s * ar + c * ai + c * bi - s * br);
		}
	return h;
}

// Largest eigenvalue of a Hermitian tridiagonal (α diagonal, β off-diagonal) by bisection
function tridiagMax(alpha: number[], beta: number[]): number {
	const k = alpha.length;
	let lo = Infinity, hi = -Infinity;
	for (let i = 0; i < k; i++) {
		const r = (i > 0 ? Math.abs(beta[i - 1]) : 0) + (i + 1 < k ? Math.abs(beta[i]) : 0);
		lo = Math.min(lo, alpha[i] - r);
		hi = Math.max(hi, alpha[i] + r);
	}
	// count of eigenvalues > x via Sturm sequence
	const above = (x: number): number => {
		let count = 0, d = 1;
		for (let i = 0; i < k; i++) {
			d = alpha[i] - x - (i > 0 ? (beta[i - 1] * beta[i - 1]) / d : 0);
			if (d === 0) d = 1e-300;
			if (d < 0) count++;
		}
		return k - count;
	};
	for (let it = 0; it < 200 && hi - lo > 1e-15 * Math.max(Math.abs(hi), Math.abs(lo), 1e-300); it++) {
		const mid = 0.5 * (lo + hi);
		if (above(mid) >= 1) lo = mid;
		else hi = mid;
	}
	return 0.5 * (lo + hi);
}

type Apply = (xr: Float64Array, xi: Float64Array, yr: Float64Array, yi: Float64Array) => void;

// Lanczos with full reorthogonalisation for the largest eigenvalue of a
// Hermitian positive semidefinite (or any Hermitian) operator
export function lanczosMax(apply: Apply, n: number, maxSteps = 40, tol = 1e-12, seed = 7): number {
	const steps = Math.min(n, maxSteps);
	const Vr: Float64Array[] = [], Vi: Float64Array[] = [];
	const alpha: number[] = [], beta: number[] = [];
	let qr = new Float64Array(n), qi = new Float64Array(n);
	const rand = mulberry32(seed);
	let nn = 0;
	for (let i = 0; i < n; i++) {
		qr[i] = 1 + 0.5 * rand();
		qi[i] = 0.5 * rand() - 0.25;
		nn += qr[i] ** 2 + qi[i] ** 2;
	}
	nn = Math.sqrt(nn);
	for (let i = 0; i < n; i++) {
		qr[i] /= nn;
		qi[i] /= nn;
	}
	const wr = new Float64Array(n), wi = new Float64Array(n);
	let last = NaN;
	for (let j = 0; j < steps; j++) {
		Vr.push(qr);
		Vi.push(qi);
		apply(qr, qi, wr, wi);
		let a = 0;
		for (let i = 0; i < n; i++) a += qr[i] * wr[i] + qi[i] * wi[i];
		alpha.push(a);
		// full reorthogonalisation, twice
		for (let pass = 0; pass < 2; pass++)
			for (let m = 0; m < Vr.length; m++) {
				let dr = 0, di = 0;
				const vr = Vr[m], vi = Vi[m];
				for (let i = 0; i < n; i++) {
					dr += vr[i] * wr[i] + vi[i] * wi[i];
					di += vr[i] * wi[i] - vi[i] * wr[i];
				}
				for (let i = 0; i < n; i++) {
					wr[i] -= dr * vr[i] - di * vi[i];
					wi[i] -= dr * vi[i] + di * vr[i];
				}
			}
		let b = 0;
		for (let i = 0; i < n; i++) b += wr[i] ** 2 + wi[i] ** 2;
		b = Math.sqrt(b);
		const theta = tridiagMax(alpha, beta);
		if (b <= 1e-14 * Math.max(Math.abs(theta), 1e-300) || j === steps - 1 || (j >= 2 && Math.abs(theta - last) <= tol * Math.abs(theta))) return theta;
		last = theta;
		beta.push(b);
		qr = new Float64Array(n);
		qi = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			qr[i] = wr[i] / b;
			qi[i] = wi[i] / b;
		}
	}
	return tridiagMax(alpha, beta);
}

// Largest eigenvalue and a unit eigenvector of a Hermitian matrix by Lanczos with
// full reorthogonalisation; the Ritz vector comes from inverse iteration on the
// tridiagonal matrix
export function lanczosTop(h: CMat, maxSteps = 60): { value: number; xr: Float64Array; xi: Float64Array } {
	const n = h.n, steps = Math.min(n, maxSteps);
	const Vr: Float64Array[] = [], Vi: Float64Array[] = [];
	const alpha: number[] = [], beta: number[] = [];
	let qr = new Float64Array(n), qi = new Float64Array(n);
	const rand = mulberry32(13);
	let nn = 0;
	for (let i = 0; i < n; i++) {
		qr[i] = 1 + 0.5 * rand();
		qi[i] = 0.5 * rand() - 0.25;
		nn += qr[i] ** 2 + qi[i] ** 2;
	}
	nn = Math.sqrt(nn);
	for (let i = 0; i < n; i++) {
		qr[i] /= nn;
		qi[i] /= nn;
	}
	const wr = new Float64Array(n), wi = new Float64Array(n);
	let theta = 0, last = NaN;
	for (let j = 0; j < steps; j++) {
		Vr.push(qr);
		Vi.push(qi);
		matvec(h, qr, qi, wr, wi);
		let a = 0;
		for (let i = 0; i < n; i++) a += qr[i] * wr[i] + qi[i] * wi[i];
		alpha.push(a);
		for (let pass = 0; pass < 2; pass++)
			for (let m = 0; m < Vr.length; m++) {
				let dr = 0, di = 0;
				const vr = Vr[m], vi = Vi[m];
				for (let i = 0; i < n; i++) {
					dr += vr[i] * wr[i] + vi[i] * wi[i];
					di += vr[i] * wi[i] - vi[i] * wr[i];
				}
				for (let i = 0; i < n; i++) {
					wr[i] -= dr * vr[i] - di * vi[i];
					wi[i] -= dr * vi[i] + di * vr[i];
				}
			}
		let b = 0;
		for (let i = 0; i < n; i++) b += wr[i] ** 2 + wi[i] ** 2;
		b = Math.sqrt(b);
		theta = tridiagMax(alpha, beta);
		if (b <= 1e-13 * Math.max(Math.abs(theta), 1e-300) || j === steps - 1 || (j >= 3 && Math.abs(theta - last) <= 1e-14 * Math.max(1, Math.abs(theta)))) break;
		last = theta;
		beta.push(b);
		qr = new Float64Array(n);
		qi = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			qr[i] = wr[i] / b;
			qi[i] = wi[i] / b;
		}
	}
	// inverse iteration on the k × k tridiagonal (T − θ' I) y = y_prev
	const k = alpha.length;
	let y = new Float64Array(k).fill(1);
	const shift = theta + 1e-10 * Math.max(1, Math.abs(theta));
	for (let it = 0; it < 3; it++) {
		// Thomas algorithm
		const c = new Float64Array(k), d = new Float64Array(k);
		let den = alpha[0] - shift;
		if (den === 0) den = 1e-300;
		c[0] = k > 1 ? beta[0] / den : 0;
		d[0] = y[0] / den;
		for (let i = 1; i < k; i++) {
			den = alpha[i] - shift - beta[i - 1] * c[i - 1];
			if (den === 0) den = 1e-300;
			c[i] = i + 1 < k ? beta[i] / den : 0;
			d[i] = (y[i] - beta[i - 1] * d[i - 1]) / den;
		}
		const z = new Float64Array(k);
		z[k - 1] = d[k - 1];
		for (let i = k - 2; i >= 0; i--) z[i] = d[i] - c[i] * z[i + 1];
		let zn = 0;
		for (let i = 0; i < k; i++) zn += z[i] * z[i];
		zn = Math.sqrt(zn);
		y = z.map((v) => v / zn);
	}
	const xr = new Float64Array(n), xi = new Float64Array(n);
	for (let j = 0; j < k; j++)
		for (let i = 0; i < n; i++) {
			xr[i] += y[j] * Vr[j][i];
			xi[i] += y[j] * Vi[j][i];
		}
	return { value: theta, xr, xi };
}

// ∂W(A) by Johnson's rotation with Lanczos (for larger n): same layout as the lab's Boundary
export function rangeLanczos(a: CMat, count = 180): Boundary {
	const b = makeBoundary(count);
	const n = a.n;
	const yr = new Float64Array(n), yi = new Float64Array(n);
	for (let k = 0; k < count; k++) {
		const th = (-2 * Math.PI * k) / count;
		const { value, xr, xi } = lanczosTop(hermitianPart(a, th), 80);
		matvec(a, xr, xi, yr, yi);
		let zr = 0, zi = 0;
		for (let i = 0; i < n; i++) {
			zr += xr[i] * yr[i] + xi[i] * yi[i];
			zi += xr[i] * yi[i] - xi[i] * yr[i];
		}
		b.theta[k] = th;
		b.x[k] = zr;
		b.y[k] = zi;
		b.support[k] = value;
	}
	return b;
}

function matvec(a: CMat, xr: Float64Array, xi: Float64Array, yr: Float64Array, yi: Float64Array, adj = false): void {
	const n = a.n;
	for (let i = 0; i < n; i++) {
		let sr = 0, si = 0;
		for (let j = 0; j < n; j++) {
			const k = adj ? j * n + i : i * n + j;
			const ar = a.re[k], ai = adj ? -a.im[k] : a.im[k];
			sr += ar * xr[j] - ai * xi[j];
			si += ar * xi[j] + ai * xr[j];
		}
		yr[i] = sr;
		yi[i] = si;
	}
}

// ‖A‖₂: Jacobi on A*A for small n, Lanczos for large
export function norm2(a: CMat): number {
	if (a.n <= 10) return opNorm(a);
	const n = a.n;
	const tr = new Float64Array(n), ti = new Float64Array(n);
	return Math.sqrt(Math.max(0, lanczosMax((xr, xi, yr, yi) => {
		matvec(a, xr, xi, tr, ti);
		matvec(a, tr, ti, yr, yi, true);
	}, n, 60, 1e-13)));
}

// λ_max of a Hermitian matrix
export function lambdaMaxH(h: CMat): number {
	if (h.n <= 12) {
		const { values } = eigHermitian(h);
		return values[values.length - 1];
	}
	return lanczosMax((xr, xi, yr, yi) => matvec(h, xr, xi, yr, yi), h.n, 80, 1e-14);
}

// Numerical abscissa ω(A) = λ_max((A + A*)/2): the initial slope of log‖e^{tA}‖
export const numericalAbscissa = (a: CMat): number => lambdaMaxH(hermitianPart(a, 0));

// Numerical radius μ(A) = max_θ λ_max(H(θ)), sampled then refined by golden section
export function numericalRadius(a: CMat, samples = 180): number {
	const f = (t: number): number => lambdaMaxH(hermitianPart(a, t));
	let best = -Infinity, bt = 0;
	for (let k = 0; k < samples; k++) {
		const t = (2 * Math.PI * k) / samples;
		const v = f(t);
		if (v > best) {
			best = v;
			bt = t;
		}
	}
	const h = (2 * Math.PI) / samples;
	return Math.max(best, goldenMax(f, bt - h, bt + h, 40));
}

function goldenMax(f: (x: number) => number, a: number, b: number, iters: number): number {
	const g = (Math.sqrt(5) - 1) / 2;
	let c = b - g * (b - a), d = a + g * (b - a);
	let fc = f(c), fd = f(d);
	for (let i = 0; i < iters; i++) {
		if (fc > fd) {
			b = d;
			d = c;
			fd = fc;
			c = b - g * (b - a);
			fc = f(c);
		} else {
			a = c;
			c = d;
			fc = fd;
			d = a + g * (b - a);
			fd = f(d);
		}
	}
	return Math.max(fc, fd);
}

// --- Complex Schur form -----------------------------------------------------------

export interface Schur {
	n: number;
	t: CMat; // upper triangular, A = Q T Q*
	q: CMat;
}

// Householder reduction to upper Hessenberg form, A = Q H Q*
function hessenberg(a: CMat): { h: CMat; q: CMat } {
	const n = a.n;
	const h = copyMat(a);
	const q = identity(n);
	const vr = new Float64Array(n), vi = new Float64Array(n);
	for (let k = 0; k < n - 2; k++) {
		let norm = 0;
		for (let i = k + 1; i < n; i++) norm += h.re[i * n + k] ** 2 + h.im[i * n + k] ** 2;
		norm = Math.sqrt(norm);
		if (norm < 1e-300) continue;
		const x0r = h.re[(k + 1) * n + k], x0i = h.im[(k + 1) * n + k];
		const x0 = Math.hypot(x0r, x0i);
		const pr = x0 > 0 ? x0r / x0 : 1, pi = x0 > 0 ? x0i / x0 : 0;
		// v = x + e^{i arg x0}‖x‖ e1
		for (let i = 0; i < n; i++) vr[i] = vi[i] = 0;
		for (let i = k + 1; i < n; i++) {
			vr[i] = h.re[i * n + k];
			vi[i] = h.im[i * n + k];
		}
		vr[k + 1] += pr * norm;
		vi[k + 1] += pi * norm;
		let vv = 0;
		for (let i = k + 1; i < n; i++) vv += vr[i] ** 2 + vi[i] ** 2;
		if (vv < 1e-300) continue;
		const s = 2 / vv;
		// H ← (I − s v v*) H  on rows k+1..n−1
		for (let j = 0; j < n; j++) {
			let dr = 0, di = 0;
			for (let i = k + 1; i < n; i++) {
				const hr = h.re[i * n + j], hi = h.im[i * n + j];
				dr += vr[i] * hr + vi[i] * hi;
				di += vr[i] * hi - vi[i] * hr;
			}
			dr *= s;
			di *= s;
			for (let i = k + 1; i < n; i++) {
				h.re[i * n + j] -= vr[i] * dr - vi[i] * di;
				h.im[i * n + j] -= vr[i] * di + vi[i] * dr;
			}
		}
		// H ← H (I − s v v*) and Q ← Q (I − s v v*)
		for (const m of [h, q]) {
			for (let i = 0; i < n; i++) {
				let dr = 0, di = 0;
				for (let j = k + 1; j < n; j++) {
					const mr = m.re[i * n + j], mi = m.im[i * n + j];
					dr += mr * vr[j] - mi * vi[j];
					di += mr * vi[j] + mi * vr[j];
				}
				dr *= s;
				di *= s;
				for (let j = k + 1; j < n; j++) {
					// subtract d · conj(v_j)
					m.re[i * n + j] -= dr * vr[j] + di * vi[j];
					m.im[i * n + j] -= di * vr[j] - dr * vi[j];
				}
			}
		}
		for (let i = k + 2; i < n; i++) h.re[i * n + k] = h.im[i * n + k] = 0;
	}
	return { h, q };
}

// Shifted QR iteration with Givens rotations and Wilkinson shifts
export function schur(a: CMat): Schur {
	const n = a.n;
	const { h, q } = hessenberg(a);
	const R = h.re, I = h.im, QR = q.re, QI = q.im;
	const cs = new Float64Array(n), sr = new Float64Array(n), si = new Float64Array(n);
	const eps = 2.220446049250313e-16;
	let hi = n - 1, iter = 0, total = 0;
	while (hi > 0 && total < 100 * n) {
		let l = hi;
		for (; l > 0; l--) {
			const sub = Math.hypot(R[l * n + l - 1], I[l * n + l - 1]);
			const scale = Math.hypot(R[l * n + l], I[l * n + l]) + Math.hypot(R[(l - 1) * n + l - 1], I[(l - 1) * n + l - 1]);
			if (sub <= eps * (scale || 1)) {
				R[l * n + l - 1] = I[l * n + l - 1] = 0;
				break;
			}
		}
		if (l === hi) {
			hi--;
			iter = 0;
			continue;
		}
		iter++;
		total++;
		// Wilkinson shift from the trailing 2 × 2 block [a b; c d]
		const ar = R[(hi - 1) * n + hi - 1], ai = I[(hi - 1) * n + hi - 1];
		const br = R[(hi - 1) * n + hi], bi = I[(hi - 1) * n + hi];
		const cr = R[hi * n + hi - 1], ci = I[hi * n + hi - 1];
		const dr = R[hi * n + hi], di = I[hi * n + hi];
		let mr: number, mi: number;
		if (iter % 11 === 10) {
			// exceptional shift
			mr = dr + 0.75 * Math.abs(cr) + 0.3 * Math.abs(ci);
			mi = di + 0.5 * Math.abs(cr);
		} else {
			// eigenvalues of [a b; c d]: m ± sqrt(((a−d)/2)² + bc), m = (a+d)/2
			const hr = (ar - dr) / 2, hI = (ai - di) / 2;
			const discR = hr * hr - hI * hI + (br * cr - bi * ci);
			const discI = 2 * hr * hI + (br * ci + bi * cr);
			const mod = Math.hypot(discR, discI);
			let sqr = Math.sqrt((mod + discR) / 2), sqi = Math.sign(discI) * Math.sqrt(Math.max(0, (mod - discR) / 2));
			if (discI === 0 && discR < 0) {
				sqr = 0;
				sqi = Math.sqrt(-discR);
			}
			const midR = (ar + dr) / 2, midI = (ai + di) / 2;
			const e1r = midR + sqr, e1i = midI + sqi, e2r = midR - sqr, e2i = midI - sqi;
			if (Math.hypot(e1r - dr, e1i - di) <= Math.hypot(e2r - dr, e2i - di)) {
				mr = e1r;
				mi = e1i;
			} else {
				mr = e2r;
				mi = e2i;
			}
		}
		for (let k = l; k <= hi; k++) {
			R[k * n + k] -= mr;
			I[k * n + k] -= mi;
		}
		// QR factorisation of the window by rotations from the left
		for (let k = l; k < hi; k++) {
			const xr = R[k * n + k], xi = I[k * n + k], yr = R[(k + 1) * n + k], yi = I[(k + 1) * n + k];
			const ax = Math.hypot(xr, xi), ay = Math.hypot(yr, yi);
			let c: number, s_r: number, s_i: number;
			if (ay === 0) {
				c = 1;
				s_r = s_i = 0;
			} else if (ax === 0) {
				c = 0;
				s_r = yr / ay;
				s_i = -yi / ay;
			} else {
				const rho = Math.hypot(ax, ay);
				c = ax / rho;
				// s = (x/|x|) conj(y) / rho
				const ur = xr / ax, ui = xi / ax;
				s_r = (ur * yr + ui * yi) / rho;
				s_i = (ui * yr - ur * yi) / rho;
			}
			cs[k] = c;
			sr[k] = s_r;
			si[k] = s_i;
			for (let j = k; j < n; j++) {
				const pr = R[k * n + j], pi = I[k * n + j], tr = R[(k + 1) * n + j], ti = I[(k + 1) * n + j];
				// new_k = c p + s t ; new_{k+1} = −conj(s) p + c t
				R[k * n + j] = c * pr + s_r * tr - s_i * ti;
				I[k * n + j] = c * pi + s_r * ti + s_i * tr;
				R[(k + 1) * n + j] = -(s_r * pr + s_i * pi) + c * tr;
				I[(k + 1) * n + j] = -(s_r * pi - s_i * pr) + c * ti;
			}
		}
		// … then RQ from the right, on every row above (Schur form) and on Q
		for (let k = l; k < hi; k++) {
			const c = cs[k], s_r = sr[k], s_i = si[k];
			const top = Math.min(k + 2, hi);
			for (let i = 0; i <= top; i++) {
				const pr = R[i * n + k], pi = I[i * n + k], tr = R[i * n + k + 1], ti = I[i * n + k + 1];
				// col_k = c p + conj(s) t ; col_{k+1} = −s p + c t
				R[i * n + k] = c * pr + s_r * tr + s_i * ti;
				I[i * n + k] = c * pi + s_r * ti - s_i * tr;
				R[i * n + k + 1] = -(s_r * pr - s_i * pi) + c * tr;
				I[i * n + k + 1] = -(s_r * pi + s_i * pr) + c * ti;
			}
			for (let i = 0; i < n; i++) {
				const pr = QR[i * n + k], pi = QI[i * n + k], tr = QR[i * n + k + 1], ti = QI[i * n + k + 1];
				QR[i * n + k] = c * pr + s_r * tr + s_i * ti;
				QI[i * n + k] = c * pi + s_r * ti - s_i * tr;
				QR[i * n + k + 1] = -(s_r * pr - s_i * pi) + c * tr;
				QI[i * n + k + 1] = -(s_r * pi + s_i * pr) + c * ti;
			}
		}
		for (let k = l; k <= hi; k++) {
			R[k * n + k] += mr;
			I[k * n + k] += mi;
		}
	}
	for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) R[i * n + j] = I[i * n + j] = 0;
	return { n, t: h, q };
}

export interface Eigs {
	re: Float64Array;
	im: Float64Array;
}

export function eigs(a: CMat): Eigs {
	const { t, n } = schur(a);
	const re = new Float64Array(n), im = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		re[i] = t.re[i * n + i];
		im[i] = t.im[i * n + i];
	}
	return { re, im };
}

export const spectralAbscissa = (e: Eigs): number => Math.max(...e.re);
export const spectralRadius = (e: Eigs): number => Math.max(...Array.from(e.re, (x, i) => Math.hypot(x, e.im[i])));

// The normal matrix with the same Schur vectors and eigenvalues: Q diag(T) Q*
export function normalPart(s: Schur): CMat {
	const d = cmat(s.n);
	for (let i = 0; i < s.n; i++) {
		d.re[i * s.n + i] = s.t.re[i * s.n + i];
		d.im[i * s.n + i] = s.t.im[i * s.n + i];
	}
	return product(product(s.q, d), adjoint(s.q));
}

// Condition number of the eigenvector matrix (unit columns), from the Schur form;
// Infinity when two eigenvectors are numerically parallel
export function eigenvectorCondition(s: Schur): number {
	const n = s.n, T = s.t;
	const x = cmat(n);
	for (let k = 0; k < n; k++) {
		const lr = T.re[k * n + k], li = T.im[k * n + k];
		x.re[k * n + k] = 1;
		for (let i = k - 1; i >= 0; i--) {
			let sr = 0, sI = 0;
			for (let j = i + 1; j <= k; j++) {
				const tr = T.re[i * n + j], ti = T.im[i * n + j];
				sr += tr * x.re[j * n + k] - ti * x.im[j * n + k];
				sI += tr * x.im[j * n + k] + ti * x.re[j * n + k];
			}
			// (λ − t_ii) x_i = s
			let dr = lr - T.re[i * n + i], di = li - T.im[i * n + i];
			const dd = dr * dr + di * di;
			if (dd < 1e-28 * (1 + lr * lr + li * li)) {
				dr = 1e-14;
				di = 0;
			}
			const den = dr * dr + di * di;
			x.re[i * n + k] = (sr * dr + sI * di) / den;
			x.im[i * n + k] = (sI * dr - sr * di) / den;
		}
		let nn = 0;
		for (let i = 0; i <= k; i++) nn += x.re[i * n + k] ** 2 + x.im[i * n + k] ** 2;
		nn = Math.sqrt(nn);
		for (let i = 0; i <= k; i++) {
			x.re[i * n + k] /= nn;
			x.im[i * n + k] /= nn;
		}
	}
	// κ(QX) = κ(X); X is upper triangular, so σ_min by the same inverse iteration.
	// Overflow in the back substitution means the eigenvectors are numerically dependent.
	for (let k = 0; k < n * n; k++) if (!Number.isFinite(x.re[k]) || !Number.isFinite(x.im[k])) return Infinity;
	const smax = norm2(x);
	const smin = sigmaMinTriangular(x, 0, 0, true);
	const kappa = smax / smin;
	return !Number.isFinite(kappa) || !(kappa > 0.5) || smin < 1e-13 * smax ? Infinity : Math.max(1, kappa);
}

// --- Pseudospectra ------------------------------------------------------------------

// σ_min(zI − T) for upper triangular T (or σ_min(T) itself when raw is set),
// by Lanczos on (zI − T)^{-1}(zI − T)^{-*}: two triangular solves per step
export function sigmaMinTriangular(T: CMat, zr: number, zi: number, raw = false, maxSteps = 40): number {
	const n = T.n;
	const dR = new Float64Array(n), dI = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		dR[i] = raw ? T.re[i * n + i] : zr - T.re[i * n + i];
		dI[i] = raw ? T.im[i * n + i] : zi - T.im[i * n + i];
		if (dR[i] === 0 && dI[i] === 0) return 0;
	}
	const sgn = raw ? 1 : -1; // off-diagonal entries of R
	const yr = new Float64Array(n), yi = new Float64Array(n);
	const apply: Apply = (xr, xi, wr, wi) => {
		// y = R^{-*} x (forward substitution with conj(R)ᵀ)
		for (let i = 0; i < n; i++) {
			let sr = xr[i], sI = xi[i];
			for (let j = 0; j < i; j++) {
				const rr = sgn * T.re[j * n + i], ri = -sgn * T.im[j * n + i]; // conj(R_ji)
				sr -= rr * yr[j] - ri * yi[j];
				sI -= rr * yi[j] + ri * yr[j];
			}
			const cr = dR[i], ci = -dI[i];
			const den = cr * cr + ci * ci;
			yr[i] = (sr * cr + sI * ci) / den;
			yi[i] = (sI * cr - sr * ci) / den;
		}
		// w = R^{-1} y (back substitution)
		for (let i = n - 1; i >= 0; i--) {
			let sr = yr[i], sI = yi[i];
			for (let j = i + 1; j < n; j++) {
				const rr = sgn * T.re[i * n + j], ri = sgn * T.im[i * n + j];
				sr -= rr * wr[j] - ri * wi[j];
				sI -= rr * wi[j] + ri * wr[j];
			}
			const den = dR[i] * dR[i] + dI[i] * dI[i];
			wr[i] = (sr * dR[i] + sI * dI[i]) / den;
			wi[i] = (sI * dR[i] - sr * dI[i]) / den;
		}
	};
	const lam = lanczosMax(apply, n, maxSteps, 1e-10);
	return lam > 0 ? 1 / Math.sqrt(lam) : Infinity;
}

// σ_min(zI − A) by brute force (dense): smallest eigenvalue of (zI−A)*(zI−A)
export function sigmaMinDense(a: CMat, zr: number, zi: number): number {
	const r = shifted(scaled(a, -1), zr, zi);
	const g = product(adjoint(r), r);
	const { values } = eigHermitian(g);
	return Math.sqrt(Math.max(0, values[0]));
}

// log10 σ_min(zI − A) on a grid; rows y from top (yMax) to bottom
export interface Grid {
	nx: number;
	ny: number;
	x0: number;
	x1: number;
	y0: number;
	y1: number;
	values: Float32Array;
}

export function sigmaGridRows(s: Schur, g: Grid, row0: number, row1: number): void {
	for (let r = row0; r < row1; r++) {
		const y = g.y1 - ((g.y1 - g.y0) * r) / (g.ny - 1);
		for (let c = 0; c < g.nx; c++) {
			const x = g.x0 + ((g.x1 - g.x0) * c) / (g.nx - 1);
			const v = sigmaMinTriangular(s.t, x, y, false, 30);
			g.values[r * g.nx + c] = Math.log10(Math.max(v, 1e-300));
		}
	}
}

// Marching squares: segments [x0, y0, x1, y1, …] in grid coordinates (col, row)
export function contourSegments(values: Float32Array, nx: number, ny: number, level: number): number[] {
	const out: number[] = [];
	const lerp = (a: number, b: number): number => (level - a) / (b - a);
	for (let r = 0; r + 1 < ny; r++)
		for (let c = 0; c + 1 < nx; c++) {
			const v00 = values[r * nx + c], v10 = values[r * nx + c + 1], v01 = values[(r + 1) * nx + c], v11 = values[(r + 1) * nx + c + 1];
			const idx = (v00 > level ? 1 : 0) | (v10 > level ? 2 : 0) | (v11 > level ? 4 : 0) | (v01 > level ? 8 : 0);
			if (idx === 0 || idx === 15) continue;
			const top = (): number[] => [c + lerp(v00, v10), r];
			const right = (): number[] => [c + 1, r + lerp(v10, v11)];
			const bottom = (): number[] => [c + lerp(v01, v11), r + 1];
			const left = (): number[] => [c, r + lerp(v00, v01)];
			const seg = (p: number[], q: number[]): void => {
				out.push(p[0], p[1], q[0], q[1]);
			};
			switch (idx) {
				case 1: case 14: seg(left(), top()); break;
				case 2: case 13: seg(top(), right()); break;
				case 3: case 12: seg(left(), right()); break;
				case 4: case 11: seg(right(), bottom()); break;
				case 6: case 9: seg(top(), bottom()); break;
				case 7: case 8: seg(left(), bottom()); break;
				case 5: seg(left(), top()); seg(right(), bottom()); break;
				case 10: seg(top(), right()); seg(left(), bottom()); break;
			}
		}
	return out;
}

// Jordan block J_n (zero eigenvalue): σ_min(zI − J₂) in closed form
export function jordan2SigmaMin(r: number): number {
	// (z−J)^{-1} = [[1/z, 1/z²], [0, 1/z]]; its singular values s satisfy
	// s² = (2/r² + 1/r⁴ ± sqrt((2/r² + 1/r⁴)² − 4/r⁴)) / 2
	const p = 2 / (r * r) + 1 / r ** 4;
	const big = (p + Math.sqrt(p * p - 4 / r ** 4)) / 2;
	return 1 / Math.sqrt(big);
}

// --- Numerical range and its parallel domains --------------------------------------

export interface RangeData {
	b: Boundary; // points of ∂W(A), counter-clockwise, outward normal e^{−iθ}
	radius: number; // numerical radius
	abscissa: number; // numerical abscissa
}

export function rangeOf(a: CMat, count = 256): RangeData {
	const b = a.n > 16 ? rangeLanczos(a, Math.min(count, 240)) : numericalRange(a, makeBoundary(count));
	let radius = 0, abscissa = -Infinity;
	for (let k = 0; k < count; k++) {
		radius = Math.max(radius, Math.hypot(b.x[k], b.y[k]));
		abscissa = Math.max(abscissa, b.x[k]);
	}
	// support in direction 1 (θ = 0) is exact: λ_max of the Hermitian part
	abscissa = Math.max(abscissa, b.support[0]);
	return { b, radius, abscissa };
}

// Distance from z to the convex polygon through the boundary samples (0 inside)
export function distToRange(b: Boundary, x: number, y: number): number {
	let inside = true, d = Infinity;
	for (let k = 0; k < b.count; k++) {
		const k2 = (k + 1) % b.count;
		const ax = b.x[k], ay = b.y[k], bx = b.x[k2], by = b.y[k2];
		const ex = bx - ax, ey = by - ay;
		if (ex * (y - ay) - ey * (x - ax) < -1e-12) inside = false;
		const L = ex * ex + ey * ey;
		const t = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / L)) : 0;
		d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
	}
	return inside ? 0 : d;
}

// A closed quadrature contour: points σ_j, outward unit normals ν_j, arclength weights
export interface Contour {
	x: Float64Array;
	y: Float64Array;
	nx: Float64Array;
	ny: Float64Array;
	w: Float64Array;
	length: number;
}

// The parallel domain Ω_δ = W(A) + δ·D (as in Lemma 4 of Jin's preprint): its
// boundary point with outward normal e^{−iθ} is z(θ) + δe^{−iθ}. The contour is
// refined until no step is longer than h; on flat pieces of ∂W (where the top
// eigenvalue of H(θ) is multiple) the boundary is the segment between the samples.
export function parallelContour(a: CMat, delta: number, count = 512, h = 0.01): Contour {
	// sample ∂W finely enough that no chord on a curved piece is longer than h:
	// interpolating between samples would put points inside by the sagitta, and the
	// double-layer kernel near the diagonal is sensitive to exactly that error
	const rough = numericalRange(a, makeBoundary(128));
	let perimeter = 0;
	for (let k = 0; k < 128; k++) perimeter += Math.hypot(rough.x[(k + 1) % 128] - rough.x[k], rough.y[(k + 1) % 128] - rough.y[k]);
	count = Math.min(6000, Math.max(count, Math.ceil((1.6 * perimeter) / h)));
	const b = numericalRange(a, makeBoundary(count));
	const xs: number[] = [], ys: number[] = [], nxs: number[] = [], nys: number[] = [];
	const push = (x: number, y: number, nx: number, ny: number): void => {
		xs.push(x + delta * nx);
		ys.push(y + delta * ny);
		nxs.push(nx);
		nys.push(ny);
	};
	// arc of radius δ about a base point, normal turning from angle a1 to a2 (a2 ≥ a1 − π)
	const arc = (x: number, y: number, a1: number, a2: number): void => {
		let d = a2 - a1;
		while (d < -Math.PI) d += 2 * Math.PI;
		while (d > Math.PI) d -= 2 * Math.PI;
		const steps = Math.max(1, Math.ceil((Math.abs(d) * delta) / h));
		for (let s = 0; s < steps; s++) push(x, y, Math.cos(a1 + (d * s) / steps), Math.sin(a1 + (d * s) / steps));
	};
	const chords: number[] = [];
	for (let k = 0; k < count; k++) chords.push(Math.hypot(b.x[(k + 1) % count] - b.x[k], b.y[(k + 1) % count] - b.y[k]));
	const median = [...chords].sort((p, q) => p - q)[count >> 1];
	for (let k = 0; k < count; k++) {
		const k2 = (k + 1) % count;
		const a1 = -b.theta[k], a2 = -b.theta[k2];
		const ex = b.x[k2] - b.x[k], ey = b.y[k2] - b.y[k], L = chords[k];
		if (L > 5 * median + 1e-9 && L > 0.5 * h) {
			// a flat piece of ∂W: arc to the edge normal, the straight edge, arc on
			const ae = Math.atan2(-ex / L, ey / L);
			arc(b.x[k], b.y[k], a1, ae);
			const steps = Math.max(1, Math.ceil(L / h));
			for (let s = 0; s < steps; s++) push(b.x[k] + (ex * s) / steps, b.y[k] + (ey * s) / steps, ey / L, -ex / L);
			arc(b.x[k2], b.y[k2], ae, a2);
			continue;
		}
		// a smooth or cornered piece: turn the normal and slide the base point
		let d = a2 - a1;
		while (d < -Math.PI) d += 2 * Math.PI;
		while (d > Math.PI) d -= 2 * Math.PI;
		const steps = Math.max(1, Math.ceil((Math.abs(d) * delta) / h));
		for (let s = 0; s < steps; s++) {
			const t = s / steps, ang = a1 + d * t;
			push(b.x[k] + ex * t, b.y[k] + ey * t, Math.cos(ang), Math.sin(ang));
		}
	}
	const m = xs.length;
	const w = new Float64Array(m);
	let length = 0;
	for (let j = 0; j < m; j++) {
		const jp = (j + 1) % m, jm = (j + m - 1) % m;
		w[j] = 0.5 * (Math.hypot(xs[jp] - xs[j], ys[jp] - ys[j]) + Math.hypot(xs[j] - xs[jm], ys[j] - ys[jm]));
		length += w[j];
	}
	return { x: Float64Array.from(xs), y: Float64Array.from(ys), nx: Float64Array.from(nxs), ny: Float64Array.from(nys), w, length };
}

// Inverse of a small complex matrix by Gauss–Jordan with partial pivoting
export function inverse(a: CMat): CMat {
	const n = a.n;
	const m = copyMat(a), inv = identity(n);
	for (let c = 0; c < n; c++) {
		let p = c, best = -1;
		for (let r = c; r < n; r++) {
			const v = Math.hypot(m.re[r * n + c], m.im[r * n + c]);
			if (v > best) {
				best = v;
				p = r;
			}
		}
		if (p !== c)
			for (const mat of [m, inv])
				for (let j = 0; j < n; j++) {
					let t = mat.re[c * n + j];
					mat.re[c * n + j] = mat.re[p * n + j];
					mat.re[p * n + j] = t;
					t = mat.im[c * n + j];
					mat.im[c * n + j] = mat.im[p * n + j];
					mat.im[p * n + j] = t;
				}
		const pr = m.re[c * n + c], pi = m.im[c * n + c];
		const den = pr * pr + pi * pi;
		const ir = pr / den, ii = -pi / den;
		for (const mat of [m, inv])
			for (let j = 0; j < n; j++) {
				const xr = mat.re[c * n + j], xi = mat.im[c * n + j];
				mat.re[c * n + j] = xr * ir - xi * ii;
				mat.im[c * n + j] = xr * ii + xi * ir;
			}
		for (let r = 0; r < n; r++) {
			if (r === c) continue;
			const fr = m.re[r * n + c], fi = m.im[r * n + c];
			if (fr === 0 && fi === 0) continue;
			for (const mat of [m, inv])
				for (let j = 0; j < n; j++) {
					const xr = mat.re[c * n + j], xi = mat.im[c * n + j];
					mat.re[r * n + j] -= fr * xr - fi * xi;
					mat.im[r * n + j] -= fr * xi + fi * xr;
				}
		}
	}
	return inv;
}

// --- The double-layer machinery (Delyon–Delyon, Crouzeix–Palencia, Lorist–Schwenninger) ---

export interface Layer {
	contour: Contour;
	res: CMat[]; // (σ_j I − A)^{-1}
	mu: CMat[]; // μ(σ_j, A) = (ν(σ−A)^{-1} + conj(ν)(σ−A*)^{-1})/(2π), Hermitian ≥ 0
	minEig: number; // min over j of λ_min(μ_j): ≥ 0 when W(A) ⊂ Ω
	massError: number; // ‖∫ μ ds − 2I‖
}

export function doubleLayer(a: CMat, contour: Contour): Layer {
	const n = a.n, m = contour.x.length;
	const res: CMat[] = [], mus: CMat[] = [];
	let minEig = Infinity;
	const mass = cmat(n);
	for (let j = 0; j < m; j++) {
		const r = inverse(shifted(scaled(a, -1), contour.x[j], contour.y[j]));
		res.push(r);
		const nr = contour.nx[j], ni = contour.ny[j];
		const mu = cmat(n);
		for (let p = 0; p < n; p++)
			for (let q = 0; q < n; q++) {
				// ν r_pq + conj(ν) conj(r_qp)
				const ar = r.re[p * n + q], ai = r.im[p * n + q];
				const br = r.re[q * n + p], bi = -r.im[q * n + p];
				mu.re[p * n + q] = (nr * ar - ni * ai + nr * br + ni * bi) / (2 * Math.PI);
				mu.im[p * n + q] = (nr * ai + ni * ar + nr * bi - ni * br) / (2 * Math.PI);
			}
		mus.push(mu);
		const { values } = eigHermitian(mu);
		minEig = Math.min(minEig, values[0] / Math.max(values[values.length - 1], 1e-300));
		for (let k = 0; k < n * n; k++) {
			mass.re[k] += contour.w[j] * mu.re[k];
			mass.im[k] += contour.w[j] * mu.im[k];
		}
	}
	for (let i = 0; i < n; i++) mass.re[i * n + i] -= 2;
	return { contour, res, mu: mus, minEig, massError: norm2(mass) };
}

// ∫ φ(σ) M(σ) ds for operator-valued M on the contour
function integrate(layer: Layer, phiR: ArrayLike<number>, phiI: ArrayLike<number>, M: CMat[]): CMat {
	const n = M[0].n, out = cmat(n);
	for (let j = 0; j < M.length; j++) {
		const w = layer.contour.w[j], pr = phiR[j] * w, pi = phiI[j] * w;
		const mm = M[j];
		for (let k = 0; k < n * n; k++) {
			out.re[k] += pr * mm.re[k] - pi * mm.im[k];
			out.im[k] += pr * mm.im[k] + pi * mm.re[k];
		}
	}
	return out;
}

// (1/2πi) ∫ φ(σ) (σ − A)^{-1} dσ with dσ = iν ds: the Cauchy integral C(φ, A)
export function cauchyOp(layer: Layer, phiR: ArrayLike<number>, phiI: ArrayLike<number>): CMat {
	const m = phiR.length;
	const qr = new Float64Array(m), qi = new Float64Array(m);
	for (let j = 0; j < m; j++) {
		const nr = layer.contour.nx[j], ni = layer.contour.ny[j];
		qr[j] = (phiR[j] * nr - phiI[j] * ni) / (2 * Math.PI);
		qi[j] = (phiR[j] * ni + phiI[j] * nr) / (2 * Math.PI);
	}
	return integrate(layer, qr, qi, layer.res);
}

// Boundary values of the Cauchy transform of conj(f): g(σ₀) = ∫ conj(f(σ)) μ(σ, σ₀) ds
// with the scalar kernel μ(σ, σ₀) = Re(ν/(σ − σ₀))/π, a probability density for σ₀ ∈ ∂Ω
// (Crouzeix–Palencia, Lemma 1 and (6)–(7))
export function cauchyConjBoundary(c: Contour, fr: Float64Array, fi: Float64Array): { gr: Float64Array; gi: Float64Array; maxMass: number } {
	const m = c.x.length;
	const gr = new Float64Array(m), gi = new Float64Array(m);
	let maxMass = 0;
	for (let k = 0; k < m; k++) {
		let sr = 0, si = 0, mass = 0;
		// the kernel is continuous on a smooth boundary: at σ₀ it equals curvature/2π
		const kp = (k + 1) % m, km = (k + m - 1) % m;
		const turn = Math.atan2(c.nx[km] * c.ny[kp] - c.ny[km] * c.nx[kp], c.nx[km] * c.nx[kp] + c.ny[km] * c.ny[kp]);
		const self = (turn / (Math.hypot(c.x[kp] - c.x[k], c.y[kp] - c.y[k]) + Math.hypot(c.x[k] - c.x[km], c.y[k] - c.y[km])) / (2 * Math.PI)) * c.w[k];
		mass += self;
		sr += self * fr[k];
		si -= self * fi[k];
		for (let j = 0; j < m; j++) {
			if (j === k) continue;
			const dx = c.x[j] - c.x[k], dy = c.y[j] - c.y[k];
			const d2 = dx * dx + dy * dy;
			const kern = (c.nx[j] * dx + c.ny[j] * dy) / d2 / Math.PI; // Re(ν conj(σ−σ₀))/|σ−σ₀|²/π
			const wk = kern * c.w[j];
			mass += wk;
			sr += wk * fr[j];
			si -= wk * fi[j];
		}
		gr[k] = sr / mass;
		gi[k] = si / mass;
		maxMass = Math.max(maxMass, Math.abs(mass - 1));
	}
	return { gr, gi, maxMass };
}

export interface CPReport {
	normalizer: number; // max |p| on ∂Ω
	kappa: number; // ‖f(A)‖ with ‖f‖_Ω = 1
	sNorm: number; // ‖f(A) + g(A)*‖ ≤ 2 (Lemma 3)
	gMax: number; // max |g| on ∂Ω ≤ 1 (Lemma 1)
	gNorm: number; // ‖g(A)‖
	fgfNorm: number; // ‖(f g f)(A)‖
	rsLeft: number; // ‖f(A)‖⁴
	rsRight: number; // ‖S‖‖f(A)‖³ + ‖(fgf)(A)‖‖f(A)‖  (Ransford–Schwenninger)
	consistency: number; // ‖C(f, A) − f(A)‖ (the quadrature reproduces p(A))
	minEig: number;
	massError: number;
	gBoundary: { gr: Float64Array; gi: Float64Array };
	contour: Contour;
	mu: CMat[]; // the double-layer density at the contour points
	fBoundary: { fr: Float64Array; fi: Float64Array };
	// Lorist–Schwenninger quantities, for T = f(A) and its top right singular vector x
	m: number[]; // m_n = Re⟨E_n Tⁿ x, x⟩, n = 1..N
	u2: number; // ‖u‖² = ‖Q*VTx − κVx‖²
	upper4: number; // 2κ² − κ m₁ − κ³  ≥ ‖u‖²   (inequality (4))
	telescope: number; // κ m₁ ≥ −‖u‖²/(κ − 1)²   (inequality (3)) — left side
	remarkBound: number; // κ ≤ 1 + sqrt(1 − m₁) (Remark 2(i)), meaningful when m₁ ≥ −1
}

export function crouzeixPalencia(a: CMat, p: Poly, delta: number, lsTerms = 8, h = 0.01): CPReport {
	const contour = parallelContour(a, delta, 384, h);
	const layer = doubleLayer(a, contour);
	const m = contour.x.length, n = a.n;
	const fr = new Float64Array(m), fi = new Float64Array(m);
	const v = [0, 0];
	let normalizer = 0;
	for (let j = 0; j < m; j++) {
		polyEval(p, contour.x[j], contour.y[j], v);
		fr[j] = v[0];
		fi[j] = v[1];
		normalizer = Math.max(normalizer, Math.hypot(v[0], v[1]));
	}
	for (let j = 0; j < m; j++) {
		fr[j] /= normalizer;
		fi[j] /= normalizer;
	}
	const fA = scaled(polyMat(p, a), 1 / normalizer);
	const kappa = norm2(fA);
	const fViaCauchy = cauchyOp(layer, fr, fi);
	const consistency = norm2(add(fViaCauchy, fA, -1));
	// g = C(conj f): g(A) = C(conj f, A)
	const cfr = fr, cfi = fi.map((x) => -x);
	const gA = cauchyOp(layer, cfr, cfi);
	const S = add(fA, adjoint(gA));
	const sNorm = norm2(S);
	const gb = cauchyConjBoundary(contour, fr, fi);
	let gMax = 0;
	for (let j = 0; j < m; j++) gMax = Math.max(gMax, Math.hypot(gb.gr[j], gb.gi[j]));
	const fgf = product(product(fA, gA), fA);
	const fgfNorm = norm2(fgf);
	// Lorist–Schwenninger: x with T*T x = κ² x
	const { v: vecs } = eigHermitian(product(adjoint(fA), fA));
	const xr = new Float64Array(n), xi = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		xr[i] = vecs.re[i * n + n - 1];
		xi[i] = vecs.im[i * n + n - 1];
	}
	const ms: number[] = [];
	let fnR = Float64Array.from(fr), fnI = Float64Array.from(fi); // f^n on the boundary
	let Tn = copyMat(fA);
	const tmpR = new Float64Array(n), tmpI = new Float64Array(n), yR = new Float64Array(n), yI = new Float64Array(n);
	for (let k = 1; k <= lsTerms; k++) {
		const En = cauchyOp(layer, fnR, fnI.map((x) => -x)); // α(fⁿ)(A) = C(conj fⁿ, A)
		matvec(Tn, xr, xi, tmpR, tmpI);
		matvec(En, tmpR, tmpI, yR, yI);
		let re = 0;
		for (let i = 0; i < n; i++) re += yR[i] * xr[i] + yI[i] * xi[i];
		ms.push(re);
		const nr = new Float64Array(m), ni = new Float64Array(m);
		for (let j = 0; j < m; j++) {
			nr[j] = fnR[j] * fr[j] - fnI[j] * fi[j];
			ni[j] = fnR[j] * fi[j] + fnI[j] * fr[j];
		}
		fnR = nr;
		fnI = ni;
		Tn = product(Tn, fA);
	}
	// ‖u‖² = (1/2)∫ ⟨P(σ)w(σ), w(σ)⟩|dσ| with w = conj(f(σ)) T x − κ x and P = μ·(2π)/(2π)…
	// In Lorist–Schwenninger P_Ω(σ) = (1/π) Re(ν(σI − A)^{-1}) = μ(σ, A), and V x = P^{1/2}x/√2
	matvec(fA, xr, xi, tmpR, tmpI);
	let u2 = 0;
	for (let j = 0; j < m; j++) {
		const cr = fr[j], ci = -fi[j];
		const wr = new Float64Array(n), wi = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			wr[i] = cr * tmpR[i] - ci * tmpI[i] - kappa * xr[i];
			wi[i] = cr * tmpI[i] + ci * tmpR[i] - kappa * xi[i];
		}
		matvec(layer.mu[j], wr, wi, yR, yI);
		let q = 0;
		for (let i = 0; i < n; i++) q += wr[i] * yR[i] + wi[i] * yI[i];
		u2 += 0.5 * q * contour.w[j];
	}
	return {
		normalizer,
		kappa,
		sNorm,
		gMax,
		gNorm: norm2(gA),
		fgfNorm,
		rsLeft: kappa ** 4,
		rsRight: sNorm * kappa ** 3 + fgfNorm * kappa,
		consistency,
		minEig: layer.minEig,
		massError: layer.massError,
		gBoundary: gb,
		contour,
		mu: layer.mu,
		fBoundary: { fr, fi },
		m: ms,
		u2,
		upper4: 2 * kappa * kappa - kappa * ms[0] - kappa ** 3,
		telescope: kappa * ms[0],
		remarkBound: 1 + Math.sqrt(Math.max(0, 1 - ms[0])),
	};
}

// --- Polynomials -----------------------------------------------------------------

// Monic polynomial with the given roots (coefficients low → high)
export function fromRoots(rootsRe: number[], rootsIm: number[]): Poly {
	let re = [1], im = [0];
	for (let k = 0; k < rootsRe.length; k++) {
		const nr = new Array(re.length + 1).fill(0), ni = new Array(re.length + 1).fill(0);
		for (let j = 0; j < re.length; j++) {
			nr[j + 1] += re[j];
			ni[j + 1] += im[j];
			nr[j] -= re[j] * rootsRe[k] - im[j] * rootsIm[k];
			ni[j] -= re[j] * rootsIm[k] + im[j] * rootsRe[k];
		}
		re = nr;
		im = ni;
	}
	return { re: Float64Array.from(re), im: Float64Array.from(im) };
}

export const monomial = (k: number): Poly => {
	const re = new Float64Array(k + 1);
	re[k] = 1;
	return { re, im: new Float64Array(k + 1) };
};

// max |p| on the convex polygon through the boundary samples (inscribed: a lower bound
// that converges as the sampling is refined) and on the unit circle
export function maxOnBoundary(p: Poly, b: Boundary, sub = 4): number {
	let best = 0;
	for (let k = 0; k < b.count; k++) {
		const k2 = (k + 1) % b.count;
		for (let s = 0; s < sub; s++) {
			const t = s / sub;
			best = Math.max(best, polyAbs(p, b.x[k] + (b.x[k2] - b.x[k]) * t, b.y[k] + (b.y[k2] - b.y[k]) * t));
		}
	}
	return best;
}

export function maxOnCircle(p: Poly, cx = 0, cy = 0, r = 1, samples = 720): number {
	let best = 0, bt = 0;
	for (let k = 0; k < samples; k++) {
		const t = (2 * Math.PI * k) / samples;
		const v = polyAbs(p, cx + r * Math.cos(t), cy + r * Math.sin(t));
		if (v > best) {
			best = v;
			bt = t;
		}
	}
	const h = (2 * Math.PI) / samples;
	return Math.max(best, goldenMax((t) => polyAbs(p, cx + r * Math.cos(t), cy + r * Math.sin(t)), bt - h, bt + h, 40));
}

// The Crouzeix ratio ‖p(A)‖ / max_{W(A)} |p|
export function crouzeixRatio(a: CMat, p: Poly, count = 256): number {
	const b = numericalRange(a, makeBoundary(count));
	return norm2(polyMat(p, a)) / Math.max(maxOnBoundary(p, b, 6), 1e-300);
}

// --- Matrix exponential and transients ------------------------------------------------

function norm1(a: CMat): number {
	let best = 0;
	for (let j = 0; j < a.n; j++) {
		let s = 0;
		for (let i = 0; i < a.n; i++) s += Math.hypot(a.re[i * a.n + j], a.im[i * a.n + j]);
		best = Math.max(best, s);
	}
	return best;
}

// e^{A} by scaling and squaring with a degree-20 Taylor polynomial
export function expm(a: CMat): CMat {
	const nrm = norm1(a);
	const s = nrm > 0.25 ? Math.ceil(Math.log2(nrm / 0.25)) : 0;
	const b = scaled(a, 2 ** -s);
	let term = identity(a.n);
	let sum = identity(a.n);
	for (let k = 1; k <= 20; k++) {
		term = scaled(product(term, b), 1 / k);
		sum = add(sum, term);
	}
	for (let k = 0; k < s; k++) sum = product(sum, sum);
	return sum;
}

// ‖e^{tA}‖ at t = 0, dt, 2dt, …, steps·dt
export function expNorms(a: CMat, dt: number, steps: number): Float64Array {
	const out = new Float64Array(steps + 1);
	const step = expm(scaled(a, dt));
	let e = identity(a.n);
	out[0] = 1;
	for (let k = 1; k <= steps; k++) {
		e = product(e, step);
		out[k] = norm2(e);
	}
	return out;
}

export function powerNorms(a: CMat, steps: number): Float64Array {
	const out = new Float64Array(steps + 1);
	let e = identity(a.n);
	out[0] = 1;
	for (let k = 1; k <= steps; k++) {
		e = product(e, a);
		out[k] = norm2(e);
	}
	return out;
}

// Kreiss constants: K = sup_{Re z > 0} Re z ‖(z − A)^{-1}‖ (continuous time) or
// sup_{|z| > 1} (|z| − 1) ‖(z − A)^{-1}‖ (discrete time), by a grid search in
// (log distance, position) followed by Nelder–Mead refinement
export interface Kreiss {
	value: number;
	zr: number;
	zi: number;
}

export function kreissConstant(a: CMat, discrete: boolean, s?: Schur): Kreiss {
	const sch = s ?? schur(a);
	const e = eigs(a);
	if (discrete ? spectralRadius(e) > 1 + 1e-12 : spectralAbscissa(e) > 1e-12) return { value: Infinity, zr: NaN, zi: NaN };
	const scale = Math.max(norm2(a), 1e-3);
	const point = (u: number, v: number): [number, number] => {
		const d = 10 ** u;
		return discrete ? [(1 + d) * Math.cos(v), (1 + d) * Math.sin(v)] : [d, v];
	};
	const value = (u: number, v: number): number => {
		const [zr, zi] = point(u, v);
		const d = 10 ** u;
		const sm = sigmaMinTriangular(sch.t, zr, zi, false, 40);
		return sm > 0 ? d / sm : Infinity;
	};
	const uLo = Math.log10(scale) - 6, uHi = Math.log10(scale) + 1.5;
	const vLo = discrete ? -Math.PI : -1.5 * scale, vHi = discrete ? Math.PI : 1.5 * scale;
	const cand: [number, number, number][] = [];
	const NU = 48, NV = discrete ? 72 : 61;
	for (let i = 0; i <= NU; i++)
		for (let j = 0; j <= NV; j++) {
			const u = uLo + ((uHi - uLo) * i) / NU, v = vLo + ((vHi - vLo) * j) / NV;
			cand.push([value(u, v), u, v]);
		}
	cand.sort((p, q) => q[0] - p[0]);
	let best: [number, number, number] = cand[0];
	for (const c of cand.slice(0, 4)) {
		const r = nelderMead((x) => -value(x[0], x[1]), [c[1], c[2]], [(uHi - uLo) / NU, (vHi - vLo) / NV], 200);
		if (-r.f > best[0]) best = [-r.f, r.x[0], r.x[1]];
	}
	const [zr, zi] = point(best[1], best[2]);
	return { value: Math.max(1, best[0]), zr, zi };
}

export function nelderMead(f: (x: number[]) => number, x0: number[], step: number[], iters: number): { x: number[]; f: number } {
	const n = x0.length;
	let pts = [x0.slice()];
	for (let i = 0; i < n; i++) {
		const p = x0.slice();
		p[i] += step[i];
		pts.push(p);
	}
	let vals = pts.map(f);
	for (let it = 0; it < iters; it++) {
		const order = vals.map((_, i) => i).sort((p, q) => vals[p] - vals[q]);
		pts = order.map((i) => pts[i]);
		vals = order.map((i) => vals[i]);
		const c = new Array(n).fill(0);
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += pts[i][j] / n;
		const worst = pts[n];
		const refl = c.map((cj, j) => cj + (cj - worst[j]));
		const fr = f(refl);
		if (fr < vals[0]) {
			const exp = c.map((cj, j) => cj + 2 * (cj - worst[j]));
			const fe = f(exp);
			if (fe < fr) {
				pts[n] = exp;
				vals[n] = fe;
			} else {
				pts[n] = refl;
				vals[n] = fr;
			}
		} else if (fr < vals[n - 1]) {
			pts[n] = refl;
			vals[n] = fr;
		} else {
			const con = c.map((cj, j) => cj + 0.5 * (worst[j] - cj));
			const fc = f(con);
			if (fc < vals[n]) {
				pts[n] = con;
				vals[n] = fc;
			} else {
				for (let i = 1; i <= n; i++) {
					pts[i] = pts[i].map((x, j) => pts[0][j] + 0.5 * (x - pts[0][j]));
					vals[i] = f(pts[i]);
				}
			}
		}
	}
	let bi = 0;
	for (let i = 1; i <= n; i++) if (vals[i] < vals[bi]) bi = i;
	return { x: pts[bi], f: vals[bi] };
}

// --- The TTRD two-variable model (Trefethen–Embree eq. (21.1)) --------------------------
//   d/dt (u, v) = [[−1/R, 1], [0, −2/R]] (u, v) + ‖(u, v)‖ [[0, −1], [1, 0]] (u, v)

export function ttrdLinear(R: number): CMat {
	return fromRows([
		[-1 / R, 1],
		[0, -2 / R],
	]);
}

function ttrdRhs(R: number, u: number, v: number, nonlinear: boolean, out: number[]): void {
	const r = nonlinear ? Math.hypot(u, v) : 0;
	out[0] = -u / R + v - r * v;
	out[1] = (-2 * v) / R + r * u;
}

export function ttrdStep(R: number, s: number[], dt: number, nonlinear = true): void {
	const k1 = [0, 0], k2 = [0, 0], k3 = [0, 0], k4 = [0, 0];
	ttrdRhs(R, s[0], s[1], nonlinear, k1);
	ttrdRhs(R, s[0] + 0.5 * dt * k1[0], s[1] + 0.5 * dt * k1[1], nonlinear, k2);
	ttrdRhs(R, s[0] + 0.5 * dt * k2[0], s[1] + 0.5 * dt * k2[1], nonlinear, k3);
	ttrdRhs(R, s[0] + dt * k3[0], s[1] + dt * k3[1], nonlinear, k4);
	s[0] += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
	s[1] += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
}

// Does the trajectory from (u, v) leave for the large fixed points (true) or decay (false)?
export function ttrdEscapes(R: number, u: number, v: number): boolean {
	const s = [u, v];
	const a0 = Math.hypot(u, v);
	const dt = Math.min(0.05, 0.02 * R);
	const tMax = 40 * R + 200;
	for (let t = 0; t < tMax; t += dt) {
		ttrdStep(R, s, dt);
		const r = Math.hypot(s[0], s[1]);
		if (r > 0.3) return true;
		if (t > 6 * R && r < 0.05 * a0) return false;
	}
	return Math.hypot(s[0], s[1]) > a0;
}

// Smallest amplitude a such that some initial direction escapes: bisection in log a
// for each of `dirs` directions in [0, π) (the model is odd, so this covers all)
export function ttrdThreshold(R: number, dirs = 48): { amplitude: number; angle: number } {
	let best = Infinity, angle = 0;
	for (let k = 0; k < dirs; k++) {
		const phi = (Math.PI * k) / dirs;
		const c = Math.cos(phi), s = Math.sin(phi);
		let lo = -12, hi = 0;
		if (!ttrdEscapes(R, c, s)) continue;
		if (ttrdEscapes(R, 1e-12 * c, 1e-12 * s)) return { amplitude: 0, angle: phi };
		for (let it = 0; it < 34; it++) {
			const mid = 0.5 * (lo + hi);
			if (ttrdEscapes(R, 10 ** mid * c, 10 ** mid * s)) hi = mid;
			else lo = mid;
		}
		if (10 ** hi < best) {
			best = 10 ** hi;
			angle = phi;
		}
	}
	return { amplitude: best, angle };
}

// ‖e^{tA}‖ for the 2 × 2 TTRD linear part in closed form: A = D + N with
// e^{tA} = [[e^{−t/R}, R(e^{−t/R} − e^{−2t/R})], [0, e^{−2t/R}]]
export function ttrdExpNorm(R: number, t: number): number {
	const a = Math.exp(-t / R), d = Math.exp((-2 * t) / R), b = R * (a - d);
	const fro = a * a + b * b + d * d, det = a * d;
	return Math.sqrt((fro + Math.sqrt(Math.max(0, fro * fro - 4 * det * det))) / 2);
}

// --- GMRES -----------------------------------------------------------------------------

// Residual norms ‖r_k‖/‖b‖, k = 0..K, for x₀ = 0 (Arnoldi with modified Gram–Schmidt,
// least squares by Givens rotations)
export function gmres(a: CMat, br: Float64Array, bi: Float64Array, K: number): number[] {
	const n = a.n;
	let beta = 0;
	for (let i = 0; i < n; i++) beta += br[i] ** 2 + bi[i] ** 2;
	beta = Math.sqrt(beta);
	const Vr: Float64Array[] = [Float64Array.from(br, (x) => x / beta)], Vi: Float64Array[] = [Float64Array.from(bi, (x) => x / beta)];
	const Hr: number[][] = [], Hi: number[][] = [];
	const cs: number[] = [], snr: number[] = [], sni: number[] = [];
	const gR: number[] = [beta], gI: number[] = [0];
	const out = [1];
	const wr = new Float64Array(n), wi = new Float64Array(n);
	for (let k = 0; k < Math.min(K, n); k++) {
		matvec(a, Vr[k], Vi[k], wr, wi);
		const hr: number[] = [], hi: number[] = [];
		for (let j = 0; j <= k; j++) {
			let dr = 0, di = 0;
			for (let i = 0; i < n; i++) {
				dr += Vr[j][i] * wr[i] + Vi[j][i] * wi[i];
				di += Vr[j][i] * wi[i] - Vi[j][i] * wr[i];
			}
			hr.push(dr);
			hi.push(di);
			for (let i = 0; i < n; i++) {
				wr[i] -= dr * Vr[j][i] - di * Vi[j][i];
				wi[i] -= dr * Vi[j][i] + di * Vr[j][i];
			}
		}
		let hn = 0;
		for (let i = 0; i < n; i++) hn += wr[i] ** 2 + wi[i] ** 2;
		hn = Math.sqrt(hn);
		hr.push(hn);
		hi.push(0);
		// apply previous rotations to the new column
		for (let j = 0; j < k; j++) {
			const c = cs[j], sR = snr[j], sI = sni[j];
			const pr = hr[j], pi = hi[j], tr = hr[j + 1], ti = hi[j + 1];
			hr[j] = c * pr + sR * tr - sI * ti;
			hi[j] = c * pi + sR * ti + sI * tr;
			hr[j + 1] = -(sR * pr + sI * pi) + c * tr;
			hi[j + 1] = -(sR * pi - sI * pr) + c * ti;
		}
		const xr = hr[k], xi = hi[k], yr = hr[k + 1], yi = hi[k + 1];
		const ax = Math.hypot(xr, xi), ay = Math.hypot(yr, yi);
		let c = 1, sR = 0, sI = 0;
		if (ay > 0) {
			if (ax === 0) {
				c = 0;
				sR = yr / ay;
				sI = -yi / ay;
			} else {
				const rho = Math.hypot(ax, ay);
				c = ax / rho;
				const ur = xr / ax, ui = xi / ax;
				sR = (ur * yr + ui * yi) / rho;
				sI = (ui * yr - ur * yi) / rho;
			}
		}
		cs.push(c);
		snr.push(sR);
		sni.push(sI);
		const g0r = gR[k], g0i = gI[k];
		gR[k] = c * g0r;
		gI[k] = c * g0i;
		gR.push(-(sR * g0r + sI * g0i));
		gI.push(-(sR * g0i - sI * g0r));
		Hr.push(hr);
		Hi.push(hi);
		out.push(Math.hypot(gR[k + 1], gI[k + 1]) / beta);
		if (hn < 1e-14 * beta) break;
		Vr.push(Float64Array.from(wr, (x) => x / hn));
		Vi.push(Float64Array.from(wi, (x) => x / hn));
	}
	return out;
}

// ρ = min over centres c of max_{z ∈ ∂W} |1 − z/c|: then (1 − z/c)^k shows
// min_{p(0)=1} max_W |p| ≤ ρ^k. Returns Infinity when 0 ∈ W.
export function diskRate(b: Boundary): { rho: number; cr: number; ci: number } {
	const f = (c: number[]): number => {
		const d2 = c[0] * c[0] + c[1] * c[1];
		if (d2 < 1e-24) return Infinity;
		let m = 0;
		for (let k = 0; k < b.count; k++) m = Math.max(m, Math.hypot(b.x[k] - c[0], b.y[k] - c[1]) / Math.sqrt(d2));
		return m;
	};
	let cx = 0, cy = 0;
	for (let k = 0; k < b.count; k++) {
		cx += b.x[k] / b.count;
		cy += b.y[k] / b.count;
	}
	let best = { x: [cx, cy], f: f([cx, cy]) };
	for (const s of [1, 2, 4, 8]) {
		const r = nelderMead(f, [best.x[0] * s, best.x[1] * s], [0.1 * Math.hypot(cx, cy) + 0.01, 0.1 * Math.hypot(cx, cy) + 0.01], 300);
		if (r.f < best.f) best = r;
	}
	return { rho: best.f, cr: best.x[0], ci: best.x[1] };
}

// --- Searching for large Crouzeix ratios (after Greenbaum–Overton 2018) ----------------------

// Accurate ratio for reporting: the lab's refined maximum over ∂W(A)
export function ratioAccurate(a: CMat, p: Poly, count = 720): number {
	const b = numericalRange(a, makeBoundary(count));
	const res = { value: 0, x: 0, y: 0 };
	maxOnW(p, a, b, res, 6, 32);
	return norm2(polyMat(p, a)) / Math.max(res.value, 1e-300);
}

export interface Pair {
	a: CMat;
	p: Poly;
}

export function unpackPair(x: number[], n: number, deg: number): Pair {
	const a = cmat(n);
	for (let k = 0; k < n * n; k++) {
		a.re[k] = x[2 * k];
		a.im[k] = x[2 * k + 1];
	}
	const o = 2 * n * n;
	const re = new Float64Array(deg + 1), im = new Float64Array(deg + 1);
	for (let k = 0; k <= deg; k++) {
		re[k] = x[o + 2 * k];
		im[k] = x[o + 2 * k + 1];
	}
	return { a, p: { re, im } };
}

// One BFGS run on f = max_W|p| / ‖p(A)‖ (Greenbaum–Overton's form of the ratio,
// bounded below by 1/2 if the conjecture holds), with finite-difference gradients
// and a backtracking line search. Returns the trace of the ratio 1/f.
export function bfgsRun(n: number, deg: number, rand: () => number, iters = 120, onStep?: (ratio: number, k: number) => void): { ratio: number; x: number[]; trace: number[] } {
	const dim = 2 * n * n + 2 * (deg + 1);
	const f = (x: number[]): number => {
		const { a, p } = unpackPair(x, n, deg);
		const top = norm2(polyMat(p, a));
		if (!(top > 1e-12)) return 10;
		const b = numericalRange(a, makeBoundary(96));
		const res = { value: 0, x: 0, y: 0 };
		maxOnW(p, a, b, res, 3, 8);
		return res.value / top;
	};
	let x = Array.from({ length: dim }, () => gauss(rand));
	let fx = f(x);
	const grad = (x0: number[], f0: number): number[] =>
		x0.map((_, i) => {
			const h = 1e-6 * (1 + Math.abs(x0[i]));
			const x1 = x0.slice();
			x1[i] += h;
			return (f(x1) - f0) / h;
		});
	let g = grad(x, fx);
	let H: number[][] = Array.from({ length: dim }, (_, i) => Array.from({ length: dim }, (_, j) => (i === j ? 1 : 0)));
	const trace = [1 / fx];
	for (let k = 0; k < iters; k++) {
		const d = H.map((row) => -row.reduce((s, v, j) => s + v * g[j], 0));
		let slope = d.reduce((s, v, i) => s + v * g[i], 0);
		if (slope >= 0) {
			H = H.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)));
			for (let i = 0; i < dim; i++) d[i] = -g[i];
			slope = -g.reduce((s, v) => s + v * v, 0);
		}
		let t = 1, xn = x, fn = fx, ok = false;
		for (let ls = 0; ls < 30; ls++) {
			xn = x.map((v, i) => v + t * d[i]);
			fn = f(xn);
			if (fn <= fx + 1e-4 * t * slope) {
				ok = true;
				break;
			}
			t *= 0.5;
		}
		if (!ok) break;
		const gn = grad(xn, fn);
		const sv = xn.map((v, i) => v - x[i]), yv = gn.map((v, i) => v - g[i]);
		const sy = sv.reduce((s, v, i) => s + v * yv[i], 0);
		if (sy > 1e-12) {
			const Hy = H.map((row) => row.reduce((s, v, j) => s + v * yv[j], 0));
			const yHy = yv.reduce((s, v, i) => s + v * Hy[i], 0);
			const r = 1 / sy;
			H = H.map((row, i) => row.map((v, j) => v - r * (Hy[i] * sv[j] + sv[i] * Hy[j]) + (r * r * yHy + r) * sv[i] * sv[j]));
		}
		const moved = Math.abs(fx - fn);
		x = xn;
		fx = fn;
		g = gn;
		trace.push(1 / fx);
		onStep?.(1 / fx, k);
		if (moved < 1e-13) break;
	}
	return { ratio: 1 / fx, x, trace };
}

// --- Beyond polynomials: Taylor approximation of the exponential -------------------------

// e^z − Σ_{j≤k} z^j/j! summed directly from the tail (no cancellation for small errors)
export function expTail(zr: number, zi: number, k: number, out: number[]): void {
	let tr = 1, ti = 0; // z^j / j!
	for (let j = 1; j <= k; j++) {
		const r = (tr * zr - ti * zi) / j;
		ti = (tr * zi + ti * zr) / j;
		tr = r;
	}
	let sr = 0, si = 0;
	for (let j = k + 1; j < k + 400; j++) {
		const r = (tr * zr - ti * zi) / j;
		ti = (tr * zi + ti * zr) / j;
		tr = r;
		sr += tr;
		si += ti;
		if (Math.hypot(tr, ti) < 1e-18 * Math.hypot(sr, si) && j > Math.hypot(zr, zi)) break;
	}
	out[0] = sr;
	out[1] = si;
}

// For k = 0..K: ‖e^A − p_k(A)‖ (p_k the Taylor polynomial), max over ∂W(A) of
// |e^z − p_k(z)| (the Crouzeix bound is twice this), and the same maximum over the
// spectrum (not a bound for non-normal A)
export function expTaylorErrors(a: CMat, K: number, b: Boundary, ev: Eigs): { err: number[]; onW: number[]; onSpec: number[] } {
	const n = a.n;
	const E = expm(a);
	const err: number[] = [], onW: number[] = [], onSpec: number[] = [];
	const P = cmat(n); // p_k(A), built up term by term
	let term = identity(n); // A^k / k!
	const t = [0, 0];
	for (let k = 0; k <= K; k++) {
		if (k > 0) {
			const next = cmat(n);
			mul(term, a, next);
			term = scaled(next, 1 / k);
		}
		for (let i = 0; i < n * n; i++) {
			P.re[i] += term.re[i];
			P.im[i] += term.im[i];
		}
		err.push(norm2(add(E, P, -1)));
		let m = 0;
		for (let j = 0; j < b.count; j++) {
			const j2 = (j + 1) % b.count;
			for (let s = 0; s < 4; s++) {
				const x = b.x[j] + ((b.x[j2] - b.x[j]) * s) / 4, y = b.y[j] + ((b.y[j2] - b.y[j]) * s) / 4;
				expTail(x, y, k, t);
				m = Math.max(m, Math.hypot(t[0], t[1]));
			}
		}
		onW.push(m);
		let ms = 0;
		for (let i = 0; i < ev.re.length; i++) {
			expTail(ev.re[i], ev.im[i], k, t);
			ms = Math.max(ms, Math.hypot(t[0], t[1]));
		}
		onSpec.push(ms);
	}
	return { err, onW, onSpec };
}
