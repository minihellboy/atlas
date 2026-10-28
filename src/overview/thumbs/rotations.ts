import { createOrbits, seedOrbit, seedPoint, stepOrbit, TWO_PI } from '../../scenes/symplectic/math';
import { createSvg, el, H, hsl, pathD, pingPong, smooth, text, view, W, type Thumb } from './svg';

// --- Slerp -------------------------------------------------------------------

// A point rotated by slerp(qA, qB, t) travels along a great-circle arc of the
// sphere; the globe turns slowly so the arc reads as 3D
export const slerp: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = W / 2, cy = H / 2 + 4, R = 66;

	el('circle', { cx, cy, r: R, fill: '#15151d', stroke: '#2c2c3a' }, svg);
	const grid = el('path', { fill: 'none', stroke: '#2f2f40', 'stroke-width': 0.8 }, svg);
	const axis = el('path', { stroke: '#ffcc00', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, svg);
	const arc = el('path', { fill: 'none', stroke: '#d0d0e0', 'stroke-width': 1.6 }, svg);
	const STEPS = 11;
	const dots = Array.from({ length: STEPS }, (_, i) =>
		el('circle', { r: 2.6, fill: hsl(0.36 - (0.36 * i) / (STEPS - 1), 0.75, 0.6) }, svg)
	);
	const marker = el('circle', { r: 5.5, fill: '#4f8cff', stroke: '#fff', 'stroke-width': 1.2 }, svg);
	text(svg, 10, 16, 'slerp on S²');

	const norm = (v: number[]): number[] => {
		const l = Math.hypot(v[0], v[1], v[2]);
		return [v[0] / l, v[1] / l, v[2] / l];
	};
	const a = norm([-0.6, 0.55, 0.6]);
	const b = norm([0.8, -0.2, 0.55]);
	const omega = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
	const ax = norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
	const slerpPoint = (t: number): number[] => {
		const wa = Math.sin((1 - t) * omega) / Math.sin(omega);
		const wb = Math.sin(t * omega) / Math.sin(omega);
		return [wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2]];
	};

	const v: number[] = [];
	const project = (p: number[], yaw: number): number[] => {
		view(p[0], p[1], p[2], yaw, 0.35, v);
		return [cx + R * v[0], cy - R * v[1], v[2]];
	};

	return (time) => {
		const yaw = time * 0.25;

		// Wireframe: three latitudes and three meridians
		const xy: number[] = [];
		for (const lat of [-0.8, 0, 0.8]) {
			for (let k = 0; k <= 48; k++) {
				const lon = (k / 48) * TWO_PI;
				const [x, y] = project([Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)], yaw);
				xy.push(x, y);
			}
			xy.push(NaN, NaN);
		}
		for (const lon of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
			for (let k = 0; k <= 48; k++) {
				const th = (k / 48) * TWO_PI;
				const [x, y] = project([Math.cos(th) * Math.cos(lon), Math.sin(th), Math.cos(th) * Math.sin(lon)], yaw);
				xy.push(x, y);
			}
			xy.push(NaN, NaN);
		}
		grid.setAttribute('d', pathD(xy));

		const [x0, y0] = project([-ax[0] * 1.25, -ax[1] * 1.25, -ax[2] * 1.25], yaw);
		const [x1, y1] = project([ax[0] * 1.25, ax[1] * 1.25, ax[2] * 1.25], yaw);
		axis.setAttribute('d', `M${x0} ${y0}L${x1} ${y1}`);

		const arcXY: number[] = [];
		for (let k = 0; k <= 40; k++) {
			const [x, y] = project(slerpPoint(k / 40), yaw);
			arcXY.push(x, y);
		}
		arc.setAttribute('d', pathD(arcXY));

		dots.forEach((dot, i) => {
			const [x, y, z] = project(slerpPoint(i / (STEPS - 1)), yaw);
			dot.setAttribute('cx', x.toFixed(1));
			dot.setAttribute('cy', y.toFixed(1));
			dot.setAttribute('opacity', z > 0 ? '1' : '0.35');
		});

		const [mx, my, mz] = project(slerpPoint(smooth(pingPong(time, 4))), yaw);
		marker.setAttribute('cx', mx.toFixed(1));
		marker.setAttribute('cy', my.toFixed(1));
		marker.setAttribute('opacity', mz > 0 ? '1' : '0.45');
	};
};

// --- Hopf fibration ----------------------------------------------------------

type Q = [number, number, number, number]; // x, y, z, w

const qmul = (a: Q, b: Q, out: Q): Q => {
	const [ax, ay, az, aw] = a;
	const [bx, by, bz, bw] = b;
	out[0] = aw * bx + ax * bw + ay * bz - az * by;
	out[1] = aw * by - ax * bz + ay * bw + az * bx;
	out[2] = aw * bz + ax * by - ay * bx + az * bw;
	out[3] = aw * bw - ax * bx - ay * by - az * bz;
	return out;
};

const axisAngle = (x: number, y: number, z: number, angle: number): Q => {
	const l = Math.hypot(x, y, z);
	const s = Math.sin(angle / 2) / l;
	return [x * s, y * s, z * s, Math.cos(angle / 2)];
};

// Same construction as the Hopf demo: fiber q0·e^(kφ) over p, with q0 the
// rotation taking ẑ to p, rotated in S³ by q -> a·q·b and stereographically
// projected from w = 1
export const hopf: Thumb = (host) => {
	const svg = createSvg(host);
	const LATS = [-22, -58];
	const PER = 14;
	const SEG = 72;

	const fibers: { q0: Q; path: SVGPathElement }[] = [];
	LATS.forEach((latDeg, r) => {
		const lat = (latDeg * Math.PI) / 180;
		for (let i = 0; i < PER; i++) {
			const lon = (i / PER) * TWO_PI + r * 0.2;
			const p = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
			// setFromUnitVectors(ẑ, p): (ẑ × p, 1 + ẑ·p), normalised
			const q: Q = [-p[1], p[0], 0, 1 + p[2]];
			const l = Math.hypot(...q);
			const path = el('path', { fill: 'none', stroke: hsl(i / PER, 0.8, 0.45 + 0.15 * r), 'stroke-width': 1.1, 'stroke-opacity': 0.9 }, svg);
			fibers.push({ q0: [q[0] / l, q[1] / l, q[2] / l, q[3] / l], path });
		}
	});
	text(svg, 10, 16, 'S³ → S², stereographic');

	const f: Q = [0, 0, 0, 1];
	const tmp: Q = [0, 0, 0, 1];
	const phase: Q = [0, 0, 0, 1];
	const v: number[] = [];

	return (time) => {
		const theta = time * 0.22;
		const left = axisAngle(0, 1, 1, theta);
		const right = axisAngle(1, 0, 0, theta * 0.61);
		const yaw = time * 0.12;

		for (const { q0, path } of fibers) {
			const xy: number[] = [];
			for (let k = 0; k <= SEG; k++) {
				const phi = (k / SEG) * TWO_PI;
				phase[2] = Math.sin(phi);
				phase[3] = Math.cos(phi);
				qmul(q0, phase, f);
				qmul(left, f, tmp);
				qmul(tmp, right, f);
				const d = 1 - f[3];
				if (d < 0.08) {
					xy.push(NaN, NaN);
					continue;
				}
				// z up, then the slow turntable
				view(f[0] / d, f[2] / d, -f[1] / d, yaw, 0.45, v);
				xy.push(W / 2 + 46 * v[0], H / 2 + 8 - 46 * v[1]);
			}
			path.setAttribute('d', pathD(xy));
		}
	};
};

// --- Belt trick --------------------------------------------------------------

// A ribbon from a fixed plate to a block that turns about the belt axis; the
// twist rate along the belt is uniform, so the visible width is w·cos(angle)
export const belt: Thumb = (host) => {
	const svg = createSvg(host);
	const x0 = 46, x1 = 250, cy = 96, w = 24;
	const N = 90;

	el('rect', { x: 28, y: cy - 46, width: 14, height: 92, rx: 2, fill: '#3b3b45' }, svg);
	const quads = Array.from({ length: N }, () => el('polygon', {}, svg));
	const faceA = el('rect', { x: 254, width: 44, rx: 2 }, svg);
	const faceB = el('rect', { x: 254, width: 44, rx: 2 }, svg);
	const label = text(svg, 10, 16, '');

	return (time) => {
		const s = smooth(pingPong(time, 7));
		const total = 4 * Math.PI * s; // up to 720°
		for (let i = 0; i < N; i++) {
			const u0 = i / N, u1 = (i + 1) / N;
			const a0 = total * u0, a1 = total * u1;
			const c0 = Math.cos(a0), c1 = Math.cos(a1);
			const xa = x0 + (x1 - x0) * u0, xb = x0 + (x1 - x0) * u1;
			quads[i].setAttribute('points', `${xa},${cy - w * c0} ${xb},${cy - w * c1} ${xb},${cy + w * c1} ${xa},${cy + w * c0}`);
			// The face normal points at the viewer while cos(angle) > 0 (where the
			// quad has not flipped): front is warm, back is blue, shaded by tilt
			const mid = Math.cos((a0 + a1) / 2);
			const front = mid >= 0;
			const lit = 0.35 + 0.3 * Math.abs(mid);
			quads[i].setAttribute('fill', front ? hsl(0.08 + 0.06 * u0, 0.85, lit + 0.1) : hsl(0.6, 0.6, lit));
		}

		// The block turns with the belt end: two faces, foreshortened
		const ca = Math.cos(total), sa = Math.sin(total);
		const hA = 44 * Math.abs(ca), hB = 44 * Math.abs(sa);
		const top = cy - (hA + hB) / 2;
		const aFirst = sa * ca >= 0;
		faceA.setAttribute('y', String(aFirst ? top : top + hB));
		faceA.setAttribute('height', String(hA));
		faceA.setAttribute('fill', ca >= 0 ? '#3d6fd0' : '#d0473d');
		faceB.setAttribute('y', String(aFirst ? top + hA : top));
		faceB.setAttribute('height', String(hB));
		faceB.setAttribute('fill', sa >= 0 ? '#5cc06a' : '#d0b23d');
		label.textContent = `twist ${Math.round((total * 180) / Math.PI)}°`;
	};
};

// --- Standard map ------------------------------------------------------------

// Orbits of the Chirikov map filling in on a canvas, cycling through K
export const symplectic: Thumb = (host) => {
	const canvas = document.createElement('canvas');
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	canvas.width = W * dpr;
	canvas.height = H * dpr;
	host.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	ctx.scale(dpr, dpr);

	const ORBITS = 140;
	const KS = [0.5, 0.9716, 1.6, 4];
	const FILL = 7; // seconds per K, the last of them holding the picture
	const orbits = createOrbits(ORBITS);
	let kIndex = -1;
	let start = 0;
	let steps = 0;

	const reset = (time: number): void => {
		kIndex = (kIndex + 1) % KS.length;
		start = time;
		steps = 0;
		for (let i = 0; i < ORBITS; i++) seedOrbit(orbits, i, ...seedPoint(i));
		ctx.fillStyle = '#0d0d12';
		ctx.fillRect(0, 0, W, H);
	};

	return (time) => {
		if (kIndex < 0 || time - start > FILL) reset(time);
		const K = KS[kIndex];
		const target = Math.min(900, Math.floor((time - start) * 220));
		for (; steps < target; steps++) {
			for (let i = 0; i < ORBITS; i++) {
				stepOrbit(orbits, i, K);
				ctx.fillStyle = hsl(i / ORBITS, 0.75, 0.6, 0.85);
				ctx.fillRect((orbits.theta[i] / TWO_PI) * W, ((orbits.p[i] + Math.PI) / TWO_PI) * H, 1, 1);
			}
		}
		ctx.fillStyle = '#0d0d12';
		ctx.fillRect(6, 4, 92, 15);
		ctx.fillStyle = '#9a9aaa';
		ctx.font = '9px ui-monospace, monospace';
		ctx.fillText(`K = ${K}`, 10, 15);
	};
};
