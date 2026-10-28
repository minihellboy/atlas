// Complex linear algebra for the Crouzeix demo (no three.js, testable).
//
// Matrices are n×n, row-major, split into real and imaginary Float64Arrays.
// Everything is small (n ≤ 6), so plain O(n³) loops are the right tool.
//
// Numerical range W(A) = { x*Ax : ‖x‖ = 1 }. For an angle θ let
//   H(θ) = (e^{iθ} A + e^{-iθ} A*) / 2            (Hermitian)
// Then max_{z ∈ W} Re(e^{iθ} z) = λ_max(H(θ)), and if x is a unit top
// eigenvector, z = x*Ax is a boundary point of W with outward normal e^{-iθ}.
// Sweeping θ traces ∂W (Johnson's rotation method).

export interface CMat {
	n: number;
	re: Float64Array;
	im: Float64Array;
}

export function cmat(n: number): CMat {
	return { n, re: new Float64Array(n * n), im: new Float64Array(n * n) };
}

export function copyMat(src: CMat, dst: CMat = cmat(src.n)): CMat {
	dst.re.set(src.re);
	dst.im.set(src.im);
	return dst;
}

export function identity(n: number): CMat {
	const m = cmat(n);
	for (let i = 0; i < n; i++) m.re[i * n + i] = 1;
	return m;
}

export function scaleMat(m: CMat, s: number): CMat {
	for (let k = 0; k < m.re.length; k++) {
		m.re[k] *= s;
		m.im[k] *= s;
	}
	return m;
}

// out = A·B (out must not alias A or B)
export function mul(a: CMat, b: CMat, out: CMat): CMat {
	const n = a.n;
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			let sr = 0, si = 0;
			for (let k = 0; k < n; k++) {
				const ar = a.re[i * n + k], ai = a.im[i * n + k];
				const br = b.re[k * n + j], bi = b.im[k * n + j];
				sr += ar * br - ai * bi;
				si += ar * bi + ai * br;
			}
			out.re[i * n + j] = sr;
			out.im[i * n + j] = si;
		}
	}
	return out;
}

// Polynomial p(z) = Σ c_k z^k, coefficients low → high, complex
export interface Poly {
	re: Float64Array;
	im: Float64Array;
}

export function polyEval(p: Poly, x: number, y: number, out: number[]): number[] {
	let sr = 0, si = 0;
	for (let k = p.re.length - 1; k >= 0; k--) {
		const tr = sr * x - si * y + p.re[k];
		si = sr * y + si * x + p.im[k];
		sr = tr;
	}
	out[0] = sr;
	out[1] = si;
	return out;
}

export function polyAbs(p: Poly, x: number, y: number): number {
	let sr = 0, si = 0;
	for (let k = p.re.length - 1; k >= 0; k--) {
		const tr = sr * x - si * y + p.re[k];
		si = sr * y + si * x + p.im[k];
		sr = tr;
	}
	return Math.sqrt(sr * sr + si * si);
}

// p(A) by Horner
export function polyMat(p: Poly, a: CMat): CMat {
	const n = a.n;
	let acc = cmat(n);
	let tmp = cmat(n);
	for (let k = p.re.length - 1; k >= 0; k--) {
		mul(acc, a, tmp);
		for (let i = 0; i < n; i++) {
			tmp.re[i * n + i] += p.re[k];
			tmp.im[i * n + i] += p.im[k];
		}
		const s = acc;
		acc = tmp;
		tmp = s;
	}
	return acc;
}

// --- Hermitian eigen-decomposition (complex cyclic Jacobi) -------------------

// Diagonalises the Hermitian matrix h in place (h becomes ~diagonal) and
// accumulates the unitary into v (columns are eigenvectors): h_in = V D V*.
// v must hold a unitary on entry (identity, or a warm start — then the caller
// passes h already conjugated: h ← V* h V).
export function jacobiHermitian(h: CMat, v: CMat, maxSweeps = 30, tol = 1e-15): void {
	const n = h.n;
	const hr = h.re, hi = h.im, vr = v.re, vi = v.im;
	for (let sweep = 0; sweep < maxSweeps; sweep++) {
		let off = 0, diag = 0;
		for (let p = 0; p < n; p++) {
			diag += hr[p * n + p] * hr[p * n + p];
			for (let q = p + 1; q < n; q++) off += hr[p * n + q] ** 2 + hi[p * n + q] ** 2;
		}
		if (off <= tol * tol * (diag + 1e-300)) return;
		for (let p = 0; p < n - 1; p++) {
			for (let q = p + 1; q < n; q++) {
				const xr = hr[p * n + q], xi = hi[p * n + q];
				const mag = Math.hypot(xr, xi);
				if (mag < 1e-300) continue;
				// Phase: multiply column q by e^{-iφ} and row q by e^{iφ}, so h[p][q] becomes |h_pq| (real)
				const cr = xr / mag, ci = -xi / mag; // e^{-iφ}
				for (let k = 0; k < n; k++) {
					// column q: h[k][q] *= e^{-iφ}
					let r = hr[k * n + q], i = hi[k * n + q];
					hr[k * n + q] = r * cr - i * ci;
					hi[k * n + q] = r * ci + i * cr;
					// row q: h[q][k] *= e^{iφ}
					r = hr[q * n + k];
					i = hi[q * n + k];
					hr[q * n + k] = r * cr + i * ci;
					hi[q * n + k] = -r * ci + i * cr;
					// V column q *= e^{-iφ}
					r = vr[k * n + q];
					i = vi[k * n + q];
					vr[k * n + q] = r * cr - i * ci;
					vi[k * n + q] = r * ci + i * cr;
				}
				hi[q * n + q] = 0;
				hr[p * n + q] = mag;
				hi[p * n + q] = 0;
				hr[q * n + p] = mag;
				hi[q * n + p] = 0;
				// Real symmetric Jacobi rotation on (p, q)
				const app = hr[p * n + p], aqq = hr[q * n + q];
				const theta = (aqq - app) / (2 * mag);
				const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
				const c = 1 / Math.sqrt(t * t + 1);
				const s = t * c;
				for (let k = 0; k < n; k++) {
					// columns p, q
					const kpR = hr[k * n + p], kpI = hi[k * n + p];
					const kqR = hr[k * n + q], kqI = hi[k * n + q];
					hr[k * n + p] = c * kpR - s * kqR;
					hi[k * n + p] = c * kpI - s * kqI;
					hr[k * n + q] = s * kpR + c * kqR;
					hi[k * n + q] = s * kpI + c * kqI;
				}
				for (let k = 0; k < n; k++) {
					// rows p, q
					const pkR = hr[p * n + k], pkI = hi[p * n + k];
					const qkR = hr[q * n + k], qkI = hi[q * n + k];
					hr[p * n + k] = c * pkR - s * qkR;
					hi[p * n + k] = c * pkI - s * qkI;
					hr[q * n + k] = s * pkR + c * qkR;
					hi[q * n + k] = s * pkI + c * qkI;
				}
				for (let k = 0; k < n; k++) {
					const kpR = vr[k * n + p], kpI = vi[k * n + p];
					const kqR = vr[k * n + q], kqI = vi[k * n + q];
					vr[k * n + p] = c * kpR - s * kqR;
					vi[k * n + p] = c * kpI - s * kqI;
					vr[k * n + q] = s * kpR + c * kqR;
					vi[k * n + q] = s * kpI + c * kqI;
				}
				hr[p * n + q] = 0;
				hr[q * n + p] = 0;
			}
		}
	}
}

// Largest eigenvalue of a Hermitian matrix (input untouched)
export function lambdaMax(h: CMat): number {
	const w = copyMat(h);
	const v = identity(h.n);
	jacobiHermitian(w, v);
	let best = -Infinity;
	for (let i = 0; i < h.n; i++) best = Math.max(best, w.re[i * h.n + i]);
	return best;
}

// Spectral norm ‖M‖₂ = σ_max(M) = sqrt(λ_max(M* M))
export function opNorm(m: CMat): number {
	const n = m.n;
	const g = cmat(n);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			let sr = 0, si = 0;
			for (let k = 0; k < n; k++) {
				// conj(m[k][i]) * m[k][j]
				const ar = m.re[k * n + i], ai = -m.im[k * n + i];
				const br = m.re[k * n + j], bi = m.im[k * n + j];
				sr += ar * br - ai * bi;
				si += ar * bi + ai * br;
			}
			g.re[i * n + j] = sr;
			g.im[i * n + j] = si;
		}
	}
	return Math.sqrt(Math.max(0, lambdaMax(g)));
}

// --- Numerical range boundary --------------------------------------------------

export interface Boundary {
	count: number;
	theta: Float64Array; // direction parameter
	x: Float64Array; // boundary points z = x + iy, counter-clockwise
	y: Float64Array;
	support: Float64Array; // λ_max(H(θ)) = support function of W in direction e^{-iθ}
}

// Workspace reused across calls (n changes rarely)
class Work {
	n = 0;
	h = cmat(1);
	v = cmat(1);
	t = cmat(1);
	ensure(n: number): void {
		if (n === this.n) return;
		this.n = n;
		this.h = cmat(n);
		this.v = cmat(n);
		this.t = cmat(n);
	}
}
const work = new Work();

// Support point for angle θ; v holds the previous unitary as a warm start
// (consecutive angles have nearly the same eigenvectors, so 1–2 sweeps suffice)
function supportPoint(a: CMat, theta: number, w: Work, out: number[]): void {
	const n = a.n;
	const c = Math.cos(theta), s = Math.sin(theta);
	const { h, v, t } = w;
	// h = (e^{iθ} A + e^{-iθ} A*) / 2
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			const ar = a.re[i * n + j], ai = a.im[i * n + j];
			// e^{iθ} a_ij
			const r1 = c * ar - s * ai, i1 = s * ar + c * ai;
			// e^{-iθ} conj(a_ji)
			const br = a.re[j * n + i], bi = -a.im[j * n + i];
			const r2 = c * br + s * bi, i2 = c * bi - s * br;
			t.re[i * n + j] = 0.5 * (r1 + r2);
			t.im[i * n + j] = 0.5 * (i1 + i2);
		}
	}
	// h ← V* t V
	const tv = cmat(n);
	mul(t, v, tv);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			let sr = 0, si = 0;
			for (let k = 0; k < n; k++) {
				const ar = v.re[k * n + i], ai = -v.im[k * n + i];
				const br = tv.re[k * n + j], bi = tv.im[k * n + j];
				sr += ar * br - ai * bi;
				si += ar * bi + ai * br;
			}
			h.re[i * n + j] = sr;
			h.im[i * n + j] = si;
		}
	}
	jacobiHermitian(h, v, 30, 1e-14);
	let top = 0;
	for (let i = 1; i < n; i++) if (h.re[i * n + i] > h.re[top * n + top]) top = i;
	// z = x* A x with x = column `top` of V
	let zr = 0, zi = 0;
	for (let i = 0; i < n; i++) {
		const xr = v.re[i * n + top], xi = -v.im[i * n + top]; // conj(x_i)
		let yr = 0, yi = 0;
		for (let j = 0; j < n; j++) {
			const ar = a.re[i * n + j], ai = a.im[i * n + j];
			const vr = v.re[j * n + top], vi = v.im[j * n + top];
			yr += ar * vr - ai * vi;
			yi += ar * vi + ai * vr;
		}
		zr += xr * yr - xi * yi;
		zi += xr * yi + xi * yr;
	}
	out[0] = zr;
	out[1] = zi;
	out[2] = h.re[top * n + top];
}

export function makeBoundary(count: number): Boundary {
	return {
		count,
		theta: new Float64Array(count),
		x: new Float64Array(count),
		y: new Float64Array(count),
		support: new Float64Array(count),
	};
}

// Trace ∂W(A) at `count` equally spaced directions. θ_k = −2πk/count makes the
// outward normal e^{−iθ} turn counter-clockwise, so the points run CCW.
export function numericalRange(a: CMat, b: Boundary): Boundary {
	work.ensure(a.n);
	const v = work.v;
	v.re.fill(0);
	v.im.fill(0);
	for (let i = 0; i < a.n; i++) v.re[i * a.n + i] = 1;
	const out = [0, 0, 0];
	for (let k = 0; k < b.count; k++) {
		const th = (-2 * Math.PI * k) / b.count;
		supportPoint(a, th, work, out);
		b.theta[k] = th;
		b.x[k] = out[0];
		b.y[k] = out[1];
		b.support[k] = out[2];
	}
	return b;
}

// Numerical radius w(A) = max_θ λ_max(H(θ)) (sampled; exact up to O(h²))
export function numericalRadius(b: Boundary): number {
	let w = 0;
	for (let k = 0; k < b.count; k++) w = Math.max(w, Math.hypot(b.x[k], b.y[k]));
	return w;
}

// max |p| over W = max over ∂W (maximum modulus principle). The polygon through
// the sampled boundary points is inscribed in W (W is convex), so the max over
// its edges is a lower bound for the true max; edges are subdivided, and the
// best edge pair is then re-sampled with `refine` extra directions.
export interface MaxResult {
	value: number;
	x: number;
	y: number;
}

export function maxOnPolygon(p: Poly, b: Boundary, sub: number, res: MaxResult): number {
	let best = -1, bx = 0, by = 0, bk = 0;
	for (let k = 0; k < b.count; k++) {
		const k2 = (k + 1) % b.count;
		const x0 = b.x[k], y0 = b.y[k], x1 = b.x[k2], y1 = b.y[k2];
		for (let s = 0; s < sub; s++) {
			const t = s / sub;
			const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
			const m = polyAbs(p, x, y);
			if (m > best) {
				best = m;
				bx = x;
				by = y;
				bk = k;
			}
		}
	}
	res.value = best;
	res.x = bx;
	res.y = by;
	return bk;
}

export function maxOnW(p: Poly, a: CMat, b: Boundary, res: MaxResult, sub = 4, refine = 24): MaxResult {
	const k = maxOnPolygon(p, b, sub, res);
	if (refine <= 0) return res;
	// Re-sample directions between θ_{k−1} and θ_{k+1}
	work.ensure(a.n);
	const n = a.n;
	const v = work.v;
	v.re.fill(0);
	v.im.fill(0);
	for (let i = 0; i < n; i++) v.re[i * n + i] = 1;
	const step = (2 * Math.PI) / b.count;
	const th0 = b.theta[k] + step; // previous direction (θ decreases with k)
	const out = [0, 0, 0];
	let px = NaN, py = NaN;
	for (let j = 0; j <= 2 * refine; j++) {
		const th = th0 - (j * step) / refine;
		supportPoint(a, th, work, out);
		if (!Number.isNaN(px)) {
			for (let s = 0; s < sub; s++) {
				const t = s / sub;
				const x = px + (out[0] - px) * t, y = py + (out[1] - py) * t;
				const m = polyAbs(p, x, y);
				if (m > res.value) {
					res.value = m;
					res.x = x;
					res.y = y;
				}
			}
		}
		px = out[0];
		py = out[1];
	}
	return res;
}

// --- Eigenvalues (Faddeev–LeVerrier + Aberth/Durand–Kerner) ----------------

// Characteristic polynomial coefficients det(zI − A) = z^n + c_{n−1} z^{n−1} + … + c_0
export function charPoly(a: CMat): Poly {
	const n = a.n;
	const cr = new Float64Array(n + 1), ci = new Float64Array(n + 1);
	cr[n] = 1;
	let m = cmat(n); // M_0 = 0
	const am = cmat(n);
	for (let k = 1; k <= n; k++) {
		// M_k = A M_{k−1} + c_{n−k+1} I
		mul(a, m, am);
		const next = copyMat(am);
		for (let i = 0; i < n; i++) {
			next.re[i * n + i] += cr[n - k + 1];
			next.im[i * n + i] += ci[n - k + 1];
		}
		m = next;
		// c_{n−k} = −tr(A M_k) / k
		mul(a, m, am);
		let tr = 0, ti = 0;
		for (let i = 0; i < n; i++) {
			tr += am.re[i * n + i];
			ti += am.im[i * n + i];
		}
		cr[n - k] = -tr / k;
		ci[n - k] = -ti / k;
	}
	return { re: cr, im: ci };
}

// Roots of a monic polynomial by Durand–Kerner
export function polyRoots(p: Poly): { re: Float64Array; im: Float64Array } {
	const n = p.re.length - 1;
	const zr = new Float64Array(n), zi = new Float64Array(n);
	let scale = 0;
	for (let k = 0; k < n; k++) scale = Math.max(scale, Math.pow(Math.hypot(p.re[k], p.im[k]), 1 / (n - k)));
	scale = Math.max(scale, 1e-3);
	for (let k = 0; k < n; k++) {
		const ang = (2 * Math.PI * k) / n + 0.4;
		zr[k] = scale * Math.cos(ang);
		zi[k] = scale * Math.sin(ang);
	}
	const val = [0, 0];
	for (let it = 0; it < 800; it++) {
		let moved = 0;
		for (let k = 0; k < n; k++) {
			polyEval(p, zr[k], zi[k], val);
			let dr = 1, di = 0;
			for (let j = 0; j < n; j++) {
				if (j === k) continue;
				const er = zr[k] - zr[j], ei = zi[k] - zi[j];
				const tr = dr * er - di * ei;
				di = dr * ei + di * er;
				dr = tr;
			}
			const den = dr * dr + di * di;
			if (den < 1e-300) {
				zr[k] += 1e-8;
				continue;
			}
			const qr = (val[0] * dr + val[1] * di) / den, qi = (val[1] * dr - val[0] * di) / den;
			zr[k] -= qr;
			zi[k] -= qi;
			moved = Math.max(moved, Math.hypot(qr, qi));
		}
		if (moved < 1e-13 * scale) break;
	}
	return { re: zr, im: zi };
}

export function eigenvalues(a: CMat): { re: Float64Array; im: Float64Array } {
	return polyRoots(charPoly(a));
}

// --- Random helpers ----------------------------------------------------------

export function mulberry32(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function gauss(rand: () => number): number {
	const u = Math.max(rand(), 1e-12);
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export function randomMat(n: number, rand: () => number): CMat {
	const m = cmat(n);
	for (let k = 0; k < n * n; k++) {
		m.re[k] = gauss(rand) / Math.sqrt(2 * n);
		m.im[k] = gauss(rand) / Math.sqrt(2 * n);
	}
	return m;
}

// Random unitary via Gram–Schmidt on a Gaussian matrix (columns)
export function randomUnitary(n: number, rand: () => number): CMat {
	const m = randomMat(n, rand);
	for (let j = 0; j < n; j++) {
		for (let i = 0; i < j; i++) {
			let dr = 0, di = 0; // <col_i, col_j>
			for (let k = 0; k < n; k++) {
				const ar = m.re[k * n + i], ai = -m.im[k * n + i];
				const br = m.re[k * n + j], bi = m.im[k * n + j];
				dr += ar * br - ai * bi;
				di += ar * bi + ai * br;
			}
			for (let k = 0; k < n; k++) {
				const ar = m.re[k * n + i], ai = m.im[k * n + i];
				m.re[k * n + j] -= dr * ar - di * ai;
				m.im[k * n + j] -= dr * ai + di * ar;
			}
		}
		let nn = 0;
		for (let k = 0; k < n; k++) nn += m.re[k * n + j] ** 2 + m.im[k * n + j] ** 2;
		nn = Math.sqrt(nn);
		for (let k = 0; k < n; k++) {
			m.re[k * n + j] /= nn;
			m.im[k * n + j] /= nn;
		}
	}
	return m;
}

// U D U* with D = diag(eig) and a random unitary U
export function normalMat(eigRe: ArrayLike<number>, eigIm: ArrayLike<number>, rand: () => number): CMat {
	return unitaryConj(randomUnitary(eigRe.length, rand), eigRe, eigIm);
}

// U D U* for a given unitary U
export function unitaryConj(u: CMat, eigRe: ArrayLike<number>, eigIm: ArrayLike<number>): CMat {
	const n = eigRe.length;
	const ud = cmat(n);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			const ar = u.re[i * n + j], ai = u.im[i * n + j];
			ud.re[i * n + j] = ar * eigRe[j] - ai * eigIm[j];
			ud.im[i * n + j] = ar * eigIm[j] + ai * eigRe[j];
		}
	}
	const out = cmat(n);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			let sr = 0, si = 0;
			for (let k = 0; k < n; k++) {
				const ar = ud.re[i * n + k], ai = ud.im[i * n + k];
				const br = u.re[j * n + k], bi = -u.im[j * n + k];
				sr += ar * br - ai * bi;
				si += ar * bi + ai * br;
			}
			out.re[i * n + j] = sr;
			out.im[i * n + j] = si;
		}
	}
	return out;
}

// Shift (nilpotent Jordan block) S with ones on the superdiagonal
export function shift(n: number): CMat {
	const m = cmat(n);
	for (let i = 0; i + 1 < n; i++) m.re[i * n + i + 1] = 1;
	return m;
}

// --- The Crouzeix ratio ---------------------------------------------------------

export interface Evaluation {
	norm: number; // ‖p(A)‖₂
	maxW: number; // max_{z ∈ W(A)} |p(z)|
	ratio: number;
	argmax: MaxResult;
}

export function crouzeixRatio(p: Poly, a: CMat, b: Boundary, refine = 24): Evaluation {
	const norm = opNorm(polyMat(p, a));
	const argmax = maxOnW(p, a, b, { value: 0, x: 0, y: 0 }, 4, refine);
	return { norm, maxW: argmax.value, ratio: norm / Math.max(argmax.value, 1e-300), argmax };
}
