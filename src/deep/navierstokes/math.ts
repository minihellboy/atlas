// Pure numerics behind the Navier–Stokes deep dive (no DOM): a radix-2 FFT,
// a pseudo-spectral 2D Navier–Stokes solver on the torus, the
// Constantin–Lax–Majda model with its exact solution, the Beale–Kato–Majda
// integral, norms of a self-similar core, and the lattice sums from the
// Lean-vs-paper audit, plus exact cancellation and phase-averaging examples.

// --- FFT ----------------------------------------------------------------------

const TWIDDLES = new Map<number, { cos: Float64Array; sin: Float64Array; rev: Uint32Array }>();

function plan(n: number): { cos: Float64Array; sin: Float64Array; rev: Uint32Array } {
	let p = TWIDDLES.get(n);
	if (p) return p;
	if (n & (n - 1)) throw new Error(`FFT size ${n} is not a power of two`);
	const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n);
	for (let i = 0; i < n / 2; i++) {
		cos[i] = Math.cos((2 * Math.PI * i) / n);
		sin[i] = Math.sin((2 * Math.PI * i) / n);
	}
	const bits = Math.log2(n);
	for (let i = 0; i < n; i++) {
		let r = 0;
		for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
		rev[i] = r;
	}
	p = { cos, sin, rev };
	TWIDDLES.set(n, p);
	return p;
}

// In-place complex FFT of (re, im) at stride s from offset o, length n.
// Forward uses e^{−2πi jk/n}; inverse uses e^{+2πi jk/n} and does NOT divide by n.
export function fft(re: Float64Array, im: Float64Array, n: number, inverse = false, o = 0, s = 1): void {
	const { cos, sin, rev } = plan(n);
	for (let i = 0; i < n; i++) {
		const j = rev[i];
		if (j > i) {
			const a = o + i * s, b = o + j * s;
			let t = re[a]; re[a] = re[b]; re[b] = t;
			t = im[a]; im[a] = im[b]; im[b] = t;
		}
	}
	const sign = inverse ? 1 : -1;
	for (let size = 2; size <= n; size <<= 1) {
		const half = size >> 1, step = n / size;
		for (let start = 0; start < n; start += size) {
			for (let k = 0; k < half; k++) {
				const wr = cos[k * step], wi = sign * sin[k * step];
				const a = o + (start + k) * s, b = a + half * s;
				const xr = re[b] * wr - im[b] * wi;
				const xi = re[b] * wi + im[b] * wr;
				re[b] = re[a] - xr;
				im[b] = im[a] - xi;
				re[a] += xr;
				im[a] += xi;
			}
		}
	}
}

// 2D FFT of an N×N row-major array (index = y·N + x). Inverse divides by N².
export function fft2(re: Float64Array, im: Float64Array, N: number, inverse = false): void {
	for (let y = 0; y < N; y++) fft(re, im, N, inverse, y * N, 1);
	for (let x = 0; x < N; x++) fft(re, im, N, inverse, x, N);
	if (inverse) {
		const s = 1 / (N * N);
		for (let i = 0; i < N * N; i++) {
			re[i] *= s;
			im[i] *= s;
		}
	}
}

// Integer wavenumber of FFT index i on a 2π-periodic grid of size n
export const wavenumber = (i: number, n: number): number => (i < n / 2 ? i : i - n);

// --- 2D Navier–Stokes, vorticity form, on [0, 2π)² ------------------------------
//   ω_t + u·∇ω = ν Δω,   u = (∂_y ψ, −∂_x ψ),   −Δψ = ω
// Pseudo-spectral, 2/3-rule dealiasing, RK4 with an integrating factor for the
// viscous term (so a single Fourier mode decays exactly like e^{−ν|k|²t}).

export type Initial = 'vortices' | 'shear' | 'taylor' | 'merger';

export class NS2D {
	readonly N: number;
	nu: number;
	t = 0;
	// Spectral vorticity
	wr: Float64Array;
	wi: Float64Array;
	private kx: Float64Array;
	private ky: Float64Array;
	private k2: Float64Array;
	private mask: Uint8Array;
	private s: Float64Array[]; // scratch spectral arrays
	private p: Float64Array[]; // scratch physical/complex arrays

	constructor(N: number, nu: number) {
		this.N = N;
		this.nu = nu;
		const M = N * N;
		this.wr = new Float64Array(M);
		this.wi = new Float64Array(M);
		this.kx = new Float64Array(M);
		this.ky = new Float64Array(M);
		this.k2 = new Float64Array(M);
		this.mask = new Uint8Array(M);
		const cut = N / 3;
		for (let y = 0; y < N; y++)
			for (let x = 0; x < N; x++) {
				const i = y * N + x, kx = wavenumber(x, N), ky = wavenumber(y, N);
				this.kx[i] = kx;
				this.ky[i] = ky;
				this.k2[i] = kx * kx + ky * ky;
				this.mask[i] = Math.abs(kx) < cut && Math.abs(ky) < cut ? 1 : 0;
			}
		this.s = Array.from({ length: 12 }, () => new Float64Array(M));
		this.p = Array.from({ length: 4 }, () => new Float64Array(M));
	}

	// Load a physical vorticity field (row-major, y·N + x)
	setVorticity(w: Float64Array): void {
		this.wr.set(w);
		this.wi.fill(0);
		fft2(this.wr, this.wi, this.N);
		for (let i = 0; i < this.wr.length; i++) {
			if (!this.mask[i] || this.k2[i] === 0) {
				this.wr[i] = 0;
				this.wi[i] = 0;
			}
		}
		this.t = 0;
	}

	// Nonlinear term −P(u·∇ω) in spectral space, written to (or, oi)
	private rhs(ar: Float64Array, ai: Float64Array, or: Float64Array, oi: Float64Array): void {
		const N = this.N, M = N * N;
		const [ur, ui, gr, gi] = this.p;
		const { kx, ky, k2 } = this;
		for (let i = 0; i < M; i++) {
			const inv = k2[i] > 0 ? 1 / k2[i] : 0;
			const pr = ar[i] * inv, pi = ai[i] * inv; // ψ̂
			// û + i v̂ = (kx + i ky) ψ̂   (u = ∂_y ψ, v = −∂_x ψ)
			ur[i] = kx[i] * pr - ky[i] * pi;
			ui[i] = kx[i] * pi + ky[i] * pr;
			// ω̂_x + i ω̂_y = (i kx − ky) ω̂
			gr[i] = -kx[i] * ai[i] - ky[i] * ar[i];
			gi[i] = kx[i] * ar[i] - ky[i] * ai[i];
		}
		fft2(ur, ui, N, true); // ur = u, ui = v
		fft2(gr, gi, N, true); // gr = ω_x, gi = ω_y
		for (let i = 0; i < M; i++) {
			or[i] = -(ur[i] * gr[i] + ui[i] * gi[i]);
			oi[i] = 0;
		}
		fft2(or, oi, N);
		for (let i = 0; i < M; i++)
			if (!this.mask[i]) {
				or[i] = 0;
				oi[i] = 0;
			}
	}

	step(dt: number): void {
		const M = this.N * this.N, nu = this.nu, { k2, wr, wi } = this;
		const [k1r, k1i, k2r, k2i, k3r, k3i, k4r, k4i, tr, ti] = this.s;
		const E2 = (i: number): number => Math.exp(-nu * k2[i] * dt * 0.5);
		this.rhs(wr, wi, k1r, k1i);
		for (let i = 0; i < M; i++) {
			const e = E2(i);
			tr[i] = e * (wr[i] + 0.5 * dt * k1r[i]);
			ti[i] = e * (wi[i] + 0.5 * dt * k1i[i]);
		}
		this.rhs(tr, ti, k2r, k2i);
		for (let i = 0; i < M; i++) {
			const e = E2(i);
			tr[i] = e * wr[i] + 0.5 * dt * k2r[i];
			ti[i] = e * wi[i] + 0.5 * dt * k2i[i];
		}
		this.rhs(tr, ti, k3r, k3i);
		for (let i = 0; i < M; i++) {
			const e = E2(i), ee = e * e;
			tr[i] = ee * wr[i] + dt * e * k3r[i];
			ti[i] = ee * wi[i] + dt * e * k3i[i];
		}
		this.rhs(tr, ti, k4r, k4i);
		for (let i = 0; i < M; i++) {
			const e = E2(i), ee = e * e;
			wr[i] = ee * wr[i] + (dt / 6) * (ee * k1r[i] + 2 * e * (k2r[i] + k3r[i]) + k4r[i]);
			wi[i] = ee * wi[i] + (dt / 6) * (ee * k1i[i] + 2 * e * (k2i[i] + k3i[i]) + k4i[i]);
		}
		this.t += dt;
	}

	// Domain averages: energy ½⟨|u|²⟩ and enstrophy ½⟨ω²⟩, via Parseval
	diagnostics(): { energy: number; enstrophy: number } {
		const M = this.N * this.N, norm = 1 / (M * M);
		let e = 0, z = 0;
		for (let i = 0; i < M; i++) {
			const a = this.wr[i] * this.wr[i] + this.wi[i] * this.wi[i];
			z += a;
			if (this.k2[i] > 0) e += a / this.k2[i];
		}
		return { energy: 0.5 * e * norm, enstrophy: 0.5 * z * norm };
	}

	// Physical vorticity into out; also returns (max |ω|, max |u|)
	vorticity(out: Float64Array): { maxW: number; maxU: number } {
		const M = this.N * this.N, [ar, ai, ur, ui] = this.p;
		ar.set(this.wr);
		ai.set(this.wi);
		fft2(ar, ai, this.N, true);
		let maxW = 0;
		for (let i = 0; i < M; i++) {
			out[i] = ar[i];
			maxW = Math.max(maxW, Math.abs(ar[i]));
		}
		for (let i = 0; i < M; i++) {
			const inv = this.k2[i] > 0 ? 1 / this.k2[i] : 0;
			const pr = this.wr[i] * inv, pi = this.wi[i] * inv;
			ur[i] = this.kx[i] * pr - this.ky[i] * pi;
			ui[i] = this.kx[i] * pi + this.ky[i] * pr;
		}
		fft2(ur, ui, this.N, true);
		let maxU = 0;
		for (let i = 0; i < M; i++) maxU = Math.max(maxU, Math.hypot(ur[i], ui[i]));
		return { maxW, maxU };
	}
}

export function rng(seed: number): () => number {
	let s = seed >>> 0 || 1;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Initial vorticity fields on the N×N grid of [0, 2π)²
export function initialVorticity(kind: Initial, N: number, seed = 1): Float64Array {
	const w = new Float64Array(N * N), h = (2 * Math.PI) / N, TAU = 2 * Math.PI;
	const wrap = (d: number): number => d - TAU * Math.round(d / TAU);
	const gauss = (cx: number, cy: number, r: number, amp: number): void => {
		for (let y = 0; y < N; y++)
			for (let x = 0; x < N; x++) {
				const dx = wrap(x * h - cx), dy = wrap(y * h - cy);
				w[y * N + x] += amp * Math.exp(-(dx * dx + dy * dy) / (r * r));
			}
	};
	if (kind === 'taylor') {
		// ω = 2 sin(kx) sin(ky), k = 2: a steady Euler state, so under Navier–Stokes it just decays like e^{−2νk²t}
		for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) w[y * N + x] = 2 * Math.sin(2 * x * h) * Math.sin(2 * y * h);
	} else if (kind === 'shear') {
		// Double shear layer (Bell–Colella–Glaz): u = tanh((y − π/2)/ρ) or tanh((3π/2 − y)/ρ), v = δ sin x
		const rho = Math.PI / 12, delta = 0.05;
		for (let y = 0; y < N; y++)
			for (let x = 0; x < N; x++) {
				const Y = y * h;
				const s = Y <= Math.PI ? 1 / Math.cosh((Y - Math.PI / 2) / rho) : 1 / Math.cosh((1.5 * Math.PI - Y) / rho);
				const uy = (Y <= Math.PI ? 1 : -1) * (s * s) / rho;
				w[y * N + x] = delta * Math.cos(x * h) - uy;
			}
	} else if (kind === 'merger') {
		gauss(Math.PI - 0.55, Math.PI, 0.42, 4);
		gauss(Math.PI + 0.55, Math.PI, 0.42, 4);
	} else {
		const r = rng(seed);
		// Seven pairs of equal and opposite vortices, so the mean vorticity is zero
		for (let k = 0; k < 7; k++) {
			const rad = 0.28 + 0.2 * r(), amp = 3 + 3 * r();
			gauss(r() * TAU, r() * TAU, rad, amp);
			gauss(r() * TAU, r() * TAU, rad, -amp);
		}
	}
	let mean = 0;
	for (let i = 0; i < w.length; i++) mean += w[i];
	mean /= w.length;
	for (let i = 0; i < w.length; i++) w[i] -= mean;
	return w;
}

// --- Constantin–Lax–Majda: ω_t = ω Hω on the circle ----------------------------
// H is the periodic Hilbert transform, Ĥf(k) = −i sign(k) f̂(k), so H cos = sin.
// Exact solution (CLM 1985): ω(x,t) = 4ω₀ / ((2 − tHω₀)² + t²ω₀²).

export function hilbert(f: Float64Array): Float64Array {
	const n = f.length, re = Float64Array.from(f), im = new Float64Array(n);
	fft(re, im, n);
	for (let k = 0; k < n; k++) {
		const kk = wavenumber(k, n);
		const sg = Math.sign(kk); // −i·sign(k)·(a + ib) = sign(k)·(b − ia)
		const a = re[k], b = im[k];
		re[k] = sg * b;
		im[k] = -sg * a;
		if (k === n / 2) {
			re[k] = 0;
			im[k] = 0;
		}
	}
	fft(re, im, n, true);
	for (let k = 0; k < n; k++) re[k] /= n;
	return re;
}

export function clmExact(w0: Float64Array, hw0: Float64Array, t: number, out: Float64Array): Float64Array {
	for (let i = 0; i < w0.length; i++) {
		const a = 2 - t * hw0[i], b = t * w0[i];
		out[i] = (4 * w0[i]) / (a * a + b * b);
	}
	return out;
}

// Blowup time T* = 2 / max{Hω₀(x) : ω₀(x) = 0}, from sign changes of ω₀ on the grid
export function clmBlowupTime(w0: Float64Array, hw0: Float64Array): number {
	const n = w0.length;
	let best = 0;
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		if (w0[i] === 0) best = Math.max(best, hw0[i]);
		else if (w0[i] * w0[j] < 0) {
			const s = w0[i] / (w0[i] - w0[j]);
			best = Math.max(best, hw0[i] + s * (hw0[j] - hw0[i]));
		}
	}
	return best > 0 ? 2 / best : Infinity;
}

// Pseudo-spectral RK4 for CLM with 2/3 dealiasing, advanced incrementally.
// `resolved` turns false once the top third of the retained spectrum holds
// more than `tol` of the norm: past that point the grid cannot be trusted.
export class CLMSolver {
	w: Float64Array;
	t = 0;
	resolved = true;
	constructor(w0: Float64Array, readonly tol = 1e-4) {
		this.w = Float64Array.from(w0);
	}
	private rhs(f: Float64Array): Float64Array {
		const hf = hilbert(f);
		for (let i = 0; i < f.length; i++) hf[i] *= f[i];
		return dealias(hf);
	}
	private rk4(h: number): void {
		const f = this.w, n = f.length, tmp = new Float64Array(n);
		const k1 = this.rhs(f);
		for (let i = 0; i < n; i++) tmp[i] = f[i] + 0.5 * h * k1[i];
		const k2 = this.rhs(tmp);
		for (let i = 0; i < n; i++) tmp[i] = f[i] + 0.5 * h * k2[i];
		const k3 = this.rhs(tmp);
		for (let i = 0; i < n; i++) tmp[i] = f[i] + h * k3[i];
		const k4 = this.rhs(tmp);
		for (let i = 0; i < n; i++) f[i] += (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
		this.t += h;
	}
	// Advance towards `target`, taking at most maxSteps steps; returns true on arrival
	advance(target: number, maxSteps = Infinity): boolean {
		for (let s = 0; s < maxSteps && this.resolved; s++) {
			if (this.t >= target) return true;
			let max = 0;
			for (let i = 0; i < this.w.length; i++) max = Math.max(max, Math.abs(this.w[i]));
			const dt = Math.min(0.02 / max, 0.002, target - this.t);
			this.rk4(dt);
			if (s % 8 === 0 && tail(this.w) > this.tol) this.resolved = false;
		}
		return this.t >= target;
	}
}

// Snapshots of the CLM solution at increasing times, as far as the grid resolves it
export function clmSolve(w0: Float64Array, times: number[], tol = 1e-4): { t: number; w: Float64Array }[] {
	const solver = new CLMSolver(w0, tol), out: { t: number; w: Float64Array }[] = [];
	for (const t of times) {
		solver.advance(t);
		if (!solver.resolved || tail(solver.w) > tol) break;
		out.push({ t: solver.t, w: Float64Array.from(solver.w) });
	}
	return out;
}

function dealias(f: Float64Array): Float64Array {
	const n = f.length, re = Float64Array.from(f), im = new Float64Array(n);
	fft(re, im, n);
	for (let k = 0; k < n; k++)
		if (Math.abs(wavenumber(k, n)) >= n / 3) {
			re[k] = 0;
			im[k] = 0;
		}
	fft(re, im, n, true);
	for (let k = 0; k < n; k++) re[k] /= n;
	return re;
}

// Fraction of the spectral energy in the top third of the retained band
export function tail(f: Float64Array): number {
	const n = f.length, re = Float64Array.from(f), im = new Float64Array(n);
	fft(re, im, n);
	let all = 0, top = 0;
	for (let k = 0; k < n; k++) {
		const kk = Math.abs(wavenumber(k, n)), a = re[k] * re[k] + im[k] * im[k];
		all += a;
		if (kk >= (2 * n) / 9 && kk < n / 3) top += a;
	}
	return all > 0 ? Math.sqrt(top / all) : 0;
}

// --- Beale–Kato–Majda ------------------------------------------------------------
// With ‖ω(t)‖∞ = (T − t)^{−α}, the integral ∫₀^t ‖ω‖∞ ds

export function bkmExact(alpha: number, T: number, t: number): number {
	const logRatio = Math.log1p(-t / T), power = 1 - alpha;
	if (power === 0) return -logRatio;
	// expm1 avoids cancellation for rates close to the logarithmic case α = 1.
	return -(T ** power) * Math.expm1(power * logRatio) / power;
}

// Same integral by composite Simpson in the variable y = −log(T − s), where the
// integrand becomes e^{(α−1)y}: smooth, so the quadrature is honest even near T
export function bkmNumeric(alpha: number, T: number, t: number, steps = 4000): number {
	const y0 = -Math.log(T), y1 = -Math.log(T - t);
	const n = steps + (steps % 2), h = (y1 - y0) / n;
	const f = (y: number): number => Math.exp((alpha - 1) * y);
	let s = f(y0) + f(y1);
	for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(y0 + i * h);
	return (s * h) / 3;
}

// --- A self-similar core with the scalings of the OpenAI paper ------------------
// ℓ_r = τ^{1/2}, ℓ_z = τ^{1/2−h}, amplitude τ^{−1/2−h} (τ = T − t). The profile
// shape E(ξ, η) = ξ e^{−ξ²} e^{−η²} is ours, for illustration only.

export const profile = (xi: number, eta: number): number => xi * Math.exp(-xi * xi - eta * eta);

export interface CoreScales {
	lr: number;
	lz: number;
	amp: number;
}

export const coreScales = (tau: number, h: number): CoreScales => ({ lr: tau ** 0.5, lz: tau ** (0.5 - h), amp: tau ** (-0.5 - h) });

// Relative scales of an illustrative fixed-shape core, normalised at τ = 1.
// Volume has TWO radial dimensions and one axial dimension. This is a core
// estimate; it does not say that the whole solution's energy tends to zero.
export function coreBudget(tau: number, h: number): { volume: number; speedSquared: number; energy: number } {
	const { lr, lz, amp } = coreScales(tau, h);
	const volume = lr * lr * lz, speedSquared = amp * amp;
	return { volume, speedSquared, energy: volume * speedSquared };
}

// Exact scalar illustrations of residual cancellation, NOT NS solutions.
// A = τ⁻² + g, B = −cτ⁻², f = (1−c)τ⁻² + g; t = 1−τ.
// Evaluate f from its simplified formula so cancellation of huge floating-point
// terms cannot erase the small remainder that the illustration is about.
export type ResidualMode = 'bare' | 'almost' | 'rough' | 'smooth';
export function residualBalance(mode: ResidualMode, tau: number): { a: number; b: number; remainder: number; derivative: number } {
	if (!(tau > 0)) throw new RangeError('Time remaining must be positive');
	const c = mode === 'bare' ? 0 : mode === 'almost' ? 0.999 : 1;
	const g = mode === 'rough' ? Math.sqrt(tau) : 1;
	const dg = mode === 'rough' ? -0.5 / Math.sqrt(tau) : 0;
	return { a: tau ** -2 + g, b: -c * tau ** -2, remainder: (1 - c) * tau ** -2 + g, derivative: 2 * (1 - c) * tau ** -3 + dg };
}

// Periodic trapezoidal quadrature of phase waves: zero component means,
// <w²> = A²/2, and cross-flux <w·w_partner> = (A²/2)cos(offset).
export function waveMoments(amplitude: number, frequency: number, phase = 0, samples = 1024, offset = 0): { mean: number; secondMoment: number; partnerMean: number; flux: number } {
	if (!Number.isInteger(frequency) || frequency < 1 || !Number.isInteger(samples) || samples <= 2 * frequency) throw new RangeError('Use a positive integer frequency below the sampling Nyquist limit');
	let mean = 0, secondMoment = 0, partnerMean = 0, flux = 0;
	for (let i = 0; i < samples; i++) {
		const w = amplitude * Math.cos(2 * Math.PI * frequency * i / samples + phase);
		const partner = amplitude * Math.cos(2 * Math.PI * frequency * i / samples + phase + offset);
		mean += w;
		secondMoment += w * w;
		partnerMean += partner;
		flux += w * partner;
	}
	return { mean: mean / samples, secondMoment: secondMoment / samples, partnerMean: partnerMean / samples, flux: flux / samples };
}

// Norms of u_θ(r, z) = amp·E(r/ℓ_r, z/ℓ_z), integrated in physical cylindrical
// coordinates by the midpoint rule on a grid adapted to the core
export function coreNorms(tau: number, h: number, nu = 1): { linf: number; energy: number; l3: number; re: number } {
	const { lr, lz, amp } = coreScales(tau, h);
	const NR = 160, NZ = 160, R = 5 * lr, Z = 5 * lz;
	const dr = R / NR, dz = (2 * Z) / NZ;
	let e = 0, c = 0, m = 0;
	for (let i = 0; i < NR; i++) {
		const r = (i + 0.5) * dr;
		for (let j = 0; j < NZ; j++) {
			const z = -Z + (j + 0.5) * dz;
			const u = Math.abs(amp * profile(r / lr, z / lz));
			const dV = 2 * Math.PI * r * dr * dz;
			e += u * u * dV;
			c += u * u * u * dV;
			if (u > m) m = u;
		}
	}
	return { linf: m, energy: 0.5 * e, l3: Math.cbrt(c), re: (m * lr) / nu };
}

// Least-squares slope of log y against log x
export function logSlope(xs: number[], ys: number[]): number {
	const X = xs.map(Math.log), Y = ys.map(Math.log), n = X.length;
	const mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n;
	let num = 0, den = 0;
	for (let i = 0; i < n; i++) {
		num += (X[i] - mx) * (Y[i] - my);
		den += (X[i] - mx) ** 2;
	}
	return num / den;
}

// --- The audit's Example 3.1: how many derivatives make the Fourier series sum? ---
// Partial sums over k ∈ Z² \ {0} with |k|∞ ≤ K of (1 + |k|)^{−p} (Euclidean |k|),
// and of the Lean code's (1 + |k₁| + |k₂|)^{−p}

export function latticeSum(p: number, K: number, lean = false): number {
	let s = 0;
	for (let a = -K; a <= K; a++)
		for (let b = -K; b <= K; b++) {
			if (!a && !b) continue;
			const w = lean ? 1 + Math.abs(a) + Math.abs(b) : 1 + Math.hypot(a, b);
			s += w ** -p;
		}
	return s;
}

// Example 2.1 of the audit: p(x) = x³ − x² − x + 1, the NL proof's wrong
// factorisation (x − 1)(x + 1)², and the correct one (x − 1)²(x + 1)
export const auditPoly = {
	p: (x: number): number => x ** 3 - x ** 2 - x + 1,
	claimed: (x: number): number => (x - 1) * (x + 1) ** 2,
	correct: (x: number): number => (x - 1) ** 2 * (x + 1),
};
