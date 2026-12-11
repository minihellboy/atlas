import { el, view } from '../overview/thumbs/svg';
import { orbitPoint, spherePoint, type V4 } from './sphere3';
import { ink } from './study';

// The orbits of the circle action λ·(z, w) = (λᵖz, λ^q w) on S³ ⊂ ℂ², drawn in
// stereographic projection: the Hopf fibration for p = q = 1, and for coprime
// p, q the Seifert fibration with exceptional fibres of multiplicity p (the
// circle w = 0) and q (the axis z = 0). Shared by the S⁶ and Hopf surface pages.

export interface OrbitView {
	cx: number;
	cy: number;
	scale: number;
	yaw: number;
	clip: [x: number, y: number, width: number, height: number];
	id: string; // unique per figure, for the clip path
}

const KNOTS = [ink.gold, ink.red, '#b48cf2', ink.text, '#e89bd0'];

export function drawWeightedOrbits(g: SVGGElement, p: number, q: number, eta: number, count: number, v: OrbitView): void {
	g.replaceChildren();
	el('clipPath', { id: v.id }, g).appendChild(el('rect', { x: v.clip[0], y: v.clip[1], width: v.clip[2], height: v.clip[3] }));
	g.setAttribute('clip-path', `url(#${v.id})`);
	const out = [0, 0, 0];
	// stereographic projection from (0, 0, 0, 1); points too near the pole are dropped
	const project = (x: V4): [number, number, number] | null => {
		if (1 - x[3] < 0.16) return null;
		const k = 1 / (1 - x[3]);
		view(k * x[0], k * x[2], k * x[1], v.yaw, 0.42, out);
		return [v.cx + v.scale * out[0], v.cy - v.scale * out[1], out[2]];
	};
	// a curve as two paths, the half behind the picture plane drawn fainter
	const curve = (points: ([number, number, number] | null)[], color: string, width: number): void => {
		let front = '', back = '';
		for (let i = 0; i + 1 < points.length; i++) {
			const a = points[i], b = points[i + 1];
			if (!a || !b) continue;
			const seg = `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
			if (a[2] + b[2] > 0) front += seg;
			else back += seg;
		}
		el('path', { d: back, fill: 'none', stroke: color, 'stroke-width': width * 0.7, opacity: 0.35, 'stroke-linecap': 'round' }, g);
		el('path', { d: front, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
	};
	const N = 420;
	const steps = Array.from({ length: N + 1 }, (_, i) => (2 * Math.PI * i) / N);
	curve(steps.map((s) => project(spherePoint(Math.PI / 2, 0, s))), ink.green, 3.2); // z = 0
	for (let k = 0; k < 10; k++) curve(steps.map((s) => project(spherePoint(eta, (2 * Math.PI * k) / 10, s))), '#3a3a4a', 1); // the torus |z| = cos η
	for (let k = 0; k < count; k++) {
		const beta0 = (2 * Math.PI * k) / (p * count);
		curve(steps.map((s) => project(orbitPoint(p, q, eta, beta0, s))), KNOTS[k % KNOTS.length], 2.3);
	}
	curve(steps.map((s) => project(spherePoint(0, s, 0))), ink.blue, 3.2); // w = 0
}
