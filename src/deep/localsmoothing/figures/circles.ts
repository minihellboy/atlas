import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { outwardFactor, remarkE, returnFactor } from '../math';
import { axes, C, label, lin, pow10, serif, stage, sup } from './common';

// Figure 8: Lemma 6.1 with zero potential. Radial harmonic functions in the
// (τ₁, τ₂) plane are affine in log |τ|. Carrying a lower bound from the inner
// circle |τ| = b out to |τ| = 1 keeps the fraction log 3 / log(3/b); carrying it
// back in from |τ| = 1 to |τ| = 2b keeps log 2 / log(1/b). With b = 2Kh both are
// ≍ 1/log(1/h), so the total is ≍ [log(2/h)]⁻². Remark 6.2's explicit
// supersolution shows the square is really lost.

const W = 1100, H = 440;
const L = { x0: 64, x1: 520, y0: 52, y1: 352 };
const R = { x0: 624, x1: 1068, y0: 52, y1: 352 };

export function circlesFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 8',
		'Two passages across a thin annulus, one logarithm each',
		`Left, on a logarithmic radius axis: the radial harmonic function equal to 1 on ${tex`|\tau| = b`} and 0 on ${tex`|\tau| = 3`} (green, the outward passage) and the one equal to 0 on ${tex`|\tau| = b`} and 1 on ${tex`|\tau| = 1`} (violet, the return). Both are straight lines, because ${tex`a + c\log s`} is harmonic in the plane. The dots are the fractions that survive, ${tex`\log 3/\log(3/b)`} at ${tex`s = 1`} and ${tex`\log 2/\log(1/b)`} at ${tex`s = 2b`}. Right: their product against ${tex`h`}, with ${tex`b = 2Kh`}, next to ${tex`[\log(2/h)]^{-2}`}, and the ratio ${tex`E(0, 2b)\big/\!\int_1^2 E(T, b)\,dT`} for the explicit nonnegative supersolution ${tex`E`} of Remark 6.2, evaluated numerically: it decays at the same rate, so with zero potential both losses really occur.`,
	);
	const { svg } = stage(fig.body, W, H);
	const g = el('g', {}, svg);
	const dot = el('circle', { r: 6, fill: C.accent }, svg);
	const dotLab = label(svg, 0, 0, '', 11, C.accent);
	let lh = 6, K = 4, playing = true, phase = 0;

	let b = 0, D = 0, f1 = 0, f2 = 0;
	let xs: (s: number) => number = () => 0;
	const ys = lin(0, 1, L.y1, L.y0);

	const draw = (): void => {
		g.replaceChildren();
		const h = 10 ** -lh;
		b = 2 * K * h;
		D = Math.log(3 / b);
		f1 = outwardFactor(b);
		f2 = returnFactor(b);
		// --- Left: profiles on a log radius axis
		const lb = Math.log10(b);
		xs = (s: number): number => L.x0 + ((Math.log10(s) - lb) / (Math.log10(3) - lb)) * (L.x1 - L.x0);
		const xt: [number, string][] = [[b, 'b'], [2 * b, '2b'], [1, '1'], [3, '3']];
		axes(g, L, xt, [[0, '0'], [0.25, ''], [0.5, '½'], [0.75, ''], [1, '1']], xs, ys);
		label(g, L.x0, L.y0 - 24, `radial harmonic profiles,  b = 2Kh = ${b.toExponential(1)}`, 13, C.text, serif);
		label(g, L.x1, L.y1 + 32, '|τ| (log scale) →', 10, C.muted, { 'text-anchor': 'end' });
		el('path', { d: pathD([xs(b), ys(1), xs(3), ys(0)]), stroke: C.green, 'stroke-width': 2, fill: 'none' }, g);
		el('path', { d: pathD([xs(b), ys(0), xs(1), ys(1)]), stroke: C.violet, 'stroke-width': 2, fill: 'none' }, g);
		el('circle', { cx: xs(1), cy: ys(f1), r: 4.5, fill: C.green }, g);
		el('circle', { cx: xs(2 * b), cy: ys(f2), r: 4.5, fill: C.violet }, g);
		label(g, xs(1) - 8, ys(f1) - 10, `log 3 / log(3/b) = ${f1.toFixed(3)}`, 11, C.green, { 'text-anchor': 'end' });
		label(g, xs(2 * b) + 8, ys(f2) + 16, `log 2 / log(1/b) = ${f2.toFixed(3)}`, 11, C.violet);
		label(g, L.x0, L.y0 - 6, 'wave (1 ≤ T ≤ 2) seen at |τ| = b = 2a · data (T = 0) at |τ| = 2b = 4a', 10, C.muted);

		// --- Right: the total factor against h
		const lx0 = 1.5, lx1 = 30;
		const xr = lin(lx0, lx1, R.x0, R.x1), yr = lin(-6, 0, R.y1, R.y0);
		axes(g, R, [2, 5, 10, 15, 20, 25, 30].map((v) => [v, pow10(-v)] as [number, string]), [-6, -5, -4, -3, -2, -1, 0].map((v) => [v, pow10(v)] as [number, string]), xr, yr);
		label(g, R.x0, R.y0 - 22, `what survives both passages, K = ${K}`, 13, C.text, serif);
		label(g, R.x1, R.y1 + 32, 'h →', 10, C.muted, { 'text-anchor': 'end' });
		const prod: number[] = [], ref: number[] = [], rem: number[] = [];
		for (let k = 0; k <= 120; k++) {
			const l = lx0 + ((lx1 - lx0) * k) / 120;
			const hh = 10 ** -l, bb = 2 * K * hh;
			if (bb >= 0.25) continue;
			prod.push(xr(l), yr(Math.log10(outwardFactor(bb) * returnFactor(bb))));
			ref.push(xr(l), yr(Math.log10(1 / Math.log(2 / hh) ** 2)));
			rem.push(xr(l), yr(Math.log10(remarkRatio(bb))));
		}
		el('path', { d: pathD(ref), stroke: C.muted, 'stroke-dasharray': '5 4', fill: 'none' }, g);
		el('path', { d: pathD(prod), stroke: C.accent, 'stroke-width': 2, fill: 'none' }, g);
		el('path', { d: pathD(rem), stroke: C.green, 'stroke-width': 2, fill: 'none' }, g);
		el('line', { x1: xr(lh), x2: xr(lh), y1: R.y0, y2: R.y1, stroke: C.text, 'stroke-opacity': 0.25 }, g);
		const lg = R.y0 + 6;
		[['outward × return', C.accent], ['Remark 6.2: E(0, 2b) / ∫ E(T, b) dT', C.green], ['[log(2/h)]⁻²', C.muted]].forEach(([s, c], i) => {
			el('line', { x1: R.x1 - 236, x2: R.x1 - 214, y1: lg + 16 * i, y2: lg + 16 * i, stroke: c, 'stroke-width': 2 }, g);
			label(g, R.x1 - 208, lg + 16 * i + 4, s, 10, c);
		});
		const rr = remarkRatio(b);
		out.textContent = `h = 10${sup(-lh)}, D = log(3/b) = ${D.toFixed(2)} · outward ${f1.toFixed(4)} × return ${f2.toFixed(4)} = ${(f1 * f2).toExponential(2)} · × [log(2/h)]² = ${(f1 * f2 * Math.log(2 / h) ** 2).toFixed(3)} · Remark 6.2 ratio × D² = ${(rr * D * D).toFixed(3)}`;
	};

	// Animated marker: out along the green line to s = 1, then back along the violet one to 2b
	const animate = (dt: number): void => {
		if (playing) phase = (phase + dt * 0.18) % 2.4;
		let x: number, y: number, s: string;
		if (phase < 1) {
			const ls = Math.log(b) + phase * (Math.log(1) - Math.log(b));
			const sv = Math.exp(ls);
			x = xs(sv);
			y = ys(Math.log(3 / sv) / D);
			s = `out: ${(Math.log(3 / sv) / D).toFixed(3)}`;
		} else if (phase < 1.2) {
			x = xs(1);
			y = ys(f1);
			s = `kept ${f1.toFixed(3)}; Harnack: fixed band`;
		} else if (phase < 2.2) {
			const q = phase - 1.2;
			const sv = Math.exp(q * Math.log(2 * b));
			x = xs(sv);
			y = ys(Math.log(sv / b) / Math.log(1 / b));
			s = `back: ${f1.toFixed(3)} × ${(Math.log(sv / b) / Math.log(1 / b)).toFixed(3)}`;
		} else {
			x = xs(2 * b);
			y = ys(f2);
			s = `total ${(f1 * f2).toExponential(2)}`;
		}
		dot.setAttribute('cx', String(x));
		dot.setAttribute('cy', String(y));
		dotLab.setAttribute('x', String(Math.min(x + 10, L.x1 - 150)));
		dotLab.setAttribute('y', String(y - 10));
		dotLab.textContent = s;
	};

	button(fig.controls, 'Pause', (bt) => {
		playing = !playing;
		bt.textContent = playing ? 'Pause' : 'Play';
	});
	slider(fig.controls, 'log₁₀(1/h)', { min: 3, max: 30, step: 0.5, value: lh, format: (v) => v.toFixed(1) }, (v) => {
		lh = v;
		draw();
	});
	slider(fig.controls, 'K', { min: 1, max: 20, step: 1, value: K }, (v) => {
		K = v;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
	animate(0);
	whenVisible(fig.root, (_, dt) => animate(dt));
}

// E(0, 2b) / ∫₁² E(T, b) dT for the supersolution of Remark 6.2 (midpoint rule)
function remarkRatio(b: number): number {
	const { E } = remarkE(b);
	let I = 0;
	const M = 64;
	for (let k = 0; k < M; k++) I += E(1 + (k + 0.5) / M, b) / M;
	return E(0, 2 * b) / I;
}
