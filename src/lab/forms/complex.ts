import { el, text } from '../../overview/thumbs/svg';

// The chain complex as a picture: one bar per space of k-forms, as long as
// its dimension. Hodge theory splits every bar into three pieces, the exact
// forms (the image of the d coming in), the harmonic forms (b_k of them) and
// the co-exact forms (which the d going out maps one-to-one onto the next
// bar's exact part). The bands between bars are those isomorphisms. Below,
// the current form's energy split the same way.

export const PART = { exact: '#6fb3f2', harmonic: '#f2c14e', coexact: '#5fd3a6' };

export interface ComplexData {
	dims: number[]; // V, E, F(, T)
	ranks: number[]; // rank d₀, d₁(, d₂)
	names: string[]; // what the cells are: vertices, edges, …
	energy?: { exact: number; coexact: number; harmonic: number; total: number };
	note?: string;
}

const W = 332;
const X0 = 58, X1 = W - 8;
const ROW = 50, BAR = 14;

export function renderComplex(host: HTMLElement, data: ComplexData): void {
	host.replaceChildren();
	const k = data.dims.length;
	const H = 16 + k * ROW + (data.energy ? 52 : 4);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The chain complex: dimensions, ranks and Betti numbers' }, host);
	const betti = data.dims.map((d, i) => d - (i > 0 ? data.ranks[i - 1] : 0) - (i < k - 1 ? data.ranks[i] : 0));
	const max = Math.max(...data.dims);
	const MIN = 7; // harmonic pieces are tiny: give them room to be seen
	const lengths = data.dims.map((d, i) => {
		const span = ((X1 - X0) * d) / max;
		const ex = i > 0 ? data.ranks[i - 1] : 0, co = i < k - 1 ? data.ranks[i] : 0;
		const hW = betti[i] > 0 ? Math.max(MIN, (span * betti[i]) / d) : 0;
		const rest = span - hW;
		return { ex: (rest * ex) / Math.max(1, ex + co), h: hW, co: (rest * co) / Math.max(1, ex + co) };
	});
	const y = (i: number): number => 18 + i * ROW;
	const sub = '₀₁₂₃';

	// Bands first, under the bars: the co-exact piece of row i maps onto the exact piece of row i + 1
	for (let i = 0; i + 1 < k; i++) {
		const a0 = X0 + lengths[i].ex + lengths[i].h, a1 = a0 + lengths[i].co;
		const b0 = X0, b1 = X0 + lengths[i + 1].ex;
		el('path', { d: `M${a0},${y(i) + BAR}L${a1},${y(i) + BAR}L${b1},${y(i + 1)}L${b0},${y(i + 1)}Z`, fill: '#ffffff', opacity: 0.06 }, svg);
		const mid = (y(i) + BAR + y(i + 1)) / 2 + 4;
		text(svg, 8, mid, `↓ d${sub[i]}`, { 'font-size': 11, fill: '#8a8a9a' });
		text(svg, X1, mid, `rank ${data.ranks[i]}`, { 'font-size': 10, fill: '#6a6a7a', 'text-anchor': 'end' });
	}
	data.dims.forEach((d, i) => {
		const L = lengths[i];
		let x = X0;
		const piece = (w: number, color: string): void => {
			if (w > 0) el('rect', { x, y: y(i), width: Math.max(0.5, w - 1), height: BAR, rx: 2, fill: color, opacity: 0.85 }, svg);
			x += w;
		};
		piece(L.ex, PART.exact);
		piece(L.h, PART.harmonic);
		piece(L.co, PART.coexact);
		text(svg, 4, y(i) + 11, `Ω${'⁰¹²³'[i]}`, { 'font-size': 13, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
		text(svg, 24, y(i) + 11, `${d}`, { 'font-size': 10, fill: '#8a8a9a' });
		text(svg, X0, y(i) - 4, data.names[i], { 'font-size': 10, fill: '#6a6a7a' });
		const bLabel = `b${sub[i]} = ${betti[i]}`;
		text(svg, X1, y(i) - 4, bLabel, { 'font-size': 10, fill: betti[i] ? PART.harmonic : '#6a6a7a', 'text-anchor': 'end', 'font-weight': betti[i] ? 600 : 400 });
	});

	if (data.energy) {
		const e = data.energy, y0 = y(k - 1) + ROW - 6;
		const tot = Math.max(1e-30, e.exact + e.coexact + e.harmonic);
		text(svg, 4, y0 + 10, 'this ω', { 'font-size': 11, fill: '#e4e4ee' });
		let x = X0;
		const parts: [number, string, string][] = [[e.exact, PART.exact, 'dα'], [e.harmonic, PART.harmonic, 'h'], [e.coexact, PART.coexact, 'δβ']];
		for (const [v, color] of parts) {
			const w = ((X1 - X0) * v) / tot;
			if (w > 0.3) el('rect', { x, y: y0, width: Math.max(0.5, w - 1), height: BAR, rx: 2, fill: color }, svg);
			x += w;
		}
		const pct = (v: number): string => `${((100 * v) / tot).toFixed(v / tot < 0.001 && v > 0 ? 3 : 1)}%`;
		text(svg, X0, y0 + BAR + 14, `‖dα‖² ${pct(e.exact)} · ‖h‖² ${pct(e.harmonic)} · ‖δβ‖² ${pct(e.coexact)}`, { 'font-size': 10, fill: '#9a9aaa' });
	}
}
