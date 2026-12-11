import { tex } from '../../../tex';
import { figure, readout, slider } from '../../figure';
import { gaussian, maxwellH2D, mulberry32, rayleigh, velocityH, type VelocityPreset } from '../math';
import { axes, C, choice, curve, dot, gridIn, legend, makeWorker, num, panelIn, polyline, svgIn, whenNear } from '../plot';
import type { HomogRow, Job, Reply } from '../worker';

const N = 8000;
const LAMBDA = 0.03;
const CS = Array.from({ length: 81 }, (_, k) => k * 0.1);

// Figure 3: the particle system against a direct simulation of Boltzmann's
// equation (Bird's DSMC) from the same initial velocities, with time counted
// in collisions per disk in each
export function dsmcFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'Newton against Boltzmann, from the same start',
		`Two computations from the same ${tex`${N}`} initial velocities. <b>Gold</b>: the exact hard-disk dynamics, with positions spread uniformly (mean free path 0.03, area fraction 1.4%). <b>Blue</b>: a direct simulation of the spatially homogeneous Boltzmann equation by Bird's method, which never looks at positions at all: it picks random pairs and collides them at the rate the equation prescribes. Time is counted in collisions per disk in each. <b>Left</b>: the speed distribution at the chosen time against the planar Maxwell law ${tex`(s/T)e^{-s^2/2T}`} (grey). <b>Right</b>: Boltzmann's ${tex`H = \int f\log f\,dv`}, estimated from a ${tex`24\times24`} histogram of velocities (the grey line is the same estimator applied to ${tex`${N}`} exact Gaussian samples, the dotted line ${tex`-\log(2\pi e T)`}), and the ratio ${tex`\langle|v|^4\rangle/\langle|v|^2\rangle^2`}, which is 2 for a Maxwellian. That the two simulations agree, curve for curve, is what Lanford's theorem and its extension assert in the limit; the Boltzmann side is all that the fluid equations later use.`,
	);
	const grid = gridIn(fig.body, 'h6-two');
	const pL = panelIn(grid, 'Speeds');
	const pR = panelIn(grid, 'H and the fourth moment');
	const svgL = svgIn(pL, 420, 300, 'Speed histograms of the particle system and of DSMC');
	const svgR = svgIn(pR, 420, 300, 'Boltzmann H and the fourth moment ratio over time');
	let preset: VelocityPreset = 'samespeed';
	let rows: HomogRow[] = [];
	let pick = 1;
	let worker: Worker | null = null;
	let baseline = NaN;
	choice<VelocityPreset>(fig.controls, [['samespeed', 'all speeds equal'], ['beams', 'two beams'], ['anisotropic', 'Tₓ ≠ Tᵧ']], preset, (v) => {
		preset = v;
		run();
	});
	slider(fig.controls, 'time', { min: 0, max: CS[CS.length - 1], step: 0.1, value: pick, format: (v) => `${v.toFixed(1)} collisions/disk` }, (v) => {
		pick = v;
		draw();
	});
	const out = readout(fig.controls);

	function run(): void {
		worker?.terminate();
		worker = makeWorker();
		rows = [];
		out.textContent = 'running…';
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'homog') {
				rows.push(e.data.row);
				if (rows.length % 4 === 1 || rows.length === CS.length) draw();
			} else if (e.data.type === 'done') {
				draw();
			}
		};
		const job: Job = { type: 'homog', preset, N, lambda: LAMBDA, seed: 21, cs: CS };
		worker.postMessage(job);
	}

	function draw(): void {
		svgL.replaceChildren();
		svgR.replaceChildren();
		if (Number.isNaN(baseline)) {
			const rng = mulberry32(99), v = new Float64Array(2 * N);
			let s = 0;
			for (let r = 0; r < 4; r++) {
				for (let k = 0; k < 2 * N; k++) v[k] = gaussian(rng);
				s += velocityH(v, N);
			}
			baseline = s / 4;
		}
		const box = { l: 50, t: 34, w: 350, h: 220 };
		const a = axes(svgL, box, [0, 4], [0, 1.6], { xticks: [0, 1, 2, 3, 4], yticks: [0, 0.4, 0.8, 1.2, 1.6], xlabel: 'speed |v|', ylabel: 'density' });
		curve(a, (s) => rayleigh(s, 1), 0, 4, { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
		const row = rows.reduce<HomogRow | null>((best, r) => (r.c <= pick + 1e-9 ? r : best), null);
		if (row) {
			const n = row.gas.hist.length, h = 4 / n;
			const step = (hist: Float64Array): [number, number][] => {
				const pts: [number, number][] = [];
				for (let b = 0; b < n; b++) pts.push([b * h, Math.min(1.6, hist[b])], [(b + 1) * h, Math.min(1.6, hist[b])]);
				return pts;
			};
			polyline(a, step(row.gas.hist), { stroke: C.gold, 'stroke-width': 2 });
			polyline(a, step(row.dsmc.hist), { stroke: C.blue, 'stroke-width': 1.6, opacity: 0.9 });
		}
		legend(svgL, 250, 50, [['particles', C.gold], ['DSMC', C.blue], ['Maxwell', C.muted, '5 4']]);

		const cmax = CS[CS.length - 1];
		const hb = { l: 50, t: 30, w: 350, h: 100 };
		const H0 = rows.length ? Math.max(rows[0].gas.H, rows[0].dsmc.H) : 0;
		const hMin = maxwellH2D(1) - 0.15, hMax = Math.max(hMin + 0.5, Math.ceil((H0 + 0.1) * 2) / 2);
		const b = axes(svgR, hb, [0, cmax], [hMin, hMax], { xticks: [], yticks: Array.from({ length: Math.floor((hMax - Math.ceil(hMin * 2) / 2) * 2) + 1 }, (_, k) => Math.ceil(hMin * 2) / 2 + k / 2), ylabel: 'H' });
		polyline(b, [[0, baseline], [cmax, baseline]], { stroke: C.muted, 'stroke-width': 1.2 });
		polyline(b, [[0, maxwellH2D(1)], [cmax, maxwellH2D(1)]], { stroke: C.muted, 'stroke-dasharray': '2 3' });
		polyline(b, rows.map((r) => [r.c, r.gas.H]), { stroke: C.gold, 'stroke-width': 2 });
		polyline(b, rows.map((r) => [r.c, r.dsmc.H]), { stroke: C.blue, 'stroke-width': 1.6 });
		const rb = { l: 50, t: 162, w: 350, h: 92 };
		const c = axes(svgR, rb, [0, cmax], [1, 2.4], { xticks: [0, 2, 4, 6, 8], yticks: [1, 1.5, 2], xlabel: 'collisions per disk', ylabel: '⟨|v|⁴⟩/⟨|v|²⟩²' });
		polyline(c, [[0, 2], [cmax, 2]], { stroke: C.muted, 'stroke-dasharray': '2 3' });
		polyline(c, rows.map((r) => [r.c, r.gas.R4]), { stroke: C.gold, 'stroke-width': 2 });
		polyline(c, rows.map((r) => [r.c, r.dsmc.R4]), { stroke: C.blue, 'stroke-width': 1.6 });
		if (row) {
			dot(b, row.c, row.gas.H, 3.5, C.gold);
			dot(c, row.c, row.gas.R4, 3.5, C.gold);
			polyline(c, [[row.c, 1], [row.c, 2.4]], { stroke: C.dim });
		}
		if (row) out.textContent = `c = ${row.c.toFixed(1)} · H: particles ${num(row.gas.H)}, DSMC ${num(row.dsmc.H)} · ratio: ${row.gas.R4.toFixed(3)}, ${row.dsmc.R4.toFixed(3)}`;
	}

	draw();
	whenNear(fig.root, run);
}
