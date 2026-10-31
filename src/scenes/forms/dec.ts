// Discrete exterior calculus on a triangulated surface (no three.js, so the
// tests can compile it alone). A k-form becomes a k-cochain: numbers on
// vertices (0-forms), on oriented edges (1-forms, the integral along the
// edge), on oriented triangles (2-forms, the flux through it). The exterior
// derivative d is the signed incidence matrix, d∘d = 0 is a statement about
// integers, and Stokes' theorem ∫_R dα = ∮_∂R α holds exactly, because every
// interior edge appears twice with opposite signs.

export type V3 = [number, number, number];

export interface Mesh {
	name: string;
	pos: V3[];
	tris: [number, number, number][]; // outward orientation
	edges: [number, number][]; // stored from lower to higher index
	triEdges: [number, number, number][]; // edge index of (a,b), (b,c), (c,a)
	triSigns: [number, number, number][]; // +1 if the edge is stored in that direction
	edgeTris: number[][]; // faces on each edge (1 on the mesh boundary, 2 inside)
	// For the torus: vertex loops around the two generators of H₁
	cycles?: { name: string; verts: number[] }[];
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crossV = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dotV = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function finish(name: string, pos: V3[], tris: [number, number, number][]): Mesh {
	const index = new Map<number, number>();
	const edges: [number, number][] = [];
	const edgeTris: number[][] = [];
	const key = (a: number, b: number): number => Math.min(a, b) * pos.length + Math.max(a, b);
	const edgeOf = (a: number, b: number, t: number): [number, number] => {
		const k = key(a, b);
		let e = index.get(k);
		if (e === undefined) {
			e = edges.length;
			index.set(k, e);
			edges.push([Math.min(a, b), Math.max(a, b)]);
			edgeTris.push([]);
		}
		edgeTris[e].push(t);
		return [e, a < b ? 1 : -1];
	};
	const triEdges: [number, number, number][] = [];
	const triSigns: [number, number, number][] = [];
	tris.forEach(([a, b, c], t) => {
		const [e0, s0] = edgeOf(a, b, t), [e1, s1] = edgeOf(b, c, t), [e2, s2] = edgeOf(c, a, t);
		triEdges.push([e0, e1, e2]);
		triSigns.push([s0, s1, s2]);
	});
	return { name, pos, tris, edges, triEdges, triSigns, edgeTris };
}

// A bumpy hill over the square [−2, 2]²: a disc, χ = 1
export function hill(n: number): Mesh {
	const pos: V3[] = [];
	const h = (x: number, y: number): number => 0.9 * Math.exp(-(x * x + y * y) / 1.4) + 0.18 * Math.sin(1.7 * x) * Math.cos(1.3 * y);
	for (let j = 0; j <= n; j++)
		for (let i = 0; i <= n; i++) {
			const x = -2 + (4 * i) / n, y = -2 + (4 * j) / n;
			pos.push([x, y, h(x, y)]);
		}
	const tris: [number, number, number][] = [];
	const id = (i: number, j: number): number => j * (n + 1) + i;
	for (let j = 0; j < n; j++)
		for (let i = 0; i < n; i++) {
			const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
			if ((i + j) % 2) tris.push([a, b, c], [a, c, d]);
			else tris.push([a, b, d], [b, c, d]);
		}
	return finish('hill', pos, tris);
}

// Torus around the z-axis, χ = 0, with a longitude (around the hole) and a meridian
export function torus(n: number, R = 1.7, r = 0.65): Mesh {
	const nu = 2 * n, nv = n;
	const pos: V3[] = [];
	for (let j = 0; j < nv; j++)
		for (let i = 0; i < nu; i++) {
			const u = (2 * Math.PI * i) / nu, v = (2 * Math.PI * j) / nv;
			pos.push([(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]);
		}
	const id = (i: number, j: number): number => (((j % nv) + nv) % nv) * nu + (((i % nu) + nu) % nu);
	const tris: [number, number, number][] = [];
	for (let j = 0; j < nv; j++)
		for (let i = 0; i < nu; i++) {
			const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
			tris.push([a, b, c], [a, c, d]);
		}
	const m = finish('torus', pos, tris);
	const top = Math.round(nv / 4); // v = π/2, the top circle
	m.cycles = [
		{ name: 'longitude (around the hole)', verts: Array.from({ length: nu + 1 }, (_, i) => id(i, top)) },
		{ name: 'meridian (through the hole)', verts: Array.from({ length: nv + 1 }, (_, j) => id(0, j)) },
	];
	return m;
}

// Unit sphere with a vertex at each pole, χ = 2
export function sphere(n: number): Mesh {
	const nu = 2 * n, nv = n;
	const pos: V3[] = [[0, 0, 1]];
	for (let j = 1; j < nv; j++)
		for (let i = 0; i < nu; i++) {
			const th = (Math.PI * j) / nv, ph = (2 * Math.PI * (i + 0.5 * (j % 2))) / nu;
			pos.push([Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]);
		}
	const south = pos.length;
	pos.push([0, 0, -1]);
	const id = (i: number, j: number): number => 1 + (j - 1) * nu + (((i % nu) + nu) % nu);
	const tris: [number, number, number][] = [];
	for (let i = 0; i < nu; i++) tris.push([0, id(i, 1), id(i + 1, 1)]);
	for (let j = 1; j < nv - 1; j++)
		for (let i = 0; i < nu; i++) {
			// Ring j is shifted by half a step on odd j; pair each vertex with the nearest ones below
			const s = j % 2;
			const a = id(i, j), b = id(i + 1, j), c = id(i + s, j + 1), d = id(i + 1 + s, j + 1);
			tris.push([a, c, d], [a, d, b]);
		}
	for (let i = 0; i < nu; i++) tris.push([south, id(i + 1, nv - 1), id(i, nv - 1)]);
	return finish('sphere', pos, tris);
}

// Make every triangle's normal point away from the centre of mass (closed
// surfaces) or upwards (the hill)
export function orient(m: Mesh): Mesh {
	const c: V3 = [0, 0, 0];
	for (const p of m.pos) for (let k = 0; k < 3; k++) c[k] += p[k] / m.pos.length;
	const tris = m.tris.map(([a, b, d]) => {
		const n = crossV(sub(m.pos[b], m.pos[a]), sub(m.pos[d], m.pos[a]));
		const mid: V3 = [0, 1, 2].map((k) => (m.pos[a][k] + m.pos[b][k] + m.pos[d][k]) / 3) as V3;
		let out: V3 = sub(mid, c);
		if (m.name === 'hill') out = [0, 0, 1];
		if (m.name === 'torus') {
			const rho = Math.hypot(mid[0], mid[1]);
			const core: V3 = [(1.7 * mid[0]) / rho, (1.7 * mid[1]) / rho, 0];
			out = sub(mid, core);
		}
		return (dotV(n, out) >= 0 ? [a, b, d] : [a, d, b]) as [number, number, number];
	});
	const o = finish(m.name, m.pos, tris);
	o.cycles = m.cycles;
	return o;
}

export const euler = (m: Mesh): number => m.pos.length - m.edges.length + m.tris.length;

// d∘d = 0 as an integer statement: for every triangle, Σ_edges sign·(δ_to − δ_from) = 0
export function ddZero(m: Mesh): boolean {
	return m.tris.every((_, t) => {
		const acc = new Map<number, number>();
		m.triEdges[t].forEach((e, k) => {
			const [from, to] = m.edges[e];
			const s = m.triSigns[t][k];
			acc.set(to, (acc.get(to) ?? 0) + s);
			acc.set(from, (acc.get(from) ?? 0) - s);
		});
		return [...acc.values()].every((x) => x === 0);
	});
}

// --- Forms ----------------------------------------------------------------------------

export interface OneForm {
	name: string;
	A: (p: V3) => V3; // α = A · dx
	curl: (p: V3) => V3; // dα = (curl A) · n dS
	edge?: (p: V3, q: V3) => number; // exact edge integral, when known
	note: string;
}

const GL = [
	[-Math.sqrt(3 / 5), 5 / 9],
	[0, 8 / 9],
	[Math.sqrt(3 / 5), 5 / 9],
];

// ∫ along the straight chord from p to q
export function edgeIntegral(f: OneForm, p: V3, q: V3): number {
	if (f.edge) return f.edge(p, q);
	const d = sub(q, p);
	let s = 0;
	for (const [t, w] of GL) {
		const u = 0.5 + 0.5 * t;
		const x: V3 = [p[0] + u * d[0], p[1] + u * d[1], p[2] + u * d[2]];
		s += 0.5 * w * dotV(f.A(x), d);
	}
	return s;
}

const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export const FORMS: Record<string, OneForm> = {
	rotation: {
		name: 'x dy − y dx',
		A: ([x, y]) => [-y, x, 0],
		curl: () => [0, 0, 2],
		note: 'dα = 2 dx∧dy: twice the area of the shadow on the xy-plane',
	},
	wavy: {
		name: 'a generic 1-form',
		A: ([x, y, z]) => [Math.sin(2 * y) + 0.3 * z, -0.8 * Math.cos(1.5 * x) + 0.5 * x * z, 0.4 * Math.sin(x + y)],
		// curl of (P, Q, R) = (R_y − Q_z, P_z − R_x, Q_x − P_y)
		curl: ([x, y, z]) => [0.4 * Math.cos(x + y) - 0.5 * x, 0.3 - 0.4 * Math.cos(x + y), 1.2 * Math.sin(1.5 * x) + 0.5 * z - 2 * Math.cos(2 * y)],
		note: 'nothing special: dα is just whatever it is',
	},
	angle: {
		name: 'dθ = (x dy − y dx)/(x² + y²)',
		A: ([x, y]) => {
			const r2 = x * x + y * y;
			return [-y / r2, x / r2, 0];
		},
		curl: () => [0, 0, 0],
		// The chord integral of dθ is the angle it sweeps, exactly
		edge: (p, q) => wrap(Math.atan2(q[1], q[0]) - Math.atan2(p[1], p[0])),
		note: 'closed (dα = 0) but not exact: ∮ around the hole is 2π',
	},
	monopole: {
		name: 'A = ½(1 − cos θ) dφ',
		A: ([x, y, z]) => {
			const r2 = x * x + y * y;
			const c = r2 < 1e-14 ? 0 : (1 - z) / (2 * r2);
			return [-y * c, x * c, 0];
		},
		// On the unit sphere F = dA = ½ sin θ dθ∧dφ = ½ dS, i.e. curl·n = ½ with n = x
		curl: ([x, y, z]) => [x / 2, y / 2, z / 2],
		// Exact: integrate ½(1 − z) dφ along the chord using the angle swept, with z interpolated
		note: 'the Hopf bundle’s connection: ∫ F = 2π over the sphere, yet no global A',
	},
};

export const FORMS_FOR: Record<string, string[]> = {
	hill: ['rotation', 'wavy'],
	torus: ['angle', 'wavy', 'rotation'],
	sphere: ['monopole', 'wavy', 'rotation'],
};

export function cochain1(m: Mesh, f: OneForm): Float64Array {
	return Float64Array.from(m.edges, ([a, b]) => edgeIntegral(f, m.pos[a], m.pos[b]));
}

// dα on each triangle: the signed sum of its edge values
export function dOf(m: Mesh, alpha: Float64Array): Float64Array {
	return Float64Array.from(m.tris, (_, t) => m.triEdges[t].reduce((s, e, k) => s + m.triSigns[t][k] * alpha[e], 0));
}

export function triArea(m: Mesh, t: number): number {
	const [a, b, c] = m.tris[t];
	const n = crossV(sub(m.pos[b], m.pos[a]), sub(m.pos[c], m.pos[a]));
	return 0.5 * Math.hypot(...n);
}

// ∫∫ (curl A)·n dS over a triangle by the 3-point edge-midpoint rule (exact for quadratics)
export function fluxQuad(m: Mesh, f: OneForm, t: number): number {
	const [a, b, c] = m.tris[t].map((i) => m.pos[i]);
	const n = crossV(sub(b, a), sub(c, a)); // |n| = 2·area, outward
	const mid = (p: V3, q: V3): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
	const s = [mid(a, b), mid(b, c), mid(c, a)].reduce((acc, p) => acc + dotV(f.curl(p), n), 0);
	return s / 6;
}

// --- Regions and their boundaries -----------------------------------------------------

export interface Stokes {
	faces: number[];
	boundary: { edge: number; sign: number }[]; // oriented by the region
	interior: number; // Σ_faces dα
	circulation: number; // Σ_boundary sign·α
	flux: number; // ∫∫ curl A · n dS by quadrature
}

export function region(m: Mesh, centre: V3, radius: number): number[] {
	const out: number[] = [];
	m.tris.forEach((tr, t) => {
		const c = [0, 1, 2].map((k) => (m.pos[tr[0]][k] + m.pos[tr[1]][k] + m.pos[tr[2]][k]) / 3);
		if (Math.hypot(c[0] - centre[0], c[1] - centre[1], c[2] - centre[2]) < radius) out.push(t);
	});
	return out;
}

export function stokes(m: Mesh, f: OneForm, alpha: Float64Array, dalpha: Float64Array, faces: number[]): Stokes {
	const inR = new Uint8Array(m.tris.length);
	for (const t of faces) inR[t] = 1;
	const boundary: { edge: number; sign: number }[] = [];
	for (const t of faces)
		m.triEdges[t].forEach((e, k) => {
			const other = m.edgeTris[e].filter((u) => u !== t);
			if (!other.length || !inR[other[0]]) boundary.push({ edge: e, sign: m.triSigns[t][k] });
		});
	return {
		faces,
		boundary,
		interior: faces.reduce((s, t) => s + dalpha[t], 0),
		circulation: boundary.reduce((s, b) => s + b.sign * alpha[b.edge], 0),
		flux: faces.reduce((s, t) => s + fluxQuad(m, f, t), 0),
	};
}

// Circulation of α along a closed vertex loop
export function loopIntegral(m: Mesh, alpha: Float64Array, verts: number[]): number {
	const index = new Map(m.edges.map(([a, b], e) => [a * m.pos.length + b, e]));
	let s = 0;
	for (let i = 0; i + 1 < verts.length; i++) {
		const a = verts[i], b = verts[i + 1];
		const e = index.get(Math.min(a, b) * m.pos.length + Math.max(a, b));
		if (e === undefined) throw new Error(`no edge ${a}–${b}`);
		s += (a < b ? 1 : -1) * alpha[e];
	}
	return s;
}

// --- 0-forms: the fundamental theorem along a path ------------------------------------

export const potential = (p: V3): number => Math.sin(1.3 * p[0]) * Math.cos(0.9 * p[1]) + 0.6 * p[2];

// Shortest edge path between two vertices (Dijkstra on edge lengths)
export function edgePath(m: Mesh, from: number, to: number): number[] {
	const nbr: [number, number][][] = m.pos.map(() => []);
	m.edges.forEach(([a, b]) => {
		const l = Math.hypot(...sub(m.pos[a], m.pos[b]));
		nbr[a].push([b, l]);
		nbr[b].push([a, l]);
	});
	const dist = new Float64Array(m.pos.length).fill(Infinity);
	const prev = new Int32Array(m.pos.length).fill(-1);
	const done = new Uint8Array(m.pos.length);
	dist[from] = 0;
	for (;;) {
		let u = -1;
		for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
		if (u < 0 || u === to) break;
		done[u] = 1;
		for (const [v, l] of nbr[u]) if (dist[u] + l < dist[v]) (dist[v] = dist[u] + l, (prev[v] = u));
	}
	const path: number[] = [];
	for (let v = to; v >= 0; v = prev[v]) path.unshift(v);
	return path[0] === from ? path : [];
}
