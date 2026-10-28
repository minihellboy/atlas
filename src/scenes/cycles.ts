import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { DemoSetup } from '../types';
import {
	blanusa,
	cube,
	dodecahedron,
	findBridges,
	flowerJ5,
	girth,
	heawood,
	isCubic,
	isThreeEdgeColorable,
	k4,
	petersen,
	prism,
	randomBridgelessCubic,
	withBridge,
	type Graph,
} from './cycles/graphs';
import { circuitCover, evenSubgraphCover, verifyCover, type Cover } from './cycles/cdc';
import { assignLanes, cyclePath, laneDirections, type CyclePath } from './cycles/lanes';

// Cycle double cover: in a bridgeless graph, find cycles that use every edge
// exactly twice. The cover is computed here by exact search (see cdc.ts) and
// verified; then the cycles are drawn one after another. Every edge has two
// lanes, one on each side, so both cycles through it stay visible, and its
// counter goes 0 → 1 → 2.

const PRESETS: Record<string, () => Graph> = {
	'K₄ (tetrahedron)': k4,
	'triangular prism': prism,
	cube: cube,
	dodecahedron: dodecahedron,
	'Heawood graph': heawood,
	'Petersen graph': petersen,
	'Blanuša snark': blanusa,
	'flower snark J₅': flowerJ5,
	'random cubic': () => randomBridgelessCubic(14, 1),
};
const SNARKS = new Set(['Petersen graph', 'Blanuša snark', 'flower snark J₅']);
const PLANAR = new Set(['K₄ (tetrahedron)', 'triangular prism', 'cube', 'dodecahedron']);

const METHODS = {
	'fewest cycles': 'fewest',
	'fewest even subgraphs (k-CDC)': 'even',
	'short cycles first': 'shortest',
} as const;
type Method = (typeof METHODS)[keyof typeof METHODS];

const GROUP_COLORS = [0xff5d73, 0xffc145, 0x3ddc97, 0x4cc9f0, 0xb388ff, 0xff8a3d, 0xf0f0f0];

function cycleColor(i: number, count: number, out: THREE.Color): THREE.Color {
	// evenly spread hues for few cycles, golden-angle steps for many
	const h = count <= 8 ? i / count : (i * 0.381966) % 1;
	return out.setHSL((h + 0.95) % 1, 0.9, 0.55);
}

const LANE = 0.042; // lane offset from the edge axis
const RIBBON_R = 0.016;
const CORE_R = 0.009;
const VERTEX_R = 0.05;
const STRIPE = 0.45; // world length of one flow stripe

// Tube along a closed polyline with parallel-transported frames; the twist
// mismatch on closing is spread over the loop. Indices run segment by
// segment so a draw range reveals the tube progressively.
function closedTube(path: CyclePath, radius: number, radial: number): THREE.BufferGeometry {
	const P = path.points;
	const N = P.length / 3;
	const pt = (i: number): THREE.Vector3 => new THREE.Vector3(P[3 * (i % N)], P[3 * (i % N) + 1], P[3 * (i % N) + 2]);
	const tangents: THREE.Vector3[] = [];
	for (let i = 0; i < N; i++) tangents.push(pt(i + 1).sub(pt(i + N - 1)).normalize());
	const normals: THREE.Vector3[] = [];
	let nrm = new THREE.Vector3(0, 1, 0);
	if (Math.abs(nrm.dot(tangents[0])) > 0.9) nrm.set(1, 0, 0);
	nrm.addScaledVector(tangents[0], -nrm.dot(tangents[0])).normalize();
	normals.push(nrm.clone());
	for (let i = 1; i <= N; i++) {
		const t = tangents[i % N];
		nrm = nrm.clone().addScaledVector(t, -nrm.dot(t)).normalize();
		normals.push(nrm);
	}
	// angle from the transported normal back to the starting one
	const t0 = tangents[0];
	const b0 = new THREE.Vector3().crossVectors(t0, normals[0]);
	const twist = Math.atan2(normals[N].dot(b0), normals[N].dot(normals[0]));

	const pos = new Float32Array((N + 1) * (radial + 1) * 3);
	const nor = new Float32Array(pos.length);
	const uv = new Float32Array((N + 1) * (radial + 1) * 2);
	const nv = new THREE.Vector3(), bv = new THREE.Vector3(), dir = new THREE.Vector3();
	let o = 0, q = 0;
	for (let i = 0; i <= N; i++) {
		const t = tangents[i % N];
		const angle = (-twist * i) / N;
		nv.copy(normals[i]).applyAxisAngle(t, angle);
		bv.crossVectors(t, nv);
		const c = pt(i);
		const arc = i === N ? path.length : path.arc[i];
		for (let j = 0; j <= radial; j++) {
			const a = (j / radial) * Math.PI * 2;
			dir.copy(nv).multiplyScalar(Math.cos(a)).addScaledVector(bv, Math.sin(a));
			pos[o] = c.x + dir.x * radius;
			pos[o + 1] = c.y + dir.y * radius;
			pos[o + 2] = c.z + dir.z * radius;
			nor[o] = dir.x;
			nor[o + 1] = dir.y;
			nor[o + 2] = dir.z;
			o += 3;
			uv[q++] = arc / STRIPE;
			uv[q++] = j / radial;
		}
	}
	const index: number[] = [];
	for (let i = 0; i < N; i++)
		for (let j = 0; j < radial; j++) {
			const a = i * (radial + 1) + j, b = a + radial + 1;
			index.push(a, b, a + 1, b, b + 1, a + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.setIndex(index);
	return g;
}

function stripeTexture(): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 128;
	c.height = 4;
	const ctx = c.getContext('2d')!;
	const grad = ctx.createLinearGradient(0, 0, 128, 0);
	grad.addColorStop(0, '#383838');
	grad.addColorStop(0.55, '#454545');
	grad.addColorStop(0.82, '#e0e0e0');
	grad.addColorStop(1, '#383838');
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, 128, 4);
	const tex = new THREE.CanvasTexture(c);
	tex.wrapS = THREE.RepeatWrapping;
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

function labelTexture(textValue: string, bg: string, fg: string): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const ctx = c.getContext('2d')!;
	ctx.fillStyle = bg;
	ctx.beginPath();
	ctx.arc(32, 32, 26, 0, Math.PI * 2);
	ctx.fill();
	ctx.lineWidth = 3;
	ctx.strokeStyle = 'rgba(0,0,0,0.55)';
	ctx.stroke();
	ctx.fillStyle = fg;
	ctx.font = 'bold 34px ui-monospace, monospace';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(textValue, 32, 34);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

// --- Demo --------------------------------------------------------------------

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	camera.position.set(-0.3, 1.25, 3.95);
	controls.target.set(-0.3, -0.05, 0);
	scene.background = new THREE.Color(0x0b0c11);
	scene.fog = new THREE.Fog(0x0b0c11, 5, 9);

	scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1c24, 1.0));
	const sun = new THREE.DirectionalLight(0xffffff, 1.7);
	scene.add(sun);
	const rim = new THREE.DirectionalLight(0x7f9cff, 1.0);
	rim.position.set(-3, -1, -4);
	scene.add(rim);

	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.45, 0.62);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	window.addEventListener('resize', () => composer.setSize(window.innerWidth, window.innerHeight));

	const params = {
		graph: 'Petersen graph',
		randomN: 14,
		seed: 1,
		bridge: false,
		method: 'fewest cycles' as keyof typeof METHODS,
		colorByGroup: false,
		playing: true,
		speed: 1,
		loop: true,
		focus: 0,
		rotate: true,
		rotateSpeed: 0.12,
		labels: true,
		bloom: true,
	};

	const world = new THREE.Group();
	scene.add(world);
	let content = new THREE.Group();
	world.add(content);

	const stripes = stripeTexture();
	const LABELS = [
		labelTexture('0', '#2a2f3b', '#9aa3b5'),
		labelTexture('1', '#e8b04a', '#1a1408'),
		labelTexture('2', '#ffffff', '#111318'),
		labelTexture('0', '#ff3b4e', '#ffffff'),
	];

	// --- HUD ---------------------------------------------------------------------

	const hud = document.createElement('div');
	Object.assign(hud.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: '372px',
		padding: '10px 12px',
		background: 'rgba(11, 12, 17, 0.84)',
		border: '1px solid #262a35',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	document.body.appendChild(hud);

	// --- State ---------------------------------------------------------------------

	let graph: Graph;
	let bridgeEdge = -1;
	let cover: Cover | null = null;
	let verified = false;
	let checkReason = '';
	let facts = { cubic: true, bridges: 0, colorable: true, girth: 0 };
	let searchMs = 0;

	interface Ribbon {
		mesh: THREE.Mesh;
		head: THREE.Mesh;
		path: CyclePath;
		segments: number;
		start: number;
		duration: number;
		color: THREE.Color;
	}
	let ribbons: Ribbon[] = [];
	let cores: THREE.InstancedMesh;
	let bridgeMesh: THREE.Mesh | null = null;
	let labels: THREE.Sprite[] = [];
	let counts = new Int32Array(0);
	let flash = new Float32Array(0);
	let time = 0;
	let total = 0;
	let doneAt = -1;

	const RADIAL = 8;
	const headGeometry = new THREE.SphereGeometry(RIBBON_R * 2.4, 16, 12);
	const vertexGeometry = new THREE.SphereGeometry(VERTEX_R, 24, 16);
	const coreGeometry = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);

	function computeCover(): void {
		const { n, edges } = graph;
		const method: Method = METHODS[params.method];
		facts = {
			cubic: isCubic(n, edges),
			bridges: findBridges(n, edges).length,
			colorable: isThreeEdgeColorable(n, edges),
			girth: girth(n, edges),
		};
		// With a bridge there is no cover; cover the rest (the graph minus the
		// bridge, whose two sides are bridgeless) and leave the bridge at 0
		const coverEdges = bridgeEdge >= 0 ? edges.filter((_, i) => i !== bridgeEdge) : edges;
		const t0 = performance.now();
		// even subgraphs first: its exhaustive k is a lower bound for the number of cycles
		const even = evenSubgraphCover(n, coverEdges);
		if (method === 'even') cover = even;
		else if (method === 'fewest') cover = circuitCover(n, coverEdges, { order: 'fewest', minCycles: even && even.exhaustive ? even.groups : 1 });
		else cover = circuitCover(n, coverEdges, { order: 'shortest' });
		searchMs = performance.now() - t0;
		const check = cover ? verifyCover(n, coverEdges, cover.cycles) : null;
		verified = !!check?.ok;
		checkReason = check?.reason ?? 'no cover found';
	}

	function rebuild(): void {
		const base = params.graph === 'random cubic' ? randomBridgelessCubic(params.randomN, params.seed) : PRESETS[params.graph]();
		if (params.bridge) {
			const b = withBridge(base);
			graph = b.graph;
			bridgeEdge = b.bridge;
		} else {
			graph = base;
			bridgeEdge = -1;
		}
		computeCover();
		buildVisuals();
		params.focus = 0;
		focusCtrl.max(Math.max(1, cover ? cover.cycles.length : 0)).updateDisplay();
		replay();
	}

	function buildVisuals(): void {
		world.remove(content);
		content.traverse((o) => {
			if (o instanceof THREE.Mesh && o.geometry !== headGeometry && o.geometry !== vertexGeometry && o.geometry !== coreGeometry) o.geometry.dispose();
		});
		content = new THREE.Group();
		world.add(content);

		const { n, edges } = graph;
		const m = edges.length;
		let maxR = 0;
		for (let i = 0; i < n; i++) maxR = Math.max(maxR, Math.hypot(graph.pos[3 * i], graph.pos[3 * i + 1], graph.pos[3 * i + 2]));
		const pos = graph.pos.map((x) => (x * 1.2) / maxR);
		const v = (i: number): THREE.Vector3 => new THREE.Vector3(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);

		// vertices
		const verts = new THREE.InstancedMesh(vertexGeometry, new THREE.MeshStandardMaterial({ color: 0xe6e9f0, metalness: 0.25, roughness: 0.32 }), n);
		const mat = new THREE.Matrix4();
		for (let i = 0; i < n; i++) verts.setMatrixAt(i, mat.makeTranslation(v(i)));
		content.add(verts);

		// edge cores, colored by their counter
		cores = new THREE.InstancedMesh(coreGeometry, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.1 }), m);
		const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), s = new THREE.Vector3();
		for (let e = 0; e < m; e++) {
			const a = v(edges[e][0]), b = v(edges[e][1]);
			const d = b.clone().sub(a);
			const r = e === bridgeEdge ? 0 : CORE_R;
			q.setFromUnitVectors(up, d.clone().normalize());
			s.set(r, d.length(), r);
			cores.setMatrixAt(e, mat.compose(a.add(b).multiplyScalar(0.5), q, s));
			cores.setColorAt(e, new THREE.Color(0x2a2f3b));
		}
		content.add(cores);
		bridgeMesh = null;
		if (bridgeEdge >= 0) {
			const a = v(edges[bridgeEdge][0]), b = v(edges[bridgeEdge][1]);
			const d = b.clone().sub(a);
			bridgeMesh = new THREE.Mesh(coreGeometry, new THREE.MeshBasicMaterial({ color: 0xff3b4e }));
			bridgeMesh.position.copy(a).add(b).multiplyScalar(0.5);
			bridgeMesh.quaternion.setFromUnitVectors(up, d.clone().normalize());
			bridgeMesh.scale.set(CORE_R * 2.6, d.length(), CORE_R * 2.6);
			content.add(bridgeMesh);
		}

		// ribbons, one per cycle, in their lanes
		ribbons = [];
		const dirs = laneDirections(pos, edges);
		const cycles = cover?.cycles ?? [];
		const lanes = assignLanes(cycles, m);
		const N = cycles.length;
		let start = 0.4;
		cycles.forEach((cyc, i) => {
			const path = cyclePath(pos, cyc, lanes[i], dirs, LANE);
			const geometry = closedTube(path, RIBBON_R, RADIAL);
			const color = params.colorByGroup && cover ? new THREE.Color(GROUP_COLORS[cover.group[i] % GROUP_COLORS.length]) : cycleColor(i, N, new THREE.Color());
			const material = new THREE.MeshStandardMaterial({
				color,
				emissive: color.clone().multiplyScalar(0.8),
				emissiveMap: stripes,
				roughness: 0.4,
				metalness: 0.1,
			});
			const mesh = new THREE.Mesh(geometry, material);
			mesh.geometry.setDrawRange(0, 0);
			content.add(mesh);
			const head = new THREE.Mesh(headGeometry, new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color(1, 1, 1), 0.6) }));
			head.visible = false;
			content.add(head);
			const duration = 0.9 + 0.11 * cyc.verts.length;
			ribbons.push({ mesh, head, path, segments: path.points.length / 3, start, duration, color });
			start += duration + 0.35;
		});
		total = start;

		// counters
		labels = [];
		for (let e = 0; e < m; e++) {
			const a = v(edges[e][0]), b = v(edges[e][1]);
			const mid = a.add(b).multiplyScalar(0.5);
			const out = mid.clone().normalize();
			if (out.lengthSq() < 0.5) out.set(0, 1, 0);
			const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: LABELS[0], color: 0xb8b8b8, depthTest: true, transparent: true }));
			sprite.position.copy(mid).addScaledVector(out, 0.075);
			sprite.scale.setScalar(0.07);
			sprite.renderOrder = 3;
			content.add(sprite);
			labels.push(sprite);
		}
		counts = new Int32Array(m).fill(-1);
		flash = new Float32Array(m);
		updateVisibility();
	}

	function updateVisibility(): void {
		for (const l of labels) l.visible = params.labels;
	}

	function replay(): void {
		time = 0;
		doneAt = -1;
		counts.fill(-1);
		params.playing = true;
		hudDirty = true;
	}

	function skip(): void {
		time = total;
	}

	// --- Per-frame ---------------------------------------------------------------

	const tmp = new THREE.Color();
	const COUNT_COLORS = [new THREE.Color(0x2a2f3b), new THREE.Color(0xc99a46), new THREE.Color(0xffffff)];
	const BRIDGE = new THREE.Color(0xff3b4e);
	let clock = 0;

	function animate(delta: number): void {
		clock += delta;
		if (params.playing) time += delta * params.speed;
		const focus = params.focus - 1; // −1 = all

		// reveal ribbons and count coverage
		const m = graph.edges.length;
		const now = new Int32Array(m);
		const cycles = cover?.cycles ?? [];
		ribbons.forEach((r, i) => {
			const p = THREE.MathUtils.clamp((time - r.start) / r.duration, 0, 1);
			const eased = p < 1 ? p * p * (3 - 2 * p) * 0.25 + p * 0.75 : 1;
			const seg = Math.floor(eased * r.segments);
			r.mesh.geometry.setDrawRange(0, p >= 1 ? Infinity : seg * RADIAL * 6);
			cycles[i].edges.forEach((e, k) => {
				if (eased >= r.path.edgeMid[k]) now[e]++;
			});
			r.head.visible = p > 0 && p < 1;
			if (r.head.visible) {
				const P = r.path.points;
				const j = Math.min(seg, r.segments - 1);
				r.head.position.set(P[3 * j], P[3 * j + 1], P[3 * j + 2]);
			}
			const material = r.mesh.material as THREE.MeshStandardMaterial;
			const dim = focus >= 0 && focus !== i;
			material.transparent = dim;
			material.opacity = dim ? 0.12 : 1;
			material.depthWrite = !dim;
		});

		for (let e = 0; e < m; e++) {
			if (now[e] !== counts[e]) {
				if (counts[e] >= 0 && now[e] > counts[e]) flash[e] = 1;
				counts[e] = now[e];
				const label = labels[e];
				label.material.map = e === bridgeEdge ? LABELS[3] : LABELS[Math.min(2, now[e])];
				label.material.needsUpdate = true;
				hudDirty = true;
			}
			flash[e] = Math.max(0, flash[e] - delta * 2.5);
			if (e === bridgeEdge) tmp.copy(BRIDGE).multiplyScalar(0.7 + 0.5 * Math.sin(clock * 5));
			else tmp.copy(COUNT_COLORS[Math.min(2, counts[e])]).lerp(COUNT_COLORS[2], flash[e]);
			if (counts[e] === 2 && e !== bridgeEdge) tmp.multiplyScalar(0.85 + flash[e] * 1.5);
			cores.setColorAt(e, tmp);
			const label = labels[e];
			label.scale.setScalar((e === bridgeEdge ? 0.11 : 0.07) * (1 + 0.6 * flash[e]));
		}
		cores.instanceColor!.needsUpdate = true;
		if (bridgeMesh) (bridgeMesh.material as THREE.MeshBasicMaterial).color.copy(BRIDGE).multiplyScalar(0.8 + 0.6 * (0.5 + 0.5 * Math.sin(clock * 4)));

		stripes.offset.x -= delta * 2.2 * Math.min(2, params.speed);

		const finished = time >= total;
		if (finished && doneAt < 0) {
			doneAt = clock;
			hudDirty = true;
		}
		if (finished && params.loop && params.playing && clock - doneAt > 6) replay();
		if (params.rotate) world.rotation.y += delta * params.rotateSpeed;
	}

	// --- HUD text ----------------------------------------------------------------

	let hudDirty = true;
	const chip = (c: THREE.Color, label: string, shown: boolean, active: boolean): string =>
		`<span style="display:inline-block;margin:1px 2px;padding:0 5px;border-radius:3px;font:11px ui-monospace,monospace;color:#0b0c11;background:#${c.getHexString()};opacity:${shown ? 1 : 0.3};${active ? 'outline:1.5px solid #fff' : ''}">${label}</span>`;

	function updateHud(): void {
		const { n, edges } = graph;
		const m = edges.length;
		let twice = 0, once = 0;
		for (let e = 0; e < m; e++) {
			if (e === bridgeEdge) continue;
			if (counts[e] === 2) twice++;
			else if (counts[e] === 1) once++;
		}
		const covered = bridgeEdge >= 0 ? m - 1 : m;
		const finished = doneAt >= 0;
		const name = graph.name;
		const baseName = params.graph;

		const props: string[] = [`${n} vertices`, `${m} edges`];
		props.push(facts.cubic ? 'cubic' : 'not cubic');
		props.push(facts.bridges ? `<b style="color:#ff6b78">${facts.bridges} bridge</b>` : 'bridgeless');
		props.push(facts.colorable ? '3-edge-colorable' : '<b style="color:#ffc145">not 3-edge-colorable</b>');
		if (facts.girth < Infinity) props.push(`girth ${facts.girth}`);
		const snark = !params.bridge && SNARKS.has(baseName) ? ' &mdash; a <b>snark</b>' : '';

		let coverLine = '';
		let groupLine = '';
		if (cover) {
			const lens = cover.cycles.map((c) => c.verts.length);
			const k = cover.cycles.length;
			const what =
				METHODS[params.method] === 'fewest'
					? cover.exhaustive
						? `${k} cycles &mdash; the fewest possible (smaller counts ruled out by exhaustive search)`
						: `${k} cycles &mdash; fewest found (search budget hit, not certified minimal)`
					: METHODS[params.method] === 'even'
						? `${k} cycles from ${cover.groups} even subgraphs${cover.exhaustive && cover.groups > 2 ? ` (no ${cover.groups - 1}-CDC: exhaustive search)` : ''}`
						: `${k} cycles, shortest cycles tried first`;
			coverLine = `<div>${bridgeEdge >= 0 ? 'Rest of the graph (bridge deleted)' : 'CDC'}: ${what}<br><span style="color:#8a909c">lengths ${lens.join(' + ')} = ${lens.reduce((a, b) => a + b, 0)} = 2 &times; ${covered}</span></div>`;
			groupLine = `<div style="color:#9aa1ad">cycles sharing no edge can be merged into an even subgraph: they group into <b style="color:#cfd3dc">${cover.groups}</b> &rArr; a ${cover.groups}-CDC</div>`;
		}
		const chips = cover
			? cover.cycles
					.map((c, i) => {
						const r = ribbons[i];
						const active = time >= r.start && time < r.start + r.duration;
						return chip(r.color, `${c.verts.length}`, time >= r.start, active);
					})
					.join('')
			: '';

		let status: string;
		if (bridgeEdge >= 0) {
			const [x, y] = edges[bridgeEdge];
			status = `<div style="color:#ff8a95;margin-top:4px"><b>✗ No cycle double cover.</b> Edge ${x}–${y} is a <b>bridge</b>: deleting it disconnects the graph, so a cycle that crossed it could never come back. It lies on no cycle and stays at 0. Everything else ${
				finished && verified ? 'is covered exactly twice (verified)' : 'gets covered'
			}.</div>`;
		} else if (!cover) {
			status = `<div style="color:#ff8a95">no cover found within the search budget</div>`;
		} else if (finished) {
			status = verified
				? `<div style="margin-top:4px"><b style="color:#7fe0a2">✓ verified</b>: each of the ${m} edges lies on exactly 2 of the ${cover.cycles.length} cycles, each a closed path with no repeated vertex</div>`
				: `<div style="color:#ff6b6b">✗ check failed: ${checkReason}</div>`;
		} else {
			status = `<div style="margin-top:4px">drawing&hellip; edges covered twice: <b>${twice}</b> / ${covered} &middot; once: ${once}</div>`;
		}

		let note = '';
		if (!params.bridge && baseName === 'Petersen graph' && cover && cover.groups === 5)
			note = `<div style="margin-top:5px;color:#ffd27a">Petersen: no 4-CDC exists (search exhausted; a cubic graph has one iff it is 3-edge-colorable), so this <b>5-CDC</b> is optimal. The stronger 5-CDC conjecture (5 even subgraphs suffice for every bridgeless graph) is a separate question.</div>`;
		else if (!params.bridge && SNARKS.has(baseName) && cover)
			note = `<div style="margin-top:5px;color:#ffd27a">Snarks (cubic, bridgeless, not 3-edge-colorable) are the hard case: 3-edge-colorable cubic graphs have an easy 3-CDC (the three 2-factors formed by pairs of color classes).</div>`;
		else if (!params.bridge && PLANAR.has(baseName) && METHODS[params.method] === 'shortest')
			note = `<div style="margin-top:5px;color:#9aa1ad">Planar: these cycles are the faces, which always form a CDC. Grouping faces into even subgraphs means coloring the map so that faces sharing an edge differ &mdash; so the Four Color Theorem gives every bridgeless planar graph a 4-CDC.</div>`;
		else if (!params.bridge && PLANAR.has(baseName))
			note = `<div style="margin-top:5px;color:#9aa1ad">Planar: the face boundaries always form a CDC (try &ldquo;short cycles first&rdquo;).</div>`;

		hud.innerHTML = `
			<div style="font-weight:600;color:#fff;margin-bottom:3px">Cycle double cover &middot; ${name}${snark}</div>
			<div style="color:#9aa1ad">${props.join(' &middot; ')}</div>
			<div style="margin-top:4px">${coverLine}</div>
			${groupLine}
			<div style="margin-top:4px">${chips}</div>
			${status}
			${note}
			<div style="margin-top:6px;color:#80869a;font-size:11px">
				Each edge has two lanes; the two cycles through it run side by side. Counters show how many
				cycles use each edge so far (white = 2). The cover is found by exact search over all cycles of this
				small graph and checked edge by edge &mdash; an illustration of the statement, not of the 2026 proof.
				Jaeger: it suffices to treat cubic graphs.
				Search ${searchMs.toFixed(0)} ms${cover && cover.totalCycles ? `, ${cover.totalCycles} cycles enumerated` : ''}.
			</div>`;
	}

	// --- GUI ---------------------------------------------------------------------

	const gGraph = gui.addFolder('Graph');
	gGraph.add(params, 'graph', Object.keys(PRESETS)).onChange(rebuild);
	gGraph.add(params, 'randomN', 8, 22, 2).name('random: vertices').onFinishChange(() => {
		if (params.graph === 'random cubic') rebuild();
	});
	gGraph
		.add(
			{
				next: () => {
					params.graph = 'random cubic';
					params.seed = (params.seed % 9999) + 1;
					gui.controllersRecursive().forEach((c) => c.updateDisplay());
					rebuild();
				},
			},
			'next'
		)
		.name('new random cubic graph');
	gGraph.add(params, 'bridge').name('attach a bridge').onChange(rebuild);

	const gCover = gui.addFolder('Cover');
	gCover.add(params, 'method', Object.keys(METHODS)).name('search').onChange(rebuild);
	gCover.add(params, 'colorByGroup').name('color by even subgraph').onChange(() => {
		buildVisuals();
		hudDirty = true;
	});
	const focusCtrl = gCover.add(params, 'focus', 0, 1, 1).name('spotlight cycle (0 = all)');

	const gPlay = gui.addFolder('Animation');
	gPlay.add(params, 'playing').name('play').listen();
	gPlay.add(params, 'speed', 0.2, 4, 0.1);
	gPlay.add(params, 'loop');
	gPlay.add({ replay }, 'replay');
	gPlay.add({ skip }, 'skip').name('skip to end');

	const gView = gui.addFolder('View');
	gView.add(params, 'rotate');
	gView.add(params, 'rotateSpeed', 0, 1, 0.01).name('rotation speed');
	gView.add(params, 'labels').name('edge counters').onChange(updateVisibility);
	gView.add(params, 'bloom').name('glow');

	rebuild();

	return {
		update(delta) {
			animate(Math.min(delta, 0.1));
			sun.position.copy(camera.position).add(new THREE.Vector3(1, 2, 0));
			if (hudDirty) {
				updateHud();
				hudDirty = false;
			}
			// keep the active chip highlight current
			if (Math.floor(clock * 4) !== Math.floor((clock - delta) * 4)) hudDirty = true;
		},
		render() {
			if (params.bloom) composer.render();
			else renderer.render(scene, camera);
		},
	};
};
