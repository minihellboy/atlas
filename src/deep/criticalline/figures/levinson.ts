import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import { cdiv, csub, meanSpacing, rotatedV, signChangeZeros, V, winding, type Cx } from '../math';
import { axes, dot, frameThrottle, svgIn, vline, whenNear } from '../plot';

// Figure 5: Levinson's device. (a) The curve e^{iϑ(t)} V(1/2 + it) for
// V = ζ + (b/L) ζ': its real part is (1 − bϑ'(t)/L) Z(t), so it crosses the
// imaginary axis exactly at the zeros of ζ on the line. (b) The zeros of
// V = ζ + λζ' followed by continuation from λ = 0 (the zeros of ζ) to λ = b/L.

function newtonV(s: Cx, b: number, L: number): Cx | null {
	let z = s;
	for (let i = 0; i < 30; i++) {
		const f = V(z.re, z.im, b, L);
		const h = 1e-5;
		const fp = V(z.re + h, z.im, b, L), fm = V(z.re - h, z.im, b, L);
		const d = { re: (fp.re - fm.re) / (2 * h), im: (fp.im - fm.im) / (2 * h) };
		const step = cdiv(f, d);
		z = csub(z, step);
		// a diverging step would ask Euler–Maclaurin for ζ at enormous height
		if (!(Math.abs(z.re - s.re) < 1 && Math.abs(z.im - s.im) < 2)) return null;
		if (Math.hypot(step.re, step.im) < 1e-12) return z;
	}
	const f = V(z.re, z.im, b, L);
	return Math.hypot(f.re, f.im) < 1e-8 ? z : null;
}

export function levinsonFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Levinson: zeros of ζ on the line seen through V = ζ + ζ′/L',
		`Left: the curve ${tex`e^{i\vartheta(t)}V(\tfrac12 + it)`} for ${tex`t`} across about twelve mean spacings at the chosen height, with ${tex`V = \zeta + (b/L)\zeta'`} and ${tex`L = \log t`}. Differentiating ${tex`Z(t) = e^{i\vartheta(t)}\zeta(\tfrac12+it)`} gives the identity ${tex`e^{i\vartheta}V = (1 - b\vartheta'/L)\,Z - i(b/L)\,Z'`}, so the curve meets the imaginary axis (dashed) exactly at the zeros of ${tex`Z`}: count the crossings and you have counted zeros on the line. Right: where the zeros of ${tex`\zeta + \lambda\zeta'`} go as ${tex`\lambda`} grows from 0 to ${tex`b/L`}, each followed by Newton's method from a zero of ${tex`\zeta`}. The horizontal axis is ${tex`(\sigma - \tfrac12)L`}. For small ${tex`\lambda`} a zero moves to about ${tex`\rho - \lambda`} (blue line); at ${tex`b = 1`} the zeros of ${tex`V`} go further. Levinson's argument bounds the number of zeros of ${tex`V`} to the right of ${tex`\sigma_0 = \tfrac12 - R/L`} (red line, ${tex`R = 1.3`}); every zero of ${tex`V`} that stays left of ${tex`\tfrac12`} pays for a zero of ${tex`\zeta`} on the line. The readout gives the argument-principle count of zeros of ${tex`V`} with ${tex`\tfrac12 < \sigma < 3`} in the window.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'e^{iϑ}V(½ + it) in the plane');
	const right = panel(grid, 'zeros of ζ + λζ′, λ from 0 to b/L');
	left.querySelector('h3')!.innerHTML = `${tex`e^{i\vartheta}V(\tfrac12 + it)`} in the plane`;
	right.querySelector('h3')!.innerHTML = `zeros of ${tex`\zeta + \lambda\zeta'`}, ${tex`\lambda`} from 0 to ${tex`b/L`}`;
	const svgL = svgIn(left, 420, 420, 'Curve of e^{i theta} V on the critical line');
	const svgR = svgIn(right, 420, 420, 'Zeros of V moving left of the critical line');
	const out = readout(fig.controls);
	let T0 = 1000, b = 1;

	const draw = (): void => {
		const L = Math.log(T0);
		const span = 12 * meanSpacing(T0);
		const T1 = T0 + span;
		const zeros = signChangeZeros(T0, T1);
		// left: the rotated curve
		svgL.replaceChildren();
		const pts: Cx[] = [];
		const n = 400;
		let M = 0;
		for (let i = 0; i <= n; i++) {
			const w = rotatedV(T0 + (span * i) / n, b, L);
			pts.push(w);
			M = Math.max(M, Math.abs(w.re), Math.abs(w.im));
		}
		M = Math.min(M, 8);
		const c = 210, k = 190 / M;
		const P = (z: Cx) => [c + Math.max(-1.05 * M, Math.min(1.05 * M, z.re)) * k, c - Math.max(-1.05 * M, Math.min(1.05 * M, z.im)) * k];
		el('line', { x1: 10, x2: 410, y1: c, y2: c, stroke: ink.line }, svgL);
		el('line', { x1: c, x2: c, y1: 10, y2: 410, stroke: ink.blue, 'stroke-dasharray': '4 4' }, svgL);
		let d = '';
		pts.forEach((z, i) => {
			const [x, y] = P(z);
			d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
		});
		el('path', { d, fill: 'none', stroke: ink.gold, 'stroke-width': 1.3 }, svgL);
		let crossings = 0;
		for (let i = 1; i < pts.length; i++) if (pts[i - 1].re * pts[i].re < 0) {
			crossings++;
			const [x, y] = P(pts[i]);
			el('circle', { cx: x, cy: y, r: 3, fill: '#fff' }, svgL);
		}
		text(svgL, 14, 24, `|w| ≤ ${M.toFixed(1)}`, { 'font-size': 11, fill: ink.muted });

		// right: zero tracks
		svgR.replaceChildren();
		const a = axes(svgR, { l: 50, t: 14, w: 350, h: 370 }, [-3, 1], [T0, T1], { xticks: [-3, -2, -1, 0, 1], yticks: [], xlabel: '(σ − ½)·L' });
		text(a.g, a.box.l - 6, a.Y(T0) + 4, T0.toFixed(0), { 'font-size': 11, fill: ink.muted, 'text-anchor': 'end' });
		text(a.g, a.box.l - 6, a.Y(T1) + 4, T1.toFixed(0), { 'font-size': 11, fill: ink.muted, 'text-anchor': 'end' });
		vline(a, 0, { stroke: ink.text, 'stroke-opacity': 0.5 });
		vline(a, -b, { stroke: ink.blue, 'stroke-dasharray': '4 4' });
		vline(a, -1.3, { stroke: ink.red, 'stroke-dasharray': '2 3' });
		text(a.g, a.X(-1.3) - 4, a.box.t + 12, 'σ₀', { 'font-size': 11, fill: ink.red, 'text-anchor': 'end' });
		let right0 = 0;
		const ends: Cx[] = [];
		for (const g of zeros) {
			let z: Cx | null = { re: 0.5, im: g };
			const path: Cx[] = [z];
			const steps = Math.max(1, Math.ceil(b / 0.25));
			for (let j = 1; j <= steps && z; j++) {
				z = newtonV(z, (b * j) / steps, L);
				if (z) path.push(z);
			}
			let pd = '';
			path.forEach((p, i) => (pd += `${i ? 'L' : 'M'}${a.X((p.re - 0.5) * L).toFixed(1)},${a.Y(p.im).toFixed(1)}`));
			el('path', { d: pd, fill: 'none', stroke: ink.gold, 'stroke-opacity': 0.6 }, a.g);
			dot(a, 0, g, 2.5, '#fff');
			if (z) {
				dot(a, (z.re - 0.5) * L, z.im, 3.5, ink.gold);
				ends.push(z);
				if (z.re > 0.5) right0++;
			}
		}
		const meanShift = ends.length ? ends.reduce((s, z) => s + (z.re - 0.5) * L, 0) / ends.length : 0;
		const wv = winding((s, t) => V(s, t, b, L), { s0: 0.5, s1: 3, t0: T0, t1: T1 }, 0.15);
		out.innerHTML = `t ∈ [${T0.toFixed(0)}, ${T1.toFixed(1)}], L = ${L.toFixed(3)}, b = ${b.toFixed(2)}. Crossings of the imaginary axis: ${crossings}; zeros of Z: ${zeros.length}. Followed zeros of V: mean (β − ½)L = ${meanShift.toFixed(3)}, ${right0} right of the line. Zeros of V in ½ < σ < 3 by the argument principle: <b>${Math.round(wv.turns)}</b>.`;
	};
	slider(fig.controls, 'height', { min: 100, max: 2000, step: 10, value: T0, format: (v) => v.toFixed(0) }, (v) => {
		T0 = v;
		later();
	});
	slider(fig.controls, 'b in Q(x) = 1 − bx', { min: 0, max: 2, step: 0.05, value: b, format: (v) => v.toFixed(2) }, (v) => {
		b = v;
		later();
	});
	const later = frameThrottle(draw);
	fig.controls.appendChild(out);
	whenNear(host, draw);
}
