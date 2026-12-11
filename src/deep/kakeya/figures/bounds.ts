import { el } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { studyFigure } from '../../study';
import { C, label } from './common';

const W = 1100, H = 430;

export interface Bound {
	year: number;
	value: number; // as drawn
	shown: string; // the bound as stated
	who: string;
	notion: string;
	general: boolean; // a bound for every Kakeya set in ℝ³ (false: a special class)
	href?: string;
	cite: string;
	place?: 'left' | 'below' | 'belowLeft'; // where the label goes (default: above right)
	tag?: string; // a short qualifier for the label
}

const ext = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

// Lower bounds for the dimension of Kakeya sets in ℝ³, as recounted in
// Katz–Zahl (arXiv:1704.07210v3, §1.1) and Wang–Zahl (arXiv:2502.17655v1, §1.4)
export const BOUNDS: Bound[] = [
	{ year: 1971, value: 2, shown: '2', who: 'Davies', notion: 'Hausdorff (from the plane)', general: true, cite: 'R. Davies, Proc. Cambridge Philos. Soc. 69 (1971); the planar theorem gives at least 2 in ℝ³ (Katz–Zahl §1.1)' },
	{ year: 1991, value: 7 / 3, shown: '7/3', who: 'Bourgain', notion: 'Hausdorff', general: true, cite: 'J. Bourgain, Geom. Funct. Anal. 1 (1991) 147–187' },
	{ year: 1995, value: 2.5, shown: '5/2', who: 'Wolff', notion: 'Hausdorff, via a maximal function estimate (the hairbrush)', general: true, place: 'left', cite: 'T. Wolff, Rev. Mat. Iberoam. 11 (1995) 651–674' },
	{ year: 2000, value: 2.56, shown: '5/2 + c', who: 'Katz, Łaba, Tao', notion: 'upper Minkowski', general: true, place: 'below', tag: 'Minkowski', cite: 'N. H. Katz, I. Łaba, T. Tao, Ann. of Math. 152 (2000) 383–446; c a small absolute constant' },
	{ year: 2019, value: 2.56, shown: '5/2 + ε₀', who: 'Katz, Zahl', notion: 'Hausdorff (arXiv 2017)', general: true, place: 'left', tag: 'Hausdorff', href: 'https://arxiv.org/abs/1704.07210v3', cite: 'N. H. Katz, J. Zahl, J. Amer. Math. Soc. 32 (2019) 195–259, arXiv:1704.07210' },
	{ year: 2022, value: 3, shown: '3', who: 'Wang, Zahl', notion: 'Hausdorff, sticky Kakeya sets only', general: false, place: 'left', tag: 'sticky sets', href: 'https://arxiv.org/abs/2210.09581v2', cite: 'H. Wang, J. Zahl, arXiv:2210.09581 (2022; v2 2025)' },
	{ year: 2024, value: 3, shown: '3', who: 'Wang, Zahl', notion: 'Assouad dimension', general: false, place: 'left', tag: 'Assouad', href: 'https://arxiv.org/abs/2401.12337v2', cite: 'H. Wang, J. Zahl, arXiv:2401.12337 (2024; v2 2025)' },
	{ year: 2025, value: 3, shown: '3', who: 'Wang, Zahl', notion: 'Minkowski and Hausdorff: the conjecture', general: true, place: 'belowLeft', href: 'https://arxiv.org/abs/2502.17655v1', cite: 'H. Wang, J. Zahl, arXiv:2502.17655v1 (2025)' },
];

// Figure 8: fifty-four years of lower bounds in ℝ³
export function boundsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'Lower bounds for the dimension of a Kakeya set in ℝ³',
		'Each step is a theorem that every Kakeya set in ℝ³ has dimension at least the value shown; the open diamonds are bounds for special classes of Kakeya sets (sticky sets, and Assouad dimension, which can exceed the Hausdorff and Minkowski dimensions). The constants c and ε₀ of 2000 and 2019 are tiny and not specified numerically; they are drawn exaggerated. Click a marker for the reference. The list follows the accounts in Katz–Zahl (§1.1) and Wang–Zahl (§1.4); it is not a complete history (results for the Kakeya maximal function and in higher dimensions are omitted).',
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A step chart of Kakeya dimension bounds from 1971 to 2025' }, wideHost(fig.body, 720));
	const out = readout(fig.controls);
	const X = (y: number): number => 80 + ((y - 1968) / (2027 - 1968)) * 960;
	const Y = (v: number): number => 360 - ((v - 1.9) / (3.1 - 1.9)) * 320;
	for (const v of [2, 2.5, 3]) {
		el('line', { x1: 80, x2: 1040, y1: Y(v), y2: Y(v), stroke: C.grid }, svg);
		label(svg, 70, Y(v) + 4, v === 2.5 ? '5/2' : String(v), 12, C.muted, { 'text-anchor': 'end' });
	}
	for (let y = 1970; y <= 2025; y += 5) label(svg, X(y), 385, String(y), 11, C.dim, { 'text-anchor': 'middle' });
	el('line', { x1: 80, x2: 1040, y1: 360, y2: 360, stroke: C.axis }, svg);
	label(svg, 80, 24, 'dimension at least', 12, C.muted);
	// the step function through the general bounds
	const gen = BOUNDS.filter((b) => b.general);
	let d = `M${X(gen[0].year)},${Y(gen[0].value)}`;
	for (let i = 1; i < gen.length; i++) d += `H${X(gen[i].year)}V${Y(gen[i].value)}`;
	d += `H${X(2026.5)}`;
	el('path', { d, fill: 'none', stroke: C.green, 'stroke-width': 2.5 }, svg);
	const marks: SVGElement[] = [];
	const pick = (i: number): void => {
		const b = BOUNDS[i];
		marks.forEach((m, j) => m.setAttribute('stroke-width', j === i ? '3' : '1.5'));
		out.innerHTML = `${b.year} · ${b.who} · at least ${b.shown} · ${b.notion} · ${b.href ? ext(b.href, b.cite) : b.cite}`;
	};
	BOUNDS.forEach((b, i) => {
		const x = X(b.year), y = Y(b.value) - (b.general ? 0 : 24 + (b.year - 2022) * 10);
		const m = b.general
			? el('circle', { cx: x, cy: y, r: 7, fill: C.green, stroke: C.text, 'stroke-width': 1.5, cursor: 'pointer' }, svg)
			: el('path', { d: `M${x},${y - 8}L${x + 8},${y}L${x},${y + 8}L${x - 8},${y}Z`, fill: '#0b0b0f', stroke: C.gold, 'stroke-width': 1.5, cursor: 'pointer' }, svg);
		m.addEventListener('click', () => pick(i));
		marks.push(m);
		const left = b.place === 'left' || b.place === 'belowLeft', below = b.place === 'below' || b.place === 'belowLeft';
		label(svg, x + (left ? -14 : 12), below ? y + 24 : b.general ? y - 10 : y + 4, `${b.who} ${b.year}: ${b.shown}${b.tag ? ` (${b.tag})` : ''}`, 11.5, b.general ? C.text : C.gold, { 'text-anchor': left ? 'end' : 'start' });
	});
	pick(BOUNDS.length - 1);
}
