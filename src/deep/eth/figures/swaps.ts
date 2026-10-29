import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { swapMatrix, swapPoly } from '../algebra';
import { C, label, num, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 520;
const HB = { x0: 60, x1: 400, y0: 60, y1: 250 }; // histogram of levels
const FB = { x0: 460, x1: 760, y0: 60, y1: 250 }; // f(j) against (−1)^j
const SB = { x0: 820, x1: 1070, y0: 60, y1: 250 }; // coefficient support
const MAT = { x: 60, y: 300, s: 200 }; // explicit matrix
const NOISE = 1e-14; // relative size below which a coefficient counts as zero (float cancellation)

const PRESETS: [number, number, number][] = [
	[4, 2, 2],
	[5, 2, 3],
	[24, 4, 9],
	[64, 16, 30],
];

export function swapsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Toy version of the replacement-form construction: a low-degree polynomial in swaps',
		`A faithful small-scale run of §2.7, Step 2 of the OpenAI paper. Coordinates are sequences of ${tex`Q`} pairs ${tex`(a, d) \in [r] \times [r]`}, ${tex`D = r^{2Q}`} of them; ${tex`\Pi_s`} swaps the pair at position ${tex`s`}. ${tex`M_0 = V_0 f(W_0)`} with ${tex`V_0`} the product of all swaps, ${tex`W_0 = \tfrac12\sum(I - \Pi_s)`}, and ${tex`f`} the degree-${tex`(R - 1)`} interpolant of ${tex`(-1)^j`} on ${tex`R`} consecutive levels near ${tex`Qp`}. Left: the share of basis vectors at each level ${tex`j`}, a ${tex`\mathrm{Binomial}(Q, p)`} law, ${tex`p = (r-1)/2r`}; ${tex`M_0`} fixes the green ones, the red ones become measurements. Middle: ${tex`f`} against ${tex`(-1)^j`}. Right: ${tex`M_0 = \sum c_S\cdot\Pi_{[Q]\setminus S}`}, and ${tex`c_S = 0`} whenever more than ${tex`R - 1`} swaps are undone, which is what keeps every replacement form of degree ${tex`< R`}. Bottom: for ${tex`D \leq 1024`} the ${tex`D \times D`} matrix is built and all three properties are checked entry by entry.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const g = el('g', {}, svg);
	let Q = 5, r = 2, R = 3;

	const title = (b: typeof HB, s: string): void => void label(svg, b.x0, b.y0 - 26, s, 13, C.text, serif);
	title(HB, 'levels j of the eigenbasis');
	title(FB, 'f(j) interpolates (−1)ʲ on I');
	title(SB, 'coefficients of M₀ by undone swaps');
	for (const b of [HB, FB, SB]) {
		el('line', { x1: b.x0, x2: b.x1, y1: b.y1, y2: b.y1, stroke: C.axis }, svg);
		el('line', { x1: b.x0, x2: b.x0, y1: b.y0, y2: b.y1, stroke: C.axis }, svg);
	}
	label(svg, HB.x1, HB.y1 + 30, 'j = number of −1 factors →', 10, C.muted, { 'text-anchor': 'end' });
	label(svg, FB.x1, FB.y1 + 30, 'level j →', 10, C.muted, { 'text-anchor': 'end' });
	label(svg, SB.x1, SB.y1 + 30, '|S| = swaps undone →', 10, C.muted, { 'text-anchor': 'end' });

	const img = el('image', { x: MAT.x, y: MAT.y, width: MAT.s, height: MAT.s, preserveAspectRatio: 'none', style: 'image-rendering: pixelated' }, svg);
	el('rect', { x: MAT.x, y: MAT.y, width: MAT.s, height: MAT.s, fill: 'none', stroke: C.axis }, svg);
	const matTitle = label(svg, MAT.x + MAT.s + 30, MAT.y + 4, '', 13, C.text, serif);
	const checkLines = Array.from({ length: 6 }, (_, i) => label(svg, MAT.x + MAT.s + 30, MAT.y + 34 + i * 26, '', 12, C.text));
	const legend = label(svg, MAT.x, MAT.y + MAT.s + 16, 'M₀ entries: green > 0, red < 0, dark = 0', 10, C.dim);

	function update(): void {
		g.replaceChildren();
		R = Math.min(R, Q + 1);
		const sp = swapPoly(Q, r, R);
		// Histogram
		const maxL = Math.max(...sp.level);
		const bw = (HB.x1 - HB.x0) / (Q + 1);
		sp.level.forEach((v, j) => {
			const fixed = j >= sp.I[0] && j <= sp.I[1];
			const h = (v / maxL) * (HB.y1 - HB.y0 - 36);
			el('rect', { x: HB.x0 + j * bw + bw * 0.1, y: HB.y1 - h, width: Math.max(1, bw * 0.8), height: h, fill: fixed ? C.green : C.red, 'fill-opacity': 0.85 }, g);
		});
		const step = Math.max(1, Math.ceil((Q + 1) / 8));
		for (let j = 0; j <= Q; j += step) label(g, HB.x0 + (j + 0.5) * bw, HB.y1 + 14, String(j), 9, C.dim, { 'text-anchor': 'middle' });
		label(g, HB.x0 + 6, HB.y0 + 4, `fixed (I = [${sp.I[0]}, ${sp.I[1]}]): ${(100 * (1 - sp.measured)).toFixed(sp.measured < 0.01 ? 3 : 1)}%`, 10, C.green);
		label(g, HB.x0 + 6, HB.y0 + 18, `measured: ${(100 * sp.measured).toPrecision(3)}%   tail bound 2e^{−R²/8Q} = ${num(sp.tail, 2)}`, 10, C.red);

		// f(j) against (−1)^j, clipped to [−3, 3]
		const fx = (j: number): number => FB.x0 + ((j + 0.5) / (Q + 1)) * (FB.x1 - FB.x0);
		const fy = (v: number): number => (FB.y0 + FB.y1) / 2 - (Math.max(-3.2, Math.min(3.2, v)) / 3.2) * ((FB.y1 - FB.y0) / 2);
		for (const v of [-1, 0, 1]) {
			el('line', { x1: FB.x0, x2: FB.x1, y1: fy(v), y2: fy(v), stroke: v ? C.grid : C.axis }, g);
			label(g, FB.x0 - 6, fy(v) + 3, String(v), 9, C.dim, { 'text-anchor': 'end' });
		}
		el('rect', { x: fx(sp.I[0] - 0.5), y: FB.y0, width: fx(sp.I[1] + 0.5) - fx(sp.I[0] - 0.5), height: FB.y1 - FB.y0, fill: C.green, 'fill-opacity': 0.07 }, g);
		const xy: number[] = [];
		for (let i = 0; i <= 400; i++) {
			const j = -0.5 + ((Q + 1) * i) / 400;
			xy.push(fx(j), fy(sp.f(j)));
		}
		el('path', { d: pathD(xy), fill: 'none', stroke: C.accent, 'stroke-width': 1.8 }, g);
		for (let j = 0; j <= Q; j++) {
			const inI = j >= sp.I[0] && j <= sp.I[1];
			el('circle', { cx: fx(j), cy: fy((-1) ** j), r: Q > 30 ? 2 : 3.5, fill: inI ? C.green : C.card, stroke: inI ? C.green : C.muted }, g);
		}
		label(g, FB.x1, FB.y0 + 4, `deg f = ${R - 1}`, 10, C.accent, { 'text-anchor': 'end' });

		// Coefficient support by |S| = Q − |mask|
		if (sp.coef.length) {
			const mags = sp.coef.map((c) => Math.abs(c));
			const top = Math.max(...mags);
			const sw = (SB.x1 - SB.x0) / (Q + 1);
			for (let S = 0; S <= Q; S++) {
				const m = mags[Q - S] / top;
				const h = m > NOISE ? Math.max(2, ((Math.log10(m) + 14) / 14) * (SB.y1 - SB.y0 - 36)) : 0;
				el('rect', { x: SB.x0 + S * sw + sw * 0.1, y: SB.y1 - h, width: Math.max(1, sw * 0.8), height: h, fill: C.violet, 'fill-opacity': 0.85 }, g);
			}
			const cut = SB.x0 + R * sw;
			el('line', { x1: cut, x2: cut, y1: SB.y0, y2: SB.y1, stroke: C.red, 'stroke-dasharray': '3 3' }, g);
			label(g, Math.min(cut + 4, SB.x1 - 120), SB.y0 + 18, `|S| ≥ R = ${R}: all zero`, 10, C.red);
			const zeros = sp.coef.every((c, w) => Q - w <= R - 1 || Math.abs(c) < NOISE * top);
			label(g, SB.x0, SB.y1 + 14, zeros ? `checked: c = 0 for all |S| ≥ ${R}` : 'support check FAILED', 10, zeros ? C.green : C.red);
			label(g, SB.x0 + 6, SB.y0 + 4, 'bar height: log |c|, 14 decades', 9, C.dim);
		}

		// Explicit matrix
		const D = r ** (2 * Q);
		matTitle.textContent = `Explicit check: D = r^{2Q} = ${num(D)}`;
		if (D > 1024) {
			img.setAttribute('href', '');
			checkLines.forEach((l, i) => (l.textContent = i === 0 ? `D × D = ${num(D * D)} entries: too large to build here.` : i === 1 ? 'Pick a preset with D ≤ 1024 to check every entry.' : ''));
			legend.setAttribute('visibility', 'hidden');
			return;
		}
		legend.setAttribute('visibility', 'visible');
		const m = swapMatrix(sp);
		const cv = document.createElement('canvas');
		cv.width = cv.height = D;
		const ctx = cv.getContext('2d')!;
		const im = ctx.createImageData(D, D);
		let top = 0;
		for (const v of m.M) top = Math.max(top, Math.abs(v));
		for (let i = 0; i < D * D; i++) {
			const v = m.M[i] / top, a = Math.min(1, Math.abs(v) ** 0.5);
			const [R0, G0, B0] = v > 0 ? [95, 211, 166] : v < 0 ? [240, 122, 110] : [0, 0, 0];
			im.data[4 * i] = 17 + (R0 - 17) * a;
			im.data[4 * i + 1] = 17 + (G0 - 17) * a;
			im.data[4 * i + 2] = 23 + (B0 - 23) * a;
			im.data[4 * i + 3] = 255;
		}
		ctx.putImageData(im, 0, 0);
		img.setAttribute('href', cv.toDataURL());
		const okc = (b: boolean): string => (b ? C.green : C.red);
		const lines: [string, string][] = [
			[`fixed directions: M₀ψ = ψ for ${m.fixedOk} of ${m.fixedTotal} basis vectors with j ∈ I`, okc(m.fixedOk === m.fixedTotal)],
			[`rank(I − M₀) = ${m.rank}, predicted D·P(j ∉ I) = ${m.expectedRank}: that many measurements`, okc(m.rank === m.expectedRank)],
			[`${m.nonzeros} nonzero entries; every one has |E_{u,w}| ≤ ${m.maxE} ≤ R − 1 = ${R - 1}`, okc(m.supportOk)],
			[`so each replacement row needs multipliers Π_{s∈E}(1 − T/s) of degree ≤ ${R - 1}`, C.muted],
			[`and depends on other groups only through ${m.rank} of ${D} linear measurements`, C.muted],
			[`(${((100 * m.rank) / D).toFixed(1)}%; the paper makes this a vanishing fraction as Q grows)`, C.dim],
		];
		lines.forEach(([s, col], i) => {
			checkLines[i].textContent = s;
			checkLines[i].setAttribute('fill', col);
		});
	}

	const sQ = slider(fig.controls, 'Q', { min: 2, max: 64, step: 1, value: Q }, (v) => {
		Q = v;
		update();
	});
	const sr = slider(fig.controls, 'r', { min: 2, max: 16, step: 1, value: r }, (v) => {
		r = v;
		update();
	});
	const sR = slider(fig.controls, 'R', { min: 1, max: 40, step: 1, value: R }, (v) => {
		R = v;
		update();
	});
	spacer(fig.controls);
	readout(fig.controls).textContent = 'presets:';
	for (const [q, rr, RR] of PRESETS)
		button(fig.controls, `Q=${q} r=${rr} R=${RR}`, () => {
			[Q, r, R] = [q, rr, RR];
			for (const [s, v] of [[sQ, q], [sr, rr], [sR, RR]] as const) {
				s.value = String(v);
				s.dispatchEvent(new Event('input'));
			}
		});
	update();
}
