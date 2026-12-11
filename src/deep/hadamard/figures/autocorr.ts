import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { CYCLIC_ORDERS, generators, paf, rowSum, slot } from '../math';

const W = 1100, H = 430;
const COLORS = [ink.blue, ink.green, ink.red, '#b48cf2'];

// Figure 5: the periodic autocorrelations of the four generators and their sum
export function autocorrFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Four autocorrelations that add up to a constant',
		`For a sequence ${tex`a`} of signs, ${tex`P_a(s) = \sum_i a_i a_{i+s}`} compares it with itself shifted by ${tex`s`} places around a circle; it is the inner product of two rows of the circulant matrix with first row ${tex`a`}. The thin lines are the four generators of the chosen matrix. Each wanders, as it would for a random sequence, where ${tex`P(s)`} is typically of size ${tex`\sqrt v`}. The white line is their sum. It is the same at every shift: ${tex`0`} for the five matrices without a border, which is the hypothesis of the Goethals–Seidel theorem, and ${tex`-4`} for the four with a border, where the border's four columns contribute ${tex`+4`} to every inner product and restore orthogonality. Finding four sequences whose fluctuations cancel exactly, at every one of hundreds of shifts, is the whole difficulty.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Periodic autocorrelations of the four generators' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let order = 668;

	function draw(): void {
		g.replaceChildren();
		const X = generators(order), v = X[0].length;
		const P = X.map((a) => Array.from({ length: v - 1 }, (_, k) => paf(a, k + 1)));
		const sum = P[0].map((_, k) => P.reduce((t, p) => t + p[k], 0));
		const top = Math.max(...P.flat().map(Math.abs), 8);
		const X0 = 70, X1 = W - 30, Y0 = 215, SY = 170 / top;
		const px = (s: number): number => X0 + ((s - 1) / (v - 2)) * (X1 - X0);
		for (const tick of [-top, -top / 2, 0, top / 2, top].map(Math.round)) {
			el('line', { x1: X0, y1: Y0 - tick * SY, x2: X1, y2: Y0 - tick * SY, stroke: tick === 0 ? '#4a4a5c' : '#22222c' }, g);
			text(g, X0 - 8, Y0 - tick * SY + 4, String(tick).replace('-', '−'), { 'font-size': 12, 'text-anchor': 'end' });
		}
		P.forEach((p, k) => el('path', { d: p.map((y, i) => `${i ? 'L' : 'M'}${px(i + 1).toFixed(1)},${(Y0 - y * SY).toFixed(1)}`).join(''), fill: 'none', stroke: COLORS[k], 'stroke-width': 1, opacity: 0.75 }, g));
		el('path', { d: sum.map((y, i) => `${i ? 'L' : 'M'}${px(i + 1).toFixed(1)},${(Y0 - y * SY).toFixed(1)}`).join(''), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.6 }, g);
		text(g, (X0 + X1) / 2, H - 10, `shift s = 1, …, ${v - 1}`, { 'font-size': 13, 'text-anchor': 'middle' });
		['X', 'Y', 'Z', 'W'].forEach((name, k) => text(g, X0 + 10 + k * 150, 24, `— P of ${name}, row sum ${rowSum(X[k])}`, { 'font-size': 12.5, fill: COLORS[k] }));
		text(g, X0 + 10 + 4 * 150, 24, '— the sum', { 'font-size': 12.5, fill: '#ffffff' });
		const values = [...new Set(sum)];
		const expected = -slot(order).border;
		out.textContent = `${values.length === 1 && values[0] === expected ? '✓' : '✗'} order ${order}: the sum is ${values.join(', ')} at all ${v - 1} nonzero shifts   ·   single sequences range over [${Math.min(...P.flat())}, ${Math.max(...P.flat())}], √v = ${Math.sqrt(v).toFixed(1)}   ·   −1 entries: ${X.map((a) => a.filter((x) => x < 0).length).join(', ')}`.replace(/-(\d)/g, '−$1');
	}
	select(fig.controls, 'order', CYCLIC_ORDERS.map(String), (i) => {
		order = CYCLIC_ORDERS[i];
		draw();
	});
	draw();
}
