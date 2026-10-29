import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { fib, tilings } from '../math';
import { C, label, mid, serif } from './common';

const W = 1100, H = 400;
const PW = 330, PX = [30, 395, 760]; // three panels
const MY = 120, CWd = 140, CH = 92;

const sup = (n: number): string => (n === 1 ? '' : String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]));

// Words of W^k = H^(2k), entry by entry: P_2k, P_(2k−1)c, P_(2k−1), P_(2k−2)c
const wkWords = (k: number): string[][] => [tilings(2 * k), tilings(2 * k - 1).map((w) => w + 'c'), tilings(2 * k - 1), tilings(2 * k - 2).map((w) => w + 'c')];
const avoids = (w: string, m: number): boolean => !w.includes('b'.repeat(m)) && !w.includes('c'.repeat(m));

// Figure 7: L₀ = first-column matrices and L₁ = second-column matrices over N
// are nil left ideals of M₂(R). Powers of their elements are monomials that die
// once x or y does. Their sum M₂(N) contains W = H², whose powers are sums of
// Fibonacci-many words.
export function columnsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 7',
		'Two nil left ideals whose sum is not nil',
		`Matrices over ${tex`R = F \cdot 1 + N`}. Left: ${tex`L_0`}, the matrices whose second column is zero; multiplying on the left by anything in ${tex`M_2(R)`} keeps the second column zero and the entries in ${tex`N`}, so ${tex`L_0`} is a left ideal. Its powers are single words, ${tex`\left(\begin{smallmatrix} x & 0 \\ y & 0 \end{smallmatrix}\right)^k = \left(\begin{smallmatrix} x^k & 0 \\ y x^{k-1} & 0 \end{smallmatrix}\right)`}, so once ${tex`x^m = 0`} (${tex`N`} is nil) the power is 0 by ${tex`k = m + 1`}. Middle: ${tex`L_1`}, first column zero, the mirror image. Right: their sum is all of ${tex`M_2(N)`}, and it contains ${tex`W = \left(\begin{smallmatrix} b^2 + c & bc \\ b & c \end{smallmatrix}\right) = \left(\begin{smallmatrix} b^2 + c & 0 \\ b & 0 \end{smallmatrix}\right) + \left(\begin{smallmatrix} 0 & bc \\ 0 & c \end{smallmatrix}\right)`}, an element of ${tex`L_0`} plus an element of ${tex`L_1`}. The entries of ${tex`W^k`} are sums of ${tex`F_{2k+1}, F_{2k}, F_{2k}, F_{2k-1}`} words. The slider imposes only ${tex`x^m = y^m = 0`} (left, middle) or ${tex`b^m = c^m = 0`} (right) on free letters: the monomials die, while words like ${tex`bcbc\ldots`} survive. That ${tex`W^k \ne 0`} in the actual nil algebra ${tex`N`} is the theorem, not this count.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	let k = 1, m = 3, clock = 0, playing = true;

	const titles = ['L₀: second column zero', 'L₁: first column zero', 'L₀ + L₁ = M₂(N) ∋ W = H²'];
	const colors = [C.blue, C.green, C.accent];
	titles.forEach((t, i) => {
		el('rect', { x: PX[i] - 10, y: 18, width: PW, height: H - 36, rx: 8, fill: '#13131a', stroke: C.axis }, svg);
		label(svg, PX[i] + 4, 46, t, 15, colors[i], serif);
	});
	label(svg, PX[1] - 27, MY + CH + 8, '+', 26, C.dim, mid);
	const dyn = el('g', {}, svg);

	// One 2 × 2 matrix of text cells; dead cells dark
	function cellMatrix(x: number, y: number, cells: { text: string; sub?: string; alive: boolean; zero?: boolean }[], color: string): void {
		el('path', { d: `M${x + 8} ${y}h-8v${2 * CH}h8M${x + 2 * CWd - 8} ${y}h8v${2 * CH}h-8`, fill: 'none', stroke: C.muted, 'stroke-width': 1.5 }, dyn);
		cells.forEach((c, q) => {
			const cx = x + 10 + (q % 2) * (CWd - 6), cy = y + 6 + Math.floor(q / 2) * CH;
			el('rect', { x: cx, y: cy, width: CWd - 26, height: CH - 12, rx: 6, fill: c.zero ? '#0f0f14' : c.alive ? color : '#1a1a22', 'fill-opacity': c.zero ? 1 : c.alive ? 0.22 : 1, stroke: c.zero ? C.axis : c.alive ? color : C.red, 'stroke-dasharray': c.alive || c.zero ? '' : '4 3' }, dyn);
			label(dyn, cx + (CWd - 26) / 2, cy + (c.sub ? 34 : 45), c.text, c.text.length > 12 ? 12 : 16, c.zero ? C.dim : c.alive ? C.text : C.red, mid);
			if (c.sub) label(dyn, cx + (CWd - 26) / 2, cy + 56, c.sub, 10, c.alive ? C.muted : C.red, mid);
		});
	}

	function draw(): void {
		dyn.replaceChildren();
		// L₀: [[x^k, 0], [y x^(k−1), 0]]
		const x0 = k < m, y0 = k - 1 < m;
		cellMatrix(PX[0] + 20, MY, [
			{ text: `x${sup(k)}`, alive: x0, sub: x0 ? '' : `x${sup(m)} = 0` },
			{ text: '0', alive: false, zero: true },
			{ text: k === 1 ? 'y' : `yx${sup(k - 1)}`, alive: y0, sub: y0 ? '' : `x${sup(m)} = 0` },
			{ text: '0', alive: false, zero: true },
		], C.blue);
		label(dyn, PX[0] + 20, MY - 22, `[[x, 0], [y, 0]]${sup(k)} =`, 13, C.text);
		const l0dead = !x0 && !y0;
		label(dyn, PX[0] + 4, MY + 2 * CH + 40, l0dead ? `= 0: died at k = ${m + 1} at the latest` : 'one word per entry', 12, l0dead ? C.green : C.muted);

		// L₁: [[0, x y^(k−1)], [0, y^k]]
		const x1 = k - 1 < m, y1 = k < m;
		cellMatrix(PX[1] + 20, MY, [
			{ text: '0', alive: false, zero: true },
			{ text: k === 1 ? 'x' : `xy${sup(k - 1)}`, alive: x1, sub: x1 ? '' : `y${sup(m)} = 0` },
			{ text: '0', alive: false, zero: true },
			{ text: `y${sup(k)}`, alive: y1, sub: y1 ? '' : `y${sup(m)} = 0` },
		], C.green);
		label(dyn, PX[1] + 20, MY - 22, `[[0, x], [0, y]]${sup(k)} =`, 13, C.text);
		const l1dead = !x1 && !y1;
		label(dyn, PX[1] + 4, MY + 2 * CH + 40, l1dead ? `= 0: died at k = ${m + 1} at the latest` : 'one word per entry', 12, l1dead ? C.green : C.muted);

		// W^k
		const ws = wkWords(k);
		const counts = [fib(2 * k + 1), fib(2 * k), fib(2 * k), fib(2 * k - 1)];
		const live = ws.map((list) => list.filter((w) => avoids(w, m)));
		cellMatrix(PX[2] + 20, MY, ws.map((list, q) => ({
			text: list.length === 1 ? list[0] || '1' : `${counts[q]} words`,
			sub: `${live[q].length} avoid b${sup(m)}, c${sup(m)}`,
			alive: live[q].length > 0,
		})), C.accent);
		label(dyn, PX[2] + 20, MY - 22, `W${sup(k)} = H${sup(2 * k)} =`, 13, C.text);
		const ex = live[0].find((w) => w.length > 0) ?? '';
		label(dyn, PX[2] + 4, MY + 2 * CH + 40, `top-left still has e.g. ${ex.length > 22 ? ex.slice(0, 22) + '…' : ex}`, 12, C.accent);
		label(dyn, PX[2] + 4, MY + 2 * CH + 60, 'no single exponent kills W in N (the theorem)', 11, C.muted);

		out.textContent = `k = ${k}: ${l0dead ? 'L₀ power 0' : 'L₀ alive'}, ${l1dead ? 'L₁ power 0' : 'L₁ alive'}, W${sup(k)} has ${counts.reduce((a, b) => a + b)} words`;
	}

	whenVisible(svg, (_t, dt) => {
		if (!playing) return;
		clock += dt;
		if (clock > 1.8) {
			clock = 0;
			k = (k % 7) + 1;
			kInput.value = String(k);
			kInput.dispatchEvent(new Event('input'));
		}
	});

	const kInput = slider(fig.controls, 'power k', { min: 1, max: 7, step: 1, value: k, format: String }, (x) => {
		k = x;
		draw();
	});
	slider(fig.controls, 'impose xᵐ = yᵐ = 0 (right: bᵐ = cᵐ = 0), m =', { min: 2, max: 5, step: 1, value: m, format: String }, (x) => {
		m = x;
		draw();
	});
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}
