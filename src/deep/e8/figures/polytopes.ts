import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { button, readout, slider, spacer, whenVisible } from '../../figure';
import { select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { closure, gold, gqkey, gqmul, gqnum, hurwitzUnits, icosianUnits, order, PHI, type GQ } from '../math';

const HEIGHT = 480;
const SEG = 12; // samples per great-circle edge
const CLIP = 7; // hide projected segments beyond this radius

type V4 = [number, number, number, number];

const qmul = (a: V4, b: V4): V4 => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const dot4 = (a: V4, b: V4): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
// exp(t n) for a unit pure quaternion n
const expq = (t: number, n: [number, number, number]): V4 => [Math.cos(t), Math.sin(t) * n[0], Math.sin(t) * n[1], Math.sin(t) * n[2]];

interface Poly {
	name: string;
	units: GQ[];
	v: V4[];
	edges: [number, number][];
	fibre: number[]; // Hopf fibre (left coset of ⟨g⟩) of each vertex
	fibres: number;
	fibreLen: number;
	axis: [number, number, number]; // pure part of g, normalised
	check: ReturnType<typeof closure>;
	degree: number;
}

// A point of S³ as far as possible from every vertex (sampled), rotated to the
// projection pole −1 so that the static picture has no vertex at infinity
function deepHoleFrame(v: V4[]): V4 {
	let seed = 12345;
	const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
	let best: V4 = [1, 0, 0, 0], bestD = -Infinity;
	for (let s = 0; s < 4000; s++) {
		const c: V4 = [rnd(), rnd(), rnd(), rnd()];
		const n = Math.hypot(...c);
		for (let i = 0; i < 4; i++) c[i] /= n;
		const d = -Math.max(...v.map((x) => dot4(x, c)));
		if (d > bestD) (bestD = d, best = c);
	}
	// v ↦ −v c̄ sends c to −1 and permutes nothing else: an isometry of S³
	return [best[0], -best[1], -best[2], -best[3]];
}

function build(name: string, units: GQ[], g: GQ, edgeDot: number): Poly {
	const raw = units.map((u) => gqnum(u) as V4);
	const cb = deepHoleFrame(raw);
	const v = raw.map((x) => qmul(x, cb).map((t) => -t) as V4);
	const edges: [number, number][] = [];
	for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) if (Math.abs(dot4(v[a], v[b]) - edgeDot) < 1e-9) edges.push([a, b]);
	// Fibres: the left cosets {gᵏ u}, computed exactly
	const index = new Map(units.map((u, i) => [gqkey(u), i]));
	const fibre = new Array<number>(units.length).fill(-1);
	let fibres = 0;
	const len = order(g);
	for (let i = 0; i < units.length; i++) {
		if (fibre[i] >= 0) continue;
		let p = units[i];
		for (let k = 0; k < len; k++) {
			fibre[index.get(gqkey(p))!] = fibres;
			p = gqmul(g, p);
		}
		fibres++;
	}
	const gn = gqnum(g);
	const s = Math.hypot(gn[1], gn[2], gn[3]);
	return {
		name, units, v, edges, fibre, fibres, fibreLen: len,
		axis: [gn[1] / s, gn[2] / s, gn[3] / s],
		check: closure(units),
		degree: (2 * edges.length) / units.length,
	};
}

// Figure 2: the unit Hurwitz quaternions (24-cell) and unit icosians (600-cell)
// in S³, stereographically projected. Edges are great-circle arcs between
// nearest neighbours; coloured edges are the Hopf fibres, the cosets of a
// cyclic subgroup. Rotation is quaternion multiplication, v ↦ q_L v q_R.
export function polytopeFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Unit quaternion integers: the 24-cell and the 600-cell',
		`Each vertex is a unit quaternion, projected stereographically from ${tex`S^3`} to space; each edge is the great-circle arc to a nearest neighbour. The 24 Hurwitz units form the <b>24-cell</b> (8 neighbours each, at angle 60°), the 120 unit icosians the <b>600-cell</b> (12 neighbours, at 36°). Both sets are groups, and the page checks this exactly: all ${tex`24^2`} and ${tex`120^2`} products are multiplied in ${tex`\mathbb{Z}[\varphi]`} and land back in the set. Coloured: the Hopf fibres, the cosets ${tex`\{g^k u\}`} of a cyclic subgroup (order 6 in the 24-cell, order 10 in the 600-cell); they are great circles made of edges, and the 600-cell splits into 12 linked decagons. Left multiplication by ${tex`e^{t\mathbf{n}}`} along the fibre axis slides every fibre along itself; right multiplication moves the fibres as rigid circles. Drag to turn the view.`,
	);
	const body = fig.body;
	body.style.padding = '0';
	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setPixelRatio(Math.min(2, devicePixelRatio));
	renderer.setClearColor('#111117');
	body.appendChild(renderer.domElement);
	renderer.domElement.style.display = 'block';

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 200);
	camera.position.set(0, 1.0, 6.2);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = true;

	const polys = [
		build('24-cell', hurwitzUnits(), [gold(1, 0, 1), gold(1, 0, 1), gold(1, 0, 1), gold(1, 0, 1)], 0.5),
		build('600-cell', icosianUnits(), [gold(0, 1, 1), gold(1, 0, 1), gold(-1, 1, 1), gold(0, 0)], PHI / 2),
	];

	const fibreMat = new THREE.LineBasicMaterial({ vertexColors: true });
	const edgeMat = new THREE.LineBasicMaterial({ color: '#59607a', transparent: true, opacity: 0.25 });
	const pointMat = new THREE.PointsMaterial({ color: '#e4e4ee', size: 0.09 });
	const fibreLines = new THREE.LineSegments(new THREE.BufferGeometry(), fibreMat);
	const edgeLines = new THREE.LineSegments(new THREE.BufferGeometry(), edgeMat);
	const points = new THREE.Points(new THREE.BufferGeometry(), pointMat);
	scene.add(edgeLines, fibreLines, points);

	let poly = polys[1];
	let showFibres = true;
	let mode = 0; // 0 left, 1 right, 2 double
	let t = 0;
	let fibreEdges: [number, number][] = [];
	let otherEdges: [number, number][] = [];

	function choose(i: number): void {
		poly = polys[i];
		fibreEdges = poly.edges.filter(([a, b]) => poly.fibre[a] === poly.fibre[b]);
		otherEdges = poly.edges.filter(([a, b]) => poly.fibre[a] !== poly.fibre[b]);
		fibreLines.geometry.dispose();
		edgeLines.geometry.dispose();
		points.geometry.dispose();
		fibreLines.geometry = new THREE.BufferGeometry();
		fibreLines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fibreEdges.length * SEG * 6), 3));
		const col = new Float32Array(fibreEdges.length * SEG * 6);
		const c = new THREE.Color();
		fibreEdges.forEach(([a], k) => {
			c.setHSL((poly.fibre[a] / poly.fibres) * 0.92, 0.75, 0.6);
			for (let s = 0; s < SEG * 2; s++) col.set([c.r, c.g, c.b], (k * SEG * 2 + s) * 3);
		});
		fibreLines.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
		edgeLines.geometry = new THREE.BufferGeometry();
		edgeLines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(otherEdges.length * SEG * 6), 3));
		points.geometry = new THREE.BufferGeometry();
		points.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(poly.v.length * 3), 3));
		const ch = poly.check;
		info.innerHTML = `${poly.name}: ${poly.v.length} units · ${ch.products.toLocaleString('en')} products computed exactly in ℤ[φ]: ${ch.closed && ch.identity && ch.inverses ? 'closed under multiplication and inverses ✓' : 'NOT closed ✗'} · ${poly.edges.length} edges, ${poly.degree} neighbours each · ${poly.fibres} Hopf fibres of ${poly.fibreLen} vertices`;
		update();
	}

	// Rotated, stereographically projected point (pole at −1)
	const out = new THREE.Vector3();
	function project(q: V4, target: Float32Array, k: number): number {
		const d = 1 + q[0];
		if (d < 1e-6) {
			// The pole itself: park it far away, it is clipped anyway
			target[k] = target[k + 1] = 0;
			target[k + 2] = 1e4;
			return Infinity;
		}
		const r = 1 / d;
		out.set(q[1] * r, q[3] * r, q[2] * r).multiplyScalar(1.15);
		target[k] = out.x;
		target[k + 1] = out.y;
		target[k + 2] = out.z;
		return out.length();
	}

	function rotated(): V4[] {
		const n = poly.axis;
		const other: [number, number, number] = [n[1], n[2], n[0]];
		const qL = mode === 1 ? ([1, 0, 0, 0] as V4) : expq(t, n);
		const qR = mode === 0 ? ([1, 0, 0, 0] as V4) : expq(mode === 2 ? 0.6 * t : t, other);
		return poly.v.map((v) => qmul(qmul(qL, v), qR));
	}

	function fillArcs(edges: [number, number][], V: V4[], pos: Float32Array): void {
		const a4: V4 = [0, 0, 0, 0];
		const tmp = new Float32Array(3);
		let k = 0;
		for (const [a, b] of edges) {
			const A = V[a], B = V[b];
			const om = Math.acos(Math.max(-1, Math.min(1, dot4(A, B))));
			let prevR = 0;
			const prev = new Float32Array(3);
			for (let s = 0; s <= SEG; s++) {
				const u = s / SEG;
				const wa = Math.sin((1 - u) * om) / Math.sin(om), wb = Math.sin(u * om) / Math.sin(om);
				for (let i = 0; i < 4; i++) a4[i] = wa * A[i] + wb * B[i];
				const r = project(a4, tmp, 0);
				if (s > 0) {
					const ok = r < CLIP && prevR < CLIP;
					pos.set(ok ? prev : tmp, k);
					pos.set(tmp, k + 3);
					k += 6;
				}
				prev.set(tmp);
				prevR = r;
			}
		}
	}

	function update(): void {
		const V = rotated();
		fillArcs(fibreEdges, V, fibreLines.geometry.getAttribute('position').array as Float32Array);
		fillArcs(otherEdges, V, edgeLines.geometry.getAttribute('position').array as Float32Array);
		const pp = points.geometry.getAttribute('position').array as Float32Array;
		V.forEach((v, i) => {
			if (project(v, pp, 3 * i) > CLIP) pp.set([0, 0, 1e4], 3 * i);
		});
		fibreLines.geometry.getAttribute('position').needsUpdate = true;
		edgeLines.geometry.getAttribute('position').needsUpdate = true;
		points.geometry.getAttribute('position').needsUpdate = true;
		fibreLines.visible = showFibres;
		edgeMat.color.set(showFibres ? '#59607a' : '#9aa3c4');
		edgeMat.opacity = showFibres ? 0.25 : 0.55;
		// Fibre edges stay visible, uncoloured, when fibres are off
		if (!showFibres) fillArcs(poly.edges, V, edgeLines.geometry.getAttribute('position').array as Float32Array);
	}

	select(fig.controls, 'Polytope', polys.map((p) => p.name), (i) => {
		if (!showFibres) setFibres(true);
		choose(i);
	}).selectedIndex = 1;
	select(fig.controls, 'Rotation', ['left: e^{tn} · v', 'right: v · e^{tm}', 'double: e^{tn} · v · e^{0.6tm}'], (i) => {
		mode = i;
		update();
	});
	const fibreButton = button(fig.controls, 'Hopf fibres', () => setFibres(!showFibres));
	function setFibres(on: boolean): void {
		showFibres = on;
		fibreButton.classList.toggle('on', on);
		// When fibres are off every edge goes in the plain buffer, which must be large enough
		edgeLines.geometry.dispose();
		edgeLines.geometry = new THREE.BufferGeometry();
		edgeLines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((on ? otherEdges : poly.edges).length * SEG * 6), 3));
		update();
	}
	fibreButton.classList.add('on');
	const angle = slider(fig.controls, 't', { min: 0, max: 6.283, step: 0.01, value: 0, format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°` }, (v) => {
		t = v;
		update();
	});
	spacer(fig.controls);
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let playing = !reduced.matches;
	const play = button(fig.controls, playing ? 'Pause' : 'Play', () => {
		playing = !playing;
		play.textContent = playing ? 'Pause' : 'Play';
	});
	const info = readout(fig.controls);
	choose(1);

	const resize = (): void => {
		const w = body.clientWidth;
		renderer.setSize(w, HEIGHT);
		camera.aspect = w / HEIGHT;
		camera.updateProjectionMatrix();
	};
	new ResizeObserver(resize).observe(body);
	resize();

	whenVisible(body, (_, dt) => {
		if (playing && !reduced.matches) {
			t = (t + dt * 0.25) % (2 * Math.PI);
			angle.value = String(t);
			angle.nextElementSibling!.textContent = `${((t * 180) / Math.PI).toFixed(0)}°`;
			update();
		}
		controls.update();
		renderer.render(scene, camera);
	});
}
