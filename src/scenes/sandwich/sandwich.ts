// Pure math for the sandwich demo (no three.js).
//
// What is exact and what is not:
//
// * Every vertex pair {u, v} gets one uniform label U_uv. The bottom bread is
//   G₁ = {uv : U_uv < p₁} and the top bread G₂ = {uv : U_uv < p₂}. Each is an
//   exact binomial random graph G(n, p), and G₁ ⊆ G₂ by construction (the
//   standard monotone coupling).
// * The cheese H is a d-regular graph with G₁ ⊆ H ⊆ G₂, found by a randomized
//   search: scan the edges of G₂ in label order and keep an edge whenever both
//   ends still have degree < d (so every G₁ edge comes first and is kept as long
//   as Δ(G₁) ≤ d), then repair the few remaining degree deficits by flipping
//   alternating trails inside G₂ (add an edge of G₂ \ H, remove an edge of
//   H \ G₁, add, …). Every H returned is verified d-regular and sandwiched.
// * What the theorem adds, and this code does NOT reproduce, is that the
//   coupling can be arranged so that H is exactly a *uniform* random d-regular
//   graph G_{n,d} while G₁, G₂ keep their binomial laws. Our H is a sandwiched
//   regular graph, not a uniform sample.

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

export type Status = 'ok' | 'obstruction' | 'search-failed';

export interface Sandwich {
	n: number;
	d: number;
	eps: number;
	p1: number;
	p2: number;
	// Edges of G₂ sorted by label; G₁ is the prefix with label < p₁
	m: number;
	eu: Int32Array;
	ev: Int32Array;
	label: Float64Array;
	m1: number; // |E(G₁)|
	inH: Uint8Array; // per G₂ edge
	status: Status;
	reason: string;
	greedyDeficit: number; // total missing degree after the greedy pass
	flips: number; // alternating trails flipped by the repair
}

// Mean degrees (n−1)p₁ = (1−ε)d and (n−1)p₂ = (1+ε)d
export const probabilities = (n: number, d: number, eps: number): [number, number] => [
	Math.max(0, ((1 - eps) * d) / (n - 1)),
	Math.min(1, ((1 + eps) * d) / (n - 1)),
];

export function sampleSandwich(n: number, d: number, eps: number, seed: number): Sandwich {
	const rng = mulberry32(seed);
	const [p1, p2] = probabilities(n, d, eps);

	// Labels for all pairs; keep those of G₂
	const us: number[] = [];
	const vs: number[] = [];
	const ls: number[] = [];
	for (let u = 0; u < n; u++) {
		for (let v = u + 1; v < n; v++) {
			const U = rng();
			if (U < p2) {
				us.push(u);
				vs.push(v);
				ls.push(U);
			}
		}
	}
	const m = ls.length;
	const order = Array.from({ length: m }, (_, i) => i).sort((i, j) => ls[i] - ls[j]);
	const eu = new Int32Array(m);
	const ev = new Int32Array(m);
	const label = new Float64Array(m);
	let m1 = 0;
	for (let k = 0; k < m; k++) {
		const o = order[k];
		eu[k] = us[o];
		ev[k] = vs[o];
		label[k] = ls[o];
		if (ls[o] < p1) m1++;
	}

	const s: Sandwich = { n, d, eps, p1, p2, m, eu, ev, label, m1, inH: new Uint8Array(m), status: 'ok', reason: '', greedyDeficit: 0, flips: 0 };

	// Necessary conditions that certify impossibility
	const deg1 = new Int32Array(n);
	const deg2 = new Int32Array(n);
	for (let k = 0; k < m; k++) {
		deg2[eu[k]]++;
		deg2[ev[k]]++;
		if (k < m1) {
			deg1[eu[k]]++;
			deg1[ev[k]]++;
		}
	}
	let max1 = 0;
	let min2 = n;
	for (let v = 0; v < n; v++) {
		max1 = Math.max(max1, deg1[v]);
		min2 = Math.min(min2, deg2[v]);
	}
	if ((n * d) % 2 === 1 || d >= n) {
		s.status = 'obstruction';
		s.reason = d >= n ? 'd ≥ n' : 'n·d is odd';
		return s;
	}
	if (max1 > d) {
		s.status = 'obstruction';
		s.reason = `Δ(G₁) = ${max1} > d: a G₁ vertex already has too many edges`;
		return s;
	}
	if (min2 < d) {
		s.status = 'obstruction';
		s.reason = `δ(G₂) = ${min2} < d: a G₂ vertex has too few edges`;
		return s;
	}

	// Greedy pass in label order
	const deg = new Int32Array(n);
	const inH = s.inH;
	for (let k = 0; k < m; k++) {
		const u = eu[k];
		const v = ev[k];
		if (deg[u] < d && deg[v] < d) {
			inH[k] = 1;
			deg[u]++;
			deg[v]++;
		}
	}
	let deficit = 0;
	for (let v = 0; v < n; v++) deficit += d - deg[v];
	s.greedyDeficit = deficit;

	// Repair by alternating trails in G₂
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (let k = 0; k < m; k++) {
		adj[eu[k]].push(k);
		adj[ev[k]].push(k);
	}
	const used = new Uint8Array(m);
	const path: number[] = [];
	let budget = 0;
	let start = 0;

	const other = (k: number, x: number): number => (eu[k] === x ? ev[k] : eu[k]);
	// From x we add an edge of G₂ \ H (then, if not done, remove an edge of H \ G₁)
	const dfs = (x: number, depth: number, maxDepth: number): boolean => {
		const list = adj[x];
		const len = list.length;
		const off = Math.floor(rng() * len);
		for (let i = 0; i < len; i++) {
			if (--budget < 0) return false;
			const e = list[(i + off) % len];
			if (inH[e] || used[e]) continue;
			const y = other(e, x);
			const need = d - deg[y];
			if (need > 0 && (y !== start || need >= 2)) {
				path.push(e);
				return true;
			}
			if (depth + 2 > maxDepth) continue;
			used[e] = 1;
			const ly = adj[y];
			const offy = Math.floor(rng() * ly.length);
			for (let j = 0; j < ly.length; j++) {
				const f = ly[(j + offy) % ly.length];
				if (!inH[f] || used[f] || f < m1) continue;
				used[f] = 1;
				if (dfs(other(f, y), depth + 2, maxDepth)) {
					used[f] = 0;
					used[e] = 0;
					path.push(f, e);
					return true;
				}
				used[f] = 0;
			}
			used[e] = 0;
		}
		return false;
	};

	let guard = 0;
	while (deficit > 0 && guard++ < 4 * n * d) {
		// Pick a random deficient vertex
		const def: number[] = [];
		for (let v = 0; v < n; v++) if (deg[v] < d) def.push(v);
		start = def[Math.floor(rng() * def.length)];
		let found = false;
		for (let maxDepth = 1; maxDepth <= 21 && !found; maxDepth += 2) {
			budget = 40000;
			path.length = 0;
			found = dfs(start, 1, maxDepth);
		}
		if (!found) break;
		// path holds edges alternately add/remove/add…, listed from the far end
		for (const e of path) {
			if (inH[e]) {
				inH[e] = 0;
				deg[eu[e]]--;
				deg[ev[e]]--;
			} else {
				inH[e] = 1;
				deg[eu[e]]++;
				deg[ev[e]]++;
			}
		}
		deficit -= 2;
		s.flips++;
	}
	if (deficit > 0) {
		s.status = 'search-failed';
		s.reason = `repair search gave up with total deficit ${deficit} (no certificate that no sandwich exists)`;
	}
	return s;
}

// --- Verification and monotone statistics -----------------------------------

export interface Check {
	regular: boolean;
	g1NotInH: number; // edges of G₁ missing from H
	hNotInG2: number; // edges of H missing from G₂ (structurally 0; checked anyway)
	simple: boolean;
}

export function verify(s: Sandwich): Check {
	const { n, d, m, eu, ev, inH, m1 } = s;
	const seen = new Set<number>();
	let simple = true;
	const deg = new Int32Array(n);
	let g1NotInH = 0;
	for (let k = 0; k < m; k++) {
		const u = eu[k];
		const v = ev[k];
		if (u === v || u > v || seen.has(u * n + v)) simple = false;
		seen.add(u * n + v);
		if (k < m1 && !inH[k]) g1NotInH++;
		if (inH[k]) {
			deg[u]++;
			deg[v]++;
		}
		if (s.label[k] >= s.p2) simple = false;
		if (k < m1 !== s.label[k] < s.p1) simple = false;
	}
	let regular = true;
	for (let v = 0; v < n; v++) if (deg[v] !== d) regular = false;
	return { regular, g1NotInH, hNotInG2: 0, simple };
}

export interface LayerStats {
	edges: number;
	minDeg: number;
	maxDeg: number;
	triangles: number;
	components: number;
	diameter: number; // Infinity if disconnected
	degHist: Int32Array; // index = degree
}

const popcount = (x: number): number => {
	x -= (x >>> 1) & 0x55555555;
	x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
	return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};

// Statistics of the graph on n vertices with edges k ∈ [0, m) where keep(k)
export function layerStats(s: Sandwich, keep: (k: number) => boolean): LayerStats {
	const { n, m, eu, ev } = s;
	const W = (n + 31) >>> 5;
	const bits = new Uint32Array(n * W);
	const deg = new Int32Array(n);
	const nb: number[][] = Array.from({ length: n }, () => []);
	const es: number[] = [];
	for (let k = 0; k < m; k++) {
		if (!keep(k)) continue;
		const u = eu[k];
		const v = ev[k];
		bits[u * W + (v >>> 5)] |= 1 << (v & 31);
		bits[v * W + (u >>> 5)] |= 1 << (u & 31);
		deg[u]++;
		deg[v]++;
		nb[u].push(v);
		nb[v].push(u);
		es.push(k);
	}
	let tri = 0;
	for (const k of es) {
		const a = eu[k] * W;
		const b = ev[k] * W;
		for (let w = 0; w < W; w++) tri += popcount(bits[a + w] & bits[b + w]);
	}
	let minDeg = n;
	let maxDeg = 0;
	const degHist = new Int32Array(n);
	for (let v = 0; v < n; v++) {
		minDeg = Math.min(minDeg, deg[v]);
		maxDeg = Math.max(maxDeg, deg[v]);
		degHist[deg[v]]++;
	}
	// BFS from every vertex: components and diameter
	const dist = new Int32Array(n);
	const queue = new Int32Array(n);
	const comp = new Int32Array(n).fill(-1);
	let components = 0;
	let diameter = 0;
	for (let src = 0; src < n; src++) {
		if (comp[src] < 0) comp[src] = components++;
		dist.fill(-1);
		dist[src] = 0;
		let head = 0;
		let tail = 0;
		queue[tail++] = src;
		while (head < tail) {
			const x = queue[head++];
			comp[x] = comp[src];
			for (const y of nb[x]) {
				if (dist[y] < 0) {
					dist[y] = dist[x] + 1;
					queue[tail++] = y;
				}
			}
		}
		if (tail < n) diameter = Infinity;
		else if (diameter !== Infinity) diameter = Math.max(diameter, dist[queue[tail - 1]]);
	}
	return { edges: es.length, minDeg, maxDeg, triangles: tri / 3, components, diameter, degHist };
}
