import { el } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { conicKakeya, degreeOf, evalMonomial, evalPoly, gf, hasLineInDirection, interpolate, planeKakeya, restrictToLine, rng, topPart, type GF } from '../math';
import { C, label } from './common';

const W = 1100, H = 600;
const SUB = (n: number): string => String(n).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[+c]);
const QS = [3, 4, 5, 7];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => (n === 1 ? '' : String(n).split('').map((d) => SUP[+d]).join(''));

function polyString(coeffs: number[], mons: number[][]): string {
	const terms: string[] = [];
	for (let j = mons.length - 1; j >= 0; j--) {
		if (!coeffs[j]) continue;
		const [a, b] = mons[j];
		const mono = (a ? `x${sup(a)}` : '') + (b ? `y${sup(b)}` : '');
		terms.push(`${coeffs[j] === 1 && mono ? '' : coeffs[j]}${mono}`);
	}
	return terms.length ? terms.join(' + ') : '0';
}

// Figure 5: Dvir's argument, run in exact arithmetic on a set you edit
export function dvirFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Dvir’s proof, executed: interpolate, restrict to lines, read off the top degree',
		`Left: a set ${tex`K \subset \F_q^2`} (filled dots); click a point to add or remove it. Middle: the evaluation matrix, one row per point of ${tex`K`} and one column per monomial ${tex`x^i y^j`} with ${tex`i + j \le q - 1`}; there are ${tex`\binom{q+1}{2}`} columns. Gaussian elimination over ${tex`\F_q`} gives its rank; if the rank is below the number of columns, a nonzero ${tex`P`} of degree ${tex`d \le q - 1`} vanishes on ${tex`K`}, and the rings on the left mark every zero of ${tex`P`} in the plane. Right: each of the ${tex`q + 1`} directions ${tex`b`}. If ${tex`K`} contains a whole line ${tex`a + tb`}, then ${tex`P(a + tb)`} is a polynomial in ${tex`t`} of degree at most ${tex`q - 1`} with ${tex`q`} roots, hence zero; its coefficient of ${tex`t^d`} is ${tex`P_d(b)`}, the top-degree part of ${tex`P`} evaluated at ${tex`b`}. A nonzero form of degree ${tex`d`} in two variables has at most ${tex`d`} zeros among the directions, so at least ${tex`q + 1 - d`} directions must have lost their line. For a genuine Kakeya set the rank is always full and no ${tex`P`} exists.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A set in the finite plane, its evaluation matrix and the directions' }, wideHost(fig.body, 760));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let q = 5, F: GF = gf(q), inK = new Uint8Array(q * q);
	const r = rng(11);

	function kakeyaPreset(): void {
		inK = new Uint8Array(q * q);
		planeKakeya(F, conicKakeya(F)).mult.forEach((m, i) => (inK[i] = m ? 1 : 0));
	}
	function punctured(): void {
		kakeyaPreset();
		const mons = ((q + 1) * q) / 2;
		const idx = [...inK.keys()].filter((i) => inK[i]);
		let size = idx.length;
		while (size >= mons) {
			const k = Math.floor(r() * idx.length);
			if (inK[idx[k]]) {
				inK[idx[k]] = 0;
				size--;
			}
		}
	}

	function draw(): void {
		g.replaceChildren();
		const pts: number[][] = [];
		inK.forEach((v, i) => v && pts.push([i % q, Math.floor(i / q)]));
		const I = interpolate(F, 2, pts);
		const P = I.basis[0];
		const d = P ? degreeOf(P, I.mons) : -1;
		const top = P ? topPart(P, I.mons) : null;

		// left: the plane
		const S = 300 / q, X0 = 30, Y0 = 70 + 300;
		label(g, X0, 40, `K ⊂ F${SUB(q)}², |K| = ${pts.length}`, 14, C.text);
		el('rect', { x: X0, y: Y0 - q * S, width: q * S, height: q * S, fill: '#111117', stroke: C.axis }, g);
		for (let y = 0; y < q; y++)
			for (let x = 0; x < q; x++) {
				const cx = X0 + (x + 0.5) * S, cy = Y0 - (y + 0.5) * S, i = x + q * y;
				if (P && evalPoly(F, P, I.mons, [x, y]) === 0) el('circle', { cx, cy, r: S * 0.42, fill: 'none', stroke: C.violet, 'stroke-width': 1.5 }, g);
				const dot = el('circle', { cx, cy, r: S * 0.24, fill: inK[i] ? C.green : '#2a2a36', cursor: 'pointer' }, g);
				dot.addEventListener('click', () => {
					inK[i] ^= 1;
					draw();
				});
			}
		label(g, X0, Y0 + 24, 'filled: K · rings: zeros of P', 11, C.muted);

		// middle: evaluation matrix
		const MX = 370, MY = 70, MW = 280, MH = 300;
		const cw = MW / I.mons.length, ch = Math.min(MH / Math.max(1, pts.length), 12);
		label(g, MX, 40, `evaluation matrix ${pts.length} × ${I.mons.length}, rank ${I.rank}`, 14, C.text);
		pts.forEach((p, row) =>
			I.mons.forEach((e, col) => {
				const v = evalMonomial(F, e, p);
				el('rect', { x: MX + col * cw, y: MY + row * ch, width: Math.max(0.8, cw - 0.3), height: Math.max(0.8, ch - 0.3), fill: v ? `hsl(${(v / q) * 300} 60% ${35 + (20 * v) / q}%)` : '#16161d' }, g);
			}),
		);
		el('rect', { x: MX, y: MY, width: MW, height: Math.max(ch * pts.length, 1), fill: 'none', stroke: C.axis }, g);
		label(g, MX, MY + Math.max(ch * pts.length, 10) + 18, `rows: points of K · columns: the ${I.mons.length}`, 11, C.muted);
		label(g, MX, MY + Math.max(ch * pts.length, 10) + 33, `monomials of degree ≤ ${q - 1} · kernel dimension ${I.basis.length}`, 11, C.muted);
		if (P) {
			// the coefficient row of P under the matrix
			const y = MY + Math.max(ch * pts.length, 10) + 44;
			I.mons.forEach((_, col) => el('rect', { x: MX + col * cw, y, width: Math.max(0.8, cw - 0.3), height: 10, fill: P[col] ? C.violet : '#16161d' }, g));
			label(g, MX, y + 26, 'coefficients of P (violet: nonzero)', 11, C.violet);
		}

		// right: directions
		const DX = 690;
		label(g, DX + 8, 40, 'b', 12, C.text);
		label(g, DX + 62, 40, 'whole line in K?', 12, C.text);
		label(g, DX + 196, 40, 'P(a + tb)', 12, C.text);
		label(g, DX + 380, 40, d >= 0 ? `P${SUB(d)}(b)` : 'top part', 12, C.text, { 'text-anchor': 'end' });
		const rowH = Math.min(36, 300 / (q + 1));
		let zeros = 0, intact = 0;
		for (let m = 0; m <= q; m++) {
			const b = m === q ? [0, 1] : [1, m];
			const a = hasLineInDirection(F, 2, inK, b);
			const y = 70 + m * rowH;
			if (a) intact++;
			let restr = '—', pd = '—';
			if (P && top) {
				const val = evalPoly(F, top, I.mons, b);
				if (val === 0) zeros++;
				pd = String(val);
				if (a) {
					const coeffs = restrictToLine(F, P, I.mons, a, b);
					restr = coeffs.every((v) => v === 0) ? `≡ 0 (${coeffs.length} coeffs)` : coeffs.join(' ');
				}
			}
			el('rect', { x: DX, y: y - 14, width: 390, height: rowH - 4, rx: 3, fill: a ? '#152b25' : '#2b1717' }, g);
			label(g, DX + 8, y + 2, `(${b.join(', ')})`, 12, C.text);
			label(g, DX + 62, y + 2, a ? `yes, through (${a.join(',')})` : 'no', 11, a ? C.green : C.red);
			label(g, DX + 196, y + 2, restr, 11, C.muted);
			label(g, DX + 380, y + 2, pd, 12, pd === '0' ? C.green : pd === '—' ? C.dim : C.gold, { 'text-anchor': 'end' });
		}
		const kakeya = intact === q + 1;
		label(g, 30, 470, P ? `P = ${polyString(P, I.mons)}` : 'No nonzero P of degree ≤ q − 1 vanishes on K: the matrix has full column rank.', 13, P ? C.violet : C.green);
		if (P && top) label(g, 30, 494, `top-degree part P${SUB(d)} = ${polyString(top, I.mons)}`, 13, C.violet);
		const lines: string[] = [];
		if (kakeya) lines.push(`K contains a line in all ${q + 1} directions and has ${pts.length} ≥ ${I.mons.length} points; rank ${I.rank} = ${I.mons.length}, as Dvir’s theorem requires.`);
		else lines.push(`K has a whole line in ${intact} of the ${q + 1} directions.`);
		if (P) {
			lines.push(`P${SUB(d)} vanishes at ${zeros} of the ${q + 1} directions (a nonzero form of degree ${d} has at most ${d} zeros), including all ${intact} with a whole line;`);
			lines.push(`so at least q + 1 − d = ${q + 1 - d} directions must have lost their line, and ${q + 1 - intact} have.`);
		}
		lines.forEach((s, i) => label(g, 30, 530 + i * 22, s, 12, C.text));
		out.textContent = `|K| = ${pts.length}, monomials of degree ≤ ${q - 1}: ${I.mons.length}, rank ${I.rank}, kernel dimension ${I.basis.length} ≥ ${I.mons.length} − ${pts.length} = ${I.mons.length - pts.length}${P ? `, deg P = ${d}` : ''}`;
	}

	select(fig.controls, 'q', QS.map(String), (i) => {
		q = QS[i];
		F = gf(q);
		punctured();
		draw();
	});
	(fig.controls.querySelector('select') as HTMLSelectElement).value = String(QS.indexOf(q));
	button(fig.controls, 'Minimal Kakeya set', () => {
		kakeyaPreset();
		draw();
	});
	button(fig.controls, 'Remove points until |K| < C(q+1, 2)', () => {
		punctured();
		draw();
	});
	button(fig.controls, 'Clear', () => {
		inK = new Uint8Array(q * q);
		draw();
	});
	punctured();
	draw();
}
