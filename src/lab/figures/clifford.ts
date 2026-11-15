import { el, text } from '../../overview/thumbs/svg';
import { button, readout, slider, wideHost } from '../../deep/figure';
import { ink, studyFigure } from '../../deep/study';
import { tex } from '../../tex';

const W = 1100, H = 440;

// Figure 1: two reflections make a rotation by twice the angle between the mirrors
export function mirrorsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Two mirrors make a rotation',
		`Reflecting a vector ${tex`v`} in the line perpendicular to a unit vector ${tex`a`} is ${tex`v \mapsto -a\,v\,a`} in geometric algebra. The white flag is reflected in the first mirror (grey flag, a mirror image), and that in the second (green flag). Two mirror images make an ordinary copy: the green flag is the white one <b>rotated</b>, about the point where the mirrors cross, by twice the angle between them. Doing both reflections at once gives ${tex`v \mapsto (ba)\,v\,(ab)`}, so the rotor is the product ${tex`R = ba = \cos\varphi - B\sin\varphi`} of the two mirror normals. Its angle ${tex`\varphi`} is the angle between the mirrors, half the angle of the rotation: the half angle of quaternions is the angle between two mirrors.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A flag reflected in two mirrors' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let phi = 35, base = 10;

	function draw(): void {
		g.replaceChildren();
		const CX = 330, CY = 240, S = 150;
		const a1 = (base * Math.PI) / 180, a2 = ((base + phi) * Math.PI) / 180;
		const reflect = (p: [number, number], ang: number): [number, number] => {
			// reflect in the line through the origin at angle ang
			const c = Math.cos(2 * ang), s = Math.sin(2 * ang);
			return [c * p[0] + s * p[1], s * p[0] - c * p[1]];
		};
		const P = (p: [number, number]): string => `${(CX + S * p[0]).toFixed(1)},${(CY - S * p[1]).toFixed(1)}`;
		const mirror = (ang: number, color: string, label: string): void => {
			const d: [number, number] = [Math.cos(ang), Math.sin(ang)];
			el('line', { x1: CX - 1.9 * S * d[0], y1: CY + 1.9 * S * d[1], x2: CX + 1.9 * S * d[0], y2: CY - 1.9 * S * d[1], stroke: color, 'stroke-width': 2 }, g);
			text(g, CX + 1.95 * S * d[0], CY - 1.95 * S * d[1], label, { 'font-size': 14, fill: color });
		};
		mirror(a1, ink.blue, 'mirror 1');
		mirror(a2, '#b48cf2', 'mirror 2');
		// an asymmetric flag: pole and pennant
		const flag: [number, number][] = [[1.0, -0.35], [1.0, 0.05], [1.32, -0.05], [1.0, -0.15]];
		const drawFlag = (pts: [number, number][], color: string, opacity: number, dash = 'none'): void => {
			el('path', { d: `M${P(pts[0])}L${P(pts[1])}L${P(pts[2])}L${P(pts[3])}`, fill: color, 'fill-opacity': 0.25 * opacity, stroke: color, 'stroke-width': 2.2, opacity, 'stroke-dasharray': dash, 'stroke-linejoin': 'round' }, g);
			el('circle', { cx: CX + S * pts[0][0], cy: CY - S * pts[0][1], r: 3.5, fill: color, opacity }, g);
		};
		const once = flag.map((p) => reflect(p, a1)), twice = once.map((p) => reflect(p, a2));
		drawFlag(flag, '#e4e4ee', 1);
		drawFlag(once, '#8a8a9a', 0.9, '5 4');
		drawFlag(twice, ink.green, 1);
		// arc from the original to the image
		const r0 = Math.hypot(...flag[0]), s0 = Math.atan2(flag[0][1], flag[0][0]);
		let d = '';
		for (let i = 0; i <= 40; i++) {
			const t = s0 + ((2 * phi * Math.PI) / 180) * (i / 40);
			d += `${i ? 'L' : 'M'}${P([r0 * Math.cos(t), r0 * Math.sin(t)])}`;
		}
		el('path', { d, fill: 'none', stroke: ink.green, 'stroke-width': 1.4, 'stroke-dasharray': '2 5' }, g);
		el('circle', { cx: CX, cy: CY, r: 4, fill: ink.muted }, g);
		// check: the composition against a rotation by 2φ
		const c = Math.cos((2 * phi * Math.PI) / 180), s = Math.sin((2 * phi * Math.PI) / 180);
		const err = Math.max(...flag.map((p, i) => Math.hypot(c * p[0] - s * p[1] - twice[i][0], s * p[0] + c * p[1] - twice[i][1])));
		const lines: [string, string, number][] = [
			[`angle between the mirrors: φ = ${phi}°`, ink.text, 16],
			[`rotation: 2φ = ${2 * phi}°`, ink.green, 16],
			[`R = ba = cos ${phi}° − B sin ${phi}°`, ink.text, 14],
			[`= ${Math.cos((phi * Math.PI) / 180).toFixed(3)} − ${Math.sin((phi * Math.PI) / 180).toFixed(3)} B`, ink.muted, 14],
			[phi === 90 ? 'mirrors at right angles: a half turn, R = −B' : phi === 180 ? 'the same mirror twice: R = −1, no rotation' : '', ink.gold, 14],
		];
		lines.forEach(([str, col, f], k) => text(g, 700, 120 + k * 38, str, { 'font-size': f, fill: col }));
		out.textContent = `${err < 1e-12 ? '✓' : '✗'} reflecting twice equals rotating by 2φ, to ${err.toExponential(1)}   ·   turning both mirrors together changes nothing: only the angle between them matters`;
	}
	slider(fig.controls, 'angle between mirrors φ', { min: 0, max: 180, step: 1, value: phi, format: (v) => `${v}°` }, (v) => {
		phi = v;
		draw();
	});
	slider(fig.controls, 'turn both mirrors', { min: -60, max: 60, step: 1, value: base, format: (v) => `${v}°` }, (v) => {
		base = v;
		draw();
	});
	draw();
}

// Figure 2: accumulated rounding error when composing many rotations, as
// 3 × 3 matrices and as rotors, in single precision
export function driftFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Why rotations are stored as rotors',
		`Compose many small rotations in single precision, once as ${tex`3 \times 3`} matrices and once as rotors (four numbers). Rounding pushes both off the set of true rotations. A matrix has nine entries and six constraints to violate: its columns stop being perpendicular unit vectors, so it starts to shear and scale what it acts on. The gold curve is that error, ${tex`\|R^TR - 1\|`}. A rotor has four entries and one constraint, its length, and whatever its length the map ${tex`v \mapsto R\,v\,\tilde R/|R|^2`} is an exact rotation: the only thing to drift is one number, shown in green, and dividing by it repairs the rotor completely. Repairing a matrix needs a Gram–Schmidt step and a choice of which entries to trust.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Drift of matrices and rotors under repeated multiplication' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let seed = 3;
	const f = Math.fround;

	function draw(): void {
		g.replaceChildren();
		let s = seed * 7919;
		const rnd = (): number => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) * 2 - 1;
		const STEPS = 40000, SAMPLES = 200;
		let M = [1, 0, 0, 0, 1, 0, 0, 0, 1].map(f), q = [1, 0, 0, 0].map(f);
		const matErr: number[] = [], rotErr: number[] = [];
		for (let k = 1; k <= STEPS; k++) {
			// a small rotation about a random axis
			let ax = [rnd(), rnd(), rnd()];
			const n = Math.hypot(...ax) || 1;
			ax = ax.map((x) => x / n);
			const ang = 0.05 + 0.05 * rnd(), c = Math.cos(ang), sn = Math.sin(ang), t = 1 - c;
			const [x, y, z] = ax;
			const R = [t * x * x + c, t * x * y - sn * z, t * x * z + sn * y, t * x * y + sn * z, t * y * y + c, t * y * z - sn * x, t * x * z - sn * y, t * y * z + sn * x, t * z * z + c].map(f);
			const N = new Array<number>(9);
			for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) N[3 * i + j] = f(f(f(R[3 * i] * M[j]) + f(R[3 * i + 1] * M[3 + j])) + f(R[3 * i + 2] * M[6 + j]));
			M = N;
			const h = [Math.cos(ang / 2), x * Math.sin(ang / 2), y * Math.sin(ang / 2), z * Math.sin(ang / 2)].map(f);
			q = [
				f(f(f(h[0] * q[0]) - f(h[1] * q[1])) - f(f(h[2] * q[2]) + f(h[3] * q[3]))),
				f(f(f(h[0] * q[1]) + f(h[1] * q[0])) + f(f(h[2] * q[3]) - f(h[3] * q[2]))),
				f(f(f(h[0] * q[2]) - f(h[1] * q[3])) + f(f(h[2] * q[0]) + f(h[3] * q[1]))),
				f(f(f(h[0] * q[3]) + f(h[1] * q[2])) - f(f(h[2] * q[1]) - f(h[3] * q[0]))),
			];
			if (k % (STEPS / SAMPLES) === 0) {
				let e = 0;
				for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
					const dotp = M[i] * M[j] + M[3 + i] * M[3 + j] + M[6 + i] * M[6 + j];
					e += (dotp - (i === j ? 1 : 0)) ** 2;
				}
				matErr.push(Math.sqrt(e));
				rotErr.push(Math.abs(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3] - 1));
			}
		}
		const X0 = 90, X1 = 760, Y0 = 370, HH = 290;
		el('rect', { x: X0, y: Y0 - HH, width: X1 - X0, height: HH, fill: '#12121a', stroke: '#2c2c38' }, g);
		const LO = -8, HI = -2; // log10 range
		const Y = (v: number): number => Y0 - (HH * (Math.min(HI, Math.max(LO, Math.log10(Math.max(v, 1e-12)))) - LO)) / (HI - LO);
		for (let e = LO; e <= HI; e += 2) {
			el('line', { x1: X0, y1: Y(10 ** e), x2: X1, y2: Y(10 ** e), stroke: '#22222c' }, g);
			text(g, X0 - 8, Y(10 ** e) + 4, `10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`, { 'font-size': 12, 'text-anchor': 'end' });
		}
		const curve = (v: number[], color: string): void => void el('path', { d: v.map((e, i) => `${i ? 'L' : 'M'}${(X0 + ((X1 - X0) * (i + 1)) / SAMPLES).toFixed(1)},${Y(e).toFixed(1)}`).join(''), fill: 'none', stroke: color, 'stroke-width': 2.2 }, g);
		curve(matErr, ink.gold);
		curve(rotErr, ink.green);
		text(g, (X0 + X1) / 2, Y0 + 24, `number of rotations composed, up to ${STEPS.toLocaleString('en')}`, { 'font-size': 13, 'text-anchor': 'middle' });
		text(g, X0, Y0 - HH - 12, 'distance from a true rotation (log scale), single precision', { 'font-size': 14, fill: ink.text });
		const lines: [string, string][] = [
			['— matrix: ‖RᵀR − 1‖', ink.gold], ['   9 numbers, 6 constraints', ink.muted], ['— rotor: | |R|² − 1 |', ink.green], ['   4 numbers, 1 constraint', ink.muted],
			[`after ${STEPS.toLocaleString('en')} steps:`, ink.text], [`matrix ${matErr[SAMPLES - 1].toExponential(1)}`, ink.gold], [`rotor  ${rotErr[SAMPLES - 1].toExponential(1)}`, ink.green],
		];
		lines.forEach(([str, c], k) => text(g, 800, 100 + k * 30, str, { 'font-size': 13.5, fill: c, style: 'white-space:pre' }));
		out.textContent = 'both drift like a random walk in the last bit; the difference is what the error does: a rotor of length 1.00001 still rotates exactly, a matrix that far off does not';
	}
	button(fig.controls, 'New random rotations', () => {
		seed += 1;
		draw();
	});
	draw();
}
