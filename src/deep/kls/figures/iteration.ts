import { el, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { iterLog } from '../math';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 400;
const A = { x0: 70, x1: 520, y0: 50, y1: 300 };
const B = { x0: 640, x1: 1070, y0: 50, y1: 300 };
const RS = 8; // refinement depths shown
const ROUNDS = 12;
const RHO = (() => {
	let v = 1.5;
	for (let k = 0; k < 60; k++) v = Math.log(Math.E + v);
	return v;
})(); // the fixed point ϱ = log(e + ϱ)

export function iterationFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 7',
		'The bookkeeping that turns "slowly growing" into "constant"',
		`The shape of the Song–Zhang argument, with every universal constant set to 1 (the paper does not compute them). Left: a measure with curvature at least ${tex`a`} gets Poincaré bound ${tex`\Gamma_r^2\cdot\ell_r(1/a)^2`} after ${tex`r`} refinements, where ${tex`\ell_0(x) = x`}, ${tex`\ell_{r+1}(x) = \log(e + \ell_r(x))`} and the cost of depth is ${tex`\Gamma_r^2 \approx (r+1)^{1/3}`}. The logarithms quickly reach the fixed point ${tex`\varrho \approx 1.42`} of ${tex`\varrho = \log(e + \varrho)`}, so the best depth is about ${tex`\log^*(1/a)`} and the bound grows only like ${tex`(\log^*)^{1/3}`}. Right: repeating the whole refinement multiplies the constant by a fixed ${tex`C^*`} each round, which would grow without bound; giving round ${tex`i`} the loss budget ${tex`\alpha_i = 2^{-i}/16`} makes the total product converge.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const ga = el('g', {}, svg), gb = el('g', {}, svg);
	const dyn = el('g', {}, svg);

	const ly = (v: number): number => Math.log10(Math.max(1, v));
	let lnX = 12 * Math.LN10, cStar = 2, ca = 8;

	const yA = (v: number): number => A.y1 - (ly(v) / 6) * (A.y1 - A.y0); // 1 .. 10^6
	const bw = (A.x1 - A.x0) / RS;
	axes(ga, A, [], [0, 1, 2, 3, 4, 5, 6].map((e) => [10 ** e, e ? `10^${e}` : '1']), (v) => v, yA);
	label(ga, A.x0, A.y0 - 22, 'Poincaré bound after r refinements (constants = 1)', 13, C.text, serif);
	label(ga, A.x1, A.y1 + 46, 'refinement depth r →', 10, C.muted, { 'text-anchor': 'end' });
	el('line', { x1: A.x0, x2: A.x1, y1: yA(RHO * RHO), y2: yA(RHO * RHO), stroke: C.green, 'stroke-dasharray': '4 4', 'stroke-opacity': 0.6 }, ga);
	label(ga, A.x1 + 6, yA(RHO * RHO) + 3, `ϱ² ≈ ${(RHO * RHO).toFixed(2)}`, 10, C.green);

	const yB = (v: number): number => B.y1 - (ly(v) / Math.log10(4096)) * (B.y1 - B.y0);
	const xB = (i: number): number => B.x0 + (i / ROUNDS) * (B.x1 - B.x0);
	axes(gb, B, [0, 2, 4, 6, 8, 10, 12].map((i) => [i, String(i)]), [1, 4, 16, 64, 256, 1024, 4096].map((v) => [v, String(v)]), xB, yB);
	label(gb, B.x0, B.y0 - 22, 'accumulated constant after i outer rounds', 13, C.text, serif);
	label(gb, B.x1, B.y1 + 32, 'outer rounds i →', 10, C.muted, { 'text-anchor': 'end' });

	function draw(): void {
		dyn.replaceChildren();
		const vals = Array.from({ length: RS }, (_, k) => {
			const r = k + 1;
			const l = iterLog(r, lnX);
			return { r, l, v: Math.cbrt(r + 1) * l * l };
		});
		const best = vals.reduce((b, v) => (v.v < b.v ? v : b));
		vals.forEach((v, k) => {
			const x = A.x0 + k * bw + bw * 0.18, w = bw * 0.64;
			const top = Math.max(A.y0 - 4, yA(v.v));
			el('rect', { x, width: w, y: top, height: A.y1 - top, rx: 2, fill: v === best ? C.green : C.blue, 'fill-opacity': v === best ? 0.85 : 0.55 }, dyn);
			label(dyn, x + w / 2, top - 6, v.v >= 1e6 ? `10^${Math.log10(v.v).toFixed(0)}` : v.v.toFixed(v.v < 10 ? 2 : 0), 10, C.text, { 'text-anchor': 'middle' });
			label(dyn, x + w / 2, A.y1 + 15, String(v.r), 10, C.dim, { 'text-anchor': 'middle' });
			label(dyn, x + w / 2, A.y1 + 28, `ℓ=${v.l >= 1e4 ? v.l.toExponential(0) : v.l.toFixed(2)}`, 9, C.dim, { 'text-anchor': 'middle' });
		});

		const fixed: number[] = [], geo: number[] = [];
		let acc = 0;
		for (let i = 0; i <= ROUNDS; i++) {
			fixed.push(xB(i), yB(cStar ** i));
			geo.push(xB(i), yB(Math.exp(ca * acc)));
			acc += 2 ** -i / 16;
		}
		el('path', { d: pathD(fixed), fill: 'none', stroke: C.red, 'stroke-width': 2 }, dyn);
		el('path', { d: pathD(geo), fill: 'none', stroke: C.green, 'stroke-width': 2 }, dyn);
		const limit = Math.exp(ca / 8);
		el('line', { x1: B.x0, x2: B.x1, y1: yB(limit), y2: yB(limit), stroke: C.green, 'stroke-dasharray': '3 4', 'stroke-opacity': 0.6 }, dyn);
		label(dyn, B.x1 - 4, yB(limit) + 14, `limit e^(C·2α₀) = ${limit.toFixed(2)}`, 10, C.green, { 'text-anchor': 'end' });
		label(dyn, B.x0 + 8, B.y1 + 52, `— fixed factor C* = ${cStar.toFixed(1)} per round: C*^i`, 11, C.red);
		label(dyn, B.x0 + 8, B.y1 + 70, `— budgets αᵢ = 2⁻ⁱ/16, factor e^(C·αᵢ) with C = ${ca}`, 11, C.green);
		label(dyn, A.x0, A.y1 + 72, `1/a = 10^${(lnX / Math.LN10).toFixed(0)}: best depth r = ${best.r}, bound ${best.v.toFixed(2)}; log*(1/a) = ${logStarLn(lnX)}`, 12, C.text);
		out.textContent = `ℓ₁(1/a) = ${iterLog(1, lnX).toFixed(1)} · ℓ₂ = ${iterLog(2, lnX).toFixed(2)} · ℓ₃ = ${iterLog(3, lnX).toFixed(3)}`;
	}

	slider(fig.controls, 'curvature 1/a = 10^', { min: 1, max: 300, step: 1, value: 12, format: (v) => String(v) }, (v) => {
		lnX = v * Math.LN10;
		draw();
	});
	slider(fig.controls, 'C*', { min: 1.2, max: 3, step: 0.1, value: cStar, format: (v) => v.toFixed(1) }, (v) => {
		cStar = v;
		draw();
	});
	slider(fig.controls, 'C', { min: 1, max: 16, step: 1, value: ca, format: (v) => String(v) }, (v) => {
		ca = v;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}

// log* of x given ln x
function logStarLn(lnX: number): number {
	let k = 1, v = lnX;
	while (v > 1) {
		v = Math.log(v);
		k++;
	}
	return k;
}
