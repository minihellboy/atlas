import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { demos, findDemo } from './demos';
import { mountNav } from './nav';
import './style.css';

// Each demo lives in its own module and is loaded on demand via the URL hash
const current = findDemo(location.hash.slice(1)) ?? demos[0];

mountNav('lab', current.name, `three r${THREE.REVISION}`);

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

const gui = new GUI({ title: current.title });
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

const { setup } = await current.load();
const demo = setup({ renderer, scene, camera, controls, gui });

// On phones the panel would cover most of the scene: start it collapsed
if (innerWidth < 700) gui.close();

const timer = new THREE.Timer();

renderer.setAnimationLoop((timestamp) => {
	timer.update(timestamp);
	demo.update?.(timer.getDelta());
	controls.update();

	if (demo.render) demo.render();
	else renderer.render(scene, camera);
});
