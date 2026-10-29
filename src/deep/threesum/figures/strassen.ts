import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, figure, readout, spacer } from '../../figure';
import { blockPath, naiveProduct, neededLeaves, prunedStrassen, rng, STRASSEN_A, STRASSEN_B, STRASSEN_C, STRASSEN_TEXT, USES, type Matrix } from '../math';

const sub = (k: number): string => '₀₁₂₃₄₅₆₇₈₉'[k];

// Figure 5: Strassen's seven products, evaluated live on small integers
export function identityFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'Seven multiplications instead of eight',
		`Strassen (1969): the ${tex`2\times2`} product needs only seven multiplications if you are willing to add first. The entries can themselves be matrix blocks, so recursing on ${tex`N \times N`} matrices costs ${tex`7^L = N^{\log_2 7} \approx N^{2.807}`} multiplications instead of ${tex`N^3`}. Every value is computed live and checked against the schoolbook product.`,
	);
	const box = document.createElement('div');
	box.style.cssText = 'display:grid;grid-template-columns:auto auto auto;justify-content:space-around;gap:28px;align-items:center;font:14px var(--mono);color:#d6d6e0;padding:6px 0';
	fig.body.appendChild(box);
	let seed = 11;
	const mat = (m: Matrix, color: string): string =>
		`<span style="display:inline-grid;grid-template-columns:repeat(2,34px);gap:2px 4px;padding:4px 8px;border-left:2px solid ${color};border-right:2px solid ${color};border-radius:4px;text-align:right">${m.flat().map((v) => `<span>${v}</span>`).join('')}</span>`;
	const status = readout(fig.controls);

	function draw(): void {
		const r = rng(seed);
		const rand = (): Matrix => [0, 1].map(() => [0, 1].map(() => Math.floor(r() * 19) - 9));
		const a = rand(), b = rand();
		const af = a.flat(), bf = b.flat();
		const M = STRASSEN_A.map((ca, k) => ca.reduce((s, c, q) => s + c * af[q], 0) * STRASSEN_B[k].reduce((s, c, q) => s + c * bf[q], 0));
		const C = STRASSEN_C.map((cc) => cc.reduce((s, c, k) => s + c * M[k], 0));
		const naive = naiveProduct(a, b).flat();
		const ok = C.every((v, q) => v === naive[q]);
		box.innerHTML = `
			<div>A = ${mat(a, '#4d8ac0')}<br><br>B = ${mat(b, '#9a7ac0')}</div>
			<div style="display:grid;grid-template-columns:auto auto auto;gap:3px 18px">
				${STRASSEN_TEXT.M.map((t, k) => `<span style="color:#f2c14e">M${sub(k + 1)}</span><span style="color:#9a9aaa">${t}</span><span style="text-align:right">${M[k]}</span>`).join('')}
			</div>
			<div style="display:grid;grid-template-columns:auto auto auto;gap:3px 12px">
				${['C₁₁', 'C₁₂', 'C₂₁', 'C₂₂'].map((name, q) => `<span style="color:#5fd3a6">${name}</span><span style="color:#9a9aaa">${STRASSEN_TEXT.C[q]}</span><span style="text-align:right">${C[q]}</span>`).join('')}
				<span></span><span style="color:#6a6a7a">schoolbook AB</span><span style="text-align:right">${mat([naive.slice(0, 2), naive.slice(2)], '#5fd3a6')}</span>
			</div>`;
		status.innerHTML = ok ? '<span class="ok">✓ 7 multiplications, same product</span>' : '<span class="bad">mismatch</span>';
	}
	button(fig.controls, 'New matrices', () => {
		seed++;
		draw();
	});
	spacer(fig.controls);
	fig.controls.appendChild(status);
	draw();
}

// Figure 6: which leaves of the depth-3 Strassen tree a set of wanted entries needs
export function pruningFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Computing only the entries you want',
		`Paint output entries of an ${tex`8 \times 8`} product (click or drag). Strassen's depth-3 recursion has ${tex`7^3 = 343`} leaves, one multiplication each; a leaf is needed if some wanted entry depends on it. Because Strassen's products are shared by several outputs, a scattered 20% of the entries already needs most leaves, and a single entry never needs fewer multiplications than its schoolbook dot product (8). The paper's fix uses a sparser identity (Schönhage's), in which each outer output depends on just one product, inside a rectangular recursion.`,
	);
	const svg = el('svg', { viewBox: '0 0 1100 420' }, fig.body);
	const L = 3, N = 8, CS = 40, GX = 30, GY = 40;
	const wanted = new Set<number>();
	const cells: SVGRectElement[] = [];
	text(svg, GX, 26, 'output C = AB (8 × 8): wanted entries', { 'font-size': 12, fill: '#8a8a9a' });
	for (let i = 0; i < N; i++)
		for (let j = 0; j < N; j++) {
			const r = el('rect', { x: GX + j * CS, y: GY + i * CS, width: CS - 4, height: CS - 4, rx: 4 }, svg);
			r.style.cursor = 'pointer';
			cells.push(r);
		}
	// Block borders for the first two levels
	el('line', { x1: GX + 4 * CS - 2, x2: GX + 4 * CS - 2, y1: GY - 4, y2: GY + N * CS, stroke: '#4a4a60', 'stroke-width': 1.5 }, svg);
	el('line', { y1: GY + 4 * CS - 2, y2: GY + 4 * CS - 2, x1: GX - 4, x2: GX + N * CS, stroke: '#4a4a60', 'stroke-width': 1.5 }, svg);

	// Leaves: 7 groups (first product) of 7 × 7 dots (second, third)
	const LX = 400, LY = 40, D = 11.5, GW = 7 * D + 14;
	text(svg, LX, 26, 'the 343 leaves (multiplications) of Strassen\'s recursion', { 'font-size': 12, fill: '#8a8a9a' });
	const leaves: SVGCircleElement[] = [];
	for (let code = 0; code < 343; code++) {
		const k1 = Math.floor(code / 49), k2 = Math.floor(code / 7) % 7, k3 = code % 7;
		const gx = LX + (k1 % 4) * (GW + 18), gy = LY + Math.floor(k1 / 4) * (7 * D + 40);
		leaves.push(el('circle', { cx: gx + k3 * D + 5, cy: gy + 16 + k2 * D, r: 4 }, svg));
		if (k2 === 0 && k3 === 0) text(svg, gx, gy + 6, `M${sub(k1 + 1)} …`, { 'font-size': 10, fill: '#f2c14e' });
	}

	// Bars
	const BY = 300, BX = 400, BW = 560;
	const rows = [
		{ label: 'schoolbook: 8 per entry', color: '#6a6a7a' },
		{ label: 'pruned Strassen: needed leaves', color: '#f2c14e' },
		{ label: 'full Strassen: all leaves', color: '#6fb3f2' },
	].map((r, i) => {
		text(svg, BX, BY + i * 30 + 10, r.label, { 'font-size': 11, fill: '#9a9aaa' });
		const bar = el('rect', { x: BX + 220, y: BY + i * 30, height: 14, rx: 2, fill: r.color }, svg);
		const val = text(svg, 0, BY + i * 30 + 11, '', { 'font-size': 11, fill: '#e4e4ee' });
		return { bar, val };
	});
	const hoverLabel = text(svg, GX, GY + N * CS + 26, '', { 'font-size': 11, fill: '#9a9aaa' });
	const verify = readout(fig.controls);

	let hover = -1;
	const r = rng(99);
	const A = Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(r() * 19) - 9));
	const B = Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(r() * 19) - 9));
	const truth = naiveProduct(A, B);

	function update(): void {
		const W: [number, number][] = [...wanted].map((c) => [Math.floor(c / N), c % N]);
		const need = neededLeaves(W, L);
		const mine = hover >= 0 ? neededLeaves([[Math.floor(hover / N), hover % N]], L) : new Set<number>();
		cells.forEach((c, idx) => {
			c.setAttribute('fill', wanted.has(idx) ? '#f2c14e' : '#1a1a24');
			c.setAttribute('stroke', idx === hover ? '#ffffff' : 'none');
		});
		leaves.forEach((d, code) => d.setAttribute('fill', mine.has(code) ? '#ffffff' : need.has(code) ? '#f2c14e' : '#22222c'));
		const vals = [W.length * N, need.size, 343];
		vals.forEach((v, i) => {
			const w = Math.max(1, (v / 512) * (BW - 220));
			rows[i].bar.setAttribute('width', w.toFixed(1));
			rows[i].val.setAttribute('x', (BX + 228 + w).toFixed(1));
			rows[i].val.textContent = String(v);
		});
		if (hover >= 0) {
			const i = Math.floor(hover / N), j = hover % N;
			const path = blockPath(i, j, L);
			hoverLabel.textContent = `C[${i}, ${j}] needs ${mine.size} leaves = ${path.map((q) => USES[q].length).join(' × ')} (white)`;
		} else hoverLabel.textContent = W.length ? `${W.length} wanted entries need ${need.size} of 343 leaves; schoolbook: ${W.length * N}` : 'hover an entry to see its own leaves';
		// Run the pruned recursion and check every wanted entry
		const { values, mults } = prunedStrassen(A, B, W);
		const ok = W.every(([i, j]) => values.get(`${i},${j}`) === truth[i][j]);
		verify.innerHTML = W.length ? `pruned recursion ran: ${mults} multiplications · <span class="${ok ? 'ok' : 'bad'}">${ok ? '✓ all wanted entries correct' : 'mismatch'}</span>` : 'paint some entries';
	}

	let painting: boolean | null = null;
	cells.forEach((c, idx) => {
		c.addEventListener('pointerdown', (e) => {
			e.preventDefault();
			painting = !wanted.has(idx);
			painting ? wanted.add(idx) : wanted.delete(idx);
			update();
		});
		c.addEventListener('pointerenter', () => {
			hover = idx;
			if (painting !== null) painting ? wanted.add(idx) : wanted.delete(idx);
			update();
		});
	});
	window.addEventListener('pointerup', () => (painting = null));
	svg.addEventListener('pointerleave', () => {
		hover = -1;
		update();
	});

	const preset = (label: string, fill: (i: number, j: number, k: number) => boolean): void => {
		button(fig.controls, label, () => {
			wanted.clear();
			const rr = rng(label.length * 31 + Date.now());
			for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (fill(i, j, rr())) wanted.add(i * N + j);
			update();
		});
	};
	preset('One entry', (i, j) => i === 2 && j === 5);
	preset('One row', (i) => i === 3);
	preset('Diagonal', (i, j) => i === j);
	preset('Random 20%', (_i, _j, x) => x < 0.2);
	preset('All', () => true);
	preset('Clear', () => false);
	spacer(fig.controls);
	fig.controls.appendChild(verify);
	for (let i = 0; i < N; i++) wanted.add(i * N + i);
	update();
}
