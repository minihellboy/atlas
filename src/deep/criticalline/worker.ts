// Web Worker for the heavier computations on the critical-line page: zeros by
// Riemann–Siegel, ζ on grids for domain colouring, Levinson's V and the mollified
// V·ψ on grids, Littlewood's lemma on a box, optimal κ(θ), and pair energies.
import { optimise } from './kappa';
import { cmul, dirichlet, littlewoodRHS, mollifierCoeffs, nuRight, signChangeZeros, smoothN, theta, V, zeta, type Box } from './math';
import { energyPerZero, kernelCos } from './pair';

type Job =
	| { id: number; type: 'zeros'; t0: number; t1: number }
	| { id: number; type: 'domain'; s0: number; s1: number; t0: number; t1: number; nx: number; ny: number }
	| { id: number; type: 'vgrid'; s0: number; s1: number; t0: number; t1: number; nx: number; ny: number; b: number; L: number; theta: number; R: number; P: number[] }
	| { id: number; type: 'littlewood'; box: Box; b: number; L: number; theta: number; R: number; P: number[]; nSigma: number }
	| { id: number; type: 'kappacurve'; thetas: number[]; pTerms: number; qTerms: number }
	| { id: number; type: 'energy'; T: number; as: number[] }
	| { id: number; type: 'optimise'; theta: number; pTerms: number; qTerms: number; start: { R: number; a: number[]; q: number[] }; iters: number };

const post = (id: number, result: unknown, transfer: Transferable[] = []): void => (self as unknown as Worker).postMessage({ id, result }, transfer);

const polyFn = (P: number[]) => (x: number): number => {
	let v = 0;
	for (let i = P.length - 1; i >= 0; i--) v = v * x + P[i];
	return v;
};

self.onmessage = (e: MessageEvent<Job>) => {
	const job = e.data;
	const t0 = performance.now();
	if (job.type === 'zeros') {
		const zeros = signChangeZeros(job.t0, job.t1);
		post(job.id, { zeros, ms: performance.now() - t0 });
	} else if (job.type === 'domain') {
		const { nx, ny } = job;
		const re = new Float32Array(nx * ny), im = new Float32Array(nx * ny);
		for (let j = 0; j < ny; j++) {
			const t = job.t1 - ((j + 0.5) / ny) * (job.t1 - job.t0);
			for (let i = 0; i < nx; i++) {
				const s = job.s0 + ((i + 0.5) / nx) * (job.s1 - job.s0);
				const z = zeta(s, t);
				re[j * nx + i] = z.re;
				im[j * nx + i] = z.im;
			}
		}
		post(job.id, { re, im, ms: performance.now() - t0 }, [re.buffer, im.buffer]);
	} else if (job.type === 'vgrid') {
		const { nx, ny, b, L, R } = job;
		const y = Math.exp(job.theta * L);
		const coeffs = mollifierCoeffs(y, polyFn(job.P), R, L);
		const lv = new Float32Array(nx * ny), lm = new Float32Array(nx * ny);
		for (let j = 0; j < ny; j++) {
			const t = job.t1 - ((j + 0.5) / ny) * (job.t1 - job.t0);
			for (let i = 0; i < nx; i++) {
				const s = job.s0 + ((i + 0.5) / nx) * (job.s1 - job.s0);
				const v = V(s, t, b, L);
				const m = cmul(v, dirichlet(coeffs, s, t));
				lv[j * nx + i] = Math.log(Math.hypot(v.re, v.im));
				lm[j * nx + i] = Math.log(Math.hypot(m.re, m.im));
			}
		}
		// mean squares along σ0 = 1/2 − R/L
		const s0 = 0.5 - R / L, n = 1200;
		let mv = 0, mm = 0, lgm = 0;
		for (let k = 0; k < n; k++) {
			const t = job.t0 + ((k + 0.5) / n) * (job.t1 - job.t0);
			const v = V(s0, t, b, L);
			const m = cmul(v, dirichlet(coeffs, s0, t));
			mv += v.re * v.re + v.im * v.im;
			const a2 = m.re * m.re + m.im * m.im;
			mm += a2;
			lgm += 0.5 * Math.log(a2);
		}
		post(job.id, { lv, lm, meanV: mv / n, meanM: mm / n, meanLog: lgm / n, terms: coeffs.reduce((c, v) => c + (v ? 1 : 0), 0), y, ms: performance.now() - t0 }, [lv.buffer, lm.buffer]);
	} else if (job.type === 'littlewood') {
		const { box, b, L, R } = job;
		const coeffs = mollifierCoeffs(Math.exp(job.theta * L), polyFn(job.P), R, L);
		const f = (s: number, t: number) => cmul(V(s, t, b, L), dirichlet(coeffs, s, t));
		const rhs = littlewoodRHS(f, box, 600);
		const nu: [number, number][] = [];
		for (let k = 0; k <= job.nSigma; k++) {
			const s = box.s0 + ((box.s1 - box.s0) * k) / job.nSigma;
			nu.push([s, nuRight(f, box, s)]);
		}
		// locate each jump of ν by bisection: the real parts β of the zeros in the box
		const jumps: [number, number][] = [];
		for (let k = 1; k < nu.length; k++) {
			if (nu[k][1] === nu[k - 1][1]) continue;
			const stack: [number, number, number, number][] = [[nu[k - 1][0], nu[k][0], nu[k - 1][1], nu[k][1]]];
			while (stack.length) {
				const [lo, hi, nlo, nhi] = stack.pop()!;
				if (hi - lo < 1e-7) {
					jumps.push([0.5 * (lo + hi), nlo - nhi]);
					continue;
				}
				const mid = 0.5 * (lo + hi), nm = nuRight(f, box, mid);
				if (nm !== nlo) stack.push([lo, mid, nlo, nm]);
				if (nm !== nhi) stack.push([mid, hi, nm, nhi]);
			}
		}
		const sumBeta = jumps.reduce((acc, [beta, m]) => acc + m * (beta - box.s0), 0);
		post(job.id, { rhs, nu, jumps, sumBeta, ms: performance.now() - t0 });
	} else if (job.type === 'kappacurve') {
		const out: { theta: number; kappa: number; R: number }[] = [];
		let start: { R: number; a: number[]; q: number[] } | undefined;
		for (const th of job.thetas) {
			let o = optimise(th, { pTerms: job.pTerms, qTerms: job.qTerms }, start, 1500);
			o = optimise(th, { pTerms: job.pTerms, qTerms: job.qTerms }, { R: o.R, a: o.a, q: o.q }, 1500);
			start = { R: o.R, a: o.a, q: o.q };
			out.push({ theta: th, kappa: o.kappa, R: o.R });
		}
		post(job.id, { curve: out, ms: performance.now() - t0 });
	} else if (job.type === 'optimise') {
		post(job.id, optimise(job.theta, { pTerms: job.pTerms, qTerms: job.qTerms }, job.start, job.iters));
	} else if (job.type === 'energy') {
		// zeros in [T, 2T] as the multiset, partners taken from a margin on both sides
		const lo = Math.max(10, job.T - 80), hi = 2 * job.T + 80;
		const all = signChangeZeros(lo, hi);
		const x = all.map((t) => theta(t) / Math.PI + 1);
		const inside = all.map((t, i) => [t, x[i]] as const).filter(([t]) => t > job.T && t <= 2 * job.T).map(([, u]) => u);
		const expected = smoothN(2 * job.T) - smoothN(job.T);
		const energies = job.as.map((a) => energyPerZero(inside, kernelCos(a), x));
		post(job.id, { count: inside.length, expected, energies, ms: performance.now() - t0 });
	}
};
