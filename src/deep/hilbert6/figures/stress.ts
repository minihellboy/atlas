import { tex } from '../../../tex';
import { button, figure, readout } from '../../figure';
import { axes, C, curve, gridIn, legend, makeWorker, panelIn, polyline, svgIn, whenNear } from '../plot';
import type { HomogRow, Job, Reply } from '../worker';

const N = 20000;
const LAMBDA = 0.02;
const CS = Array.from({ length: 41 }, (_, k) => k * 0.1);

// Figure 7: a homogeneous gas whose velocities have been sheared relaxes its
// off-diagonal stress; the first Chapman–Enskog (Sonine) rate ν_η is computed
// here by Monte Carlo from the collision integral, and η = p/ν_η
export function stressFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 7',
		'Viscosity is a relaxation time',
		`A uniform gas of ${tex`${N.toLocaleString('en')}`} disks starts from a Maxwellian whose velocities have been sheared, ${tex`v_x \mapsto v_x + \tfrac12 v_y`}, so the stress ${tex`P_{xy} = \langle v_x v_y\rangle`} is not zero. Collisions remove it. Gold: the exact particle dynamics; blue: Bird's simulation of Boltzmann's equation from the same velocities; time in collisions per disk. Grey: ${tex`e^{-(\nu_\eta/\nu)\,c}`}, where ${tex`\nu_\eta = \langle \Pi, L\Pi\rangle/\langle\Pi,\Pi\rangle`} is the rate at which the linearised collision operator ${tex`L`} damps the shear mode ${tex`\Pi = c_xc_y`}. The page evaluates that collision integral by Monte Carlo (readout): in the plane ${tex`\nu_\eta`} equals the collision rate ${tex`\nu`}, in space it is ${tex`\tfrac45\nu`}. The first Chapman–Enskog approximation turns this rate into the viscosity, ${tex`\eta = p/\nu_\eta = nT/\nu_\eta`}. <b>Right</b>: the same on a log scale, where an exponential is a straight line; the decay is exponential to within the noise of a finite gas.`,
	);
	const grid = gridIn(fig.body, 'h6-two');
	const pL = panelIn(grid, 'Shear stress P_xy / P_xy(0)');
	const pR = panelIn(grid, 'The same, log scale');
	const svgL = svgIn(pL, 420, 300, 'Relaxation of the shear stress');
	const svgR = svgIn(pR, 420, 300, 'Relaxation of the shear stress, log scale');
	let rows: HomogRow[] = [];
	let worker: Worker | null = null;
	let seed = 3;
	let ratio = 1;
	const out = readout(fig.controls);
	button(fig.controls, 'run again', () => {
		seed++;
		run();
	});

	function run(): void {
		worker?.terminate();
		worker = makeWorker();
		rows = [];
		draw();
		let head = '';
		out.textContent = 'running…';
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'mc') {
				const { d2, d3 } = e.data;
				ratio = d2.nuEta / d2.nu;
				head = `Monte Carlo, 10⁶ samples: shear-mode rate / collision rate = ${ratio.toFixed(3)} in the plane (exact 1), ${(d3.nuEta / d3.nu).toFixed(3)} in space (exact 0.8)`;
				out.textContent = `${head} · running…`;
				draw();
			} else if (e.data.type === 'homog') {
				rows.push(e.data.row);
				draw();
			} else if (e.data.type === 'done') out.textContent = head;
		};
		const mc: Job = { type: 'mc', samples: 1000000, seed };
		const job: Job = { type: 'homog', preset: 'sheared', N, lambda: LAMBDA, seed: seed * 31, cs: CS };
		worker.postMessage(mc);
		worker.postMessage(job);
	}

	function draw(): void {
		svgL.replaceChildren();
		svgR.replaceChildren();
		const box = { l: 50, t: 34, w: 350, h: 220 };
		const p0g = rows[0]?.gas.pxy ?? 1, p0d = rows[0]?.dsmc.pxy ?? 1;
		const a = axes(svgL, box, [0, 4], [-0.1, 1], { xticks: [0, 1, 2, 3, 4], yticks: [0, 0.25, 0.5, 0.75, 1], xlabel: 'collisions per disk' });
		polyline(a, [[0, 0], [4, 0]], { stroke: C.dim });
		curve(a, (c) => Math.exp(-ratio * c), 0, 4, { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
		polyline(a, rows.map((r) => [r.c, r.gas.pxy / p0g]), { stroke: C.gold, 'stroke-width': 2 });
		polyline(a, rows.map((r) => [r.c, r.dsmc.pxy / p0d]), { stroke: C.blue, 'stroke-width': 1.6 });
		legend(svgL, 250, 54, [['particles', C.gold], ['DSMC', C.blue], ['exp(−(ν_η/ν) c), Monte Carlo rate', C.muted, '5 4']]);
		const b = axes(svgR, box, [0, 4], [0.01, 1], { ylog: true, xticks: [0, 1, 2, 3, 4], yticks: [0.01, 0.1, 1], xlabel: 'collisions per disk' });
		curve(b, (c) => Math.exp(-ratio * c), 0, 4, { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
		polyline(b, rows.map((r) => [r.c, r.gas.pxy / p0g]), { stroke: C.gold, 'stroke-width': 2 });
		polyline(b, rows.map((r) => [r.c, r.dsmc.pxy / p0d]), { stroke: C.blue, 'stroke-width': 1.6 });
	}

	draw();
	whenNear(fig.root, run);
}
