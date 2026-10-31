import { el, text, view } from '../../../overview/thumbs/svg';
import { slider } from '../../figure';
import { ink, panel, playback, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { matDiff, qexp, qneg, quatFromRot3, rot3, type Vec } from '../math';
import { deg, fmt, matHtml, quatStr, resHtml } from './util';

const AXES: [string, Vec][] = [
	['n = k', [0, 0, 1]],
	['n = (i + j + k)/√3', [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)]],
	['n = 0.6 i + 0.8 j', [0.6, 0.8, 0]],
];

// Figure 1: the double cover S³ → SO(3). One rotation angle φ, the quaternion
// q = cos(φ/2) + sin(φ/2) n moving on a great circle of S³, the rotated cube,
// and the obstruction: the loop of rotations 0 → 360° lifts to a path from 1
// to −1, and any formula choosing one of ±q from the matrix must jump.
export function coverFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'One rotation, two quaternions',
		`Drag ${tex`\varphi`} from 0 to 720°. Left: the cube rotated by ${tex`v \mapsto q v \bar q`} with ${tex`q = \cos\frac{\varphi}{2} + \sin\frac{\varphi}{2}\,\mathbf{n}`}; the dashed line is the axis ${tex`\mathbf{n}`}. Right: ${tex`q`} (gold) and ${tex`-q`} (blue) on the great circle of ${tex`S^3`} through ${tex`1`} and ${tex`\mathbf{n}`}. Both give the same matrix, and the readout checks it. Following the rotations continuously from the identity, ${tex`q`} travels half as fast as the cube turns. At 360° the cube is back where it started but ${tex`q = -1`}: the loop of rotations lifts to a path that does not close. That is the non-trivial loop in ${tex`\mathrm{SO}(3)`}, the one the belt trick shows. At 720° the lift closes. The plot below shows the obstruction from the other side. The standard formula for a quaternion from a rotation matrix (Shepperd's, used in graphics engines) must choose a sign, and on this loop its choice (red) jumps. Every such formula has to jump somewhere, because no continuous map ${tex`\mathrm{SO}(3) \to S^3`} undoes the cover.`,
	);
	fig.body.classList.add('study-grid');
	const left = panel(fig.body, 'The rotation of space');
	const right = panel(fig.body, 'Where q is on S³');
	const bottom = panel(fig.body, 'The real part of q along the loop');
	const info = panel(fig.body, 'Checks');
	const cube = el('svg', { viewBox: '0 0 420 320', role: 'img', 'aria-label': 'rotated cube' }, left);
	const circ = el('svg', { viewBox: '0 0 420 320', role: 'img', 'aria-label': 'q on a great circle of S³' }, right);
	const plot = el('svg', { viewBox: '0 0 460 230', role: 'img', 'aria-label': 'real part of the lift and of the formula' }, bottom);
	const out = document.createElement('div');
	out.className = 'spin-readout';
	info.appendChild(out);

	let phi = 0;
	let axis = AXES[0][1];

	// --- cube ---
	const V = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
	const FACES: [number[], string][] = [
		[[1, 3, 7, 5], ink.gold], // +z
		[[0, 4, 6, 2], '#7a6328'], // −z
		[[2, 6, 7, 3], ink.green], // +y
		[[0, 1, 5, 4], '#2f6b56'], // −y
		[[4, 5, 7, 6], ink.blue], // +x
		[[0, 2, 3, 1], '#365a7d'], // −x
	];
	const cubeG = el('g', {}, cube);
	const P = (p: Vec, out3: number[]): number[] => view(p[0], p[2], p[1], 0.65, 0.42, out3);
	const S = 72, cx = 210, cy = 165;

	// --- circle ---
	const ccx = 210, ccy = 160, R = 115;
	el('circle', { cx: ccx, cy: ccy, r: R, fill: 'none', stroke: '#3a3a4c', 'stroke-width': 2 }, circ);
	el('line', { x1: ccx - R - 20, y1: ccy, x2: ccx + R + 20, y2: ccy, stroke: '#2a2a36' }, circ);
	el('line', { x1: ccx, y1: ccy - R - 20, x2: ccx, y2: ccy + R + 20, stroke: '#2a2a36' }, circ);
	text(circ, ccx + R + 6, ccy + 22, '1', { 'font-size': 14, fill: ink.text });
	text(circ, ccx - R - 20, ccy + 22, '−1', { 'font-size': 14, fill: ink.text });
	text(circ, ccx + 6, ccy - R - 6, 'n', { 'font-size': 14, fill: ink.text });
	text(circ, ccx + 6, ccy + R + 16, '−n', { 'font-size': 14, fill: ink.text });
	const trail = el('path', { fill: 'none', stroke: ink.gold, 'stroke-width': 3, 'stroke-opacity': 0.45 }, circ);
	const dq = el('circle', { r: 8, fill: ink.gold }, circ);
	const dmq = el('circle', { r: 8, fill: 'none', stroke: ink.blue, 'stroke-width': 2.5 }, circ);
	const lq = text(circ, 0, 0, 'q', { 'font-size': 15, fill: ink.gold });
	const lmq = text(circ, 0, 0, '−q', { 'font-size': 15, fill: ink.blue });
	const angleLabel = text(circ, 12, 22, '', { 'font-size': 13, fill: ink.muted });

	// --- plot ---
	const X0 = 44, X1 = 446, Y0 = 20, Y1 = 196;
	const px = (f: number): number => X0 + ((X1 - X0) * f) / (4 * Math.PI);
	const py = (w: number): number => (Y0 + Y1) / 2 - ((Y1 - Y0) / 2) * w;
	const plotStatic = el('g', {}, plot);
	const plotDyn = el('g', {}, plot);

	function drawPlot(): void {
		plotStatic.replaceChildren();
		for (const w of [-1, 0, 1]) {
			el('line', { x1: X0, y1: py(w), x2: X1, y2: py(w), stroke: w ? '#22222c' : '#33333f' }, plotStatic);
			text(plotStatic, X0 - 8, py(w) + 4, w === 0 ? '0' : w > 0 ? '1' : '−1', { 'font-size': 11, 'text-anchor': 'end' });
		}
		for (const d of [0, 180, 360, 540, 720]) {
			const x = px((d * Math.PI) / 180);
			el('line', { x1: x, y1: Y0, x2: x, y2: Y1, stroke: d === 360 ? '#4a4a5a' : '#22222c', 'stroke-dasharray': d === 360 ? '4 3' : '' }, plotStatic);
			text(plotStatic, x, Y1 + 16, `${d}°`, { 'font-size': 11, 'text-anchor': 'middle' });
		}
		let lift = '', formula = '';
		let prev: number | null = null;
		for (let s = 0; s <= 360; s++) {
			const f = (s / 360) * 4 * Math.PI;
			lift += `${s ? 'L' : 'M'}${px(f).toFixed(1)} ${py(Math.cos(f / 2)).toFixed(1)}`;
			const w = quatFromRot3(rot3(qexp(f / 2, axis)))[0];
			formula += `${prev === null || Math.abs(w - prev) > 0.3 ? 'M' : 'L'}${px(f).toFixed(1)} ${py(w).toFixed(1)}`;
			prev = w;
		}
		el('path', { d: lift, fill: 'none', stroke: ink.gold, 'stroke-width': 2.5 }, plotStatic);
		el('path', { d: formula, fill: 'none', stroke: ink.red, 'stroke-width': 1.6, 'stroke-dasharray': '5 3' }, plotStatic);
		text(plotStatic, X0 + 6, Y0 + 12, 'continuous lift', { 'font-size': 11, fill: ink.gold });
		text(plotStatic, X0 + 6, Y0 + 26, 'Shepperd’s formula', { 'font-size': 11, fill: ink.red });
	}

	function draw(): void {
		const q = qexp(phi / 2, axis);
		const Rm = rot3(q);
		// cube
		cubeG.replaceChildren();
		const pts = V.map((v) => P([Rm[0][0] * v[0] + Rm[0][1] * v[1] + Rm[0][2] * v[2], Rm[1][0] * v[0] + Rm[1][1] * v[1] + Rm[1][2] * v[2], Rm[2][0] * v[0] + Rm[2][1] * v[1] + Rm[2][2] * v[2]], [0, 0, 0]));
		const ghost = V.map((v) => P(v, [0, 0, 0]));
		for (const [f] of FACES)
			el('path', { d: `M${f.map((i) => `${(cx + S * ghost[i][0]).toFixed(1)} ${(cy - S * ghost[i][1]).toFixed(1)}`).join('L')}Z`, fill: 'none', stroke: '#2c2c3a', 'stroke-dasharray': '3 3' }, cubeG);
		const a1 = P(axis.map((t) => 2.1 * t), [0, 0, 0]), a2 = P(axis.map((t) => -2.1 * t), [0, 0, 0]);
		el('line', { x1: cx + S * a2[0], y1: cy - S * a2[1], x2: cx + S * a1[0], y2: cy - S * a1[1], stroke: ink.muted, 'stroke-dasharray': '6 4' }, cubeG);
		text(cubeG, cx + S * a1[0] + 6, cy - S * a1[1], 'n', { 'font-size': 14, fill: ink.muted });
		const faces = FACES.map(([f, c]) => ({ f, c, z: f.reduce((s, i) => s + pts[i][2], 0) / 4 })).sort((a, b) => a.z - b.z);
		for (const { f, c, z } of faces) {
			if (z < -0.01) continue;
			el('path', { d: `M${f.map((i) => `${(cx + S * pts[i][0]).toFixed(1)} ${(cy - S * pts[i][1]).toFixed(1)}`).join('L')}Z`, fill: c, 'fill-opacity': 0.88, stroke: '#0b0b0f', 'stroke-width': 1.5 }, cubeG);
		}
		text(cubeG, 12, 22, `φ = ${deg(phi, 0)}`, { 'font-size': 14, fill: ink.text });
		// circle
		const t = phi / 2;
		const qx = ccx + R * Math.cos(t), qy = ccy - R * Math.sin(t);
		dq.setAttribute('cx', String(qx));
		dq.setAttribute('cy', String(qy));
		dmq.setAttribute('cx', String(2 * ccx - qx));
		dmq.setAttribute('cy', String(2 * ccy - qy));
		const off = (x: number, y: number): [number, number] => [x + 14 * Math.cos(Math.atan2(-(y - ccy), x - ccx)) - 4, y - 14 * Math.sin(Math.atan2(-(y - ccy), x - ccx)) + 5];
		const [lx, ly] = off(qx, qy), [mx, my] = off(2 * ccx - qx, 2 * ccy - qy);
		lq.setAttribute('x', String(lx));
		lq.setAttribute('y', String(ly));
		lmq.setAttribute('x', String(mx - 6));
		lmq.setAttribute('y', String(my));
		let d = `M${ccx + R} ${ccy}`;
		for (let s = 1; s <= 120; s++) {
			const u = (t * s) / 120;
			d += `L${(ccx + R * Math.cos(u)).toFixed(1)} ${(ccy - R * Math.sin(u)).toFixed(1)}`;
		}
		trail.setAttribute('d', d);
		angleLabel.textContent = `angle of q on S³: φ/2 = ${deg(t, 0)}`;
		// plot marker
		plotDyn.replaceChildren();
		el('line', { x1: px(phi), y1: Y0, x2: px(phi), y2: Y1, stroke: ink.text, 'stroke-opacity': 0.5 }, plotDyn);
		el('circle', { cx: px(phi), cy: py(Math.cos(t)), r: 4.5, fill: ink.gold }, plotDyn);
		const ws = quatFromRot3(Rm);
		el('circle', { cx: px(phi), cy: py(ws[0]), r: 3.5, fill: 'none', stroke: ink.red, 'stroke-width': 2 }, plotDyn);
		// readout
		const same = matDiff(Rm, rot3(qneg(q)));
		const sign = ws[0] * q[0] + ws[1] * q[1] + ws[2] * q[2] + ws[3] * q[3] > 0 ? '+q' : '−q';
		const near = (a: number): boolean => Math.abs(phi - a) < 0.012;
		const status = near(2 * Math.PI)
			? '<b class="bad">φ = 360°: the cube is back, R = 1, but the lift is at q = −1. The loop does not lift to a loop.</b>'
			: near(4 * Math.PI)
				? '<b class="ok">φ = 720°: the lift is back at q = 1. Twice the loop is contractible.</b>'
				: near(0)
					? 'Start: R = 1 and q = 1.'
					: phi < 2 * Math.PI
						? 'The first turn: q moves from 1 towards −1.'
						: 'The second turn: q moves from −1 back to 1.';
		out.innerHTML = `
			<p>q = ${quatStr(q)}</p>
			${matHtml(Rm, { label: 'R(q) = R(−q)', d: 3 })}
			<p>max |R(q) − R(−q)| = ${resHtml(same)}</p>
			<p>Shepperd’s formula returns <b>${sign}</b> here: ${quatStr(ws)}</p>
			<p>trace R = 1 + 2 cos φ = ${fmt(1 + 2 * Math.cos(phi))}</p>
			<p>${status}</p>`;
	}

	const phiInput = slider(fig.controls, 'φ', { min: 0, max: 4 * Math.PI, step: 0.005, value: 0, format: (v) => deg(v, 0) }, (v) => {
		phi = v;
		draw();
	});
	select(fig.controls, 'Axis', AXES.map(([s]) => s), (i) => {
		axis = AXES[i][1];
		drawPlot();
		draw();
	});
	playback(fig.controls, fig.root, (dt) => {
		phi = (phi + dt * 0.9) % (4 * Math.PI);
		phiInput.value = String(phi);
		phiInput.nextElementSibling!.textContent = deg(phi, 0);
		draw();
	});
	// Static state: 360°, the cube back home and the lift at −1
	phi = 2 * Math.PI;
	phiInput.value = String(phi);
	phiInput.nextElementSibling!.textContent = deg(phi, 0);
	drawPlot();
	draw();
}
