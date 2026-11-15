import { el, text } from '../../overview/thumbs/svg';
import { button, readout, slider, wideHost } from '../../deep/figure';
import { ink, studyFigure } from '../../deep/study';
import { tex } from '../../tex';

const W = 1100, H = 440;

// Orthographic view of a point of the unit sphere, tilted so the north pole sits above the centre
const TILT = 0.38;
const view = (x: number, y: number, z: number): [number, number, number] => [x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)];

// Figure 1: sliding a loop off a sphere. The picture is one dimension down,
// S² standing in for S³: north pole = 1, south pole = −1.
export function loopFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'A loop slides off a sphere; a path between two points does not',
		`The sphere stands in for ${tex`S^3`}, one dimension down: the north pole is ${tex`q = 1`} and the south pole ${tex`q = -1`}. A belt twisted by 720° is the whole great circle through both poles (gold), a closed loop starting and ending at ${tex`1`}. Tilting its plane about the tangent at the north pole gives smaller and smaller circles, all still passing through ${tex`1`}, until the loop has shrunk to that point. Every intermediate circle is a position of the belt, and the far end's orientation, the endpoint of the loop, never moves. A belt twisted by 360° is half a great circle, from ${tex`1`} to ${tex`-1`} (red). Swinging it around changes which half circle it is. Its ends are pinned to two different points, so its length can never drop below half the circumference.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A loop through the north pole shrinking, and a meridian that cannot' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let alpha = 0.5, turns = 2;

	function draw(): void {
		g.replaceChildren();
		const CX = 300, CY = 222, R = 180;
		const P = (v: [number, number, number]): [number, number, number] => {
			const p = view(...v);
			return [CX + R * p[0], CY - R * p[1], p[2]];
		};
		el('circle', { cx: CX, cy: CY, r: R, fill: '#14141c', stroke: '#3a3a4a', 'stroke-width': 1.4 }, g);
		const curve = (pts: [number, number, number][], color: string, width: number): void => {
			let front = '', back = '';
			for (let i = 0; i + 1 < pts.length; i++) {
				const a = P(pts[i]), b = P(pts[i + 1]);
				const seg = `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
				if (a[2] + b[2] >= 0) front += seg;
				else back += seg;
			}
			el('path', { d: back, fill: 'none', stroke: color, 'stroke-width': width * 0.7, opacity: 0.3 }, g);
			el('path', { d: front, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
		};
		// equator, for orientation
		curve(Array.from({ length: 97 }, (_, i) => [Math.cos((2 * Math.PI * i) / 96), 0, Math.sin((2 * Math.PI * i) / 96)] as [number, number, number]), '#2c2c38', 1);
		const tilt = (alpha * Math.PI) / 2;
		let length: number;
		if (turns === 2) {
			for (const [t, color, width] of [[0, '#4a4a5c', 1.2], [tilt, ink.gold, 3]] as [number, string, number][]) {
				// the plane through N = (0, 1, 0) tilted by t about the tangent direction x meets the sphere in a
				// circle of radius cos t with centre (0, sin²t, sin t cos t); v points from the centre to N
				const r = Math.cos(t), c: [number, number, number] = [0, Math.sin(t) ** 2, Math.sin(t) * Math.cos(t)];
				const vdir: [number, number, number] = [0, Math.cos(t), -Math.sin(t)];
				curve(Array.from({ length: 121 }, (_, i) => {
					const a = (2 * Math.PI * i) / 120;
					return [r * Math.sin(a), c[1] + r * Math.cos(a) * vdir[1], c[2] + r * Math.cos(a) * vdir[2]] as [number, number, number];
				}), color, width);
			}
			length = 2 * Math.PI * Math.cos(tilt);
		} else {
			// meridians from N to S, swung about the vertical axis
			for (const [t, color, width] of [[0, '#4a4a5c', 1.2], [alpha * 2 * Math.PI, ink.red, 3]] as [number, string, number][])
				curve(Array.from({ length: 61 }, (_, i) => {
					const a = (Math.PI * i) / 60;
					return [Math.sin(a) * Math.cos(t), Math.cos(a), Math.sin(a) * Math.sin(t)] as [number, number, number];
				}), color, width);
			length = Math.PI;
		}
		const n = P([0, 1, 0]), s = P([0, -1, 0]);
		el('circle', { cx: n[0], cy: n[1], r: 6, fill: ink.blue }, g);
		el('circle', { cx: s[0], cy: s[1], r: 6, fill: ink.muted, opacity: 0.7 }, g);
		text(g, n[0] + 12, n[1] - 8, 'q = 1', { 'font-size': 14, fill: ink.blue });
		text(g, s[0] + 12, s[1] + 18, 'q = −1', { 'font-size': 14, fill: ink.muted });
		const lines: [string, string, number][] = turns === 2
			? [['twist 720°: a closed loop at 1', ink.gold, 16], [`plane tilted by ${(alpha * 90).toFixed(0)}°`, ink.text, 14], [`length of the loop: ${length.toFixed(3)}`, ink.text, 14], [`= 2π·cos ${(alpha * 90).toFixed(0)}°`, ink.muted, 14], ['F(1) = +1 throughout', ink.green, 14], [alpha > 0.995 ? 'shrunk to a point: the belt is flat' : 'still passing through 1', alpha > 0.995 ? ink.green : ink.muted, 14]]
			: [['twist 360°: a path from 1 to −1', ink.red, 16], [`swung by ${(alpha * 360).toFixed(0)}° about the axis`, ink.text, 14], [`length of the path: ${length.toFixed(3)} = π`, ink.text, 14], ['never shorter: its ends are antipodes', ink.muted, 14], ['F(1) = −1 throughout', ink.red, 14], ['the twist can be moved, not removed', ink.red, 14]];
		lines.forEach(([str, c, f], k) => text(g, 600, 110 + k * 38, str, { 'font-size': f, fill: c }));
		out.textContent = turns === 2 ? 'π₁(S³) = 0: every loop shrinks. The belt with two turns is such a loop.' : 'The two ends are different points of S³ over the same rotation: this is the nontrivial element of π₁(SO(3)) = ℤ/2.';
	}
	const b2 = button(fig.controls, '720°', () => { turns = 2; paint(); });
	const b1 = button(fig.controls, '360°', () => { turns = 1; paint(); });
	const paint = (): void => {
		b2.classList.toggle('on', turns === 2);
		b1.classList.toggle('on', turns === 1);
		draw();
	};
	slider(fig.controls, 'deform', { min: 0, max: 1, step: 0.005, value: alpha, format: (v) => `${(v * 100).toFixed(0)}%` }, (v) => {
		alpha = v;
		draw();
	});
	paint();
}

// Figure 2: the sign a spinor picks up, and the interference pattern that shows it
export function spinorFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'The sign is measurable: 720° in an interferometer',
		`A particle of spin ½ has a two-component state, and a rotation by ${tex`\theta`} acts on it through the unit quaternion, not through the rotation: the state is multiplied by ${tex`\cos\tfrac\theta2 \mp i\sin\tfrac\theta2`}. After a full turn it is multiplied by ${tex`-1`}. On one particle alone an overall sign cannot be seen. Split a beam in two, rotate the spins in one arm only, and recombine: the two halves now add as ${tex`1 + e^{-i\theta/2}`}, and the intensity of the recombined beam is ${tex`\cos^2(\theta/4)`}. The white curve is that intensity; the dashed one is what a state returning to itself after 360° would give. The measured pattern has period 720° (neutron interferometry, 1975).`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Interference intensity against rotation angle' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let theta = 360;

	function draw(): void {
		g.replaceChildren();
		const X0 = 80, X1 = 1040, Y0 = 340, HH = 250, MAX = 1440;
		el('rect', { x: X0, y: Y0 - HH, width: X1 - X0, height: HH, fill: '#12121a', stroke: '#2c2c38' }, g);
		const X = (t: number): number => X0 + ((X1 - X0) * t) / MAX;
		const plot = (f: (t: number) => number, color: string, width: number, dash = 'none'): void => {
			let d = '';
			for (let i = 0; i <= 480; i++) {
				const t = (MAX * i) / 480;
				d += `${i ? 'L' : 'M'}${X(t).toFixed(1)},${(Y0 - HH * f(t)).toFixed(1)}`;
			}
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-dasharray': dash }, g);
		};
		plot((t) => Math.cos((t * Math.PI) / 360) ** 2, '#6a6a7a', 1.6, '5 5');
		plot((t) => Math.cos((t * Math.PI) / 720) ** 2, '#e4e4ee', 2.6);
		for (let t = 0; t <= MAX; t += 360) {
			el('line', { x1: X(t), y1: Y0, x2: X(t), y2: Y0 - HH, stroke: '#30303d', 'stroke-dasharray': '3 5' }, g);
			text(g, X(t), Y0 + 20, `${t}°`, { 'font-size': 13, 'text-anchor': 'middle' });
		}
		const y = Math.cos((theta * Math.PI) / 720) ** 2;
		el('line', { x1: X(theta), y1: Y0, x2: X(theta), y2: Y0 - HH, stroke: ink.gold, 'stroke-width': 1.5 }, g);
		el('circle', { cx: X(theta), cy: Y0 - HH * y, r: 6, fill: ink.gold }, g);
		text(g, X0, Y0 - HH - 12, 'intensity of the recombined beam', { 'font-size': 14, fill: ink.text });
		text(g, (X0 + X1) / 2, Y0 + 44, 'rotation θ of the spin in one arm', { 'font-size': 13, 'text-anchor': 'middle' });
		text(g, X1 - 250, Y0 - HH + 22, '— spin ½: cos²(θ/4)', { 'font-size': 13, fill: '#e4e4ee' });
		text(g, X1 - 250, Y0 - HH + 44, '- - if 360° were the identity', { 'font-size': 13, fill: '#8a8a9a' });
		const c = Math.cos((theta * Math.PI) / 360), s = Math.sin((theta * Math.PI) / 360);
		out.textContent = `θ = ${theta}°   ·   quaternion cos(θ/2) + n sin(θ/2) = ${c.toFixed(3)} ${s < 0 ? '−' : '+'} ${Math.abs(s).toFixed(3)} n   ·   intensity ${y.toFixed(3)}${theta % 720 === 360 ? '   ·   the two halves cancel: the rotated half carries the factor −1' : theta % 720 === 0 ? '   ·   back in phase' : ''}`;
	}
	slider(fig.controls, 'rotation θ', { min: 0, max: 1440, step: 10, value: theta, format: (v) => `${v}°` }, (v) => {
		theta = v;
		draw();
	});
	draw();
}
