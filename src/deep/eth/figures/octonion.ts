import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, spacer, whenVisible } from '../../figure';
import { checkEightSquare, eightSquare, sigma } from '../algebra';
import { C, label, reducedMotion, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 430;
const bits = (x: number): string => x.toString(2).padStart(3, '0');

// 64 × 64 matrix image: rows (x, y), columns (u, v), value from f
function matrixImage(f: (x: number, y: number, u: number, v: number) => number): string {
	const cv = document.createElement('canvas');
	cv.width = cv.height = 64;
	const ctx = cv.getContext('2d')!;
	const im = ctx.createImageData(64, 64);
	for (let i = 0; i < 64; i++)
		for (let j = 0; j < 64; j++) {
			const v = f(i >> 3, i & 7, j >> 3, j & 7);
			const k = 4 * (i * 64 + j);
			const [r, g, b] = v > 0 ? (v > 1 ? [242, 193, 78] : [95, 211, 166]) : v < 0 ? [240, 122, 110] : [24, 24, 32];
			im.data.set([r, g, b, 255], k);
		}
	ctx.putImageData(im, 0, 0);
	return cv.toDataURL();
}

export function octonionFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 9',
		'The Anthropic route: two crossing equality tests = a row term + a column term',
		`The eight-square identity of Degen (1818) and Graves (1843), in the form used by the Anthropic paper (§2.4): for 3-bit strings ${tex`x, y, u, v`}, ${tex`2[x = v][y = u] = [x \oplus y \oplus u \oplus v = 0]\cdot\big(\sigma(x, y)\sigma(v, u) + \sigma(x, u)\sigma(v, y)\big)`}, with the explicit sign function ${tex`\sigma`} printed on the right. Left: the four strings sit at the corners of a grid rectangle, and the two diagonals are equality tests that cross. The first term on the right splits by rows, the second by columns; the parity factor joins all four corners. Middle: the three ${tex`64 \times 64`} tables, rows ${tex`(x, y)`} and columns ${tex`(u, v)`}; green +1, red −1, gold 2. The page checks the identity at all ${tex`2^{12}`} settings.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const ok = checkEightSquare();

	// Left: the rectangle
	const R = { x0: 60, x1: 250, y0: 80, y1: 250 };
	label(svg, 30, 34, 'one rectangle of the grid', 13, C.text, serif);
	const corner = (x: number, y: number, name: string): SVGTextElement => {
		el('circle', { cx: x, cy: y, r: 16, fill: C.card, stroke: C.muted }, svg);
		label(svg, x, y - 24, name, 10, C.dim, { 'text-anchor': 'middle' });
		return label(svg, x, y + 4, '', 11, C.text, { 'text-anchor': 'middle' });
	};
	el('line', { x1: R.x0, y1: R.y0, x2: R.x1, y2: R.y1, stroke: C.accent, 'stroke-width': 2 }, svg);
	el('line', { x1: R.x1, y1: R.y0, x2: R.x0, y2: R.y1, stroke: C.accent, 'stroke-width': 2 }, svg);
	const tx = corner(R.x0, R.y0, 'a: x'), ty = corner(R.x1, R.y0, "a′: y"), tu = corner(R.x0, R.y1, 'b: u'), tv = corner(R.x1, R.y1, "b′: v");
	label(svg, (R.x0 + R.x1) / 2, R.y1 + 44, 'diagonals: x = v and y = u', 10, C.accent, { 'text-anchor': 'middle' });
	const eqL = label(svg, 30, 340, '', 13, C.text, serif);
	const eqR = label(svg, 30, 362, '', 12, C.muted);
	const eqC = label(svg, 30, 382, '', 12, C.muted);

	// Middle: the three tables
	const M = { x: 330, y: 70, s: 150, gap: 40 };
	const imgs: [string, (x: number, y: number, u: number, v: number) => number][] = [
		['2[x=v][y=u]', (x, y, u, v) => eightSquare(x, y, u, v).left],
		['row term', (x, y, u, v) => eightSquare(x, y, u, v).row],
		['column term', (x, y, u, v) => eightSquare(x, y, u, v).col],
	];
	imgs.forEach(([name, f], i) => {
		const x = M.x + i * (M.s + M.gap);
		el('image', { x, y: M.y, width: M.s, height: M.s, href: matrixImage(f), preserveAspectRatio: 'none', style: 'image-rendering: pixelated' }, svg);
		el('rect', { x, y: M.y, width: M.s, height: M.s, fill: 'none', stroke: C.axis }, svg);
		label(svg, x + M.s / 2, M.y - 12, name, 11, C.text, { 'text-anchor': 'middle' });
		if (i < 2) label(svg, x + M.s + M.gap / 2, M.y + M.s / 2 + 8, i ? '+' : '=', 22, C.muted, { 'text-anchor': 'middle' });
	});
	label(svg, M.x, M.y + M.s + 22, 'rows: (x, y) · columns: (u, v)', 10, C.dim);
	label(svg, M.x, M.y + M.s + 44, 'row term = σ(x, y)·σ(v, u): one factor per row of the rectangle', 11, C.muted);
	label(svg, M.x, M.y + M.s + 64, 'column term = σ(x, u)·σ(v, y): one factor per column', 11, C.muted);
	label(svg, M.x, M.y + M.s + 84, 'both times the parity [x⊕y⊕u⊕v = 0]', 11, C.muted);
	label(svg, M.x, M.y + M.s + 116, `identity checked at ${ok} of 4096 settings`, 13, ok === 4096 ? C.green : C.red, serif);
	const marker = el('rect', { width: 4, height: 4, fill: 'none', stroke: '#fff', 'stroke-width': 1 }, svg);

	// Right: σ
	const S = { x: 900, y: 70, c: 20 };
	label(svg, S.x, 34, 'σ(p, q)', 13, C.text, serif);
	for (let p = 0; p < 8; p++) {
		label(svg, S.x - 6, S.y + p * S.c + 14, bits(p), 9, C.dim, { 'text-anchor': 'end' });
		for (let q = 0; q < 8; q++) {
			const s = sigma(p, q);
			el('rect', { x: S.x + q * S.c, y: S.y + p * S.c, width: S.c - 2, height: S.c - 2, fill: s > 0 ? C.green : C.red, 'fill-opacity': 0.7 }, svg);
		}
	}
	label(svg, S.x, S.y + 8 * S.c + 18, 'rows p, columns q (3 bits)', 10, C.dim);
	label(svg, S.x, S.y + 8 * S.c + 36, 'φ = Σ_{k≤k′} p_k q_k′', 10, C.muted);
	label(svg, S.x, S.y + 8 * S.c + 52, '  + q₁p₂p₃ + p₁q₂p₃ + p₁p₂q₃', 10, C.muted);
	label(svg, S.x, S.y + 8 * S.c + 68, 'σ = (−1)^φ', 10, C.muted);

	let state = [0, 5, 5, 0]; // x, y, u, v with x = v, y = u: both sides 2
	function show(): void {
		const [x, y, u, v] = state;
		tx.textContent = bits(x);
		ty.textContent = bits(y);
		tu.textContent = bits(u);
		tv.textContent = bits(v);
		const { left, row, col } = eightSquare(x, y, u, v);
		eqL.textContent = `2[x=v][y=u] = ${left}`;
		eqR.textContent = `row term σ(x,y)σ(v,u)·[parity] = ${row}`;
		eqC.textContent = `column term σ(x,u)σ(v,y)·[parity] = ${col}   →   sum ${row + col} ${row + col === left ? '✓' : '✗'}`;
		const i = (x << 3) | y, j = (u << 3) | v;
		marker.setAttribute('x', String(M.x + (j / 64) * M.s - 1));
		marker.setAttribute('y', String(M.y + (i / 64) * M.s - 1));
	}
	const r = Math.random;
	const pick = (): void => {
		// Half the time a setting where the parity gate is open
		const x = Math.floor(r() * 8), y = Math.floor(r() * 8), u = Math.floor(r() * 8);
		const v = r() < 0.3 ? x : r() < 0.6 ? x ^ y ^ u : Math.floor(r() * 8);
		state = [x, r() < 0.3 && v === x ? u : y, u, v];
		show();
	};
	button(fig.controls, 'Random setting', pick);
	spacer(fig.controls);
	readout(fig.controls).textContent = reducedMotion() ? 'reduced motion: settings change on click' : 'cycles through settings while visible';
	show();
	if (!reducedMotion()) {
		let next = 2;
		whenVisible(fig.root, (t) => {
			if (t > next) {
				next = t + 2.2;
				pick();
			}
		});
	}
}
