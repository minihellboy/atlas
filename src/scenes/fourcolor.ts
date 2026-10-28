import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';
import { buildSphereMap, lloydStep, mulberry32, randomSpherePoints, type SphereMap } from './fourcolor/geometry';
import { fourColor, isProperColoring, type ColorEvent, type ColoringResult } from './fourcolor/coloring';

// A map on the sphere: the Voronoi cells of random sites are the countries,
// and two countries are neighbours iff they share a border edge. The
// neighbour graph is the spherical Delaunay triangulation (see geometry.ts),
// a maximal planar graph, so the Four Color Theorem applies. We color it with
// the classic greedy + Kempe chain method (see coloring.ts) and replay the
// algorithm's log step by step.
//
// Euler's formula V - E + F = 2 with 3F = 2E (every face a triangle) gives
// E = 3V - 6, so the degrees sum to 6V - 12, i.e. Σ (6 - deg) = 12: however
// the map is drawn, the "curvature defects" away from hexagons add up to 12.

const PALETTE = [0xe2574c, 0xf2c14e, 0x5fad56, 0x4d7ea8].map((c) => new THREE.Color(c));
const UNCOLORED = new THREE.Color(0x3a3f4b);

// Defect view: countries with fewer than 6 neighbours are warm, more are cool
function defectColor(deg: number, out: THREE.Color): THREE.Color {
	if (deg <= 4) return out.set(0xffd23d);
	if (deg === 5) return out.set(0xff7a3d);
	if (deg === 6) return out.set(0x2b2f38);
	if (deg === 7) return out.set(0x3dc6ff);
	return out.set(0x8a6cff);
}

const BORDER_R = 1.0015;
const GRAPH_R = 1.004;

// Points along the great-circle arc a -> b (normalised lerp stays on the arc)
function pushArc(out: number[], a: ArrayLike<number>, ai: number, b: ArrayLike<number>, bi: number, r: number, step: number): void {
	const ax = a[ai], ay = a[ai + 1], az = a[ai + 2];
	const bx = b[bi], by = b[bi + 1], bz = b[bi + 2];
	const angle = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by + az * bz)));
	const m = Math.max(1, Math.ceil(angle / step));
	let px = ax * r, py = ay * r, pz = az * r;
	for (let s = 1; s <= m; s++) {
		const t = s / m;
		const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
		const k = r / (Math.hypot(x, y, z) || 1);
		out.push(px, py, pz, x * k, y * k, z * k);
		px = x * k;
		py = y * k;
		pz = z * k;
	}
}

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ scene, camera, gui }) => {
	camera.position.set(0, 0.9, 3.3);
	scene.background = new THREE.Color(0x0d0f14);

	scene.add(new THREE.HemisphereLight(0xffffff, 0x30343c, 1.6));
	const sun = new THREE.DirectionalLight(0xffffff, 1.6);
	scene.add(sun);

	const params = {
		countries: 400,
		seed: 1,
		lloyd: 5,
		playing: true,
		speed: 30, // algorithm steps per second
		follow: true, // turn the globe toward the country being processed
		rotate: true,
		rotateSpeed: 0.15,
		borders: true,
		defects: false,
		delaunay: false,
	};

	const globe = new THREE.Group();
	scene.add(globe);

	const countryMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
	const countries = new THREE.Mesh(new THREE.BufferGeometry(), countryMaterial);
	globe.add(countries);

	// Ocean-dark core so hairline gaps never show the background
	globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.995, 48, 24), new THREE.MeshBasicMaterial({ color: 0x15171c })));

	const borderMaterial = new LineMaterial({ color: 0x101217, linewidth: 1.6 });
	const borders = new LineSegments2(new LineSegmentsGeometry(), borderMaterial);
	globe.add(borders);

	const graphMaterial = new LineMaterial({ color: 0xffffff, linewidth: 1.2, transparent: true, opacity: 0.75 });
	const graph = new LineSegments2(new LineSegmentsGeometry(), graphMaterial);
	globe.add(graph);

	const dotGeometry = new THREE.IcosahedronGeometry(1, 1);
	const dotMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
	let dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, 1);
	globe.add(dots);

	// Marks the country the algorithm is stuck on during a Kempe swap
	const stuckMarker = new THREE.Mesh(
		new THREE.RingGeometry(0.75, 1, 32),
		new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide })
	);
	stuckMarker.renderOrder = 2;
	globe.add(stuckMarker);

	// --- HUD ---------------------------------------------------------------------

	const hud = document.createElement('div');
	Object.assign(hud.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		maxWidth: '360px',
		padding: '10px 12px',
		background: 'rgba(13, 15, 20, 0.82)',
		border: '1px solid #2a2e38',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	document.body.appendChild(hud);

	const swatch = (c: THREE.Color | number): string =>
		`<span style="display:inline-block;width:9px;height:9px;border-radius:2px;margin:0 3px 0 1px;background:#${new THREE.Color(c).getHexString()}"></span>`;

	// --- Map state ---------------------------------------------------------------

	let map: SphereMap;
	let result: ColoringResult;
	let events: ColorEvent[] = [];
	let degree = new Int32Array(0);
	let cellStart = new Int32Array(0); // vertex range of each country in the mesh

	// Replay state
	let state = new Int8Array(0); // displayed color per country, -1 = none
	let cur = new Float32Array(0); // displayed rgb
	let flash = new Float32Array(0); // 0..1 white highlight
	let active = new Int32Array(0); // countries still animating
	let isActive = new Uint8Array(0);
	let activeCount = 0;
	let eventIndex = 0;
	let acc = 0;
	let hold = 0;
	let colored = 0;
	let swapsShown = 0;
	let markerLife = 0;
	let focus = -1; // country the camera follows

	function rebuild(): void {
		const n = params.countries;
		const rng = mulberry32(params.seed * 7919 + n);
		let points = randomSpherePoints(n, rng);
		map = buildSphereMap(points);
		for (let k = 0; k < params.lloyd; k++) {
			points = lloydStep(map);
			map = buildSphereMap(points);
		}
		result = fourColor(map.adjStart, map.adj, mulberry32(params.seed));
		events = result.events;

		degree = new Int32Array(n);
		for (let i = 0; i < n; i++) degree[i] = map.adjStart[i + 1] - map.adjStart[i];

		buildCountries();
		buildLines();

		state = new Int8Array(n);
		cur = new Float32Array(n * 3);
		flash = new Float32Array(n);
		active = new Int32Array(n);
		isActive = new Uint8Array(n);
		globe.rotation.set(0, 0, 0);
		resetReplay();
	}

	// Each country is a fan of triangles (site, corner k+1, corner k), each
	// subdivided and pushed onto the sphere so large countries stay round
	function buildCountries(): void {
		const { n, points, centers, adjStart, cellFaces } = map;
		const level = Math.min(8, Math.max(1, Math.round(Math.sqrt(40000 / (6 * n)))));
		const triCount = adjStart[n] * level * level;
		const pos = new Float32Array(triCount * 9);
		cellStart = new Int32Array(n + 1);

		let o = 0;
		const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
		const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
		const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

		// Point at barycentric grid position (i, j) of triangle ABC
		const grid = (i: number, j: number, out: THREE.Vector3): THREE.Vector3 =>
			out
				.copy(A)
				.multiplyScalar((level - i - j) / level)
				.addScaledVector(B, i / level)
				.addScaledVector(C, j / level)
				.normalize();

		const emit = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): void => {
			// Keep counter-clockwise winding seen from outside
			e1.subVectors(b, a);
			e2.subVectors(c, a);
			const outward = e1.cross(e2).dot(a) >= 0;
			const q = outward ? b : c, r = outward ? c : b;
			pos[o++] = a.x; pos[o++] = a.y; pos[o++] = a.z;
			pos[o++] = q.x; pos[o++] = q.y; pos[o++] = q.z;
			pos[o++] = r.x; pos[o++] = r.y; pos[o++] = r.z;
		};

		for (let v = 0; v < n; v++) {
			cellStart[v] = o / 3;
			const s = adjStart[v], e = adjStart[v + 1];
			A.fromArray(points, v * 3);
			for (let k = s; k < e; k++) {
				B.fromArray(centers, cellFaces[k] * 3);
				C.fromArray(centers, cellFaces[k + 1 < e ? k + 1 : s] * 3);
				for (let i = 0; i < level; i++) {
					for (let j = 0; i + j < level; j++) {
						emit(grid(i, j, p0), grid(i + 1, j, p1), grid(i, j + 1, p2));
						if (i + j < level - 1) emit(grid(i + 1, j, p0), grid(i + 1, j + 1, p1), grid(i, j + 1, p2));
					}
				}
			}
		}
		cellStart[n] = o / 3;

		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		geometry.setAttribute('normal', new THREE.BufferAttribute(pos.slice(), 3)); // unit sphere: normal = position
		geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
		countries.geometry.dispose();
		countries.geometry = geometry;
	}

	// Borders: the Voronoi edge dual to Delaunay edge (i, adj[k]) runs between
	// the circumcenters of the two faces on either side of it
	function buildLines(): void {
		const { n, points, centers, adjStart, adj, cellFaces } = map;
		const border: number[] = [];
		const delaunay: number[] = [];
		for (let i = 0; i < n; i++) {
			const s = adjStart[i], e = adjStart[i + 1];
			for (let k = s; k < e; k++) {
				const j = adj[k];
				if (j < i) continue; // each edge once
				pushArc(border, centers, cellFaces[k] * 3, centers, cellFaces[k + 1 < e ? k + 1 : s] * 3, BORDER_R, 0.04);
				pushArc(delaunay, points, i * 3, points, j * 3, GRAPH_R, 0.04);
			}
		}

		borders.geometry.dispose();
		borders.geometry = new LineSegmentsGeometry().setPositions(border);
		graph.geometry.dispose();
		graph.geometry = new LineSegmentsGeometry().setPositions(delaunay);

		// Site dots, sized to the typical country (area 4π/n => radius ~2/√n)
		globe.remove(dots);
		dots.dispose();
		dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, n);
		const size = Math.min(0.025, 0.22 / Math.sqrt(n));
		const m = new THREE.Matrix4();
		for (let i = 0; i < n; i++) {
			m.makeScale(size, size, size).setPosition(points[i * 3] * GRAPH_R, points[i * 3 + 1] * GRAPH_R, points[i * 3 + 2] * GRAPH_R);
			dots.setMatrixAt(i, m);
		}
		globe.add(dots);
		stuckMarker.scale.setScalar(0.9 / Math.sqrt(n));
		updateVisibility();
	}

	function updateVisibility(): void {
		borders.visible = params.borders;
		graph.visible = dots.visible = params.delaunay;
	}

	// --- Replay ------------------------------------------------------------------

	const target = new THREE.Color();
	const target2 = new THREE.Color();
	const _n = new THREE.Vector3();
	const _z = new THREE.Vector3(0, 0, 1);
	const _c = new THREE.Vector3();
	const _q = new THREE.Quaternion();

	function targetColor(v: number, out: THREE.Color): THREE.Color {
		// Defect view: hexagons fade out, the rest are colored by neighbour count
		if (params.defects) return defectColor(degree[v], out);
		return out.copy(state[v] < 0 ? UNCOLORED : PALETTE[state[v]]);
	}
	function activate(v: number): void {
		if (isActive[v]) return;
		isActive[v] = 1;
		active[activeCount++] = v;
	}

	function resetReplay(): void {
		state.fill(-1);
		flash.fill(0);
		eventIndex = 0;
		acc = 0;
		hold = 0;
		colored = 0;
		swapsShown = 0;
		markerLife = 0;
		focus = -1;
		activeCount = 0;
		isActive.fill(0);
		for (let v = 0; v < map.n; v++) {
			targetColor(v, target);
			cur[v * 3] = target.r;
			cur[v * 3 + 1] = target.g;
			cur[v * 3 + 2] = target.b;
			writeColor(v);
		}
		hudDirty = true;
	}

	function writeColor(v: number): void {
		const attr = countries.geometry.attributes.color as THREE.BufferAttribute;
		const arr = attr.array as Float32Array;
		const f = flash[v];
		const r = cur[v * 3] + (1 - cur[v * 3]) * f;
		const g = cur[v * 3 + 1] + (1 - cur[v * 3 + 1]) * f;
		const b = cur[v * 3 + 2] + (1 - cur[v * 3 + 2]) * f;
		for (let k = cellStart[v] * 3, end = cellStart[v + 1] * 3; k < end; k += 3) {
			arr[k] = r;
			arr[k + 1] = g;
			arr[k + 2] = b;
		}
		attr.needsUpdate = true;
	}

	function applyEvent(e: ColorEvent, animate: boolean): void {
		switch (e.kind) {
			case 'color':
				if (state[e.v] < 0) colored++;
				state[e.v] = e.color;
				if (animate) {
					flash[e.v] = Math.max(flash[e.v], 0.45);
					focus = e.v;
				}
				activate(e.v);
				break;
			case 'kempe':
				for (let k = 0; k < e.chain.length; k++) {
					const u = e.chain[k];
					state[u] = state[u] === e.a ? e.b : e.a;
					if (animate) flash[u] = 1;
					activate(u);
				}
				swapsShown++;
				if (animate) {
					const p = map.points;
					_n.set(p[e.v * 3], p[e.v * 3 + 1], p[e.v * 3 + 2]);
					stuckMarker.position.copy(_n).multiplyScalar(1.006);
					stuckMarker.quaternion.setFromUnitVectors(_z, _n); // ring lies in its xy plane
					markerLife = 1;
					focus = e.v;
					hold = Math.min(0.7, 15 / params.speed);
				}
				break;
			case 'restart':
				state.fill(-1);
				colored = 0;
				for (let v = 0; v < map.n; v++) activate(v);
				break;
		}
		hudDirty = true;
	}

	function step(): void {
		if (eventIndex < events.length) applyEvent(events[eventIndex++], true);
	}

	function finish(): void {
		while (eventIndex < events.length) applyEvent(events[eventIndex++], false);
	}

	// Ease displayed colors toward their targets, fade flashes
	function animateColors(delta: number): void {
		const t = 1 - Math.exp(-delta * 10);
		const fade = Math.exp(-delta * 3);
		for (let k = 0; k < activeCount; ) {
			const v = active[k];
			targetColor(v, target);
			const i = v * 3;
			cur[i] += (target.r - cur[i]) * t;
			cur[i + 1] += (target.g - cur[i + 1]) * t;
			cur[i + 2] += (target.b - cur[i + 2]) * t;
			flash[v] *= fade;
			const done =
				Math.abs(target.r - cur[i]) + Math.abs(target.g - cur[i + 1]) + Math.abs(target.b - cur[i + 2]) < 1e-3 &&
				flash[v] < 1e-3;
			if (done) {
				cur[i] = target.r;
				cur[i + 1] = target.g;
				cur[i + 2] = target.b;
				flash[v] = 0;
			}
			writeColor(v);
			if (done) {
				isActive[v] = 0;
				active[k] = active[--activeCount];
			} else {
				k++;
			}
		}
	}

	// --- HUD text ----------------------------------------------------------------

	let hudDirty = true;
	let hudTimer = 0;

	function updateHud(): void {
		const n = map.n;
		const finished = eventIndex === events.length;
		const edges = map.adj.length / 2;

		let status: string;
		if (finished) {
			// Really check the displayed map, not just trust the algorithm
			const ok = isProperColoring(map.adjStart, map.adj, state, 4);
			status = ok
				? `<b style="color:#7fd67a">✓ valid 4-coloring</b> &mdash; checked all ${edges} borders`
				: `<b style="color:#ff6b6b">✗ invalid coloring</b>`;
		} else {
			status = `coloring&hellip; step ${eventIndex} / ${events.length}`;
		}

		const counts = new Map<number, number>();
		for (let i = 0; i < n; i++) counts.set(degree[i], (counts.get(degree[i]) ?? 0) + 1);
		const degs = [...counts.keys()].sort((a, b) => a - b);
		const terms = degs
			.filter((d) => d !== 6)
			.map((d) => `${swatch(defectColor(d, target2))}${d}:${counts.get(d)}`)
			.join(' ');
		let sum = 0;
		for (const d of degs) sum += (6 - d) * counts.get(d)!;

		const extra: string[] = [];
		if (result.doubleSwaps) extra.push(`${result.doubleSwaps} needed a double swap`);
		if (result.perturbations) extra.push(`${result.perturbations} random swaps after Kempe got stuck`);
		if (result.restarts) extra.push(`${result.restarts} restarts`);

		hud.innerHTML = `
			<div style="font-weight:600;color:#fff;margin-bottom:4px">Four-coloring a map on the sphere</div>
			<div>${PALETTE.map((c) => swatch(c)).join('')} ${n} countries, ${edges} borders (= 3n &minus; 6)</div>
			<div>colored ${colored} / ${n} &middot; Kempe swaps ${swapsShown} / ${result.kempeSwaps}</div>
			${extra.length ? `<div style="color:#9aa1ad">${extra.join(', ')}</div>` : ''}
			<div>${status}</div>
			<div style="margin-top:6px">neighbour counts &ne; 6: ${terms}</div>
			<div>&Sigma;(6 &minus; deg) = <b>${sum}</b> &nbsp;<span style="color:#9aa1ad">(always 12, by Euler: E = 3V &minus; 6)</span></div>
			<div style="margin-top:6px;color:#8a909c;font-size:11px">
				Algorithm: smallest-last greedy + Kempe chain swaps (every swap checked; Kempe's 1879
				argument has a gap at degree 5, so we search, perturb and can restart). This is <i>not</i> the
				2026 proof. Context: Appel&ndash;Haken (1976) and Robertson&ndash;Sanders&ndash;Seymour&ndash;Thomas
				(1997, quadratic-time algorithm) gave computer-assisted proofs. A 2026 arXiv preprint by Thorup,
				Thomassen, Kawarabayashi, Mohar, Inoue &amp; Miyashita claims a new computer-assisted proof
				yielding a near-linear-time algorithm (reported to appear at FOCS).
			</div>`;
	}

	// --- GUI ---------------------------------------------------------------------

	const replay = (): void => {
		resetReplay();
		params.playing = true;
	};

	const mapFolder = gui.addFolder('Map');
	mapFolder.add(params, 'countries', 12, 3000, 1).onFinishChange(rebuild);
	mapFolder.add(params, 'seed', 1, 9999, 1).listen().onFinishChange(rebuild);
	mapFolder.add(params, 'lloyd', 0, 20, 1).name('Lloyd steps').onFinishChange(rebuild);
	mapFolder
		.add(
			{
				newMap: () => {
					params.seed = (params.seed % 9999) + 1;
					rebuild();
				},
			},
			'newMap'
		)
		.name('new random map');

	const colorFolder = gui.addFolder('Coloring');
	colorFolder.add(params, 'playing').name('play').listen();
	colorFolder.add(params, 'speed', 1, 500, 1).name('steps / second');
	colorFolder
		.add(
			{
				step: () => {
					params.playing = false;
					step();
				},
			},
			'step'
		)
		.name('single step');
	colorFolder.add({ finish }, 'finish').name('skip to end');
	colorFolder.add({ replay }, 'replay').name('replay');

	const viewFolder = gui.addFolder('View');
	viewFolder.add(params, 'follow').name('follow the algorithm');
	viewFolder.add(params, 'rotate').name('rotate when done');
	viewFolder.add(params, 'rotateSpeed', 0, 1, 0.01).name('rotation speed');
	viewFolder.add(params, 'borders').onChange(updateVisibility);
	viewFolder
		.add(params, 'defects')
		.name('highlight deg ≠ 6')
		.onChange(() => {
			for (let v = 0; v < map.n; v++) activate(v);
		});
	viewFolder.add(params, 'delaunay').name('Delaunay graph').onChange(updateVisibility);

	rebuild();

	// --- Frame -------------------------------------------------------------------

	return {
		update(delta) {
			if (hold > 0) {
				hold -= delta;
			} else if (params.playing && eventIndex < events.length) {
				acc += delta * params.speed;
				while (acc >= 1 && eventIndex < events.length && hold <= 0) {
					acc -= 1;
					step();
				}
				if (hold > 0) acc = 0;
			}

			const finished = eventIndex === events.length;
			if (finished && params.rotate) globe.rotation.y += delta * params.rotateSpeed;

			// Smallest-last order is fairly local, so gently turning the current
			// country toward the viewer keeps the action on the visible side
			if (!finished && params.follow && focus >= 0) {
				_n.fromArray(map.points, focus * 3).applyQuaternion(globe.quaternion);
				_c.copy(camera.position).normalize();
				_q.setFromUnitVectors(_n, _c).multiply(globe.quaternion);
				globe.quaternion.slerp(_q, 1 - Math.exp(-delta * 1.5));
			}

			animateColors(delta);

			markerLife = Math.max(0, markerLife - delta * 1.2);
			stuckMarker.visible = markerLife > 0;
			(stuckMarker.material as THREE.MeshBasicMaterial).opacity = markerLife;

			// Light from over the viewer's shoulder
			sun.position.copy(camera.position).add(camera.up);

			hudTimer -= delta;
			if (hudDirty && hudTimer <= 0) {
				updateHud();
				hudDirty = false;
				hudTimer = 0.1;
			}
		},
	};
};
