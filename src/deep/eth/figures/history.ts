import { el, pathD } from '../../../overview/thumbs/svg';
import { figure } from '../../figure';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

// Best known worst-case bounds c^n (up to polynomial factors) for 3-SAT and #3-SAT.
// src: where the value is stated (OpenAI = the October paper's §1.1, Anthropic = its §1.2)
type Track = 'rand' | 'det' | 'count';
interface Bound {
	year: number;
	who: string;
	base: number;
	track: Track;
	src: string;
}
export const BOUNDS: Bound[] = [
	{ year: 1985, who: 'Monien–Speckenmeyer: branching', base: 1.619, track: 'det', src: 'golden ratio; cited in Anthropic §1' },
	{ year: 1997, who: 'Paturi–Pudlák–Zane (PPZ)', base: 1.588, track: 'rand', src: '2^{2n/3}; PPZ 1999' },
	{ year: 1999, who: 'Schöning: random walk', base: 4 / 3, track: 'rand', src: '(2 − 2/k)ⁿ; OpenAI §1.1.1' },
	{ year: 2002, who: 'Dantsin et al.: derandomized walk', base: 1.481, track: 'det', src: 'TCS 2002' },
	{ year: 2005, who: 'PPSZ (J. ACM), unique-SAT', base: 1.308, track: 'rand', src: 'OpenAI §1.1.1' },
	{ year: 2007, who: 'Kutzkov: #3-SAT', base: 1.6423, track: 'count', src: 'Anthropic §1.2' },
	{ year: 2011, who: 'Moser–Scheder: Schöning derandomized', base: 4 / 3, track: 'det', src: '(4/3 + ε)ⁿ; Anthropic §1.2' },
	{ year: 2014, who: 'Hertli: PPSZ for general 3-SAT', base: 1.308, track: 'rand', src: 'OpenAI §1.1.1' },
	{ year: 2018, who: 'Liu: branching + derandomized search', base: 1.32793, track: 'det', src: 'OpenAI §1.1.1' },
	{ year: 2019, who: 'Hansen–Kaplan–Zamir–Zwick: biased PPSZ', base: 1.30704, track: 'rand', src: 'STOC 2019' },
	{ year: 2026, who: 'Jiang–Cai (preprint)', base: 1.307031578, track: 'rand', src: 'OpenAI §1.1.1' },
	{ year: 2026, who: 'Kutzkov: complementary branching, #3-SAT', base: 1.637, track: 'count', src: 'OpenAI §1.1.2' },
	{ year: 2026.8, who: 'OpenAI; Anthropic: subexponential', base: 1, track: 'count', src: 'deterministic, counts' },
];

const COLOR: Record<Track, string> = { rand: C.blue, det: C.violet, count: C.green };
const TRACK: Record<Track, string> = { rand: 'randomized 3-SAT', det: 'deterministic 3-SAT', count: 'deterministic #3-SAT' };

const W = 1100, H = 420;
const G = { x0: 64, x1: 560, y0: 46, y1: 360 };

export function historyFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'Forty years of exponents for 3-SAT',
		`Each point is a worst-case bound ${tex`c^n`}, polynomial factors dropped; the line for each track steps down to the best value known at the time. Before 2026 every improvement changed the base ${tex`c`} by a little, and all of them were exponential: ${tex`c > 1`}. The October 2026 constructions are deterministic, count solutions, and run in ${tex`2^{o(n)}`}, whose limiting effective base ${tex`T(n)^{1/n}`} is 1 (and is not polynomial; see Figure 4). Sources: the related-work sections of the two papers, except where the right column says otherwise. Focus or hover a row.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const px = (y: number): number => G.x0 + ((y - 1982) / (2028 - 1982)) * (G.x1 - G.x0);
	const py = (b: number): number => G.y1 - ((b - 1) / 0.7) * (G.y1 - G.y0);
	axes(svg, G, [1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025].map((y) => [y, String(y)]), [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7].map((b) => [b, b.toFixed(1)]), px, py);
	label(svg, G.x0, G.y0 - 22, 'base c of the best bound cⁿ', 13, C.text, serif);
	el('line', { x1: G.x0, x2: G.x1, y1: py(4 / 3), y2: py(4 / 3), stroke: C.dim, 'stroke-dasharray': '2 5' }, svg);
	label(svg, G.x0 + 6, py(1) - 8, 'limiting base 1: subexponential', 10, C.accent);
	el('line', { x1: G.x0, x2: G.x1, y1: py(1), y2: py(1), stroke: C.accent, 'stroke-opacity': 0.5 }, svg);

	// Step lines: the running best per track
	for (const t of ['rand', 'det', 'count'] as Track[]) {
		const pts = BOUNDS.filter((b) => b.track === t || (b.base === 1 && t !== 'count')).sort((a, b) => a.year - b.year);
		const xy: number[] = [];
		let best = Infinity;
		for (const b of pts) {
			if (b.base >= best) continue;
			if (xy.length) xy.push(px(b.year), py(best));
			best = b.base;
			xy.push(px(b.year), py(best));
		}
		el('path', { d: pathD(xy), fill: 'none', stroke: COLOR[t], 'stroke-width': 1.6, 'stroke-opacity': 0.75 }, svg);
	}
	const dots = BOUNDS.map((b) => el('circle', { cx: px(b.year), cy: py(b.base), r: b.base === 1 ? 6 : 4, fill: b.base === 1 ? C.accent : COLOR[b.track] }, svg));
	const ring = el('circle', { r: 10, fill: 'none', stroke: C.text, 'stroke-width': 1.5, visibility: 'hidden' }, svg);

	// Table
	const T = { x: 600, y: 40, row: 24 };
	label(svg, T.x + 12, T.y, 'YEAR', 9, C.dim);
	label(svg, T.x + 56, T.y, 'RESULT', 9, C.dim);
	label(svg, 1076, T.y, 'BASE c', 9, C.dim, { 'text-anchor': 'end' });
	BOUNDS.forEach((b, i) => {
		const y = T.y + 22 + i * T.row;
		const row = el('g', { style: 'cursor: default', tabindex: 0, role: 'group', 'aria-label': `${b.who}, ${Math.floor(b.year)}, ${b.base === 1 ? 'limiting base 1' : `base ${b.base}`}` }, svg);
		el('rect', { x: T.x - 4, y: y - 15, width: 484, height: T.row - 2, fill: 'transparent' }, row);
		el('rect', { x: T.x, y: y - 8, width: 6, height: 6, fill: b.base === 1 ? C.accent : COLOR[b.track] }, row);
		label(row, T.x + 12, y - 2, String(Math.floor(b.year)), 11, C.muted);
		label(row, T.x + 56, y - 2, b.who, 11, b.base === 1 ? C.accent : C.text);
		label(row, 1076, y - 2, b.base === 1 ? '→ 1' : b.base.toFixed(b.base === 4 / 3 ? 3 : String(b.base).length > 6 ? 5 : 3), 11, b.base === 1 ? C.accent : C.text, { 'text-anchor': 'end' });
		row.addEventListener('mouseenter', () => {
			ring.setAttribute('cx', String(px(b.year)));
			ring.setAttribute('cy', String(py(b.base)));
			ring.setAttribute('visibility', 'visible');
			srcLine.textContent = `${b.who} · ${TRACK[b.track]} · source: ${b.src}`;
		});
		row.addEventListener('mouseleave', () => ring.setAttribute('visibility', 'hidden'));
		row.addEventListener('focus', () => row.dispatchEvent(new Event('mouseenter')));
		row.addEventListener('blur', () => ring.setAttribute('visibility', 'hidden'));
		dots[i].addEventListener('mouseenter', () => row.dispatchEvent(new Event('mouseenter')));
	});
	// Legend under the chart
	(['rand', 'det', 'count'] as Track[]).forEach((t, i) => {
		el('rect', { x: G.x0 + i * 170, y: G.y1 + 30, width: 10, height: 10, fill: COLOR[t] }, svg);
		label(svg, G.x0 + 16 + i * 170, G.y1 + 39, TRACK[t], 10, C.muted);
	});
	const srcLine = label(svg, T.x, H - 8, 'Focus or hover a row for its source.', 10, C.dim);
}
