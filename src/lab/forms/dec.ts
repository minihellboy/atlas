// Discrete exterior calculus on a triangulated surface (no three.js, so the
// tests can compile it alone). A k-form becomes a k-cochain: numbers on
// vertices (0-forms), on oriented edges (1-forms, the integral along the
// edge), on oriented triangles (2-forms, the flux through it). The exterior
// derivative d is the signed incidence matrix, d∘d = 0 is a statement about
// integers, and Stokes' theorem ∫_R dα = ∮_∂R α holds exactly, because every
// interior edge appears twice with opposite signs.
//
// On top of that: diagonal Hodge stars (cotan or barycentric), the Hodge
// decomposition ω = dα + δβ + h by two Poisson solves, a homology basis by
// tree–cotree, closed 1-forms drawn as dual loops, the Whitney vector field of
// a 1-form, and the Poincaré–Hopf index of that field at every vertex.

export type V3 = [number, number, number];
export type SurfaceName = 'hill' | 'sphere' | 'torus' | 'pretzel';

export interface Mesh {
	name: SurfaceName;
	pos: V3[];
	tris: [number, number, number][]; // consistently oriented, outward
	edges: [number, number][]; // stored from lower to higher index
	triEdges: [number, number, number][]; // edge index of (a,b), (b,c), (c,a)
	triSigns: [number, number, number][]; // +1 if the edge is stored in that direction
	edgeTris: number[][]; // faces on each edge (1 on the mesh boundary, 2 inside)
	// For the torus: vertex loops around the two generators of H₁
	cycles?: { name: string; verts: number[] }[];
}

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const TAU = 2 * Math.PI;
export const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

function finish(name: SurfaceName, pos: V3[], tris: [number, number, number][]): Mesh {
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

// --- Surfaces ---------------------------------------------------------------------------

// A bumpy hill over the square [−2, 2]²: a disc, χ = 1
export const hillHeight = (x: number, y: number): number => 0.9 * Math.exp(-(x * x + y * y) / 1.4) + 0.18 * Math.sin(1.7 * x) * Math.cos(1.3 * y);
export function hill(n: number): Mesh {
	const pos: V3[] = [];
	const h = hillHeight;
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
			const u = (TAU * i) / nu, v = (TAU * j) / nv;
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
			const th = (Math.PI * j) / nv, ph = (TAU * (i + 0.5 * (j % 2))) / nu;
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

// A surface of genus two, χ = −2: two tori side by side, blended where they
// overlap. It is the zero set of a smooth function, meshed by marching
// tetrahedra on a grid and then relaxed along the surface so that the
// triangles are close to equilateral.
export const PRETZEL = { a: 1.12, R: 1, r: 0.4, k: 0.25 };
export function pretzelField([x, y, z]: V3): number {
	const { a, R, r, k } = PRETZEL;
	const t = (cx: number): number => Math.hypot(Math.hypot(x - cx, y) - R, z) - r;
	const d1 = t(-a), d2 = t(a);
	const h = Math.max(k - Math.abs(d1 - d2), 0) / k;
	return Math.min(d1, d2) - (h * h * k) / 4;
}
function fieldGrad(f: (p: V3) => number, p: V3): V3 {
	const h = 1e-5;
	return [
		(f([p[0] + h, p[1], p[2]]) - f([p[0] - h, p[1], p[2]])) / (2 * h),
		(f([p[0], p[1] + h, p[2]]) - f([p[0], p[1] - h, p[2]])) / (2 * h),
		(f([p[0], p[1], p[2] + h]) - f([p[0], p[1], p[2] - h])) / (2 * h),
	];
}
// The six tetrahedra of a cube (Kuhn): for each order of the axes, walk 0 → e₁ → e₁ + e₂ → (1, 1, 1)
const KUHN: [number, number, number][] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

export function pretzel(n: number): Mesh {
	const { a, R, r } = PRETZEL;
	const s = 3.2 / n;
	const lo: V3 = [-(a + R + r) - 0.2, -(R + r) - 0.2, -r - 0.25];
	const dims = [0, 1, 2].map((k) => Math.ceil((-2 * lo[k]) / s)) as V3;
	const [nx, ny, nz] = dims;
	const gid = (i: number, j: number, k: number): number => i + (nx + 1) * (j + (ny + 1) * k);
	const gpos = (g: number): V3 => {
		const i = g % (nx + 1), j = Math.floor(g / (nx + 1)) % (ny + 1), k = Math.floor(g / ((nx + 1) * (ny + 1)));
		return [lo[0] + i * s, lo[1] + j * s, lo[2] + k * s];
	};
	const val = new Float64Array((nx + 1) * (ny + 1) * (nz + 1));
	for (let g = 0; g < val.length; g++) {
		const v = pretzelField(gpos(g));
		val[g] = Math.abs(v) < 1e-9 ? 1e-9 : v; // no grid point exactly on the surface
	}
	const pos: V3[] = [];
	const onEdge = new Map<number, number>();
	const N = val.length;
	const cut = (g: number, h: number): number => {
		const key = Math.min(g, h) * N + Math.max(g, h);
		let v = onEdge.get(key);
		if (v === undefined) {
			const t = val[g] / (val[g] - val[h]);
			v = pos.length;
			pos.push(add(gpos(g), scale(sub(gpos(h), gpos(g)), t)));
			onEdge.set(key, v);
		}
		return v;
	};
	const tris: [number, number, number][] = [];
	for (let k = 0; k < nz; k++)
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++)
				for (const order of KUHN) {
					const c = [i, j, k];
					const tet = [gid(c[0], c[1], c[2])];
					for (const ax of order) {
						c[ax]++;
						tet.push(gid(c[0], c[1], c[2]));
					}
					const inside = tet.filter((g) => val[g] < 0), outside = tet.filter((g) => val[g] >= 0);
					if (inside.length === 1 || inside.length === 3) {
						const [p, ...q] = inside.length === 1 ? [inside[0], ...outside] : [outside[0], ...inside];
						tris.push([cut(p, q[0]), cut(p, q[1]), cut(p, q[2])]);
					} else if (inside.length === 2) {
						const [p0, p1] = inside, [q0, q1] = outside;
						const A = cut(p0, q0), B = cut(p0, q1), C = cut(p1, q1), D = cut(p1, q0);
						tris.push([A, B, C], [A, C, D]);
					}
				}
	// Relax: move each vertex towards the mean of its neighbours, tangentially, then back onto the surface
	const nbr: Set<number>[] = pos.map(() => new Set());
	for (const [x, y, z] of tris) {
		nbr[x].add(y).add(z);
		nbr[y].add(x).add(z);
		nbr[z].add(x).add(y);
	}
	const project = (p: V3): V3 => {
		let q = p;
		for (let it = 0; it < 4; it++) {
			const g = fieldGrad(pretzelField, q);
			q = sub(q, scale(g, pretzelField(q) / Math.max(1e-12, dot(g, g))));
		}
		return q;
	};
	for (let it = 0; it < 14; it++) {
		const next = pos.map((p, v) => {
			let m: V3 = [0, 0, 0];
			for (const w of nbr[v]) m = add(m, pos[w]);
			m = scale(m, 1 / nbr[v].size);
			const g = fieldGrad(pretzelField, p);
			const nn = scale(g, 1 / Math.max(1e-12, norm(g)));
			let d = scale(sub(m, p), 0.6);
			d = sub(d, scale(nn, dot(d, nn)));
			return project(add(p, d));
		});
		for (let v = 0; v < pos.length; v++) pos[v] = next[v];
	}
	return finish('pretzel', pos, tris);
}

export function surface(name: SurfaceName, n: number): Mesh {
	const m = name === 'hill' ? hill(n) : name === 'torus' ? torus(n) : name === 'sphere' ? sphere(n) : pretzel(n);
	return orient(m);
}

// Orient all triangles consistently by walking across shared edges, then
// outward: the enclosed volume positive on a closed surface, normals up on the hill
export function orient(m: Mesh): Mesh {
	const flip = new Int8Array(m.tris.length);
	for (let seed = 0; seed < m.tris.length; seed++) {
		if (flip[seed]) continue;
		flip[seed] = 1;
		const queue = [seed];
		while (queue.length) {
			const t = queue.pop()!;
			m.triEdges[t].forEach((e, k) => {
				const st = m.triSigns[t][k] * flip[t];
				for (const u of m.edgeTris[e]) {
					if (u === t || flip[u]) continue;
					const su = m.triSigns[u][m.triEdges[u].indexOf(e)];
					flip[u] = (-st * su) as 1 | -1; // the neighbour must run along e the other way
					queue.push(u);
				}
			});
		}
	}
	let tris = m.tris.map(([a, b, c], t) => (flip[t] > 0 ? [a, b, c] : [a, c, b]) as [number, number, number]);
	let outward = 0;
	for (const [a, b, c] of tris) {
		const n = cross(sub(m.pos[b], m.pos[a]), sub(m.pos[c], m.pos[a]));
		outward += m.name === 'hill' ? n[2] : dot(m.pos[a], n);
	}
	if (outward < 0) tris = tris.map(([a, b, c]) => [a, c, b]);
	const o = finish(m.name, m.pos, tris);
	o.cycles = m.cycles;
	return o;
}

export const euler = (m: Mesh): number => m.pos.length - m.edges.length + m.tris.length;
export const isClosed = (m: Mesh): boolean => m.edgeTris.every((f) => f.length === 2);
export const boundaryEdges = (m: Mesh): number[] => m.edges.flatMap((_, e) => (m.edgeTris[e].length === 1 ? [e] : []));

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

// --- Smooth 1-forms ----------------------------------------------------------------------

export interface OneForm {
	name: string;
	A: (p: V3) => V3; // α = A · dx
	curl?: (p: V3) => V3; // dα = (curl A) · n dS, when known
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
		s += 0.5 * w * dot(f.A(add(p, scale(d, u))), d);
	}
	return s;
}

const swept = (cx: number) => (p: V3, q: V3): number => wrap(Math.atan2(q[1], q[0] - cx) - Math.atan2(p[1], p[0] - cx));
const angleAbout = (cx: number) => ([x, y]: V3): V3 => {
	const r2 = (x - cx) ** 2 + y * y;
	return [-y / r2, (x - cx) / r2, 0];
};
const wavyA = ([x, y, z]: V3): V3 => [Math.sin(2 * y) + 0.3 * z, -0.8 * Math.cos(1.5 * x) + 0.5 * x * z, 0.4 * Math.sin(x + y)];
// curl of (P, Q, R) = (R_y − Q_z, P_z − R_x, Q_x − P_y)
const wavyCurl = ([x, y, z]: V3): V3 => [0.4 * Math.cos(x + y) - 0.5 * x, 0.3 - 0.4 * Math.cos(x + y), 1.2 * Math.sin(1.5 * x) + 0.5 * z - 2 * Math.cos(2 * y)];

export const FORMS: Record<string, OneForm> = {
	rotation: {
		name: 'x dy − y dx',
		A: ([x, y]) => [-y, x, 0],
		curl: () => [0, 0, 2],
		note: 'dω = 2 dx∧dy, twice the area of its shadow on the xy-plane',
	},
	wavy: {
		name: 'a generic 1-form',
		A: wavyA,
		curl: wavyCurl,
		note: 'nothing special: it has an exact, a co-exact and (on a surface with holes) a harmonic part',
	},
	angle: {
		name: 'dθ = (x dy − y dx)/(x² + y²)',
		A: angleAbout(0),
		curl: () => [0, 0, 0],
		edge: swept(0), // the chord integral of dθ is the angle it sweeps, exactly
		note: 'closed (dω = 0) but not exact: once round the hole it gives 2π',
	},
	mixed: {
		name: 'generic + ½ dθ',
		A: (p) => add(wavyA(p), scale(angleAbout(0)(p), 0.5)),
		curl: wavyCurl,
		edge: (p, q) => edgeIntegral(FORMS.wavy, p, q) + 0.5 * swept(0)(p, q),
		note: 'all three Hodge parts at once: a gradient, a swirl and a flow around the hole',
	},
	lefthole: {
		name: 'dθ about the left hole',
		A: angleAbout(-PRETZEL.a),
		curl: () => [0, 0, 0],
		edge: swept(-PRETZEL.a),
		note: 'closed, with period 2π around the left hole and 0 around the right one',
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
		note: 'the Hopf bundle’s connection, singular at the south pole: ∫ F = 2π, yet no global A',
	},
	monopoleS: {
		name: 'A′ = −½(1 + cos θ) dφ',
		A: ([x, y, z]) => {
			const r2 = x * x + y * y;
			const c = r2 < 1e-14 ? 0 : -(1 + z) / (2 * r2);
			return [-y * c, x * c, 0];
		},
		curl: ([x, y, z]) => [x / 2, y / 2, z / 2],
		note: 'the other gauge, A′ = A − dφ: the same curvature, the string moved to the north pole',
	},
};

export const FORMS_FOR: Record<SurfaceName, string[]> = {
	hill: ['rotation', 'wavy'],
	torus: ['angle', 'mixed', 'wavy', 'rotation'],
	sphere: ['monopole', 'monopoleS', 'wavy', 'rotation'],
	pretzel: ['lefthole', 'wavy', 'rotation'],
};

export function cochain1(m: Mesh, f: OneForm): Float64Array {
	return Float64Array.from(m.edges, ([a, b]) => edgeIntegral(f, m.pos[a], m.pos[b]));
}

// --- d and its transpose --------------------------------------------------------------

export function d0(m: Mesh, f: ArrayLike<number>): Float64Array {
	return Float64Array.from(m.edges, ([a, b]) => f[b] - f[a]);
}
// dα on each triangle: the signed sum of its edge values
export function dOf(m: Mesh, alpha: ArrayLike<number>): Float64Array {
	return Float64Array.from(m.tris, (_, t) => m.triEdges[t].reduce((s, e, k) => s + m.triSigns[t][k] * alpha[e], 0));
}
function d0T(m: Mesh, w: ArrayLike<number>): Float64Array {
	const out = new Float64Array(m.pos.length);
	m.edges.forEach(([a, b], e) => {
		out[b] += w[e];
		out[a] -= w[e];
	});
	return out;
}
function d1T(m: Mesh, y: ArrayLike<number>): Float64Array {
	const out = new Float64Array(m.edges.length);
	m.triEdges.forEach((es, t) => es.forEach((e, k) => (out[e] += m.triSigns[t][k] * y[t])));
	return out;
}

export function triArea(m: Mesh, t: number): number {
	const [a, b, c] = m.tris[t];
	return 0.5 * norm(cross(sub(m.pos[b], m.pos[a]), sub(m.pos[c], m.pos[a])));
}
export const centroid = (m: Mesh, t: number): V3 => scale(add(add(m.pos[m.tris[t][0]], m.pos[m.tris[t][1]]), m.pos[m.tris[t][2]]), 1 / 3);

// ∫∫ (curl A)·n dS over a triangle by the 3-point edge-midpoint rule (exact for quadratics)
export function fluxQuad(m: Mesh, f: OneForm, t: number): number {
	if (!f.curl) return NaN;
	const [a, b, c] = m.tris[t].map((i) => m.pos[i]);
	const n = cross(sub(b, a), sub(c, a)); // |n| = 2·area, outward
	const mid = (p: V3, q: V3): V3 => scale(add(p, q), 0.5);
	const s = [mid(a, b), mid(b, c), mid(c, a)].reduce((acc, p) => acc + dot(f.curl!(p), n), 0);
	return s / 6;
}

// --- Hodge stars --------------------------------------------------------------------------

// Diagonal Hodge stars: ⋆0 the dual cell area of each vertex (a third of its
// triangles), ⋆1 the ratio dual length / primal length of each edge, ⋆2 one
// over each triangle's area. 'cotan' takes the dual length through the
// circumcentres, ½(cot α + cot β) times the edge length, and can be negative
// on obtuse triangles; 'barycentric' goes through the barycentres and the
// edge midpoint, and is always positive.
export type StarKind = 'cotan' | 'barycentric';
export interface Stars {
	kind: StarKind;
	s0: Float64Array;
	s1: Float64Array;
	s2: Float64Array;
	negative: number; // edges with ⋆1 ≤ 0
}

export function stars(m: Mesh, kind: StarKind): Stars {
	const s0 = new Float64Array(m.pos.length), s1 = new Float64Array(m.edges.length), s2 = new Float64Array(m.tris.length);
	m.tris.forEach((tr, t) => {
		const A = triArea(m, t);
		s2[t] = 1 / A;
		for (const v of tr) s0[v] += A / 3;
		const c = centroid(m, t);
		for (let k = 0; k < 3; k++) {
			const e = m.triEdges[t][k];
			const p = m.pos[tr[k]], q = m.pos[tr[(k + 1) % 3]], o = m.pos[tr[(k + 2) % 3]];
			if (kind === 'cotan') {
				const u = sub(p, o), v = sub(q, o);
				s1[e] += (0.5 * dot(u, v)) / norm(cross(u, v));
			} else s1[e] += norm(sub(c, scale(add(p, q), 0.5))) / norm(sub(q, p));
		}
	});
	return { kind, s0, s1, s2, negative: s1.reduce((n, w) => n + (w <= 0 ? 1 : 0), 0) };
}

// Preconditioned conjugate gradients for a symmetric positive semidefinite
// operator. With singular = true the kernel is the constants: the right-hand
// side and the answer are kept orthogonal to them.
export function pcg(apply: (x: Float64Array, out: Float64Array) => void, diag: Float64Array, b: Float64Array, singular: boolean, tol = 1e-11, maxit = 6000): { x: Float64Array; it: number } {
	const n = b.length;
	const demean = (v: Float64Array): void => {
		if (!singular) return;
		let mu = 0;
		for (let i = 0; i < n; i++) mu += v[i];
		mu /= n;
		for (let i = 0; i < n; i++) v[i] -= mu;
	};
	const x = new Float64Array(n);
	const r = Float64Array.from(b);
	demean(r);
	let bn = 0;
	for (let i = 0; i < n; i++) bn += r[i] * r[i];
	bn = Math.sqrt(bn);
	if (bn === 0) return { x, it: 0 };
	const z = new Float64Array(n), Ap = new Float64Array(n);
	for (let i = 0; i < n; i++) z[i] = r[i] / (diag[i] || 1);
	demean(z);
	const p = Float64Array.from(z);
	let rz = 0;
	for (let i = 0; i < n; i++) rz += r[i] * z[i];
	let it = 0;
	for (; it < maxit; it++) {
		apply(p, Ap);
		let pAp = 0;
		for (let i = 0; i < n; i++) pAp += p[i] * Ap[i];
		const alpha = rz / pAp;
		let rn = 0;
		for (let i = 0; i < n; i++) {
			x[i] += alpha * p[i];
			r[i] -= alpha * Ap[i];
			rn += r[i] * r[i];
		}
		if (!(Math.sqrt(rn) >= tol * bn)) break;
		for (let i = 0; i < n; i++) z[i] = r[i] / (diag[i] || 1);
		demean(z);
		let rz2 = 0;
		for (let i = 0; i < n; i++) rz2 += r[i] * z[i];
		const beta = rz2 / rz;
		rz = rz2;
		for (let i = 0; i < n; i++) p[i] = z[i] + beta * p[i];
	}
	demean(x);
	return { x, it };
}

// The two Laplacians, applied in place: L₀ = d₀ᵀ⋆1 d₀ on vertices and
// L₂ = d₁⋆1⁻¹d₁ᵀ on faces, with their diagonals for the preconditioner
function laplace0(m: Mesh, s1: Float64Array): { apply: (x: Float64Array, out: Float64Array) => void; diag: Float64Array } {
	const E = m.edges.length, ea = Int32Array.from(m.edges, (e) => e[0]), eb = Int32Array.from(m.edges, (e) => e[1]);
	const diag = new Float64Array(m.pos.length);
	for (let e = 0; e < E; e++) (diag[ea[e]] += s1[e], diag[eb[e]] += s1[e]);
	return {
		diag,
		apply(x, out) {
			out.fill(0);
			for (let e = 0; e < E; e++) {
				const g = s1[e] * (x[eb[e]] - x[ea[e]]);
				out[eb[e]] += g;
				out[ea[e]] -= g;
			}
		},
	};
}
function laplace2(m: Mesh, s1: Float64Array): { apply: (y: Float64Array, out: Float64Array) => void; diag: Float64Array } {
	const F = m.tris.length, E = m.edges.length;
	const te = Int32Array.from(m.triEdges.flat()), ts = Int8Array.from(m.triSigns.flat());
	const inv = Float64Array.from(s1, (w) => 1 / w);
	const g = new Float64Array(E);
	const diag = new Float64Array(F);
	for (let t = 0; t < F; t++) diag[t] = inv[te[3 * t]] + inv[te[3 * t + 1]] + inv[te[3 * t + 2]];
	return {
		diag,
		apply(y, out) {
			g.fill(0);
			for (let k = 0; k < 3 * F; k++) g[te[k]] += ts[k] * y[(k / 3) | 0];
			for (let e = 0; e < E; e++) g[e] *= inv[e];
			for (let t = 0; t < F; t++) out[t] = ts[3 * t] * g[te[3 * t]] + ts[3 * t + 1] * g[te[3 * t + 1]] + ts[3 * t + 2] * g[te[3 * t + 2]];
		},
	};
}

// --- Hodge decomposition -----------------------------------------------------------------

export interface Hodge {
	exact: Float64Array; // dα
	coexact: Float64Array; // δβ
	harmonic: Float64Array; // h = ω − dα − δβ
	alpha: Float64Array; // the potential, on vertices
	beta: Float64Array; // the stream function, on faces
	energy: { total: number; exact: number; coexact: number; harmonic: number };
	overlap: number; // largest |⟨·,·⟩| between two parts, relative to ‖ω‖²
	iterations: [number, number];
}

export const inner1 = (s: Stars, a: ArrayLike<number>, b: ArrayLike<number>): number => {
	let t = 0;
	for (let e = 0; e < s.s1.length; e++) t += a[e] * b[e] * s.s1[e];
	return t;
};

// ω = dα + δβ + h, orthogonal in the ⋆1 inner product. dα minimises ‖ω − dα‖:
// d₀ᵀ⋆1 d₀ α = d₀ᵀ⋆1 ω. The co-exact part solves d₁⋆1⁻¹d₁ᵀ β = d₁ω and is
// ⋆1⁻¹d₁ᵀβ. What is left is closed and co-closed: harmonic.
export function hodge(m: Mesh, s: Stars, w: Float64Array): Hodge {
	const { s1 } = s;
	const L0 = laplace0(m, s1);
	const sw = Float64Array.from(w, (v, e) => v * s1[e]);
	const a = pcg(L0.apply, L0.diag, d0T(m, sw), true);
	const exact = d0(m, a.x);

	const L2 = laplace2(m, s1);
	const b = pcg(L2.apply, L2.diag, dOf(m, w), isClosed(m));
	const coexact = d1T(m, b.x);
	for (let e = 0; e < coexact.length; e++) coexact[e] /= s1[e];

	const harmonic = Float64Array.from(w, (v, e) => v - exact[e] - coexact[e]);
	const total = inner1(s, w, w);
	const ref = Math.max(total, 1e-30);
	const overlap = Math.max(Math.abs(inner1(s, exact, coexact)), Math.abs(inner1(s, exact, harmonic)), Math.abs(inner1(s, coexact, harmonic))) / ref;
	return {
		exact,
		coexact,
		harmonic,
		alpha: a.x,
		beta: b.x,
		energy: { total, exact: inner1(s, exact, exact), coexact: inner1(s, coexact, coexact), harmonic: inner1(s, harmonic, harmonic) },
		overlap,
		iterations: [a.it, b.it],
	};
}

// For a closed form only the exact part has to go: h = ω − dα. This needs ⋆1
// but not its inverse, so it works with the cotan star too.
export function harmonicOfClosed(m: Mesh, s: Stars, w: Float64Array): Float64Array {
	const L0 = laplace0(m, s.s1);
	const a = pcg(L0.apply, L0.diag, d0T(m, Float64Array.from(w, (v, e) => v * s.s1[e])), true);
	const dA = d0(m, a.x);
	return Float64Array.from(w, (v, e) => v - dA[e]);
}

// --- Homology by tree–cotree ----------------------------------------------------------

// A spanning tree T of the vertices (shortest paths from a root) and a spanning
// tree C of the faces plus the outside, through edges not in T. Every edge is
// in T, in C, or left over; there are E − (V − 1) − F + [closed] = 2g left over
// (Euler's formula), and each closes one loop of T (a homology generator
// through the root) and one loop of C (a dual cycle, whose crossing cochain is
// a closed 1-form that is not exact). Eppstein 2003; Erickson–Whittlesey 2005.
export interface TreeCotree {
	root: number;
	tree: Uint8Array;
	cotree: Uint8Array;
	leftover: number[];
	loops: number[][]; // closed vertex loops, first = last
	dualLoops: number[][]; // closed face loops, first = last
}

export function treeCotree(m: Mesh, root = 0): TreeCotree {
	const V = m.pos.length, F = m.tris.length;
	const len = m.edges.map(([a, b]) => norm(sub(m.pos[a], m.pos[b])));
	const nbr: [number, number][][] = m.pos.map(() => []);
	m.edges.forEach(([a, b], e) => (nbr[a].push([b, e]), nbr[b].push([a, e])));
	// Dijkstra (with a simple binary heap)
	const dist = new Float64Array(V).fill(Infinity);
	const parentEdge = new Int32Array(V).fill(-1);
	const heap: [number, number][] = [[0, root]];
	dist[root] = 0;
	const push = (item: [number, number]): void => {
		heap.push(item);
		let i = heap.length - 1;
		while (i > 0) {
			const p = (i - 1) >> 1;
			if (heap[p][0] <= heap[i][0]) break;
			[heap[p], heap[i]] = [heap[i], heap[p]];
			i = p;
		}
	};
	const pop = (): [number, number] => {
		const top = heap[0], last = heap.pop()!;
		if (heap.length) {
			heap[0] = last;
			let i = 0;
			for (;;) {
				const l = 2 * i + 1, r = l + 1;
				let s = i;
				if (l < heap.length && heap[l][0] < heap[s][0]) s = l;
				if (r < heap.length && heap[r][0] < heap[s][0]) s = r;
				if (s === i) break;
				[heap[s], heap[i]] = [heap[i], heap[s]];
				i = s;
			}
		}
		return top;
	};
	while (heap.length) {
		const [du, u] = pop();
		if (du > dist[u]) continue;
		for (const [v, e] of nbr[u])
			if (du + len[e] < dist[v]) {
				dist[v] = du + len[e];
				parentEdge[v] = e;
				push([dist[v], v]);
			}
	}
	const tree = new Uint8Array(m.edges.length);
	for (let v = 0; v < V; v++) if (parentEdge[v] >= 0) tree[parentEdge[v]] = 1;

	// Cotree: maximum spanning tree of the dual graph, weighted by the length of the loop each edge closes
	const OUT = F;
	const uf = Int32Array.from({ length: F + 1 }, (_, i) => i);
	const find = (x: number): number => {
		while (uf[x] !== x) x = uf[x] = uf[uf[x]];
		return x;
	};
	const cotree = new Uint8Array(m.edges.length);
	const candidates = m.edges.map((_, e) => e).filter((e) => !tree[e]);
	const weight = (e: number): number => dist[m.edges[e][0]] + dist[m.edges[e][1]] + len[e];
	candidates.sort((x, y) => weight(y) - weight(x));
	const dualNbr: [number, number][][] = Array.from({ length: F + 1 }, () => []);
	for (const e of candidates) {
		const [f, g = OUT] = m.edgeTris[e];
		const rf = find(f), rg = find(g);
		if (rf === rg) continue;
		uf[rf] = rg;
		cotree[e] = 1;
		dualNbr[f].push([g, e]);
		dualNbr[g].push([f, e]);
	}
	const leftover = candidates.filter((e) => !cotree[e]);

	const toRoot = (v: number): number[] => {
		const path = [v];
		while (parentEdge[v] >= 0) {
			const [a, b] = m.edges[parentEdge[v]];
			v = a === v ? b : a;
			path.push(v);
		}
		return path;
	};
	const loops = leftover.map((e) => {
		const [a, b] = m.edges[e];
		const pa = toRoot(a), pb = toRoot(b);
		while (pa.length > 1 && pb.length > 1 && pa[pa.length - 2] === pb[pb.length - 2]) (pa.pop(), pb.pop());
		// a … lca … b, then back to a along e
		return [...pa, ...pb.reverse().slice(1), a];
	});
	const dualPath = (from: number, to: number): number[] => {
		const prev = new Int32Array(F + 1).fill(-2);
		prev[from] = -1;
		const queue = [from];
		while (queue.length) {
			const u = queue.shift()!;
			if (u === to) break;
			for (const [v] of dualNbr[u]) if (prev[v] === -2) (prev[v] = u, queue.push(v));
		}
		const path: number[] = [];
		for (let v = to; v >= 0; v = prev[v]) path.unshift(v);
		return path;
	};
	const dualLoops = leftover.flatMap((e) => {
		const [f, g] = m.edgeTris[e];
		if (g === undefined) return [];
		const path = dualPath(g, f); // g … f through the cotree, then back to g across e
		return path.includes(OUT) ? [] : [[...path, g]];
	});
	return { root, tree, cotree, leftover, loops, dualLoops };
}

// --- Drawn forms: crossing cochains of dual paths --------------------------------------

// The edge shared by two faces, with its sign in the first
export function sharedEdge(m: Mesh, f: number, g: number): { edge: number; sign: number } | null {
	for (let k = 0; k < 3; k++) {
		const e = m.triEdges[f][k];
		if (m.edgeTris[e].includes(g)) return { edge: e, sign: m.triSigns[f][k] };
	}
	return null;
}

// A path of faces, each next to the last, crosses a chain of edges. Adding the
// sign of each crossed edge in the face we leave gives a 1-cochain whose d is
// +1 on the first face, −1 on the last and 0 elsewhere: a closed path gives a
// closed 1-form. Its integral along a loop counts signed crossings, the
// intersection number.
export function addCrossings(m: Mesh, w: Float64Array, faces: number[], amount = 1): void {
	for (let i = 0; i + 1 < faces.length; i++) {
		const s = sharedEdge(m, faces[i], faces[i + 1]);
		if (s) w[s.edge] += amount * s.sign;
	}
}

// Shortest face path between two faces, by centroid distance
export function facePath(m: Mesh, from: number, to: number, limit = Infinity): number[] {
	if (from === to) return [from];
	const F = m.tris.length;
	const cen = m.tris.map((_, t) => centroid(m, t));
	const dist = new Map<number, number>([[from, 0]]);
	const prev = new Map<number, number>();
	const open = new Set([from]);
	while (open.size) {
		let u = -1, du = Infinity;
		for (const v of open) if (dist.get(v)! < du) (du = dist.get(v)!, u = v);
		open.delete(u);
		if (u === to) break;
		if (du > limit) return [];
		for (const e of m.triEdges[u])
			for (const v of m.edgeTris[e]) {
				if (v === u) continue;
				const dv = du + norm(sub(cen[u], cen[v]));
				if (dv < (dist.get(v) ?? Infinity)) (dist.set(v, dv), prev.set(v, u), open.add(v));
			}
		if (dist.size > F) break;
	}
	if (!prev.has(to)) return [];
	const path = [to];
	while (path[0] !== from) path.unshift(prev.get(path[0])!);
	return path;
}

// --- From cochains back to fields ------------------------------------------------------

// The Whitney 1-form of a cochain, Σ ω_ab (λ_a dλ_b − λ_b dλ_a), sampled at
// each barycentre, where it is ⅓ Σ ω_ab (∇λ_b − ∇λ_a). It reproduces constant
// fields exactly. Three numbers per face.
export function sharp(m: Mesh, w: ArrayLike<number>): Float64Array {
	const out = new Float64Array(3 * m.tris.length);
	m.tris.forEach(([a, b, c], t) => {
		const pa = m.pos[a], pb = m.pos[b], pc = m.pos[c];
		const n = cross(sub(pb, pa), sub(pc, pa));
		const A2 = norm(n);
		if (A2 < 1e-14) return;
		const nh = scale(n, 1 / A2);
		const ga = scale(cross(nh, sub(pc, pb)), 1 / A2), gb = scale(cross(nh, sub(pa, pc)), 1 / A2), gc = scale(cross(nh, sub(pb, pa)), 1 / A2);
		const [e0, e1, e2] = m.triEdges[t], [s0, s1, s2] = m.triSigns[t];
		const wab = s0 * w[e0], wbc = s1 * w[e1], wca = s2 * w[e2];
		const X = scale(add(add(scale(sub(gb, ga), wab), scale(sub(gc, gb), wbc)), scale(sub(ga, gc), wca)), 1 / 3);
		out.set(X, 3 * t);
	});
	return out;
}

// Face vectors averaged to the vertices, weighted by area
export function vertexField(m: Mesh, X: Float64Array): Float64Array {
	const out = new Float64Array(3 * m.pos.length);
	m.tris.forEach((tr, t) => {
		const A = triArea(m, t);
		for (const v of tr) for (let k = 0; k < 3; k++) out[3 * v + k] += A * X[3 * t + k];
	});
	const wsum = new Float64Array(m.pos.length);
	m.tris.forEach((tr, t) => tr.forEach((v) => (wsum[v] += triArea(m, t))));
	for (let v = 0; v < m.pos.length; v++) for (let k = 0; k < 3; k++) out[3 * v + k] /= wsum[v] || 1;
	return out;
}

// --- Stacks: a closed 1-form as layers -----------------------------------------------

// Needham's picture of a 1-form (Visual Differential Geometry and Forms,
// §32.3.2): a stack of equally spaced surfaces, with ω(v) the signed number
// of layers v pierces. On a surface the layers are the level curves of a
// local potential. Integrate ω along a spanning tree to get one, then in each
// triangle continue it from the first corner along the edges and draw the
// levels that are multiples of step. In a triangle with dω ≠ 0 the lift does
// not close up: layers end there, and dω counts how many. Where the lifts of
// two neighbouring triangles differ by a period that is a multiple of step,
// the layers still join across the edge.
export function stacks(m: Mesh, w: ArrayLike<number>, chooseStep: (range: number) => number): { segs: [V3, V3][]; step: number; ends: number } {
	const V = m.pos.length;
	const nbr: [number, number][][] = m.pos.map(() => []);
	m.edges.forEach(([a, b], e) => (nbr[a].push([b, e]), nbr[b].push([a, e])));
	const pot = new Float64Array(V).fill(NaN);
	pot[0] = 0;
	const queue = [0];
	while (queue.length) {
		const u = queue.shift()!;
		for (const [v, e] of nbr[u])
			if (Number.isNaN(pot[v])) {
				pot[v] = pot[u] + (u < v ? w[e] : -w[e]);
				queue.push(v);
			}
	}
	let lo = Infinity, hi = -Infinity;
	for (const x of pot) (lo = Math.min(lo, x), hi = Math.max(hi, x));
	const step = chooseStep(hi - lo);
	const segs: [V3, V3][] = [];
	let ends = 0;
	let scale = 0;
	for (let e = 0; e < w.length; e++) scale = Math.max(scale, Math.abs(w[e]));
	m.tris.forEach(([a, b, c], t) => {
		const [s0, s1, s2] = m.triSigns[t], [e0, e1, e2] = m.triEdges[t];
		const wab = s0 * w[e0], wbc = s1 * w[e1], wca = s2 * w[e2];
		if (Math.abs(wab + wbc + wca) > 1e-9 * Math.max(scale, 1e-30)) ends++;
		const pa = pot[a], pb = pa + wab, pc = pb + wbc;
		const P = [m.pos[a], m.pos[b], m.pos[c]], val = [pa, pb, pc];
		const k0 = Math.ceil(Math.min(pa, pb, pc) / step), k1 = Math.floor(Math.max(pa, pb, pc) / step);
		for (let k = k0; k <= k1 && k - k0 < 200; k++) {
			const L = k * step + 1e-9 * step;
			const pts: V3[] = [];
			for (let i = 0; i < 3; i++) {
				const j = (i + 1) % 3, x = val[i], y = val[j];
				if ((x - L) * (y - L) < 0) pts.push(add(P[i], scale3(sub(P[j], P[i]), (L - x) / (y - x))));
			}
			if (pts.length === 2) segs.push([pts[0], pts[1]]);
		}
	});
	return { segs, step, ends };
}
const scale3 = scale;

// --- Curvature and index -----------------------------------------------------------------

// The faces around an interior vertex in counter-clockwise order, each written
// [v, a, b]: the next face is the one across the edge (v, b). Null on the boundary.
export function ring(m: Mesh, v: number, incident: number[]): [number, number, number, number][] | null {
	if (!incident.length) return null;
	const rot = (t: number): [number, number, number, number] => {
		const tr = m.tris[t], k = tr.indexOf(v);
		return [t, v, tr[(k + 1) % 3], tr[(k + 2) % 3]];
	};
	const out = [rot(incident[0])];
	for (;;) {
		const [t, , , b] = out[out.length - 1];
		const s = sharedAcross(m, t, v, b);
		if (s < 0) return null;
		if (s === out[0][0]) return out;
		out.push(rot(s));
		if (out.length > incident.length) return null;
	}
}
function sharedAcross(m: Mesh, t: number, v: number, b: number): number {
	for (const e of m.triEdges[t]) {
		const [x, y] = m.edges[e];
		if ((x === v && y === b) || (x === b && y === v)) return m.edgeTris[e].find((u) => u !== t) ?? -1;
	}
	return -1;
}
export function incidentFaces(m: Mesh): number[][] {
	const inc: number[][] = m.pos.map(() => []);
	m.tris.forEach((tr, t) => tr.forEach((v) => inc[v].push(t)));
	return inc;
}

// Angle defect 2π − Σ angles at each interior vertex: the discrete Gaussian
// curvature. On the boundary, π − Σ angles, the turning of the boundary curve.
// Either way the total is 2πχ (discrete Gauss–Bonnet).
export function angleDefects(m: Mesh): { defect: Float64Array; boundary: Uint8Array } {
	const sum = new Float64Array(m.pos.length);
	m.tris.forEach((tr) => {
		for (let k = 0; k < 3; k++) {
			const p = m.pos[tr[k]], u = sub(m.pos[tr[(k + 1) % 3]], p), w = sub(m.pos[tr[(k + 2) % 3]], p);
			sum[tr[k]] += Math.atan2(norm(cross(u, w)), dot(u, w));
		}
	});
	const boundary = new Uint8Array(m.pos.length);
	for (const e of boundaryEdges(m)) for (const v of m.edges[e]) boundary[v] = 1;
	return { defect: Float64Array.from(sum, (s, v) => (boundary[v] ? Math.PI : TAU) - s), boundary };
}

// Poincaré–Hopf for a field with one vector per face. Going once around an
// interior vertex, add up how much the vector turns relative to the edges it
// crosses (each jump taken in (−π, π]); add the angle defect; divide by 2π.
// The result is an integer: the index of the field at that vertex. A jump
// across an edge counts with opposite signs at its two ends, so the indices
// add up to Σ defect / 2π = χ exactly. NaN where the field vanishes nearby.
export function indices(m: Mesh, X: Float64Array, defect: Float64Array, inc = incidentFaces(m), eps = 1e-9): Float64Array {
	const out = new Float64Array(m.pos.length).fill(NaN);
	const angleRel = (t: number, from: V3, edgeTo: V3): number => {
		const x: V3 = [X[3 * t], X[3 * t + 1], X[3 * t + 2]];
		const u = sub(edgeTo, from);
		const [a, b, c] = m.tris[t];
		const n = cross(sub(m.pos[b], m.pos[a]), sub(m.pos[c], m.pos[a]));
		return Math.atan2(dot(n, cross(u, x)) / norm(n), dot(u, x));
	};
	for (let v = 0; v < m.pos.length; v++) {
		const r = ring(m, v, inc[v]);
		if (!r) continue;
		if (r.some(([t]) => Math.hypot(X[3 * t], X[3 * t + 1], X[3 * t + 2]) < eps)) continue;
		const p = m.pos[v];
		let total = 0;
		for (let i = 0; i < r.length; i++) {
			const [t, , , b] = r[i];
			const next = r[(i + 1) % r.length][0];
			total += wrap(angleRel(next, p, m.pos[b]) - angleRel(t, p, m.pos[b]));
		}
		out[v] = Math.round((total + defect[v]) / TAU);
	}
	return out;
}

// The index of a vertex as a critical point of a function on the vertices
// (Banchoff 1967): 1 − ½ (sign changes of f − f(v) around the ring). Maxima
// and minima give 1, saddles −1, monkey saddles −2; the sum is χ.
export function morseIndex(_m: Mesh, f: ArrayLike<number>, v: number, r: [number, number, number, number][]): number {
	const lower = r.map(([, , a]) => (f[a] < f[v] ? 1 : 0));
	let changes = 0;
	for (let i = 0; i < lower.length; i++) if (lower[i] !== lower[(i + 1) % lower.length]) changes++;
	return 1 - changes / 2;
}

// --- Regions and their boundaries -----------------------------------------------------

export interface Stokes {
	faces: number[];
	boundary: { edge: number; sign: number }[]; // oriented by the region
	interior: number; // Σ_faces dα
	circulation: number; // Σ_boundary sign·α
	flux: number; // ∫∫ curl A · n dS by quadrature (NaN for drawn forms)
}

export function region(m: Mesh, centre: V3, radius: number): number[] {
	const out: number[] = [];
	m.tris.forEach((_, t) => {
		if (norm(sub(centroid(m, t), centre)) < radius) out.push(t);
	});
	return out;
}

export function stokes(m: Mesh, f: OneForm | null, alpha: ArrayLike<number>, dalpha: ArrayLike<number>, faces: number[]): Stokes {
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
		flux: f ? faces.reduce((s, t) => s + fluxQuad(m, f, t), 0) : NaN,
	};
}

// Circulation of α along a closed vertex loop
export function loopIntegral(m: Mesh, alpha: ArrayLike<number>, verts: number[]): number {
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
		const l = norm(sub(m.pos[a], m.pos[b]));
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

// --- The torus of revolution and its conformal shape -----------------------------------

// The torus with radii R > r is conformal to a flat rectangular torus: with
// dw = r dv / (R + r cos v) the metric is (R + r cos v)²(du² + dw²), u and w
// have periods 2π and 2πr/√(R² − r²). The harmonic 1-form with period 1
// around the hole and 0 through it is du/2π, with energy r/√(R² − r²); the
// other one has the reciprocal energy.
export const torusModulus = (R: number, r: number): number => r / Math.sqrt(R * R - r * r);

// The closed cochains du/2π and dv/2π on the torus mesh: wrapped angle differences
export function torusAngles(m: Mesh, R: number): [Float64Array, Float64Array] {
	const u = m.pos.map(([x, y]) => Math.atan2(y, x));
	const v = m.pos.map(([x, y, z]) => Math.atan2(z, Math.hypot(x, y) - R));
	return [
		Float64Array.from(m.edges, ([a, b]) => wrap(u[b] - u[a]) / TAU),
		Float64Array.from(m.edges, ([a, b]) => wrap(v[b] - v[a]) / TAU),
	];
}

// Energies of the harmonic representatives of du/2π and dv/2π, and their inner product
export function torusEnergies(n: number, R: number, r: number, kind: StarKind): { eu: number; ev: number; cross: number; negative: number } {
	const m = orient(torus(n, R, r));
	const s = stars(m, kind);
	const [wu, wv] = torusAngles(m, R);
	const hu = harmonicOfClosed(m, s, wu), hv = harmonicOfClosed(m, s, wv);
	return { eu: inner1(s, hu, hu), ev: inner1(s, hv, hv), cross: inner1(s, hu, hv), negative: s.negative };
}
