import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { fib, tilings } from '../math';
import { C, DOM, label, mid, serif, SQ } from './common';

const W = 1100, H = 440;
const ROWS = 12; // tilings per column
const TY = 190; // top of the tiling list

// Figure 6: (Hⁿ)₁₁ for H = [[b, c], [1, 0]] is the sum over tilings of a 1 × n
// strip by squares (b) and dominoes (c) of the word read left to right; the
// tilings appear one at a time and the matrix Hⁿ is shown with all four entries.
export function tilingsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Powers of H count tilings by squares and dominoes',
		`${tex`H = \left(\begin{smallmatrix} b & c \\ 1 & 0 \end{smallmatrix}\right)`} is the companion matrix of ${tex`t^2 = bt + c`}, with ${tex`b`} and ${tex`c`} not commuting. Multiplying out ${tex`H^n`}, the top-left entry is a sum of words in ${tex`b`} and ${tex`c`}, one for each way to tile a strip of length ${tex`n`} with squares (${tex`b`}, length 1) and dominoes (${tex`c`}, length 2), read left to right: the first tile is a square or a domino, which is the recurrence ${tex`P_n = b P_{n-1} + c P_{n-2}`}. There are ${tex`F_{n+1}`} of them (Fibonacci). The other entries are tilings too: ${tex`(H^n)_{12} = P_{n-1} c`}, ${tex`(H^n)_{21} = P_{n-1}`}, ${tex`(H^n)_{22} = P_{n-2} c`}. Every word appears once, with coefficient 1, so nothing cancels in the free algebra. ${tex`W = H^2 = \left(\begin{smallmatrix} b^2 + c & bc \\ b & c \end{smallmatrix}\right)`} is the paper’s matrix, and ${tex`W^k = H^{2k}`}. All of this was checked by multiplying matrices of noncommutative polynomials up to ${tex`n = 14`}.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const head = el('g', {}, svg), list = el('g', {}, svg);

	let n = 5, shown = 0, clock = 0, playing = true;
	let words: string[] = [];

	function drawHead(): void {
		head.replaceChildren();
		label(head, 24, 34, `H${sup(n)} =`, 22, C.text, serif);
		// 2 × 2 matrix of entries with counts
		const entries: [string, number, string][] = [
			[`P${sub(n)}`, fib(n + 1), `all tilings of ${n}`],
			[`P${sub(n - 1)}c`, fib(n), `tilings of ${n + 1} ending in a domino`],
			[`P${sub(n - 1)}`, fib(n), `tilings of ${n - 1}`],
			[n >= 2 ? `P${sub(n - 2)}c` : '0', n >= 2 ? fib(n - 1) : 0, n >= 2 ? `tilings of ${n} ending in a domino` : ''],
		];
		const MX = 110, MY = 14, CWd = 250, CH = 62;
		el('path', { d: `M${MX + 8} ${MY}h-8v${2 * CH}h8M${MX + 2 * CWd - 8} ${MY}h8v${2 * CH}h-8`, fill: 'none', stroke: C.muted, 'stroke-width': 1.5 }, head);
		entries.forEach(([name, count, what], q) => {
			const x = MX + 18 + (q % 2) * CWd, y = MY + Math.floor(q / 2) * CH;
			el('rect', { x: x - 6, y: y + 6, width: CWd - 24, height: CH - 12, rx: 5, fill: q === 0 ? 'rgba(111,179,242,0.10)' : '#15151c', stroke: q === 0 ? SQ : C.axis }, head);
			label(head, x + 4, y + 28, name, 15, q === 0 ? C.text : '#c8c8d4');
			label(head, x + 4, y + 46, what, 10, C.dim);
			label(head, x + CWd - 40, y + 28, `${count} word${count === 1 ? '' : 's'}`, 11, q === 0 ? SQ : C.muted, { 'text-anchor': 'end' });
		});
		// legend and recurrence
		const LX = 650;
		el('rect', { x: LX, y: 20, width: 16, height: 16, rx: 2, fill: SQ }, head);
		label(head, LX + 24, 33, 'square = b', 12, C.text);
		el('rect', { x: LX + 120, y: 20, width: 34, height: 16, rx: 2, fill: DOM }, head);
		label(head, LX + 162, 33, 'domino = c', 12, C.text);
		label(head, LX, 62, `P${sub(n)} = b·P${sub(n - 1)} + c·P${sub(Math.max(0, n - 2))}: the first tile is b or c`, 12, C.muted);
		label(head, LX, 84, `F${sub(n + 1)} = ${fib(n + 1)} = ${fib(n)} + ${fib(n - 1)}`, 12, C.muted);
		label(head, LX, 106, n === 2 ? 'n = 2: H² = [[b² + c, bc], [b, c]] = W, the paper’s matrix' : 'n = 2 gives W = [[b² + c, bc], [b, c]], the paper’s matrix', 12, n === 2 ? C.accent : C.dim);
		label(head, 24, TY - 22, `(H${sup(n)})₁₁ = sum of the words below`, 13, C.text, serif);
	}

	function drawList(): void {
		list.replaceChildren();
		// up to n = 7 each tiling carries its word; beyond, tiles only
		const words7 = n <= 7;
		const u = n <= 6 ? 16 : 10;
		const colW = words7 ? Math.max(n * u + n * 7 + 34, 150) : n * u + 26;
		words.slice(0, shown).forEach((w, i) => {
			const col = Math.floor(i / ROWS), row = i % ROWS;
			const x = 24 + col * colW, y = TY + row * 19;
			let p = 0;
			for (const ch of w) {
				const len = ch === 'b' ? 1 : 2;
				el('rect', { x: x + p * u + 0.8, y, width: len * u - 1.6, height: 14, rx: 2, fill: ch === 'b' ? SQ : DOM, 'fill-opacity': i === shown - 1 ? 1 : 0.75 }, list);
				p += len;
			}
			if (words7) label(list, x + n * u + 8, y + 11, (i ? '+ ' : '') + w, 11, i === shown - 1 ? C.text : C.muted);
		});
		out.textContent = `${shown} of ${fib(n + 1)} tilings · F${sub(n + 1)} = ${fib(n + 1)}${shown ? ` · latest: ${words[shown - 1]}` : ''}`;
	}

	function setN(x: number): void {
		n = x;
		words = tilings(n);
		shown = 0;
		clock = 0;
		drawHead();
		drawList();
	}

	whenVisible(svg, (_t, dt) => {
		if (!playing || shown >= words.length) return;
		clock += dt;
		const want = Math.min(words.length, Math.floor(clock / Math.max(0.05, 1.6 / words.length + 0.05)) + 1);
		if (want !== shown) {
			shown = want;
			drawList();
		}
	});

	slider(fig.controls, 'strip length n', { min: 1, max: 10, step: 1, value: n, format: String }, setN);
	button(fig.controls, 'Replay', () => setN(n));
	button(fig.controls, 'Show all', () => {
		shown = words.length;
		drawList();
	});
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	setN(n);
	void mid;
}

const sup = (n: number): string => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
const sub = (n: number): string => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);
