import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { splitSvg } from './split';
import { bkmExact, bkmNumeric } from '../math';
import { setRange, setSelected } from '../figure-ui';

const H = 340;

export function bkmFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		`The Euler continuation test: integrate the peak vorticity`,
		`These are prescribed rates, not solutions of Euler or Navier–Stokes. Suppose ${tex`\|\omega(t)\|_\infty = (T-t)^{-\alpha}`}. Left: that growth, on log axes. Right: its running time integral, computed by Simpson's rule (dots) and the closed form (line). For a classical 3D Euler solution, a finite integral permits continuation; ${tex`\alpha<1`} therefore cannot describe its breakdown rate. At ${tex`\alpha=1`} the integral diverges logarithmically, reaching only about 28 at ${tex`T-t=10^{-12}`}. A divergent integral for a prescribed curve is compatible with the criterion; it does not construct a singular solution. The last preset is a dimensional estimate from the illustrative core in Figure 3, not a vorticity theorem about the full construction.`,
	);
	const S = splitSvg(fig.body, H, [[0, 565], [575, 525]]);
	const P = [
		{ x0: 60, x1: 500, title: 'peak vorticity ‖ω(t)‖∞ = (T − t)^(−α)' },
		{ x0: 620, x1: 1080, title: 'BKM integral ∫₀ᵗ ‖ω(s)‖∞ ds' },
	];
	const Y0 = 34, Y1 = 280, LX1 = 12; // x = −log10(T − t) from 0 to 12 (T = 1)
	const LY = [[0, 20], [-0.5, 8]]; // includes α = 1.6 without flattening either curve at the plot edge
	const px = (p: number, lx: number): number => P[p].x0 + (lx / LX1) * (P[p].x1 - P[p].x0);
	const py = (p: number, ly: number): number => Y1 - ((Math.max(LY[p][0], Math.min(LY[p][1], ly)) - LY[p][0]) / (LY[p][1] - LY[p][0])) * (Y1 - Y0);
	P.forEach((panel, p) => {
		text(S[p], panel.x0, 18, panel.title, { 'font-size': 12, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
		const [a, b] = LY[p], step = p ? 1 : 4;
		for (let e = Math.ceil(a); e <= b; e += step) {
			el('line', { x1: panel.x0, x2: panel.x1, y1: py(p, e), y2: py(p, e), stroke: '#1c1c26' }, S[p]);
			text(S[p], panel.x0 - 6, py(p, e) + 3, e === 0 ? '1' : `10^${e}`, { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
		}
		for (let e = 0; e <= LX1; e += 2) {
			el('line', { x1: px(p, e), x2: px(p, e), y1: Y0, y2: Y1, stroke: '#1c1c26' }, S[p]);
			text(S[p], px(p, e), Y1 + 14, e === 0 ? '1' : `10^−${e}`, { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
		}
		text(S[p], panel.x1, Y1 + 30, 'T − t  →  0', { 'font-size': 10, 'text-anchor': 'end', fill: '#8a8a9a' });
	});
	// Faint fan of reference rates
	for (const a of [0.5, 1, 1.5]) {
		el('path', { d: `M${px(0, 0)} ${py(0, 0)}L${px(0, LX1)} ${py(0, a * LX1)}`, stroke: '#2a2a36', fill: 'none' }, S[0]);
		text(S[0], px(0, LX1) + 4, py(0, a * LX1) + 3, `α=${a}`, { 'font-size': 9, fill: '#4a4a5a' });
	}
	const asym = el('line', { stroke: '#5fd3a6', 'stroke-dasharray': '4 4' }, S[1]);
	const asymLabel = text(S[1], 0, 0, '', { 'font-size': 10, fill: '#5fd3a6' });
	const normPath = el('path', { fill: 'none', stroke: '#f07a6e', 'stroke-width': 2.2 }, S[0]);
	const intPath = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 2.2 }, S[1]);
	const dots = el('g', {}, S[1]);
	const verdict = text(S[1], P[1].x0 + 10, Y0 + 14, '', { 'font-size': 13, fill: '#e4e4ee' });

	let alpha = 1;
	function draw(): void {
		let n = '', I = '';
		for (let i = 0; i <= 240; i++) {
			const lx = (i / 240) * LX1, tau = 10 ** -lx;
			n += `${i ? 'L' : 'M'}${px(0, lx).toFixed(1)} ${py(0, alpha * lx).toFixed(1)}`;
			const v = bkmExact(alpha, 1, 1 - tau);
			// Zero and values below the log-axis range have no visible ordinate.
			if (v >= 10 ** LY[1][0]) I += `${I ? 'L' : 'M'}${px(1, lx).toFixed(1)} ${py(1, Math.log10(v)).toFixed(1)}`;
		}
		normPath.setAttribute('d', n);
		intPath.setAttribute('d', I);
		dots.replaceChildren();
		for (let k = 1; k <= LX1; k++) {
			const v = bkmNumeric(alpha, 1, 1 - 10 ** -k);
			el('circle', { cx: px(1, k), cy: py(1, Math.log10(v)), r: 3.5, fill: '#0b0b0f', stroke: '#f2c14e', 'stroke-width': 1.5 }, dots);
		}
		if (alpha < 1) {
			const lim = 1 / (1 - alpha);
			asym.setAttribute('x1', String(P[1].x0));
			asym.setAttribute('x2', String(P[1].x1));
			asym.setAttribute('y1', String(py(1, Math.log10(lim))));
			asym.setAttribute('y2', String(py(1, Math.log10(lim))));
			asym.setAttribute('stroke-opacity', '1');
			asymLabel.setAttribute('x', String(P[1].x1 - 4));
			asymLabel.setAttribute('y', String(py(1, Math.log10(lim)) - 6));
			asymLabel.setAttribute('text-anchor', 'end');
			asymLabel.textContent = `limit 1/(1 − α) = ${lim.toPrecision(4)}`;
			verdict.textContent = 'finite integral: excludes Euler breakdown';
			verdict.setAttribute('fill', '#5fd3a6');
		} else {
			asym.setAttribute('stroke-opacity', '0');
			asymLabel.textContent = '';
			verdict.textContent = alpha === 1 ? 'diverges logarithmically; no solution constructed' : 'diverges; no solution constructed';
			verdict.setAttribute('fill', '#f07a6e');
		}
		const e = bkmExact(alpha, 1, 1 - 1e-12), s = bkmNumeric(alpha, 1, 1 - 1e-12);
		out.textContent = `α = ${alpha.toFixed(3)} · at T − t = 10⁻¹²: Simpson ${s.toPrecision(8)}, closed form ${e.toPrecision(8)}`;
	}

	const input = slider(fig.controls, 'Growth exponent α', { min: 0.3, max: 1.6, step: 0.001, value: alpha, format: (v) => v.toFixed(3) }, (v) => {
		alpha = v;
		updatePresets();
		draw();
	});
	const set = (v: number): void => {
		alpha = v;
		setRange(input, v, v.toFixed(3));
		updatePresets();
		draw();
	};
	const presets = [
		[0.5, 'α = 0.5: integrable'],
		[1, 'α = 1: logarithmic threshold'],
		[1.009, 'α = 1.009: illustrative core estimate'],
	] as const;
	const presetButtons = presets.map(([v, label]) => button(fig.controls, label, () => set(v)));
	function updatePresets(): void {
		presetButtons.forEach((b, i) => setSelected(b, Math.abs(alpha - presets[i][0]) < 1e-10));
		input.setAttribute('aria-valuetext', alpha.toFixed(3));
	}
	spacer(fig.controls);
	const out = readout(fig.controls);
	updatePresets();
	draw();
}
