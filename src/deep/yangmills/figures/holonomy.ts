import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { axisAngle, nearIdentity, qconj, qmul, qslerp, rng, type Q } from '../math';

const HEIGHT = 440;
const LEG = 1.6; // seconds per link
const HOLD = 2.2; // seconds to hold the finished loop

const fq = (q: ArrayLike<number>): string =>
	`${q[0].toFixed(3)} ${[1, 2, 3].map((i) => `${q[i] < 0 ? '−' : '+'} ${Math.abs(q[i]).toFixed(3)}${'·ijk'[i]}`).join(' ')}`;

// An arrow along +Y of the given length, built from a cylinder and a cone
function arrow(color: string, length: number, opacity = 1): THREE.Group {
	const g = new THREE.Group();
	const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, length - 0.2, 14), mat);
	shaft.position.y = (length - 0.2) / 2;
	const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 18), mat);
	head.position.y = length - 0.11;
	g.add(shaft, head);
	return g;
}

// A frame: three arrows along x, y, z (the internal axes i, j, k)
function frame(opacity: number): THREE.Group {
	const g = new THREE.Group();
	const colors = ['#f07a6e', '#5fd3a6', '#6fb3f2'];
	const ax = colors.map((c) => arrow(c, 0.95, opacity));
	ax[0].rotation.z = -Math.PI / 2; // +Y → +X
	ax[2].rotation.x = Math.PI / 2; // +Y → +Z
	g.add(...ax);
	return g;
}

// Figure 1: parallel transport around one plaquette. Each link is a unit
// quaternion; walking along it rotates a frame in the internal space by that
// quaternion (along the great circle from 1 to U). Around the square the
// frame comes back rotated by U_p = U₁ U₂ U₃⁻¹ U₄⁻¹: the holonomy.
export function holonomyFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'A gauge field is a rule for carrying a frame: curvature is what fails to close',
		`Four links around one square of the lattice, each a unit quaternion. Walking along a link rotates the internal frame (red, green, blue: the directions ${tex`\mathbf{i}, \mathbf{j}, \mathbf{k}`}) by that link's quaternion; walking a link backwards applies its inverse. Back at the start, the frame is rotated by the plaquette ${tex`U_p = U_1 U_2 U_3^{-1} U_4^{-1}`} relative to the ghost it started as. That leftover rotation is the holonomy, the lattice's version of curvature, and the Wilson action charges ${tex`1 - \operatorname{Re} U_p`} for it. A gauge transformation at the start corner rotates the answer (${tex`U_p \to g U_p g^{-1}`}), keeping its angle; one at any other corner cancels out entirely. Drag to turn the view.`,
	);
	const body = fig.body;
	body.classList.add('ym-3d');
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	body.appendChild(renderer.domElement);
	const overlay = document.createElement('div');
	overlay.className = 'ym-overlay';
	body.appendChild(overlay);
	const panel = document.createElement('div');
	panel.className = 'ym-panel';
	body.appendChild(panel);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(38, 2, 0.1, 100);
	camera.position.set(3.2, 4.6, 6.4);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;
	controls.target.set(0.6, 0.3, 0);
	controls.update();
	scene.add(new THREE.AmbientLight('#ffffff', 1.1));
	const sun = new THREE.DirectionalLight('#ffffff', 2.2);
	sun.position.set(3, 6, 4);
	scene.add(sun);

	// The square: corners c0 (start) → c1 → c2 → c3, in the xz-plane
	const S = 1.7;
	const corners = [new THREE.Vector3(-S, 0, S), new THREE.Vector3(S, 0, S), new THREE.Vector3(S, 0, -S), new THREE.Vector3(-S, 0, -S)];
	const grid = new THREE.GridHelper(S * 6, 6, '#2c2c38', '#1f1f29');
	grid.position.y = -0.01;
	scene.add(grid);
	const linkMat = new THREE.MeshStandardMaterial({ color: '#3a3a4a', roughness: 0.7 });
	const linkHi = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.5, emissive: '#3a2a08' });
	const linkMeshes = [0, 1, 2, 3].map((k) => {
		const a = corners[k], b = corners[(k + 1) % 4];
		const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 12), linkMat);
		m.position.copy(a).add(b).multiplyScalar(0.5);
		m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
		scene.add(m);
		return m;
	});
	const sphereGeo = new THREE.SphereGeometry(0.1, 20, 14);
	corners.forEach((c, k) => {
		const s = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: k === 0 ? '#f2f2f8' : '#6a6a7a' }));
		s.position.copy(c);
		scene.add(s);
	});
	// Direction arrows on the links (which way each link points on the lattice)
	const dirGeo = new THREE.ConeGeometry(0.09, 0.26, 14);
	const dirMat = new THREE.MeshStandardMaterial({ color: '#8a8a9a' });
	[[0, 1], [1, 2], [3, 2], [0, 3]].forEach(([i, j]) => {
		const m = new THREE.Mesh(dirGeo, dirMat);
		m.position.copy(corners[i]).add(corners[j]).multiplyScalar(0.5);
		m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), corners[j].clone().sub(corners[i]).normalize());
		scene.add(m);
	});

	// The frame lives in the internal space, not in spacetime; it is drawn
	// through a fixed tilt D so that no arrow hides along a link: an internal
	// vector e, rotated by q, is shown as D q e (moving.quaternion = D·q).
	const D = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0.75, 0.25));
	const moving = frame(1);
	const ghost = frame(0.28);
	ghost.position.copy(corners[0]);
	ghost.quaternion.copy(D);
	scene.add(moving, ghost);

	// Trail of the tip of the moving frame's i-arrow
	const TRAIL = 600;
	const trailGeo = new THREE.BufferGeometry();
	trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
	const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#f07a6e', transparent: true, opacity: 0.6 }));
	scene.add(trail);
	let trailN = 0;

	// HTML labels for the four links
	const labels = ['U₁', 'U₂', 'U₃', 'U₄'].map((t) => {
		const d = document.createElement('span');
		d.textContent = t;
		overlay.appendChild(d);
		return d;
	});
	const labelPos = [[0, 1], [1, 2], [3, 2], [0, 3]].map(([i, j]) => corners[i].clone().add(corners[j]).multiplyScalar(0.5).multiplyScalar(1.22));
	const startLabel = document.createElement('span');
	startLabel.textContent = 'start';
	startLabel.className = 'dim';
	overlay.appendChild(startLabel);

	// --- State ------------------------------------------------------------------------
	const r = rng(8);
	let eps = 1.1;
	let U: Q[] = [];
	const randomLinks = (): void => {
		U = [0, 1, 2, 3].map(() => nearIdentity(r, eps));
	};
	randomLinks();
	// The four steps of the walk: forward U₁, forward U₂, backward U₃, backward U₄
	const steps = (): Q[] => [U[0], U[1], qconj(U[2]), qconj(U[3])];
	const path = [[0, 1], [1, 2], [2, 3], [3, 0]];
	let clock = 0, playing = true, speed = 1;
	const startPos = corners[0].clone().add(new THREE.Vector3(-0.35, -0.05, 0.35));
	const tip = new THREE.Vector3();
	const v = new THREE.Vector3();

	function orientation(t: number): [Q, number] {
		const st = steps();
		let q: Q = [1, 0, 0, 0];
		const leg = Math.min(3, Math.floor(t));
		for (let k = 0; k < leg; k++) q = qmul(q, st[k]);
		const f = Math.min(1, t - leg);
		return [qmul(q, qslerp([1, 0, 0, 0], st[leg], f, false)), leg];
	}

	function holonomy(): Q {
		return qmul(qmul(U[0], U[1]), qmul(qconj(U[2]), qconj(U[3])));
	}

	function place(t: number): void {
		const tt = Math.min(4, t);
		const [q, leg] = orientation(tt);
		const f = Math.min(1, tt - leg);
		const [a, b] = path[leg];
		moving.position.lerpVectors(corners[a], corners[b], f * f * (3 - 2 * f));
		moving.quaternion.set(q[1], q[2], q[3], q[0]).premultiply(D);
		linkMeshes.forEach((m, k) => (m.material = t < 4 && k === leg ? linkHi : linkMat));
	}

	function resetTrail(): void {
		trailN = 0;
		trailGeo.setDrawRange(0, 0);
	}

	function pushTrail(): void {
		if (trailN >= TRAIL) return;
		tip.set(0.95, 0, 0).applyQuaternion(moving.quaternion).add(moving.position);
		trailGeo.attributes.position.setXYZ(trailN++, tip.x, tip.y, tip.z);
		trailGeo.attributes.position.needsUpdate = true;
		trailGeo.setDrawRange(0, trailN);
	}

	function updatePanel(): void {
		const Up = holonomy();
		const { angle, axis } = axisAngle(Up);
		const leg = Math.min(4, Math.floor(clock));
		const names = ['U₁ (forward)', 'U₂ (forward)', 'U₃⁻¹ (U₃ backward)', 'U₄⁻¹ (U₄ backward)'];
		panel.innerHTML = `${U.map((q, k) => `<div class="${k === leg && clock < 4 ? 'hi' : ''}"><b>U${'₁₂₃₄'[k]}</b> ${fq(q)}</div>`).join('')}
			<div class="sep"></div>
			<div>now walking: ${clock < 4 ? names[leg] : 'done, back at the start'}</div>
			<div><b>U<sub>p</sub></b> ${fq(Up)}</div>
			<div>Re U<sub>p</sub> = ${Up[0].toFixed(4)} · rotation ${((angle * 180) / Math.PI).toFixed(1)}° about (${axis.map((x) => x.toFixed(2)).join(', ')})</div>
			<div>action of this square: β(1 − Re U<sub>p</sub>) = β · ${(1 - Up[0]).toFixed(4)}</div>`;
	}

	function resize(): void {
		const w = Math.max(320, body.clientWidth - 36);
		renderer.setSize(w, HEIGHT);
		camera.aspect = w / HEIGHT;
		camera.updateProjectionMatrix();
	}
	new ResizeObserver(resize).observe(body);
	resize();

	function restart(): void {
		clock = 0;
		resetTrail();
	}

	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	button(fig.controls, 'New links', () => {
		randomLinks();
		restart();
	});
	button(fig.controls, 'Gauge at the start corner', () => {
		// g at c0: U₁ (leaves c0) → g U₁, U₄ (leaves c0) → g U₄
		const g = nearIdentity(r, Math.PI);
		U[0] = qmul(g, U[0]);
		U[3] = qmul(g, U[3]);
		restart();
	});
	button(fig.controls, 'Gauge at the other corners', () => {
		// c1: U₁ → U₁ h̄₁, U₂ → h₁ U₂; c2: U₂ → U₂ h̄₂, U₃ → U₃ h̄₂; c3: U₃ → h₃ U₃, U₄ → U₄ h̄₃
		const [h1, h2, h3] = [0, 1, 2].map(() => nearIdentity(r, Math.PI));
		U[0] = qmul(U[0], qconj(h1));
		U[1] = qmul(qmul(h1, U[1]), qconj(h2));
		U[2] = qmul(qmul(h3, U[2]), qconj(h2));
		U[3] = qmul(U[3], qconj(h3));
		restart();
	});
	slider(fig.controls, 'field strength', { min: 0, max: 3.1, step: 0.05, value: eps, format: (x) => `${Math.round((x * 360) / Math.PI)}°` }, (x) => {
		eps = x;
		randomLinks();
		restart();
	});
	slider(fig.controls, 'speed', { min: 0.25, max: 3, step: 0.25, value: speed, format: (x) => `${x}×` }, (x) => (speed = x));
	spacer(fig.controls);
	const status = readout(fig.controls);

	const W2 = new THREE.Vector2();
	whenVisible(renderer.domElement, (_t, dt) => {
		if (playing) {
			clock += (dt * speed) / LEG;
			if (clock > 4 + HOLD / LEG) restart();
		}
		place(clock);
		if (clock <= 4) pushTrail();
		controls.update();
		renderer.render(scene, camera);
		// labels
		renderer.getSize(W2);
		const put = (el: HTMLElement, p: THREE.Vector3): void => {
			v.copy(p).project(camera);
			el.style.transform = `translate(${((v.x + 1) / 2) * W2.x + 18}px, ${((1 - v.y) / 2) * W2.y + 10}px) translate(-50%, -50%)`;
		};
		labels.forEach((l, k) => put(l, labelPos[k]));
		put(startLabel, startPos);
		updatePanel();
		const Up = holonomy();
		status.textContent = `holonomy angle ${((axisAngle(Up).angle * 180) / Math.PI).toFixed(1)}° · Re U_p = ${Up[0].toFixed(4)}`;
	});
}
