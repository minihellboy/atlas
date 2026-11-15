import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../../deep/figure';
import { ink, studyFigure } from '../../../deep/study';
import { tex } from '../../../tex';
import { nlerpAngle } from '../math';

const W = 1100, H = 470;

// Figure 1: the plane through q₀ and q₁. Lerp walks the chord, nlerp is its
// shadow on the circle, slerp walks the arc.
export function chordFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'The chord and the arc',
		`Two unit quaternions and the origin span a plane, and it cuts the 3-sphere in a great circle. Everything the three methods do happens in this plane. <b>Lerp</b> (red) takes equal steps along the straight chord, inside the sphere. <b>Nlerp</b> (gold) pushes each of those points out to the circle along a ray. <b>Slerp</b> (green ticks) takes equal steps along the arc itself. The rays from equal chord steps are crowded near the ends and spread in the middle, so nlerp moves slowest at the ends and fastest half way. The graph on the right is the fraction of the turn completed against ${tex`t`}; slerp is the diagonal. The rotation of space is by twice the angle between the quaternions, which is why the slider stops at 180°.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Lerp, nlerp and slerp in the plane of two quaternions' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let theta = (150 * Math.PI) / 180, steps = 8;

	function draw(): void {
		g.replaceChildren();
		const omega = theta / 2; // angle on S³
		const CX = 120, CY = 400, R = 330;
		const P = (r: number, a: number): [number, number] => [CX + r * R * Math.cos(a), CY - r * R * Math.sin(a)];
		// the quarter circle, and the arc actually used
		let d = '';
		for (let i = 0; i <= 60; i++) d += `${i ? 'L' : 'M'}${P(1, (Math.PI / 2) * (i / 60)).map((v) => v.toFixed(1)).join(',')}`;
		el('path', { d, fill: 'none', stroke: '#3a3a4a', 'stroke-width': 1.5 }, g);
		d = '';
		for (let i = 0; i <= 60; i++) d += `${i ? 'L' : 'M'}${P(1, omega * (i / 60)).map((v) => v.toFixed(1)).join(',')}`;
		el('path', { d, fill: 'none', stroke: ink.green, 'stroke-width': 3 }, g);
		const a = P(1, 0), b = P(1, omega);
		el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: ink.red, 'stroke-width': 2 }, g);
		for (let k = 0; k <= steps; k++) {
			const t = k / steps;
			const cx = 1 - t + t * Math.cos(omega), cy = t * Math.sin(omega); // lerp point
			const len = Math.hypot(cx, cy), ang = nlerpAngle(omega, t);
			const c = P(len, ang), n = P(1, ang), s1 = P(1.035, omega * t), s2 = P(1.075, omega * t);
			el('line', { x1: CX, y1: CY, x2: n[0], y2: n[1], stroke: '#30303d', 'stroke-width': 1 }, g);
			el('line', { x1: s1[0], y1: s1[1], x2: s2[0], y2: s2[1], stroke: ink.green, 'stroke-width': 2.4 }, g);
			el('circle', { cx: c[0], cy: c[1], r: 4, fill: ink.red }, g);
			el('circle', { cx: n[0], cy: n[1], r: 4.5, fill: ink.gold }, g);
		}
		el('circle', { cx: CX, cy: CY, r: 3, fill: ink.muted }, g);
		text(g, CX - 8, CY + 18, '0', { 'font-size': 13 });
		text(g, a[0] - 4, a[1] + 24, 'q₀', { 'font-size': 15, fill: ink.blue });
		text(g, b[0] + 10, b[1] - 6, 'q₁', { 'font-size': 15, fill: ink.gold });
		text(g, 30, 28, `angle between q₀ and q₁ on S³: ${((omega * 180) / Math.PI).toFixed(0)}°  (rotation by ${((theta * 180) / Math.PI).toFixed(0)}°)`, { 'font-size': 14, fill: ink.text });

		// graph: fraction of the turn against t
		const GX = 650, GY = 400, GS = 330;
		el('rect', { x: GX, y: GY - GS, width: GS, height: GS, fill: '#12121a', stroke: '#2c2c38' }, g);
		el('line', { x1: GX, y1: GY, x2: GX + GS, y2: GY - GS, stroke: ink.green, 'stroke-width': 2 }, g);
		d = '';
		for (let i = 0; i <= 100; i++) d += `${i ? 'L' : 'M'}${(GX + (GS * i) / 100).toFixed(1)},${(GY - (GS * nlerpAngle(omega, i / 100)) / omega).toFixed(1)}`;
		el('path', { d, fill: 'none', stroke: ink.gold, 'stroke-width': 2.4 }, g);
		text(g, GX + GS / 2, GY + 24, 't', { 'font-size': 14, 'text-anchor': 'middle' });
		text(g, GX, GY - GS - 10, 'fraction of the turn completed', { 'font-size': 13, fill: ink.text });
		text(g, GX + GS + 12, GY - GS + 14, '— slerp', { 'font-size': 13, fill: ink.green });
		text(g, GX + GS + 12, GY - GS + 36, '— nlerp', { 'font-size': 13, fill: ink.gold });
		text(g, GX + GS + 12, GY - GS + 58, '● lerp', { 'font-size': 13, fill: ink.red });

		let worst = 0;
		for (let i = 0; i <= 400; i++) worst = Math.max(worst, Math.abs(nlerpAngle(omega, i / 400) - (omega * i) / 400));
		out.textContent = `shortest lerp: |q(½)| = cos(Ω/2) = ${Math.cos(omega / 2).toFixed(4)}   ·   nlerp speed, middle ÷ ends = 1/cos²(Ω/2) = ${(1 / Math.cos(omega / 2) ** 2).toFixed(3)}   ·   largest nlerp timing error: ${(((2 * worst) * 180) / Math.PI).toFixed(2)}° of rotation`;
	}
	slider(fig.controls, 'rotation between the poses', { min: 5, max: 180, step: 1, value: 150, format: (v) => `${v}°` }, (v) => {
		theta = (v * Math.PI) / 180;
		draw();
	});
	slider(fig.controls, 'steps', { min: 2, max: 16, step: 1, value: steps }, (v) => {
		steps = v;
		draw();
	});
	draw();
}
