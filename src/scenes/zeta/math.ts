// Numerics for the Riemann zeta demo. Plain numbers only (no three.js), so
// the evaluator can be checked on its own against reference values.

// --- Euler–Maclaurin -----------------------------------------------------------

// ζ(s) = Σ_{n<N} n^(-s) + N^(1-s)/(s-1) + N^(-s)/2
//        + Σ_{k=1..M} B_2k/(2k)! · s(s+1)···(s+2k-2) · N^(-s-2k+1) + R_M
// is valid for every s ≠ 1 with Re s > 1 - 2M. Since B_2k/(2k)! ≈ 2(2π)^(-2k),
// consecutive correction terms shrink like |s+2k|² / (2πN)², so choosing N a
// few times larger than |s|/(2π) makes the tail negligible. Here N grows with
// the height t. The display uses −1 ≤ σ ≤ 2, |t| ≤ 80; reference tests cover
// that rectangle. Cancellation and rounding still limit accuracy, especially
// left of the critical strip. These are approximations, not interval bounds.

const M = 10;

// B_2k / (2k)! for k = 1..M
const EM_COEFF = (() => {
	const bernoulli = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510, 43867 / 798, -174611 / 330];
	const out = new Float64Array(M);
	let factorial = 1;
	for (let k = 1; k <= M; k++) {
		factorial *= (2 * k - 1) * (2 * k);
		out[k - 1] = bernoulli[k - 1] / factorial;
	}
	return out;
})();

// Number of directly summed terms for height t
export function termsFor(t: number): number {
	return Math.ceil((1.5 * (Math.abs(t) + 2 * M + 2)) / Math.PI) + 1;
}

export interface Complex {
	re: number;
	im: number;
}

// Euler–Maclaurin remainder terms given N^(-s) = (nsRe, nsIm). Writes
// N^(1-s)/(s-1) + N^(-s)/2 + Σ_k (...) into out.
function emTail(sr: number, si: number, N: number, nsRe: number, nsIm: number, out: Complex): void {
	// N^(1-s)/(s-1) = N·N^(-s) / (s-1)
	const dr = sr - 1;
	const den = dr * dr + si * si;
	let re = (N * (nsRe * dr + nsIm * si)) / den;
	let im = (N * (nsIm * dr - nsRe * si)) / den;

	re += 0.5 * nsRe;
	im += 0.5 * nsIm;

	// Σ_k c_k · P_k · N^(1-2k), with P_1 = s and P_k = P_{k-1}(s+2k-3)(s+2k-2)
	let pr = sr;
	let pi = si;
	let invN = 1 / N; // N^(1-2k)
	const invN2 = invN * invN;
	let accRe = 0;
	let accIm = 0;
	for (let k = 1; k <= M; k++) {
		if (k > 1) {
			const ar = sr + 2 * k - 3;
			const br = sr + 2 * k - 2;
			// (ar + i si)(br + i si)
			const qr = ar * br - si * si;
			const qi = si * (ar + br);
			const npr = pr * qr - pi * qi;
			pi = pr * qi + pi * qr;
			pr = npr;
			invN *= invN2;
		}
		const c = EM_COEFF[k - 1] * invN;
		accRe += c * pr;
		accIm += c * pi;
	}
	re += accRe * nsRe - accIm * nsIm;
	im += accRe * nsIm + accIm * nsRe;

	out.re = re;
	out.im = im;
}

const _tail: Complex = { re: 0, im: 0 };

// ζ(σ + it) at a single point
export function zeta(sigma: number, t: number, out: Complex): Complex {
	if (sigma === 1 && t === 0) {
		out.re = Infinity;
		out.im = 0;
		return out;
	}
	const N = termsFor(t);
	let re = 0;
	let im = 0;
	for (let n = 1; n < N; n++) {
		// n^(-s) = n^(-σ) · e^(-it ln n)
		const ln = Math.log(n);
		const mag = Math.exp(-sigma * ln);
		re += mag * Math.cos(t * ln);
		im -= mag * Math.sin(t * ln);
	}
	const lnN = Math.log(N);
	const magN = Math.exp(-sigma * lnN);
	emTail(sigma, t, N, magN * Math.cos(t * lnN), -magN * Math.sin(t * lnN), _tail);
	out.re = re + _tail.re;
	out.im = im + _tail.im;
	return out;
}

// --- Grid evaluation -----------------------------------------------------------

// ζ on the grid sigmas × ts, row-major in t (index = j·sigmas.length + i).
// n^(-σ) depends only on the column and e^(-it ln n) only on the row, so the
// inner loop is just multiply-adds.
export function zetaGrid(sigmas: Float64Array, ts: Float64Array, outRe: Float64Array, outIm: Float64Array): void {
	const nx = sigmas.length;
	let maxN = 0;
	for (let j = 0; j < ts.length; j++) maxN = Math.max(maxN, termsFor(ts[j]));

	// pow[i·(maxN+1) + n] = n^(-σ_i)
	const stride = maxN + 1;
	const pow = new Float64Array(nx * stride);
	for (let i = 0; i < nx; i++) {
		for (let n = 1; n <= maxN; n++) pow[i * stride + n] = Math.exp(-sigmas[i] * Math.log(n));
	}

	const cos = new Float64Array(stride);
	const sin = new Float64Array(stride);

	for (let j = 0; j < ts.length; j++) {
		const t = ts[j];
		const N = termsFor(t);
		for (let n = 1; n <= N; n++) {
			const a = t * Math.log(n);
			cos[n] = Math.cos(a);
			sin[n] = Math.sin(a);
		}

		for (let i = 0; i < nx; i++) {
			const sigma = sigmas[i];
			const k = j * nx + i;
			if (t === 0 && sigma === 1) {
				// Finite rendering sentinel at the pole only. Nearby finite values
				// must still be evaluated; scalar zeta(1, 0) returns Infinity.
				outRe[k] = 1e9;
				outIm[k] = 0;
				continue;
			}
			const base = i * stride;
			let re = 0;
			let im = 0;
			for (let n = 1; n < N; n++) {
				const mag = pow[base + n];
				re += mag * cos[n];
				im -= mag * sin[n];
			}
			const magN = pow[base + N];
			emTail(sigma, t, N, magN * cos[N], -magN * sin[N], _tail);
			outRe[k] = re + _tail.re;
			outIm[k] = im + _tail.im;
		}
	}
}

// --- Hardy Z-function ----------------------------------------------------------

// Riemann–Siegel theta θ(t) = arg Γ(1/4 + it/2) − (t/2) ln π, using the
// continuous branch of arg Γ (θ(0) = 0). Γ(z) = Γ(z+8) / (z(z+1)···(z+7)).
// Eight Stirling correction terms make truncation negligible for this display;
// the final subtraction still incurs ordinary floating-point rounding error.
export function theta(t: number): number {
	const x = 0.25;
	const y = t / 2;

	let argShift = 0;
	for (let k = 0; k < 8; k++) argShift += Math.atan2(y, x + k);

	// w = z + 8; Im[(w − 1/2) ln w − w + Σ B_2k / (2k(2k−1)w^(2k−1))]
	const wr = x + 8;
	const wi = y;
	const lnAbs = 0.5 * Math.log(wr * wr + wi * wi);
	const arg = Math.atan2(wi, wr);
	let im = (wr - 0.5) * arg + wi * lnAbs - wi;

	// Powers of 1/w
	const d = wr * wr + wi * wi;
	const ir = wr / d;
	const ii = -wi / d;
	let pr = ir;
	let pi = ii;
	const i2r = ir * ir - ii * ii;
	const i2i = 2 * ir * ii;
	const coeffs = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188, -691 / 360360, 1 / 156, -3617 / 122400];
	for (let k = 0; k < coeffs.length; k++) {
		im += coeffs[k] * pi;
		const npr = pr * i2r - pi * i2i;
		pi = pr * i2i + pi * i2r;
		pr = npr;
	}

	return im - argShift - (t / 2) * Math.log(Math.PI);
}

const _z: Complex = { re: 0, im: 0 };

// Z(t) = e^(iθ(t)) ζ(1/2 + it) is real for real t, and |Z(t)| = |ζ(1/2 + it)|,
// so the zeros coincide. Only odd-multiplicity zeros change sign.
export function hardyZ(t: number): number {
	zeta(0.5, t, _z);
	const th = theta(t);
	return Math.cos(th) * _z.re - Math.sin(th) * _z.im;
}

// Imaginary part of e^(iθ)ζ(1/2+it), which should vanish; used by the checks
export function hardyZImag(t: number): number {
	zeta(0.5, t, _z);
	const th = theta(t);
	return Math.sin(th) * _z.re + Math.cos(th) * _z.im;
}

// Numerically locate sign-changing zeros on 0 < t ≤ T, also retaining exact
// floating-point zeros at sample boundaries. The default step resolves all 21
// reference zeros below the display's T ≤ 80. This does not certify completeness,
// detect every even-multiplicity zero, or search away from the critical line.
export function criticalZeros(T: number, step = 0.02): number[] {
	if (!Number.isFinite(T) || T < 0 || !Number.isFinite(step) || step <= 0) {
		throw new RangeError('Expected finite T ≥ 0 and a finite positive scan step');
	}
	const zeros: number[] = [];
	let a = 0;
	let za = hardyZ(a);
	while (a < T) {
		const b = Math.min(a + step, T);
		if (b === a) throw new RangeError('Scan step is too small to advance at this height');
		const zb = hardyZ(b);
		if (zb === 0) {
			zeros.push(b);
		} else if (za !== 0 && Math.sign(za) !== Math.sign(zb)) {
			let lo = a;
			let hi = b;
			let zlo = za;
			for (let k = 0; k < 50; k++) {
				const mid = 0.5 * (lo + hi);
				const zm = hardyZ(mid);
				if (zlo * zm <= 0) hi = mid;
				else {
					lo = mid;
					zlo = zm;
				}
			}
			zeros.push(0.5 * (lo + hi));
		}
		a = b;
		za = zb;
	}
	return zeros;
}
