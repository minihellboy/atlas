import { el, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { costs, paperParams, type Params } from '../algebra';
import { axes, C, label, num, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 430;
const G = { x0: 70, x1: 600, y0: 50, y1: 360 };
const LX = [6, 20]; // log₁₀ λ, λ = log₂ n
const LY = [-6, 1]; // log₁₀ of the exponent per variable

const TERMS = [
	{ key: 'taylor', name: 'Taylor data  C_q', color: C.blue, formula: '(3R/Q)·log₂(Q/R) + log₂(1 + 2R/Q)' },
	{ key: 'measure', name: 'measurements  (2D+1)^{2τn}', color: C.violet, formula: '2τ·log₂(2D + 1)' },
	{ key: 'group', name: 'one group  2^{2n/r}', color: C.green, formula: '2/r' },
	{ key: 'total', name: 'total', color: C.accent, formula: 'sum' },
] as const;

export function costsFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'The three costs, with the paper\'s own parameters',
		`For a 3-CNF in which every variable occurs at most three times, the OpenAI algorithm costs ${tex`C_q \cdot {(2D+1)^{2\tau n}} \cdot 2^{2n/r}`} up to polynomial factors (§2.6, (2.11)). The chart plots each factor's exponent per variable for the parameter choice (2.19): ${tex`r = \lfloor\sqrt{\lambda}/\nu^2\rfloor`}, ${tex`Q = \lfloor\lambda/(128\nu)\rfloor`}, ${tex`R = 4\lceil\sqrt{\lambda}\rceil`}, ${tex`\tau = 1/(r\lambda)`}, ${tex`D = r^{2Q}`}, with ${tex`\lambda = \lceil\log_2 n\rceil`} and ${tex`\nu = \lceil\log_2 \lambda\rceil`}. Dashed stretches are where the paper's side conditions (${tex`r \geq 2`}, ${tex`R \geq 32`}, ${tex`6R \leq Q`}, ${tex`D \leq (2n)^{1/128}`}, the binomial tail) do not yet hold, so the bound does not apply. The multipliers scale ${tex`R`} and ${tex`r`} away from the paper's choice to show the balance between the terms.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const px = (lx: number): number => G.x0 + ((lx - LX[0]) / (LX[1] - LX[0])) * (G.x1 - G.x0);
	const py = (ly: number): number => G.y1 - ((Math.max(LY[0], Math.min(LY[1], ly)) - LY[0]) / (LY[1] - LY[0])) * (G.y1 - G.y0);
	axes(svg, G, [6, 8, 10, 12, 14, 16, 18, 20].map((v) => [v, `10${['⁶', '', '⁸', '', '¹⁰', '', '¹²', '', '¹⁴', '', '¹⁶', '', '¹⁸', '', '²⁰'][v - 6]}`]), [-6, -5, -4, -3, -2, -1, 0, 1].map((v) => [v, v === 0 ? '1' : v === 1 ? '10' : `10${['⁻⁶', '⁻⁵', '⁻⁴', '⁻³', '⁻²', '⁻¹'][v + 6]}`]), px, py);
	label(svg, G.x0, G.y0 - 22, 'exponent per variable: log₂(cost) / n', 13, C.text, serif);
	label(svg, G.x1, G.y1 + 32, 'λ = log₂ n  (n = 2^λ) →', 10, C.muted, { 'text-anchor': 'end' });
	el('line', { x1: G.x0, x2: G.x1, y1: py(0), y2: py(0), stroke: C.muted, 'stroke-dasharray': '4 3' }, svg);
	label(svg, G.x1 - 4, py(0) - 5, 'brute force 2ⁿ', 10, C.muted, { 'text-anchor': 'end' });
	el('line', { x1: G.x0, x2: G.x1, y1: py(Math.log10(Math.log2(1.307))), y2: py(Math.log10(Math.log2(1.307))), stroke: C.blue, 'stroke-dasharray': '4 3', 'stroke-opacity': 0.6 }, svg);
	label(svg, G.x1 - 4, py(Math.log10(Math.log2(1.307))) + 13, '1.307ⁿ', 10, C.blue, { 'text-anchor': 'end' });
	const clip = el('clipPath', { id: 'eth-costs-clip' }, svg);
	el('rect', { x: G.x0, y: G.y0, width: G.x1 - G.x0, height: G.y1 - G.y0 }, clip);
	const plot = el('g', { 'clip-path': 'url(#eth-costs-clip)' }, svg);
	// The total is drawn first, wide and translucent, so the Taylor term (nearly equal) shows on top
	const layer = TERMS.map(() => el('g', {}, plot)).reverse();
	const paths = TERMS.map((t, i) => ({
		valid: el('path', { fill: 'none', stroke: t.color, 'stroke-width': t.key === 'total' ? 6 : 1.8, 'stroke-opacity': t.key === 'total' ? 0.45 : 1 }, layer[i]),
		invalid: el('path', { fill: 'none', stroke: t.color, 'stroke-width': 1.4, 'stroke-dasharray': '3 4', 'stroke-opacity': 0.6 }, layer[i]),
	}));
	const cursor = el('line', { y1: G.y0, y2: G.y1, stroke: C.text, 'stroke-opacity': 0.45 }, svg);

	// Right: the parameters at the cursor
	const T = { x: 650, y: 52, row: 21 };
	label(svg, T.x, T.y - 22, 'at the cursor', 13, C.text, serif);
	const pLines = Array.from({ length: 7 }, (_, i) => label(svg, T.x, T.y + i * T.row, '', 12, C.text));
	const tLines = TERMS.map((t, i) => {
		const y = T.y + 7 * T.row + 14 + i * T.row;
		el('rect', { x: T.x, y: y - 9, width: 12, height: 3, fill: t.color }, svg);
		label(svg, T.x + 18, y - 2, t.name, 11, t.color);
		return label(svg, 1076, y - 2, '', 12, C.text, { 'text-anchor': 'end' });
	});
	const checks = label(svg, T.x, T.y + 12 * T.row + 14, '', 11, C.muted);
	const verdict = label(svg, T.x, T.y + 13 * T.row + 16, '', 12, C.text, serif);

	let lx = 11, mR = 1, mr = 1;
	const params = (lambda: number): Params => {
		const P = paperParams(lambda);
		const r = Math.max(1, Math.floor(P.r * mr));
		const R = Math.max(1, Math.round(P.R * mR));
		return { ...P, r, R, tau: 1 / (r * lambda), log2D: 2 * P.Q * Math.log2(Math.max(r, 1)) };
	};

	function update(): void {
		// Curves, split into valid / invalid stretches
		for (let t = 0; t < TERMS.length; t++) {
			const good: number[] = [], bad: number[] = [];
			let prevOk: boolean | null = null;
			for (let i = 0; i <= 280; i++) {
				const x = LX[0] + ((LX[1] - LX[0]) * i) / 280;
				const P = params(10 ** x);
				const cs = costs(P);
				const v = cs[TERMS[t].key];
				const ok = Object.values(cs.ok).every(Boolean) && P.R < P.Q;
				const y = Number.isFinite(v) && v > 0 ? py(Math.log10(v)) : NaN;
				const X = Number.isNaN(y) ? NaN : px(x);
				// Each point goes to its own stretch; at a switch it also ends the other one
				if (ok) {
					if (prevOk === false) bad.push(X, y);
					good.push(X, y);
					bad.push(NaN, NaN);
				} else {
					if (prevOk === true) good.push(X, y);
					bad.push(X, y);
					good.push(NaN, NaN);
				}
				prevOk = ok;
			}
			paths[t].valid.setAttribute('d', pathD(good));
			paths[t].invalid.setAttribute('d', pathD(bad));
		}
		cursor.setAttribute('x1', String(px(lx)));
		cursor.setAttribute('x2', String(px(lx)));
		const lambda = 10 ** lx;
		const P = params(lambda), cs = costs(P);
		pLines[0].textContent = `n = 2^λ,  λ = ${num(lambda)}  (n ≈ 10^(${num(lambda * Math.log10(2))}))`;
		pLines[1].textContent = `ν = ⌈log₂ λ⌉ = ${P.nu}`;
		pLines[2].textContent = `r = ${num(P.r)} groups    Q = ${num(P.Q)} points`;
		pLines[3].textContent = `R = ${num(P.R)} (degree)    R/Q = ${num(P.R / P.Q)}`;
		pLines[4].textContent = `q/n = ⌊3nR/Q⌋/n ≈ ${num((3 * P.R) / P.Q)} Taylor coefficients per variable`;
		pLines[5].textContent = `τ = 1/(rλ) = ${num(P.tau)}    log₂ D = 2Q·log₂ r = ${num(P.log2D)}`;
		pLines[6].textContent = `measurements: 2τn = ${num(2 * P.tau)}·n`;
		TERMS.forEach((t, i) => (tLines[i].textContent = Number.isFinite(cs[t.key]) && cs[t.key] > 0 ? num(cs[t.key], 3) : '—'));
		const o = cs.ok;
		const mark = (b: boolean): string => (b ? '✓' : '✗');
		checks.textContent = `r≥2 ${mark(o.r2)}  R≥32 ${mark(o.R32)}  6R≤Q ${mark(o.sixR)}  D≤(2n)^{1/128} ${mark(o.dim)}  tail ${mark(o.tail)}`;
		const valid = Object.values(o).every(Boolean);
		verdict.textContent = !valid ? 'side conditions fail: no bound here' : cs.total < 1 ? `cost ≈ 2^{${num(cs.total, 3)}·n}: beats brute force` : `cost ≈ 2^{${num(cs.total, 3)}·n}: worse than brute force`;
		verdict.setAttribute('fill', !valid ? C.red : cs.total < 1 ? C.green : C.accent);
	}

	slider(fig.controls, 'λ = log₂ n', { min: LX[0], max: LX[1], step: 0.01, value: lx, format: (v) => `10^${v.toFixed(1)}` }, (v) => {
		lx = v;
		update();
	});
	slider(fig.controls, 'R ×', { min: -2, max: 2, step: 0.05, value: 0, format: (v) => (2 ** v).toFixed(2) }, (v) => {
		mR = 2 ** v;
		update();
	});
	slider(fig.controls, 'r ×', { min: -2, max: 2, step: 0.05, value: 0, format: (v) => (2 ** v).toFixed(2) }, (v) => {
		mr = 2 ** v;
		update();
	});
	spacer(fig.controls);
	const note = readout(fig.controls);
	note.textContent = 'polynomial factors dropped';
	update();
}
