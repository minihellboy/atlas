import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider, wideHost } from '../../../deep/figure';
import { ink, studyFigure } from '../../../deep/study';
import { tex } from '../../../tex';

const W = 1100, H = 440;

// Figure 3: the great circle through 1 and q. A rotation by θ is the two
// points at angles θ/2 and θ/2 + 180°; the short way is the nearer one.
export function coverFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Two quaternions for every rotation',
		`Left: the circle of unit quaternions ${tex`\cos\varphi + n\sin\varphi`} for one axis ${tex`n`}. A rotation by ${tex`\theta`} about ${tex`n`} sits at ${tex`\varphi = \theta/2`}, and its negative, the opposite point of the circle, is the same rotation. Starting from ${tex`1`}, the arc to ${tex`q`} has length ${tex`\theta/2`} and turns the object by ${tex`\theta`}; the arc to ${tex`-q`} goes round the other side and turns it by ${tex`360° - \theta`} in the opposite sense. Right: the object after each. They end in the same pose. The <b>short way</b> rule picks the nearer of ${tex`\pm q`}, the one with ${tex`q_0\cdot q \ge 0`}. At exactly 180° the two arcs have the same length and the rule has no preference: a small change in the pose can flip the direction of the whole motion.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The two quaternions of a rotation on a great circle' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let theta = (130 * Math.PI) / 180;

	function draw(): void {
		g.replaceChildren();
		const CX = 250, CY = 232, R = 165, phi = theta / 2;
		// angle φ is measured from the top (q = 1), counterclockwise
		const P = (a: number, r = R): [number, number] => [CX - r * Math.sin(a), CY - r * Math.cos(a)];
		el('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: '#3a3a4a', 'stroke-width': 1.5 }, g);
		const arc = (from: number, to: number, color: string, r: number): void => {
			let d = '';
			for (let i = 0; i <= 80; i++) d += `${i ? 'L' : 'M'}${P(from + ((to - from) * i) / 80, r).map((v) => v.toFixed(1)).join(',')}`;
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
		};
		const short = phi <= Math.PI / 2;
		arc(0, phi, short ? ink.green : ink.red, R);
		arc(0, phi - Math.PI, short ? ink.red : ink.green, R - 9);
		const one = P(0), q = P(phi), mq = P(phi + Math.PI);
		el('line', { x1: q[0], y1: q[1], x2: mq[0], y2: mq[1], stroke: '#30303d', 'stroke-dasharray': '4 5' }, g);
		for (const [p, label, color] of [[one, '1', ink.blue], [q, 'q', ink.gold], [mq, '−q', ink.gold], [P(Math.PI), '−1', ink.muted]] as [[number, number], string, string][]) {
			el('circle', { cx: p[0], cy: p[1], r: 6, fill: color }, g);
			text(g, p[0] + (p[0] >= CX ? 12 : -12), p[1] + (p[1] > CY ? 20 : -10), label, { 'font-size': 15, fill: color, 'text-anchor': p[0] >= CX ? 'start' : 'end' });
		}
		text(g, 30, 28, 'unit quaternions with axis n', { 'font-size': 14, fill: ink.text });

		// two dials: the object turned by θ, and by θ − 360°
		const dial = (x: number, angle: number, color: string, label: string): void => {
			el('circle', { cx: x, cy: 220, r: 92, fill: '#12121a', stroke: '#2c2c38' }, g);
			let d = '';
			const n = 60;
			for (let i = 0; i <= n; i++) {
				const a = (angle * i) / n;
				d += `${i ? 'L' : 'M'}${(x + 70 * Math.cos(a)).toFixed(1)},${(220 - 70 * Math.sin(a)).toFixed(1)}`;
			}
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': 3 }, g);
			el('line', { x1: x, y1: 220, x2: x + 86, y2: 220, stroke: ink.blue, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, g);
			el('line', { x1: x, y1: 220, x2: x + 86 * Math.cos(angle), y2: 220 - 86 * Math.sin(angle), stroke: ink.gold, 'stroke-width': 3 }, g);
			text(g, x, 345, label, { 'font-size': 13.5, 'text-anchor': 'middle', fill: color });
		};
		const d1 = (theta * 180) / Math.PI, d2 = 360 - d1;
		dial(640, theta, short ? ink.green : ink.red, `to q: turn ${d1.toFixed(0)}°`);
		dial(900, theta - 2 * Math.PI, short ? ink.red : ink.green, `to −q: turn ${d2.toFixed(0)}° the other way`);
		text(g, 548, 80, 'the object, seen along the axis', { 'font-size': 14, fill: ink.text });
		out.textContent = `q = cos ${(d1 / 2).toFixed(1)}° + n sin ${(d1 / 2).toFixed(1)}°   ·   1·q = ${Math.cos(phi).toFixed(3)}, 1·(−q) = ${(-Math.cos(phi)).toFixed(3)}   ·   short way: ${Math.abs(d1 - 180) < 0.5 ? 'a tie' : short ? 'to q' : 'to −q'}`;
	}
	slider(fig.controls, 'rotation θ', { min: 0, max: 360, step: 1, value: 130, format: (v) => `${v}°` }, (v) => {
		theta = (v * Math.PI) / 180;
		draw();
	});
	draw();
}
