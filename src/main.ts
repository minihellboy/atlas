import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import type { DemoSetup } from './types';
import './style.css';

// Each demo lives in its own module and is loaded on demand via the URL hash
const demos = {
	slerp: {
		info: 'Quaternion slerp &mdash; drag to orbit, tweak in the panel',
		load: () => import('./scenes/slerp'),
	},
	hopf: {
		info: 'Hopf fibration &mdash; each circle is the set of unit quaternions that rotate ẑ to one point of S²',
		load: () => import('./scenes/hopf'),
	},
	belt: {
		info: 'Belt trick &mdash; π₁(SO(3)) = Z/2: a 360° twist cannot be undone with the object held fixed, a 720° twist can',
		load: () => import('./scenes/belt'),
	},
	percolation: {
		info: 'Percolation on Z³ &mdash; open edges in an L³ box, largest cluster in gold; θ<sub>L</sub>(p) jumps near p<sub>c</sub> (≈ 0.2488 bond, 0.3116 site)',
		load: () => import('./scenes/percolation'),
	},
	unitdistance: {
		info: 'Erdős unit distance problem &mdash; lattices rescaled so their most popular distance √m is 1; pairs counted exactly',
		load: () => import('./scenes/unitdistance'),
	},
	zeta: {
		info: 'Riemann zeta over the critical strip &mdash; height log|&zeta;(s)|, hue arg &zeta;(s); white dots are zeros on Re s = &frac12;',
		load: () => import('./scenes/zeta'),
	},
	fourcolor: {
		info: 'Four-coloring a map on the sphere &mdash; greedy + Kempe chain swaps on a spherical Voronoi map',
		load: () => import('./scenes/fourcolor'),
	},
	symplectic: {
		info: 'Chirikov standard map &mdash; an area-preserving (symplectic) map of the torus; click the surface to add an orbit',
		load: () => import('./scenes/symplectic'),
	},
	vortex: {
		info: 'Vortex filaments &mdash; regularized Biot&ndash;Savart dynamics of concentrated vorticity (an illustration, not a blowup simulation)',
		load: () => import('./scenes/vortex'),
	},
	condorcet: {
		info: "Condorcet's paradox &mdash; transitive voters, cyclic majority; click stacks to add voters (shift+click removes)",
		load: () => import('./scenes/condorcet'),
	},
	kakeya: {
		info: 'Kakeya needle problem &mdash; turning a unit needle in ever smaller area, and Kakeya sets in R³',
		load: () => import('./scenes/kakeya'),
	},
} satisfies Record<string, { info: string; load: () => Promise<{ setup: DemoSetup }> }>;

type DemoName = keyof typeof demos;

const hash = location.hash.slice(1);
const current: DemoName = hash in demos ? (hash as DemoName) : 'slerp';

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

const gui = new GUI({ title: 'Quaternions' });
gui.add({ demo: current }, 'demo', Object.keys(demos)).onChange((name: string) => {
	location.hash = name;
});
window.addEventListener('hashchange', () => location.reload());

document.getElementById('info')!.innerHTML = demos[current].info;

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Load demo and run loop --------------------------------------------------

const { setup } = await demos[current].load();
const demo = setup({ renderer, scene, camera, controls, gui });

const timer = new THREE.Timer();

renderer.setAnimationLoop((timestamp) => {
	timer.update(timestamp);
	demo.update?.(timer.getDelta());
	controls.update();

	if (demo.render) demo.render();
	else renderer.render(scene, camera);
});
