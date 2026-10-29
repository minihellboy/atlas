import { el } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { C, label, matrixTiles, mid, serif, valueFill } from './common';

const W = 1100, H = 470;
type Mat = number[][];

const mul = (a: Mat, b: Mat): Mat => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));
const isZero = (a: Mat): boolean => a.every((r) => r.every((x) => x === 0));

// Random strictly upper triangular s × s integer matrix, entries in −2..2, a nonzero superdiagonal
function strictUpper(s: number): Mat {
	return Array.from({ length: s }, (_, i) =>
		Array.from({ length: s }, (_, j) => (j === i + 1 ? (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2)) : j > i ? Math.floor(Math.random() * 5) - 2 : 0)),
	);
}

// Figure 2. Top: inside the s × s strictly upper triangular matrices, the
// powers A, A², … of one element, or the products A₁, A₁A₂, … of different
// elements; both reach 0 by step s: the ideal is nilpotent. Bottom: the ring of
// all finite strictly upper triangular ℕ × ℕ matrices; E₁₂E₂₃⋯E_{k,k+1} = E_{1,k+1}
// ≠ 0 for every k although each element is nilpotent: nil, not nilpotent.
export function nilpotentFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'Nil is not the same as nilpotent',
		`Top: strictly upper triangular ${tex`s \times s`} integer matrices (zero on and below the diagonal), entries coloured by sign and size, exact zeros dark. Every power pushes the nonzero band one diagonal further from the diagonal, so ${tex`A^s = 0`} — and the same is true for a product of any ${tex`s`} such matrices, different or not. That is a <b>nilpotent ideal</b>: one exponent kills every product. Bottom: the ring of all strictly upper triangular ${tex`\N \times \N`} matrices with finitely many nonzero entries. Each element lives in some ${tex`s \times s`} corner, so each is nilpotent and the ring is <b>nil</b>. But the matrix units ${tex`E_{12}, E_{23}, \ldots`} multiply to ${tex`E_{1,k+1} \ne 0`} for every ${tex`k`}: no single exponent works, so the ring is <b>not nilpotent</b>. Köthe’s question lives in this gap.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const top = el('g', {}, svg), bottom = el('g', {}, svg);

	let s = 5, k = 5, products = false;
	let factors: Mat[] = [];
	const fresh = (): void => {
		factors = Array.from({ length: s }, () => strictUpper(s));
	};

	function drawTop(): void {
		top.replaceChildren();
		label(top, 24, 30, products ? `products A₁A₂⋯Aⱼ of ${s} different ${s} × ${s} strictly upper triangular matrices` : `powers of one ${s} × ${s} strictly upper triangular matrix A`, 14, C.text, serif);
		const avail = W - 48, gap = 18;
		const cell = Math.min(20, Math.floor((avail - gap * (s - 1)) / s / s));
		const tile = cell * s;
		const x0 = 24 + (avail - (s * tile + (s - 1) * gap)) / 2;
		let M = factors[0];
		let died = 0;
		for (let j = 1; j <= s; j++) {
			if (j > 1) M = mul(M, products ? factors[j - 1] : factors[0]);
			const x = x0 + (j - 1) * (tile + gap);
			const cells = matrixTiles(top, x, 56, s, cell);
			M.forEach((r, i) => r.forEach((v, q) => cells[i * s + q].setAttribute('fill', valueFill(v))));
			const zero = isZero(M);
			if (zero && !died) died = j;
			label(top, x + tile / 2, 56 + tile + 18, products ? (j === 1 ? 'A₁' : `A₁⋯A${sub(j)}`) : j === 1 ? 'A' : `A${sup(j)}`, 12, zero ? C.green : C.muted, mid);
			if (zero) label(top, x + tile / 2, 56 + tile + 34, '= 0', 12, C.green, mid);
		}
		out.textContent = `first zero at step ${died} of ${s} · bound: step ${s}`;
	}

	function drawBottom(): void {
		bottom.replaceChildren();
		const Y = 270;
		label(bottom, 24, Y, `in the ring of all finite ones: E${ij(1, 2)} · E${ij(2, 3)} ⋯ E${ij(k, k + 1)} = E${ij(1, k + 1)}`, 14, C.text, serif);
		const n = k + 1;
		const gap = 14;
		const avail = W - 48 - 40;
		const cell = Math.max(3, Math.min(14, Math.floor((avail - gap * k) / (k + 1) / n)));
		const tile = cell * n;
		const x0 = 24;
		for (let j = 0; j <= k; j++) {
			const x = x0 + j * (tile + gap) + (j === k ? 24 : 0);
			const cells = matrixTiles(bottom, x, Y + 26, n, cell);
			if (j < k) cells[j * n + j + 1].setAttribute('fill', valueFill(1));
			else cells[n - 1].setAttribute('fill', C.accent);
			const name = j < k ? `E${ij(j + 1, j + 2)}` : `= E${ij(1, n)}`;
			if (tile >= 26 || j === k) label(bottom, x + tile / 2, Y + 26 + tile + 16, name, 11, j === k ? C.accent : C.muted, mid);
			if (j < k - 1 && gap >= 10) label(bottom, x + tile + gap / 2, Y + 26 + tile / 2 + 4, '·', 14, C.dim, mid);
		}
		label(bottom, 24, H - 22, `each factor squares to 0, yet this product of ${k} of them is not 0, and the same holds for every k`, 12, C.muted);
	}

	slider(fig.controls, 'size s', { min: 2, max: 9, step: 1, value: s, format: String }, (v) => {
		s = v;
		fresh();
		drawTop();
	});
	const mode = button(fig.controls, 'Products of different matrices', (b) => {
		products = !products;
		b.classList.toggle('on', products);
		drawTop();
	});
	void mode;
	button(fig.controls, 'New matrices', () => {
		fresh();
		drawTop();
	});
	slider(fig.controls, 'chain length k', { min: 1, max: 10, step: 1, value: k, format: String }, (v) => {
		k = v;
		drawBottom();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	fresh();
	drawTop();
	drawBottom();
}

const sup = (n: number): string => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
const sub = (n: number): string => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);
const ij = (i: number, j: number): string => (i < 10 && j < 10 ? sub(i) + sub(j) : `${sub(i)},${sub(j)}`);
