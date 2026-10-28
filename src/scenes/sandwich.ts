import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';
import { layerStats, sampleSandwich, verify, type LayerStats, type Sandwich } from './sandwich/sandwich';

// Sandwich conjecture (Kim–Vu 2004; proof announced by Montgomery, Behague,
// Iľkovič, 2026): for d ≫ log n one can couple G(n,p₁), the uniform random
// d-regular graph G_{n,d} and G(n,p₂), with p₁ = (1−o(1))d/n and
// p₂ = (1+o(1))d/n, so that G(n,p₁) ⊆ G_{n,d} ⊆ G(n,p₂) with high
// probability. See ./sandwich/sandwich.ts for what this demo samples exactly
// (both binomial layers) and what it only illustrates (the regular layer is a
// sandwiched d-regular graph, not a uniform sample).

const RADIUS = 5;
const LAYER_COLORS = [new THREE.Color(0x4fc3f7), new THREE.Color(0xffc93c), new THREE.Color(0xff6f91)];
const CSS = ['#4fc3f7', '#ffc93c', '#ff6f91'];
const NAMES = ['G(n,p₁)', 'G<sub>n,d</sub>', 'G(n,p₂)'];
const ROLES = ['bottom bread', 'cheese', 'top bread'];

interface Preset {
	n: number;
	d: number;
	eps: number;
}
const PRESETS: Record<string, Preset> = {
	'n=120, d=40, ε=0.45 (comfortable)': { n: 120, d: 40, eps: 0.45 },
	'n=120, d=40, ε=0.30 (tight: often fails)': { n: 120, d: 40, eps: 0.3 },
	'n=120, d=6, ε=0.45 (sparse: d not ≫ log n)': { n: 120, d: 6, eps: 0.45 },
	'n=200, d=80, ε=0.35 (bigger)': { n: 200, d: 80, eps: 0.35 },
	'n=40, d=12, ε=0.7 (small, readable)': { n: 40, d: 12, eps: 0.7 },
};

// Fat-line batch for one layer: edges are stored in label order, so the
// revealed part is always a prefix and only instanceCount changes
class EdgeBatch {
	readonly mesh: LineSegments2;
	readonly material: LineMaterial;
	edges: Int32Array = new Int32Array(0); // G₂ edge index for each segment

	constructor(color: THREE.Color, width: number) {
		this.material = new LineMaterial({ color, linewidth: width, transparent: true, opacity: 0.3, depthWrite: false });
		this.mesh = new LineSegments2(new LineSegmentsGeometry(), this.material);
		this.mesh.frustumCulled = false;
	}

	set(positions: Float32Array, edges: Int32Array): void {
		this.mesh.geometry.dispose();
		const g = new LineSegmentsGeometry();
		g.setPositions(positions.length ? positions : new Float32Array(6));
		this.mesh.geometry = g;
		this.edges = edges;
	}

	// Show the edges whose G₂ index is < r
	reveal(r: number): number {
		let lo = 0;
		let hi = this.edges.length;
		while (lo < hi) {
			const mid = (lo + hi) >>> 1;
			if (this.edges[mid] < r) lo = mid + 1;
			else hi = mid;
		}
		this.mesh.geometry.instanceCount = lo;
		this.mesh.visible = lo > 0;
		return lo;
	}
}

// Additive overlay for the freshly flipped edges and the focus vertex
class GlowBatch {
	readonly mesh: LineSegments2;
	readonly positions: Float32Array;
	readonly colors: Float32Array;
	readonly capacity: number;
	count = 0;

	constructor(capacity: number, width: number) {
		this.capacity = capacity;
		this.positions = new Float32Array(capacity * 6);
		this.colors = new Float32Array(capacity * 6);
		const g = new LineSegmentsGeometry();
		g.setPositions(this.positions);
		g.setColors(this.colors);
		const material = new LineMaterial({
			vertexColors: true,
			linewidth: width,
			transparent: true,
			blending: THREE.AdditiveBlending,
			depthWrite: false,
		});
		this.mesh = new LineSegments2(g, material);
		this.mesh.frustumCulled = false;
		this.mesh.renderOrder = 2;
	}

	push(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: THREE.Color, s: number, w: number): void {
		if (this.count >= this.capacity) return;
		const o = this.count++ * 6;
		const p = this.positions;
		p[o] = x0;
		p[o + 1] = y0;
		p[o + 2] = z0;
		p[o + 3] = x1;
		p[o + 4] = y1;
		p[o + 5] = z1;
		const q = this.colors;
		q[o] = q[o + 3] = c.r * s + w;
		q[o + 1] = q[o + 4] = c.g * s + w;
		q[o + 2] = q[o + 5] = c.b * s + w;
	}

	commit(): void {
		const g = this.mesh.geometry;
		g.instanceCount = this.count;
		for (const name of ['instanceStart', 'instanceColorStart']) {
			const data = (g.attributes[name] as THREE.InterleavedBufferAttribute).data;
			data.clearUpdateRanges();
			data.addUpdateRange(0, this.count * 6);
			data.needsUpdate = true;
		}
		this.mesh.visible = this.count > 0;
	}
}

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	scene.background = new THREE.Color(0x0a0b11);

	const params = {
		preset: Object.keys(PRESETS)[0],
		n: 120,
		d: 40,
		eps: 0.45,
		seed: 3,
		play: true,
		speed: 1,
		loop: true,
		gap: 4,
		spin: true,
		focus: true,
		plates: true,
		edgeGlow: 1,
	};

	// --- Scene objects ----------------------------------------------------------

	const stack = new THREE.Group();
	scene.add(stack);

	const plates: THREE.Mesh[] = [];
	const rims: THREE.LineLoop[] = [];
	const layerGroups: THREE.Group[] = [];
	const plateGeometry = new THREE.CircleGeometry(RADIUS + 0.55, 128);
	plateGeometry.rotateX(-Math.PI / 2);
	const rimPoints: THREE.Vector3[] = [];
	for (let i = 0; i < 128; i++) {
		const a = (i / 128) * Math.PI * 2;
		rimPoints.push(new THREE.Vector3(Math.cos(a) * (RADIUS + 0.55), 0, Math.sin(a) * (RADIUS + 0.55)));
	}
	const rimGeometry = new THREE.BufferGeometry().setFromPoints(rimPoints);
	const batches: EdgeBatch[] = [];
	for (let L = 0; L < 3; L++) {
		const group = new THREE.Group();
		stack.add(group);
		layerGroups.push(group);
		const plate = new THREE.Mesh(
			plateGeometry,
			new THREE.MeshBasicMaterial({
				color: LAYER_COLORS[L].clone().multiplyScalar(L === 1 ? 0.5 : 0.35),
				transparent: true,
				opacity: L === 1 ? 0.13 : 0.09,
				side: THREE.DoubleSide,
				depthWrite: false,
			})
		);
		plate.position.y = -0.002;
		group.add(plate);
		plates.push(plate);
		const rim = new THREE.LineLoop(rimGeometry, new THREE.LineBasicMaterial({ color: LAYER_COLORS[L], transparent: true, opacity: 0.45 }));
		group.add(rim);
		rims.push(rim);
		const batch = new EdgeBatch(LAYER_COLORS[L], L === 1 ? 1.4 : 1.1);
		group.add(batch.mesh);
		batches.push(batch);
	}

	const glowBatch = new GlowBatch(4096, 2.2);
	stack.add(glowBatch.mesh);

	// Vertical threads, one per vertex, through all three layers
	const threads = new THREE.LineSegments(
		new THREE.BufferGeometry(),
		new THREE.LineBasicMaterial({ color: 0x8890a8, transparent: true, opacity: 0.18, depthWrite: false })
	);
	stack.add(threads);

	// Vertices: 3n instanced spheres
	const sphere = new THREE.SphereGeometry(1, 12, 8);
	const dotMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
	let dots = new THREE.InstancedMesh(sphere, dotMaterial, 1);
	stack.add(dots);

	// Focus vertex v: for each neighbour u, a lit thread at u from the layer
	// where the edge uv first appears up to the top (G₁ ⊆ H ⊆ G₂ edge by edge)
	const MAX_LIFT = 2 * 220;
	const liftPos = new Float32Array(MAX_LIFT * 2 * 3);
	const liftCol = new Float32Array(MAX_LIFT * 2 * 3);
	const liftGeometry = new THREE.BufferGeometry();
	liftGeometry.setAttribute('position', new THREE.BufferAttribute(liftPos, 3).setUsage(THREE.DynamicDrawUsage));
	liftGeometry.setAttribute('color', new THREE.BufferAttribute(liftCol, 3).setUsage(THREE.DynamicDrawUsage));
	const lifts = new THREE.LineSegments(
		liftGeometry,
		new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
	);
	lifts.frustumCulled = false;
	stack.add(lifts);
	const focusThread = new THREE.Line(
		new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
		new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
	);
	stack.add(focusThread);

	// --- Labels next to the plates -------------------------------------------------

	const labels = [0, 1, 2].map((L) => {
		const div = document.createElement('div');
		Object.assign(div.style, {
			position: 'absolute',
			font: '12px/1.3 ui-monospace, monospace',
			color: CSS[L],
			pointerEvents: 'none',
			whiteSpace: 'nowrap',
			textShadow: '0 0 6px #000',
		});
		div.innerHTML = `${NAMES[L]}<br><span style="color:#8a90a0">${ROLES[L]}</span>`;
		document.body.appendChild(div);
		return div;
	});

	// --- Overlay panel ---------------------------------------------------------------

	const panel = document.createElement('div');
	Object.assign(panel.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: '410px',
		padding: '10px 12px',
		background: 'rgba(14,15,22,0.88)',
		border: '1px solid #262a38',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	const head = document.createElement('div');
	const PW = 410;
	const PH = 130;
	const hist = document.createElement('canvas');
	hist.width = PW * devicePixelRatio;
	hist.height = PH * devicePixelRatio;
	Object.assign(hist.style, { width: `${PW}px`, height: `${PH}px`, display: 'block', margin: '6px 0 4px' });
	const table = document.createElement('div');
	const focusLine = document.createElement('div');
	Object.assign(focusLine.style, { marginTop: '4px', font: '11px/1.4 ui-monospace, monospace', color: '#aab0bd' });
	const trialsLine = document.createElement('div');
	Object.assign(trialsLine.style, { marginTop: '4px', fontSize: '11px', color: '#aab0bd' });
	const note = document.createElement('details');
	note.style.marginTop = '6px';
	note.style.pointerEvents = 'auto';
	note.style.fontSize = '11px';
	note.style.color = '#8a90a0';
	note.innerHTML =
		'<summary style="cursor:pointer;color:#aab0bd">What you see &middot; what is exact</summary>' +
		'Every pair of vertices gets one uniform label <i>U</i>. <b>Exact:</b> the bottom bread {<i>U</i> &lt; p<sub>1</sub>} and top bread {<i>U</i> &lt; p<sub>2</sub>} ' +
		'are true binomial random graphs, nested by construction; the sweep reveals pairs in order of <i>U</i>. ' +
		'A pair with <i>U</i> &lt; p<sub>1</sub> is a &ldquo;heads&rdquo; and lands in all three layers; for p<sub>1</sub> &le; <i>U</i> &lt; p<sub>2</sub> the cheese may or may not take it. ' +
		'<b>Illustrative:</b> the cheese is a d-regular graph found between the breads by a greedy pass in label order plus alternating-trail repairs; ' +
		'it is verified d-regular and sandwiched, but it is <i>not</i> a uniform sample of G<sub>n,d</sub>. The theorem&rsquo;s content is that a coupling exists ' +
		'in which the middle layer is exactly uniform (Montgomery&ndash;Behague&ndash;Iľkovič adapt a 2019 edge-by-edge scheme of Gao, Isaev and McKay with carefully weighted second coins; not reproduced here). ' +
		'At small n the &ldquo;o(1)&rdquo; is large: degrees in G(n,p) fluctuate by about &radic;(d log n), so ε must be big for Δ(G<sub>1</sub>) &le; d &le; δ(G<sub>2</sub>). ' +
		'Monotone statistics are ordered automatically once the layers are nested.';
	panel.append(head, hist, table, focusLine, trialsLine, note);
	document.body.appendChild(panel);
	const g = hist.getContext('2d')!;

	// --- State -------------------------------------------------------------------------

	let S!: Sandwich;
	let pos!: Float32Array; // vertex positions on the unit circle (x, z)
	let nb1: number[][] = []; // incident G₂ edges per vertex
	let threshold = 0; // reveal level in label units
	let tEnd = 1;
	let hold = 0;
	let focusV = 0;
	let focusTimer = 0;
	let statsTimer = 0;
	let liveStats: LayerStats[] = [];
	let finalCheck = '';
	const degLive = [new Int32Array(0), new Int32Array(0), new Int32Array(0)];

	function rebuild(): void {
		if ((params.n * params.d) % 2 === 1) params.d -= 1;
		params.d = Math.min(params.d, params.n - 2);
		gui.controllersRecursive().forEach((c) => c.updateDisplay());
		S = sampleSandwich(params.n, params.d, params.eps, params.seed);
		const { n, m, eu, ev, inH, m1 } = S;

		pos = new Float32Array(n * 2);
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2 + Math.PI / 2;
			pos[2 * i] = Math.cos(a) * RADIUS;
			pos[2 * i + 1] = Math.sin(a) * RADIUS;
		}
		nb1 = Array.from({ length: n }, () => []);
		for (let k = 0; k < m; k++) {
			nb1[eu[k]].push(k);
			nb1[ev[k]].push(k);
		}

		// Layer edge lists (indices into the G₂ list)
		const lists: number[][] = [[], [], []];
		for (let k = 0; k < m; k++) {
			if (k < m1) lists[0].push(k);
			if (inH[k]) lists[1].push(k);
			lists[2].push(k);
		}
		for (let L = 0; L < 3; L++) {
			const list = lists[L];
			const p = new Float32Array(list.length * 6);
			list.forEach((k, i) => {
				p[i * 6] = pos[2 * eu[k]];
				p[i * 6 + 2] = pos[2 * eu[k] + 1];
				p[i * 6 + 3] = pos[2 * ev[k]];
				p[i * 6 + 5] = pos[2 * ev[k] + 1];
			});
			batches[L].set(p, Int32Array.from(list));
			degLive[L] = new Int32Array(n);
		}

		const tp = new Float32Array(n * 6);
		for (let i = 0; i < n; i++) {
			tp.set([pos[2 * i], -1, pos[2 * i + 1], pos[2 * i], 1, pos[2 * i + 1]], i * 6);
		}
		threads.geometry.dispose();
		threads.geometry = new THREE.BufferGeometry();
		threads.geometry.setAttribute('position', new THREE.BufferAttribute(tp, 3));

		stack.remove(dots);
		dots.dispose();
		dots = new THREE.InstancedMesh(sphere, dotMaterial, 3 * n);
		dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(9 * n), 3);
		stack.add(dots);

		tEnd = Math.min(1, S.p2 * 1.04);
		threshold = 0;
		hold = 0;
		focusV = Math.floor(n / 3);

		// Final verification and monotone statistics
		if (S.status === 'ok') {
			const c = verify(S);
			const ok = c.regular && c.simple && c.g1NotInH === 0;
			finalCheck = ok
				? `<span style="color:#7be08a">✓ verified: H is ${params.d}-regular, G₁ ⊆ H ⊆ G₂ (0 violations)</span>`
				: `<span style="color:#e05a5a">✗ verification failed</span>`;
		} else {
			finalCheck = `<span style="color:#e05a5a">✗ no sandwich: ${S.reason}</span>`;
		}
		applyGap();
		computeStats();
	}

	function applyGap(): void {
		for (let L = 0; L < 3; L++) layerGroups[L].position.y = (L - 1) * params.gap;
		threads.scale.y = params.gap;
		for (const p of plates) p.visible = params.plates;
	}

	const revealedTo = (): number => {
		// Number of G₂ edges with label < threshold (labels are sorted)
		let lo = 0;
		let hi = S.m;
		while (lo < hi) {
			const mid = (lo + hi) >>> 1;
			if (S.label[mid] < threshold) lo = mid + 1;
			else hi = mid;
		}
		return lo;
	};

	function computeStats(): void {
		const r = revealedTo();
		const { m1, inH } = S;
		liveStats = [layerStats(S, (k) => k < r && k < m1), layerStats(S, (k) => k < r && inH[k] === 1), layerStats(S, (k) => k < r)];
		updateTable();
	}

	// --- Per-frame colouring -------------------------------------------------------------

	const tmp = new THREE.Matrix4();
	const col = new THREE.Color();

	function paint(): void {
		const { n, eu, ev, label, inH, d } = S;
		const r = revealedTo();
		const flashN = Math.max(10, Math.round(S.m / 200));
		const sweeping = threshold < tEnd;
		const showFocus = params.focus;
		// Opacity falls with the number of edges so dense layers stay woven, not solid
		const base = 0.85 * params.edgeGlow;
		for (let L = 0; L < 3; L++) {
			const batch = batches[L];
			batch.reveal(r);
			batch.material.opacity = Math.min(1, base * (L === 1 ? 1.3 : 1) * Math.min(0.6, 90 / Math.max(batch.edges.length, 1)) ** 0.75);
			const deg = degLive[L];
			deg.fill(0);
			for (const k of batch.edges) {
				if (k >= r) break;
				deg[eu[k]]++;
				deg[ev[k]]++;
			}
		}
		glowBatch.count = 0;
		const gy = params.gap;
		const edgeGlow = (k: number, s: number, w: number): void => {
			const ax = pos[2 * eu[k]];
			const az = pos[2 * eu[k] + 1];
			const bx = pos[2 * ev[k]];
			const bz = pos[2 * ev[k] + 1];
			if (k < S.m1) glowBatch.push(ax, -gy, az, bx, -gy, bz, LAYER_COLORS[0], s, w);
			if (inH[k]) glowBatch.push(ax, 0, az, bx, 0, bz, LAYER_COLORS[1], s, w);
			glowBatch.push(ax, gy, az, bx, gy, bz, LAYER_COLORS[2], s, w);
		};
		if (sweeping) {
			for (let k = Math.max(0, r - flashN); k < r; k++) {
				const f = 1 - (r - 1 - k) / flashN;
				edgeGlow(k, 1.6 * f * f, 0.8 * f * f * f);
			}
		}
		if (showFocus) {
			for (const k of nb1[focusV]) if (k < r) edgeGlow(k, 0.55, 0.12);
		}
		glowBatch.commit();

		// Vertices: brightness = degree / d; cheese vertices flare when saturated
		for (let L = 0; L < 3; L++) {
			const y = (L - 1) * params.gap;
			const deg = degLive[L];
			for (let v = 0; v < n; v++) {
				const fill = Math.min(deg[v] / d, 1.4);
				const full = L === 1 && deg[v] === d;
				const r = (n > 150 ? 0.045 : n < 60 ? 0.09 : 0.06) * (full ? 1.35 : 1) * (v === focusV && showFocus ? 1.8 : 1);
				tmp.makeScale(r, r, r).setPosition(pos[2 * v], y, pos[2 * v + 1]);
				dots.setMatrixAt(L * n + v, tmp);
				col.copy(LAYER_COLORS[L]).multiplyScalar(0.25 + 0.75 * Math.min(fill, 1));
				if (full) col.lerp(new THREE.Color(1, 1, 0.85), 0.55);
				if (L === 0 && deg[v] > d) col.setRGB(1, 0.2, 0.2);
				if (L === 2 && threshold >= tEnd && deg[v] < d) col.setRGB(1, 0.2, 0.2);
				dots.setColorAt(L * n + v, col);
			}
		}
		dots.instanceMatrix.needsUpdate = true;
		dots.instanceColor!.needsUpdate = true;

		// Lifted threads at the neighbours of the focus vertex
		let q = 0;
		const gap = params.gap;
		const vx = pos[2 * focusV];
		const vz = pos[2 * focusV + 1];
		const lift = (ux: number, uz: number, y0: number, y1: number, c0: THREE.Color, c1: THREE.Color, a: number): void => {
			if (q >= MAX_LIFT) return;
			const o = q * 6;
			liftPos[o] = ux;
			liftPos[o + 1] = y0;
			liftPos[o + 2] = uz;
			liftPos[o + 3] = ux;
			liftPos[o + 4] = y1;
			liftPos[o + 5] = uz;
			liftCol[o] = c0.r * a;
			liftCol[o + 1] = c0.g * a;
			liftCol[o + 2] = c0.b * a;
			liftCol[o + 3] = c1.r * a;
			liftCol[o + 4] = c1.g * a;
			liftCol[o + 5] = c1.b * a;
			q++;
		};
		if (showFocus) {
			for (const k of nb1[focusV]) {
				if (label[k] > threshold) continue;
				const u = eu[k] === focusV ? ev[k] : eu[k];
				const ux = pos[2 * u];
				const uz = pos[2 * u + 1];
				if (k < S.m1) lift(ux, uz, -gap, 0, LAYER_COLORS[0], LAYER_COLORS[1], 0.9);
				if (inH[k]) lift(ux, uz, 0, gap, LAYER_COLORS[1], LAYER_COLORS[2], 0.7);
			}
		}
		liftGeometry.setDrawRange(0, q * 2);
		liftGeometry.attributes.position.needsUpdate = true;
		liftGeometry.attributes.color.needsUpdate = true;
		focusThread.visible = showFocus;
		const fp = focusThread.geometry.attributes.position as THREE.BufferAttribute;
		fp.setXYZ(0, vx, -gap * 1.25, vz);
		fp.setXYZ(1, vx, gap * 1.25, vz);
		fp.needsUpdate = true;

		const d1 = degLive[0][focusV];
		const dh = degLive[1][focusV];
		const d2 = degLive[2][focusV];
		focusLine.innerHTML = !showFocus
			? ''
			: S.status !== 'ok'
			? `vertex ${focusV}: deg <span style="color:${CSS[0]}">${d1}</span> in G₁, <span style="color:${CSS[2]}">${d2}</span> in G₂ (no regular layer)`
			: `vertex ${focusV}: deg <span style="color:${CSS[0]}">${d1}</span> ≤ <span style="color:${CSS[1]}">${dh}</span> ≤ <span style="color:${CSS[2]}">${d2}</span> &nbsp;N<sub>G₁</sub>(v) ⊆ N<sub>H</sub>(v) ⊆ N<sub>G₂</sub>(v)`;

		drawHist();
		head.innerHTML =
			`<b>n = ${n}, d = ${d}, ε = ${S.eps.toFixed(2)}</b> &nbsp;p₁ = ${S.p1.toFixed(4)}, p₂ = ${S.p2.toFixed(4)} &nbsp;<span style="color:#8a90a0">(n−1)p = (1∓ε)d</span><br>` +
			`revealing pairs with U &lt; <b>${threshold.toFixed(4)}</b>` +
			(threshold < S.p1 ? ' &nbsp;<span style="color:#8a90a0">heads: to all three layers</span>' : threshold < S.p2 ? ' &nbsp;<span style="color:#8a90a0">tails for G₁: cheese decides</span>' : '') +
			`<br>${finalCheck}`;
	}

	// --- Degree histogram ----------------------------------------------------------------

	function binom(N: number, p: number): Float64Array {
		const out = new Float64Array(N + 1);
		// log-space pmf
		let lf = 0;
		const lfact = [0];
		for (let k = 1; k <= N; k++) lfact.push((lf += Math.log(k)));
		for (let k = 0; k <= N; k++) {
			out[k] = p <= 0 ? (k === 0 ? 1 : 0) : p >= 1 ? (k === N ? 1 : 0) : Math.exp(lfact[N] - lfact[k] - lfact[N - k] + k * Math.log(p) + (N - k) * Math.log(1 - p));
		}
		return out;
	}

	function drawHist(): void {
		const dpr = devicePixelRatio;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, PW, PH);
		const { n, d } = S;
		const m = { l: 6, r: 6, t: 14, b: 16 };
		const w = PW - m.l - m.r;
		const h = PH - m.t - m.b;
		const kMax = Math.min(n - 1, Math.ceil(d * (1 + S.eps) + 4 * Math.sqrt(d * (1 + S.eps)) + 2));
		const kMin = Math.max(0, Math.floor(d * (1 - S.eps) - 4 * Math.sqrt(d) - 2));
		const X = (k: number): number => m.l + ((k - kMin + 0.5) / (kMax - kMin + 1)) * w;
		const bw = w / (kMax - kMin + 1);
		const b1 = binom(n - 1, S.p1);
		const b2 = binom(n - 1, S.p2);
		let peak = 0;
		for (let k = kMin; k <= kMax; k++) peak = Math.max(peak, n * b1[k], n * b2[k]);
		const yMax = peak * 1.5;
		const Y = (c: number): number => m.t + h - (Math.min(c, yMax) / yMax) * h;

		g.strokeStyle = '#262a36';
		g.lineWidth = 1;
		g.beginPath();
		g.moveTo(m.l, m.t + h + 0.5);
		g.lineTo(m.l + w, m.t + h + 0.5);
		g.stroke();
		g.font = '10px ui-monospace, monospace';
		g.fillStyle = '#7d8392';
		g.textAlign = 'center';
		const step = kMax - kMin > 60 ? 20 : kMax - kMin > 25 ? 10 : 5;
		for (let k = Math.ceil(kMin / step) * step; k <= kMax; k += step) g.fillText(String(k), X(k), PH - 3);

		// Empirical histograms of the revealed layers
		for (const L of S.status === 'ok' ? [0, 2, 1] : [0, 2]) {
			const counts = new Int32Array(n);
			for (const x of degLive[L]) counts[x]++;
			g.fillStyle = CSS[L] + (L === 1 ? 'dd' : '66');
			for (let k = kMin; k <= kMax; k++) {
				if (!counts[k]) continue;
				const y = Y(counts[k]);
				const ww = L === 1 ? Math.max(2, bw * 0.45) : bw * 0.86;
				g.fillRect(X(k) - ww / 2, y, ww, m.t + h - y);
			}
			if (L === 1 && counts[d] > 0) {
				g.fillStyle = CSS[1];
				g.textAlign = 'left';
				g.fillText(counts[d] > yMax ? `▲ ${counts[d] === n ? 'all ' : ''}${counts[d]} at d` : `${counts[d]}`, X(d) + 4, m.t + 8);
			}
		}
		// Binomial expectations n·P(Bin(n−1,p) = k), dashed
		const curve = (b: Float64Array, color: string): void => {
			g.strokeStyle = color;
			g.setLineDash([3, 3]);
			g.lineWidth = 1.2;
			g.beginPath();
			for (let k = kMin; k <= kMax; k++) {
				const x = X(k);
				const y = Y(n * b[k]);
				if (k === kMin) g.moveTo(x, y);
				else g.lineTo(x, y);
			}
			g.stroke();
			g.setLineDash([]);
		};
		curve(b1, CSS[0]);
		curve(b2, CSS[2]);
		// d marker
		g.strokeStyle = 'rgba(255,255,255,0.35)';
		g.beginPath();
		g.moveTo(X(d), m.t);
		g.lineTo(X(d), m.t + h);
		g.stroke();
		g.textAlign = 'right';
		g.fillStyle = '#8a90a0';
		g.fillText('degrees · dashed: n·P(Bin(n−1,p)=k)', PW - m.r, 10);
	}

	// --- Statistics table -----------------------------------------------------------------

	function updateTable(): void {
		const [a, h, b] = liveStats;
		const fmt = (x: number): string => (x === Infinity ? '∞' : x.toLocaleString());
		const row = (name: string, va: number, vh: number, vb: number, dir: 1 | -1, hint: string): string => {
			// Without a sandwich there is no H; compare the two breads only
			const has = S.status === 'ok';
			const ok = has ? (dir === 1 ? va <= vh && vh <= vb : va >= vh && vh >= vb) : dir === 1 ? va <= vb : va >= vb;
			const op = dir === 1 ? '≤' : '≥';
			return (
				`<tr><td style="color:#aab0bd">${name}</td>` +
				`<td style="color:${CSS[0]};text-align:right">${fmt(va)}</td><td style="color:#555b6a">${op}</td>` +
				`<td style="color:${CSS[1]};text-align:right">${has ? fmt(vh) : '—'}</td><td style="color:#555b6a">${op}</td>` +
				`<td style="color:${CSS[2]};text-align:right">${fmt(vb)}</td>` +
				`<td style="color:${ok ? '#7be08a' : '#e05a5a'}">${ok ? '✓' : '✗'}</td><td style="color:#6c7282;font-size:10px">${hint}</td></tr>`
			);
		};
		table.innerHTML =
			'<table style="border-collapse:collapse;width:100%;font:11px/1.5 ui-monospace,monospace">' +
			`<tr style="color:#6c7282"><td></td><td style="text-align:right">G₁</td><td></td><td style="text-align:right">H</td><td></td><td style="text-align:right">G₂</td><td></td><td></td></tr>` +
			row('edges', a.edges, h.edges, b.edges, 1, '') +
			row('max degree', a.maxDeg, h.maxDeg, b.maxDeg, 1, '') +
			row('min degree', a.minDeg, h.minDeg, b.minDeg, 1, '') +
			row('triangles', a.triangles, h.triangles, b.triangles, 1, 'increasing') +
			row('components', a.components, h.components, b.components, -1, 'decreasing') +
			row('diameter', a.diameter, h.diameter, b.diameter, -1, 'decreasing') +
			'</table>';
	}

	// --- Trials -------------------------------------------------------------------------------

	function runTrials(): void {
		const T = params.n > 150 ? 60 : 120;
		let ok = 0;
		let lo = 0;
		let hi = 0;
		let other = 0;
		let fail = 0;
		for (let s = 0; s < T; s++) {
			const R = sampleSandwich(params.n, params.d, params.eps, 100000 + s * 7919);
			if (R.status === 'ok') ok++;
			else if (R.status === 'search-failed') fail++;
			else if (R.reason.startsWith('Δ')) lo++;
			else if (R.reason.startsWith('δ')) hi++;
			else other++;
		}
		trialsLine.innerHTML =
			`${T} fresh samples at these n, d, ε: <b style="color:#7be08a">${ok} sandwiched</b>, ` +
			`${lo} with Δ(G₁) &gt; d, ${hi} with δ(G₂) &lt; d` +
			(other ? `, ${other} parity` : '') +
			(fail ? `, ${fail} search gave up` : '') +
			'. (Δ/δ failures are certificates that no sandwich exists for that pair.)';
	}

	// --- GUI -----------------------------------------------------------------------------------

	const graph = gui.addFolder('Graphs');
	graph.add(params, 'preset', Object.keys(PRESETS)).onChange((key: string) => {
		Object.assign(params, PRESETS[key]);
		// For the presets meant to succeed, start from the first seed whose
		// sandwich exists ("success rate" shows how typical that is)
		if (!/fails|sparse/.test(key)) {
			for (let seed = 1; seed < 50; seed++) {
				if (sampleSandwich(params.n, params.d, params.eps, seed).status === 'ok') {
					params.seed = seed;
					break;
				}
			}
		}
		trialsLine.innerHTML = '';
		rebuild();
	});
	graph.add(params, 'n', 20, 200, 2).onFinishChange(rebuild);
	graph.add(params, 'd', 2, 120, 1).onFinishChange(rebuild);
	graph.add(params, 'eps', 0.05, 0.9, 0.01).name('ε').onFinishChange(rebuild);
	graph.add(params, 'seed', 1, 99999, 1).onFinishChange(rebuild);
	graph.add(
		{
			resample: () => {
				params.seed = 1 + Math.floor(Math.random() * 99999);
				rebuild();
			},
		},
		'resample'
	).name('re-sample');
	graph.add({ runTrials }, 'runTrials').name('success rate over many samples');

	const anim = gui.addFolder('Animation');
	anim.add(params, 'play');
	anim.add(params, 'speed', 0.1, 4, 0.05);
	anim.add(params, 'loop');
	anim.add(
		{
			replay: () => {
				threshold = 0;
				hold = 0;
			},
		},
		'replay'
	);
	anim.add(
		{
			finish: () => {
				threshold = tEnd;
				computeStats();
			},
		},
		'finish'
	).name('jump to end');

	const viewF = gui.addFolder('View');
	viewF.add(params, 'gap', 1, 6, 0.1).name('layer spacing').onChange(applyGap);
	viewF.add(params, 'plates').onChange(applyGap);
	viewF.add(params, 'focus').name('follow one vertex');
	viewF.add(params, 'spin');
	viewF.add(params, 'edgeGlow', 0.2, 3, 0.05).name('edge brightness');

	camera.position.set(-2.3, 8.4, 18.5);
	controls.target.set(-2.3, -0.6, 0);
	controls.update();
	rebuild();

	const proj = new THREE.Vector3();

	return {
		update(delta) {
			if (params.play) {
				if (threshold < tEnd) {
					// About 14 s per sweep at speed 1, a little slower through G₁
					const rate = (tEnd / 14) * params.speed * (threshold < S.p1 ? 0.8 : 1.2);
					threshold = Math.min(tEnd, threshold + rate * delta);
				} else {
					hold += delta;
					if (params.loop && hold > 9) {
						threshold = 0;
						hold = 0;
					}
				}
			}
			focusTimer += delta;
			if (focusTimer > 3) {
				focusTimer = 0;
				focusV = (focusV + 1 + Math.floor(Math.random() * (S.n - 1))) % S.n;
			}
			statsTimer += delta;
			if (statsTimer > 0.3) {
				statsTimer = 0;
				computeStats();
			}
			if (params.spin) stack.rotation.y += delta * 0.05;
			paint();

			// Place the layer labels at the left rim of each plate
			const pr = panel.getBoundingClientRect();
			for (let L = 0; L < 3; L++) {
				proj.set(-RADIUS - 0.9, (L - 1) * params.gap, 0);
				proj.project(camera);
				const x = (proj.x * 0.5 + 0.5) * innerWidth;
				const y = (-proj.y * 0.5 + 0.5) * innerHeight;
				labels[L].style.left = `${x - 104}px`;
				labels[L].style.top = `${y - 14}px`;
				// Hide a label that would sit under the panel
				const under = x - 104 < pr.right && y + 20 > pr.top;
				labels[L].style.display = proj.z < 1 && !under ? 'block' : 'none';
			}
		},
	};
};
