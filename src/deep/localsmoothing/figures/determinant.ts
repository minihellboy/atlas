import { el, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { curvature } from '../math';
import { axes, C, label, lin, pow10, serif, stage } from './common';

// Figure 7: why the exponent is 2n/(n−1). The background Hessian has one
// eigenvalue β ≍ λ and n − 1 zeros. Adding αI gives eigenvalues β + α and α
// (n − 1 times), so det = (β + α)α^{n−1}. Prescribing det = λm forces
// α ≈ m^{1/(n−1)} while α ≪ β, the range of the construction. A quadratic of
// curvature α on a ball of radius h is ≈ αh² deep, and the integral of (−u)µ
// then sees m · m^{1/(n−1)} = m^{n/(n−1)}; with m ~ |wave|² that is |wave|^{2n/(n−1)}.

const W = 1100, H = 452;
const A = { x0: 62, x1: 300, y0: 52, y1: 360 };
const B = { x0: 408, x1: 712, y0: 52, y1: 360 };
const T = { x: 762, y: 52 };

export function determinantFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 7',
		`A rank-one background turns density into curvature at the rate ${tex`m^{1/(n-1)}`}`,
		`Left: the eigenvalues of ${tex`B_{\mathrm{fib}} + \alpha I`}, one ${tex`\beta + \alpha`} and ${tex`n-1`} copies of ${tex`\alpha`}, with ${tex`\alpha`} solved exactly from ${tex`(\beta+\alpha)\alpha^{n-1} = \lambda m`} (here ${tex`\beta = \lambda`}). Middle: ${tex`\alpha`} against the density ${tex`m`} on log scales. While ${tex`\alpha \ll \beta`} (shaded: ${tex`m^{1/(n-1)} \le \lambda`}, condition (4.7)) the slope is ${tex`1/(n-1)`}; past ${tex`\alpha \approx \beta`} the background stops mattering and the slope drops to ${tex`1/n`}. Right: what each slope gives for the power of the wave. The algebra is exact; the step from curvature to the energy is a summary of Section 5, with constants omitted.`,
	);
	const { svg } = stage(fig.body, W, H);
	const g = el('g', {}, svg);
	let n = 3, lm = 2, ll = 4;

	const draw = (): void => {
		g.replaceChildren();
		const lambda = 10 ** ll, m = 10 ** lm;
		const alpha = curvature(n, lambda, lambda, m);
		const d = n - 1;
		// --- Panel A: eigenvalues on a log scale
		const top = Math.ceil(Math.max(ll, Math.log10(lambda + alpha))) + 1, bot = Math.min(-2, Math.floor(Math.log10(alpha)) - 1);
		const ya = lin(bot, top, A.y1, A.y0);
		const yt: [number, string][] = [];
		for (let k = bot; k <= top; k += top - bot > 8 ? 2 : 1) yt.push([k, pow10(k)]);
		axes(g, A, [], yt, () => 0, ya);
		label(g, A.x0, A.y0 - 22, `eigenvalues of B_fib + αI, n = ${n}`, 13, C.text, serif);
		const bw = Math.min(34, (A.x1 - A.x0 - 20) / n - 8);
		for (let k = 0; k < n; k++) {
			const v = k === 0 ? lambda + alpha : alpha;
			const x = A.x0 + 14 + k * (bw + 8);
			el('rect', { x, y: ya(Math.log10(v)), width: bw, height: A.y1 - ya(Math.log10(v)), fill: k === 0 ? C.violet : C.green, 'fill-opacity': 0.75 }, g);
			label(g, x + bw / 2, A.y1 + 15, k === 0 ? 'β+α' : 'α', 10, C.muted, { 'text-anchor': 'middle' });
		}
		el('line', { x1: A.x0, x2: A.x1, y1: ya(ll), y2: ya(ll), stroke: C.violet, 'stroke-dasharray': '4 4' }, g);
		label(g, A.x1, ya(ll) - 5, 'β = λ', 10, C.violet, { 'text-anchor': 'end' });
		label(g, A.x0, A.y1 + 36, `product = ${((lambda + alpha) * alpha ** d).toExponential(3)}`, 11, C.text);
		label(g, A.x0, A.y1 + 52, `λm       = ${(lambda * m).toExponential(3)}`, 11, C.muted);

		// --- Panel B: α against m
		const mlo = -3, mhi = Math.max(d * ll + 4, lm + 1);
		const alo = Math.min(-2, Math.floor(mlo / d) - 1), ahi = Math.ceil(Math.log10(curvature(n, lambda, lambda, 10 ** mhi))) + 1;
		const xb = lin(mlo, mhi, B.x0, B.x1), yb = lin(alo, ahi, B.y1, B.y0);
		const xt: [number, string][] = [], ytb: [number, string][] = [];
		const sx = Math.ceil((mhi - mlo) / 7), sy = Math.ceil((ahi - alo) / 7);
		for (let k = Math.ceil(mlo); k <= mhi; k += sx) xt.push([k, pow10(k)]);
		for (let k = alo; k <= ahi; k += sy) ytb.push([k, pow10(k)]);
		// shaded: the range of the construction, m^{1/d} ≤ λ
		const mEdge = Math.min(mhi, d * ll);
		el('rect', { x: B.x0, y: B.y0, width: xb(mEdge) - B.x0, height: B.y1 - B.y0, fill: 'rgba(95,211,166,0.07)' }, g);
		axes(g, B, xt, ytb, xb, yb);
		label(g, B.x0, B.y0 - 22, 'curvature α against density m', 13, C.text, serif);
		label(g, B.x1, B.y1 + 32, 'm →', 10, C.muted, { 'text-anchor': 'end' });
		label(g, B.x0 + 6, B.y0 + 14, 'm^(1/(n−1)) ≤ λ', 10, C.green);
		const curve: number[] = [], as1: number[] = [], as2: number[] = [];
		for (let k = 0; k <= 160; k++) {
			const l = mlo + ((mhi - mlo) * k) / 160;
			curve.push(xb(l), yb(Math.log10(curvature(n, lambda, lambda, 10 ** l))));
			as1.push(xb(l), yb(Math.min(ahi + 1, l / d)));
			as2.push(xb(l), yb(Math.max(alo - 1, (ll + l) / n)));
		}
		const clip = el('clipPath', { id: 'lsm-det-clip' }, g);
		el('rect', { x: B.x0, y: B.y0, width: B.x1 - B.x0, height: B.y1 - B.y0 }, clip);
		const cg = el('g', { 'clip-path': 'url(#lsm-det-clip)' }, g);
		el('path', { d: pathD(as1), fill: 'none', stroke: C.green, 'stroke-dasharray': '5 4', 'stroke-width': 1.2 }, cg);
		el('path', { d: pathD(as2), fill: 'none', stroke: C.violet, 'stroke-dasharray': '5 4', 'stroke-width': 1.2 }, cg);
		el('path', { d: pathD(curve), fill: 'none', stroke: C.accent, 'stroke-width': 2.2 }, cg);
		el('circle', { cx: xb(lm), cy: yb(Math.log10(alpha)), r: 5, fill: C.accent }, g);
		label(g, xb(mlo + 0.3), yb((mlo + 0.3) / d) - 10, `slope 1/(n−1) = ${(1 / d).toFixed(3)}`, 10, C.green);
		const lx = Math.min(mhi - 0.3, d * ll + 1.5);
		label(g, xb(lx) + 4, yb((ll + lx) / n) + 30, `slope 1/n`, 10, C.violet, { 'text-anchor': 'end' });

		// --- Panel C: the depth and the exponent
		label(g, T.x, T.y - 22, 'depth on a ball, and the power it detects', 13, C.text, serif);
		// a parabola of curvature α vanishing on the ball of radius h
		const px = (s: number): number => T.x + 150 + s * 120, py0 = T.y + 18;
		const par: number[] = [];
		for (let k = 0; k <= 60; k++) {
			const s = -1 + (2 * k) / 60;
			par.push(px(s), py0 + 70 * (1 - s * s));
		}
		el('line', { x1: px(-1.2), x2: px(1.2), y1: py0, y2: py0, stroke: C.axis }, g);
		el('path', { d: pathD(par), fill: 'none', stroke: C.accent, 'stroke-width': 2 }, g);
		el('line', { x1: px(0), x2: px(0), y1: py0, y2: py0 + 70, stroke: C.green, 'stroke-width': 2 }, g);
		label(g, px(0) + 8, py0 + 44, 'depth ≳ α h²', 11, C.green);
		label(g, px(-1), py0 - 6, '−h', 10, C.dim, { 'text-anchor': 'middle' });
		label(g, px(1), py0 - 6, 'h', 10, C.dim, { 'text-anchor': 'middle' });
		label(g, T.x, py0 + 98, 'on the ball µ ≥ m, so (−u)µ ≳ h² · α · m', 11, C.text);
		label(g, T.x, py0 + 115, 'with α ≈ m^(1/(n−1)): (−u)µ ≳ h² m^(n/(n−1))', 11, C.text);
		label(g, T.x, py0 + 132, 'µ recovers |wave|²: power 2n/(n−1) of the wave', 11, C.text);
		// table of exponents
		const ty = py0 + 166;
		const cols = [T.x, T.x + 40, T.x + 130, T.x + 232];
		['n', 'power of m', 'power of wave', 'if β = 0'].forEach((s, i) => label(g, cols[i], ty, s, 10, C.dim));
		for (let k = 2; k <= 6; k++) {
			const y = ty + 20 * (k - 1);
			const on = k === n;
			if (on) el('rect', { x: T.x - 8, y: y - 13, width: 326, height: 18, fill: 'rgba(242,193,78,0.10)' }, g);
			const col = on ? C.accent : C.text;
			label(g, cols[0], y, String(k), 11, col);
			label(g, cols[1], y, `n/(n−1) = ${frac(k, k - 1)}`, 11, col);
			label(g, cols[2], y, `p_c = ${frac(2 * k, k - 1)}`, 11, col);
			label(g, cols[3], y, `${frac(2 * (k + 1), k)}`, 11, C.dim);
		}
		label(g, T.x, ty + 122, 'last column: the same arithmetic with α = (λm)^(1/n),', 9.5, C.dim);
		label(g, T.x, ty + 136, 'i.e. without the background; not in the paper', 9.5, C.dim);
		const regime = alpha < 0.1 * lambda ? 'background dominates: α ≈ m^(1/(n−1))' : alpha > 10 * lambda ? 'background negligible: α ≈ (λm)^(1/n)' : 'crossover α ≈ β';
		out.textContent = `α = ${alpha.toExponential(3)} · m^(1/(n−1)) = ${(m ** (1 / d)).toExponential(3)} · ratio ${(alpha / m ** (1 / d)).toFixed(4)} · ${regime}`;
	};

	slider(fig.controls, 'n', { min: 2, max: 6, step: 1, value: n }, (v) => {
		n = v;
		draw();
	});
	slider(fig.controls, 'log₁₀ m', { min: -3, max: 30, step: 0.1, value: lm, format: (v) => v.toFixed(1) }, (v) => {
		lm = v;
		draw();
	});
	slider(fig.controls, 'log₁₀ λ', { min: 2, max: 8, step: 1, value: ll }, (v) => {
		ll = v;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}

function frac(a: number, b: number): string {
	const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
	const g = gcd(a, b);
	return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`;
}
