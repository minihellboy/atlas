import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, readout } from '../../figure';
import { playback, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { TETRA, TETRA_PIECE_D2 } from '../math';

const HEIGHT = 420;
const COLORS = ['#f2c14e', '#5fd3a6', '#6fb3f2', '#f07a6e'];
type V3 = [number, number, number];

const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
	const n = Math.hypot(...a);
	return [a[0] / n, a[1] / n, a[2] / n];
};

// Fibonacci points on the sphere, used to measure piece diameters
function fib(n: number): V3[] {
	const out: V3[] = [];
	for (let k = 0; k < n; k++) {
		const z = 1 - (2 * (k + 0.5)) / n, r = Math.sqrt(1 - z * z), a = k * 2.399963229728653;
		out.push([r * Math.cos(a), r * Math.sin(a), z]);
	}
	return out;
}

// Figure 2: the unit sphere cut into four pieces of smaller diameter by a
// tetrahedron, and three pieces failing: with three sites, one Voronoi piece
// always contains a pair of antipodal points (Lyusternik–Schnirelmann–Borsuk)
export function sphereFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'The sphere in ℝ³: four pieces suffice, three never do',
		`Four pieces: project the faces of a regular tetrahedron onto the sphere. Each piece is a spherical triangle; its farthest pair is a corner and the midpoint of the opposite side, at distance ${tex`\sqrt{2 + 2/\sqrt3} \approx 1.78 < 2`}. Three pieces: the sphere is split among three sites (black dots) by nearest distance; <i>Random sites</i> moves them. However the three are placed, one piece contains a point ${tex`x`} together with ${tex`-x`} (white segment), so its diameter is the full 2. This is the Lyusternik–Schnirelmann form of the Borsuk–Ulam theorem: ${tex`S^{n-1}`} cannot be covered by ${tex`n`} closed sets none of which contains antipodal points. Cones over the pieces cut the ball the same way, so the ball also needs ${tex`n + 1`}. Drag to rotate.`,
	);
	const body = document.createElement('div');
	body.className = 'borsuk-sphere';
	fig.body.appendChild(body);
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	renderer.domElement.style.display = 'block';
	body.appendChild(renderer.domElement);
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
	camera.position.set(2.6, 1.7, 3.2);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	scene.add(new THREE.AmbientLight(0xffffff, 1.1));
	const light = new THREE.DirectionalLight(0xffffff, 1.6);
	light.position.set(3, 4, 5);
	scene.add(light);

	const geo = new THREE.IcosahedronGeometry(1, 48);
	const pos = geo.attributes.position;
	const colors = new Float32Array(pos.count * 3);
	geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	const sphere = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
	const group = new THREE.Group();
	group.add(sphere);
	scene.add(group);
	const extras = new THREE.Group();
	group.add(extras);

	const samples = fib(2400);
	let sites: V3[] = TETRA.map((t) => [-t[0], -t[1], -t[2]] as V3);
	let mode = 4;
	const out = readout(fig.controls);

	const region = (p: V3): number => {
		let best = 0, bd = -Infinity;
		sites.forEach((s, i) => {
			const d = dot(s, p);
			if (d > bd) (bd = d, best = i);
		});
		return best;
	};

	function rebuild(): void {
		const c = new THREE.Color();
		for (let i = 0; i < pos.count; i++) {
			const p: V3 = [pos.getX(i), pos.getY(i), pos.getZ(i)];
			c.set(COLORS[region(p)]);
			colors[i * 3] = c.r;
			colors[i * 3 + 1] = c.g;
			colors[i * 3 + 2] = c.b;
		}
		geo.attributes.color.needsUpdate = true;
		extras.clear();
		// Site markers
		for (const s of sites) {
			const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: 0x111117 }));
			m.position.set(s[0] * 1.01, s[1] * 1.01, s[2] * 1.01);
			extras.add(m);
		}
		// Piece diameters from samples, and an antipodal pair if one piece has one
		const reg = samples.map(region);
		const diam = sites.map(() => 0);
		for (let i = 0; i < samples.length; i++)
			for (let j = i + 1; j < samples.length; j++) {
				if (reg[i] !== reg[j]) continue;
				const a = samples[i], b = samples[j];
				const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
				if (d > diam[reg[i]]) diam[reg[i]] = d;
			}
		let anti: V3 | null = null, depth = -Infinity;
		if (mode === 3)
			for (const p of samples) {
				const k = region(p);
				const q: V3 = [-p[0], -p[1], -p[2]];
				if (region(q) !== k) continue;
				// prefer the pair deepest inside its piece
				const margin = Math.min(...sites.map((s, i) => (i === k ? Infinity : dot(sites[k], p) - dot(s, p))), ...sites.map((s, i) => (i === k ? Infinity : dot(sites[k], q) - dot(s, q))));
				if (margin > depth) (depth = margin, anti = p);
			}
		if (anti) {
			const a = new THREE.Vector3(...anti);
			const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone().multiplyScalar(1.25), a.clone().multiplyScalar(-1.25)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
			extras.add(line);
			for (const s of [1, -1]) {
				const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
				m.position.copy(a).multiplyScalar(s * 1.01);
				extras.add(m);
			}
		}
		const fmt = (d: number): string => Math.sqrt(d).toFixed(3);
		out.innerHTML =
			mode === 4
				? `4 pieces · sampled diameters ${diam.map(fmt).join(', ')} · exact: √(2 + 2/√3) = ${Math.sqrt(TETRA_PIECE_D2).toFixed(3)} < 2 ✓`
				: `3 pieces · sampled diameters ${diam.map(fmt).join(', ')} · ${anti ? `the ${['gold', 'green', 'blue'][region(anti)]} piece contains x and −x: diameter 2` : 'antipodal pair on a boundary: closed pieces share it, diameter 2'}`;
	}

	const modeButtons = [
		button(fig.controls, 'Four pieces', () => setMode(4)),
		button(fig.controls, 'Three pieces', () => setMode(3)),
	];
	button(fig.controls, 'Random sites', () => {
		const n = mode;
		sites = Array.from({ length: n }, () => unit([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1]));
		rebuild();
	});
	function setMode(n: number): void {
		mode = n;
		modeButtons.forEach((b, i) => b.classList.toggle('on', [4, 3][i] === n));
		sites = n === 4 ? TETRA.map((t) => [-t[0], -t[1], -t[2]] as V3) : [unit([1, 0.2, 0.55]), unit([-0.6, 0.85, -0.1]), unit([-0.3, -0.9, 0.35])];
		rebuild();
	}
	playback(fig.controls, body, (dt) => {
		group.rotation.y += dt * 0.25;
	});

	const resize = (): void => {
		const w = body.clientWidth;
		const h = Math.min(HEIGHT, Math.max(300, w * 0.75));
		renderer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(body);
	resize();
	setMode(4);
	let visible = false;
	new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(body);
	const loop = (): void => {
		if (visible) {
			controls.update();
			renderer.render(scene, camera);
		}
		requestAnimationFrame(loop);
	};
	requestAnimationFrame(loop);
}
