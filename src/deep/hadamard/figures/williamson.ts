import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { check, fromRows, pafSum, QUATERNION_ARRAY, rowSum, williamsonArray, williamsonSearch, type Signs } from '../math';

const W = 1100, H = 500;
const COLORS = [ink.blue, ink.green, ink.red, '#b48cf2'];
const NAMES = ['A', 'B', 'C', 'D'];

// Figure 3: Williamson's array is the quaternion multiplication table with
// circulant blocks. Four sequences are found by search and assembled.
export function williamsonFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'A quaternion whose coordinates are matrices',
		`Left: the matrix of left multiplication by the quaternion ${tex`a + bi + cj + dk`}. Its rows are orthogonal with squared length ${tex`a^2 + b^2 + c^2 + d^2`}, which is the statement that the norm of a quaternion is multiplicative. Williamson (1944) replaced the four numbers by four symmetric circulant ${tex`\pm1`} matrices ${tex`A, B, C, D`} of order ${tex`m`}. These commute, so the same computation gives a Hadamard matrix of order ${tex`4m`} as soon as ${tex`A^2 + B^2 + C^2 + D^2 = 4m\,I`}. The page searches for four such first rows and builds the matrix on the right, coloured by block. Their row sums are four odd squares adding to ${tex`4m`}. For ${tex`m = 23`} this is how Baumert, Golomb and Hall found order 92 in 1962, the first order beyond the reach of Figure 2's green cells.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The Williamson array and a matrix built from it' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	const SIZES = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 23];
	const cache = new Map<number, Signs[] | null>();
	let m = 3;

	function draw(): void {
		g.replaceChildren();
		// the 4 × 4 sign pattern
		const X0 = 40, Y0 = 70, c = 58;
		text(g, X0, 36, 'left multiplication by a + bi + cj + dk', { 'font-size': 14, fill: ink.text });
		QUATERNION_ARRAY.forEach((row, I) => row.forEach(([k, sign], J) => {
			el('rect', { x: X0 + J * c, y: Y0 + I * c, width: c - 4, height: c - 4, rx: 6, fill: '#171720', stroke: COLORS[k], 'stroke-width': 1.6 }, g);
			text(g, X0 + J * c + (c - 4) / 2, Y0 + I * c + c / 2 + 4, `${sign < 0 ? '−' : ''}${NAMES[k]}`, { 'font-size': 18, 'text-anchor': 'middle', fill: COLORS[k], 'font-family': 'Georgia, serif' });
		}));
		if (!cache.has(m)) cache.set(m, williamsonSearch(m));
		const seqs = cache.get(m);
		if (!seqs) {
			text(g, X0, 340, `no Williamson matrices of order ${m} found`, { 'font-size': 14, fill: ink.red });
			return;
		}
		// the four first rows
		const sw = Math.min(11, 236 / m);
		seqs.forEach((s, k) => {
			text(g, X0, 336 + k * 34, NAMES[k], { 'font-size': 15, fill: COLORS[k], 'font-family': 'Georgia, serif' });
			s.forEach((x, i) => el('rect', { x: X0 + 22 + i * sw, y: 324 + k * 34, width: sw - 1, height: 14, fill: x > 0 ? COLORS[k] : '#22222e' }, g));
			text(g, X0 + 30 + m * sw, 336 + k * 34, `sum ${String(rowSum(s)).replace('-', '−')}`, { 'font-size': 12 });
		});
		text(g, X0, 470, `${seqs.map((s) => `${Math.abs(rowSum(s))}²`).join(' + ')} = ${seqs.reduce((t, s) => t + rowSum(s) ** 2, 0)} = 4·${m}`, { 'font-size': 14, fill: ink.text });
		// the assembled matrix
		const M = williamsonArray(seqs), n = 4 * m, S = 430, px = S / n, MX = 620, MY = 46;
		const paths = COLORS.map(() => '');
		let dark = '';
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
			const r = `M${(MX + j * px).toFixed(1)},${(MY + i * px).toFixed(1)}h${(px - (n > 60 ? 0 : 0.6)).toFixed(2)}v${(px - (n > 60 ? 0 : 0.6)).toFixed(2)}h${(-(px - (n > 60 ? 0 : 0.6))).toFixed(2)}z`;
			if (M[i][j] > 0) paths[QUATERNION_ARRAY[Math.floor(i / m)][Math.floor(j / m)][0]] += r;
			else dark += r;
		}
		el('path', { d: dark, fill: '#1c1c26' }, g);
		paths.forEach((d, k) => el('path', { d, fill: COLORS[k], opacity: 0.85 }, g));
		text(g, MX, 32, `H of order ${n}`, { 'font-size': 14, fill: ink.text });
		const result = check(fromRows(M));
		let cancel = true;
		for (let s = 1; s < m; s++) if (pafSum(seqs, s) !== 0) cancel = false;
		out.textContent = `${cancel ? '✓' : '✗'} the four autocorrelations cancel at every shift 1, …, ${m - 1}   ·   ${result.hadamard ? '✓' : '✗'} all ${result.pairs} pairs of rows of the ${n} × ${n} matrix are orthogonal`;
	}
	select(fig.controls, 'block order m', SIZES.map((k) => `m = ${k} (order ${4 * k})${k === 23 ? ', about a second' : ''}`), (i) => {
		m = SIZES[i];
		out.textContent = 'searching…';
		setTimeout(draw, 20);
	}).selectedIndex = 1;
	draw();
}
