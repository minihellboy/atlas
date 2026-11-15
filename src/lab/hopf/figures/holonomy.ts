import * as THREE from 'three';
import { button, figure, readout, slider } from '../../../deep/figure';
import { tex } from '../../../tex';
import { select } from '../../controls';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineBatch, project } from '../fibration';
import { expK, fiberPoint, fiberStart, fromLatLon, horizontalLift, liftGap, qmul, signedArea, wrap, type Q, type V3 } from '../math';
import { dot, fatLine, figView, sphereLine } from './view';

// Figure 5: holonomy. Lift a loop on S² to S³ moving perpendicular to the
// fibres (the horizontal lift). It comes back to the fibre it started on, but
// turned along it by γ = Ω/2, half the solid angle the loop encloses (mod 2π).
// This is parallel transport on the sphere seen in S³, and, reading S³ as the
// unit spinors of a spin-½ particle, Berry's geometric phase.

const LOOP_N = 720;
const RING_FIBRES = 28;
const SEG = 128;
const LOOPS = ['circle of latitude', 'octant triangle', 'figure eight'] as const;
type Loop = (typeof LOOPS)[number];

const toThree = (q: Q, out = new THREE.Quaternion()): THREE.Quaternion => out.set(q[1], q[2], q[3], q[0]);

function loopPoints(kind: Loop, latDeg: number): V3[] {
	const pts: V3[] = [];
	if (kind === 'circle of latitude') {
		const lat = (latDeg * Math.PI) / 180;
		// Westward, so the cap round the south pole is on the left
		for (let i = 0; i < LOOP_N; i++) pts.push(fromLatLon(lat, (-2 * Math.PI * i) / LOOP_N));
	} else if (kind === 'octant triangle') {
		// Three quarter great circles round the octant x > 0, y < 0, z < 0,
		// counterclockwise seen from outside: an eighth of the sphere, Ω = π/2
		const corners: V3[] = [
			[1, 0, 0],
			[0, -1, 0],
			[0, 0, -1],
		];
		for (let e = 0; e < 3; e++) {
			const a = corners[e];
			const b = corners[(e + 1) % 3];
			for (let i = 0; i < LOOP_N / 3; i++) {
				const t = ((i / (LOOP_N / 3)) * Math.PI) / 2;
				pts.push([a[0] * Math.cos(t) + b[0] * Math.sin(t), a[1] * Math.cos(t) + b[1] * Math.sin(t), a[2] * Math.cos(t) + b[2] * Math.sin(t)]);
			}
		}
	} else {
		// A figure eight round the point (lat −25°, lon 0): its two lobes enclose
		// equal areas with opposite orientation, so Ω = 0
		const c = new THREE.Vector3(...fromLatLon(-0.44, 0));
		const e1 = new THREE.Vector3(0, 1, 0);
		const e2 = new THREE.Vector3().crossVectors(c, e1);
		for (let i = 0; i < LOOP_N; i++) {
			const t = (2 * Math.PI * i) / LOOP_N;
			const u = 0.9 * Math.sin(t);
			const v = 0.9 * Math.sin(t) * Math.cos(t);
			const d = Math.hypot(u, v);
			const dir = e1.clone().multiplyScalar(u).addScaledVector(e2, v);
			const p = d < 1e-9 ? c.clone() : c.clone().multiplyScalar(Math.cos(d)).addScaledVector(dir.divideScalar(d), Math.sin(d));
			pts.push([p.x, p.y, p.z]);
		}
	}
	return pts;
}

export function holonomyFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 5',
		'Round a loop and back: the fibre remembers the area',
		`Walk once round the loop on ${tex`S^2`} (gold, right) and drag a point of ${tex`S^3`} along, always moving perpendicular to the fibres: the <b>horizontal lift</b>, the gold curve on the left. It runs over the torus of fibres above the loop and comes back to the fibre it started on (white), but not to the same point. The red arc is the gap, an angle ${tex`\gamma`} along the fibre, and it equals half the area ${tex`\Omega`} enclosed on the loop's left: ${tex`\gamma = \Omega/2`} (mod ${tex`2\pi`}; the region on the right gives the same answer, since the two areas add up to ${tex`4\pi`}). A tiny loop of area ${tex`\Omega`} turns by ${tex`\Omega/2`}, so the curvature of this connection is half the area form, and over the whole sphere it adds up to ${tex`\tfrac12 \cdot 4\pi = 2\pi`}: one full turn, the Chern number of the bundle. No continuous choice of one point per fibre over all of ${tex`S^2`} exists, and this ${tex`2\pi`} is the obstruction. The same number appears as parallel transport on the sphere (a vector carried round the loop comes back turned by ${tex`\Omega`}, twice ${tex`\gamma`}, because ${tex`q`} acts on vectors twice), and in physics: ${tex`S^3`} is the set of spin-½ states, ${tex`S^2`} their Bloch sphere of directions, the fibre their overall phase, and ${tex`\gamma`} is Berry's geometric phase.`,
	);
	const view = figView(fig.body, { height: 480, camera: [0, 3.4, 5.2], side: true });

	// Main: fibres over the loop (faint), the start fibre, the lift, the gap
	const ring = new LineBatch(new LineMaterial({ color: 0x6c6c7e, linewidth: 1, transparent: true, opacity: 0.4 }));
	ring.allocate(RING_FIBRES, SEG, true, [new THREE.Color(0x6c6c7e)]);
	view.group.add(ring.mesh);
	const startFibre = fatLine(SEG, true, 0xffffff, 2.5, 0.85);
	const lift = fatLine(LOOP_N + 1, false, 0xf2c14e, 3.5);
	const gap = fatLine(64, false, 0xf07a6e, 6);
	const startDot = dot(0.08, 0xffffff);
	const endDot = dot(0.08, 0xf07a6e);
	const mover = dot(0.07, 0xf2c14e);
	view.group.add(startFibre.mesh, lift.mesh, gap.mesh, startDot, endDot, mover);

	// Side: the loop and a moving point on it
	const side = view.side!;
	let loopLine: THREE.Line | null = null;
	const baseDot = dot(0.06, 0xf2c14e);
	side.group.add(baseDot);

	const state = { kind: 'circle of latitude' as Loop, lat: -20, t: 1, playing: false };
	const read = readout(fig.controls);
	let loop: V3[] = [];
	let lifted: Q[] = [];
	let gamma = 0;
	let omega = 0;
	const tq = new THREE.Quaternion();

	function rebuild(): void {
		loop = loopPoints(state.kind, state.lat);
		lifted = horizontalLift([...loop, loop[0]]);
		gamma = liftGap(lifted[0], lifted[lifted.length - 1]);
		omega = signedArea(loop);

		// Faint fibres over the loop: the torus the lift runs on
		const ringStarts = Array.from({ length: RING_FIBRES }, (_, j) => fiberStart(loop[Math.floor((j * LOOP_N) / RING_FIBRES)]));
		ring.update((j, k, out) => project(toThree(fiberPoint(ringStarts[j], (2 * Math.PI * k) / SEG), tq), out));
		const q0 = lifted[0];
		startFibre.update((_, k, out) => project(toThree(qmul(q0, expK((2 * Math.PI * k) / SEG)), tq), out));
		gap.update((_, k, out) => project(toThree(qmul(q0, expK((gamma * k) / 63)), tq), out));
		project(toThree(q0, tq), startDot.position);
		project(toThree(lifted[lifted.length - 1], tq), endDot.position);

		if (loopLine) {
			side.group.remove(loopLine);
			loopLine.geometry.dispose();
		}
		loopLine = sphereLine(
			loop.map((p) => new THREE.Vector3(...p)),
			0xf2c14e,
			true,
		);
		side.group.add(loopLine);

		// Angles shown in [0°, 360°), the area to the left of the loop in [0, 4π)
		const turn = (x: number): number => {
			const d = (((x * 180) / Math.PI) % 360 + 360) % 360;
			return d > 359.95 ? 0 : d;
		};
		const deg = (x: number): string => `${turn(x).toFixed(1)}^\\circ`;
		let area = ((omega % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
		if (area > 4 * Math.PI - 1e-6) area = 0;
		const err = Math.abs(wrap(gamma - omega / 2));
		read.innerHTML = `area on the left ${tex`\Omega = ${area.toFixed(3)}`} (${((area / (4 * Math.PI)) * 100).toFixed(1)}% of the sphere) · ${tex`\Omega/2 = ${deg(area / 2)}`} · measured gap ${tex`\gamma = ${deg(gamma)}`} · difference ${err < 1e-3 ? '&lt; 0.1°' : `${((err * 180) / Math.PI).toFixed(2)}°`}`;
		draw();
	}

	// The lift up to the fraction t of the loop
	function draw(): void {
		const upto = Math.max(1, Math.round(state.t * LOOP_N));
		lift.update((_, i, out) => project(toThree(lifted[Math.min(i, upto)], tq), out));
		project(toThree(lifted[upto], tq), mover.position);
		const p = loop[upto % LOOP_N];
		baseDot.position.set(...p).multiplyScalar(1.01);
		const done = state.t >= 1;
		gap.mesh.visible = endDot.visible = done;
	}

	select(fig.controls, 'loop', LOOPS, state.kind, (k) => {
		state.kind = k;
		latInput.parentElement!.hidden = k !== 'circle of latitude';
		rebuild();
	});
	const latInput = slider(fig.controls, 'latitude', { min: -85, max: 40, step: 1, value: state.lat, format: (x) => `${x}°` }, (x) => {
		state.lat = x;
		rebuild();
	});
	button(fig.controls, 'walk the loop', (b) => {
		state.playing = !state.playing;
		b.classList.toggle('on', state.playing);
		if (state.playing && state.t >= 1) state.t = 0;
	});
	fig.controls.appendChild(read);

	view.frame((dt) => {
		if (!state.playing) return;
		state.t = Math.min(1, state.t + dt * 0.14);
		draw();
		if (state.t >= 1) {
			state.playing = false;
			fig.controls.querySelector('button.on')?.classList.remove('on');
		}
	});

	rebuild();
}
