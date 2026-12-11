import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, spacer } from '../../figure';
import type { Job, Reply } from '../worker';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 400;
const NS = [20, 40, 60, 80, 100];
const ALPHAS = Array.from({ length: 26 }, (_, i) => 2 + i * 0.2);
const COLORS = ['#5c6f8a', '#4f8fc4', '#6fb3f2', '#f2c14e', '#f07a6e'];
const L = { x0: 70, x1: 520, y0: 50, y1: 330 };
const R = { x0: 620, x1: 1070, y0: 50, y1: 330 };

export function phaseFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'The satisfiability threshold, measured live',
		`For each clause density ${tex`\alpha`} and each ${tex`n`}, 30 random 3-CNF formulas are generated and solved by the DPLL solver of Figure 1. Left: the fraction that are satisfiable. Right: the median number of branching decisions. As ${tex`n`} grows the drop sharpens towards ${tex`\alpha \approx 4.27`} (a statistical-physics prediction for 3-SAT; the large-width theorem of Ding, Sly and Sun does not prove this value for width 3), and the cost peaks there. Both are averages over random formulas, which ETH is not about: ETH concerns the worst formula of each size.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const pxL = (a: number): number => L.x0 + ((a - 2) / 5) * (L.x1 - L.x0);
	const pyL = (p: number): number => L.y1 - p * (L.y1 - L.y0);
	const pxR = (a: number): number => R.x0 + ((a - 2) / 5) * (R.x1 - R.x0);
	const pyR = (lg: number): number => R.y1 - (lg / 3) * (R.y1 - R.y0); // log₁₀ decisions 0..3
	const xt = [2, 3, 4, 5, 6, 7].map((a): [number, string] => [a, String(a)]);
	axes(svg, L, xt, [0, 0.25, 0.5, 0.75, 1].map((p) => [p, `${p * 100}%`]), pxL, pyL);
	axes(svg, R, xt, [0, 1, 2, 3].map((v) => [v, ['1', '10', '100', '1000'][v]]), pxR, pyR);
	label(svg, L.x0, L.y0 - 22, 'P(formula is satisfiable)', 13, C.text, serif);
	label(svg, R.x0, R.y0 - 22, 'median DPLL decisions', 13, C.text, serif);
	for (const [box, px] of [[L, pxL], [R, pxR]] as const) {
		el('line', { x1: px(4.267), x2: px(4.267), y1: box.y0, y2: box.y1, stroke: C.accent, 'stroke-dasharray': '4 4', 'stroke-opacity': 0.7 }, svg);
		label(svg, px(4.267) + 4, box.y0 + 10, 'α ≈ 4.27', 10, C.accent);
		label(svg, box.x1, box.y1 + 32, 'clause density α = m/n →', 10, C.muted, { 'text-anchor': 'end' });
	}
	const curves = NS.map((n, i) => ({
		left: el('path', { fill: 'none', stroke: COLORS[i], 'stroke-width': 2 }, svg),
		right: el('path', { fill: 'none', stroke: COLORS[i], 'stroke-width': 2 }, svg),
		pts: new Map<number, { sat: number; nodes: number }>(),
		n,
	}));
	// Legend inside the right chart, upper right (the curves are low there)
	NS.forEach((n, i) => {
		el('line', { x1: R.x1 - 96, x2: R.x1 - 76, y1: R.y0 + 14 + i * 16, y2: R.y0 + 14 + i * 16, stroke: COLORS[i], 'stroke-width': 2 }, svg);
		label(svg, R.x1 - 70, R.y0 + 18 + i * 16, `n = ${n}`, 10, C.muted);
	});

	const status = readout(fig.controls);
	let worker: Worker | null = null;
	let seed = 1;

	function draw(): void {
		for (const c of curves) {
			const as = [...c.pts.keys()].sort((a, b) => a - b);
			c.left.setAttribute('d', pathD(as.flatMap((a) => [pxL(a), pyL(c.pts.get(a)!.sat)])));
			c.right.setAttribute('d', pathD(as.flatMap((a) => [pxR(a), pyR(Math.log10(Math.max(1, c.pts.get(a)!.nodes)))])));
		}
	}

	function run(): void {
		worker?.terminate();
		for (const c of curves) c.pts.clear();
		draw();
		let done = 0;
		const total = NS.length * ALPHAS.length;
		status.textContent = 'computing…';
		worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = (e: MessageEvent<Reply>) => {
			const msg = e.data;
			if (msg.type === 'point') {
				curves[NS.indexOf(msg.n)].pts.set(msg.alpha, { sat: msg.sat, nodes: msg.nodes });
				done++;
				status.textContent = `${done} / ${total} points · ${(done * 30).toLocaleString('en-US')} formulas solved`;
				draw();
			} else if (msg.type === 'done') {
				// Peak of the largest n
				const big = curves[curves.length - 1].pts;
				let peak = 0, at = 0;
				for (const [a, p] of big) if (p.nodes > peak) [peak, at] = [p.nodes, a];
				status.textContent = `${(total * 30).toLocaleString('en-US')} formulas · n = 100 cost peaks at α = ${at.toFixed(1)} (${peak} decisions)`;
				worker?.terminate();
				worker = null;
			}
		};
		worker.postMessage({ type: 'phase', ns: NS, alphas: ALPHAS, trials: 30, seed } satisfies Job);
	}
	spacer(fig.controls);
	button(fig.controls, 'New random formulas', () => {
		seed += 1000;
		run();
	});
	const io = new IntersectionObserver(([e]) => {
		if (e.isIntersecting) {
			io.disconnect();
			run();
		}
	});
	io.observe(fig.root);
}
