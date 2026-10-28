// Four-coloring a planar graph, the classic way (not the 2026 proof!).
//
// 1. Smallest-last order: repeatedly delete a vertex of minimum degree. By
//    Euler's formula a planar graph always has a vertex of degree <= 5, so
//    every vertex has at most 5 neighbours that come after it.
// 2. Put vertices back in reverse order. A vertex with a free color gets it.
// 3. Otherwise its (<= 5) colored neighbours use all four colors, and we use
//    Kempe chains: the connected component of the subgraph colored {a, b}
//    containing a neighbour. Swapping a <-> b on that component keeps the
//    coloring proper. For degree 4, Kempe's 1879 argument (via the Jordan
//    curve theorem) shows one single swap always frees a color. For degree 5
//    his double-swap argument has a gap (Heawood 1890), so we search all
//    single and double swaps, then perturb with random swaps, and finally
//    restart with a different order. Every step is checked, so whatever we
//    return is a verified proper 4-coloring (or we throw).

export type ColorEvent =
	| { kind: 'color'; v: number; color: number }
	// Swap colors a <-> b on the chain, done to free a color for vertex v
	| { kind: 'kempe'; v: number; a: number; b: number; chain: Int32Array }
	// Give up on this order and start again from scratch
	| { kind: 'restart' };

export interface ColoringResult {
	colors: Int8Array;
	events: ColorEvent[];
	kempeSwaps: number;
	doubleSwaps: number; // vertices that needed two swaps
	perturbations: number; // random swaps after the double-swap search failed
	restarts: number;
	kempeGaps: number; // single swaps failed with <= 4 colored neighbours (planarity says: never)
}

export function fourColor(adjStart: Int32Array, adj: Int32Array, rng: () => number): ColoringResult {
	const n = adjStart.length - 1;
	const colors = new Int8Array(n);
	const events: ColorEvent[] = [];
	const stats = { kempeSwaps: 0, doubleSwaps: 0, perturbations: 0, restarts: 0, kempeGaps: 0 };

	// Scratch for chain searches
	const mark = new Int32Array(n);
	let stamp = 0;
	const queue = new Int32Array(n);

	// Vertices of the {a, b} component through `start`, among colored vertices
	function chainFrom(start: number, a: number, b: number): Int32Array {
		stamp++;
		let head = 0, tail = 0;
		queue[tail++] = start;
		mark[start] = stamp;
		while (head < tail) {
			const u = queue[head++];
			for (let k = adjStart[u]; k < adjStart[u + 1]; k++) {
				const w = adj[k];
				if (mark[w] === stamp) continue;
				const c = colors[w];
				if (c === a || c === b) {
					mark[w] = stamp;
					queue[tail++] = w;
				}
			}
		}
		return queue.slice(0, tail);
	}

	function swap(chain: Int32Array, a: number, b: number): void {
		for (let k = 0; k < chain.length; k++) colors[chain[k]] = colors[chain[k]] === a ? b : a;
	}

	function usedMask(v: number): number {
		let m = 0;
		for (let k = adjStart[v]; k < adjStart[v + 1]; k++) {
			const c = colors[adj[k]];
			if (c >= 0) m |= 1 << c;
		}
		return m;
	}

	// All Kempe swaps that touch a neighbour of v: (neighbour, other color)
	function candidates(v: number): { u: number; b: number }[] {
		const list: { u: number; b: number }[] = [];
		for (let k = adjStart[v]; k < adjStart[v + 1]; k++) {
			const u = adj[k];
			if (colors[u] < 0) continue;
			for (let b = 0; b < 4; b++) if (b !== colors[u]) list.push({ u, b });
		}
		return list;
	}

	function trySwap(v: number, u: number, b: number, record: boolean): boolean {
		const a = colors[u];
		const chain = chainFrom(u, a, b);
		swap(chain, a, b);
		if (usedMask(v) !== 15) {
			if (record) {
				events.push({ kind: 'kempe', v, a, b, chain });
				stats.kempeSwaps++;
			}
			return true;
		}
		swap(chain, a, b); // undo (a swap is its own inverse)
		return false;
	}

	function freeByKempe(v: number): boolean {
		for (let attempt = 0; attempt < 20; attempt++) {
			// Single swaps (always enough when v has <= 4 colored neighbours)
			const list = candidates(v);
			for (const { u, b } of list) if (trySwap(v, u, b, true)) return true;
			// 4 colored neighbours give 4 * 3 candidates; by Kempe this never happens
			if (list.length <= 12) stats.kempeGaps++;

			// Double swaps, Kempe-style, each checked rather than trusted
			for (const s1 of candidates(v)) {
				const a1 = colors[s1.u];
				const chain1 = chainFrom(s1.u, a1, s1.b);
				swap(chain1, a1, s1.b);
				for (const s2 of candidates(v)) {
					const a2 = colors[s2.u];
					const chain2 = chainFrom(s2.u, a2, s2.b);
					swap(chain2, a2, s2.b);
					if (usedMask(v) !== 15) {
						events.push({ kind: 'kempe', v, a: a1, b: s1.b, chain: chain1 });
						events.push({ kind: 'kempe', v, a: a2, b: s2.b, chain: chain2 });
						stats.kempeSwaps += 2;
						stats.doubleSwaps++;
						return true;
					}
					swap(chain2, a2, s2.b);
				}
				swap(chain1, a1, s1.b);
			}

			// Stuck: shake things up with one random swap around v and retry
			const { u, b } = list[Math.floor(rng() * list.length)];
			const a = colors[u];
			const chain = chainFrom(u, a, b);
			swap(chain, a, b);
			events.push({ kind: 'kempe', v, a, b, chain });
			stats.kempeSwaps++;
			stats.perturbations++;
		}
		return false;
	}

	function run(order: Int32Array): boolean {
		colors.fill(-1);
		for (let idx = n - 1; idx >= 0; idx--) {
			const v = order[idx];
			let free = 15 & ~usedMask(v);
			if (!free) {
				if (!freeByKempe(v)) return false;
				free = 15 & ~usedMask(v);
			}
			// Pick a random free color, for a less striped look
			let pick = Math.floor(rng() * 4);
			while (!(free & (1 << pick))) pick = (pick + 1) & 3;
			colors[v] = pick;
			events.push({ kind: 'color', v, color: pick });
		}
		return true;
	}

	for (let tries = 0; tries < 50; tries++) {
		if (tries > 0) {
			events.push({ kind: 'restart' });
			stats.restarts++;
		}
		if (run(smallestLastOrder(adjStart, adj, tries > 0 ? rng : null))) {
			if (!isProperColoring(adjStart, adj, colors, 4)) throw new Error('internal: improper coloring');
			return { colors, events, ...stats };
		}
	}
	throw new Error('four-coloring failed');
}

// Removal order: order[0] is removed first (colored last). With rng, ties
// between minimum-degree vertices are broken randomly.
export function smallestLastOrder(adjStart: Int32Array, adj: Int32Array, rng: (() => number) | null): Int32Array {
	const n = adjStart.length - 1;
	const deg = new Int32Array(n);
	let maxDeg = 0;
	for (let i = 0; i < n; i++) {
		deg[i] = adjStart[i + 1] - adjStart[i];
		maxDeg = Math.max(maxDeg, deg[i]);
	}

	// Bucket queue of vertices by current degree (lazy deletion)
	const buckets: number[][] = [];
	for (let d = 0; d <= maxDeg; d++) buckets.push([]);
	const ids = Array.from({ length: n }, (_, i) => i);
	if (rng) {
		for (let i = n - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[ids[i], ids[j]] = [ids[j], ids[i]];
		}
	}
	for (const i of ids) buckets[deg[i]].push(i);

	const removed = new Uint8Array(n);
	const order = new Int32Array(n);
	let d = 0;
	for (let k = 0; k < n; k++) {
		let v = -1;
		while (v < 0) {
			while (buckets[d].length === 0) d++;
			const cand = buckets[d].pop()!;
			if (!removed[cand] && deg[cand] === d) v = cand;
		}
		removed[v] = 1;
		order[k] = v;
		for (let j = adjStart[v]; j < adjStart[v + 1]; j++) {
			const w = adj[j];
			if (removed[w]) continue;
			deg[w]--;
			buckets[deg[w]].push(w);
		}
		d = Math.max(0, d - 1);
	}
	return order;
}

export function isProperColoring(adjStart: Int32Array, adj: Int32Array, colors: Int8Array, k: number): boolean {
	const n = adjStart.length - 1;
	for (let v = 0; v < n; v++) {
		if (colors[v] < 0 || colors[v] >= k) return false;
		for (let j = adjStart[v]; j < adjStart[v + 1]; j++) if (colors[adj[j]] === colors[v]) return false;
	}
	return true;
}
