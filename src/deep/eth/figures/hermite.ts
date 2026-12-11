import { el, pathD } from '../../../overview/thumbs/svg';
import { slider } from '../../figure';
import { chart, ink, label, studyFigure } from '../../study';
import { rationalText, recoverHermite, taylorCoefficient, vanishingPolynomial } from '../research';

export function hermiteFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab C', 'Recover an inaccessible value from local Taylor data',
		'This exact toy polynomial has degree 4. At each accessible point t = 1,…,Q, retain J Taylor coefficients, including the value. The samples determine H(0) precisely when QJ > 4. Arithmetic in the table uses exact integers and rational elimination; the graph is a floating-point illustration. This demonstrates Hermite recovery, not construction or efficient evaluation of the SAT deformation.');
	const p = [7n, -3n, 2n, 1n, -1n];
	let Q = 2, J = 2;
	const grid = document.createElement('div'); grid.className = 'eth-lab-grid'; fig.body.append(grid);
	const plot = document.createElement('div'); grid.append(plot);
	const svg = chart(plot, 'Polynomial values and a second polynomial with the same Taylor data', 310);
	const detail = document.createElement('div'); detail.className = 'eth-inspector'; grid.append(detail);
	function draw(): void {
		const nodes = Array.from({ length: Q }, (_, i) => BigInt(i + 1));
		const values = nodes.map((t) => Array.from({ length: J }, (_, j) => taylorCoefficient(p, t, j)));
		const recovered = recoverHermite(nodes, values, 4), vanishing = vanishingPolynomial(nodes, J);
		const alt = p.map((v, i) => v + (vanishing[i] ?? 0n));
		const evalP = (poly: bigint[], x: number): number => poly.reduceRight((s, c) => s * x + Number(c), 0);
		const xmax = Q + 0.3, samples = Array.from({ length: 121 }, (_, i) => xmax * i / 120);
		const ys = samples.flatMap((x) => recovered ? [evalP(p, x)] : [evalP(p, x), evalP(alt, x)]);
		const ymin = Math.min(...ys, 0) - 3, ymax = Math.max(...ys, 7) + 3;
		const X = (x: number): number => 45 + x / xmax * 420, Y = (y: number): number => 260 - (y - ymin) / (ymax - ymin) * 205;
		svg.replaceChildren();
		el('line', { x1: 45, x2: 465, y1: Y(0), y2: Y(0), stroke: ink.line }, svg);
		label(svg, 45, 24, recovered ? 'Unique recovery within degree ≤ 4' : 'Two compatible answers at zero', ink.text, 13);
		label(svg, 45, 44, 'gold: H     red: H + ∏(T − t)^J', ink.muted, 11);
		for (const [poly, color] of [[p, ink.gold], ...(!recovered ? [[alt, ink.red] as const] : [])] as const) {
			el('path', { d: pathD(samples.flatMap((x) => [X(x), Y(evalP(poly, x))])), fill: 'none', stroke: color, 'stroke-width': 2 }, svg);
			el('circle', { cx: X(0), cy: Y(Number(poly[0])), r: 4, fill: color }, svg);
		}
		nodes.forEach((t) => { const x = X(Number(t)); el('line', { x1: x, x2: x, y1: 58, y2: 260, stroke: ink.line, 'stroke-dasharray': '3 4' }, svg); el('circle', { cx: x, cy: Y(Number(taylorCoefficient(p, t, 0))), r: 4, fill: ink.blue }, svg); label(svg, x - 4, 282, String(t), ink.muted, 12); });
		label(svg, 40, 282, '0', ink.gold, 12); label(svg, 400, 301, 'T →', ink.muted, 12);
		detail.innerHTML = `<div class="eth-verdict ${recovered ? 'is-checked' : ''}">${Q * J} conditions · ${recovered ? 'determined' : 'underdetermined'}</div>
			<h3>${recovered ? `H(0) = ${rationalText(recovered[0])}` : `H(0) could be 7 or ${alt[0]}`}</h3>
			<div class="table-scroll"><table class="history"><thead><tr><th>t</th>${Array.from({ length: J }, (_, j) => `<th>[z${j ? `<sup>${j}</sup>` : '<sup>0</sup>'}] H(t+z)</th>`).join('')}</tr></thead><tbody>${nodes.map((t, i) => `<tr><td>${t}</td>${values[i].map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
			<p>${recovered ? 'A difference of two solutions would have Q roots of multiplicity J. A nonzero polynomial of degree ≤ 4 cannot have more than 4 roots counted with multiplicity.' : 'Add V(T) = ∏(T − t)^J. It has degree QJ ≤ 4 and vanishes to order J at every sampled point. It changes H(0), while preserving every displayed coefficient.'}</p>
			<p class="study-note">H(T) = 7 − 3T + 2T² + T³ − T⁴. In the proof, degree ≤ 3nR replaces 4, and QJ > 3nR is the recovery condition.</p>`;
	}
	slider(fig.controls, 'Sample points Q', { min: 1, max: 4, step: 1, value: Q }, (v) => { Q = v; draw(); });
	slider(fig.controls, 'Taylor coefficients J', { min: 1, max: 3, step: 1, value: J }, (v) => { J = v; draw(); }); draw();
}
