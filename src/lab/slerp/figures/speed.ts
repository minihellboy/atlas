import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../../deep/figure';
import { ink, select, studyFigure } from '../../../deep/study';
import { tex } from '../../../tex';
import { angularVelocity, interpolate, type Method, nearer, PAIRS, rotationAngle } from '../math';

const W = 1100, H = 440;
const COLOR: Record<Method, string> = { slerp: ink.green, nlerp: ink.gold, lerp: ink.red, euler: ink.red };

// Figure 2: how fast, and about which axis, each method turns the object
export function speedFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Angular velocity along the way',
		`The angular velocity ${tex`\omega(t)`} of a moving orientation is a vector: its direction is the axis being turned about at that instant and its length the rate. It is read off the quaternion path by ${tex`\omega = 2\,\dot q\,\bar q`}. Top: the rate ${tex`|\omega(t)|`}. Bottom: the angle between the instantaneous axis and the one fixed axis of the direct rotation. <b>Slerp</b> is constant in both, by construction. <b>Nlerp</b> keeps the axis and varies the rate. <b>Euler</b> interpolation changes both, and near gimbal lock it turns far more than necessary. An animator sees the top graph as uneven easing and the bottom one as a wobble.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Angular speed and axis drift for three interpolation methods' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let pair = 2;

	function draw(): void {
		g.replaceChildren();
		const a = PAIRS[pair].a, b = nearer(a, PAIRS[pair].b);
		const N = 240;
		const methods: Method[] = ['slerp', 'nlerp', 'euler'];
		const data = methods.map((m) => Array.from({ length: N + 1 }, (_, i) => angularVelocity((t) => interpolate(m, a, b, t), 0.002 + 0.996 * (i / N))));
		const ref = data[0][N / 2];
		const refLen = Math.hypot(...ref);
		const speeds = data.map((w) => w.map((v) => Math.hypot(...v)));
		const drift = data.map((w) => w.map((v) => (Math.acos(Math.min(1, Math.max(-1, (v[0] * ref[0] + v[1] * ref[1] + v[2] * ref[2]) / (Math.hypot(...v) * refLen || 1)))) * 180) / Math.PI));
		const X0 = 80, X1 = 800;
		const chart = (y0: number, h: number, series: number[][], top: number, label: string, unit: string): void => {
			el('rect', { x: X0, y: y0 - h, width: X1 - X0, height: h, fill: '#12121a', stroke: '#2c2c38' }, g);
			for (const f of [0, 0.5, 1]) text(g, X0 - 8, y0 - f * h + 4, `${(f * top).toFixed(0)}${unit}`, { 'font-size': 12, 'text-anchor': 'end' });
			series.forEach((s, k) => el('path', { d: s.map((v, i) => `${i ? 'L' : 'M'}${(X0 + ((X1 - X0) * i) / N).toFixed(1)},${(y0 - (h * Math.min(v, top)) / top).toFixed(1)}`).join(''), fill: 'none', stroke: COLOR[methods[k]], 'stroke-width': k === 0 ? 2.6 : 2 }, g));
			text(g, X0, y0 - h - 8, label, { 'font-size': 13, fill: ink.text });
		};
		const topSpeed = Math.max(...speeds.flat()) * 1.08;
		const toDeg = (r: number): number => (r * 180) / Math.PI;
		chart(205, 165, speeds.map((s) => s.map(toDeg)), toDeg(topSpeed), 'rate of turning |ω(t)|, per unit of t', '°');
		chart(400, 140, drift, Math.max(10, Math.max(...drift.flat()) * 1.08), 'angle between the axis now and the direct axis', '°');
		text(g, (X0 + X1) / 2, 426, 't from 0 to 1', { 'font-size': 13, 'text-anchor': 'middle' });
		methods.forEach((m, k) => text(g, 830, 60 + k * 26, `— ${m}`, { 'font-size': 14, fill: COLOR[m] }));
		const lengths = speeds.map((s) => s.reduce((t, v) => t + v, 0) / (N + 1));
		const lines = [
			`direct rotation: ${toDeg(rotationAngle(a, b)).toFixed(1)}°`,
			`total turning, slerp: ${toDeg(lengths[0]).toFixed(1)}°`,
			`total turning, nlerp: ${toDeg(lengths[1]).toFixed(1)}°`,
			`total turning, Euler: ${toDeg(lengths[2]).toFixed(1)}°`,
		];
		lines.forEach((s, k) => text(g, 830, 170 + k * 28, s, { 'font-size': 13, fill: k === 3 && lengths[2] > lengths[0] * 1.05 ? ink.red : ink.text }));
		out.textContent = `${PAIRS[pair].note}   ·   Euler: rate between ${toDeg(Math.min(...speeds[2])).toFixed(0)}° and ${toDeg(Math.max(...speeds[2])).toFixed(0)}° per unit, axis off by up to ${Math.max(...drift[2]).toFixed(0)}°`;
	}
	select(fig.controls, 'poses', PAIRS.map((p) => p.name), (i) => {
		pair = i;
		draw();
	}).selectedIndex = pair;
	draw();
}
