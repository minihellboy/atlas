import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../../deep/figure';
import { ink, studyFigure } from '../../../deep/study';
import { tex } from '../../../tex';
import { alignSigns, angularVelocity, type Q, randomUnit, rotate, slerpPath, squadPath } from '../math';

const W = 1100, H = 450;

// Figure 4: several keyframes. Piecewise slerp changes axis abruptly at each
// key; squad rounds the corners.
export function squadFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'More than two poses: corners, and how to round them',
		`Slerp is the straight line between two poses, and a chain of straight lines has corners. Left: the path of the craft's nose through four keyframes, seen from one side. Slerp from key to key (white) arrives at each keyframe turning about one axis and leaves turning about another. Right: the rate of turning. For piecewise slerp it is constant on each leg and <b>jumps</b> at the keys, a visible jerk in an animation. <b>Squad</b> (green), Shoemake's spherical version of a cubic spline, bends the path with two extra control points per leg, ${tex`\mathrm{squad}(t) = \mathrm{slerp}\big(\mathrm{slerp}(q_i, q_{i+1}, t),\ \mathrm{slerp}(s_i, s_{i+1}, t),\ 2t(1-t)\big)`}, chosen so that the angular velocity is continuous through each key.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Piecewise slerp against squad through four keyframes' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let seed = 4;

	function draw(): void {
		g.replaceChildren();
		const keys: Q[] = alignSigns([0, 1, 2, 3].map((k) => randomUnit(seed * 17 + k * 5 + 1)));
		const piecewise = slerpPath(keys), squad = squadPath(keys);
		const span = keys.length - 1, N = 300;
		// nose trail, orthographic view from a fixed direction
		const CX = 250, CY = 232, R = 175;
		const proj = (q: Q): [number, number] => {
			const v = rotate(q, [1, 0, 0]);
			return [CX + R * (0.82 * v[0] - 0.57 * v[2]), CY - R * (v[1] * 0.9 + 0.25 * (0.57 * v[0] + 0.82 * v[2]))];
		};
		el('circle', { cx: CX, cy: CY, r: R * 1.02, fill: '#12121a', stroke: '#2c2c38' }, g);
		const trail = (path: (u: number) => Q, color: string, width: number): void => {
			let d = '';
			for (let i = 0; i <= N; i++) d += `${i ? 'L' : 'M'}${proj(path((span * i) / N)).map((v) => v.toFixed(1)).join(',')}`;
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round' }, g);
		};
		trail(piecewise, '#c8c8d4', 1.8);
		trail(squad, ink.green, 2.6);
		keys.forEach((q, i) => {
			const [x, y] = proj(q);
			el('circle', { cx: x, cy: y, r: 6, fill: ink.gold, stroke: '#0b0b0f', 'stroke-width': 2 }, g);
			text(g, x + 10, y - 8, `q${'₀₁₂₃'[i]}`, { 'font-size': 14, fill: ink.gold });
		});
		text(g, 30, 28, 'path of the nose', { 'font-size': 14, fill: ink.text });

		// rate of turning
		const X0 = 560, X1 = 1060, Y0 = 380, HH = 300;
		const rate = (path: (u: number) => Q): number[] => Array.from({ length: N + 1 }, (_, i) => (Math.hypot(...angularVelocity(path, 0.004 + (span - 0.008) * (i / N), 1e-3)) * 180) / Math.PI);
		const a = rate(piecewise), b = rate(squad);
		const top = Math.max(...a, ...b) * 1.1;
		el('rect', { x: X0, y: Y0 - HH, width: X1 - X0, height: HH, fill: '#12121a', stroke: '#2c2c38' }, g);
		for (let k = 0; k <= span; k++) {
			const x = X0 + ((X1 - X0) * k) / span;
			el('line', { x1: x, y1: Y0, x2: x, y2: Y0 - HH, stroke: '#30303d', 'stroke-dasharray': '3 5' }, g);
			text(g, x, Y0 + 20, `q${'₀₁₂₃'[k]}`, { 'font-size': 13, 'text-anchor': 'middle', fill: ink.gold });
		}
		const curve = (s: number[], color: string, width: number): void => void el('path', { d: s.map((v, i) => `${i ? 'L' : 'M'}${(X0 + ((X1 - X0) * i) / N).toFixed(1)},${(Y0 - (HH * v) / top).toFixed(1)}`).join(''), fill: 'none', stroke: color, 'stroke-width': width }, g);
		curve(a, '#c8c8d4', 1.8);
		curve(b, ink.green, 2.6);
		text(g, X0, Y0 - HH - 12, 'rate of turning |ω|, degrees per leg', { 'font-size': 14, fill: ink.text });
		text(g, X1 - 150, Y0 - HH + 20, '— piecewise slerp', { 'font-size': 13, fill: '#c8c8d4' });
		text(g, X1 - 150, Y0 - HH + 42, '— squad', { 'font-size': 13, fill: ink.green });

		// the change of angular velocity across each interior key
		const kink = (path: (u: number) => Q, k: number): number => {
			const h = 2e-3, p = angularVelocity(path, k - 2 * h, h), q = angularVelocity(path, k + 2 * h, h);
			return (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 180) / Math.PI;
		};
		out.textContent = `jump in angular velocity at q₁, q₂:   piecewise slerp ${kink(piecewise, 1).toFixed(1)}°, ${kink(piecewise, 2).toFixed(1)}° per leg   ·   squad ${kink(squad, 1).toFixed(1)}°, ${kink(squad, 2).toFixed(1)}° per leg`;
	}
	button(fig.controls, 'New keyframes', () => {
		seed += 1;
		draw();
	});
	draw();
}
