import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { demos, findDemo, labHref } from './demos';
import type { LabBridge } from './lab/bridge';
import { mountNav } from './nav';
import './style.css';

// Each demo lives in its own module and is loaded on demand via the URL hash.
// With ?embed the scene runs bare, as the stage of its lab page (src/lab/shell.ts):
// no nav bar, no caption, the control panel in the site's style, and a small
// bridge on window.__lab through which the page scripts the scene.
const embed = new URLSearchParams(location.search).has('embed');
const current = findDemo(location.hash.slice(1)) ?? demos[0];

// Demos with their own page keep their old #name links working
// (and a demo without a scene module has nothing to embed)
if ((current.page && !embed) || !current.load) {
	(embed ? window.top ?? window : window).location.replace(labHref(current));
	await new Promise(() => {}); // build nothing while the browser navigates away
}

if (embed) document.body.classList.add('embed');
else mountNav('lab', current.name, `three r${THREE.REVISION}`);

// --- Shared renderer, scene, camera ------------------------------------------

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const gui = new GUI({ title: embed ? 'Controls' : current.title });
// The nav bar only changes the hash; each demo starts from a fresh page
window.addEventListener('hashchange', () => location.reload());

document.getElementById('info')!.innerHTML = current.info;
document.title = `${current.title} · Quaternions Lab`;

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Load demo and run loop --------------------------------------------------

const { setup } = await current.load!(); // demos without one were sent to their page above
const demo = setup({ renderer, scene, camera, controls, gui });

// On phones the panel would cover most of the scene: start it collapsed
if (innerWidth < 700) gui.close();

if (embed) {
	// A control is addressed by its label, or 'Folder/label' when labels repeat
	const lookup = (name: string) => {
		const all = gui.controllersRecursive();
		const exact = all.find((c) => c._name === name || c.property === name);
		if (exact || !name.includes('/')) return exact;
		const [folder, label] = name.split('/');
		return all.find((c) => (c._name === label || c.property === label) && c.parent._title === folder);
	};
	const find = (name: string) => {
		const match = lookup(name);
		if (!match) console.warn(`lab bridge: no control named "${name}"`);
		return match;
	};
	const users: (() => void)[] = [];
	for (const type of ['pointerdown', 'wheel', 'keydown'] as const) addEventListener(type, (e) => e.isTrusted && users.forEach((f) => f()), { capture: true, passive: true });
	const bridge: LabBridge = {
		set(name, value, finish = true) {
			const c = find(name);
			if (!c || c.getValue() === value) return;
			c.setValue(value);
			if (finish) (c as unknown as { _callOnFinishChange(): void })._callOnFinishChange();
		},
		get: (name) => find(name)?.getValue(),
		has: (name) => !!lookup(name),
		press(name) {
			const c = find(name);
			if (!c) return;
			(c.getValue() as () => void).call(c.object);
			(c as unknown as { _callOnChange(): void })._callOnChange();
		},
		view(position, target) {
			camera.position.set(...position);
			if (target) controls.target.set(...target);
			controls.update();
		},
		getView: () => ({ position: camera.position.toArray(), target: controls.target.toArray() }),
		onUser: (f) => void users.push(f),
		panel: (open) => (open ? gui.open() : gui.close()),
	};
	(window as unknown as { __lab: LabBridge }).__lab = bridge;
}

const timer = new THREE.Timer();

renderer.setAnimationLoop((timestamp) => {
	timer.update(timestamp);
	demo.update?.(timer.getDelta());
	controls.update();

	if (demo.render) demo.render();
	else renderer.render(scene, camera);
});
