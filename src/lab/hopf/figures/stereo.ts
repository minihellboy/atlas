import * as THREE from 'three';
import { button, figure, readout, slider } from '../../../deep/figure';
import { tex } from '../../../tex';
import { dot, fatLine, figView } from './view';

// Figure 2: the projection one dimension down. S² → plane from the north
// pole, (x, y, z) ↦ (x, y)/(1 − z), the same formula the main view uses for
// S³ → R³. Circles go to circles, and a circle through the pole goes to a
// straight line: that is why the fibre over the north pole of S² is drawn as
// the vertical axis.

const N = 256;
const FAR = 14;

export function stereoFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'One dimension down: circles through the pole become lines',
		`The sphere is projected from its north pole ${tex`N`} onto the equatorial plane, ${tex`(x, y, z) \mapsto (x, y)/(1 - z)`}: each point goes where the ray from ${tex`N`} through it meets the plane. The gold circle on the sphere lands on the blue circle below it. Move it towards ${tex`N`} and its image grows; once it runs through ${tex`N`} the image is a straight line, through infinity; past ${tex`N`} it is a circle again, now enclosing what used to be outside. The main view does exactly this with one more coordinate, ${tex`(x, y, z)/(1 - w)`}, so every fibre is a round circle except the one through ${tex`q = 1`}, which is the vertical axis.`,
	);
	const view = figView(fig.body, { height: 420, camera: [0, 4.2, 6.2] });

	// Plane z = 0 with a grid, the sphere, the pole
	const grid = new THREE.GridHelper(2 * FAR, 28, 0x4a4a5c, 0x2c2c38);
	grid.rotation.x = Math.PI / 2; // the helper lies in xz; the group is z-up
	view.group.add(grid);
	view.group.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0x6fb3f2, transparent: true, opacity: 0.1, depthWrite: false })));
	view.group.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.001, 24, 12)), new THREE.LineBasicMaterial({ color: 0x2c3a4c, transparent: true, opacity: 0.6 })));
	const pole = dot(0.05, 0xffffff);
	pole.position.set(0, 0, 1);
	view.group.add(pole);

	const circle = fatLine(N, true, 0xf2c14e, 3);
	const image = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x6fb3f2 }));
	const imageFat = fatLine(N, true, 0x6fb3f2, 3);
	const rays = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 }));
	view.group.add(circle.mesh, imageFat.mesh, image, rays);

	const state = { tilt: 70, radius: 35, playing: false, dir: 1 };
	const read = readout(fig.controls);

	// Circle on the sphere: centre at angle `tilt` from N (towards +x), angular radius `radius`
	function pointOn(t: number, out: THREE.Vector3): THREE.Vector3 {
		const a = (state.tilt * Math.PI) / 180;
		const r = (state.radius * Math.PI) / 180;
		const c = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
		const u = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
		const w = new THREE.Vector3(0, 1, 0);
		return out.copy(c).multiplyScalar(Math.cos(r)).addScaledVector(u, Math.sin(r) * Math.cos(t)).addScaledVector(w, Math.sin(r) * Math.sin(t));
	}
	const proj = (p: THREE.Vector3, out: THREE.Vector3): boolean => {
		const d = 1 - p.z;
		if (d < 1e-6) return false;
		out.set(p.x / d, p.y / d, 0);
		return out.length() < FAR;
	};

	const p = new THREE.Vector3();
	function update(): void {
		circle.update((_, k, out) => {
			pointOn((2 * Math.PI * k) / N, out);
			return true;
		});

		// Through the pole the image is a line; drawn as plain segments, since a
		// closed fat line would close up through infinity
		const through = Math.abs(state.tilt - state.radius) < 0.6;
		const seg: number[] = [];
		const a = new THREE.Vector3();
		const b = new THREE.Vector3();
		for (let k = 0; k < N * 4; k++) {
			const okA = proj(pointOn((2 * Math.PI * k) / (N * 4), p), a);
			const okB = proj(pointOn((2 * Math.PI * (k + 1)) / (N * 4), p), b);
			if (okA && okB && a.distanceTo(b) < 2) seg.push(a.x, a.y, 0.002, b.x, b.y, 0.002);
		}
		image.geometry.dispose();
		image.geometry = new THREE.BufferGeometry();
		image.geometry.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
		// The fat copy only while the image is a circle
		const inside = state.tilt < state.radius - 0.6;
		imageFat.mesh.visible = !through;
		if (imageFat.mesh.visible) imageFat.update((_, k, out) => proj(pointOn((2 * Math.PI * k) / N, p), out));

		// Rays from N through a few points of the circle to the plane
		const r: number[] = [];
		for (let k = 0; k < 6; k++) {
			pointOn((2 * Math.PI * k) / 6, p);
			if (proj(p, a)) r.push(0, 0, 1, a.x, a.y, 0);
		}
		rays.geometry.dispose();
		rays.geometry = new THREE.BufferGeometry();
		rays.geometry.setAttribute('position', new THREE.Float32BufferAttribute(r, 3));

		// Image circle: the projections of the two points nearest and farthest from N in the plane of tilt
		let text: string;
		if (through) text = `the circle passes through ${tex`N`}: its image is a <b>straight line</b>`;
		else {
			const t = (state.tilt * Math.PI) / 180;
			const rr = (state.radius * Math.PI) / 180;
			const x1 = Math.sin(t - rr) / (1 - Math.cos(t - rr));
			const x2 = Math.sin(t + rr) / (1 - Math.cos(t + rr));
			const centre = (x1 + x2) / 2;
			const radius = Math.abs(x1 - x2) / 2;
			text = `image: circle of radius <b>${radius.toFixed(2)}</b> centred at ${tex`x = ${centre.toFixed(2)}`}${inside ? `, with ${tex`N`} inside the circle on the sphere, so the inside maps to the <i>outside</i>` : ''}`;
		}
		read.innerHTML = text;
	}

	const tiltInput = slider(fig.controls, 'distance from N', { min: 5, max: 175, step: 0.5, value: state.tilt, format: (x) => `${x}°` }, (x) => {
		state.tilt = x;
		update();
	});
	slider(fig.controls, 'radius', { min: 5, max: 80, step: 1, value: state.radius, format: (x) => `${x}°` }, (x) => {
		state.radius = x;
		update();
	});
	button(fig.controls, 'through N', () => {
		state.tilt = state.radius;
		tiltInput.value = String(state.tilt);
		(tiltInput.nextElementSibling as HTMLOutputElement).textContent = `${state.tilt}°`;
		update();
	});
	button(fig.controls, 'sweep', (b) => {
		state.playing = !state.playing;
		b.classList.toggle('on', state.playing);
	});
	fig.controls.appendChild(read);

	view.frame((dt) => {
		if (!state.playing) return;
		state.tilt += state.dir * dt * 18;
		if (state.tilt > 175 || state.tilt < 5) {
			state.dir *= -1;
			state.tilt = Math.min(175, Math.max(5, state.tilt));
		}
		tiltInput.value = String(state.tilt);
		(tiltInput.nextElementSibling as HTMLOutputElement).textContent = `${Math.round(state.tilt)}°`;
		update();
	});

	update();
}
