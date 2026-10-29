import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { PAPER } from '../math';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 470;
const A = { x0: 62, x1: 500, y0: 50, y1: 360 }; // log₁₀(pairs/n) against log₁₀ n
const B = { x0: 620, x1: 1070, y0: 50, y1: 360 }; // log₁₀(exponent − 1) against log₁₀ ln ln n
const EPS = PAPER.eps(101); // 6.239·10⁻³⁸
const SAWIN = 0.014; // reported, secondary sources only
const LOG10E = Math.LOG10E;

// Figure 6: why 1 + ε with ε ≈ 6·10⁻³⁸ beats the grid only for astronomically
// large n. Left: pairs per point on log scales, the familiar picture. Right:
// the excess exponent, where the grid's c/ln ln n is a straight line.
export function exponentFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		`How small is ${tex`\eps`}? Where the new construction overtakes the grid`,
		`Left: unit pairs per point, ${tex`\log_{10}(\text{pairs}/n)`}, for point sets of size ${tex`n`} up to ${tex`10^{60}`}. The ceiling is the Spencer–Szemerédi–Trotter bound ${tex`n^{4/3}`} (constants set to 1). Erdős's grid gives ${tex`n^{1 + c/\ln\ln n}`}; the constant ${tex`c`} is not tracked here and is set to 1 for illustration (slider). The new construction gives ${tex`n^{1+\eps}`}; with the paper's ${tex`\eps = 6.24\cdot 10^{-38}`} its curve is indistinguishable from 0 on any drawable scale, so the toggle swaps in an exaggerated ${tex`\eps = 0.05`}, clearly labelled. Right: the excess exponent itself, on log scales against ${tex`\log_{10}\ln\ln n`}. The grid's ${tex`c/\ln\ln n`} becomes a line of slope ${tex`-1`} that falls below every constant ${tex`\eps`} eventually. For the paper's ${tex`\eps`} the crossing is at ${tex`\ln\ln n \approx 1.6\cdot 10^{37}`}, that is ${tex`n \approx 10^{10^{7\cdot 10^{36}}}`}. Sawin's reported improvement to about 1.014 (secondary sources) would move it to ${tex`\ln\ln n \approx 71`}.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	let c = 1, exaggerate = false, xb = 37.2;

	const ax = (v: number): number => A.x0 + (v / 60) * (A.x1 - A.x0);
	const ay = (v: number): number => A.y1 - (v / 20) * (A.y1 - A.y0);
	const bx = (v: number): number => B.x0 + (v / 40) * (B.x1 - B.x0);
	const by = (v: number): number => B.y0 + (-v / 40) * (B.y1 - B.y0);
	const clipA = el('clipPath', { id: 'ud-exp-a' }, svg);
	el('rect', { x: A.x0, y: A.y0, width: A.x1 - A.x0, height: A.y1 - A.y0 }, clipA);
	const clipB = el('clipPath', { id: 'ud-exp-b' }, svg);
	el('rect', { x: B.x0, y: B.y0 - 2, width: B.x1 - B.x0, height: B.y1 - B.y0 + 4 }, clipB);

	const frame = el('g', {}, svg);
	axes(frame, A, [0, 10, 20, 30, 40, 50, 60].map((v) => [v, v ? `10^${v}` : '1']), [0, 5, 10, 15, 20].map((v) => [v, v ? `10^${v}` : '1']), ax, ay);
	label(frame, A.x0, A.y0 - 22, 'unit pairs per point, pairs / n', 13, C.text, serif);
	label(frame, A.x1, A.y1 + 32, 'number of points n →', 10, C.muted, { 'text-anchor': 'end' });
	axes(frame, B, [0, 10, 20, 30, 40].map((v) => [v, `10^${v}`]), [0, -10, -20, -30, -40].map((v) => [v, v ? `10^${v}` : '1']), bx, by);
	label(frame, B.x0, B.y0 - 22, 'excess exponent: pairs = n^(1 + this)', 13, C.text, serif);
	label(frame, B.x1, B.y1 + 32, 'ln ln n →', 10, C.muted, { 'text-anchor': 'end' });

	const curves = el('g', {}, svg);
	const cursor = el('g', {}, svg);
	const digits = label(svg, 62, 420, '', 12, C.eq);
	const digits2 = label(svg, 62, 444, '', 11, C.muted);

	const legend = (g: Element, x: number, y: number, col: string, s: string, dash = false): void => {
		el('line', { x1: x, x2: x + 22, y1: y - 4, y2: y - 4, stroke: col, 'stroke-width': 2, 'stroke-dasharray': dash ? '5 4' : 'none' }, g);
		label(g, x + 28, y, s, 11, col);
	};

	function draw(): void {
		curves.replaceChildren();
		const eps = exaggerate ? 0.05 : EPS;
		// --- left
		const gA = el('g', { 'clip-path': 'url(#ud-exp-a)' }, curves);
		const line = (f: (x: number) => number, col: string, w = 2, dash = false, from = 0): void => {
			const pts: number[] = [];
			for (let i = 0; i <= 300; i++) {
				const x = from + ((60 - from) * i) / 300;
				pts.push(ax(x), ay(f(x)));
			}
			el('path', { d: pathD(pts), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-dasharray': dash ? '6 5' : 'none' }, gA);
		};
		line((x) => x / 3, C.red);
		line(() => 0, C.muted, 1.5, true);
		// grid: (c / ln ln n)·log₁₀ n, drawn where ln ln n ≥ 1
		line((x) => (c / Math.log(x / LOG10E)) * x, C.blue, 2, false, Math.exp(3 * c) * LOG10E);
		line((x) => eps * x, exaggerate ? C.violet : C.green, 2.4);
		legend(curves, A.x0 + 12, A.y0 + 16, C.red, 'n^(4/3): Spencer–Szemerédi–Trotter ceiling');
		legend(curves, A.x0 + 12, A.y0 + 34, C.blue, `Erdős grid, n^(1 + c/ln ln n), c = ${c}`);
		legend(curves, A.x0 + 12, A.y0 + 52, exaggerate ? C.violet : C.green, exaggerate ? 'n^(1+ε), ε = 0.05 (EXAGGERATED)' : 'n^(1+ε), ε = 6.24·10⁻³⁸ (on the axis)');
		legend(curves, A.x0 + 12, A.y0 + 70, C.muted, 'n: one partner per point', true);

		// --- right
		const gB = el('g', { 'clip-path': 'url(#ud-exp-b)' }, curves);
		const hline = (v: number, col: string, dash = false): void => {
			el('line', { x1: B.x0, x2: B.x1, y1: by(v), y2: by(v), stroke: col, 'stroke-width': 2, 'stroke-dasharray': dash ? '6 5' : 'none' }, gB);
		};
		const lc = Math.log10(c);
		const x3 = Math.log10(3 * c); // start where the grid's excess c/ln ln n drops below 1/3
		el('line', { x1: bx(x3), y1: by(lc - x3), x2: bx(40), y2: by(lc - 40), stroke: C.blue, 'stroke-width': 2 }, gB);
		hline(Math.log10(1 / 3), C.red);
		hline(Math.log10(SAWIN), C.accent, true);
		hline(Math.log10(EPS), C.green);
		if (exaggerate) hline(Math.log10(0.05), C.violet);
		const cross = (e: number, col: string): void => {
			const x = Math.log10(c / e);
			el('circle', { cx: bx(x), cy: by(Math.log10(e)), r: 5, fill: 'none', stroke: col, 'stroke-width': 2 }, gB);
		};
		cross(EPS, C.green);
		cross(SAWIN, C.accent);
		if (exaggerate) cross(0.05, C.violet);
		const LX = bx(21), LY = by(-5);
		el('rect', { x: LX - 10, y: LY - 16, width: 250, height: exaggerate ? 70 : 52, rx: 4, fill: '#111117', stroke: '#23232d' }, curves);
		legend(curves, LX, LY, C.red, '4/3 − 1: the n^(4/3) ceiling');
		legend(curves, LX, LY + 18, C.accent, 'Sawin, reportedly ≈ 0.014', true);
		label(curves, B.x0 + 6, by(Math.log10(EPS)) - 6, 'ε = 6.24·10⁻³⁸ (arXiv:2605.20695)', 10, C.green);
		label(curves, bx(14), by(lc - 14) - 8, `grid: c / ln ln n`, 10, C.blue);
		if (exaggerate) legend(curves, LX, LY + 36, C.violet, 'ε = 0.05 (exaggerated)');

		drawCursor();
		const s = EPS.toExponential(3);
		digits.textContent = `ε = 0.${'0'.repeat(37)}${s.slice(0, 5).replace('.', '')}…  (37 zeros after the point)`;
		digits2.textContent = `ln(⌈x⌉/x) / (ln 36 + 4k ln p) with x = 18r³/π, k = ⌈x⌉ − 1, r = 510510, p = 101: the margin ⌈x⌉/x − 1 ≈ 8.8·10⁻¹⁹ over a denominator ≈ 1.4·10¹⁹`;
	}

	function drawCursor(): void {
		cursor.replaceChildren();
		el('line', { x1: bx(xb), x2: bx(xb), y1: B.y0, y2: B.y1, stroke: C.text, 'stroke-opacity': 0.4 }, cursor);
		// log₁₀ log₁₀ n = 10^xb · log₁₀ e − log₁₀ ln 10
		const ll = 10 ** xb * LOG10E - Math.log10(Math.LN10);
		const grid = c / 10 ** xb;
		const sci = (v: number): string => (v < 1e4 ? v.toPrecision(3) : `${(v / 10 ** Math.floor(Math.log10(v))).toFixed(2)}·10^${Math.floor(Math.log10(v))}`);
		const n = ll < 1 ? `n ≈ 10^${(10 ** ll).toPrecision(3)}` : `n ≈ 10^(10^(${sci(ll)}))`;
		out.textContent = `ln ln n = 10^${xb.toFixed(1)}: ${n} · grid excess c/ln ln n = ${grid.toExponential(2)} · ${grid > EPS ? 'grid still ahead of n^(1+ε)' : 'n^(1+ε) ahead of the grid'}`;
	}

	slider(fig.controls, 'grid constant c (illustrative)', { min: 0.25, max: 2, step: 0.25, value: c, format: (v) => v.toFixed(2) }, (v) => {
		c = v;
		draw();
	});
	button(fig.controls, 'Exaggerate ε', (b) => {
		exaggerate = !exaggerate;
		b.classList.toggle('on', exaggerate);
		draw();
	});
	slider(fig.controls, 'ln ln n = 10^', { min: 0, max: 40, step: 0.1, value: xb, format: (v) => v.toFixed(1) }, (v) => {
		xb = v;
		drawCursor();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}
