import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { check, fromRows, logAbsDet, paley1, paley2, sylvester } from '../math';

const W = 1100, H = 500;

// Figure 1: a ±1 matrix beside its Gram matrix H·Hᵀ; for a Hadamard matrix the
// Gram matrix is n·I and the determinant meets Hadamard's bound
export function smallFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Rows at right angles',
		`Left: a matrix of signs, light for ${tex`+1`} and dark for ${tex`-1`}. Right: the inner product of every pair of its rows, the matrix ${tex`HH^T`}. A <b>Hadamard matrix</b> is one where the right-hand picture is ${tex`n`} on the diagonal and 0 elsewhere: any two rows agree in exactly half their places. Sylvester's matrices double in size at each step. Paley's come from the squares modulo a prime ${tex`p`}: entry ${tex`(x, y)`} records whether ${tex`y - x`} is a square. The determinant of an ${tex`n \times n`} matrix with entries of size at most 1 is at most ${tex`n^{n/2}`}, the volume of a box with ${tex`n`} perpendicular edges of length ${tex`\sqrt n`}, and Hadamard matrices are exactly the real matrices that reach it. Random signs fall short.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A sign matrix and its Gram matrix' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let seed = 11;
	const random = (n: number): number[][] => Array.from({ length: n }, () => Array.from({ length: n }, () => ((seed = (seed * 48271) % 2147483647) & 1024 ? 1 : -1)));
	const CHOICES: [string, () => number[][]][] = [
		['Paley, p = 11 (order 12)', () => paley1(11)],
		['Sylvester (order 16)', () => sylvester(4)],
		['Paley, p = 19 (order 20)', () => paley1(19)],
		['Paley II, p = 13 (order 28)', () => paley2(13)],
		['Sylvester (order 32)', () => sylvester(5)],
		['Paley, p = 43 (order 44)', () => paley1(43)],
		['random signs (order 20)', () => random(20)],
	];
	let pick = 0;

	function draw(): void {
		g.replaceChildren();
		const M = CHOICES[pick][1](), n = M.length;
		const S = 420, c = S / n, X1 = 40, X2 = 620, Y = 50;
		let dL = '', dD = '';
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
			const r = `M${(X1 + j * c).toFixed(1)},${(Y + i * c).toFixed(1)}h${(c - 1).toFixed(1)}v${(c - 1).toFixed(1)}h${(-(c - 1)).toFixed(1)}z`;
			if (M[i][j] > 0) dL += r;
			else dD += r;
		}
		el('path', { d: dL, fill: '#d6d6e0' }, g);
		el('path', { d: dD, fill: '#22222e' }, g);
		let worst = 0;
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
			const d = M[i].reduce((s, x, k) => s + x * M[j][k], 0);
			if (i !== j) worst = Math.max(worst, Math.abs(d));
			const fill = i === j ? ink.gold : d === 0 ? '#16161e' : d > 0 ? `rgba(240,122,110,${0.25 + (0.75 * Math.abs(d)) / n})` : `rgba(111,179,242,${0.25 + (0.75 * Math.abs(d)) / n})`;
			el('rect', { x: X2 + j * c, y: Y + i * c, width: Math.max(1, c - 1), height: Math.max(1, c - 1), fill }, g);
		}
		text(g, X1, 32, `H, order ${n}`, { 'font-size': 15, fill: ink.text });
		text(g, X2, 32, 'H·Hᵀ: gold = n, dark = 0, red/blue = nonzero', { 'font-size': 15, fill: ink.text });
		text(g, 540, Y + S / 2 + 6, '→', { 'font-size': 30, fill: ink.muted, 'text-anchor': 'middle' });
		const result = check(fromRows(M));
		const bound = (n / 2) * Math.log10(n), det = logAbsDet(M);
		out.textContent = `${result.hadamard ? '✓ Hadamard' : '✗ not Hadamard'}: ${result.bad} of ${result.pairs} row pairs are not orthogonal${result.bad ? ` (largest inner product ±${worst})` : ''}   ·   log₁₀|det H| = ${Number.isFinite(det) ? det.toFixed(3) : '−∞'}, bound (n/2)·log₁₀ n = ${bound.toFixed(3)}${Number.isFinite(det) ? `, ratio |det|/n^(n/2) = ${(10 ** (det - bound)).toPrecision(3)}` : ''}`;
	}
	select(fig.controls, 'matrix', CHOICES.map((c) => c[0]), (i) => {
		pick = i;
		draw();
	});
	button(fig.controls, 'New random signs', () => {
		pick = CHOICES.length - 1;
		(fig.controls.querySelector('select') as HTMLSelectElement).selectedIndex = pick;
		draw();
	});
	draw();
}
