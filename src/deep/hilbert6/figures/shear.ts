import { tex } from '../../../tex';
import { button, figure, readout, slider } from '../../figure';
import { etaBoltzmann2D, etaEnskog2D, fitExponential, meanSpeed } from '../math';
import { axes, C, choice, curve, dot, gridIn, legend, makeWorker, panelIn, polyline, svgIn, whenNear } from '../plot';
import type { Job, Reply, ShearFrame } from '../worker';

const U = 0.8;
const FRAMES = 60;
const K2 = 4 * Math.PI * Math.PI;

// Figure 8: the viscosity of the disk gas measured hydrodynamically, from the
// decay of a transverse wave u_y = A(t) sin 2πx, against Chapman–Enskog
export function shearFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 8',
		'Measuring the viscosity of a billiard-ball gas',
		`The gas starts in equilibrium with a transverse velocity ${tex`u_y = U\sin 2\pi x`} added (${tex`U = ${U}`}). For the Navier–Stokes equations this is an exact solution, ${tex`A(t) = Ue^{-\nu k^2 t}`} with ${tex`k = 2\pi`} and ${tex`\nu = \eta/\rho`}, because ${tex`u\cdot\nabla u = 0`} for it. <b>Left</b>: the amplitude ${tex`A = \tfrac{2}{N}\sum_i v_{y,i}\sin 2\pi x_i`} on a log scale (gold), the least-squares exponential after the first three mean free times (white), and the prediction from Enskog's viscosity at the run's mean temperature, with no fitted parameter (grey). The fit uses the time ${tex`\int_0^t \sqrt{T(s)}\,ds`} to account for the heat the wave dissipates (${tex`\eta \propto \sqrt T`}; the thermal temperature follows from energy conservation). <b>Right</b>: at the chosen frame, the velocity profile (blue) and the kinetic shear stress ${tex`\rho\langle c_xc_y\rangle`} in each slab, per unit amplitude averaged over nine neighbouring frames and rescaled (gold), against Newton's law of viscosity ${tex`P_{xy} = -\eta\,\partial_x u_y`} (grey). The stress is the momentum that disks carry across a slab boundary between collisions; that it is proportional to the velocity gradient is what the Chapman–Enskog expansion predicts. (Momentum also jumps across a slab boundary inside a collision, between the two centres; at this density that adds a few per cent to the viscosity and is not in the gold curve.) Readout: measured viscosity against Enskog's value for this density and Boltzmann's dilute value ${tex`1.022\cdot\tfrac{1}{2\varepsilon}\sqrt{T/\pi}`}.`,
	);
	const grid = gridIn(fig.body, 'h6-two');
	const pL = panelIn(grid, 'Amplitude of the wave');
	const pR = panelIn(grid, 'Newton’s law of viscosity');
	const svgL = svgIn(pL, 420, 300, 'Decay of the shear wave amplitude');
	const svgR = svgIn(pR, 420, 300, 'Velocity profile and shear stress');
	let N = 8000;
	let lambda = 0.025;
	let seed = 1;
	let frames: ShearFrame[] = [];
	let meta = { eps: 0, phi: 0 };
	let pick = 12;
	let worker: Worker | null = null;
	let done = false;
	choice<string>(fig.controls, [['4000', 'N = 4000'], ['8000', 'N = 8000'], ['16000', 'N = 16000']], '8000', (v) => {
		N = Number(v);
		run();
	});
	choice<string>(fig.controls, [['0.025', 'λ = 0.025'], ['0.05', 'λ = 0.05']], '0.025', (v) => {
		lambda = Number(v);
		run();
	});
	button(fig.controls, 'run again', () => {
		seed++;
		run();
	});
	slider(fig.controls, 'frame', { min: 0, max: FRAMES, step: 1, value: pick, format: (v) => `${v} of ${FRAMES}` }, (v) => {
		pick = v;
		draw();
	});
	const out = readout(fig.controls);

	const tMax = (): number => 1.5 / (32 * lambda);

	function run(): void {
		worker?.terminate();
		worker = makeWorker();
		frames = [];
		done = false;
		out.textContent = 'running…';
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'shear') {
				frames.push(e.data.frame);
				meta = { eps: e.data.eps, phi: e.data.phi };
				if (frames.length % 3 === 1) draw();
			} else if (e.data.type === 'done') {
				done = true;
				draw();
			}
		};
		const job: Job = { type: 'shear', N, lambda, U, seed: seed * 101, tMax: tMax(), frames: FRAMES };
		worker.postMessage(job);
	}

	function fit(): { A: number; rate: number; teff: number[] } | null {
		if (frames.length < 8) return null;
		const teff = [0];
		for (let k = 1; k < frames.length; k++) teff.push(teff[k - 1] + (frames[k].t - frames[k - 1].t) * 0.5 * (Math.sqrt(frames[k].Tth) + Math.sqrt(frames[k - 1].Tth)));
		const tau = lambda / meanSpeed(1);
		const idx = frames.map((_, k) => k).filter((k) => frames[k].t > 3 * tau);
		const f = fitExponential(idx.map((k) => teff[k]), idx.map((k) => frames[k].A));
		return { ...f, teff };
	}

	function draw(): void {
		svgL.replaceChildren();
		svgR.replaceChildren();
		const box = { l: 50, t: 34, w: 350, h: 220 };
		const T = tMax();
		const a = axes(svgL, box, [0, T], [0.05, 1], { ylog: true, xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].filter((v) => v <= T + 1e-9), yticks: [0.05, 0.1, 0.2, 0.5, 1], xlabel: 'time t', ylabel: 'A(t)' });
		const F = fit();
		if (meta.eps) {
			const nuE = etaEnskog2D(meta.eps, 1, meta.phi) / N;
			curve(a, (t) => U * Math.exp(-nuE * K2 * t * Math.sqrt(1 + (U * U) / 8)), 0, T, { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
		}
		polyline(a, frames.map((f) => [f.t, f.A]), { stroke: C.gold, 'stroke-width': 2 });
		if (F) polyline(a, frames.map((f, k) => [f.t, F.A * Math.exp(-F.rate * F.teff[k])]), { stroke: C.text, 'stroke-width': 1.2 });
		legend(svgL, 230, 54, [['measured', C.gold], ['fit', C.text], ['Navier–Stokes, Enskog η', C.muted, '5 4']]);

		const fr = frames[Math.min(pick, frames.length - 1)];
		const b = axes(svgR, box, [0, 1], [-1, 1.7], { xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [-1, -0.5, 0, 0.5, 1], xlabel: 'x' });
		if (fr && meta.eps) {
			const bins = fr.uy.length, xs = Array.from({ length: bins }, (_, k) => (k + 0.5) / bins);
			const nuE = etaEnskog2D(meta.eps, fr.Tth, meta.phi) / N;
			const S = 10; // stress drawn ×10 to share the axis
			curve(b, (x) => -S * nuE * 2 * Math.PI * fr.A * Math.cos(2 * Math.PI * x), 0, 1, { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
			polyline(b, xs.map((x, k) => [x, fr.uy[k]]), { stroke: C.blue, 'stroke-width': 2 });
			// the stress profile per unit amplitude, averaged over nearby frames to reduce noise
			const p = Math.min(pick, frames.length - 1);
			const avg = new Float64Array(bins);
			let m = 0;
			for (let q = Math.max(1, p - 4); q <= Math.min(frames.length - 1, p + 4); q++) {
				for (let k = 0; k < bins; k++) avg[k] += frames[q].pxy[k] / frames[q].A;
				m++;
			}
			const st = xs.map((x, k) => [x, (S * fr.A * avg[k]) / Math.max(1, m)] as [number, number]);
			polyline(b, st, { stroke: C.gold, 'stroke-width': 2 });
			for (const [x, y] of st) dot(b, x, y, 2.4, C.gold);
			legend(svgR, 60, 48, [['u_y', C.blue], ['10 × stress', C.gold], ['10 × (−η ∂u/∂x)', C.muted, '5 4']]);
		}
		if (F && meta.eps) {
			const eta = (F.rate * N) / K2;
			const eE = etaEnskog2D(meta.eps, 1, meta.phi), eB = etaBoltzmann2D(meta.eps, 1);
			out.textContent = `${done ? '' : 'running… '}viscosity measured ${eta.toFixed(1)} · Enskog ${eE.toFixed(1)} (ratio ${(eta / eE).toFixed(3)}) · Boltzmann ${eB.toFixed(1)} · area fraction ${(meta.phi * 100).toFixed(1)}% · Knudsen number 2πλ = ${(2 * Math.PI * lambda).toFixed(2)}${fr ? ` · frame t = ${fr.t.toFixed(2)}` : ''}`;
		}
	}

	draw();
	whenNear(fig.root, run);
}
