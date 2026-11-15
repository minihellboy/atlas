import * as THREE from 'three';
import { button, figure, readout, slider } from '../../../deep/figure';
import { tex } from '../../../tex';
import { baseColor, project } from '../fibration';
import { circleThrough, expK, fiberStart, fromLatLon, qmul, type Q, type V3 } from '../math';
import { dot, fatLine, figView } from './view';

// Figure 1: a unit quaternion is an orientation of an object. h(q) = q k q̄
// remembers only where its nose (the z axis) points; the fibre over that point
// is the roll about the nose. One trip round the fibre is two full rolls,
// because q and −q are the same rotation.

const toThree = (q: Q, out = new THREE.Quaternion()): THREE.Quaternion => out.set(q[1], q[2], q[3], q[0]);
const SEG = 160;

const UNITS = ['', '\\mathbf i', '\\mathbf j', '\\mathbf k'];
const quat = (q: Q): string => q.map((x, i) => `${i ? (x < 0 ? '-' : '+') : x < 0 ? '-' : ''}${Math.abs(x).toFixed(2)}${UNITS[i]}`).join('');

export function rollFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'A point of S³ is an orientation; the fibre is the roll',
		`The plane is turned by the rotation ${tex`q = q_0\,e^{\mathbf k\varphi}`}: first a roll by ${tex`2\varphi`} about its own nose (the ${tex`z`} axis), then ${tex`q_0`}, the shortest turn taking ${tex`\hat z`} to ${tex`p`}. The Hopf map keeps only where the nose points, ${tex`h(q) = p`} (the white dot on the sphere), and forgets the roll, so all the rolled copies lie on one fibre, drawn on the right. Rolling by 360° takes you only halfway round it, to ${tex`-q_0`}, which is the same rotation of space; a second full roll closes the circle. That is the double cover ${tex`S^3 \to \mathrm{SO}(3)`} of the belt trick, seen inside a single fibre.`,
	);
	const view = figView(fig.body, { height: 440, camera: [2.6, 2.2, 3.4], side: true });
	view.camera.fov = 36;

	// --- The plane --------------------------------------------------------------------
	const plane = new THREE.Group();
	const gold = new THREE.MeshBasicMaterial({ color: 0xf2c14e });
	const blue = new THREE.MeshBasicMaterial({ color: 0x6fb3f2 });
	const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 16), gold);
	body.rotation.x = Math.PI / 2; // cylinder along z
	const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 16), gold);
	nose.rotation.x = Math.PI / 2;
	nose.position.z = 0.8;
	const wing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.26), blue); // along x
	const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.2), new THREE.MeshBasicMaterial({ color: 0xf07a6e }));
	fin.position.set(0, 0.17, -0.5); // up along y, so the roll shows
	plane.add(body, nose, wing, fin);
	view.group.add(plane);

	// Unit sphere the nose points at, and the nose's target
	view.group.add(new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 24), new THREE.MeshBasicMaterial({ color: 0x6fb3f2, transparent: true, opacity: 0.06, depthWrite: false })));
	const target = dot(0.06, 0xffffff);
	view.group.add(target);
	const axisGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
	const axis = new THREE.Line(axisGeometry, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.06, gapSize: 0.05 }));
	view.group.add(axis);

	// --- Side: S³ with the fibre --------------------------------------------------------
	// The side square shows S² by default; here it shows the fibre in S³ instead
	const side = view.side!;
	side.group.clear();
	const fibre = fatLine(SEG, true, 0xffffff, 3);
	const halfway = fatLine(SEG / 2 + 1, false, 0xffffff, 5);
	const here = dot(0.07, 0xffffff);
	const start = dot(0.06, 0xf2c14e);
	const minus = dot(0.06, 0x6fb3f2);
	side.group.add(fibre.mesh, halfway.mesh, here, start, minus);

	const state = { lat: -25, lon: 40, roll: 0, playing: false };
	const v = new THREE.Vector3();
	const tq = new THREE.Quaternion();
	const read = readout(fig.controls);

	function update(): void {
		const p = fromLatLon((state.lat * Math.PI) / 180, (state.lon * Math.PI) / 180);
		const q0 = fiberStart(p);
		const phi = (state.roll * Math.PI) / 360;
		const q = qmul(q0, expK(phi));
		plane.quaternion.copy(toThree(q));
		target.position.set(p[0], p[1], p[2]).multiplyScalar(1.25);
		axisGeometry.setFromPoints([new THREE.Vector3(), target.position.clone().multiplyScalar(1.3)]);
		axis.computeLineDistances();

		const color = baseColor(new THREE.Vector3(...p));
		(fibre.mesh.material as { color: THREE.Color }).color.copy(color).multiplyScalar(0.7);
		(halfway.mesh.material as { color: THREE.Color }).color.copy(color).offsetHSL(0, 0, 0.15);
		fibre.update((_, k, out) => project(toThree(qmul(q0, expK((2 * Math.PI * k) / SEG)), tq), out));
		// The arc already travelled, up to the current point
		halfway.update((_, k, out) => project(toThree(qmul(q0, expK((phi * k) / (SEG / 2))), tq), out));
		project(toThree(q, tq), here.position);
		project(toThree(q0, tq), start.position);
		project(toThree(qmul(q0, expK(Math.PI)), tq), minus.position);

		const near = (deg: number): boolean => Math.abs(state.roll - deg) < 2;
		const note = near(360)
			? ` · ${tex`q = -q_0`}, the same rotation as at 0°`
			: near(0) || near(720)
				? ` · ${tex`q = q_0`}`
				: '';
		read.innerHTML = `roll ${Math.round(state.roll)}°, ${tex`\varphi = ${Math.round(state.roll / 2)}^\circ`} · ${tex`q = ${quat(q)}`}${note}`;
	}

	// Fit the side view to the fibre, a round circle in R³ through any three
	// of its projected points
	const fit = (): void => {
		const q0 = fiberStart(fromLatLon((state.lat * Math.PI) / 180, (state.lon * Math.PI) / 180));
		const [a, b, c] = [0, 1, 2].map((k) => {
			project(toThree(qmul(q0, expK((2 * Math.PI * k) / 3)), tq), v);
			return [v.x, v.y, v.z] as V3;
		});
		const circle = circleThrough(a, b, c);
		const s = 1 / Math.max(circle.radius, 0.2);
		side.group.scale.setScalar(s);
		side.group.position.set(...circle.center).multiplyScalar(s).applyQuaternion(side.group.quaternion).negate();
	};

	slider(fig.controls, 'latitude', { min: -80, max: 60, step: 1, value: state.lat, format: (x) => `${x}°` }, (x) => {
		state.lat = x;
		fit();
		update();
	});
	slider(fig.controls, 'longitude', { min: 0, max: 360, step: 1, value: state.lon, format: (x) => `${x}°` }, (x) => {
		state.lon = x;
		fit();
		update();
	});
	const rollInput = slider(fig.controls, 'roll', { min: 0, max: 720, step: 1, value: state.roll, format: (x) => `${x}°` }, (x) => {
		state.roll = x;
		update();
	});
	button(fig.controls, 'play roll', (b) => {
		state.playing = !state.playing;
		b.classList.toggle('on', state.playing);
	});
	fig.controls.appendChild(read);

	view.frame((dt) => {
		if (!state.playing) return;
		state.roll = (state.roll + dt * 90) % 720;
		rollInput.value = String(state.roll);
		(rollInput.nextElementSibling as HTMLOutputElement).textContent = `${Math.round(state.roll)}°`;
		update();
	});

	fit();
	update();
}
