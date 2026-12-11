import { el } from '../../../overview/thumbs/svg';
import { figure } from '../../figure';
import { C, label, serif } from './common';

// Sourced dates; the chart is a timeline, not a computation
const LANES: { name: string; sub: string; from: number; fromNote: string; end: number | null; endNote: string; color: string }[] = [
	{ name: '3SUM', sub: 'n² needed', from: 1995, fromNote: 'Gajentaan–Overmars 1995', end: 2026.76, endNote: '5 Oct: O(n^1.9992)', color: C.violet },
	{ name: 'APSP', sub: 'n³ needed', from: 2010, fromNote: 'subcubic equivalences, Vassilevska Williams–Williams 2010', end: 2026.76, endNote: '5 Oct: O(n^2.9995)', color: C.blue },
	{ name: 'ETH', sub: '3-SAT needs 2^{Ω(n)}', from: 1999, fromNote: 'Impagliazzo–Paturi 1999', end: 2026.82, endNote: '26 Oct: 2^{o(n)} claimed', color: C.red },
	{ name: 'SETH', sub: 'k-SAT needs 2^{(1−o(1))n}', from: 1999, fromNote: 'Impagliazzo–Paturi; CIP 2009', end: 2026.82, endNote: '26 Oct: falls with ETH', color: C.accent },
	{ name: 'OV', sub: 'N² needed', from: 2005, fromNote: 'Williams 2005: SETH ⇒ OV', end: null, endNote: 'not refuted here', color: C.green },
];
const OCT: [number, string, string][] = [
	[5, '3SUM and APSP: Alman–Vassilevska Williams preprint (algorithm found by Claude)', C.violet],
	[16, 'ETH disproofs found by an OpenAI model and, independently, by a Claude model', C.red],
	[17, 'OpenAI: Lean formalization; first manuscript date', C.blue],
	[25, 'OpenAI manuscript revised (sharper bounds in m)', C.blue],
	[26, 'Announcements by OpenAI and Anthropic; repositories public', C.accent],
	[27, 'Reviewers\' letter circulates; first expert reactions', C.green],
	[29, 'Community exposition index', C.muted],
];

const W = 1100, H = 450;
const T = { x0: 150, x1: 1060, y0: 40 };
const Z = { x0: 150, x1: 1060, y: 330 };

export function pillarsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 11',
		'The pillars of fine-grained complexity, October 2026',
		'Top: when each hypothesis was formulated and when it was claimed broken. SETH, 3SUM and APSP are the three hypotheses most fine-grained lower bounds rest on; Orthogonal Vectors, the usual route from SETH to problems in P, is not refuted by those arguments. Bottom: the month itself. Dates are from the papers, the OpenAI announcement and the reviewers\' letter. This is a timeline of sources, not a computation.',
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const px = (y: number): number => T.x0 + ((y - 1992) / (2027.5 - 1992)) * (T.x1 - T.x0);
	for (let y = 1995; y <= 2025; y += 5) {
		el('line', { x1: px(y), x2: px(y), y1: T.y0 - 8, y2: T.y0 + LANES.length * 44, stroke: C.grid }, svg);
		label(svg, px(y), T.y0 - 14, String(y), 10, C.dim, { 'text-anchor': 'middle' });
	}
	LANES.forEach((l, i) => {
		const y = T.y0 + i * 44 + 14;
		label(svg, 20, y + 4, l.name, 14, l.color, serif);
		label(svg, 20, y + 19, l.sub, 9, C.dim);
		const x1 = px(l.end ?? 2027.3);
		el('rect', { x: px(l.from), y: y - 6, width: x1 - px(l.from), height: 12, rx: 3, fill: l.color, 'fill-opacity': 0.25, stroke: l.color, 'stroke-opacity': 0.6 }, svg);
		label(svg, px(l.from) + 6, y + 4, l.fromNote, 10, C.text);
		if (l.end) {
			el('line', { x1, x2: x1, y1: y - 10, y2: y + 10, stroke: l.color, 'stroke-width': 3 }, svg);
			label(svg, x1 - 8, y + 22, l.endNote, 10, l.color, { 'text-anchor': 'end' });
		} else label(svg, x1 - 8, y + 22, l.endNote, 10, l.color, { 'text-anchor': 'end' });
	});

	// October zoom
	label(svg, 20, Z.y - 40, 'October 2026', 14, C.text, serif);
	const dx = (d: number): number => Z.x0 + ((d - 1) / 30) * (Z.x1 - Z.x0);
	el('line', { x1: Z.x0, x2: Z.x1, y1: Z.y, y2: Z.y, stroke: C.axis }, svg);
	for (let d = 1; d <= 31; d++) {
		el('line', { x1: dx(d), x2: dx(d), y1: Z.y - 3, y2: Z.y + 3, stroke: C.axis }, svg);
		if (d === 1 || d % 5 === 0) label(svg, dx(d), Z.y - 14, String(d), 9, C.dim, { 'text-anchor': 'middle' });
	}
	// Numbered markers on the axis, the events listed underneath in two columns
	OCT.forEach(([d, s, color], i) => {
		el('circle', { cx: dx(d), cy: Z.y, r: 9, fill: color }, svg);
		label(svg, dx(d), Z.y + 4, String(i + 1), 10, '#0b0b0f', { 'text-anchor': 'middle', 'font-weight': 700 });
		const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4;
		const x = col ? 610 : 20, y = Z.y + 44 + row * 20;
		el('circle', { cx: x + 7, cy: y - 4, r: 7, fill: color }, svg);
		label(svg, x + 7, y - 0.5, String(i + 1), 9, '#0b0b0f', { 'text-anchor': 'middle', 'font-weight': 700 });
		label(svg, x + 22, y, `${d} Oct · ${s}`, 10.5, C.text);
	});
}
