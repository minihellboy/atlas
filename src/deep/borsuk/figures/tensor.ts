import { el, text } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, label, panel, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { cubeDot, cubeQ, popcount, signs } from '../math';

const N = 12; // n = 4p with p = 3
const Q = cubeQ(N);

// Figure 3: x ↦ x ⊗ x on ±1 vectors of length 12. The tensor square turns the
// inner product into its square, so the farthest pairs of tensors are the
// orthogonal pairs of vectors; the histogram shows what that means mod 3.
export function tensorFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'x ⊗ x: distance becomes a question about orthogonality',
		`Two vectors ${tex`x, y \in \{\pm1\}^{12}`} (click a cell to flip it; the first coordinate stays ${tex`+1`}). Their tensor squares are the ${tex`12 \times 12`} sign matrices ${tex`xx^{\mathsf T}`} and ${tex`yy^{\mathsf T}`}, and the sum of the entrywise product is ${tex`\langle x \otimes x, y \otimes y\rangle = \langle x, y\rangle^2`}. Every tensor square has the same length, so ${tex`\|x\otimes x - y \otimes y\|^2 = 2\cdot 12^2 - 2\langle x,y\rangle^2`}: the distance is largest, ${tex`288`}, exactly when ${tex`x \perp y`}. In the second panel, the inner products of ${tex`x`} with all ${tex`2^{10}`} vectors of ${tex`Q_{12}`} (first coordinate ${tex`+1`}, an even number of ${tex`-1`}s). They are multiples of 4, and modulo ${tex`p = 3`} only ${tex`0`} (orthogonal) and ${tex`12`} (${tex`y = x`} itself) vanish. That is the hook for the polynomial method in Figure 4.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const lp = panel(grid, 'Two vectors and their tensor squares');
	const rp = panel(grid, `Inner products ⟨x, y⟩ over Q₁₂`);
	const W = 500, H = 400;
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Sign vectors and their tensor squares' }, lp);
	const hist = el('svg', { viewBox: `0 0 500 400`, role: 'img', 'aria-label': 'Histogram of inner products' }, rp);

	let x = 0b10100110110 & ((1 << (N - 1)) - 1);
	let y = 0b01011001110 & ((1 << (N - 1)) - 1);
	if (popcount(x) % 2) x ^= 1;
	if (popcount(y) % 2) y ^= 1;

	// Vector rows
	const CELL = 32, X0 = 60;
	const rowCells = (yy: number, which: 'x' | 'y'): SVGRectElement[] => {
		label(svg, 20, yy + 21, which, which === 'x' ? ink.gold : ink.blue, 18);
		return Array.from({ length: N }, (_, i) => {
			const r = el('rect', { x: X0 + i * CELL, y: yy, width: CELL - 3, height: CELL - 3, rx: 3, style: i ? 'cursor:pointer' : '' }, svg);
			if (i) r.addEventListener('click', () => {
				if (which === 'x') x ^= 1 << (i - 1);
				else y ^= 1 << (i - 1);
				paint();
			});
			return r;
		});
	};
	const xs = rowCells(14, 'x'), ys = rowCells(54, 'y');
	const xl: SVGTextElement[] = [], yl: SVGTextElement[] = [];
	for (let i = 0; i < N; i++) {
		xl.push(text(svg, X0 + i * CELL + 14.5, 35, '', { 'font-size': 15, 'text-anchor': 'middle', fill: '#0b0b0f', 'pointer-events': 'none' }));
		yl.push(text(svg, X0 + i * CELL + 14.5, 75, '', { 'font-size': 15, 'text-anchor': 'middle', fill: '#0b0b0f', 'pointer-events': 'none' }));
	}
	// Three matrices
	const M = 12.5, MY = 128;
	const mats = [0, 1, 2].map((k) => {
		const ox = 12 + k * 165;
		label(svg, ox, MY - 10, ['x xᵀ', 'y yᵀ', 'entrywise product'][k], [ink.gold, ink.blue, ink.text][k], 13);
		return Array.from({ length: N * N }, (_, c) => el('rect', { x: ox + (c % N) * M, y: MY + Math.floor(c / N) * M, width: M - 1, height: M - 1 }, svg));
	});
	const lines = [0, 1, 2, 3].map((k) => label(svg, 12, 312 + k * 22, '', ink.text, 14));

	// Histogram
	const VALUES = [-12, -8, -4, 0, 4, 8, 12];
	const HX = 40, HW = 60, HB = 280, HTOP = 60;
	const bars = VALUES.map((v, k) => {
		const r = el('rect', { x: HX + k * HW + 6, width: HW - 12, y: HB, height: 0 }, hist);
		const cnt = text(hist, HX + k * HW + HW / 2, HB - 6, '', { 'font-size': 13, 'text-anchor': 'middle', fill: ink.text });
		text(hist, HX + k * HW + HW / 2, HB + 20, String(v), { 'font-size': 14, 'text-anchor': 'middle', fill: ink.text });
		text(hist, HX + k * HW + HW / 2, HB + 44, String(((v % 3) + 3) % 3), { 'font-size': 14, 'text-anchor': 'middle', fill: ((v % 3) + 3) % 3 ? ink.muted : ink.red });
		text(hist, HX + k * HW + HW / 2, HB + 68, String(288 - 2 * v * v), { 'font-size': 13, 'text-anchor': 'middle', fill: v === 0 ? ink.red : ink.muted });
		return { r, cnt };
	});
	text(hist, 4, HB + 20, '⟨x,y⟩', { 'font-size': 11, fill: ink.muted });
	text(hist, 4, HB + 44, 'mod 3', { 'font-size': 11, fill: ink.muted });
	text(hist, 4, HB + 68, 'dist²', { 'font-size': 11, fill: ink.muted });
	const ymark = el('path', { fill: ink.blue }, hist);
	const htitle = text(hist, 20, 28, '', { 'font-size': 13, fill: ink.muted });

	const out = readout(fig.controls);

	function paint(): void {
		const vx = signs(N, x), vy = signs(N, y);
		vx.forEach((s, i) => {
			xs[i].setAttribute('fill', s > 0 ? ink.gold : '#3a2f12');
			xs[i].setAttribute('stroke', i ? 'none' : ink.muted);
			xl[i].textContent = s > 0 ? '+' : '−';
			xl[i].setAttribute('fill', s > 0 ? '#0b0b0f' : ink.gold);
		});
		vy.forEach((s, i) => {
			ys[i].setAttribute('fill', s > 0 ? ink.blue : '#14283a');
			ys[i].setAttribute('stroke', i ? 'none' : ink.muted);
			yl[i].textContent = s > 0 ? '+' : '−';
			yl[i].setAttribute('fill', s > 0 ? '#0b0b0f' : ink.blue);
		});
		let sum = 0;
		for (let c = 0; c < N * N; c++) {
			const i = Math.floor(c / N), j = c % N;
			const a = vx[i] * vx[j], b = vy[i] * vy[j];
			sum += a * b;
			mats[0][c].setAttribute('fill', a > 0 ? ink.gold : '#2a2412');
			mats[1][c].setAttribute('fill', b > 0 ? ink.blue : '#14202c');
			mats[2][c].setAttribute('fill', a * b > 0 ? '#d6d6e0' : '#26262f');
		}
		const d = cubeDot(N, x, y);
		const inQ = popcount(x) % 2 === 0 && popcount(y) % 2 === 0;
		lines[0].textContent = `⟨x, y⟩ = ${d}`;
		lines[1].textContent = `⟨xxᵀ, yyᵀ⟩ = Σ entrywise product = ${sum} = ${d < 0 ? `(${d})` : d}²`;
		lines[2].textContent = `‖xxᵀ − yyᵀ‖² = 288 − 2·${d * d} = ${288 - 2 * d * d}`;
		lines[3].textContent = d === 0 ? 'orthogonal: the tensors are at the full diameter' : `not orthogonal: below the diameter 288`;
		lines[3].setAttribute('fill', d === 0 ? ink.red : ink.muted);
		// Histogram over Q12 for this x
		const counts = VALUES.map(() => 0);
		for (const z of Q) {
			const v = cubeDot(N, x, z);
			const k = VALUES.indexOf(v);
			if (k >= 0) counts[k]++;
		}
		const max = Math.max(...counts);
		bars.forEach(({ r, cnt }, k) => {
			const h = counts[k] ? Math.max(3, ((HB - HTOP) * Math.sqrt(counts[k])) / Math.sqrt(max)) : 0;
			r.setAttribute('y', String(HB - h));
			r.setAttribute('height', String(h));
			r.setAttribute('fill', VALUES[k] === 0 ? ink.red : ink.green);
			r.setAttribute('fill-opacity', '0.75');
			cnt.setAttribute('y', String(HB - h - 6));
			cnt.textContent = String(counts[k]);
		});
		const ky = VALUES.indexOf(d);
		ymark.setAttribute('d', ky >= 0 ? `M${HX + ky * HW + HW / 2} ${HB + 76}l-7 12h14z` : '');
		htitle.textContent = inQ ? `x against all 1024 y in Q₁₂ (bar height ∝ √count); ▲ = this y` : 'x or y has an odd number of −1s, so it is not in Q₁₂';
		out.textContent = `${counts[3]} of the 1024 vectors of Q₁₂ are orthogonal to x  ·  ⟨x, y⟩ ≡ 0 (mod 3) ⇔ y ⟂ x or y = x`;
	}

	button(fig.controls, 'Random pair', () => {
		x = Q[Math.floor(Math.random() * Q.length)];
		y = Q[Math.floor(Math.random() * Q.length)];
		paint();
	});
	button(fig.controls, 'Orthogonal y', () => {
		const o = Q.filter((z) => cubeDot(N, x, z) === 0);
		if (o.length) y = o[Math.floor(Math.random() * o.length)];
		paint();
	});
	button(fig.controls, 'y = x', () => {
		y = x;
		paint();
	});
	paint();
}
