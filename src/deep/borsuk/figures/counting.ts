import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { cubeCount, isPrime, isPrimePower, KK_BASE, kkCount, log10Big } from '../math';

const W = 640, H = 420;
const L = 70, R = 620, T = 36, B = 360;
const X0 = 1, X1 = 4, Y0 = 0, Y1 = 5; // log10 ranges

const fmt = (x: bigint): string => x.toLocaleString('en');

// Figure 5: exact counts. Pieces forced by the Frankl–Wilson bound against the
// n + 1 Borsuk allows, for the ±1 family and for Kahn–Kalai's balanced cuts
export function countingFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Exponential beats linear: where the count first exceeds n + 1',
		`Each dot is one construction, placed at its dimension ${tex`d`} and the number of pieces it forces, both on log scales; Borsuk's conjecture allows ${tex`d + 1`} (the grey line), so a dot above the line is a counterexample. Green: the ${tex`\pm1`} family ${tex`Q_{4p}`} of Figures 3–4, in dimension ${tex`\binom{4p}{2}`}, forcing ${tex`\lceil 2^{4p-2} / \sum_{i<p}\binom{4p-1}{i}\rceil`} pieces; it first crosses at ${tex`p = 11`}, ${tex`d = 946`}. Gold: Kahn and Kalai's balanced cuts of ${tex`K_{4k}`}, in dimension ${tex`\binom{4k}{2} - 1`}, forcing ${tex`\lceil \tfrac12\binom{4k}{2k} / \binom{4k-1}{k-1}\rceil`} pieces (Frankl–Wilson needs ${tex`k`} a prime power). Hollow gold: the same with the extra factor 2 of the 1993 paper, which leaves ${tex`k = 13`} below the line. Every number is a BigInt computed in the page. The dashed curve is the growth rate ${tex`c^{\sqrt d}`}, ${tex`c = (27/16)^{1/\sqrt8} \approx 1.203`}, which both families share.`,
	);
	fig.body.classList.add('borsuk-chart');
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Pieces forced against dimension' }, fig.body);
	const xOf = (lg: number): number => L + ((lg - X0) / (X1 - X0)) * (R - L);
	const yOf = (lg: number): number => B - ((lg - Y0) / (Y1 - Y0)) * (B - T);
	for (let e = X0; e <= X1; e++) {
		el('line', { x1: xOf(e), x2: xOf(e), y1: T, y2: B, stroke: '#24242e' }, svg);
		text(svg, xOf(e), B + 20, `10${'⁰¹²³⁴'[e]}`, { 'font-size': 15, 'text-anchor': 'middle', fill: ink.muted });
	}
	for (let e = Y0; e <= Y1; e++) {
		el('line', { x1: L, x2: R, y1: yOf(e), y2: yOf(e), stroke: '#24242e' }, svg);
		text(svg, L - 8, yOf(e) + 4, `10${'⁰¹²³⁴⁵'[e]}`, { 'font-size': 15, 'text-anchor': 'end', fill: ink.muted });
	}
	text(svg, (L + R) / 2, B + 46, 'dimension d', { 'font-size': 15, 'text-anchor': 'middle', fill: ink.muted });
	text(svg, L, T - 14, 'pieces forced', { 'font-size': 15, fill: ink.muted, 'text-anchor': 'middle' });
	// d + 1 line
	el('line', { x1: xOf(X0), y1: yOf(Math.log10(10 + 1)), x2: xOf(X1), y2: yOf(Math.log10(10001)), stroke: '#8a8a9a', 'stroke-width': 2 }, svg);
	text(svg, xOf(3.55), yOf(3.55) + 22, 'n + 1', { 'font-size': 15, fill: '#8a8a9a' });
	// growth curve c^{√d}
	let d = '';
	for (let i = 0; i <= 120; i++) {
		const lg = X0 + ((X1 - X0) * i) / 120;
		const v = Math.sqrt(10 ** lg) * Math.log10(KK_BASE);
		if (v > Y1) break;
		d += `${i ? 'L' : 'M'}${xOf(lg).toFixed(1)} ${yOf(v).toFixed(1)}`;
	}
	el('path', { d, fill: 'none', stroke: ink.muted, 'stroke-dasharray': '4 4', 'stroke-width': 1.2 }, svg);

	const ks = Array.from({ length: 19 }, (_, i) => i + 2);
	const cube = ks.filter((k) => k > 2 && isPrime(k)).map(cubeCount);
	const kk = ks.filter(isPrimePower).map(kkCount);
	const dotsCube = cube.map((c) => {
		const y = log10Big(c.pieces);
		return y <= Y1 ? el('circle', { cx: xOf(Math.log10(c.dim)), cy: yOf(y), r: 5, fill: ink.green }, svg) : null;
	});
	const dotsKK = kk.map((c) => {
		const y = log10Big(c.corrected), y2 = log10Big(c.printed);
		const a = y <= Y1 ? el('circle', { cx: xOf(Math.log10(c.dim)), cy: yOf(y), r: 5, fill: ink.gold }, svg) : null;
		if (y2 <= Y1) el('circle', { cx: xOf(Math.log10(c.dim)), cy: yOf(y2), r: 4, fill: 'none', stroke: ink.gold, 'stroke-width': 1.3 }, svg);
		return a;
	});
	const ring = el('circle', { r: 10, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, svg);
	const ring2 = el('circle', { r: 10, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, svg);
	// Legend
	el('circle', { cx: L + 14, cy: T + 14, r: 5, fill: ink.green }, svg);
	text(svg, L + 26, T + 18, '±1 vectors, n = 4p', { 'font-size': 15, fill: ink.text });
	el('circle', { cx: L + 14, cy: T + 36, r: 5, fill: ink.gold }, svg);
	text(svg, L + 26, T + 40, 'Kahn–Kalai cuts, m = 4k', { 'font-size': 15, fill: ink.text });
	el('circle', { cx: L + 14, cy: T + 58, r: 4, fill: 'none', stroke: ink.gold, 'stroke-width': 1.3 }, svg);
	text(svg, L + 26, T + 62, '… with the 1993 factor 2', { 'font-size': 15, fill: ink.text });

	const out = readout(fig.controls);
	function show(k: number): void {
		const c = cube.find((r) => r.p === k);
		const q = kk.find((r) => r.k === k);
		const place = (circle: SVGCircleElement, dot: SVGCircleElement | null | undefined): void => {
			if (dot) {
				circle.setAttribute('cx', dot.getAttribute('cx')!);
				circle.setAttribute('cy', dot.getAttribute('cy')!);
				circle.setAttribute('visibility', 'visible');
			} else circle.setAttribute('visibility', 'hidden');
		};
		place(ring, c ? dotsCube[cube.indexOf(c)] : null);
		place(ring2, q ? dotsKK[kk.indexOf(q)] : null);
		const parts: string[] = [];
		if (c) parts.push(`<b style="color:${ink.green}">±1, p = ${k}</b>: n = ${c.n}, d = C(${c.n}, 2) = ${c.dim}; |Q| = 2^${c.n - 2} = ${fmt(c.points)}; largest piece ≤ ${fmt(c.alpha)}; pieces ≥ <b>${fmt(c.pieces)}</b> vs d + 1 = ${c.dim + 1}${c.beats ? ' ✓ counterexample' : ''}`);
		else parts.push(`<span style="color:${ink.muted}">±1 family: p = ${k} is not an odd prime</span>`);
		if (q) parts.push(`<b style="color:${ink.gold}">cuts, k = ${k}</b>: m = ${q.m}, d = ${q.dim}; ${fmt(q.cuts)} cuts; pieces ≥ <b>${fmt(q.corrected)}</b> vs d + 1 = ${q.dim + 1}${q.corrected > BigInt(q.dim + 1) ? ' ✓ counterexample' : ''} (1993 formula: ${fmt(q.printed)})`);
		else parts.push(`<span style="color:${ink.muted}">cuts: k = ${k} is not a prime power</span>`);
		out.innerHTML = parts.join('<br>');
	}
	slider(fig.controls, 'k (or p)', { min: 2, max: 20, step: 1, value: 11 }, show);
	show(11);
}
