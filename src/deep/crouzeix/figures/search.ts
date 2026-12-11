import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, slider } from '../../figure';
import { panel, studyFigure } from '../../study';
import { eigs, numericalRange, makeBoundary, polyRoots, unpackPair } from '../math';
import type { Job, Reply } from '../worker';
import { axesCross, C, chartAxes, drawEigs, label, legend, line, num, planeView, spawn, svgIn, whenNear } from './common';

interface Run {
	k: number;
	ratio: number;
	trace: number[];
	x: number[];
	n: number;
	deg: number;
}

// Figure 9: a Greenbaum–Overton style search. BFGS with finite-difference
// gradients on max_W|p| / ‖p(A)‖ over n × n complex matrices and polynomials of
// a given degree, from random starts, in a worker. The ratio climbs towards 2
// and stops there.
export function searchFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 9',
		'Searching for a counterexample',
		`Greenbaum and Overton (2018) minimised ${tex`\max_{W(A)}|p| \,/\, \|p(A)\|`} over matrices and polynomials with a nonsmooth BFGS method, for ${tex`n`} up to 8 and many starting points, and never went below ${tex`\tfrac12`}. This is a small version of that experiment running in a background worker: random complex ${tex`A`} and ${tex`p`}, the ratio ${tex`\|p(A)\|/\max_{W(A)}|p|`} evaluated with ${tex`W(A)`} from 96 supporting lines plus local refinement, finite-difference gradients, a backtracking line search and 160 BFGS steps. Each final ratio is then recomputed with 1440 supporting lines. Left: the climb of every run (grey) and the final values (gold dots). Right: the run you click (or the best so far): ${tex`W(A)`}, the eigenvalues and the roots of ${tex`p`} (red). Greenbaum and Overton found two kinds of end point: ratio 2, with ${tex`W(A)`} close to a disc, ${tex`p`} close to a power of ${tex`z - c`} with ${tex`c`} the centre of the disc, and ${tex`A`} essentially a Choi–Crouzeix matrix; and ratio 1, with an “ice-cream-cone” shaped ${tex`W(A)`}. In the small runs here most end near 2; any that stall lower are local stationary points, not counterexamples.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'ratio during each run');
	const right = panel(grid, 'one optimised pair');
	const W = 480, H = 360;
	const svgL = svgIn(left, W, H, 'Ratio during each optimisation run');
	const svgR = svgIn(right, W, H, 'Numerical range, eigenvalues and roots for one run');
	const out = document.createElement('p');
	out.className = 'cz-status';
	fig.body.appendChild(out);

	let n = 3, deg = 2;
	const runs: Run[] = [];
	let chosen = -1;
	let worker: Worker | null = null;
	let id = 0, seed = 1;
	let busy = false;
	let pinned = false;

	function launch(count: number): void {
		if (!worker) return;
		id++;
		busy = true;
		const job: Job = { type: 'optimize', id, n, deg, runs: count, seed: seed++ };
		worker.postMessage(job);
		draw();
	}

	function draw(): void {
		svgL.replaceChildren();
		const iters = Math.max(10, ...runs.map((r) => r.trace.length));
		const ch = chartAxes(svgL, { l: 50, t: 26, w: W - 70, h: H - 70 }, [0, iters], [0, 2.6], {
			xticks: [0, Math.round(iters / 2), iters],
			yticks: [0, 0.5, 1, 1.5, 2, 2.5],
			xlabel: 'BFGS step',
			ylabel: '‖p(A)‖ / max_W |p|',
		});
		line(ch, [[0, 2], [iters, 2]], { stroke: C.red, 'stroke-width': 1.4 });
		line(ch, [[0, 1 + Math.SQRT2], [iters, 1 + Math.SQRT2]], { stroke: C.violet, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' });
		label(ch.g, ch.box.l + 6, ch.Y(2) - 5, '2', 11, C.red);
		label(ch.g, ch.box.l + 6, ch.Y(1 + Math.SQRT2) - 5, '1 + √2', 11, C.violet);
		runs.forEach((r, i) => {
			line(ch, r.trace.map((v, k) => [k, Math.min(v, 2.6)]), { stroke: i === chosen ? C.text : C.muted, 'stroke-width': i === chosen ? 1.8 : 1, 'stroke-opacity': i === chosen ? 1 : 0.45 });
			const dot = el('circle', { cx: ch.X(r.trace.length - 1), cy: ch.Y(r.ratio), r: i === chosen ? 5 : 3.5, fill: C.gold, stroke: i === chosen ? '#fff' : 'none', style: 'cursor:pointer' }, ch.g);
			dot.addEventListener('click', () => {
				chosen = i;
				pinned = true;
				draw();
			});
		});
		const best = runs.reduce((m, r) => Math.max(m, r.ratio), 0);
		out.textContent = runs.length
			? `${runs.length} runs with n = ${runs[0].n}, degree ${runs[0].deg}; largest final ratio ${num(best, 6)}${best <= 2 + 1e-6 ? ', below 2' : ''}.${busy ? ' Searching…' : ''}`
			: worker
				? 'Searching…'
				: 'The search starts when the figure scrolls into view.';
		drawRight();
	}

	function drawRight(): void {
		svgR.replaceChildren();
		const r = runs[chosen];
		if (!r) return;
		const { a, p } = unpackPair(r.x, r.n, r.deg);
		const b = numericalRange(a, makeBoundary(360));
		const ev = eigs(a);
		// roots of p (normalise to monic)
		let d = p.re.length - 1;
		while (d > 0 && Math.hypot(p.re[d], p.im[d]) < 1e-14) d--;
		const lr = p.re[d], li = p.im[d], l2 = lr * lr + li * li;
		const mr = new Float64Array(d + 1), mi = new Float64Array(d + 1);
		for (let k = 0; k <= d; k++) {
			mr[k] = (p.re[k] * lr + p.im[k] * li) / l2;
			mi[k] = (p.im[k] * lr - p.re[k] * li) / l2;
		}
		const roots = d > 0 ? polyRoots({ re: mr, im: mi }) : { re: new Float64Array(0), im: new Float64Array(0) };
		let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
		for (let k = 0; k < b.count; k++) {
			x0 = Math.min(x0, b.x[k]);
			x1 = Math.max(x1, b.x[k]);
			y0 = Math.min(y0, b.y[k]);
			y1 = Math.max(y1, b.y[k]);
		}
		const half = Math.max(x1 - x0, y1 - y0) * 0.62;
		const v = planeView(svgR, { l: 132, t: 8, w: 340, h: 340 }, [(x0 + x1) / 2, (y0 + y1) / 2], half);
		axesCross(v, false);
		let dd = '';
		for (let k = 0; k < b.count; k++) dd += `${k ? 'L' : 'M'}${v.X(b.x[k]).toFixed(1)},${v.Y(b.y[k]).toFixed(1)}`;
		el('path', { d: dd + 'Z', fill: 'rgba(111,179,242,0.1)', stroke: C.blue, 'stroke-width': 1.8 }, v.g);
		drawEigs(v, ev.re, ev.im, 4);
		for (let k = 0; k < roots.re.length; k++) {
			const x = v.X(roots.re[k]), y = v.Y(roots.im[k]);
			el('path', { d: `M${x - 4.5},${y - 4.5}l9,9m0,-9l-9,9`, stroke: C.red, 'stroke-width': 1.8 }, v.g);
		}
		label(svgR, 8, 20, `run ${chosen + 1}: ratio ${num(r.ratio, 5)}`, 12, C.text);
		legend(svgR, 8, 300, [
			['∂W(A)', C.blue],
			['roots of p', C.red],
		], 11);
		el('circle', { cx: 13, cy: 336, r: 4, fill: C.gold }, svgR);
		label(svgR, 32, 340, 'eigenvalues', 11, C.gold);
	}

	slider(fig.controls, 'n', { min: 2, max: 5, step: 1, value: n }, (v) => {
		n = v;
	});
	slider(fig.controls, 'degree', { min: 1, max: 4, step: 1, value: deg }, (v) => {
		deg = v;
	});
	button(fig.controls, 'Run 6 searches', () => {
		if (runs.length && (runs[0].n !== n || runs[0].deg !== deg)) {
			runs.length = 0;
			chosen = -1;
		}
		pinned = false;
		launch(6);
	});
	button(fig.controls, 'Clear', () => {
		runs.length = 0;
		chosen = -1;
		id++;
		busy = false;
		draw();
	});
	draw();
	whenNear(fig.root, () => {
		worker = spawn();
		worker.onmessage = (e: MessageEvent<Reply>) => {
			const r = e.data;
			if (r.id !== id) return;
			if (r.type === 'run') {
				runs.push({ k: r.k, ratio: r.ratio, trace: r.trace, x: r.x, n: r.n, deg: r.deg });
				let best = 0;
				runs.forEach((q, i) => {
					if (q.ratio > runs[best].ratio) best = i;
				});
				if (!pinned) chosen = best;
				draw();
			} else if (r.type === 'done') {
				busy = false;
				draw();
			}
		};
		launch(8);
	});
}
