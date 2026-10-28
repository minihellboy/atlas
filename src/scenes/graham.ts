import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { DemoSetup } from '../types';
import {
	certify,
	isCanonical,
	makeSet,
	mod,
	mulberry32,
	primesUpTo,
	primitiveRootOrdering,
	Repairer,
	SET_TYPES,
	shuffle,
	subsetFromMask,
	type SetType,
	type Swap,
} from './graham/math';

// Graham's rearrangement conjecture: for a prime p, every set A of k nonzero
// residues mod p can be ordered a_1 … a_k so that the k partial sums
// s_j = a_1 + … + a_j are pairwise distinct mod p. (s_0 = 0 is not one of
// them; a collision s_i = s_j, i < j, is a zero-sum block a_{i+1} … a_j.)
//
// Picture: residue r sits at angle 2πr/p on a circle; the walk 0 → s_1 → s_2 …
// jumps around it by chords. Lifted onto a cylinder (height = step j), a
// valid ordering is a walk whose landings use k different vertical lines.
// A zero-sum block is a stretch of the walk that returns to its own column.
//
// The repair animation is a heuristic illustration in the spirit of the
// final paper (random ordering, then fix the zero-sum blocks); see math.ts.

const R = 5; // cylinder radius
const HEIGHT = 6.5; // height of the full walk when lifted
const PRIMES = primesUpTo(199).filter((q) => q >= 7);

const RED = new THREE.Color(0xff3b4e);
const ORANGE = new THREE.Color(0xffa23a);
const CYAN = new THREE.Color(0x6ff3ff);
const GOLD = new THREE.Color(0xffd36b);
const BASE = new THREE.Color(0x2a3550);

const stepColor = (j: number, k: number, out: THREE.Color): THREE.Color =>
	out.setHSL(0.53 + 0.32 * (k > 1 ? (j - 1) / (k - 1) : 0), 0.85, 0.6);

// --- Fat line batch with a fixed-size buffer -------------------------------------

class SegmentBatch {
	readonly mesh: LineSegments2;
	positions = new Float32Array(6);
	colors = new Float32Array(6);
	count = 0;

	constructor(material: LineMaterial) {
		this.mesh = new LineSegments2(new LineSegmentsGeometry(), material);
		this.mesh.frustumCulled = false;
	}

	allocate(capacity: number): void {
		this.mesh.geometry.dispose();
		const geometry = new LineSegmentsGeometry();
		this.positions = new Float32Array(Math.max(capacity, 1) * 6);
		this.colors = new Float32Array(this.positions.length);
		geometry.setPositions(this.positions);
		geometry.setColors(this.colors);
		this.mesh.geometry = geometry;
		this.count = 0;
	}

	push(ax: number, ay: number, az: number, bx: number, by: number, bz: number, ca: THREE.Color, cb: THREE.Color): void {
		if ((this.count + 1) * 6 > this.positions.length) return;
		const o = this.count++ * 6;
		const P = this.positions;
		const C = this.colors;
		P[o] = ax;
		P[o + 1] = ay;
		P[o + 2] = az;
		P[o + 3] = bx;
		P[o + 4] = by;
		P[o + 5] = bz;
		C[o] = ca.r;
		C[o + 1] = ca.g;
		C[o + 2] = ca.b;
		C[o + 3] = cb.r;
		C[o + 4] = cb.g;
		C[o + 5] = cb.b;
	}

	commit(): void {
		const geometry = this.mesh.geometry;
		geometry.instanceCount = this.count;
		for (const name of ['instanceStart', 'instanceColorStart']) {
			const data = (geometry.attributes[name] as THREE.InterleavedBufferAttribute).data;
			data.clearUpdateRanges();
			data.addUpdateRange(0, this.count * 6);
			data.needsUpdate = true;
		}
		this.mesh.visible = this.count > 0;
	}
}

function labelSprite(textContent: string, color: string, size: number): THREE.Sprite {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 64;
	const g = canvas.getContext('2d')!;
	g.font = '600 38px ui-monospace, monospace';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillStyle = color;
	g.fillText(textContent, 64, 34);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
	sprite.scale.set(size * 2, size, 1);
	return sprite;
}

// --- Demo ----------------------------------------------------------------------------

type Phase = 'walk' | 'repair' | 'anneal' | 'done';

export const setup: DemoSetup = ({ renderer, scene, camera, controls, gui }) => {
	const background = new THREE.Color(0x07080d);
	scene.background = background;
	camera.position.set(0, 10.5, 16.5);
	controls.target.set(0, 2.4, 0);
	controls.autoRotateSpeed = 0.6;

	const params = {
		p: 37,
		k: 18,
		type: 'random' as SetType,
		newSetEachRound: true,
		playing: true,
		speed: 1,
		attack: 'random collision' as 'first collision' | 'random collision',
		lift: 1,
		columns: true,
		shadow: true,
		bloom: true,
		rotate: true,
		explain: true,
		seed: 1,
	};
	let liftTarget = params.lift;

	// --- Post-processing -------------------------------------------------------------

	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.55, 0.12);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	const onResize = (): void => {
		composer.setSize(innerWidth, innerHeight);
		composer.setPixelRatio(devicePixelRatio);
	};
	window.addEventListener('resize', onResize);
	onResize();

	// --- Static-ish objects ------------------------------------------------------------

	const ring = new THREE.Mesh(
		new THREE.TorusGeometry(R, 0.018, 8, 256),
		new THREE.MeshBasicMaterial({ color: 0x33415f })
	);
	ring.rotation.x = Math.PI / 2;
	scene.add(ring);

	const floor = new THREE.Mesh(
		new THREE.CircleGeometry(R * 1.35, 128),
		new THREE.MeshBasicMaterial({ color: 0x0b0e17, transparent: true, opacity: 0.9, depthWrite: false })
	);
	floor.rotation.x = -Math.PI / 2;
	floor.position.y = -0.02;
	scene.add(floor);

	const startMarker = new THREE.Mesh(
		new THREE.TorusGeometry(0.22, 0.03, 8, 48),
		new THREE.MeshBasicMaterial({ color: 0xffffff })
	);
	startMarker.rotation.x = Math.PI / 2;
	scene.add(startMarker);
	const startLabel = labelSprite('s₀=0', '#c8cbd6', 0.45);
	scene.add(startLabel);

	// Residue nodes on the base ring
	const nodeGeometry = new THREE.SphereGeometry(1, 16, 12);
	const nodeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
	let nodes = new THREE.InstancedMesh(nodeGeometry, nodeMaterial, 1);
	scene.add(nodes);

	// Landing points s_1 … s_k
	const landMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
	let lands = new THREE.InstancedMesh(nodeGeometry, landMaterial, 1);
	scene.add(lands);

	// Columns (one per residue), thin
	const columnGeometry = new THREE.BufferGeometry();
	const columnMaterial = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1 });
	const columns = new THREE.LineSegments(columnGeometry, columnMaterial);
	scene.add(columns);

	const labels = new THREE.Group();
	scene.add(labels);

	const trailMaterial = new LineMaterial({ vertexColors: true, linewidth: 2.4, transparent: true });
	const shadowMaterial = new LineMaterial({ vertexColors: true, linewidth: 1.2, transparent: true, opacity: 0.35, depthWrite: false });
	const hotMaterial = new LineMaterial({ vertexColors: true, linewidth: 3.6, opacity: 0.85, transparent: true, depthTest: false });
	const linkMaterial = new LineMaterial({ vertexColors: true, linewidth: 3.5, transparent: true });
	const trail = new SegmentBatch(trailMaterial);
	const shadow = new SegmentBatch(shadowMaterial);
	const hot = new SegmentBatch(hotMaterial);
	const links = new SegmentBatch(linkMaterial);
	hot.mesh.renderOrder = 2;
	scene.add(shadow.mesh, trail.mesh, links.mesh, hot.mesh);

	// --- Overlay ------------------------------------------------------------------------

	const PW = 540;
	const panel = document.createElement('div');
	Object.assign(panel.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: `${PW}px`,
		padding: '10px 12px',
		background: 'rgba(12,14,22,0.86)',
		border: '1px solid #262b3b',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	const explain = document.createElement('div');
	Object.assign(explain.style, { fontSize: '11.5px', color: '#aab0c0', marginBottom: '6px' });
	explain.innerHTML =
		'<b style="color:#e8eaf0">Claim.</b> Any k nonzero residues mod a prime p can be ordered so that s<sub>j</sub> = a<sub>1</sub>+…+a<sub>j</sub> (j = 1…k) are all distinct, ' +
		'i.e. no block a<sub>i+1</sub>+…+a<sub>j</sub> ≡ 0 with 1 ≤ i &lt; j ≤ k. The start s<sub>0</sub> = 0 is not counted (a prefix may sum to 0). ' +
		'<b style="color:#e8eaf0">Picture.</b> Residue r at angle 2πr/p, landing s<sub>j</sub> at height j: valid = one landing per vertical line. ' +
		'A <span style="color:#ff6b7a">collision</span> = the walk returns to a column = a <span style="color:#ffa23a">zero-sum block</span>; ' +
		'a repair swaps a block element with an outside one (<span style="color:#6ff3ff">cyan</span>).';
	const status = document.createElement('div');
	const stripCanvas = document.createElement('canvas');
	const SH = 88;
	stripCanvas.width = PW * devicePixelRatio;
	stripCanvas.height = SH * devicePixelRatio;
	Object.assign(stripCanvas.style, { width: `${PW}px`, height: `${SH}px`, display: 'block', margin: '6px 0' });
	const row = document.createElement('div');
	Object.assign(row.style, { display: 'flex', gap: '12px', alignItems: 'flex-start' });
	const CW = 262;
	const CH = 118;
	const chartCanvas = document.createElement('canvas');
	chartCanvas.width = CW * devicePixelRatio;
	chartCanvas.height = CH * devicePixelRatio;
	Object.assign(chartCanvas.style, { width: `${CW}px`, height: `${CH}px`, flex: 'none' });
	const exhaustive = document.createElement('div');
	Object.assign(exhaustive.style, { fontSize: '11px', color: '#aab0c0', font: '11px/1.5 ui-monospace, monospace' });
	row.append(chartCanvas, exhaustive);
	const note = document.createElement('div');
	Object.assign(note.style, { marginTop: '6px', fontSize: '10.5px', color: '#7d8396' });
	note.innerHTML =
		'Graham 1971; proved for all sufficiently large p, the last range of k by Pham–Sauermann (Feb 2026 preprint). The swap repair is a <b>heuristic illustration</b> ' +
		'of "random order, then repair", not the paper\'s method. If it stalls (k near p) annealing takes over; for A = Z<sub>p</sub>\\{0} the explicit ordering ' +
		'a<sub>j</sub> = (g−1)g<sup>j−1</sup>, g a primitive root (s<sub>j</sub> = g<sup>j</sup>−1), is the fallback.';
	panel.append(explain, status, stripCanvas, row, note);
	document.body.appendChild(panel);
	const strip = stripCanvas.getContext('2d')!;
	const chart = chartCanvas.getContext('2d')!;

	// --- State ------------------------------------------------------------------------

	let rng = mulberry32(params.seed);
	let p = params.p;
	let A: number[] = [];
	let k = 0;
	let rep!: Repairer; // the current ordering and its sums
	let phase: Phase = 'walk';
	let revealed = 0; // landings shown
	let revealClock = 0;
	let eventClock = 0;
	let round = 0;
	let swaps = 0;
	let initialPairs = 0;
	let annealTime = 0;
	let anneal = { T: 1.5 };
	let solvedBy = '';
	let attack: (Swap & { stage: number }) | null = null; // stage 0: block shown, 1: swapped
	let preSums: Int32Array | null = null; // sums to display while the block is shown
	let doneTime = 0;
	let fail = '';

	// Display angles (unwrapped) for each landing, tweened toward the residue angles
	let phi = new Float64Array(1);
	let flash = new Float32Array(1);
	let swapGlow = new Float32Array(1); // per position, cyan glow after a swap
	let nodeGlow = new Float32Array(1);

	const angleOf = (r: number): number => (2 * Math.PI * r) / p;

	function rebuildRing(): void {
		scene.remove(nodes);
		nodes.dispose();
		nodes = new THREE.InstancedMesh(nodeGeometry, nodeMaterial, p);
		nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		scene.add(nodes);
		const nodeR = Math.min(0.11, 2.2 / p);
		const m = new THREE.Matrix4();
		for (let r = 0; r < p; r++) {
			const a = angleOf(r);
			m.makeScale(nodeR, nodeR, nodeR).setPosition(R * Math.sin(a), 0, R * Math.cos(a));
			nodes.setMatrixAt(r, m);
			nodes.setColorAt(r, BASE);
		}
		nodeGlow = new Float32Array(p);

		// Labels
		for (const child of labels.children) {
			const s = child as THREE.Sprite;
			s.material.map?.dispose();
			s.material.dispose();
		}
		labels.clear();
		const every = p <= 41 ? 1 : p <= 101 ? 5 : 10;
		const size = p <= 41 ? 0.42 : 0.38;
		for (let r = 0; r < p; r += every) {
			const sprite = labelSprite(String(r), r === 0 ? '#ffffff' : '#7f8aa6', size);
			const a = angleOf(r);
			sprite.position.set((R + 0.55) * Math.sin(a), 0.02, (R + 0.55) * Math.cos(a));
			labels.add(sprite);
		}
		startMarker.position.set(0, 0, R);
		startLabel.position.set(0, -0.45, R + 0.9);

		columnGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(p * 6), 3));
		columnGeometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p * 6), 3));
	}

	function newSet(): void {
		A = makeSet(p, params.k, params.type, rng);
		k = A.length;
		if (params.type === 'all nonzero') params.k = k;
		kCtl?.updateDisplay();

		scene.remove(lands);
		lands.dispose();
		lands = new THREE.InstancedMesh(nodeGeometry, landMaterial, k);
		lands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		lands.frustumCulled = false;
		scene.add(lands);
		trail.allocate(k);
		shadow.allocate(k);
		hot.allocate(k + 4);
		links.allocate(k);
		phi = new Float64Array(k + 1);
		flash = new Float32Array(k + 1);
		swapGlow = new Float32Array(k);
		startMonteCarlo();
	}

	function newRound(newOrder = true): void {
		round++;
		if (newOrder) rep = new Repairer(shuffle(A.slice(), rng), p);
		phase = 'walk';
		revealed = 0;
		revealClock = 0;
		eventClock = 0;
		swaps = 0;
		initialPairs = rep.cost;
		attack = null;
		preSums = null;
		annealTime = 0;
		anneal = { T: 1.5 };
		solvedBy = '';
		fail = '';
		// Every landing starts at the origin of the walk and flies out when revealed
		phi.fill(0);
		flash.fill(0);
		swapGlow.fill(0);
	}

	function restart(): void {
		p = params.p;
		rng = mulberry32(params.seed * 7919 + p);
		rebuildRing();
		newSet();
		round = 0;
		newRound();
	}

	// --- Monte Carlo: how many illustrated repairs a random ordering needs ----------

	const BUCKETS = ['0', '1', '2', '3', '4–7', '8–15', '16–63', '64+', 'stall'];
	const mc = { counts: new Array<number>(BUCKETS.length).fill(0), done: 0, total: 300, birthday: 0, key: '' };
	const mcRng = mulberry32(12345);
	function bucket(n: number): number {
		if (n < 0) return 8;
		if (n <= 3) return n;
		if (n < 8) return 4;
		if (n < 16) return 5;
		if (n < 64) return 6;
		return 7;
	}
	function startMonteCarlo(): void {
		mc.counts.fill(0);
		mc.done = 0;
		// Birthday heuristic: k sums independent and uniform would all differ with prob Π (1 − j/p)
		let b = 1;
		for (let j = 1; j < k; j++) b *= 1 - j / p;
		mc.birthday = b;
	}
	function stepMonteCarlo(budgetMs: number): void {
		const t0 = performance.now();
		const limit = Math.max(200, 6 * k);
		while (mc.done < mc.total && performance.now() - t0 < budgetMs) {
			const r = new Repairer(shuffle(A.slice(), mcRng), p);
			let n = 0;
			while (!r.valid && n < limit) {
				r.step(mcRng, 32, params.attack === 'first collision');
				n++;
			}
			mc.counts[bucket(r.valid ? n : -1)]++;
			mc.done++;
		}
	}

	// --- Exhaustive check over all subsets for small p -----------------------------

	const ex = { running: false, primes: [3, 5, 7, 11, 13, 17, 19], pi: 0, mask: 1, classes: 0, subsets: 0, lines: [] as string[], fail: 0 };
	const exRng = mulberry32(99);
	function startExhaustive(): void {
		ex.running = true;
		ex.pi = 0;
		ex.mask = 1;
		ex.classes = 0;
		ex.subsets = 0;
		ex.fail = 0;
		ex.lines = [];
	}
	function stepExhaustive(budgetMs: number): void {
		const t0 = performance.now();
		while (ex.running && performance.now() - t0 < budgetMs) {
			const q = ex.primes[ex.pi];
			const end = 1 << (q - 1);
			for (let n = 0; n < 400 && ex.mask < end; n++, ex.mask++) {
				ex.subsets++;
				if (!isCanonical(ex.mask, q)) continue;
				ex.classes++;
				if (!certify(subsetFromMask(ex.mask, q), q, exRng).order) ex.fail++;
			}
			if (ex.mask >= end) {
				ex.lines.push(
					`p=${String(q).padEnd(2)} ${String(ex.subsets).padStart(6)} sets ` +
						(ex.fail ? `<span style="color:#ff6b7a">${ex.fail} FAIL</span>` : '<span style="color:#7fe08a">✓</span>') +
						` <span style="color:#6b7186">(${ex.classes} classes)</span>`
				);
				ex.pi++;
				ex.mask = 1;
				ex.subsets = 0;
				ex.classes = 0;
				ex.fail = 0;
				if (ex.pi >= ex.primes.length) ex.running = false;
			}
		}
	}
	let lastEx = '';
	function drawExhaustive(): void {
		let html = '<div style="color:#e8eaf0;font-family:system-ui;font-size:11px;margin-bottom:2px">Exhaustive: every A ⊆ Z<sub>p</sub>\\{0}</div>';
		if (!ex.lines.length && !ex.running) html += '<div>press "verify all subsets"<br>in the GUI (p = 3 … 19)</div>';
		html += ex.lines.join('<br>');
		if (ex.running) {
			const q = ex.primes[ex.pi];
			html += `${ex.lines.length ? '<br>' : ''}p=${q} … ${((100 * ex.mask) / (1 << (q - 1))).toFixed(0)}%`;
		} else if (ex.lines.length) {
			html +=
				'<div style="font-family:system-ui;color:#7d8396;margin-top:3px">Each set got a valid ordering, checked. A ↦ cA keeps validity, so one set per dilation class is searched.</div>';
		}
		if (html !== lastEx) exhaustive.innerHTML = lastEx = html;
	}

	// --- Phase logic -----------------------------------------------------------------

	function sumsShown(): Int32Array {
		return preSums ?? rep.s;
	}

	function revealOne(): void {
		if (revealed >= k) return;
		revealed++;
		const s = rep.s;
		const r = s[revealed - 1];
		for (let q = 0; q < revealed - 1; q++) if (s[q] === r) flash[revealed] = 1;
		nodeGlow[r] = 1;
		if (revealed === k) eventClock = 0;
	}

	function repairEvent(): void {
		if (attack && attack.stage === 0) {
			// Second half: perform the swap that was chosen
			attack.stage = 1;
			preSums = null;
			for (let q = attack.u; q < attack.v; q++) nodeGlow[rep.s[q]] = 1;
			swapGlow[attack.u] = 1;
			swapGlow[attack.v] = 1;
			swaps++;
			return;
		}
		if (rep.valid) {
			phase = 'done';
			solvedBy = swaps ? `${swaps} repair swap${swaps > 1 ? 's' : ''}` : 'already valid';
			doneTime = 0;
			attack = null;
			return;
		}
		if (swaps >= Math.max(40, 2 * k)) {
			phase = 'anneal';
			attack = null;
			return;
		}
		// First half: choose a collision and a swap, keep showing the old sums
		preSums = rep.s.slice();
		const swap = rep.step(rng, 32, params.attack === 'first collision')!;
		attack = { ...swap, stage: 0 };
	}

	function annealFrame(delta: number): void {
		annealTime += delta;
		const iters = Math.round(6000 * params.speed);
		if (rep.anneal(rng, iters, anneal)) {
			phase = 'done';
			solvedBy = `${swaps} repair swaps, then annealing`;
			doneTime = 0;
			return;
		}
		if (annealTime > 5) {
			if (params.type === 'all nonzero' || k === p - 1) {
				rep = new Repairer(primitiveRootOrdering(p), p);
				phase = 'done';
				solvedBy = 'explicit ordering a_j = (g−1)g^(j−1)';
				doneTime = 0;
			} else {
				fail = 'search gave up (a limit of this heuristic, not a counterexample): new random start';
				newRound();
			}
		}
	}

	// --- Frame drawing ------------------------------------------------------------------

	const tmpM = new THREE.Matrix4();
	const tmpC = new THREE.Color();
	const tmpC2 = new THREE.Color();
	const white = new THREE.Color(1, 1, 1);
	let time = 0;

	const lift = (): number => params.lift;
	const yOf = (j: number): number => lift() * (HEIGHT * j) / Math.max(k, 1);
	const px = (a: number): number => R * Math.sin(a);
	const pz = (a: number): number => R * Math.cos(a);

	function landingColor(j: number, s: Int32Array, mult: Int32Array, out: THREE.Color): THREE.Color {
		if (phase === 'done') {
			stepColor(j, k, out);
			return out.lerp(GOLD, 0.55 * Math.exp(-doneTime * 1.2) + 0.15);
		}
		if (mult[s[j - 1]] > 1) return out.copy(RED);
		return stepColor(j, k, out);
	}

	const mult = new Int32Array(256);
	function draw(delta: number): void {
		const s = sumsShown();
		// Multiplicities among revealed landings
		const M = mult.length >= p ? mult : new Int32Array(p);
		M.fill(0, 0, p);
		for (let q = 0; q < revealed; q++) M[s[q]]++;

		// Tween angles
		const ease = 1 - Math.exp(-delta * 9 * Math.max(0.6, params.speed));
		for (let j = 1; j <= k; j++) {
			const target = j <= revealed ? angleOf(s[j - 1]) : phi[j - 1];
			let d = target - phi[j];
			d = mod(d + Math.PI, 2 * Math.PI) - Math.PI;
			phi[j] += d * ease;
			flash[j] *= Math.exp(-delta * 2.2);
		}
		for (let q = 0; q < k; q++) swapGlow[q] *= Math.exp(-delta * 1.6);

		// Landings
		const landR = Math.min(0.16, 3.2 / p) * (p > 60 ? 1.15 : 1);
		for (let j = 1; j <= k; j++) {
			const shown = j <= revealed;
			const pulse = 1 + 1.6 * flash[j] + (phase === 'done' ? 0.35 * Math.exp(-doneTime * 2) : 0);
			const sc = shown ? landR * pulse : 0;
			tmpM.makeScale(sc, sc, sc).setPosition(px(phi[j]), yOf(j), pz(phi[j]));
			lands.setMatrixAt(j - 1, tmpM);
			landingColor(j, s, M, tmpC);
			if (flash[j] > 0.02) tmpC.lerp(white, flash[j] * 0.6);
			lands.setColorAt(j - 1, tmpC);
		}
		lands.instanceMatrix.needsUpdate = true;
		if (lands.instanceColor) lands.instanceColor.needsUpdate = true;

		// Residue nodes: occupied ones lit
		for (let r = 0; r < p; r++) {
			nodeGlow[r] *= Math.exp(-delta * 1.5);
			if (M[r] > 1) tmpC.copy(RED).multiplyScalar(0.7 + 0.3 * Math.sin(time * 8));
			else if (M[r] === 1) tmpC.copy(BASE).lerp(phase === 'done' ? GOLD : CYAN, 0.55);
			else tmpC.copy(BASE);
			tmpC.lerp(white, nodeGlow[r] * 0.5);
			nodes.setColorAt(r, tmpC);
		}
		if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;

		// Columns
		const L = lift();
		const top = HEIGHT * L + 0.3;
		const cp = columnGeometry.getAttribute('position') as THREE.BufferAttribute;
		const cc = columnGeometry.getAttribute('color') as THREE.BufferAttribute;
		for (let r = 0; r < p; r++) {
			const a = angleOf(r);
			const x = px(a);
			const z = pz(a);
			cp.setXYZ(2 * r, x, 0, z);
			cp.setXYZ(2 * r + 1, x, top, z);
			const base = M[r] > 1 ? 0.55 : M[r] === 1 ? 0.22 : 0.07;
			const col = M[r] > 1 ? RED : phase === 'done' && M[r] ? GOLD : CYAN;
			tmpC.copy(col).multiplyScalar(base * L);
			cc.setXYZ(2 * r, tmpC.r * 0.4, tmpC.g * 0.4, tmpC.b * 0.4);
			cc.setXYZ(2 * r + 1, tmpC.r, tmpC.g, tmpC.b);
		}
		cp.needsUpdate = true;
		cc.needsUpdate = true;
		columns.visible = params.columns && L > 0.02;

		// Trail chords and the floor shadow (the star-polygon picture)
		trail.count = 0;
		shadow.count = 0;
		links.count = 0;
		hot.count = 0;
		let prevX = px(0);
		let prevZ = pz(0);
		let prevY = 0;
		stepColor(1, k, tmpC2);
		for (let j = 1; j <= revealed; j++) {
			const x = px(phi[j]);
			const z = pz(phi[j]);
			const y = yOf(j);
			landingColor(j, s, M, tmpC);
			trail.push(prevX, prevY, prevZ, x, y, z, tmpC2, tmpC);
			if (params.shadow && L > 0.05) shadow.push(prevX, 0.005, prevZ, x, 0.005, z, tmpC2, tmpC);
			tmpC2.copy(tmpC);
			prevX = x;
			prevY = y;
			prevZ = z;
		}

		// Vertical red links between colliding landings on the same column
		if (L > 0.02 && phase !== 'done') {
			const lastAt = new Int32Array(p).fill(-1);
			for (let j = 1; j <= revealed; j++) {
				const r = s[j - 1];
				if (lastAt[r] >= 0) {
					const i = lastAt[r];
					const a = phi[j];
					const pulse = 0.6 + 0.4 * Math.sin(time * 7);
					tmpC.copy(RED).multiplyScalar(pulse);
					links.push(px(phi[i]), yOf(i), pz(phi[i]), px(a), yOf(j), pz(a), tmpC, tmpC);
				}
				lastAt[r] = j;
			}
		}

		// The attacked zero-sum block (orange) and the swapped elements (cyan)
		if (attack) {
			if (attack.stage === 0) {
				for (let q = attack.i + 1; q <= attack.j; q++) {
					hot.push(px(phi[q - 1]), yOf(q - 1), pz(phi[q - 1]), px(phi[q]), yOf(q), pz(phi[q]), ORANGE, ORANGE);
				}
			}
			for (const pos of [attack.u, attack.v]) {
				const q = pos + 1; // element a_q is the chord landing q−1 → q
				const glow = attack.stage === 0 ? 1 : swapGlow[pos];
				if (glow < 0.05) continue;
				tmpC.copy(CYAN).multiplyScalar(glow);
				hot.push(px(phi[q - 1]), yOf(q - 1), pz(phi[q - 1]), px(phi[q]), yOf(q), pz(phi[q]), tmpC, tmpC);
			}
		}

		trail.commit();
		shadow.commit();
		links.commit();
		hot.commit();

		startMarker.scale.setScalar(Math.min(1, 14 / p) + 0.25);
	}

	// --- Strip + status ----------------------------------------------------------------

	function drawStrip(): void {
		const dpr = devicePixelRatio;
		const g = strip;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, PW, SH);
		const s = sumsShown();
		const a = attack && attack.stage === 0 && preSums ? preOrder() : rep.a;
		const left = 22;
		const w = (PW - left - 2) / k;
		const cell = Math.max(1, w - (w > 6 ? 2 : 0.5));
		const y1 = 12;
		const y2 = 40;
		const hh = 22;
		const big = w >= 15;
		g.font = `${w >= 22 ? 11 : 9}px ui-monospace, monospace`;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillStyle = '#7d8396';
		g.textAlign = 'left';
		g.fillText('a', 2, y1 + hh / 2);
		g.fillText('s', 2, y2 + hh / 2);
		g.textAlign = 'center';
		const M = new Int32Array(p);
		for (let q = 0; q < revealed; q++) M[s[q]]++;
		for (let q = 0; q < k; q++) {
			const x = left + q * w;
			const j = q + 1;
			stepColor(j, k, tmpC);
			// element row
			let fill = `rgba(${(tmpC.r * 255) | 0},${(tmpC.g * 255) | 0},${(tmpC.b * 255) | 0},0.28)`;
			if (attack && (q === attack.u || q === attack.v) && (attack.stage === 0 || swapGlow[q] > 0.1)) fill = '#2bb7c9';
			else if (attack && attack.stage === 0 && j > attack.i && j <= attack.j) fill = 'rgba(255,162,58,0.55)';
			g.fillStyle = fill;
			g.fillRect(x, y1, cell, hh);
			if (big) {
				g.fillStyle = '#e8eaf0';
				g.fillText(String(a[q]), x + cell / 2, y1 + hh / 2 + 1);
			}
			// partial-sum row
			if (j <= revealed) {
				const bad = M[s[q]] > 1 && phase !== 'done';
				g.fillStyle = bad ? 'rgba(255,59,78,0.75)' : phase === 'done' ? 'rgba(255,211,107,0.35)' : 'rgba(111,243,255,0.16)';
				g.fillRect(x, y2, cell, hh);
				if (big) {
					g.fillStyle = bad ? '#fff' : '#cfd3dc';
					g.fillText(String(s[q]), x + cell / 2, y2 + hh / 2 + 1);
				}
			} else {
				g.strokeStyle = '#262b3b';
				g.strokeRect(x + 0.5, y2 + 0.5, cell - 1, hh - 1);
			}
		}
		// Bracket under the zero-sum block
		if (attack && attack.stage === 0) {
			const x0 = left + attack.i * w;
			const x1 = left + attack.j * w - (w > 6 ? 2 : 0);
			const y = y2 + hh + 4;
			g.strokeStyle = '#ffa23a';
			g.lineWidth = 1.5;
			g.beginPath();
			g.moveTo(x0, y - 3);
			g.lineTo(x0, y);
			g.lineTo(x1, y);
			g.lineTo(x1, y - 3);
			g.stroke();
			g.fillStyle = '#ffa23a';
			g.font = '11px ui-monospace, monospace';
			const label = `a${sub(attack.i + 1)}+…+a${sub(attack.j)} ≡ 0  (s${sub(attack.i)} = s${sub(attack.j)})`;
			const tx = Math.min(Math.max((x0 + x1) / 2, 110), PW - 110);
			g.fillText(label, tx, y + 10);
		}
	}

	const SUB = '₀₁₂₃₄₅₆₇₈₉';
	const sub = (n: number): string => String(n).replace(/\d/g, (d) => SUB[+d]);

	// The ordering before the pending swap (for display while the block is shown)
	function preOrder(): number[] {
		const a = rep.a.slice();
		if (attack) {
			const t = a[attack.u];
			a[attack.u] = a[attack.v];
			a[attack.v] = t;
		}
		return a;
	}

	function drawStatus(): void {
		const sumA = A.reduce((x, y) => x + y, 0) % p;
		const typeLabel =
			params.type === 'interval' ? `{1,…,${k}}` : params.type === 'symmetric' ? '{±1, ±2, …}' : params.type === 'all nonzero' ? 'Z<sub>p</sub>\\{0}' : params.type;
		let state = '';
		const pairs = rep.cost;
		if (phase === 'walk') state = `walking: ${revealed}/${k} sums placed`;
		else if (phase === 'repair')
			state = `repairing: <span style="color:#ff6b7a">${pairs} colliding pair${pairs === 1 ? '' : 's'}</span>, ${swaps} swap${swaps === 1 ? '' : 's'} so far`;
		else if (phase === 'anneal') state = `illustrated repair stalled → annealing search… ${pairs} colliding pairs`;
		else state = `<span style="color:#ffd36b">all ${k} partial sums distinct ✓</span> (${solvedBy})`;
		const html =
			`<b>p = ${p}</b>, A = ${typeLabel}, k = ${k}, ΣA ≡ ${sumA}${sumA === 0 ? ' (so s<sub>k</sub> = 0: fine, s<sub>0</sub> is not counted)' : ''} · round ${round}` +
			`<br>random start had ${initialPairs} colliding pair${initialPairs === 1 ? '' : 's'} · ${state}` +
			(fail ? `<br><span style="color:#ff9f6b">${fail}</span>` : '');
		if (html !== lastStatus) status.innerHTML = lastStatus = html;
	}
	let lastStatus = '';

	function drawChart(): void {
		const dpr = devicePixelRatio;
		const g = chart;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, CW, CH);
		g.font = '10px system-ui, sans-serif';
		g.fillStyle = '#e8eaf0';
		g.textAlign = 'left';
		g.fillText(`Repair swaps needed, ${mc.done} random orderings of this A`, 0, 10);
		const m = { l: 4, r: 4, t: 30, b: 26 };
		const w = CW - m.l - m.r;
		const h = CH - m.t - m.b;
		const n = BUCKETS.length;
		const bw = w / n;
		const max = Math.max(1, ...mc.counts);
		for (let b = 0; b < n; b++) {
			const v = mc.counts[b];
			const bh = (v / max) * h;
			g.fillStyle = b === 0 ? '#ffd36b' : b === 8 ? '#ff6b7a' : '#4fb8d8';
			g.fillRect(m.l + b * bw + 2, m.t + h - bh, bw - 4, bh);
			g.fillStyle = '#7d8396';
			g.textAlign = 'center';
			g.fillText(BUCKETS[b], m.l + b * bw + bw / 2, m.t + h + 10);
			if (v && mc.done) {
				g.fillStyle = '#aab0c0';
				g.fillText(`${Math.round((100 * v) / mc.done)}%`, m.l + b * bw + bw / 2, m.t + h - bh - 3);
			}
		}
		g.textAlign = 'left';
		g.fillStyle = '#aab0c0';
		const valid0 = mc.done ? (100 * mc.counts[0]) / mc.done : 0;
		g.fillText(
			`already valid: ${valid0.toFixed(1)}%  ·  birthday guess Π(1−j/p): ${mc.birthday < 1e-5 ? (100 * mc.birthday).toExponential(1) : (100 * mc.birthday).toFixed(mc.birthday < 0.01 ? 3 : 1)}%`,
			0,
			CH - 2
		);
	}

	// --- GUI ------------------------------------------------------------------------------

	const setF = gui.addFolder('Set A ⊆ Z_p \\ {0}');
	setF.add(params, 'p', PRIMES).onChange(() => {
		params.k = Math.min(params.k, params.p - 1);
		kCtl.max(params.p - 1).updateDisplay();
		restart();
	});
	const kCtl = setF.add(params, 'k', 1, params.p - 1, 1).onFinishChange(() => {
		if (params.type === 'all nonzero') params.type = 'random';
		setF.controllersRecursive().forEach((c) => c.updateDisplay());
		newSet();
		newRound();
	});
	setF.add(params, 'type', SET_TYPES).onChange(() => {
		newSet();
		newRound();
	});
	setF.add(params, 'newSetEachRound').name('new set each round');
	setF.add({ f: () => { newSet(); newRound(); } }, 'f').name('new set now');

	const anim = gui.addFolder('Animation');
	anim.add(params, 'playing').name('play').listen();
	anim.add(params, 'speed', 0.2, 5, 0.05);
	anim.add({ f: () => { params.playing = false; nextEvent(); } }, 'f').name('step ▸');
	anim.add({ f: () => newRound() }, 'f').name('new random ordering');
	anim.add(params, 'attack', ['random collision', 'first collision']).name('repair attacks');

	const viewF = gui.addFolder('View');
	viewF.add(params, 'lift', 0, 1, 0.01).name('lift (circle ↔ helix)').listen().onChange((v: number) => (liftTarget = v));
	viewF.add({ f: () => (liftTarget = liftTarget > 0.5 ? 0 : 1) }, 'f').name('toggle circle / helix');
	viewF.add(params, 'columns').name('residue columns');
	viewF.add(params, 'shadow').name('floor shadow (star polygon)');
	viewF.add(params, 'bloom');
	viewF.add(params, 'rotate').name('auto-rotate');
	viewF.add(params, 'explain').name('show explanation').onChange((v: boolean) => (explain.style.display = v ? 'block' : 'none'));

	const verify = gui.addFolder('Verify');
	verify.add({ f: startExhaustive }, 'f').name('verify all subsets, p ≤ 19');
	verify.add({ f: () => { mc.total += 300; } }, 'f').name('+300 Monte Carlo samples');

	const presets: Record<string, () => void> = {
		'p = 37, random k = 18': () => Object.assign(params, { p: 37, k: 18, type: 'random', lift: 1 }),
		'p = 11, small (exhaustive scale)': () => Object.assign(params, { p: 11, k: 7, type: 'random', lift: 1 }),
		'interval {1..k}, p = 31': () => Object.assign(params, { p: 31, k: 16, type: 'interval', lift: 1 }),
		'symmetric {±1, ±2, …}, p = 41': () => Object.assign(params, { p: 41, k: 20, type: 'symmetric', lift: 1 }),
		'all nonzero, p = 23': () => Object.assign(params, { p: 23, k: 22, type: 'all nonzero', lift: 1 }),
		'p = 199, k = 60, flat circle': () => Object.assign(params, { p: 199, k: 60, type: 'random', lift: 0 }),
	};
	const presetState = { preset: 'p = 37, random k = 18' };
	gui.add(presetState, 'preset', Object.keys(presets)).name('preset').onChange((name: string) => {
		presets[name]();
		liftTarget = params.lift;
		kCtl.max(params.p - 1);
		gui.controllersRecursive().forEach((c) => c.updateDisplay());
		restart();
	});

	// --- Events --------------------------------------------------------------------------

	function nextEvent(): void {
		if (phase === 'walk') {
			revealOne();
			if (revealed >= k) phase = 'repair';
		} else if (phase === 'repair') repairEvent();
		else if (phase === 'anneal') annealFrame(0.3);
		else if (phase === 'done') nextRound();
	}

	function nextRound(): void {
		if (params.newSetEachRound && params.type !== 'all nonzero' && params.type !== 'interval') newSet();
		newRound();
	}

	restart();

	return {
		update(delta) {
			delta = Math.min(delta, 0.05);
			time += delta;
			// Shift the picture right of the overlay panel (film offset survives resizes)
			const shift = innerWidth > 900 ? 0.13 : 0;
			camera.filmOffset = -shift * camera.getFilmWidth() * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
			camera.updateProjectionMatrix();
			controls.autoRotate = params.rotate;
			// Many overlapping chords (flat view, large k) would saturate the bloom
			bloom.strength = 0.85 * (0.45 + 0.55 * params.lift) * Math.min(1, Math.pow(24 / Math.max(k, 1), 0.35));
			trailMaterial.linewidth = 1.4 + params.lift * Math.min(1, 40 / Math.max(k, 1));
			params.lift += (liftTarget - params.lift) * (1 - Math.exp(-delta * 4));
			if (Math.abs(params.lift - liftTarget) < 1e-3) params.lift = liftTarget;

			if (params.playing) {
				const sp = params.speed;
				if (phase === 'walk') {
					// The full walk takes about 3 s at speed 1
					revealClock += delta * sp * Math.max(5, k / 3);
					while (revealClock >= 1 && revealed < k) {
						revealClock -= 1;
						revealOne();
					}
					if (revealed >= k) {
						eventClock += delta * sp;
						if (eventClock > 0.6) {
							phase = 'repair';
							eventClock = 0;
						}
					}
				} else if (phase === 'repair') {
					eventClock += delta * sp;
					const period = attack && attack.stage === 0 ? 0.75 : 0.45;
					if (eventClock >= period) {
						eventClock = 0;
						repairEvent();
					}
				} else if (phase === 'anneal') {
					annealFrame(delta);
				} else {
					doneTime += delta * sp;
					if (doneTime > 3) nextRound();
				}
			} else if (phase === 'done') doneTime += delta;

			if (mc.done < mc.total) stepMonteCarlo(4);
			if (ex.running) stepExhaustive(8);

			draw(delta);
			drawStrip();
			drawStatus();
			drawChart();
			drawExhaustive();
		},
		render() {
			if (params.bloom) composer.render();
			else renderer.render(scene, camera);
		},
	};
};
