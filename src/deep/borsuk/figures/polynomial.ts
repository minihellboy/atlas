import { el, text } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { cubeDot, cubeQ, extremalFamily, fwPoly, monomials, polyEval, popcount, rankModP, type Poly } from '../math';

const P = 3, N = 12;
const VAL = ['#1c1c26', ink.gold, ink.green]; // 0, 1, 2 mod 3

// Figure 4: build a family in Q₁₂ with no orthogonal pair and watch the
// Frankl–Wilson polynomials certify that it can never exceed 67
export function polynomialFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'The polynomial method: no family without orthogonal pairs beats 67',
		`First panel: the 1024 vectors of ${tex`Q_{12}`}, one cell each, in rows by the number of entries ${tex`-1`}. Click a grey cell to add it to the family ${tex`F`}; cells orthogonal to a member turn dark red and can no longer be added. Second panel: for each member ${tex`x`} the polynomial ${tex`F_x(y) = (\langle x, y\rangle - 1)(\langle x, y\rangle - 2) \bmod 3`}. Its values on the family (top matrix) are nonzero on the diagonal and zero elsewhere, because ${tex`\langle x, y\rangle \not\equiv 0`} for distinct members; so the ${tex`F_x`} are linearly independent. Using ${tex`y_i^2 = 1`} and ${tex`y_1 = 1`}, each is a combination of the ${tex`1 + 11 + 55 = 67`} monomials ${tex`1, y_i, y_iy_j`} (bottom matrix, one column each), so ${tex`|F| \le 67`}. The <i>extremal</i> family (all vectors with at most two entries ${tex`-1`}, or at most one entry ${tex`+1`} among coordinates 2–12) reaches 67: the bound is exact here.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const lp = panel(grid, 'Q₁₂ and a family F');
	const rp = panel(grid, 'F_x(y) mod 3, and its coefficients');

	// Vectors grouped by weight, each group starting a new row
	const Q = cubeQ(N).sort((a, b) => popcount(a) - popcount(b) || a - b);
	const COLS = 32, C = 13, LX = 66;
	const where = new Map<number, [number, number]>();
	let row = 0, gy = 8;
	const groupLabels: [number, number][] = [];
	for (let w = 0; w <= 10; w += 2) {
		const g = Q.filter((m) => popcount(m) === w);
		groupLabels.push([w, gy + row * C]);
		g.forEach((m, i) => where.set(m, [LX + (i % COLS) * C, gy + (row + Math.floor(i / COLS)) * C]));
		row += Math.ceil(g.length / COLS);
		gy += 6;
	}
	const H = gy + row * C + 4;
	const svg = el('svg', { viewBox: `0 0 500 ${H}`, role: 'img', 'aria-label': 'The 1024 vectors of Q12' }, lp);
	for (const [w, y] of groupLabels) text(svg, 4, y + 10, `${w} × (−1)`, { 'font-size': 11, fill: ink.muted });
	const cells = new Map<number, SVGRectElement>();
	for (const m of Q) {
		const [x, y] = where.get(m)!;
		const r = el('rect', { x, y, width: C - 1.5, height: C - 1.5, rx: 1.5, style: 'cursor:pointer' }, svg);
		r.addEventListener('click', () => toggle(m));
		cells.set(m, r);
	}

	const mons = monomials(N, P);
	const RW = 500;
	const right = el('svg', { viewBox: `0 0 ${RW} 520`, role: 'img', 'aria-label': 'Evaluation and coefficient matrices' }, rp);
	const evalG = el('g', {}, right);
	const coefG = el('g', {}, right);
	const t1 = text(right, 0, 14, '', { 'font-size': 12, fill: ink.muted });
	const t2 = text(right, 0, 300, '', { 'font-size': 12, fill: ink.muted });

	const cache = new Map<number, Poly>();
	const poly = (x: number): Poly => {
		let f = cache.get(x);
		if (!f) cache.set(x, (f = fwPoly(N, P, x)));
		return f;
	};

	let fam: number[] = extremalFamily(P);
	const out = readout(fig.controls);
	let msg = '';

	function toggle(m: number): void {
		const i = fam.indexOf(m);
		if (i >= 0) {
			fam.splice(i, 1);
			msg = '';
		} else {
			const clash = fam.find((x) => cubeDot(N, x, m) === 0);
			if (clash !== undefined) msg = 'that vector is orthogonal to a member: adding it would put a diameter pair in the piece';
			else (fam.push(m), (msg = ''));
		}
		paint();
	}

	function paint(): void {
		const inF = new Set(fam);
		let free = 0;
		for (const m of Q) {
			const blocked = !inF.has(m) && fam.some((x) => cubeDot(N, x, m) === 0);
			if (!inF.has(m) && !blocked) free++;
			cells.get(m)!.setAttribute('fill', inF.has(m) ? ink.green : blocked ? '#4a1f1c' : '#3a3a48');
		}
		const sorted = [...fam].sort((a, b) => popcount(a) - popcount(b) || a - b);
		const k = sorted.length;
		// Evaluation matrix
		evalG.replaceChildren();
		const side = 260, cs = k ? Math.min(24, side / k) : 0;
		const ox = (RW - cs * k) / 2;
		const polys = sorted.map(poly);
		for (let i = 0; i < k; i++)
			for (let j = 0; j < k; j++) {
				const v = polyEval(N, polys[i], sorted[j], P);
				el('rect', { x: ox + j * cs, y: 24 + i * cs, width: Math.max(0.6, cs - (cs > 4 ? 0.6 : 0)), height: Math.max(0.6, cs - (cs > 4 ? 0.6 : 0)), fill: VAL[v] }, evalG);
			}
		t1.textContent = k ? `F_x(y), x and y in F (${k} × ${k}): gold = 1, green = 2, dark = 0` : 'add members to see F_x(y)';
		// Coefficient matrix: rows = members, columns = the 67 monomials
		coefG.replaceChildren();
		const cw = RW / mons.length, ch = k ? Math.min(14, 190 / k) : 0;
		const rowsM = polys.map((f) => mons.map((mo) => f.get(mo) ?? 0));
		for (let i = 0; i < k; i++)
			rowsM[i].forEach((v, j) => {
				if (v) el('rect', { x: j * cw, y: 312 + i * ch, width: cw - 0.4, height: Math.max(0.6, ch - 0.4), fill: VAL[v] }, coefG);
			});
		// degree separators
		for (const d of [1, 12]) el('line', { x1: d * cw, x2: d * cw, y1: 308, y2: 312 + Math.max(10, k * ch), stroke: ink.muted, 'stroke-width': 1 }, coefG);
		text(coefG, cw * 0.5, 312 + Math.max(10, k * ch) + 16, '1', { 'font-size': 11, fill: ink.muted, 'text-anchor': 'middle' });
		text(coefG, cw * 6.5, 312 + Math.max(10, k * ch) + 16, 'y₂ … y₁₂', { 'font-size': 11, fill: ink.muted, 'text-anchor': 'middle' });
		text(coefG, cw * 39.5, 312 + Math.max(10, k * ch) + 16, 'y_i y_j  (55 monomials)', { 'font-size': 11, fill: ink.muted, 'text-anchor': 'middle' });
		const rank = k ? rankModP(rowsM, P) : 0;
		t2.textContent = `coefficients over the 67 monomials: rank ${rank} (mod 3)`;
		out.innerHTML = `|F| = <b>${k}</b> ≤ 67  ·  rank mod 3 = ${rank}  ·  ${free} vector${free === 1 ? '' : 's'} could still be added${msg ? `  ·  <span class="${msg.startsWith('that') ? 'bad' : ''}">${msg}</span>` : ''}`;
	}

	button(fig.controls, 'Extremal family', () => {
		fam = extremalFamily(P);
		msg = '';
		paint();
	});
	button(fig.controls, 'Random greedy', () => {
		fam = [];
		const order = [...Q].sort(() => Math.random() - 0.5);
		for (const m of order) if (fam.every((x) => cubeDot(N, x, m) !== 0)) fam.push(m);
		msg = 'a random maximal family: nothing more fits, yet it usually stops far below 67';
		paint();
	});
	button(fig.controls, 'Clear', () => {
		fam = [];
		msg = '';
		paint();
	});
	paint();
}
