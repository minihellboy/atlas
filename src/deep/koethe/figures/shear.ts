import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, figure, readout, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';

type M3 = number[]; // row-major 3 × 3

const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const N1: M3 = [0, 1, 0, 0, 0, 1, 0, 0, 0]; // N(x, y, z) = (y, z, 0)
const mul = (a: M3, b: M3): M3 => {
	const r = Array<number>(9).fill(0);
	for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
	return r;
};
const N2 = mul(N1, N1), N3 = mul(N2, N1);
const lerp = (a: M3, b: M3, s: number): M3 => a.map((x, i) => x + (b[i] - x) * s);
const rank = (m: M3): number => (Math.abs(det(m)) > 1e-9 ? 3 : m.every((x) => Math.abs(x) < 1e-9) ? 0 : minors2(m) ? 2 : 1);
const det = (m: M3): number => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
const minors2 = (m: M3): boolean => {
	for (const [r0, r1] of [[0, 1], [0, 2], [1, 2]]) for (const [c0, c1] of [[0, 1], [0, 2], [1, 2]]) if (Math.abs(m[r0 * 3 + c0] * m[r1 * 3 + c1] - m[r0 * 3 + c1] * m[r1 * 3 + c0]) > 1e-9) return true;
	return false;
};

const HEIGHT = 440;
const G = 5; // points per edge
const MODES = ['N', 'N²', 'N³', 'exp(tN)'] as const;
type Mode = (typeof MODES)[number];

// Figure 1: the cube [−1, 1]³ under the nilpotent N(x, y, z) = (y, z, 0). The
// mathematical z axis is drawn vertical. N flattens the cube to a square in
// the floor, N² to a segment, N³ to the origin; exp(tN) = I + tN + t²N²/2 is
// a shear that keeps the volume.
export function shearFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'A nilpotent matrix flattens space one dimension at a time',
		`The cube ${tex`[-1, 1]^3`} and a ${tex`5 \times 5 \times 5`} grid of points in it, coloured by height, under the shift ${tex`N(x, y, z) = (y, z, 0)`}, the ${tex`3 \times 3`} matrix with ones just above the diagonal. Each mode slides from the identity to the chosen matrix and back. ${tex`N`} squashes the cube onto a square in the horizontal plane ${tex`z = 0`} (rank 2), ${tex`N^2`} onto a segment of the ${tex`x`}-axis (rank 1), ${tex`N^3`} onto the origin: ${tex`N^3 = 0`} although ${tex`N \ne 0`}. The 125 points collapse to 25, then 5, then 1. The last mode is the flow ${tex`\exp(tN) = I + tN + t^2 N^2/2`}, a unipotent shear: it keeps the volume (determinant 1) and differs from the identity only by a nilpotent. Drag to turn the view.`,
	);
	const body = fig.body;
	body.classList.add('koe-3d');
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	body.appendChild(renderer.domElement);
	const panel = document.createElement('div');
	panel.className = 'koe-panel';
	body.appendChild(panel);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 100);
	camera.position.set(3.9, 2.8, 4.7);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;
	controls.target.set(0.9, -0.1, 0);
	controls.update();
	scene.add(new THREE.AmbientLight('#ffffff', 1.2));
	const sun = new THREE.DirectionalLight('#ffffff', 2);
	sun.position.set(3, 6, 4);
	scene.add(sun);

	// math (x, y, z) → three (x, z, −y): math z is up
	const toThree = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => out.set(x, z, -y);

	const grid = new THREE.GridHelper(8, 8, '#2c2c38', '#1d1d26');
	grid.position.y = -1.6;
	scene.add(grid);
	const axisMat = (c: string): THREE.LineBasicMaterial => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.55 });
	const axis = (a: number[], b: number[], c: string): void => {
		const g = new THREE.BufferGeometry().setFromPoints([toThree(a[0], a[1], a[2], new THREE.Vector3()), toThree(b[0], b[1], b[2], new THREE.Vector3())]);
		scene.add(new THREE.Line(g, axisMat(c)));
	};
	axis([-2.2, 0, 0], [2.2, 0, 0], '#f07a6e');
	axis([0, -2.2, 0], [0, 2.2, 0], '#5fd3a6');
	axis([0, 0, -2.2], [0, 0, 2.2], '#6fb3f2');

	// Ghost of the original cube, and the moving cube (edges + translucent faces)
	const box = new THREE.BoxGeometry(2, 2, 2);
	const edgesGeo = new THREE.EdgesGeometry(box);
	scene.add(new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: '#3a3a4a' })));
	const moving = new THREE.Group();
	moving.matrixAutoUpdate = false;
	moving.add(new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: '#f2c14e' })));
	moving.add(new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })));
	scene.add(moving);

	// Grid points, kept round: positions recomputed per frame instead of transformed
	const pts: number[][] = [];
	for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) for (let k = 0; k < G; k++) pts.push([-1 + (2 * i) / (G - 1), -1 + (2 * j) / (G - 1), -1 + (2 * k) / (G - 1)]);
	const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.5 }), pts.length);
	const col = new THREE.Color();
	pts.forEach((p, i) => balls.setColorAt(i, col.setHSL(0.62 - 0.5 * ((p[2] + 1) / 2), 0.75, 0.6)));
	scene.add(balls);

	let mode: Mode = 'N', clock = 0, playing = true;
	const M4 = new THREE.Matrix4(), dummy = new THREE.Object3D(), tmp = new THREE.Vector3();

	function current(): { m: M3; s: number } {
		if (mode === 'exp(tN)') {
			const t = Math.sin(clock * 0.9);
			return { m: [1, t, (t * t) / 2, 0, 1, t, 0, 0, 1], s: t };
		}
		// 0 → 1 over 2 s, hold 1.4 s, back over 2 s, hold 0.8 s
		const T = 6.2, u = clock % T;
		const e = (x: number): number => x * x * (3 - 2 * x);
		const s = u < 2 ? e(u / 2) : u < 3.4 ? 1 : u < 5.4 ? 1 - e((u - 3.4) / 2) : 0;
		return { m: lerp(I3, mode === 'N' ? N1 : mode === 'N²' ? N2 : N3, s), s };
	}

	function place(m: M3): void {
		// math matrix m in three coordinates: P m P⁻¹ with P(x, y, z) = (x, z, −y)
		const P = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
		M4.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
		moving.matrix.copy(P).multiply(M4).multiply(P.clone().invert());
		pts.forEach((p, i) => {
			const x = m[0] * p[0] + m[1] * p[1] + m[2] * p[2];
			const y = m[3] * p[0] + m[4] * p[1] + m[5] * p[2];
			const z = m[6] * p[0] + m[7] * p[1] + m[8] * p[2];
			dummy.position.copy(toThree(x, y, z, tmp));
			dummy.updateMatrix();
			balls.setMatrixAt(i, dummy.matrix);
		});
		balls.instanceMatrix.needsUpdate = true;
	}

	const f = (x: number): string => (Math.abs(x) < 0.005 ? '0' : x.toFixed(2)).padStart(5);
	function describe(m: M3, s: number): void {
		const rows = [0, 1, 2].map((i) => `[${f(m[i * 3])} ${f(m[i * 3 + 1])} ${f(m[i * 3 + 2])} ]`).join('<br>');
		const distinct = new Set(pts.map((p) => [0, 1, 2].map((i) => (m[i * 3] * p[0] + m[i * 3 + 1] * p[1] + m[i * 3 + 2] * p[2]).toFixed(4)).join())).size;
		const what =
			mode === 'exp(tN)'
				? `exp(tN), t = ${s.toFixed(2)}`
				: s > 0.999
					? `${mode}`
					: `(1 − s)I + s·${mode}, s = ${s.toFixed(2)}`;
		panel.innerHTML = `<div class="h">${what}</div><pre>${rows}</pre>
			<div>det ${f(det(m)).trim()} · rank ${rank(m)} · ${distinct} distinct points</div>
			<div class="sub">${mode === 'exp(tN)' ? '(exp(tN) − I)³ = 0 for every t' : mode === 'N' ? 'image: the plane z = 0 · kernel: the x-axis' : mode === 'N²' ? 'image: the x-axis · kernel: the plane z = 0' : 'N³ = 0: everything goes to the origin'}</div>`;
		status.textContent = mode === 'exp(tN)' ? 'volume preserved: det exp(tN) = 1' : `N ≠ 0, N² ≠ 0, N³ = 0`;
	}

	function resize(): void {
		const w = Math.max(320, body.clientWidth - 36);
		renderer.setSize(w, HEIGHT);
		camera.aspect = w / HEIGHT;
		camera.updateProjectionMatrix();
	}
	new ResizeObserver(resize).observe(body);
	resize();

	const btns = MODES.map((m) =>
		button(fig.controls, m, (b) => {
			mode = m;
			clock = 0;
			btns.forEach((x) => x.classList.toggle('on', x === b));
		}),
	);
	btns[0].classList.add('on');
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	spacer(fig.controls);
	const status = readout(fig.controls);

	whenVisible(renderer.domElement, (_t, dt) => {
		if (playing) clock += dt;
		const { m, s } = current();
		place(m);
		describe(m, s);
		controls.update();
		renderer.render(scene, camera);
	});
}
