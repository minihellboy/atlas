import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { bigStr, degree, pn, polyMul, polyStr, slot, TARGETS, v, wordEntry, type Poly } from '../math';
import { C, end, label, LETTER, mid, serif, valueFill } from './common';

const W = 1100, H = 560;
const R = 14; // rows and columns 1..R of the ℕ × ℕ matrix
const G = { x: 70, y: 70, cell: 32 };
const T = { x: 600, y: 70, row: 28 };
const SUBS = '₀₁₂';

// Figure 4: weighted shifts. (a_i)_{n,n+1} = v_n(i). A word of length k is the
// matrix with entries v_n(i₁)v_{n+1}(i₂)⋯ on the k-th superdiagonal; one entry is
// a path climbing k steps of the staircase. Second mode: (1 − f)⁻¹ = Σ f^k for
// f = a₀ + t a₁ + t² a₂ would need every product p_n(t)⋯p_{n+k−1}(t), and none
// of them is the zero polynomial.
export function staircaseFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Weighted shifts: words are paths up a staircase',
		`Left: the top-left ${tex`14 \times 14`} corner of an infinite upper triangular matrix. The generators ${tex`a_0, a_1, a_2`} live only on the first superdiagonal: ${tex`(a_i)_{n,n+1} = v_n(i)`}, where ${tex`v_n \in \Q^3`} is the vector of step ${tex`n`} (table on the right, an exact toy choice explained in the next figure). Build a word with the buttons: its matrix lives on the ${tex`k`}-th superdiagonal, and the entry at ${tex`(n, n+k)`} is the product of the ${tex`k`} weights met climbing from step ${tex`n`}. Click a lit cell to follow its path. ${tex`a_0 a_0 = 0`}: in this toy every odd step has ${tex`v_n(0) = 0`}, so ${tex`a_0^2 = 0`}. Second mode: the geometric series of ${tex`f = a_0 + t\,a_1 + t^2 a_2`} with ${tex`t`} a variable. Its entry at ${tex`(n, n+k)`} is the product of the polynomials ${tex`p_r(t) = v_r(0) + v_r(1)\,t + v_r(2)\,t^2`}, each nonzero because ${tex`v_r \ne 0`}, so no entry above the diagonal vanishes: the inverse of ${tex`1 - f`} would have infinitely many nonzero diagonals (Lemma 2.3 of the paper).`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const gridG = el('g', {}, svg), pathG = el('g', {}, svg), tableG = el('g', {}, svg), textG = el('g', {}, svg);

	let word = [1, 0, 2];
	let start = 3;
	let series = false;
	let hoverSeries: [number, number] = [2, 5];

	// Static grid: labels and cells
	const cells: SVGRectElement[][] = [];
	const vals: SVGTextElement[][] = [];
	for (let i = 1; i <= R; i++) {
		label(gridG, G.x - 8, G.y + (i - 0.5) * G.cell + 4, String(i), 10, C.dim, end);
		label(gridG, G.x + (i - 0.5) * G.cell, G.y - 8, String(i), 10, C.dim, mid);
		const row: SVGRectElement[] = [], vrow: SVGTextElement[] = [];
		for (let j = 1; j <= R; j++) {
			const r = el('rect', { x: G.x + (j - 1) * G.cell + 1, y: G.y + (i - 1) * G.cell + 1, width: G.cell - 2, height: G.cell - 2, rx: 2, fill: j < i ? '#0f0f14' : C.cell }, gridG);
			const t = label(gridG, G.x + (j - 0.5) * G.cell, G.y + (i - 0.5) * G.cell + 3.5, '', 9, '#0b0b0f', mid);
			const ii = i, jj = j;
			r.addEventListener('click', () => pick(ii, jj));
			t.addEventListener('click', () => pick(ii, jj));
			r.style.cursor = 'pointer';
			row.push(r);
			vrow.push(t);
		}
		cells.push(row);
		vals.push(vrow);
	}
	label(gridG, G.x, G.y - 30, 'row n, column m: entry (n, m)', 11, C.muted);

	// Table of the step vectors
	label(tableG, T.x, T.y - 30, 'step n: the vector vₙ = (vₙ(0), vₙ(1), vₙ(2))', 13, C.text, serif);
	['a₀', 'a₁', 'a₂'].forEach((s, i) => label(tableG, T.x + 70 + i * 46, T.y - 8, s, 11, LETTER[i], mid));
	label(tableG, T.x + 230, T.y - 8, 'chosen to kill (Figure 5)', 10, C.dim);
	const tRows: { bg: SVGRectElement; cols: SVGTextElement[] }[] = [];
	for (let n = 1; n <= R; n++) {
		const y = T.y + (n - 1) * T.row;
		const bg = el('rect', { x: T.x - 8, y: y + 2, width: 480, height: T.row - 4, rx: 3, fill: 'transparent' }, tableG);
		label(tableG, T.x + 14, y + 19, `n = ${n}`, 11, C.dim, end);
		const vn = v(n);
		const cols = vn.map((x, i) => label(tableG, T.x + 70 + i * 46, y + 19, String(x), 12, x === 0 ? C.dim : C.text, mid));
		label(tableG, T.x + 230, y + 19, TARGETS[slot(n)].name, 11, C.dim);
		tRows.push({ bg, cols });
	}

	function pick(i: number, j: number): void {
		if (j <= i) return;
		if (series) hoverSeries = [i, j];
		else if (j - i === word.length) start = i;
		else return;
		startInput.value = String(start);
		draw();
	}

	function draw(): void {
		pathG.replaceChildren();
		textG.replaceChildren();
		const k = word.length;
		for (let i = 1; i <= R; i++)
			for (let j = 1; j <= R; j++) {
				const c = cells[i - 1][j - 1], t = vals[i - 1][j - 1];
				t.textContent = '';
				if (j < i) continue;
				if (series) {
					if (j === i) {
						c.setAttribute('fill', '#3a3a4a');
						t.textContent = '1';
						t.setAttribute('fill', C.text);
						continue;
					}
					// degree of p_i ⋯ p_{j−1}: shade by degree, never zero
					let d = 0;
					for (let r = i; r < j; r++) d += degree(pn(r));
					c.setAttribute('fill', `hsl(${150 + 4 * (j - i)} 45% ${Math.max(22, 50 - 2 * (j - i))}%)`);
					t.textContent = String(d);
					t.setAttribute('fill', '#e8f4ee');
				} else if (j - i === k) {
					const x = wordEntry(word, i);
					c.setAttribute('fill', x === 0n ? '#26262f' : valueFill(Number(x)));
					t.textContent = x === 0n ? '0' : Math.abs(Number(x)) < 1000 ? String(x) : '·';
					t.setAttribute('fill', x === 0n ? C.dim : '#0b0b0f');
				} else c.setAttribute('fill', C.cell);
			}
		tRows.forEach((r) => {
			r.bg.setAttribute('fill', 'transparent');
			r.cols.forEach((c) => c.setAttribute('font-weight', 'normal'));
		});

		const cx = (j: number): number => G.x + (j - 0.5) * G.cell;
		const cy = (i: number): number => G.y + (i - 0.5) * G.cell;
		const [n0, m0] = series ? hoverSeries : [start, start + k];
		if (m0 > R) {
			label(textG, G.x, G.y + R * G.cell + 30, 'this path leaves the visible corner; pick a smaller start', 11, C.muted);
			return;
		}
		// the staircase of factors (r, r+1), r = n0 … m0−1, and the product cell
		const pts: string[] = [];
		for (let r = n0; r < m0; r++) {
			// staircase: across to (r, r+1), then down to the next step
			pts.push(`${cx(r)},${cy(r)}`, `${cx(r + 1)},${cy(r)}`);
			if (r === m0 - 1) pts.push(`${cx(r + 1)},${cy(r + 1)}`);
			const letter = series ? -1 : word[r - n0];
			el('rect', { x: G.x + r * G.cell + 1, y: G.y + (r - 1) * G.cell + 1, width: G.cell - 2, height: G.cell - 2, rx: 2, fill: 'none', stroke: letter < 0 ? C.green : LETTER[letter], 'stroke-width': 2 }, pathG);
			tRows[r - 1].bg.setAttribute('fill', 'rgba(242,193,78,0.07)');
			if (letter >= 0) tRows[r - 1].cols[letter].setAttribute('font-weight', 'bold');
		}
		el('polyline', { points: pts.join(' '), fill: 'none', stroke: C.accent, 'stroke-width': 1.5, 'stroke-opacity': 0.8 }, pathG);
		el('line', { x1: cx(n0 + 1), y1: cy(n0), x2: cx(m0), y2: cy(n0), stroke: C.accent, 'stroke-dasharray': '3 3', 'stroke-opacity': 0.6 }, pathG);
		el('line', { x1: cx(m0), y1: cy(m0 - 1), x2: cx(m0), y2: cy(n0), stroke: C.accent, 'stroke-dasharray': '3 3', 'stroke-opacity': 0.6 }, pathG);
		el('rect', { x: G.x + (m0 - 1) * G.cell - 1, y: G.y + (n0 - 1) * G.cell - 1, width: G.cell + 2, height: G.cell + 2, rx: 3, fill: 'none', stroke: C.accent, 'stroke-width': 2.5 }, pathG);

		// Formula under the table
		const FY = T.y + R * T.row + 26;
		if (series) {
			let p: Poly = [1n];
			for (let r = n0; r < m0; r++) p = polyMul(p, pn(r));
			const factors = Array.from({ length: m0 - n0 }, (_, q) => `p${sub(n0 + q)}`).join('·');
			label(textG, T.x, FY, `entry (${n0}, ${m0}) of Σ fᵏ: ${factors}(t)`, 12, C.text);
			const s = polyStr(p);
			label(textG, T.x, FY + 22, `= ${s.length > 70 ? s.slice(0, 68) + ' …' : s}`, 11, C.green);
			label(textG, T.x, FY + 44, `degree ${degree(p)}: a product of ${m0 - n0} nonzero polynomials, never 0`, 11, C.muted);
			out.textContent = `p${sub(n0)}(t) = ${polyStr(pn(n0))}`;
		} else {
			const name = word.map((i) => `a${SUBS[i]}`).join('');
			const fl = word.map((i, q) => `v${sub(n0 + q)}(${i})`);
			const nums = word.map((i, q) => {
				const x = v(n0 + q)[i];
				return x < 0 ? `(${x})` : String(x);
			});
			const x = wordEntry(word, n0);
			const cut = (xs: string[], sep: string): string => (xs.length <= 8 ? xs.join(sep) : `${xs.slice(0, 6).join(sep)}${sep}⋯${sep}${xs[xs.length - 1]}`);
			label(textG, T.x, FY, `entry (${n0}, ${m0}) of the word ${name}`, 12, C.text);
			label(textG, T.x, FY + 20, `= ${cut(fl, '·')}`, 12, C.text);
			label(textG, T.x, FY + 40, `= ${cut(nums, ' · ')} = ${bigStr(x)}`, 12, x === 0n ? C.red : C.accent);
			label(textG, T.x, FY + 62, x === 0n ? 'a zero weight on the path kills this entry' : 'every weight on the path is nonzero', 11, C.muted);
			out.textContent = `word ${name} (length ${k}) lives on superdiagonal ${k}`;
		}
	}

	const SUP = '₀₁₂₃₄₅₆₇₈₉';
	const sub = (n: number): string => String(n).replace(/\d/g, (d) => SUP[+d]);

	const modeBtn = button(fig.controls, '(1 − f)⁻¹ with t a variable', (b) => {
		series = !series;
		hoverSeries = [start, Math.min(R, start + 3)];
		b.classList.toggle('on', series);
		draw();
	});
	void modeBtn;
	for (const i of [0, 1, 2])
		button(fig.controls, `+a${SUBS[i]}`, () => {
			series = false;
			modeBtn.classList.remove('on');
			if (word.length < R - 1) word.push(i);
			start = Math.min(start, R - word.length);
			startInput.value = String(start);
			draw();
		});
	button(fig.controls, '⌫', () => {
		if (word.length > 1) word.pop();
		draw();
	});
	button(fig.controls, 'a₀a₀', () => {
		word = [0, 0];
		series = false;
		modeBtn.classList.remove('on');
		draw();
	});
	const startInput = slider(fig.controls, 'start n', { min: 1, max: R - 1, step: 1, value: start, format: String }, (x) => {
		start = x;
		if (series) hoverSeries = [x, Math.min(R, Math.max(x + 1, hoverSeries[1]))];
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}
