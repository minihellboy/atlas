// Cycle double covers by exact search. Pure math, no three.js.
//
// A cycle (circuit) is a closed path without repeated vertices. A cycle double
// cover (CDC) is a list of cycles in which every edge occurs exactly twice.
// Two searches:
//  - circuits: enumerate all cycles, then pick a multiset of them covering each
//    edge exactly twice (exact cover with multiplicity 2, branching on the edge
//    with the fewest fitting cycles, DLX-style), iterative deepening on the
//    number of cycles so the first cover found uses as few as possible;
//  - even subgraphs: give each edge a pair of colors out of k so that every
//    color has even degree at every vertex (a "k-CDC"), smallest k first; each
//    color class is an even subgraph, i.e. an edge-disjoint union of cycles.

import { adjacency, bfsEdgeOrder, edgeIndex } from './graphs';

export interface Cycle {
	verts: number[]; // v0 v1 ... v_{L-1}, closing back to v0
	edges: number[]; // edge i joins verts[i] and verts[i+1 mod L]
}

export interface Cover {
	cycles: Cycle[];
	group: number[]; // even subgraph (color class) of each cycle
	groups: number; // number of classes
	nodes: number; // search nodes used
	exhaustive: boolean; // smaller covers were ruled out completely
	totalCycles: number; // cycles enumerated (circuit search)
}

// --- Cycle enumeration ------------------------------------------------------------

// Every cycle once: its smallest vertex first, direction fixed by verts[1] < verts[L-1]
export function enumerateCycles(n: number, edges: [number, number][], limit = 200000): Cycle[] {
	const adj = adjacency(n, edges);
	const eid = edgeIndex(n, edges);
	const out: Cycle[] = [];
	const onPath = new Uint8Array(n);
	const path: number[] = [];
	const dfs = (s: number, v: number): boolean => {
		for (const w of adj[v]) {
			if (w === s && path.length >= 3 && path[1] < v) {
				const verts = path.slice();
				out.push({ verts, edges: verts.map((a, i) => eid.get(a * n + verts[(i + 1) % verts.length])!) });
				if (out.length >= limit) return false;
			} else if (w > s && !onPath[w]) {
				onPath[w] = 1;
				path.push(w);
				const ok = dfs(s, w);
				path.pop();
				onPath[w] = 0;
				if (!ok) return false;
			}
		}
		return true;
	};
	for (let s = 0; s < n; s++) {
		onPath[s] = 1;
		path.push(s);
		const ok = dfs(s, s);
		path.pop();
		onPath[s] = 0;
		if (!ok) break;
	}
	return out;
}

// --- Exact cover with multiplicity 2 ---------------------------------------------

export interface CircuitOptions {
	order: 'fewest' | 'shortest';
	nodeBudget?: number; // per depth bound (fewest) or total (shortest)
	minCycles?: number; // known lower bound on the number of cycles
	cycleLimit?: number;
}

export function circuitCover(n: number, edges: [number, number][], opts: CircuitOptions): Cover | null {
	const m = edges.length;
	const all = enumerateCycles(n, edges, opts.cycleLimit ?? 200000);
	const words = Math.ceil(m / 32);
	const C = all.length;
	const len = new Int32Array(C);
	const mask = new Uint32Array(C * words);
	all.forEach((c, i) => {
		len[i] = c.edges.length;
		for (const e of c.edges) mask[i * words + (e >> 5)] |= 1 << (e & 31);
	});
	// cycles through each edge, sorted by preference
	const through: number[][] = Array.from({ length: m }, () => []);
	for (let i = 0; i < C; i++) for (const e of all[i].edges) through[e].push(i);
	const pref = opts.order === 'fewest' ? (a: number, b: number) => len[b] - len[a] || a - b : (a: number, b: number) => len[a] - len[b] || a - b;
	for (const list of through) list.sort(pref);
	for (let e = 0; e < m; e++) if (through[e].length === 0) return null; // e lies on no cycle (a bridge)

	let maxLen = 0;
	for (let i = 0; i < C; i++) maxLen = Math.max(maxLen, len[i]);

	const cap = new Int8Array(m);
	const full = new Uint32Array(words); // edges with no capacity left
	const fits = (i: number): boolean => {
		for (let w = 0; w < words; w++) if (mask[i * words + w] & full[w]) return false;
		return true;
	};
	const chosen: number[] = [];
	let nodes = 0;
	let budget = 0;
	let remaining = 0;
	let aborted = false;

	const apply = (i: number, sign: number): void => {
		for (const e of all[i].edges) {
			cap[e] -= sign;
			if (cap[e] === 0) full[e >> 5] |= 1 << (e & 31);
			else full[e >> 5] &= ~(1 << (e & 31));
		}
		remaining -= sign * len[i];
	};

	const search = (maxDepth: number): boolean => {
		if (remaining === 0) return true;
		if (++nodes > budget) {
			aborted = true;
			return false;
		}
		const left = maxDepth - chosen.length;
		if (left <= 0 || remaining > left * maxLen) return false;
		// most constrained edge
		let best = -1, bestCount = Infinity;
		for (let e = 0; e < m; e++) {
			if (cap[e] === 0) continue;
			let count = 0;
			for (const i of through[e]) if (fits(i)) count++;
			if (count < bestCount) {
				bestCount = count;
				best = e;
				if (count === 0) return false;
			}
		}
		for (const i of through[best]) {
			if (!fits(i)) continue;
			chosen.push(i);
			apply(i, 1);
			if (search(maxDepth)) return true;
			apply(i, -1);
			chosen.pop();
			if (aborted) return false;
		}
		return false;
	};

	const reset = (): void => {
		cap.fill(2);
		full.fill(0);
		chosen.length = 0;
		remaining = 2 * m;
		aborted = false;
	};

	let found = false;
	let exhaustive = true;
	if (opts.order === 'fewest') {
		const per = opts.nodeBudget ?? 25000;
		for (let k = Math.max(opts.minCycles ?? 1, Math.ceil((2 * m) / maxLen)); k <= 2 * m && !found; k++) {
			reset();
			budget = nodes + per;
			found = search(k);
			if (!found && aborted) exhaustive = false;
		}
	} else {
		reset();
		budget = opts.nodeBudget ?? 2000000;
		found = search(Infinity);
		exhaustive = false;
	}
	if (!found) return null;
	const cycles = chosen.map((i) => all[i]);
	const { group, groups } = colorCycles(cycles, m);
	return { cycles, group, groups, nodes, exhaustive, totalCycles: C };
}

// Fewest colors so that cycles sharing an edge differ: each color class is
// then an edge-disjoint union of cycles, i.e. an even subgraph
export function colorCycles(cycles: Cycle[], m: number): { group: number[]; groups: number } {
	const N = cycles.length;
	const conflict: boolean[][] = Array.from({ length: N }, () => new Array(N).fill(false));
	const byEdge: number[][] = Array.from({ length: m }, () => []);
	cycles.forEach((c, i) => c.edges.forEach((e) => byEdge[e].push(i)));
	for (const list of byEdge)
		for (const a of list)
			for (const b of list) if (a !== b) conflict[a][b] = true;
	const group = new Array(N).fill(-1);
	for (let k = 1; k <= N; k++) {
		const go = (i: number, used: number): boolean => {
			if (i === N) return true;
			for (let c = 0; c < Math.min(k, used + 1); c++) {
				let ok = true;
				for (let j = 0; j < i; j++) if (conflict[i][j] && group[j] === c) ok = false;
				if (!ok) continue;
				group[i] = c;
				if (go(i + 1, Math.max(used, c + 1))) return true;
			}
			group[i] = -1;
			return false;
		};
		if (go(0, 0)) return { group, groups: k };
	}
	return { group, groups: N };
}

// --- k-CDC by even subgraphs -------------------------------------------------------

export function evenSubgraphCover(n: number, edges: [number, number][], maxK = 7, nodeBudget = 3000000): Cover | null {
	const m = edges.length;
	const order = bfsEdgeOrder(n, edges);
	const deg = new Int32Array(n);
	for (const [u, v] of edges) {
		deg[u]++;
		deg[v]++;
	}
	let nodes = 0;
	let exhaustive = true;
	for (let k = 2; k <= maxK; k++) {
		const pairs: [number, number][] = [];
		for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) pairs.push([a, b]);
		const parity = new Int32Array(n); // bitmask of odd colors
		const left = Int32Array.from(deg); // unassigned incident edges
		const pairOf = new Int32Array(m).fill(-1);
		let aborted = false;
		const budget = nodes + nodeBudget;
		const okAt = (v: number): boolean => {
			const odd = popcount(parity[v]);
			if (left[v] === 0) return odd === 0;
			// each remaining edge flips two colors: parity of the odd count must be even
			// and the remaining edges can fix at most 2·left odd colors
			return odd % 2 === 0 && odd <= 2 * left[v];
		};
		const go = (idx: number, used: number): boolean => {
			if (idx === m) return true;
			if (++nodes > budget) {
				aborted = true;
				return false;
			}
			const e = order[idx];
			const [u, v] = edges[e];
			for (let p = 0; p < pairs.length; p++) {
				const [a, b] = pairs[p];
				if (a > used || b > Math.max(used, a + 1)) continue; // colors appear in order
				const bits = (1 << a) | (1 << b);
				parity[u] ^= bits;
				parity[v] ^= bits;
				left[u]--;
				left[v]--;
				pairOf[e] = p;
				if (okAt(u) && okAt(v) && go(idx + 1, Math.max(used, b + 1))) return true;
				parity[u] ^= bits;
				parity[v] ^= bits;
				left[u]++;
				left[v]++;
				pairOf[e] = -1;
				if (aborted) return false;
			}
			return false;
		};
		if (go(0, 0)) {
			// split each color class into cycles
			const cycles: Cycle[] = [];
			const group: number[] = [];
			for (let c = 0; c < k; c++) {
				const cls: number[] = [];
				for (let e = 0; e < m; e++) if (pairs[pairOf[e]].includes(c)) cls.push(e);
				for (const cyc of splitEvenSubgraph(n, edges, cls)) {
					cycles.push(cyc);
					group.push(c);
				}
			}
			const usedGroups = new Set(group).size;
			return { cycles, group, groups: usedGroups, nodes, exhaustive, totalCycles: 0 };
		}
		if (aborted) exhaustive = false;
	}
	return null;
}

const popcount = (x: number): number => {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
};

// Decompose an even edge set into edge-disjoint cycles (Veblen): walk until a
// vertex repeats, cut off that cycle, continue
export function splitEvenSubgraph(n: number, edges: [number, number][], set: number[]): Cycle[] {
	const inc: number[][] = Array.from({ length: n }, () => []);
	for (const e of set) {
		inc[edges[e][0]].push(e);
		inc[edges[e][1]].push(e);
	}
	const usedE = new Set<number>();
	const out: Cycle[] = [];
	const nextEdge = (v: number): number => {
		for (const e of inc[v]) if (!usedE.has(e)) return e;
		return -1;
	};
	for (const start of set) {
		if (usedE.has(start)) continue;
		const pathV: number[] = [edges[start][0]];
		const pathE: number[] = [];
		const pos = new Map<number, number>([[edges[start][0], 0]]);
		let v = edges[start][0];
		let e = start;
		for (;;) {
			usedE.add(e);
			const w = edges[e][0] === v ? edges[e][1] : edges[e][0];
			pathE.push(e);
			if (pos.has(w)) {
				const i = pos.get(w)!;
				out.push({ verts: pathV.slice(i), edges: pathE.slice(i) });
				for (const x of pathV.slice(i + 1)) pos.delete(x);
				pathV.length = i + 1;
				pathE.length = i;
				v = w;
			} else {
				pos.set(w, pathV.length);
				pathV.push(w);
				v = w;
			}
			e = nextEdge(v);
			if (e < 0) break;
		}
	}
	return out;
}

// --- Verification -----------------------------------------------------------------

// Each cycle must be a closed walk along graph edges with distinct vertices,
// and every edge of the graph must be used exactly twice in total
export function verifyCover(n: number, edges: [number, number][], cycles: Cycle[]): { ok: boolean; counts: Int32Array; reason: string } {
	const counts = new Int32Array(edges.length);
	const eid = edgeIndex(n, edges);
	for (const c of cycles) {
		const L = c.verts.length;
		if (L < 3 || c.edges.length !== L) return { ok: false, counts, reason: 'short cycle' };
		if (new Set(c.verts).size !== L) return { ok: false, counts, reason: 'repeated vertex' };
		for (let i = 0; i < L; i++) {
			const e = eid.get(c.verts[i] * n + c.verts[(i + 1) % L]);
			if (e === undefined || e !== c.edges[i]) return { ok: false, counts, reason: 'not an edge' };
			counts[e]++;
		}
	}
	for (let e = 0; e < edges.length; e++) if (counts[e] !== 2) return { ok: false, counts, reason: `edge ${e} used ${counts[e]}×` };
	return { ok: true, counts, reason: '' };
}
