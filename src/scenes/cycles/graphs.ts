// Small graphs for the cycle double cover demo: named cubic graphs (polyhedra,
// Petersen, snarks), random bridgeless cubic graphs, bridge detection and a
// 3D stress layout. Pure math, no three.js.

export interface Graph {
	n: number;
	edges: [number, number][];
	pos: Float64Array; // 3n coordinates, roughly unit radius
	name: string;
}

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

export function adjacency(n: number, edges: [number, number][]): number[][] {
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [u, v] of edges) {
		adj[u].push(v);
		adj[v].push(u);
	}
	return adj;
}

// Edge index lookup: key u*n+v (both orders)
export function edgeIndex(n: number, edges: [number, number][]): Map<number, number> {
	const map = new Map<number, number>();
	edges.forEach(([u, v], i) => {
		map.set(u * n + v, i);
		map.set(v * n + u, i);
	});
	return map;
}

// --- Bridges (Tarjan low-link, iterative) -------------------------------------

export function findBridges(n: number, edges: [number, number][]): number[] {
	const inc: number[][] = Array.from({ length: n }, () => []);
	edges.forEach(([u, v], i) => {
		inc[u].push(i);
		inc[v].push(i);
	});
	const disc = new Int32Array(n).fill(-1);
	const low = new Int32Array(n);
	const bridges: number[] = [];
	let time = 0;
	for (let root = 0; root < n; root++) {
		if (disc[root] >= 0) continue;
		// stack frames: vertex, parent edge, next incidence position
		const stack: [number, number, number][] = [[root, -1, 0]];
		disc[root] = low[root] = time++;
		while (stack.length) {
			const top = stack[stack.length - 1];
			const [v, pe] = top;
			if (top[2] < inc[v].length) {
				const e = inc[v][top[2]++];
				if (e === pe) continue;
				const w = edges[e][0] === v ? edges[e][1] : edges[e][0];
				if (disc[w] < 0) {
					disc[w] = low[w] = time++;
					stack.push([w, e, 0]);
				} else {
					low[v] = Math.min(low[v], disc[w]);
				}
			} else {
				stack.pop();
				if (stack.length) {
					const u = stack[stack.length - 1][0];
					low[u] = Math.min(low[u], low[v]);
					if (low[v] > disc[u]) bridges.push(pe);
				}
			}
		}
	}
	return bridges;
}

export function isConnected(n: number, edges: [number, number][]): boolean {
	const adj = adjacency(n, edges);
	const seen = new Uint8Array(n);
	const stack = [0];
	seen[0] = 1;
	let count = 1;
	while (stack.length) {
		for (const w of adj[stack.pop()!]) {
			if (!seen[w]) {
				seen[w] = 1;
				count++;
				stack.push(w);
			}
		}
	}
	return count === n;
}

export function girth(n: number, edges: [number, number][]): number {
	const adj = adjacency(n, edges);
	let best = Infinity;
	for (let s = 0; s < n; s++) {
		const dist = new Int32Array(n).fill(-1);
		const parent = new Int32Array(n).fill(-1);
		dist[s] = 0;
		const queue = [s];
		for (let q = 0; q < queue.length; q++) {
			const v = queue[q];
			for (const w of adj[v]) {
				if (dist[w] < 0) {
					dist[w] = dist[v] + 1;
					parent[w] = v;
					queue.push(w);
				} else if (parent[v] !== w) {
					best = Math.min(best, dist[v] + dist[w] + 1);
				}
			}
		}
	}
	return best;
}

export function isCubic(n: number, edges: [number, number][]): boolean {
	const deg = new Int32Array(n);
	for (const [u, v] of edges) {
		deg[u]++;
		deg[v]++;
	}
	return deg.every((d) => d === 3);
}

// Exact 3-edge-colorability by backtracking (graphs here have <= ~40 edges)
export function isThreeEdgeColorable(n: number, edges: [number, number][]): boolean {
	const m = edges.length;
	const used = new Uint8Array(n); // bitmask of colors at each vertex
	// order edges by BFS so constraints bite early
	const order = bfsEdgeOrder(n, edges);
	const go = (k: number): boolean => {
		if (k === m) return true;
		const [u, v] = edges[order[k]];
		for (let c = 0; c < 3; c++) {
			const bit = 1 << c;
			if (used[u] & bit || used[v] & bit) continue;
			if (k === 0 && c > 0) break; // symmetry: first edge gets color 0
			used[u] |= bit;
			used[v] |= bit;
			if (go(k + 1)) return true;
			used[u] &= ~bit;
			used[v] &= ~bit;
		}
		return false;
	};
	return go(0);
}

export function bfsEdgeOrder(n: number, edges: [number, number][]): number[] {
	const inc: number[][] = Array.from({ length: n }, () => []);
	edges.forEach(([u, v], i) => {
		inc[u].push(i);
		inc[v].push(i);
	});
	const seenV = new Uint8Array(n);
	const seenE = new Uint8Array(edges.length);
	const order: number[] = [];
	for (let s = 0; s < n; s++) {
		if (seenV[s]) continue;
		seenV[s] = 1;
		const queue = [s];
		for (let q = 0; q < queue.length; q++) {
			const v = queue[q];
			for (const e of inc[v]) {
				if (seenE[e]) continue;
				seenE[e] = 1;
				order.push(e);
				const w = edges[e][0] === v ? edges[e][1] : edges[e][0];
				if (!seenV[w]) {
					seenV[w] = 1;
					queue.push(w);
				}
			}
		}
	}
	return order;
}

// --- Layout -------------------------------------------------------------------

export function distances(n: number, edges: [number, number][]): Int32Array {
	const adj = adjacency(n, edges);
	const D = new Int32Array(n * n).fill(-1);
	for (let s = 0; s < n; s++) {
		D[s * n + s] = 0;
		const queue = [s];
		for (let q = 0; q < queue.length; q++) {
			const v = queue[q];
			for (const w of adj[v]) {
				if (D[s * n + w] < 0) {
					D[s * n + w] = D[s * n + v] + 1;
					queue.push(w);
				}
			}
		}
	}
	return D;
}

// Stress majorization (SMACOF) in 3D on graph distances, best of a few starts,
// then centered and scaled to RMS radius 1
export function stressLayout(n: number, edges: [number, number][], seed = 1, starts = 6): Float64Array {
	const D = distances(n, edges);
	let maxD = 1;
	for (let i = 0; i < D.length; i++) if (D[i] > maxD) maxD = D[i];
	for (let i = 0; i < D.length; i++) if (D[i] < 0) D[i] = maxD + 1; // disconnected pairs
	const rng = mulberry32(seed);
	let best: Float64Array | null = null;
	let bestStress = Infinity;
	for (let s = 0; s < starts; s++) {
		const X = new Float64Array(3 * n);
		for (let i = 0; i < 3 * n; i++) X[i] = (rng() - 0.5) * 2;
		const Y = new Float64Array(3 * n);
		for (let it = 0; it < 400; it++) {
			for (let i = 0; i < n; i++) {
				let wsum = 0, yx = 0, yy = 0, yz = 0;
				for (let j = 0; j < n; j++) {
					if (j === i) continue;
					const d = D[i * n + j];
					const w = 1 / (d * d);
					const dx = X[3 * i] - X[3 * j], dy = X[3 * i + 1] - X[3 * j + 1], dz = X[3 * i + 2] - X[3 * j + 2];
					const dist = Math.hypot(dx, dy, dz) || 1e-9;
					const r = d / dist;
					yx += w * (X[3 * j] + r * dx);
					yy += w * (X[3 * j + 1] + r * dy);
					yz += w * (X[3 * j + 2] + r * dz);
					wsum += w;
				}
				Y[3 * i] = yx / wsum;
				Y[3 * i + 1] = yy / wsum;
				Y[3 * i + 2] = yz / wsum;
			}
			X.set(Y);
		}
		let stress = 0;
		for (let i = 0; i < n; i++)
			for (let j = i + 1; j < n; j++) {
				const d = D[i * n + j];
				const dist = Math.hypot(X[3 * i] - X[3 * j], X[3 * i + 1] - X[3 * j + 1], X[3 * i + 2] - X[3 * j + 2]);
				stress += ((dist - d) * (dist - d)) / (d * d);
			}
		if (stress < bestStress - 1e-9) {
			bestStress = stress;
			best = X;
		}
	}
	return normalize(best!);
}

function normalize(X: Float64Array): Float64Array {
	const n = X.length / 3;
	let cx = 0, cy = 0, cz = 0;
	for (let i = 0; i < n; i++) {
		cx += X[3 * i];
		cy += X[3 * i + 1];
		cz += X[3 * i + 2];
	}
	cx /= n;
	cy /= n;
	cz /= n;
	let r2 = 0;
	for (let i = 0; i < n; i++) {
		X[3 * i] -= cx;
		X[3 * i + 1] -= cy;
		X[3 * i + 2] -= cz;
		r2 += X[3 * i] ** 2 + X[3 * i + 1] ** 2 + X[3 * i + 2] ** 2;
	}
	const k = 1 / Math.sqrt(r2 / n || 1);
	for (let i = 0; i < X.length; i++) X[i] *= k;
	return X;
}

// Edges of a convex polyhedron = vertex pairs at the minimal distance
function polyhedron(name: string, pts: number[][]): Graph {
	const n = pts.length;
	let min = Infinity;
	for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) min = Math.min(min, dist(pts[i], pts[j]));
	const edges: [number, number][] = [];
	for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (dist(pts[i], pts[j]) < min * 1.001) edges.push([i, j]);
	return { n, edges, pos: normalize(Float64Array.from(pts.flat())), name };
}

const dist = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function fromEdges(name: string, n: number, edges: [number, number][], seed = 1): Graph {
	return { n, edges, pos: stressLayout(n, edges, seed), name };
}

// --- Named graphs ---------------------------------------------------------------

export function k4(): Graph {
	return polyhedron('K₄ (tetrahedron)', [
		[1, 1, 1],
		[1, -1, -1],
		[-1, 1, -1],
		[-1, -1, 1],
	]);
}

export function prism(): Graph {
	const pts: number[][] = [];
	const s = Math.sqrt(3); // triangle side = height
	for (const y of [-s / 2, s / 2]) for (let k = 0; k < 3; k++) pts.push([Math.cos((2 * Math.PI * k) / 3), y, Math.sin((2 * Math.PI * k) / 3)]);
	return polyhedron('triangular prism', pts);
}

export function cube(): Graph {
	const pts: number[][] = [];
	for (let i = 0; i < 8; i++) pts.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
	return polyhedron('cube', pts);
}

export function dodecahedron(): Graph {
	const p = (1 + Math.sqrt(5)) / 2;
	const pts: number[][] = [];
	for (let i = 0; i < 8; i++) pts.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
	for (const a of [-1, 1])
		for (const b of [-1, 1]) {
			pts.push([0, a / p, b * p]);
			pts.push([a / p, b * p, 0]);
			pts.push([b * p, 0, a / p]);
		}
	return polyhedron('dodecahedron', pts);
}

export function petersenEdges(): [number, number][] {
	const edges: [number, number][] = [];
	for (let i = 0; i < 5; i++) {
		edges.push([i, (i + 1) % 5]);
		edges.push([i, i + 5]);
		edges.push([5 + i, 5 + ((i + 2) % 5)]);
	}
	return edges;
}

// Petersen in 3D with its 5-fold symmetry visible: the outer pentagon and the
// inner pentagram on two parallel planes, the pentagram turned and shrunk so
// spokes and star edges have comparable length
export function petersen(): Graph {
	const pts: number[][] = [];
	for (let i = 0; i < 5; i++) {
		const a = (2 * Math.PI * i) / 5 + Math.PI / 2;
		pts.push([1.2 * Math.cos(a), 0.5, 1.2 * Math.sin(a)]);
	}
	for (let i = 0; i < 5; i++) {
		const a = (2 * Math.PI * i) / 5 + Math.PI / 2;
		pts.push([0.62 * Math.cos(a), -0.55, 0.62 * Math.sin(a)]);
	}
	return { n: 10, edges: petersenEdges(), pos: normalize(Float64Array.from(pts.flat())), name: 'Petersen graph' };
}

export function heawood(): Graph {
	const edges: [number, number][] = [];
	for (let i = 0; i < 14; i++) edges.push([i, (i + 1) % 14]);
	for (let i = 0; i < 14; i += 2) edges.push([i, (i + 5) % 14]);
	return fromEdges('Heawood graph', 14, edges, 3);
}

// Isaacs' dot product of two Petersen graphs: delete two independent edges
// a–b, c–d of the first copy and two adjacent vertices x, y of the second, then
// join a, b to x's old neighbours and c, d to y's. Gives a Blanuša snark
// (18 vertices, girth 5, not 3-edge-colorable).
export function blanusa(): Graph {
	const P = petersenEdges();
	// first copy: vertices 0..9; remove edges 0–1 and 7–9 (pentagram edges are 5+i – 5+(i+2))
	const remove1 = new Set(['0-1', '7-9']);
	const edges: [number, number][] = [];
	for (const [u, v] of P) {
		const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
		if (!remove1.has(key)) edges.push([u, v]);
	}
	// second copy: remove vertices x = 0, y = 1 (adjacent); renumber the rest to 10..17
	const map = new Map<number, number>();
	let next = 10;
	for (let v = 2; v < 10; v++) map.set(v, next++);
	const nx: number[] = [], ny: number[] = [];
	for (const [u, v] of P) {
		const ux = u === 0 || u === 1, vx = v === 0 || v === 1;
		if (ux && vx) continue;
		if (ux || vx) {
			const [x, w] = ux ? [u, v] : [v, u];
			(x === 0 ? nx : ny).push(map.get(w)!);
			continue;
		}
		edges.push([map.get(u)!, map.get(v)!]);
	}
	edges.push([0, nx[0]], [1, nx[1]], [7, ny[0]], [9, ny[1]]);
	return fromEdges('Blanuša snark', 18, edges, 5);
}

// Flower snark J5: centers a_i joined to b_i, c_i, d_i; the b_i form a
// 5-cycle; the c_i and d_i together form one 10-cycle
export function flowerJ5(): Graph {
	const k = 5;
	const a = (i: number): number => i, b = (i: number): number => k + i, c = (i: number): number => 2 * k + i, d = (i: number): number => 3 * k + i;
	const edges: [number, number][] = [];
	for (let i = 0; i < k; i++) {
		edges.push([a(i), b(i)], [a(i), c(i)], [a(i), d(i)]);
		edges.push([b(i), b((i + 1) % k)]);
		if (i < k - 1) edges.push([c(i), c(i + 1)], [d(i), d(i + 1)]);
	}
	edges.push([c(k - 1), d(0)], [d(k - 1), c(0)]);
	// layout: the c–d 10-cycle winds twice around the axis on a cylinder with
	// height cos(πj/5) at its j-th vertex, so c_i and d_i sit at the same angle
	// at opposite heights; centers a_i inside, the b pentagon outside
	const pts: number[][] = [];
	const ang = (i: number): number => (2 * Math.PI * i) / k + Math.PI / 2;
	const H = 0.8;
	for (let i = 0; i < k; i++) pts.push([0.55 * Math.cos(ang(i)), 0, 0.55 * Math.sin(ang(i))]);
	for (let i = 0; i < k; i++) pts.push([1.65 * Math.cos(ang(i)), 0, 1.65 * Math.sin(ang(i))]);
	for (let i = 0; i < k; i++) pts.push([1.05 * Math.cos(ang(i)), H * Math.cos((Math.PI * i) / k), 1.05 * Math.sin(ang(i))]);
	for (let i = 0; i < k; i++) pts.push([1.05 * Math.cos(ang(i)), H * Math.cos((Math.PI * (i + k)) / k), 1.05 * Math.sin(ang(i))]);
	return { n: 4 * k, edges, pos: normalize(Float64Array.from(pts.flat())), name: 'flower snark J₅' };
}

// Uniform-ish random cubic simple graph by the pairing model with rejection,
// resampled until connected and bridgeless
export function randomBridgelessCubic(n: number, seed: number): Graph {
	const rng = mulberry32(seed);
	for (let attempt = 0; attempt < 10000; attempt++) {
		const points: number[] = [];
		for (let v = 0; v < n; v++) points.push(v, v, v);
		for (let i = points.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[points[i], points[j]] = [points[j], points[i]];
		}
		const edges: [number, number][] = [];
		const seen = new Set<number>();
		let ok = true;
		for (let i = 0; i < points.length; i += 2) {
			const u = Math.min(points[i], points[i + 1]), v = Math.max(points[i], points[i + 1]);
			if (u === v || seen.has(u * n + v)) {
				ok = false;
				break;
			}
			seen.add(u * n + v);
			edges.push([u, v]);
		}
		if (!ok || !isConnected(n, edges) || findBridges(n, edges).length) continue;
		return fromEdges(`random cubic graph (n = ${n})`, n, edges, seed);
	}
	throw new Error('no random cubic graph found');
}

// Hang a small gadget (K₄ with one edge subdivided) off the graph by a single
// edge: subdivide an edge u–v of G by x, subdivide an edge of the gadget by y,
// and join x–y. The result is still cubic, but x–y is a bridge.
export function withBridge(g: Graph): { graph: Graph; bridge: number } {
	const n = g.n;
	// subdivide the edge whose midpoint sticks out furthest sideways
	let pick = 0, best = -1;
	g.edges.forEach(([a, b], i) => {
		const r = Math.hypot(g.pos[3 * a] + g.pos[3 * b], g.pos[3 * a + 2] + g.pos[3 * b + 2]) - 0.3 * Math.abs(g.pos[3 * a + 1] + g.pos[3 * b + 1]);
		if (r > best) {
			best = r;
			pick = i;
		}
	});
	const [u, v] = g.edges[pick];
	const x = n, y = n + 1, k = n + 2; // gadget K4 on y-subdivided edge k–(k+1), plus k+2, k+3
	const edges: [number, number][] = g.edges.filter((_, i) => i !== pick);
	edges.push([u, x], [x, v]);
	const q = [k, k + 1, k + 2, k + 3];
	for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (!(i === 0 && j === 1)) edges.push([q[i], q[j]]);
	edges.push([q[0], y], [y, q[1]]);
	edges.push([x, y]);
	const bridge = edges.length - 1;

	// positions: x at the subdivided edge's midpoint, gadget pushed outward from it
	const P = g.pos;
	const pos = new Float64Array(3 * (n + 6));
	pos.set(P);
	const mx = (P[3 * u] + P[3 * v]) / 2, my = (P[3 * u + 1] + P[3 * v + 1]) / 2, mz = (P[3 * u + 2] + P[3 * v + 2]) / 2;
	const len = Math.hypot(mx, my, mz) || 1;
	const ox = mx / len, oy = my / len, oz = mz / len;
	pos.set([mx, my, mz], 3 * x);
	const R = len + 0.5;
	pos.set([ox * R, oy * R, oz * R], 3 * y);
	// a small tetrahedron beyond y
	let tx = -oy, ty = ox, tz = 0;
	if (Math.hypot(tx, ty, tz) < 1e-3) [tx, ty, tz] = [0, -oz, oy];
	const tl = Math.hypot(tx, ty, tz);
	tx /= tl;
	ty /= tl;
	tz /= tl;
	const sx = oy * tz - oz * ty, sy = oz * tx - ox * tz, sz = ox * ty - oy * tx;
	const C = len + 0.95, r = 0.24;
	const tet = [
		[1, 1, 1],
		[1, -1, -1],
		[-1, 1, -1],
		[-1, -1, 1],
	];
	for (let i = 0; i < 4; i++) {
		const [a, b, c] = tet[i];
		const w = (c * r) / Math.sqrt(3) - (i < 2 ? 0.25 : 0);
		pos.set(
			[
				ox * (C + w) + (tx * a + sx * b) * (r / Math.sqrt(2)) * 1.4,
				oy * (C + w) + (ty * a + sy * b) * (r / Math.sqrt(2)) * 1.4,
				oz * (C + w) + (tz * a + sz * b) * (r / Math.sqrt(2)) * 1.4,
			],
			3 * q[i]
		);
	}
	return { graph: { n: n + 6, edges, pos, name: g.name + ' + bridge' }, bridge };
}
