import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { DemoSetup } from '../types';

// Percolation on an L×L×L box of the cubic lattice Z³. In bond percolation
// every edge is open independently with probability p; in site percolation
// every vertex is, and an edge is usable when both its ends are open. The
// open clusters are the connected components of the open subgraph.
//
// Standard coupling: give each edge (or site) one uniform label U once and
// call it open at level p iff U < p. Then the open subgraph only grows with p,
// and the configurations for all p are encoded by the order of the labels.
// Sorting the edges by label turns "the configuration at p" into "a prefix of
// the sorted list", so a single union-find pass over the list produces the
// whole curve θ_L(p) = |largest cluster| / L³ in O(E α(E)).
//
// For site percolation the edge key is max(U_a, U_b): the edge is usable
// exactly when both endpoints are open. Closed sites never get merged, and an
// isolated open site is a cluster of size 1.
//
// Infinite-volume thresholds (numerical estimates, not exact values):
//   bond Z³: p_c ≈ 0.248812  (Lorenz–Ziff 1998: 0.2488126(5); Wang et al. 2013: 0.24881182(10))
//   site Z³: p_c ≈ 0.311608  (Deng–Blöte 2005: 0.3116081(13))

export type Mode = 'bond' | 'site';

export const P_C: Record<Mode, number> = { bond: 0.248812, site: 0.311608 };

// Small seeded PRNG so "reseed" is reproducible
export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Face bits: x = 0 → 1, x = L-1 → 2, y = 0 → 4, y = L-1 → 8, z = 0 → 16, z = L-1 → 32
export function spansMask(mask: number): boolean {
	return (mask & 3) === 3 || (mask & 12) === 12 || (mask & 48) === 48;
}

// --- Lattice + union-find ----------------------------------------------------

export class Percolation {
	readonly L: number;
	readonly N: number; // sites
	readonly E: number; // edges, 3·L²·(L-1) with free boundary
	readonly mode: Mode;

	// Edges sorted by key; edge i is open at level p iff edgeKey[i] < p
	readonly edgeA: Int32Array;
	readonly edgeB: Int32Array;
	readonly edgeKey: Float64Array;
	readonly siteU: Float64Array;
	readonly siteFaces: Uint8Array;
	readonly minSite: number; // first site to open (site mode)

	// Union-find state for the prefix [0, openEdges)
	readonly parent: Int32Array;
	readonly size: Int32Array;
	readonly faces: Uint8Array; // OR of face bits over the cluster, kept at the root
	openEdges = 0;
	largestRoot = 0;
	largestSize = 0;
	level = 0; // the p the state currently represents

	constructor(L: number, mode: Mode, seed: number) {
		this.L = L;
		this.mode = mode;
		const N = (this.N = L * L * L);
		const E = (this.E = 3 * L * L * (L - 1));
		const rng = mulberry32(seed);

		this.siteU = new Float64Array(N);
		this.siteFaces = new Uint8Array(N);
		let minSite = 0;
		for (let z = 0, i = 0; z < L; z++) {
			for (let y = 0; y < L; y++) {
				for (let x = 0; x < L; x++, i++) {
					this.siteU[i] = rng();
					if (this.siteU[i] < this.siteU[minSite]) minSite = i;
					this.siteFaces[i] =
						(x === 0 ? 1 : 0) | (x === L - 1 ? 2 : 0) | (y === 0 ? 4 : 0) | (y === L - 1 ? 8 : 0) | (z === 0 ? 16 : 0) | (z === L - 1 ? 32 : 0);
				}
			}
		}
		this.minSite = minSite;

		// Canonical edge list: each site links to its +x, +y, +z neighbour
		const a = new Int32Array(E);
		const b = new Int32Array(E);
		const key = new Float64Array(E);
		let e = 0;
		const push = (i: number, j: number): void => {
			a[e] = i;
			b[e] = j;
			key[e] = mode === 'bond' ? rng() : Math.max(this.siteU[i], this.siteU[j]);
			e++;
		};
		for (let z = 0, i = 0; z < L; z++) {
			for (let y = 0; y < L; y++) {
				for (let x = 0; x < L; x++, i++) {
					if (x < L - 1) push(i, i + 1);
					if (y < L - 1) push(i, i + L);
					if (z < L - 1) push(i, i + L * L);
				}
			}
		}

		const order = new Uint32Array(E);
		for (let i = 0; i < E; i++) order[i] = i;
		order.sort((i, j) => key[i] - key[j]);

		this.edgeA = new Int32Array(E);
		this.edgeB = new Int32Array(E);
		this.edgeKey = new Float64Array(E);
		for (let i = 0; i < E; i++) {
			const o = order[i];
			this.edgeA[i] = a[o];
			this.edgeB[i] = b[o];
			this.edgeKey[i] = key[o];
		}

		this.parent = new Int32Array(N);
		this.size = new Int32Array(N);
		this.faces = new Uint8Array(N);
		this.reset();
	}

	reset(): void {
		for (let i = 0; i < this.N; i++) {
			this.parent[i] = i;
			this.size[i] = 1;
		}
		this.faces.set(this.siteFaces);
		this.openEdges = 0;
		this.level = 0;
		// Bond: every site is a cluster of size 1. Site: nothing is open yet
		this.largestRoot = this.mode === 'bond' ? 0 : this.minSite;
		this.largestSize = this.mode === 'bond' ? 1 : 0;
	}

	// Path halving
	find(i: number): number {
		const parent = this.parent;
		while (parent[i] !== i) {
			parent[i] = parent[parent[i]];
			i = parent[i];
		}
		return i;
	}

	// Union by size; returns the root of the merged cluster
	union(i: number, j: number): number {
		let ri = this.find(i);
		let rj = this.find(j);
		if (ri === rj) return ri;
		if (this.size[ri] < this.size[rj]) {
			const t = ri;
			ri = rj;
			rj = t;
		}
		this.parent[rj] = ri;
		this.size[ri] += this.size[rj];
		this.faces[ri] |= this.faces[rj];
		if (this.size[ri] > this.largestSize) {
			this.largestSize = this.size[ri];
			this.largestRoot = ri;
		}
		return ri;
	}

	// Number of edges with key < p (binary search in the sorted keys)
	countBelow(p: number): number {
		let lo = 0;
		let hi = this.E;
		while (lo < hi) {
			const mid = (lo + hi) >>> 1;
			if (this.edgeKey[mid] < p) lo = mid + 1;
			else hi = mid;
		}
		return lo;
	}

	// Bring the union-find to level p. Raising p only adds edges (coupling),
	// lowering it has to start over
	advanceTo(p: number): void {
		const target = this.countBelow(p);
		if (target < this.openEdges) this.reset();
		for (let e = this.openEdges; e < target; e++) this.union(this.edgeA[e], this.edgeB[e]);
		this.openEdges = target;
		this.level = p;
		// An isolated open site still counts as a cluster of size 1
		if (this.mode === 'site' && this.largestSize === 0 && this.siteU[this.minSite] < p) {
			this.largestSize = 1;
			this.largestRoot = this.minSite;
		}
	}

	// Largest cluster for the current level, guarding the "nothing open" case
	largestSpans(): boolean {
		return this.largestSize > 0 && spansMask(this.faces[this.find(this.largestRoot)]);
	}
}

// One pass over the sorted edges gives θ_L(p_j) at p_j = j / bins for all j,
// plus the level at which some cluster first touches two opposite faces
export function sweep(perc: Percolation, bins: number, out: Float32Array): number {
	perc.reset();
	const { E, N, edgeA, edgeB, edgeKey } = perc;
	const site = perc.mode === 'site';
	const firstOpen = perc.siteU[perc.minSite];
	let j = 0;
	let pSpan = 1;
	const record = (k: number): void => {
		// θ(p_j) uses all edges with key < p_j, so record bins with p_j <= k first
		while (j <= bins && j / bins <= k) {
			const p = j / bins;
			const largest = site && perc.largestSize === 0 ? (firstOpen < p ? 1 : 0) : perc.largestSize;
			out[j++] = largest / N;
		}
	};
	for (let e = 0; e < E; e++) {
		record(edgeKey[e]);
		const r = perc.union(edgeA[e], edgeB[e]);
		if (pSpan === 1 && spansMask(perc.faces[r])) pSpan = edgeKey[e];
	}
	perc.openEdges = E;
	perc.level = 1;
	record(Infinity);
	return pSpan;
}

// --- Fat line batch with a fixed-size buffer -----------------------------------

class SegmentBatch {
	readonly mesh: LineSegments2;
	positions = new Float32Array(0);
	colors: Float32Array | null = null;
	count = 0;
	private withColors: boolean;

	constructor(material: LineMaterial, withColors: boolean) {
		this.withColors = withColors;
		this.mesh = new LineSegments2(new LineSegmentsGeometry(), material);
		this.mesh.frustumCulled = false;
	}

	allocate(capacity: number): void {
		this.mesh.geometry.dispose();
		const geometry = new LineSegmentsGeometry();
		this.positions = new Float32Array(Math.max(capacity, 1) * 6);
		geometry.setPositions(this.positions);
		if (this.withColors) {
			this.colors = new Float32Array(this.positions.length);
			geometry.setColors(this.colors);
		}
		this.mesh.geometry = geometry;
		this.count = 0;
	}

	// Upload only the part of the buffers that is in use
	commit(): void {
		const geometry = this.mesh.geometry;
		geometry.instanceCount = this.count;
		const pos = (geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;
		pos.clearUpdateRanges();
		pos.addUpdateRange(0, this.count * 6);
		pos.needsUpdate = true;
		if (this.colors) {
			const col = (geometry.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data;
			col.clearUpdateRanges();
			col.addUpdateRange(0, this.count * 6);
			col.needsUpdate = true;
		}
		this.mesh.visible = this.count > 0;
	}
}

// --- Demo --------------------------------------------------------------------

const BINS = 1000;
const COMPARE: { L: number; samples: number }[] = [
	{ L: 8, samples: 24 },
	{ L: 16, samples: 6 },
	{ L: 32, samples: 1 },
];
const BIG_COLOR = new THREE.Color(0xffb347);
const SPAN_COLOR = '#ffb347';

export const setup: DemoSetup = ({ scene, camera, controls, gui }) => {
	const background = new THREE.Color(0x0b0c10);
	scene.background = background;
	const fog = new THREE.Fog(background, 10, 100);
	scene.fog = fog;

	const params = {
		lattice: 'bond' as Mode,
		L: 24,
		p: 0.26, // a bit above p_c, where the giant cluster is clearly visible
		animate: false,
		speed: 0.02, // Δp per second
		range: 0.1, // sweep p_c ± range
		seed: 1,
		showSmall: true,
		minSize: 6,
		compare: true,
		showPlot: true,
	};

	// --- Scene objects ---------------------------------------------------------

	const bigMaterial = new LineMaterial({ color: BIG_COLOR, linewidth: 3, fog: true });
	const restMaterial = new LineMaterial({ vertexColors: true, linewidth: 1, fog: true });
	const big = new SegmentBatch(bigMaterial, false);
	const rest = new SegmentBatch(restMaterial, true);
	scene.add(rest.mesh, big.mesh);

	const box = new THREE.LineSegments(
		new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
		new THREE.LineBasicMaterial({ color: 0x3a3f4f, fog: false })
	);
	scene.add(box);

	// The six faces; the ones touched by the largest cluster light up. Order
	// matches the face bits: -x, +x, -y, +y, -z, +z
	const faceMaterial = new THREE.MeshBasicMaterial({
		color: BIG_COLOR,
		transparent: true,
		opacity: 0.1,
		side: THREE.DoubleSide,
		depthWrite: false,
		fog: false,
	});
	const faceGeometry = new THREE.PlaneGeometry(1, 1);
	const faceMeshes: THREE.Mesh[] = [];
	for (let f = 0; f < 6; f++) {
		const m = new THREE.Mesh(faceGeometry, faceMaterial);
		const axis = f >> 1;
		const sign = f & 1 ? 0.5 : -0.5;
		m.position.setComponent(axis, sign);
		if (axis === 0) m.rotation.y = Math.PI / 2;
		if (axis === 1) m.rotation.x = Math.PI / 2;
		box.add(m);
		faceMeshes.push(m);
	}

	// Small-cluster palette: cool hues so the gold largest cluster stands out
	const PALETTE = 97;
	const palette = new Float32Array(PALETTE * 3);
	const c = new THREE.Color();
	for (let i = 0; i < PALETTE; i++) {
		c.setHSL(0.5 + 0.3 * ((i * 0.618034) % 1), 0.4, 0.3 + 0.1 * ((i * 0.381966) % 1));
		palette.set([c.r, c.g, c.b], i * 3);
	}

	// --- Overlay: stats + θ_L(p) plot ---------------------------------------------

	const panel = document.createElement('div');
	Object.assign(panel.style, {
		position: 'absolute',
		left: '12px',
		bottom: '12px',
		width: '380px',
		padding: '10px 12px',
		background: 'rgba(16,17,24,0.85)',
		border: '1px solid #2a2d3a',
		borderRadius: '6px',
		font: '12px/1.45 system-ui, sans-serif',
		color: '#cfd3dc',
		pointerEvents: 'none',
	});
	const stats = document.createElement('div');
	const plotCanvas = document.createElement('canvas');
	const PW = 380;
	const PH = 210;
	plotCanvas.width = PW * devicePixelRatio;
	plotCanvas.height = PH * devicePixelRatio;
	Object.assign(plotCanvas.style, { width: `${PW}px`, height: `${PH}px`, display: 'block', marginTop: '6px' });
	const note = document.createElement('div');
	Object.assign(note.style, { marginTop: '6px', fontSize: '11px', color: '#8a90a0' });
	note.innerHTML =
		'Finite-box simulation, not a proof. Sharpness of the transition is classical on Z<sup>d</sup> ' +
		'(Menshikov; Aizenman–Barsky; Grimmett–Marstrand). The supercritical half on <i>all</i> transitive graphs is claimed in ' +
		'Diskin, Easo, Radhakrishnan, Sudakov, Tassion, arXiv:2603.03257 (2026 <b>preprint</b>). ' +
		'p<sub>c</sub> values are numerical estimates.';
	panel.append(stats, plotCanvas, note);
	document.body.appendChild(panel);

	const g = plotCanvas.getContext('2d')!;

	// --- State ---------------------------------------------------------------------

	let perc!: Percolation;
	const curve = new Float32Array(BINS + 1);
	let pSpan = 1;
	const compareCurves = COMPARE.map(() => new Float32Array(BINS + 1));
	let compareMode: Mode | null = null;

	function computeCompare(): void {
		if (compareMode === params.lattice) return;
		compareMode = params.lattice;
		const tmp = new Float32Array(BINS + 1);
		COMPARE.forEach(({ L, samples }, k) => {
			const acc = compareCurves[k];
			acc.fill(0);
			for (let s = 0; s < samples; s++) {
				sweep(new Percolation(L, params.lattice, 1000 + 7919 * s + L), BINS, tmp);
				for (let j = 0; j <= BINS; j++) acc[j] += tmp[j] / samples;
			}
		});
	}

	let lastL = params.L;
	function rebuild(): void {
		perc = new Percolation(params.L, params.lattice, params.seed);
		pSpan = sweep(perc, BINS, curve);
		perc.reset();

		big.allocate(perc.E);
		rest.allocate(perc.E);

		const s = params.L - 1;
		box.scale.setScalar(s + 0.6);

		// Keep the framing when L changes
		if (params.L !== lastL) {
			camera.position.sub(controls.target).multiplyScalar(params.L / lastL).add(controls.target);
			lastL = params.L;
		}

		if (params.compare) computeCompare();
		dirty = true;
	}

	// --- Geometry fill -------------------------------------------------------------

	let dirty = true;

	function refresh(): void {
		perc.advanceTo(params.p);
		const { L, edgeA, edgeB, size, openEdges } = perc;
		const half = (L - 1) / 2;
		const bigRoot = perc.largestSize > 0 ? perc.find(perc.largestRoot) : -1;
		const bigPos = big.positions;
		const restPos = rest.positions;
		const restCol = rest.colors!;
		let nb = 0;
		let nr = 0;
		const LL = L * L;

		for (let e = 0; e < openEdges; e++) {
			const a = edgeA[e];
			const r = perc.find(a);
			const isBig = r === bigRoot;
			if (!isBig && (!params.showSmall || size[r] < params.minSize)) continue;

			// Site index i = x + L·(y + L·z); the other end is one step along +x, +y or +z
			const ax = a % L;
			const ay = ((a / L) | 0) % L;
			const az = (a / LL) | 0;
			const d = edgeB[e] - a;
			const bx = ax + (d === 1 ? 1 : 0);
			const by = ay + (d === L ? 1 : 0);
			const bz = az + (d === LL ? 1 : 0);

			let buf: Float32Array;
			let o: number;
			if (isBig) {
				buf = bigPos;
				o = nb++ * 6;
			} else {
				buf = restPos;
				o = nr++ * 6;
				const k = ((r * 2654435761) >>> 0) % PALETTE;
				const pr = palette[k * 3];
				const pg = palette[k * 3 + 1];
				const pb = palette[k * 3 + 2];
				restCol[o] = restCol[o + 3] = pr;
				restCol[o + 1] = restCol[o + 4] = pg;
				restCol[o + 2] = restCol[o + 5] = pb;
			}
			buf[o] = ax - half;
			buf[o + 1] = ay - half;
			buf[o + 2] = az - half;
			buf[o + 3] = bx - half;
			buf[o + 4] = by - half;
			buf[o + 5] = bz - half;
		}

		big.count = nb;
		rest.count = nr;
		big.commit();
		rest.commit();

		const mask = bigRoot >= 0 && perc.largestSize > 1 ? perc.faces[bigRoot] : 0;
		for (let f = 0; f < 6; f++) faceMeshes[f].visible = (mask & (1 << f)) !== 0;

		updateStats(bigRoot >= 0 ? mask : 0);
		drawPlot();
	}

	function updateStats(mask: number): void {
		const { N, E, L, openEdges, largestSize } = perc;
		const axes = ['x', 'y', 'z'].filter((_, k) => ((mask >> (2 * k)) & 3) === 3);
		const unit = params.lattice === 'bond' ? 'edges' : 'edges usable';
		stats.innerHTML =
			`<b>${params.lattice} percolation</b>, L = ${L}, p = ${params.p.toFixed(4)}: ${openEdges.toLocaleString()} / ${E.toLocaleString()} ${unit} open<br>` +
			`largest cluster: ${largestSize.toLocaleString()} sites, θ<sub>L</sub> = ${(largestSize / N).toFixed(4)} &mdash; ` +
			(axes.length
				? `<span style="color:${SPAN_COLOR}">spans ${axes.join(', ')}</span>`
				: '<span style="color:#7d8392">does not span</span>');
	}

	// --- Plot ------------------------------------------------------------------------

	function drawPlot(): void {
		if (!params.showPlot) return;
		const dpr = devicePixelRatio;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, PW, PH);

		const pMax = params.lattice === 'bond' ? 0.5 : 0.7;
		const m = { l: 40, r: 8, t: 8, b: 26 };
		const w = PW - m.l - m.r;
		const h = PH - m.t - m.b;
		const X = (p: number): number => m.l + (p / pMax) * w;
		const Y = (t: number): number => m.t + (1 - t) * h;

		// Axes and grid
		g.font = '10px system-ui, sans-serif';
		g.lineWidth = 1;
		g.strokeStyle = '#262a36';
		g.fillStyle = '#7d8392';
		g.textAlign = 'center';
		for (let p = 0; p <= pMax + 1e-9; p += 0.1) {
			g.beginPath();
			g.moveTo(X(p), m.t);
			g.lineTo(X(p), m.t + h);
			g.stroke();
			g.fillText(p.toFixed(1), X(p), PH - 12);
		}
		g.textAlign = 'right';
		for (let t = 0; t <= 1.0001; t += 0.25) {
			g.beginPath();
			g.moveTo(m.l, Y(t));
			g.lineTo(m.l + w, Y(t));
			g.stroke();
			g.fillText(t.toFixed(2), m.l - 4, Y(t) + 3);
		}
		g.textAlign = 'center';
		g.fillText('p', m.l + w / 2, PH - 1);

		const jMax = Math.round(pMax * BINS);
		const line = (data: Float32Array, color: string, width: number): void => {
			g.strokeStyle = color;
			g.lineWidth = width;
			g.beginPath();
			for (let j = 0; j <= jMax; j++) {
				const x = X(j / BINS);
				const y = Y(data[j]);
				if (j === 0) g.moveTo(x, y);
				else g.lineTo(x, y);
			}
			g.stroke();
		};

		// Smaller boxes: the curves steepen as L grows, toward a sharp transition
		const legend: [string, string][] = [];
		if (params.compare && compareMode === params.lattice) {
			const shades = ['#3b4a6b', '#4f6a99', '#6c8fcc'];
			COMPARE.forEach(({ L, samples }, k) => {
				line(compareCurves[k], shades[k], 1.2);
				legend.push([shades[k], `L=${L}${samples > 1 ? ` (mean of ${samples})` : ''}`]);
			});
		}
		line(curve, '#ffb347', 2);
		legend.push(['#ffb347', `L=${perc.L} (this sample)`]);

		// p_c marker
		const pc = P_C[params.lattice];
		g.setLineDash([4, 3]);
		g.strokeStyle = '#e05a5a';
		g.lineWidth = 1;
		g.beginPath();
		g.moveTo(X(pc), m.t);
		g.lineTo(X(pc), m.t + h);
		g.stroke();
		g.setLineDash([]);
		g.fillStyle = '#e05a5a';
		g.textAlign = 'left';
		g.fillText(`p_c ≈ ${pc}`, X(pc) + 4, m.t + 10);

		// First level at which this sample has a box-spanning cluster
		if (pSpan <= pMax) {
			g.fillStyle = '#ffb347';
			g.beginPath();
			g.moveTo(X(pSpan), m.t + h);
			g.lineTo(X(pSpan) - 4, m.t + h + 6);
			g.lineTo(X(pSpan) + 4, m.t + h + 6);
			g.fill();
		}

		// Current p
		if (params.p <= pMax) {
			const x = X(params.p);
			g.strokeStyle = 'rgba(255,255,255,0.5)';
			g.beginPath();
			g.moveTo(x, m.t);
			g.lineTo(x, m.t + h);
			g.stroke();
			g.fillStyle = '#fff';
			g.beginPath();
			g.arc(x, Y(perc.largestSize / perc.N), 3.5, 0, Math.PI * 2);
			g.fill();
		}

		// Legend
		g.textAlign = 'left';
		legend.forEach(([color, text], i) => {
			const y = m.t + 26 + i * 13;
			g.fillStyle = color;
			g.fillRect(m.l + 8, y - 6, 12, 3);
			g.fillStyle = '#aab0bd';
			g.fillText(text, m.l + 24, y - 2);
		});
		g.fillStyle = '#aab0bd';
		g.fillText('▲ first spanning cluster', m.l + 8, m.t + 26 + legend.length * 13);
		g.save();
		g.translate(9, m.t + h / 2);
		g.rotate(-Math.PI / 2);
		g.textAlign = 'center';
		g.fillText('θ_L(p) = |C_max| / L³', 0, 0);
		g.restore();
	}

	// --- GUI -------------------------------------------------------------------------

	let phase = 0; // triangle-wave position in [0, 2)
	const sweepRange = (): [number, number] => [
		Math.max(0, P_C[params.lattice] - params.range),
		Math.min(1, P_C[params.lattice] + params.range),
	];

	const markDirty = (): void => {
		dirty = true;
	};

	const lat = gui.addFolder('Lattice');
	lat.add(params, 'lattice', ['bond', 'site']).onChange((mode: Mode) => {
		params.p = P_C[mode] + 0.012;
		pSlider.updateDisplay();
		rebuild();
	});
	lat.add(params, 'L', 6, 40, 1).onFinishChange(rebuild);
	lat.add(params, 'seed', 1, 9999, 1).onFinishChange(rebuild);
	lat.add(
		{
			reseed: () => {
				params.seed = 1 + Math.floor(Math.random() * 9999);
				lat.controllersRecursive().forEach((ctl) => ctl.updateDisplay());
				rebuild();
			},
		},
		'reseed'
	);

	const prob = gui.addFolder('Probability');
	const pSlider = prob.add(params, 'p', 0, 1, 0.0005).listen().onChange(markDirty);
	const toPc = (): void => {
		params.p = P_C[params.lattice];
		markDirty();
	};
	prob.add({ toPc }, 'toPc').name('set p = p_c');
	prob.add(params, 'animate').name('animate sweep').onChange((on: boolean) => {
		// Start the triangle wave from the current p
		const [lo, hi] = sweepRange();
		if (on) phase = THREE.MathUtils.clamp((params.p - lo) / (hi - lo), 0, 1);
	});
	prob.add(params, 'speed', 0.002, 0.1, 0.001).name('sweep speed');
	prob.add(params, 'range', 0.02, 0.25, 0.01).name('sweep p_c ±');

	const view = gui.addFolder('View');
	view.add(params, 'showSmall').name('show small clusters').onChange(markDirty);
	view.add(params, 'minSize', 2, 50, 1).name('min cluster size').onChange(markDirty);
	view.add(params, 'compare').name('compare L = 8, 16, 32').onChange(() => {
		if (params.compare) computeCompare();
		markDirty();
	});
	view.add(params, 'showPlot').name('show plot').onChange((v: boolean) => {
		plotCanvas.style.display = v ? 'block' : 'none';
		markDirty();
	});

	camera.position.set(1.5, 1.0, 1.9).multiplyScalar(params.L);
	controls.target.set(0, 0, 0);
	rebuild();

	// --- Frame -----------------------------------------------------------------------

	return {
		update(delta) {
			if (params.animate) {
				const [lo, hi] = sweepRange();
				phase = (phase + (delta * params.speed) / (hi - lo)) % 2;
				const t = phase < 1 ? phase : 2 - phase;
				params.p = lo + t * (hi - lo);
				dirty = true;
			}

			// Depth cue: fog spans the box around the orbit target
			const dist = camera.position.distanceTo(controls.target);
			fog.near = dist - 0.4 * params.L;
			fog.far = dist + 1.4 * params.L;

			if (dirty) {
				refresh();
				dirty = false;
			}
		},
	};
};
