import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import './style.css';

// --- Renderer, scene, camera ---------------------------------------------

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(4, 3, 5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2));
const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(3, 5, 2);
scene.add(dirLight);

scene.add(new THREE.GridHelper(10, 10, 0x444444, 0x222222));

// --- Objects ---------------------------------------------------------------

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

// The interpolated cube, with local axes so its orientation is readable
const cube = new THREE.Mesh(
	boxGeometry,
	new THREE.MeshStandardMaterial({ color: 0x4f8cff, roughness: 0.4 })
);
cube.add(new THREE.AxesHelper(1.2));
scene.add(cube);

// Wireframe ghosts showing the start and end orientations
function createGhost(color: number): THREE.LineSegments {
	const ghost = new THREE.LineSegments(
		new THREE.EdgesGeometry(boxGeometry),
		new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 })
	);
	ghost.scale.setScalar(1.05);
	scene.add(ghost);
	return ghost;
}

const startGhost = createGhost(0x44ff88);
const endGhost = createGhost(0xff5566);

// Arrow along the rotation axis of the delta quaternion (start -> end)
const axisArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1.8, 0xffcc00);
scene.add(axisArrow);

// --- Quaternion state ----------------------------------------------------

const params = {
	start: { x: 0, y: 0, z: 0 }, // Euler degrees, only used as a friendly input
	end: { x: 45, y: 120, z: 30 },
	t: 0,
	animate: true,
	speed: 0.5,
	shortestPath: true,
	showGhosts: true,
};

const qStart = new THREE.Quaternion();
const qEnd = new THREE.Quaternion();
const qDelta = new THREE.Quaternion();
const euler = new THREE.Euler();
const axis = new THREE.Vector3();

// Readout of the current quaternion, shown in the GUI
const readout = { x: '0', y: '0', z: '0', w: '1', angle: '0°' };

function eulerDegToQuaternion(deg: { x: number; y: number; z: number }, target: THREE.Quaternion): void {
	euler.set(
		THREE.MathUtils.degToRad(deg.x),
		THREE.MathUtils.degToRad(deg.y),
		THREE.MathUtils.degToRad(deg.z)
	);
	target.setFromEuler(euler);
}

function updateKeyframes(): void {
	eulerDegToQuaternion(params.start, qStart);
	eulerDegToQuaternion(params.end, qEnd);

	// q and -q represent the same rotation, so the sign of dot(start, end)
	// picks the hemisphere: positive = short way round, negative = long way
	const wantPositive = params.shortestPath;
	if ((qStart.dot(qEnd) >= 0) !== wantPositive) {
		qEnd.set(-qEnd.x, -qEnd.y, -qEnd.z, -qEnd.w);
	}

	startGhost.quaternion.copy(qStart);
	endGhost.quaternion.copy(qEnd);

	// delta = end * start^-1, the rotation that carries start onto end;
	// its w equals dot(start, end), so the angle is > 180° on the long path
	qDelta.copy(qEnd).multiply(qStart.clone().invert()).normalize();
	const angle = 2 * Math.acos(THREE.MathUtils.clamp(qDelta.w, -1, 1));
	const s = Math.sqrt(1 - qDelta.w * qDelta.w);
	if (s > 1e-6) {
		axis.set(qDelta.x, qDelta.y, qDelta.z).divideScalar(s);
		axisArrow.setDirection(axis);
		axisArrow.visible = true;
	} else {
		axisArrow.visible = false;
	}
	readout.angle = `${THREE.MathUtils.radToDeg(angle).toFixed(1)}°`;
}

function applySlerp(): void {
	// Quaternion.slerp always picks the shortest path, so the "long way"
	// demo interpolates manually without the hemisphere check
	if (params.shortestPath) {
		cube.quaternion.slerpQuaternions(qStart, qEnd, params.t);
	} else {
		const out = [0, 0, 0, 1];
		slerpNoFlip(qStart.toArray(), qEnd.toArray(), params.t, out);
		cube.quaternion.fromArray(out);
	}

	const q = cube.quaternion;
	readout.x = q.x.toFixed(3);
	readout.y = q.y.toFixed(3);
	readout.z = q.z.toFixed(3);
	readout.w = q.w.toFixed(3);
}

// Plain slerp without the hemisphere check, to show the long-path rotation
function slerpNoFlip(a: number[], b: number[], t: number, out: number[]): void {
	let cos = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
	cos = THREE.MathUtils.clamp(cos, -1, 1);
	const theta = Math.acos(cos);
	const sin = Math.sin(theta);
	let wa = 1 - t;
	let wb = t;
	if (sin > 1e-6) {
		wa = Math.sin((1 - t) * theta) / sin;
		wb = Math.sin(t * theta) / sin;
	}
	for (let i = 0; i < 4; i++) out[i] = wa * a[i] + wb * b[i];
}

// --- GUI ---------------------------------------------------------------------

const gui = new GUI({ title: 'Quaternion slerp' });

const onKeyframeChange = (): void => {
	updateKeyframes();
	applySlerp();
};

const startFolder = gui.addFolder('Start (Euler °)');
startFolder.add(params.start, 'x', -180, 180, 1).onChange(onKeyframeChange);
startFolder.add(params.start, 'y', -180, 180, 1).onChange(onKeyframeChange);
startFolder.add(params.start, 'z', -180, 180, 1).onChange(onKeyframeChange);

const endFolder = gui.addFolder('End (Euler °)');
endFolder.add(params.end, 'x', -180, 180, 1).onChange(onKeyframeChange);
endFolder.add(params.end, 'y', -180, 180, 1).onChange(onKeyframeChange);
endFolder.add(params.end, 'z', -180, 180, 1).onChange(onKeyframeChange);

const playback = gui.addFolder('Playback');
playback.add(params, 't', 0, 1, 0.001).listen().onChange(applySlerp);
playback.add(params, 'animate');
playback.add(params, 'speed', 0.05, 2, 0.05);
playback.add(params, 'shortestPath').name('shortest path').onChange(onKeyframeChange);
playback.add(params, 'showGhosts').name('show ghosts').onChange((v: boolean) => {
	startGhost.visible = endGhost.visible = v;
});

const info = gui.addFolder('Current quaternion');
for (const key of ['x', 'y', 'z', 'w', 'angle'] as const) {
	info.add(readout, key).name(key === 'angle' ? 'Δ angle' : key).disable().listen();
}

// --- Loop --------------------------------------------------------------------

const timer = new THREE.Timer();
let phase = 0;

updateKeyframes();
applySlerp();

renderer.setAnimationLoop((timestamp) => {
	timer.update(timestamp);

	if (params.animate) {
		// Ping-pong t between 0 and 1 with an ease-in-out curve
		phase += timer.getDelta() * params.speed;
		params.t = 0.5 - 0.5 * Math.cos(phase * Math.PI);
		applySlerp();
	}

	controls.update();
	renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});
