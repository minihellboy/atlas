import { el, text } from '../../../overview/thumbs/svg';
import { readout } from '../../figure';
import { ink, studyFigure } from '../../study';
import { RECORDS } from '../math';

const W = 640, H = 400;
const L = 64, R = 620, T = 20, B = 340;
const YR0 = 1990, YR1 = 2028;
const LG0 = Math.log10(2), LG1 = Math.log10(2500);

// Figure 6: the lowest dimension with a known counterexample, by year
export function recordsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'Thirty-three years of record dimensions',
		`The lowest dimension in which a counterexample was known, by year, on a log scale; click a dot for the construction and its source. Three families: Frankl–Wilson-type vector sets (1993–2000), spherical codes (2002–2003) and the ${'G₂(4)'} strongly regular graph (2013 onwards). The hollow dot is OpenAI's September 2026 claim in dimension 9, which uses an infinite compact set and was not independently confirmed when this page was written. Below 4 (shaded) the conjecture is a theorem: Borsuk for ${'n = 2'}, Perkal and Eggleston for ${'n = 3'}. Dimensions 4 to 62 are open for finite sets.`,
	);
	fig.body.classList.add('borsuk-chart');
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Record dimensions by year' }, fig.body);
	const xOf = (y: number): number => L + ((y - YR0) / (YR1 - YR0)) * (R - L);
	const yOf = (d: number): number => B - ((Math.log10(d) - LG0) / (LG1 - LG0)) * (B - T);
	el('rect', { x: L, y: yOf(4), width: R - L, height: B - yOf(4), fill: 'rgba(95,211,166,0.08)' }, svg);
	text(svg, R - 6, B - 8, 'proved: n ≤ 3', { 'font-size': 14, 'text-anchor': 'end', fill: ink.green });
	for (const d of [3, 10, 30, 100, 300, 1000]) {
		el('line', { x1: L, x2: R, y1: yOf(d), y2: yOf(d), stroke: '#24242e' }, svg);
		text(svg, L - 8, yOf(d) + 4, String(d), { 'font-size': 14, 'text-anchor': 'end', fill: ink.muted });
	}
	for (const y of [1990, 2000, 2010, 2020]) text(svg, xOf(y), B + 22, String(y), { 'font-size': 14, 'text-anchor': 'middle', fill: ink.muted });
	text(svg, 8, T + 4, 'n', { 'font-size': 15, fill: ink.muted });

	const finite = RECORDS.filter((r) => !r.claim);
	let d = '';
	finite.forEach((r, i) => (d += i ? `H${xOf(r.year)}V${yOf(r.dim)}` : `M${xOf(r.year)} ${yOf(r.dim)}`));
	d += `H${xOf(YR1)}`;
	el('path', { d, fill: 'none', stroke: '#8a8fa8', 'stroke-width': 1.6 }, svg);
	const claim = RECORDS.find((r) => r.claim)!;
	el('line', { x1: xOf(claim.year), x2: xOf(claim.year), y1: yOf(63), y2: yOf(claim.dim), stroke: ink.muted, 'stroke-dasharray': '4 4' }, svg);

	const out = readout(fig.controls);
	const dots = RECORDS.map((r, i) => {
		const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `${r.dim}, ${r.who}`, style: 'cursor:pointer' }, svg);
		const c = el('circle', { cx: xOf(r.year), cy: yOf(r.dim), r: 6, fill: r.claim ? '#111117' : r.dim === 63 ? ink.red : ink.gold, stroke: r.claim ? ink.red : 'none', 'stroke-width': 1.6 }, g);
		el('circle', { cx: xOf(r.year), cy: yOf(r.dim), r: 14, fill: 'transparent' }, g);
		// label offsets [dx, dy, anchor] chosen per record to avoid collisions
		const OFF: { [d: number]: [number, number, string] } = {
			1325: [10, -8, 'start'], 946: [10, 18, 'start'], 561: [-10, 16, 'end'], 560: [0, -12, 'middle'],
			323: [-10, -8, 'end'], 321: [0, 24, 'middle'], 298: [10, -8, 'start'], 65: [-10, -8, 'end'], 64: [6, 24, 'middle'],
			63: [10, -10, 'start'], 9: [12, 4, 'start'],
		};
		const [lx, ly, anchor] = OFF[r.dim] ?? [10, -8, 'start'];
		text(g, xOf(r.year) + lx, yOf(r.dim) + ly, r.dim === 1325 ? '1325 Kahn–Kalai' : `${r.dim}`, { 'font-size': 14, fill: r.claim ? ink.muted : ink.text, 'text-anchor': anchor });
		g.addEventListener('click', () => pick(i));
		g.addEventListener('focus', () => pick(i));
		return c;
	});
	text(svg, xOf(2013) - 10, yOf(65) - 26, 'Bondarenko, Jenrich–Brouwer', { 'font-size': 14, fill: ink.muted, 'text-anchor': 'end' });
	text(svg, xOf(2026.4) - 10, yOf(63) + 30, '2026', { 'font-size': 14, fill: ink.red, 'text-anchor': 'end' });

	function pick(i: number): void {
		const r = RECORDS[i];
		dots.forEach((c, k) => c.setAttribute('r', k === i ? '8' : '6'));
		const yr = Math.floor(r.year);
		out.innerHTML = `<b>${r.dim}</b> · ${r.who}, ${yr} · ${r.how}${r.url ? ` · <a href="${r.url}" target="_blank" rel="noopener">source</a>` : ''}`;
	}
	pick(RECORDS.findIndex((r) => r.dim === 63));
}
