import { el, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { crossover, GROWTH, largestN, log2T, type Growth } from '../algebra';
import { axes, bigN, C, label, serif, wallClock } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 610;
const P = { x0: 70, x1: 520, y0: 50, y1: 300 }; // practical: log₁₀ n vs log₁₀ seconds
const A = { x0: 620, x1: 1070, y0: 50, y1: 300 }; // asymptotic: log₁₀ log₁₀ n vs log₁₀ (log₂T / n)
const OPS = 1e9;
const BUDGETS: [string, number][] = [
	['1 second', Math.log2(OPS)],
	['1 day', Math.log2(OPS * 86400)],
	['age of universe', Math.log2(OPS * 4.35e17)],
];
// Explicit thresholds stated or computed from the sources (log₁₀ log₁₀ n)
const MARKS: [number, string][] = [
	[4, 'Anthropic, m = 5n: 10^(10⁴)'],
	[8, 'Anthropic, bound in n: 10^(10⁸)'],
	[Math.log10(7.63e10 * Math.log10(2)), 'OpenAI §2 parameters (Fig. 5)'],
];

export function growthFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'What "subexponential" buys: a growth calculator',
		`Left: wall-clock time at ${tex`10^9`} operations per second, polynomial factors and hidden constants dropped (the displayed bound shapes then use the constant ${tex`c`} in their exponent). Right: the exponent per variable, ${tex`\log_2 T / n`}, for astronomically large ${tex`n`}; brute force is 1, and a bound is subexponential exactly when this tends to 0. This comparison suppresses polynomial factors and does not extract a usable implementation constant. With ${tex`c = 1`} the sparse bound beats ${tex`1.307^n`} from ${tex`n \approx 800`}; the separate source-specific upper-bound estimates are marked by vertical lines on the right: ${tex`n`} around ${tex`10^{10^8}`} or ${tex`10^{10^{10}}`}, according to the Anthropic paper's own estimates and the paper parameters computed in Figure 5.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	let n = 100, c = 1;
	const shown = GROWTH;

	// Practical chart
	const pxP = (lg: number): number => P.x0 + ((lg - 0.5) / 3.5) * (P.x1 - P.x0); // log₁₀ n ∈ [0.5, 4]
	const YMIN = -9, YMAX = 30;
	const pyP = (ls: number): number => P.y1 - ((Math.max(YMIN, Math.min(YMAX + 2, ls)) - YMIN) / (YMAX - YMIN)) * (P.y1 - P.y0);
	axes(svg, P, [1, 2, 3, 4].map((v) => [v, ['10', '100', '1000', '10⁴'][v - 1]]), [-9, -6, -3, 0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30].filter((v) => v % 6 === 0 || v === -9).map((v) => [v, v === 0 ? '1 s' : `10${['⁻⁹', '⁻⁶', '⁻³', '', '³', '⁶', '⁹', '¹²', '¹⁵', '¹⁸', '²¹', '²⁴', '²⁷', '³⁰'][(v + 9) / 3]} s`]), pxP, pyP);
	label(svg, P.x0, P.y0 - 22, 'running time at 10⁹ operations / s', 13, C.text, serif);
	label(svg, P.x1, P.y1 + 32, 'number of variables n →', 10, C.muted, { 'text-anchor': 'end' });
	for (const [name, bits] of BUDGETS) {
		const y = pyP(bits * Math.log10(2) - 9);
		el('line', { x1: P.x0, x2: P.x1, y1: y, y2: y, stroke: C.dim, 'stroke-dasharray': '3 4' }, svg);
		label(svg, P.x0 + 6, y - 4, name, 9, C.dim);
	}
	const clipP = el('clipPath', { id: 'eth-growth-clip' }, svg);
	el('rect', { x: P.x0, y: P.y0, width: P.x1 - P.x0, height: P.y1 - P.y0 }, clipP);
	const gP = el('g', { 'clip-path': 'url(#eth-growth-clip)' }, svg);
	const pathsP = shown.map((g) => el('path', { fill: 'none', stroke: g.color, 'stroke-width': g.claim ? 2.4 : 1.6 }, gP));
	const cursor = el('line', { y1: P.y0, y2: P.y1, stroke: C.text, 'stroke-opacity': 0.4 }, svg);

	// Asymptotic chart
	const pxA = (llg: number): number => A.x0 + (llg / 12) * (A.x1 - A.x0);
	const pyA = (lr: number): number => A.y1 - ((Math.max(-4, Math.min(0.4, lr)) + 4) / 4.4) * (A.y1 - A.y0);
	axes(svg, A, [0, 2, 4, 6, 8, 10, 12].map((v) => [v, v ? `10^(10${['', '', '²', '', '⁴', '', '⁶', '', '⁸', '', '¹⁰', '', '¹²'][v]})` : '10']), [-4, -3, -2, -1, 0].map((v) => [v, v ? `10${['⁻⁴', '⁻³', '⁻²', '⁻¹'][v + 4]}` : '1']), pxA, pyA);
	label(svg, A.x0, A.y0 - 22, 'exponent per variable, log₂T / n', 13, C.text, serif);
	label(svg, A.x1, A.y1 + 32, 'n (doubly logarithmic) →', 10, C.muted, { 'text-anchor': 'end' });
	for (const [x, s] of MARKS) {
		el('line', { x1: pxA(x), x2: pxA(x), y1: A.y0, y2: A.y1, stroke: C.dim, 'stroke-dasharray': '2 4' }, svg);
		// Vertical labels along the marker lines, reading upwards from the axis
		const t = label(svg, pxA(x) - 5, A.y1 - 6, s, 9, C.dim);
		t.setAttribute('transform', `rotate(-90 ${pxA(x) - 5} ${A.y1 - 6})`);
	}
	const asym = shown.filter((g) => ['brute', 'ppsz', 'lean', 'paper', 'sparse'].includes(g.id));
	const pathsA = asym.map((g) => el('path', { fill: 'none', stroke: g.color, 'stroke-width': g.claim ? 2.4 : 1.6 }, svg));

	// Table
	const T = { y: 352, row: 26 };
	const colX = [24, 150, 340, 540, 660, 790, 940];
	const heads = ['CURVE', 'GROWTH', 'TIME AT n', 'n IN 1 s', 'n IN 1 DAY', 'n IN UNIVERSE AGE', 'BEATS 1.307ⁿ FROM'].map((h, i) => label(svg, colX[i], T.y, h, 9, C.dim));
	const nHead = heads[2];
	const cells = shown.map((g, i) => {
		const y = T.y + 22 + i * T.row;
		el('rect', { x: colX[0], y: y - 9, width: 12, height: 3, fill: g.color }, svg);
		label(svg, colX[0] + 18, y - 2, g.label, 12, g.claim ? g.color : C.text);
		label(svg, colX[1], y - 2, g.note.length > 30 ? g.note.slice(0, 29) + '…' : g.note, 10, C.muted);
		return [2, 3, 4, 5, 6].map((k) => label(svg, colX[k], y - 2, '', 11, C.text));
	});

	function curveP(g: Growth): string {
		const xy: number[] = [];
		for (let i = 0; i <= 300; i++) {
			const lg = 0.5 + (3.5 * i) / 300;
			const bits = log2T(g, lg * Math.LN10, c);
			xy.push(pxP(lg), pyP(bits * Math.log10(2) - 9));
		}
		return pathD(xy);
	}
	function curveA(g: Growth): string {
		const xy: number[] = [];
		for (let i = 0; i <= 300; i++) {
			const llg = (12 * i) / 300;
			const lnN = 10 ** llg * Math.LN10;
			xy.push(pxA(llg), pyA(g.lnRatio(lnN, c) / Math.LN10));
		}
		return pathD(xy);
	}

	function update(): void {
		shown.forEach((g, i) => pathsP[i].setAttribute('d', curveP(g)));
		asym.forEach((g, i) => pathsA[i].setAttribute('d', curveA(g)));
		cursor.setAttribute('x1', String(pxP(Math.log10(n))));
		cursor.setAttribute('x2', String(pxP(Math.log10(n))));
		nHead.textContent = `TIME AT n = ${n}`;
		shown.forEach((g, i) => {
			const [t, s1, sd, su, cross] = cells[i];
			t.textContent = wallClock(log2T(g, Math.log(n), c));
			s1.textContent = bigN(largestN(g, BUDGETS[0][1], c));
			sd.textContent = bigN(largestN(g, BUDGETS[1][1], c));
			su.textContent = bigN(largestN(g, BUDGETS[2][1], c));
			if (g.id === 'brute' || g.id === 'ppsz') cross.textContent = '—';
			else {
				const x = crossover(g, Math.log2(1.307), c);
				cross.textContent = x === null ? 'never (n ≤ 10^(10¹⁴))' : x === 0 ? 'always' : `n ≈ ${bigN(x)}`;
			}
		});
		note.textContent = `c = ${c < 0.1 ? c.toFixed(3) : c.toFixed(2)} in the exponent of the three displayed bound shapes`;
	}

	slider(fig.controls, 'n', { min: 1, max: 4, step: 0.01, value: Math.log10(n), format: (v) => String(Math.round(10 ** v)) }, (v) => {
		n = Math.round(10 ** v);
		update();
	});
	slider(fig.controls, 'constant c', { min: -2, max: 2, step: 0.01, value: 0, format: (v) => (10 ** v).toFixed(v < -1 ? 3 : 2) }, (v) => {
		c = 10 ** v;
		update();
	});
	spacer(fig.controls);
	const note = readout(fig.controls);
	update();
}
