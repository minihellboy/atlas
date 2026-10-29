import { el, hsl, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { BOUNDS } from '../math';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 430;
const G = { x0: 64, x1: 560, y0: 48, y1: 360 };
const LX = [1, 60]; // log₁₀ n
const LY = [0, 12]; // log₁₀ of the bound

// Distinct hues, in chronological order around the wheel; the final result in green
const HUES = [0.0, 0.07, 0.13, 0.19, 0.55, 0.6, 0.66, 0.75, 0.83, 0.91, 0.43];
const color = (i: number): string => hsl(HUES[i], 0.72, i === BOUNDS.length - 1 ? 0.6 : 0.66);

export function historyFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		`Thirty-one years of upper bounds on ${tex`\psi_n`}`,
		`Each published bound is ${tex`\psi_n \le C\cdot g(n)`} for some universal constant ${tex`C`} that is usually not computed. Here every ${tex`C`} is set to 1, so only the shape of ${tex`g`} is compared, on log scales. The asymptotic order of the curves is meaningful; where they cross is not. With ${tex`C = 1`}, the ${tex`\log^*`} bound of Song–Zhang v1 (1 October) sits above Letwin's ${tex`\log^{1/4} n`} for every ${tex`n`} below about ${tex`e^{4\cdot 10^9}`}, yet grows more slowly. The last line is the 4 October result: a constant.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const px = (lx: number): number => G.x0 + ((lx - LX[0]) / (LX[1] - LX[0])) * (G.x1 - G.x0);
	const py = (ly: number): number => G.y1 - ((Math.min(Math.max(ly, LY[0]), LY[1] + 1) - LY[0]) / (LY[1] - LY[0])) * (G.y1 - G.y0);
	const g = el('g', {}, svg);
	axes(
		g,
		G,
		[1, 10, 20, 30, 40, 50, 60].map((v) => [v, `10^${v}`]),
		[0, 2, 4, 6, 8, 10, 12].map((v) => [v, v ? `10^${v}` : '1']),
		px,
		py,
	);
	label(g, G.x0, G.y0 - 22, 'bound on ψn (constants set to 1)', 13, C.text, serif);
	label(g, G.x1, G.y1 + 32, 'dimension n →', 10, C.muted, { 'text-anchor': 'end' });

	const clip = el('clipPath', { id: 'kls-hist-clip' }, svg);
	el('rect', { x: G.x0, y: G.y0 - 2, width: G.x1 - G.x0, height: G.y1 - G.y0 + 4 }, clip);
	const curves = el('g', { 'clip-path': 'url(#kls-hist-clip)' }, svg);
	BOUNDS.forEach((b, i) => {
		const pts: number[] = [];
		for (let k = 0; k <= 400; k++) {
			const lx = LX[0] + ((LX[1] - LX[0]) * k) / 400;
			pts.push(px(lx), py(b.lnPsi(lx * Math.LN10) / Math.LN10));
		}
		el('path', { d: pathD(pts), fill: 'none', stroke: color(i), 'stroke-width': i === BOUNDS.length - 1 ? 3 : 1.8 }, curves);
	});
	const cursor = el('line', { y1: G.y0, y2: G.y1, stroke: C.text, 'stroke-opacity': 0.45 }, svg);
	const dots = BOUNDS.map((_, i) => el('circle', { r: 4, fill: color(i) }, svg));

	// The table on the right
	const T = { x: 610, y: 52, row: 27 };
	label(svg, T.x, T.y - 26, 'year', 10, C.dim);
	label(svg, T.x + 80, T.y - 26, 'authors', 10, C.dim);
	label(svg, T.x + 280, T.y - 26, 'bound', 10, C.dim);
	const valHead = label(svg, 1070, T.y - 26, '', 10, C.dim, { 'text-anchor': 'end' });
	const vals = BOUNDS.map((b, i) => {
		const y = T.y + i * T.row;
		el('rect', { x: T.x - 10, y: y - 10, width: 6, height: 6, fill: color(i) }, svg);
		label(svg, T.x, y - 2, b.year, 11, C.muted);
		label(svg, T.x + 80, y - 2, b.who.replace('Song–Zhang v2; Bizeul–Klartag–Lehec', 'Song–Zhang v2; Bizeul et al.'), 11, i === BOUNDS.length - 1 ? C.green : C.text);
		label(svg, T.x + 280, y - 2, b.text, 11, '#e8dcb8');
		return label(svg, 1070, y - 2, '', 11, C.text, { 'text-anchor': 'end' });
	});

	const fmtBig = (lg: number): string => (lg < 4 ? (10 ** lg).toPrecision(3) : `10^${lg.toFixed(1)}`);
	const update = (lx: number): void => {
		cursor.setAttribute('x1', String(px(lx)));
		cursor.setAttribute('x2', String(px(lx)));
		valHead.textContent = `at n = 10^${lx}`;
		BOUNDS.forEach((b, i) => {
			const ly = b.lnPsi(lx * Math.LN10) / Math.LN10;
			vals[i].textContent = fmtBig(ly);
			dots[i].setAttribute('cx', String(px(lx)));
			dots[i].setAttribute('cy', String(py(ly)));
			dots[i].setAttribute('visibility', ly > LY[1] + 0.3 ? 'hidden' : 'visible');
		});
		out.textContent = `n = 10^${lx}: √n = ${fmtBig(lx / 2)}, Klartag's √log n = ${Math.sqrt(lx * Math.LN10).toFixed(2)}`;
	};
	slider(fig.controls, 'dimension n = 10^', { min: 1, max: 60, step: 1, value: 6, format: (v) => String(v) }, update);
	spacer(fig.controls);
	const out = readout(fig.controls);
	update(6);
}
