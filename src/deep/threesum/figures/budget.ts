import { el } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { chart, ink, label, studyFigure } from '../../study';
import { sparseProductBudget } from '../math';

export function budgetFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab B', 'A budget for work the algorithm avoids',
		'Write D = N^α and |W| = N^w. Preprocessing has exponent 2 − 0.063α; all queries together have exponent w + 0.437α. Their sum is governed by the larger exponent. The green region satisfies both explicit theorem hypotheses. Lines outside it are only the same formulas extrapolated, with no theorem guarantee. Constants and logarithmic factors are omitted.');
	const svg = chart(fig.body, 'Preprocessing and query exponents versus the middle dimension', 310);
	const out = readout(fig.controls);
	let alpha = 0.045, wanted = 1.975;
	const X = (a: number): number => 54 + a / 0.13 * 420;
	const Y = (e: number): number => 252 - (e - 1.94) / 0.13 * 210;
	function draw(): void {
		svg.replaceChildren();
		const limit = Math.max(0, Math.min(1 / 18, 2 * (2 - wanted)));
		el('rect', { x: X(0), y: 40, width: X(limit) - X(0), height: 212, fill: ink.green, 'fill-opacity': 0.09 }, svg);
		for (const e of [1.95, 2, 2.05]) {
			el('line', { x1: 54, x2: 474, y1: Y(e), y2: Y(e), stroke: ink.line }, svg);
			label(svg, 6, Y(e) + 4, e.toFixed(2), ink.muted, 11);
		}
		for (const a of [0, 0.04, 0.08, 0.12]) label(svg, X(a) - 8, 274, String(a), ink.muted, 11);
		for (const [fn, color] of [[(a: number) => 2 - 0.063 * a, ink.gold], [(a: number) => wanted + 0.437 * a, ink.blue]] as const) {
			el('path', { d: `M${X(0)},${Y(fn(0))}L${X(0.13)},${Y(fn(0.13))}`, fill: 'none', stroke: color, 'stroke-width': 2 }, svg);
		}
		el('line', { x1: X(alpha), x2: X(alpha), y1: 40, y2: 252, stroke: ink.text, 'stroke-dasharray': '4 4' }, svg);
		const b = sparseProductBudget(alpha, wanted);
		label(svg, 54, 22, b.allowed ? 'Within the explicit theorem regime' : 'Outside the explicit theorem regime', b.allowed ? ink.green : ink.red, 13);
		label(svg, 54, 300, 'gold: preprocessing   blue: all queries   α →', ink.muted, 11);
		out.textContent = `α = ${alpha.toFixed(3)} · w = ${wanted.toFixed(3)} · exponent: max(${b.preprocessing.toFixed(5)}, ${b.queries.toFixed(5)}) = ${b.total.toFixed(5)} · admissible α ≤ ${limit.toFixed(5)}${b.allowed ? ' · guaranteed saving over N²' : ' · no explicit-bound guarantee'}`;
		svg.setAttribute('aria-label', out.textContent);
	}
	slider(fig.controls, 'Middle exponent α', { min: 0.005, max: 0.125, step: 0.001, value: alpha }, (v) => { alpha = v; draw(); });
	slider(fig.controls, 'Wanted exponent w', { min: 1.94, max: 2, step: 0.001, value: wanted }, (v) => { wanted = v; draw(); });
	fig.controls.appendChild(out); draw();
}
