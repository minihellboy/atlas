import { tex } from '../../../tex';
import { button, figure, readout } from '../../figure';
import { axes, C, curve, dot, fmt, gridIn, legend, makeWorker, panelIn, polyline, svgIn, whenNear } from '../plot';
import type { Job, RecollRow, Reply } from '../worker';

const NS = [500, 1000, 2000, 4000, 8000, 16000];
const WINDOWS = [1, 2, 3, 4];
const COLS = [C.green, C.blue, C.gold, C.red];
const LAMBDA = 0.1;

// Figure 5: recollisions in the backward clusters, averaged over many disks,
// as N grows at fixed mean free path (left) and as the window grows (right)
export function recollFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'Recollisions: rare at fixed time, common at long times',
		`For each ${tex`N`} a fresh equilibrium gas with mean free path ${tex`\lambda = 0.1`} is run and logged, and the backward cluster of Figure 4 is built for 600 disks (or all of them) over windows of ${tex`W = 1, 2, 3, 4`} mean free times. <b>Left</b>: the mean recollision number ${tex`\rho`} per cluster against ${tex`N`}, on log scales; the grey line has slope ${tex`-1`}, the rate at which the diameter ${tex`\varepsilon \propto 1/N`} shrinks. At fixed ${tex`W`} recollisions vanish in the limit: this is the mechanism of Lanford's proof. <b>Right</b>: the mean number of disks in the cluster against ${tex`W`}, for every ${tex`N`}, on a log scale, with the grey curve ${tex`e^{W/\tau}`}, the mean size of a tree in which each member recruits a new disk at the mean collision rate. The tree grows exponentially and its size does not depend on ${tex`N`}. Recollisions rise steeply with ${tex`W`}, and for the longer windows they fall more slowly with ${tex`N`}. A history of length ${tex`W`} holds about ${tex`e^{W/\tau}`} disks, which is a power of ${tex`1/\varepsilon`} once ${tex`W`} is a multiple of ${tex`\tau\log(1/\varepsilon)`}; a proof at long times has to control histories that large, and the recollisions inside them.`,
	);
	const grid = gridIn(fig.body, 'h6-two');
	const pL = panelIn(grid, 'Recollisions per cluster');
	const pR = panelIn(grid, 'Disks per cluster');
	const svgL = svgIn(pL, 420, 300, 'Mean recollision number against N');
	const svgR = svgIn(pR, 420, 300, 'Mean cluster size against window length');
	let rows: RecollRow[] = [];
	let worker: Worker | null = null;
	let seed = 1;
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
		out.textContent = 'running…';
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'recoll') {
				rows.push(e.data.row);
				draw();
			} else if (e.data.type === 'done') out.textContent = `${rows.length} gases, ${(e.data.ms / 1000).toFixed(1)} s`;
		};
		const job: Job = { type: 'recoll', lambda: LAMBDA, Ns: NS, windows: WINDOWS, seed: seed * 7919, samples: 600 };
		worker.postMessage(job);
	}

	function draw(): void {
		svgL.replaceChildren();
		svgR.replaceChildren();
		const box = { l: 54, t: 34, w: 346, h: 220 };
		const a = axes(svgL, box, [400, 20000], [0.001, 20], {
			xlog: true,
			ylog: true,
			xticks: [1000, 10000],
			yticks: [0.001, 0.01, 0.1, 1, 10],
			xfmt: (v) => fmt(v),
			yfmt: (v) => fmt(v),
			xlabel: 'N (log scale)',
			ylabel: 'mean ρ',
		});
		const ref = rows.find((r) => r.N === 1000)?.rho[1];
		if (ref) curve(a, (N) => (ref * 1000) / N, 400, 20000, { stroke: C.muted, 'stroke-dasharray': '4 4' }, true);
		WINDOWS.forEach((_, w) => {
			const pts = rows.filter((r) => r.rho[w] > 0).map((r) => [r.N, r.rho[w]] as [number, number]);
			polyline(a, pts, { stroke: COLS[w], 'stroke-width': 1.4, opacity: 0.7 });
			for (const [x, y] of pts) dot(a, x, y, 4, COLS[w]);
		});
		legend(svgL, 300, 48, WINDOWS.map((W, w) => [`W = ${W}τ`, COLS[w]] as [string, string]));

		const b = axes(svgR, box, [0, 4.2], [1, 200], {
			ylog: true,
			xticks: [0, 1, 2, 3, 4],
			yticks: [1, 10, 100],
			xfmt: (v) => `${v}τ`,
			xlabel: 'window W',
			ylabel: 'mean disks in cluster',
		});
		curve(b, (W) => Math.exp(W), 0, 4.2, { stroke: C.muted, 'stroke-dasharray': '4 4' });
		rows.forEach((r, k) => {
			const col = `hsl(${200 + k * 30} 60% ${55 + k * 4}%)`;
			polyline(b, WINDOWS.map((W, w) => [W, r.size[w]] as [number, number]), { stroke: col, 'stroke-width': 1.4 });
			WINDOWS.forEach((W, w) => dot(b, W, r.size[w], 3.5, col));
		});
		legend(svgR, 70, 54, [['exp(W/τ)', C.muted, '4 4'], ...rows.map((r, k) => [`N = ${r.N}`, `hsl(${200 + k * 30} 60% ${55 + k * 4}%)`] as [string, string])]);
	}

	draw();
	whenNear(fig.root, run);
}
