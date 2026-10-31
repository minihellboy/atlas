// Discrete exterior calculus on tetrahedral meshes of 3-dimensional regions
// (no three.js, so the tests can compile it alone). The whole de Rham chain
//
//   0-forms --d₀ = grad--> 1-forms --d₁ = curl--> 2-forms --d₂ = div--> 3-forms
//
// becomes a chain of integer matrices acting on numbers attached to vertices,
// oriented edges, oriented triangles and oriented tetrahedra.
//
// Meshes. The cube [−1, 1]³ is cut into n³ lattice cubes, and each cube into
// the six tetrahedra of the Kuhn (Freudenthal) subdivision: for a permutation
// σ of the axes, the path 0 → e_σ1 → e_σ1 + e_σ2 → (1, 1, 1). Every simplex of
// this complex is a base vertex v plus a chain of subsets ∅ ⊂ S₁ ⊂ S₂ ⊂ … of
// the axes, with vertices v + 1_{S_i}. We store every simplex in that order
// (the lattice order), so every edge points in a positive direction, and we
// key it by (base vertex, the masks S_i). Taking indices mod n gives the
// 3-torus T³ with the same code; deleting a column of cubes gives a cube with
// a tunnel, a solid torus up to homotopy.
//
// Exactness. Incidences are integers, ranks are computed over ℚ by
// fraction-free elimination in BigInt, and polynomial fields are sampled to
// cochains by quadrature rules with rational nodes and weights that are exact
// for the degrees we use. Then the discrete Stokes theorems are identities
// between rationals, and so is the statement that sampling commutes with d
// (d R ω = R dω), which is Stokes' theorem on every simplex at once.
//
// Metric. Harmonic forms need an inner product. We use the diagonal Hodge star
// of the barycentric dual. The circumcentric dual is degenerate here: every
// Kuhn tetrahedron is an orthoscheme whose circumcentre is the midpoint of its
// long diagonal, so the six tetrahedra of a cube share one circumcentre (the
// cube's centre) and the circumcentric dual collapses to the cubical grid,
// giving zero ⋆ entries on diagonal edges and interior faces. See circumDegeneracy.

export type V3 = [number, number, number];
export type I3 = [number, number, number];
export type MeshKind = 'cube' | 'torus' | 'tunnel';
export type Deg = 0 | 1 | 2 | 3;

// --- Rationals ------------------------------------------------------------------------

export interface Q {
	n: bigint;
	d: bigint;
}
const babs = (a: bigint): bigint => (a < 0n ? -a : a);
function bgcd(a: bigint, b: bigint): bigint {
	a = babs(a);
	b = babs(b);
	while (b) [a, b] = [b, a % b];
	return a;
}
export function q(n: bigint | number, d: bigint | number = 1n): Q {
	let N = BigInt(n), D = BigInt(d);
	if (D === 0n) throw new Error('division by zero');
	if (D < 0n) (N = -N, D = -D);
	const g = bgcd(N, D) || 1n;
	return { n: N / g, d: D / g };
}
export const Q0: Q = { n: 0n, d: 1n };
export const Q1: Q = { n: 1n, d: 1n };
export const qadd = (a: Q, b: Q): Q => (a.d === b.d ? q(a.n + b.n, a.d) : q(a.n * b.d + b.n * a.d, a.d * b.d));
export const qsub = (a: Q, b: Q): Q => qadd(a, qneg(b));
export const qneg = (a: Q): Q => ({ n: -a.n, d: a.d });
export const qmul = (a: Q, b: Q): Q => (a.n === 0n || b.n === 0n ? Q0 : q(a.n * b.n, a.d * b.d));
export const qdiv = (a: Q, b: Q): Q => q(a.n * b.d, a.d * b.n);
export const qscale = (a: Q, k: number): Q => (k === 1 ? a : k === -1 ? qneg(a) : q(a.n * BigInt(k), a.d));
export const qeq = (a: Q, b: Q): boolean => a.n === b.n && a.d === b.d;
export const qzero = (a: Q): boolean => a.n === 0n;
export const qnum = (a: Q): number => Number(a.n) / Number(a.d);
export const qstr = (a: Q): string => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`).replace('-', '−');
export const qsum = (xs: Q[]): Q => xs.reduce(qadd, Q0);

// --- Polynomials in x, y, z with rational coefficients --------------------------------

// Key a + 16b + 256c for x^a y^b z^c
export type Poly = Map<number, Q>;
export type VPoly = [Poly, Poly, Poly];
const pkey = (a: number, b: number, c: number): number => a + 16 * b + 256 * c;
const pexp = (k: number): I3 => [k & 15, (k >> 4) & 15, (k >> 8) & 15];

function pclean(p: Poly): Poly {
	for (const [k, c] of p) if (qzero(c)) p.delete(k);
	return p;
}
export const P = {
	c: (v: number | Q, d = 1): Poly => {
		const x = typeof v === 'number' ? q(v, d) : v;
		return pclean(new Map([[0, x]]));
	},
	v: (axis: number): Poly => new Map([[pkey(axis === 0 ? 1 : 0, axis === 1 ? 1 : 0, axis === 2 ? 1 : 0), Q1]]),
	add: (...ps: Poly[]): Poly => {
		const r: Poly = new Map();
		for (const p of ps) for (const [k, c] of p) r.set(k, qadd(r.get(k) ?? Q0, c));
		return pclean(r);
	},
	scale: (p: Poly, s: number | Q, d = 1): Poly => {
		const f = typeof s === 'number' ? q(s, d) : s;
		return pclean(new Map([...p].map(([k, c]) => [k, qmul(c, f)])));
	},
	mul: (a: Poly, b: Poly): Poly => {
		const r: Poly = new Map();
		for (const [ka, ca] of a)
			for (const [kb, cb] of b) {
				const ea = pexp(ka), eb = pexp(kb);
				const k = pkey(ea[0] + eb[0], ea[1] + eb[1], ea[2] + eb[2]);
				r.set(k, qadd(r.get(k) ?? Q0, qmul(ca, cb)));
			}
		return pclean(r);
	},
	deriv: (p: Poly, axis: number): Poly => {
		const r: Poly = new Map();
		for (const [k, c] of p) {
			const e = pexp(k);
			if (!e[axis]) continue;
			const m = e[axis];
			e[axis]--;
			r.set(pkey(...e), qmul(c, q(m)));
		}
		return pclean(r);
	},
	degree: (p: Poly): number => Math.max(0, ...[...p.keys()].map((k) => pexp(k).reduce((s, x) => s + x, 0))),
};
export const pzero = (p: Poly): boolean => p.size === 0;
export function peval(p: Poly, x: [Q, Q, Q]): Q {
	let s = Q0;
	for (const [k, c] of p) {
		const e = pexp(k);
		let t = c;
		for (let a = 0; a < 3; a++) for (let i = 0; i < e[a]; i++) t = qmul(t, x[a]);
		s = qadd(s, t);
	}
	return s;
}
export function pevalF(p: Poly, x: V3): number {
	let s = 0;
	for (const [k, c] of p) {
		const e = pexp(k);
		s += qnum(c) * x[0] ** e[0] * x[1] ** e[1] * x[2] ** e[2];
	}
	return s;
}
export const grad = (f: Poly): VPoly => [P.deriv(f, 0), P.deriv(f, 1), P.deriv(f, 2)];
// curl (A, B, C) = (C_y − B_z, A_z − C_x, B_x − A_y)
export const curl = ([A, B, C]: VPoly): VPoly => [
	P.add(P.deriv(C, 1), P.scale(P.deriv(B, 2), -1)),
	P.add(P.deriv(A, 2), P.scale(P.deriv(C, 0), -1)),
	P.add(P.deriv(B, 0), P.scale(P.deriv(A, 1), -1)),
];
export const div = ([A, B, C]: VPoly): Poly => P.add(P.deriv(A, 0), P.deriv(B, 1), P.deriv(C, 2));

// --- The complex ----------------------------------------------------------------------

export interface Edge {
	v: [number, number]; // tail → head, in lattice order
	w: [I3, I3]; // unwrapped lattice corners
}
export interface Face {
	v: [number, number, number];
	w: [I3, I3, I3];
	e: [number, number, number]; // edges (1 2), (0 2), (0 1); incidence signs +1, −1, +1
}
export interface Tet {
	v: [number, number, number, number];
	w: [I3, I3, I3, I3];
	f: [number, number, number, number]; // face opposite vertex i; incidence sign (−1)^i
	e: [number, number, number, number, number, number]; // edges 01 02 03 12 13 23
	o: number; // +1 if (w0, w1, w2, w3) is positively oriented in ℝ³
}
export interface Complex {
	kind: MeshKind;
	name: string;
	n: number;
	periodic: boolean;
	verts: I3[]; // lattice coordinates (in [0, n) on T³)
	edges: Edge[];
	faces: Face[];
	tets: Tet[];
	faceTets: number[][]; // 1 on the boundary, 2 inside
	edgeFaces: number[][];
	hole?: [number, number]; // the tunnel is the column of cubes [a, b]² × [0, n]
}

export const PERMS: I3[] = [
	[0, 1, 2],
	[0, 2, 1],
	[1, 0, 2],
	[1, 2, 0],
	[2, 0, 1],
	[2, 1, 0],
];
export const PERM_SIGN = [1, -1, -1, 1, 1, -1];
const maskOf = (a: I3, b: I3): number => (b[0] - a[0]) | ((b[1] - a[1]) << 1) | ((b[2] - a[2]) << 2);

export function tunnelHole(n: number): [number, number] {
	const a = Math.floor(n / 3);
	return [a, n - a];
}

export function build(kind: MeshKind, n: number): Complex {
	const periodic = kind === 'torus';
	if (kind === 'tunnel' && n < 3) throw new Error('the tunnel needs n ≥ 3');
	const hole = kind === 'tunnel' ? tunnelHole(n) : undefined;
	const wrap = (i: number): number => (periodic ? ((i % n) + n) % n : i);
	const vIndex = new Map<number, number>();
	const verts: I3[] = [];
	const vid = (w: I3): number => {
		const x = wrap(w[0]), y = wrap(w[1]), z = wrap(w[2]);
		const k = (x * 1024 + y) * 1024 + z;
		let i = vIndex.get(k);
		if (i === undefined) {
			i = verts.length;
			vIndex.set(k, i);
			verts.push([x, y, z]);
		}
		return i;
	};
	const eIndex = new Map<number, number>(), fIndex = new Map<number, number>();
	const edges: Edge[] = [], faces: Face[] = [], tets: Tet[] = [];
	const edgeOf = (a: I3, b: I3): number => {
		const va = vid(a), k = va * 8 + maskOf(a, b);
		let e = eIndex.get(k);
		if (e === undefined) {
			e = edges.length;
			eIndex.set(k, e);
			edges.push({ v: [va, vid(b)], w: [a, b] });
		}
		return e;
	};
	const faceOf = (a: I3, b: I3, c: I3): number => {
		const va = vid(a), k = va * 64 + maskOf(a, b) * 8 + maskOf(a, c);
		let f = fIndex.get(k);
		if (f === undefined) {
			f = faces.length;
			fIndex.set(k, f);
			faces.push({ v: [va, vid(b), vid(c)], w: [a, b, c], e: [edgeOf(b, c), edgeOf(a, c), edgeOf(a, b)] });
		}
		return f;
	};
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++)
			for (let k = 0; k < n; k++) {
				if (hole && i >= hole[0] && i < hole[1] && j >= hole[0] && j < hole[1]) continue;
				PERMS.forEach((p, s) => {
					const w: I3[] = [[i, j, k]];
					for (const ax of p) {
						const nx: I3 = [...w[w.length - 1]] as I3;
						nx[ax]++;
						w.push(nx);
					}
					const [w0, w1, w2, w3] = w;
					tets.push({
						v: [vid(w0), vid(w1), vid(w2), vid(w3)],
						w: [w0, w1, w2, w3],
						f: [faceOf(w1, w2, w3), faceOf(w0, w2, w3), faceOf(w0, w1, w3), faceOf(w0, w1, w2)],
						e: [edgeOf(w0, w1), edgeOf(w0, w2), edgeOf(w0, w3), edgeOf(w1, w2), edgeOf(w1, w3), edgeOf(w2, w3)],
						o: PERM_SIGN[s],
					});
				});
			}
	const faceTets: number[][] = faces.map(() => []);
	tets.forEach((t, ti) => t.f.forEach((f) => faceTets[f].push(ti)));
	const edgeFaces: number[][] = edges.map(() => []);
	faces.forEach((f, fi) => f.e.forEach((e) => edgeFaces[e].push(fi)));
	const name = kind === 'cube' ? 'cube' : kind === 'torus' ? '3-torus T³' : 'cube with a tunnel';
	return { kind, name, n, periodic, verts, edges, faces, tets, faceTets, edgeFaces, hole };
}

export const counts = (c: Complex): [number, number, number, number] => [c.verts.length, c.edges.length, c.faces.length, c.tets.length];
export const euler = (c: Complex): number => c.verts.length - c.edges.length + c.faces.length - c.tets.length;

// --- Incidence matrices ---------------------------------------------------------------

export interface Sparse {
	rows: number;
	cols: number;
	idx: number[][]; // column indices of each row
	val: number[][]; // integer entries
}
export const F_SIGNS = [1, -1, 1]; // ∂[u0 u1 u2] = [u1 u2] − [u0 u2] + [u0 u1]
export const T_SIGNS = [1, -1, 1, -1]; // ∂[w0 w1 w2 w3] = Σ (−1)^i (face without w_i)

export function incidence(c: Complex, k: 0 | 1 | 2): Sparse {
	if (k === 0)
		return { rows: c.edges.length, cols: c.verts.length, idx: c.edges.map((e) => [e.v[0], e.v[1]]), val: c.edges.map(() => [-1, 1]) };
	if (k === 1) return { rows: c.faces.length, cols: c.edges.length, idx: c.faces.map((f) => [...f.e]), val: c.faces.map(() => F_SIGNS) };
	return { rows: c.tets.length, cols: c.faces.length, idx: c.tets.map((t) => [...t.f]), val: c.tets.map(() => T_SIGNS) };
}

// The product d_{k+1} d_k, row by row, in integers: true iff every entry is 0
export function ddZero(c: Complex, k: 0 | 1): boolean {
	const A = incidence(c, (k + 1) as 1 | 2), B = incidence(c, k);
	for (let r = 0; r < A.rows; r++) {
		const acc = new Map<number, number>();
		A.idx[r].forEach((j, a) => B.idx[j].forEach((col, b) => acc.set(col, (acc.get(col) ?? 0) + A.val[r][a] * B.val[j][b])));
		for (const x of acc.values()) if (x !== 0) return false;
	}
	return true;
}

// Rank over ℚ. Rows are reduced one at a time against earlier pivot rows
// (keyed by their last column) with integer row operations
// r ← p_c·r − r_c·p, after which r is divided by the gcd of its entries.
// Nothing is ever rounded, and scaling a row by a nonzero integer does not
// change the rank, so the result is the rank over ℚ.
export function rankQ(A: Sparse): number {
	const pivots = new Map<number, { idx: number[]; val: bigint[] }>();
	let rank = 0;
	for (let r = 0; r < A.rows; r++) {
		// Merge repeated columns (on T³ with n ≤ 2 an edge may have both ends at one vertex)
		const merged = new Map<number, number>();
		A.idx[r].forEach((j, a) => merged.set(j, (merged.get(j) ?? 0) + A.val[r][a]));
		const entries = [...merged].filter(([, v]) => v !== 0).sort((a, b) => a[0] - b[0]);
		let idx = entries.map(([j]) => j);
		let val = entries.map(([, v]) => BigInt(v));
		while (idx.length) {
			const lead = idx[idx.length - 1];
			const p = pivots.get(lead);
			if (!p) {
				pivots.set(lead, { idx, val });
				rank++;
				break;
			}
			const a = p.val[p.val.length - 1], b = val[val.length - 1];
			const ni: number[] = [], nv: bigint[] = [];
			let i = 0, j = 0;
			while (i < idx.length || j < p.idx.length) {
				const ci = i < idx.length ? idx[i] : Infinity, cj = j < p.idx.length ? p.idx[j] : Infinity;
				let x: bigint;
				let col: number;
				if (ci === cj) (x = a * val[i] - b * p.val[j], col = ci, i++, j++);
				else if (ci < cj) (x = a * val[i], col = ci, i++);
				else (x = -b * p.val[j], col = cj, j++);
				if (x !== 0n) (ni.push(col), nv.push(x));
			}
			let g = 0n;
			for (const x of nv) g = bgcd(g, x);
			if (g > 1n) for (let t = 0; t < nv.length; t++) nv[t] /= g;
			idx = ni;
			val = nv;
		}
	}
	return rank;
}

export interface Homology {
	ranks: [number, number, number]; // rank d₀, d₁, d₂
	betti: [number, number, number, number];
}
export function homology(c: Complex): Homology {
	const r = [0, 1, 2].map((k) => rankQ(incidence(c, k as 0 | 1 | 2))) as [number, number, number];
	const [V, E, F, T] = counts(c);
	return { ranks: r, betti: [V - r[0], E - r[0] - r[1], F - r[1] - r[2], T - r[2]] };
}

// --- Cochains -------------------------------------------------------------------------

export interface Cochain {
	deg: Deg;
	x: Float64Array;
	q?: Q[]; // exact values, when the cochain was computed exactly
}
export const size = (c: Complex, k: Deg): number => counts(c)[k];
export const fromQ = (deg: Deg, v: Q[]): Cochain => ({ deg, q: v, x: Float64Array.from(v, qnum) });

// d_k: k-cochains → (k+1)-cochains, exactly when the input is exact
export function d(c: Complex, w: Cochain): Cochain {
	if (w.deg === 3) throw new Error('d of a 3-form is zero: there are no 4-simplices');
	const A = incidence(c, w.deg as 0 | 1 | 2);
	const deg = (w.deg + 1) as Deg;
	if (w.q) {
		const v = w.q;
		return fromQ(deg, A.idx.map((row, r) => row.reduce((s, j, a) => qadd(s, qscale(v[j], A.val[r][a])), Q0)));
	}
	const x = new Float64Array(A.rows);
	for (let r = 0; r < A.rows; r++) for (let a = 0; a < A.idx[r].length; a++) x[r] += A.val[r][a] * w.x[A.idx[r][a]];
	return { deg, x };
}
// The transpose d_kᵀ in floating point
export function dT(c: Complex, k: 0 | 1 | 2, y: Float64Array): Float64Array {
	const A = incidence(c, k);
	const x = new Float64Array(A.cols);
	for (let r = 0; r < A.rows; r++) for (let a = 0; a < A.idx[r].length; a++) x[A.idx[r][a]] += A.val[r][a] * y[r];
	return x;
}

// --- Geometry (normalised coordinates: lattice i ↦ 2i/n − 1, so the box is [−1, 1]³) ---

export const coordQ = (c: Complex, w: I3): [Q, Q, Q] => [q(2 * w[0] - c.n, c.n), q(2 * w[1] - c.n, c.n), q(2 * w[2] - c.n, c.n)];
export const coord = (c: Complex, w: I3): V3 => [(2 * w[0]) / c.n - 1, (2 * w[1]) / c.n - 1, (2 * w[2]) / c.n - 1];
const subQ = (a: Q[], b: Q[]): [Q, Q, Q] => [qsub(a[0], b[0]), qsub(a[1], b[1]), qsub(a[2], b[2])];
const dotQ = (a: Q[], b: Q[]): Q => qadd(qadd(qmul(a[0], b[0]), qmul(a[1], b[1])), qmul(a[2], b[2]));
const crossQ = (a: Q[], b: Q[]): [Q, Q, Q] => [
	qsub(qmul(a[1], b[2]), qmul(a[2], b[1])),
	qsub(qmul(a[2], b[0]), qmul(a[0], b[2])),
	qsub(qmul(a[0], b[1]), qmul(a[1], b[0])),
];
const lerpQ = (pts: Q[][], ws: Q[]): [Q, Q, Q] =>
	[0, 1, 2].map((a) => pts.reduce((s, p, i) => qadd(s, qmul(ws[i], p[a])), Q0)) as [Q, Q, Q];
const evalV = (F: VPoly, x: [Q, Q, Q]): [Q, Q, Q] => [peval(F[0], x), peval(F[1], x), peval(F[2], x)];

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const centroid = (pts: V3[]): V3 => scale(pts.reduce(add, [0, 0, 0] as V3), 1 / pts.length);

export const edgePts = (c: Complex, e: number): V3[] => c.edges[e].w.map((w) => coord(c, w));
export const facePts = (c: Complex, f: number): V3[] => c.faces[f].w.map((w) => coord(c, w));
export const tetPts = (c: Complex, t: number): V3[] => c.tets[t].w.map((w) => coord(c, w));
// Oriented area vector ½ (b − a) × (c − a) of a face, in its stored orientation
export const areaVec = (c: Complex, f: number): V3 => {
	const [a, b, cc] = facePts(c, f);
	return scale(cross(sub(b, a), sub(cc, a)), 0.5);
};
export const tetVolume = (c: Complex): number => 8 / (6 * c.n ** 3); // every Kuhn tet has volume (2/n)³/6

// --- de Rham maps: integrate a smooth form over every simplex -------------------------

// Rational quadrature rules, each exact for polynomials up to the stated degree
const SIMPSON = { pts: [q(0), q(1, 2), q(1)], w: [q(1, 6), q(2, 3), q(1, 6)] }; // segment, degree 3
// Triangle, degree 3: vertices 3/60, edge midpoints 8/60, centroid 27/60 (exactness is tested monomial by monomial)
const TRI3: { bary: Q[]; w: Q }[] = [
	...[0, 1, 2].map((i) => ({ bary: [0, 1, 2].map((j) => (j === i ? Q1 : Q0)), w: q(3, 60) })),
	...[[0, 1], [1, 2], [0, 2]].map(([i, j]) => ({ bary: [0, 1, 2].map((k) => (k === i || k === j ? q(1, 2) : Q0)), w: q(8, 60) })),
	{ bary: [q(1, 3), q(1, 3), q(1, 3)], w: q(27, 60) },
];
// Tetrahedron, degree 2: vertices −1/20, edge midpoints 1/5
const TET2: { bary: Q[]; w: Q }[] = [
	...[0, 1, 2, 3].map((i) => ({ bary: [0, 1, 2, 3].map((j) => (j === i ? Q1 : Q0)), w: q(-1, 20) })),
	...[[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([i, j]) => ({ bary: [0, 1, 2, 3].map((k) => (k === i || k === j ? q(1, 2) : Q0)), w: q(1, 5) })),
];
export const QUAD_DEGREE = { edge: 3, face: 3, tet: 2 };

// R₀ f: values at vertices
export const R0 = (c: Complex, f: Poly): Cochain => fromQ(0, c.verts.map((w) => peval(f, coordQ(c, w))));
// R₁ A: ∫_e A·dx along every edge (Simpson)
export function R1(c: Complex, A: VPoly): Cochain {
	return fromQ(
		1,
		c.edges.map((e) => {
			const a = coordQ(c, e.w[0]), b = coordQ(c, e.w[1]), dv = subQ(b, a);
			return SIMPSON.pts.reduce((s, t, i) => qadd(s, qmul(SIMPSON.w[i], dotQ(evalV(A, lerpQ([a, b], [qsub(Q1, t), t])), dv))), Q0);
		}),
	);
}
// R₂ F: ∫_f F·n dS through every face, n by the face's orientation
export function R2(c: Complex, F: VPoly): Cochain {
	return fromQ(
		2,
		c.faces.map((f) => {
			const p = f.w.map((w) => coordQ(c, w));
			const area = crossQ(subQ(p[1], p[0]), subQ(p[2], p[0])).map((x) => qmul(x, q(1, 2)));
			return TRI3.reduce((s, r) => qadd(s, qmul(r.w, dotQ(evalV(F, lerpQ(p, r.bary)), area))), Q0);
		}),
	);
}
// R₃ ρ: ∫_T ρ dV over every tetrahedron, signed by its orientation
export function R3(c: Complex, rho: Poly): Cochain {
	return fromQ(
		3,
		c.tets.map((t) => {
			const p = t.w.map((w) => coordQ(c, w));
			const vol = qmul(dotQ(subQ(p[1], p[0]), crossQ(subQ(p[2], p[0]), subQ(p[3], p[0]))), q(1, 6));
			return qmul(vol, TET2.reduce((s, r) => qadd(s, qmul(r.w, peval(rho, lerpQ(p, r.bary)))), Q0));
		}),
	);
}

// --- Field sources ----------------------------------------------------------------------

// s(t) = t − t³ vanishes at t = ±1, so fields built from it are periodic on [−1, 1]³
const X = P.v(0), Y = P.v(1), Z = P.v(2);
const sP = (t: Poly): Poly => P.add(t, P.scale(P.mul(t, P.mul(t, t)), -1));
const oneMinusSq = (t: Poly): Poly => P.add(P.c(1), P.scale(P.mul(t, t), -1));

export const POLYS = {
	bump: P.add(P.mul(oneMinusSq(X), oneMinusSq(X)), P.mul(oneMinusSq(Y), oneMinusSq(Z))), // (1 − x²)² + (1 − y²)(1 − z²)
	saddle: P.add(P.mul(X, X), P.scale(P.mul(Y, Y), -1), P.scale(Z, 1, 2)), // x² − y² + z/2
	rotation: [P.scale(sP(Y), -1), sP(X), P.c(0)] as VPoly, // (−s(y), s(x), 0)
	constZ: [P.c(0), P.c(0), P.c(1)] as VPoly,
	source: [sP(X), sP(Y), sP(Z)] as VPoly, // (s(x), s(y), s(z))
};

export interface Source {
	id: string;
	deg: Deg;
	name: string; // HTML
	note: string; // one line on what to look for
	meshes: MeshKind[];
	poly?: Poly | VPoly; // the smooth form, if polynomial (then sampling is exact)
	dpoly?: Poly | VPoly; // its exterior derivative, computed symbolically
	sample: (c: Complex) => Cochain;
	exact: boolean;
}

const ALL: MeshKind[] = ['cube', 'torus', 'tunnel'];
const BOX: MeshKind[] = ['cube', 'tunnel'];

// Monopole at a generic point inside a tetrahedron near the centre (lattice offsets 0.31, 0.17, 0.43)
export const monopoleAt = (c: Complex): V3 => [
	(2 * (Math.floor(c.n / 2) + 0.31)) / c.n - 1,
	(2 * (Math.floor(c.n / 2) + 0.17)) / c.n - 1,
	(2 * (Math.floor(c.n / 2) + 0.43)) / c.n - 1,
];
// Solid angle subtended at the origin by the triangle (a, b, c), signed by (b − a) × (c − a)
// pointing away from the origin (Van Oosterom–Strackee 1983)
export function solidAngle(a: V3, b: V3, cc: V3): number {
	const la = norm(a), lb = norm(b), lc = norm(cc);
	return 2 * Math.atan2(dot(a, cross(b, cc)), la * lb * lc + dot(a, b) * lc + dot(a, cc) * lb + dot(b, cc) * la);
}
// Flux of B = r̂/r² (total 4π) through each face: the solid angle, in closed form
export function monopoleFlux(c: Complex): Cochain {
	const m = monopoleAt(c);
	return { deg: 2, x: Float64Array.from(c.faces, (_, f) => solidAngle(...(facePts(c, f).map((p) => sub(p, m)) as [V3, V3, V3]))) };
}
// The Dirac potential A = (1 − cos θ) dφ about the monopole, singular on the
// string θ = π (straight down). Along a straight edge a → b it integrates to
// the area of the spherical triangle (north pole, â, b̂), since A is the
// pull-back of a 1-form on the sphere whose d is the area form, and A
// vanishes along meridians.
export function diracPotential(c: Complex): Cochain {
	const m = monopoleAt(c);
	const N: V3 = [0, 0, 1];
	const unit = (p: V3): V3 => scale(p, 1 / norm(p));
	return { deg: 1, x: Float64Array.from(c.edges, (_, e) => {
		const [a, b] = edgePts(c, e).map((p) => unit(sub(p, m)));
		return solidAngle(N, a, b);
	}) };
}
// Faces crossed by the Dirac string, with the sign of the crossing against the face orientation
export function diracStringFaces(c: Complex): { face: number; sign: number }[] {
	const m = monopoleAt(c);
	const out: { face: number; sign: number }[] = [];
	c.faces.forEach((_, f) => {
		const [a, b, cc] = facePts(c, f);
		const nrm = cross(sub(b, a), sub(cc, a));
		if (Math.abs(nrm[2]) < 1e-12) return;
		// Intersect the vertical line through m with the face plane
		const t = dot(nrm, sub(a, m)) / nrm[2];
		const z = m[2] + t;
		if (z >= m[2]) return;
		const p: V3 = [m[0], m[1], z];
		const s1 = dot(cross(sub(b, a), sub(p, a)), nrm), s2 = dot(cross(sub(cc, b), sub(p, b)), nrm), s3 = dot(cross(sub(a, cc), sub(p, cc)), nrm);
		if ((s1 > 0 && s2 > 0 && s3 > 0) || (s1 < 0 && s2 < 0 && s3 < 0)) out.push({ face: f, sign: Math.sign(nrm[2]) });
	});
	return out;
}

// An integer 1-cocycle on the tunnel: +1 on each edge that crosses the
// half-plane {y = a + ½, x > a + ½} from the tunnel to the outer wall. It is
// closed because a triangle meets that half-plane in an even number of
// crossings with opposite signs, unless it meets the half-plane's edge,
// which runs inside the tunnel. Its period around the tunnel is 1.
export function tunnelCut(c: Complex): Cochain {
	const a = c.hole![0];
	return fromQ(1, c.edges.map((e) => {
		const [p, r] = e.w;
		return r[1] - p[1] === 1 && p[1] === a && p[0] >= a + 1 ? Q1 : Q0;
	}));
}

export const SOURCES: Source[] = [
	{
		id: 'bump', deg: 0, name: 'f = (1 − x²)² + (1 − y²)(1 − z²)', meshes: ALL, exact: true,
		poly: POLYS.bump, dpoly: grad(POLYS.bump), sample: (c) => R0(c, POLYS.bump),
		note: 'a periodic bump: apply d to get its gradient as edge differences',
	},
	{
		id: 'saddle', deg: 0, name: 'f = x² − y² + z/2', meshes: BOX, exact: true,
		poly: POLYS.saddle, dpoly: grad(POLYS.saddle), sample: (c) => R0(c, POLYS.saddle),
		note: 'a saddle; not periodic, so not offered on T³',
	},
	{
		id: 'grad', deg: 1, name: 'α = df, f = the bump', meshes: ALL, exact: true,
		poly: grad(POLYS.bump), dpoly: curl(grad(POLYS.bump)), sample: (c) => R1(c, grad(POLYS.bump)),
		note: 'a gradient: its curl d₁α vanishes on every face, exactly',
	},
	{
		id: 'rotation', deg: 1, name: 'A = −s(y) dx + s(x) dy, s(t) = t − t³', meshes: ALL, exact: true,
		poly: POLYS.rotation, dpoly: curl(POLYS.rotation), sample: (c) => R1(c, POLYS.rotation),
		note: 'a swirl about the z-axis: curl A = (0, 0, 2 − 3x² − 3y²)',
	},
	{
		id: 'dz', deg: 1, name: 'dz (constant field ẑ)', meshes: ALL, exact: true,
		poly: POLYS.constZ, dpoly: curl(POLYS.constZ), sample: (c) => R1(c, POLYS.constZ),
		note: 'closed everywhere; exact (= d of z) on the cube, but not on T³, where z is not a function',
	},
	{
		id: 'cut', deg: 1, name: 'cut cocycle around the tunnel', meshes: ['tunnel'], exact: true,
		sample: tunnelCut,
		note: '1 on edges crossing a half-plane from the tunnel to the wall: closed, period 1 around the tunnel',
	},
	{
		id: 'dirac', deg: 1, name: 'Dirac potential A = (1 − cos θ) dφ', meshes: ['cube'], exact: false,
		sample: diracPotential,
		note: 'singular on the string below the monopole; closed-form edge integrals (spherical triangle areas)',
	},
	{
		id: 'curlrot', deg: 2, name: 'B = curl A = (2 − 3x² − 3y²) dx∧dy', meshes: ALL, exact: true,
		poly: curl(POLYS.rotation), dpoly: div(curl(POLYS.rotation)), sample: (c) => R2(c, curl(POLYS.rotation)),
		note: 'sampled directly as fluxes; equals d₁ of the sampled rotation A, exactly',
	},
	{
		id: 'source', deg: 2, name: 'F = (s(x), s(y), s(z)) as a flux 2-form', meshes: ALL, exact: true,
		poly: POLYS.source, dpoly: div(POLYS.source), sample: (c) => R2(c, POLYS.source),
		note: 'div F = 3 − 3(x² + y² + z²): a source in the middle, sinks in the corners',
	},
	{
		id: 'dxdy', deg: 2, name: 'dx∧dy (constant flux upwards)', meshes: ALL, exact: true,
		poly: POLYS.constZ, dpoly: div(POLYS.constZ), sample: (c) => R2(c, POLYS.constZ),
		note: 'closed; on T³ its flux through a horizontal 2-torus is 4, so it is not exact there',
	},
	{
		id: 'monopole', deg: 2, name: 'monopole B = r̂/r²', meshes: ['cube'], exact: false,
		sample: monopoleFlux,
		note: 'face fluxes are solid angles: d₂B is 4π in the one tetrahedron holding the charge, 0 elsewhere',
	},
	{
		id: 'density', deg: 3, name: 'ρ = 3 − 3(x² + y² + z²)', meshes: ALL, exact: true,
		poly: div(POLYS.source), sample: (c) => R3(c, div(POLYS.source)),
		note: 'a density: integrated over every tetrahedron, exactly. It equals d₂ of the sampled source F',
	},
];

// d R ω = R dω, exactly: Stokes' theorem on every simplex at once
export function commutes(c: Complex, s: Source): boolean | undefined {
	if (!s.poly || !s.dpoly || s.deg === 3) return undefined;
	const lhs = d(c, s.sample(c));
	const rhs = s.deg === 0 ? R1(c, s.dpoly as VPoly) : s.deg === 1 ? R2(c, s.dpoly as VPoly) : R3(c, s.dpoly as Poly);
	return lhs.q!.every((x, i) => qeq(x, rhs.q![i]));
}

// --- The three discrete Stokes theorems -----------------------------------------------

export interface Num {
	x: number;
	q?: Q;
}
function signedSum(w: Cochain, terms: { i: number; s: number }[]): Num {
	let x = 0;
	for (const { i, s } of terms) x += s * w.x[i];
	return w.q ? { x: qnum(qsum(terms.map(({ i, s }) => qscale(w.q![i], s)))), q: qsum(terms.map(({ i, s }) => qscale(w.q![i], s))) } : { x };
}

// A region: the six tetrahedra of every lattice cube whose centre lies in the ball
export function ball(c: Complex, centre: V3, r: number): number[] {
	const out: number[] = [];
	const h = 1 / c.n;
	c.tets.forEach((t, i) => {
		const p = coord(c, t.w[0]);
		if (norm(sub([p[0] + h, p[1] + h, p[2] + h], centre)) < r) out.push(i);
	});
	return out;
}

export interface Divergence {
	tets: number[];
	boundary: { i: number; s: number }[]; // faces with outward sign
	interior: Num; // Σ_T ∫_T dF (oriented as ℝ³)
	flux: Num; // Σ_∂R outward F
}
// The divergence theorem for a 2-cochain F on a set of tetrahedra
export function divergence(c: Complex, F: Cochain, tets: number[]): Divergence {
	const dF = d(c, F);
	const coef = new Map<number, number>();
	for (const t of tets) c.tets[t].f.forEach((f, i) => coef.set(f, (coef.get(f) ?? 0) + c.tets[t].o * T_SIGNS[i]));
	const boundary = [...coef].filter(([, s]) => s !== 0).map(([i, s]) => ({ i, s }));
	return { tets, boundary, interior: signedSum(dF, tets.map((t) => ({ i: t, s: c.tets[t].o }))), flux: signedSum(F, boundary) };
}

// Faces lying in the lattice plane {axis = level}, with centroid within r of the centre
export function patch(c: Complex, axis: number, level: number, centre: V3, r: number): { i: number; s: number }[] {
	const out: { i: number; s: number }[] = [];
	c.faces.forEach((f, i) => {
		const lv = (w: I3): number => (c.periodic ? w[axis] % c.n : w[axis]);
		if (!f.w.every((w) => lv(w) === level)) return;
		const ctr = centroid(facePts(c, i));
		const dd = sub(ctr, centre);
		// On T³ measure the distance to the nearest translate
		if (c.periodic) for (let a = 0; a < 3; a++) dd[a] -= 2 * Math.round(dd[a] / 2);
		dd[axis] = 0;
		if (norm(dd) >= r) return;
		out.push({ i, s: Math.sign(areaVec(c, i)[axis]) });
	});
	return out;
}

export interface StokesPatch {
	faces: { i: number; s: number }[]; // co-oriented along +axis
	boundary: { i: number; s: number }[]; // edges, oriented as the boundary
	interior: Num; // Σ_faces dA
	circulation: Num; // ∮ A
}
export function stokesPatch(c: Complex, A: Cochain, faces: { i: number; s: number }[]): StokesPatch {
	const dA = d(c, A);
	const coef = new Map<number, number>();
	for (const { i, s } of faces) c.faces[i].e.forEach((e, k) => coef.set(e, (coef.get(e) ?? 0) + s * F_SIGNS[k]));
	const boundary = [...coef].filter(([, s]) => s !== 0).map(([i, s]) => ({ i, s }));
	return { faces, boundary, interior: signedSum(dA, faces), circulation: signedSum(A, boundary) };
}

// Vertex nearest to a point
export function nearestVertex(c: Complex, p: V3): number {
	let best = 0, bd = Infinity;
	c.verts.forEach((w, i) => {
		const dd = norm(sub(coord(c, w), p));
		if (dd < bd) (bd = dd, best = i);
	});
	return best;
}

// Shortest edge path (Dijkstra on lengths); returns oriented edge steps
export function edgePath(c: Complex, from: number, to: number): { i: number; s: number }[] {
	const nbr: [number, number, number, number][][] = c.verts.map(() => []); // [vertex, edge, sign, length]
	c.edges.forEach((e, i) => {
		const l = norm(sub(...(edgePts(c, i) as [V3, V3])));
		nbr[e.v[0]].push([e.v[1], i, 1, l]);
		nbr[e.v[1]].push([e.v[0], i, -1, l]);
	});
	const dist = new Float64Array(c.verts.length).fill(Infinity);
	const prev: ([number, number, number] | null)[] = c.verts.map(() => null);
	const done = new Uint8Array(c.verts.length);
	dist[from] = 0;
	for (;;) {
		let u = -1;
		for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
		if (u < 0 || u === to) break;
		done[u] = 1;
		for (const [v, e, s, l] of nbr[u]) if (dist[u] + l < dist[v] - 1e-12) (dist[v] = dist[u] + l, (prev[v] = [u, e, s]));
	}
	const steps: { i: number; s: number }[] = [];
	for (let v = to; v !== from && prev[v]; v = prev[v]![0]) steps.unshift({ i: prev[v]![1], s: prev[v]![2] });
	return steps;
}
export const pathSum = (w: Cochain, steps: { i: number; s: number }[]): Num => signedSum(w, steps);
// The path's vertices in order (for drawing)
export function pathVerts(c: Complex, from: number, steps: { i: number; s: number }[]): number[] {
	const out = [from];
	for (const { i, s } of steps) out.push(s > 0 ? c.edges[i].v[1] : c.edges[i].v[0]);
	return out;
}

// Generating cycles of H₁: on T³ the three axis loops through a vertex, on the
// tunnel the square around the hole at height k. Returned as oriented edges.
export function cycles(c: Complex, level = 0): { name: string; steps: { i: number; s: number }[] }[] {
	const index = new Map<number, number>();
	const V = c.verts.length;
	c.edges.forEach((e, i) => index.set(e.v[0] * V + e.v[1], i));
	const vIndex = new Map(c.verts.map((w, i) => [w.join(','), i]));
	const walk = (pts: I3[]): { i: number; s: number }[] =>
		pts.slice(1).map((p, k) => {
			const wrap = (w: I3): I3 => (c.periodic ? (w.map((x) => ((x % c.n) + c.n) % c.n) as I3) : w);
			const a = vIndex.get(wrap(pts[k]).join(','))!, b = vIndex.get(wrap(p).join(','))!;
			const fwd = index.get(a * V + b);
			if (fwd !== undefined) return { i: fwd, s: 1 };
			const bwd = index.get(b * V + a);
			if (bwd === undefined) throw new Error('no edge');
			return { i: bwd, s: -1 };
		});
	if (c.kind === 'torus') {
		const m = Math.floor(c.n / 2);
		return ['x', 'y', 'z'].map((name, ax) => ({
			name: `${name}-loop`,
			steps: walk(Array.from({ length: c.n + 1 }, (_, i) => [0, 1, 2].map((a) => (a === ax ? i : m)) as I3)),
		}));
	}
	if (c.kind === 'tunnel') {
		const [a, b] = c.hole!;
		const pts: I3[] = [];
		for (let i = a; i < b; i++) pts.push([i, a, level]);
		for (let j = a; j < b; j++) pts.push([b, j, level]);
		for (let i = b; i > a; i--) pts.push([i, b, level]);
		for (let j = b; j >= a; j--) pts.push([a, j, level]);
		return [{ name: 'loop around the tunnel', steps: walk(pts) }];
	}
	return [];
}

// --- Hodge stars ----------------------------------------------------------------------

// Local edges and faces of a tetrahedron, in the order of Tet.e and Tet.f
const PAIRS: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const TRIPLES: [number, number, number][] = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];

export interface Stars {
	s: [Float64Array, Float64Array, Float64Array, Float64Array]; // ⋆₀ … ⋆₃, diagonal, all > 0
}
// Diagonal star of the barycentric dual: ⋆_k(σ) = |σ*| / |σ|, where the dual
// cell σ* is assembled from the barycentric subdivision. Every piece has
// positive size, so the star is positive definite on every mesh.
export function barycentricStars(c: Complex): Stars {
	const [V, E, F, T] = counts(c);
	const s0 = new Float64Array(V), s1 = new Float64Array(E), s2 = new Float64Array(F), s3 = new Float64Array(T);
	// Work in each tetrahedron's own corners: on T³ a face or edge may be stored at another translate
	c.tets.forEach((t, ti) => {
		const p = tetPts(c, ti);
		const vol = Math.abs(dot(sub(p[1], p[0]), cross(sub(p[2], p[0]), sub(p[3], p[0])))) / 6;
		const bT = centroid(p);
		t.v.forEach((v) => (s0[v] += vol / 4));
		s3[ti] = 1 / vol;
		TRIPLES.forEach((tri, m) => {
			const bf = centroid(tri.map((i) => p[i]));
			s2[t.f[m]] += norm(sub(bT, bf));
			for (const [i, j] of [[tri[1], tri[2]], [tri[0], tri[2]], [tri[0], tri[1]]]) {
				const be = centroid([p[i], p[j]]);
				const e = t.e[PAIRS.findIndex(([a, b]) => a === i && b === j)];
				s1[e] += 0.5 * norm(cross(sub(bf, be), sub(bT, be)));
			}
		});
	});
	c.edges.forEach((_, e) => (s1[e] /= norm(sub(...(edgePts(c, e) as [V3, V3])))));
	c.faces.forEach((_, f) => (s2[f] /= norm(areaVec(c, f))));
	return { s: [s0, s1, s2, s3] };
}

// The circumcentric dual, exactly: each Kuhn simplex has its circumcentre at
// the midpoint of its first-to-last edge (verified, not assumed). Counts the
// edges and faces whose circumcentric dual cell has zero size, i.e. where a
// circumcentric diagonal star would vanish.
export function circumDegeneracy(c: Complex): { verified: boolean; zeroEdges: number; zeroFaces: number; notWellCentred: number } {
	const cc = (w: I3[]): [Q, Q, Q] => {
		const a = coordQ(c, w[0]), b = coordQ(c, w[w.length - 1]);
		return [0, 1, 2].map((k) => qmul(qadd(a[k], b[k]), q(1, 2))) as [Q, Q, Q];
	};
	let verified = true;
	const check = (w: I3[]): void => {
		const ctr = cc(w);
		const r2 = w.map((x) => {
			const dv = subQ(coordQ(c, x), ctr);
			return dotQ(dv, dv);
		});
		if (!r2.every((r) => qeq(r, r2[0]))) verified = false;
	};
	c.tets.forEach((t) => check(t.w));
	c.faces.forEach((f) => check(f.w));
	const same = (a: Q[], b: Q[]): boolean => a.every((x, i) => qeq(x, b[i]));
	let zeroFaces = 0;
	c.faces.forEach((f, fi) => {
		if (c.faceTets[fi].every((t) => same(cc(c.tets[t].w), cc(f.w)))) zeroFaces++;
	});
	// Edge e: dual area is the sum of triangles (c_e, c_f, c_T) over f ⊃ e, T ⊃ f
	const collinear = (a: Q[], b: Q[], d3: Q[]): boolean => crossQ(subQ(b, a), subQ(d3, a)).every(qzero);
	let zeroEdges = 0;
	c.edges.forEach((e, ei) => {
		const ce = cc(e.w);
		const flat = c.edgeFaces[ei].every((f) => c.faceTets[f].every((t) => collinear(ce, cc(c.faces[f].w), cc(c.tets[t].w))));
		if (flat) zeroEdges++;
	});
	// A tet is well-centred if its circumcentre is strictly inside; for an orthoscheme it lies on an edge
	return { verified, zeroEdges, zeroFaces, notWellCentred: c.tets.length };
}

// --- Hodge decomposition (floating point) --------------------------------------------

// Preconditioned conjugate gradients for a symmetric positive semidefinite operator,
// on a consistent right-hand side. The residual is measured against ref, the
// size of the data b was computed from, so a right-hand side that is only
// rounding noise returns x = 0 instead of chasing the noise.
export function pcg(apply: (x: Float64Array) => Float64Array, diag: Float64Array, b: Float64Array, ref: number, tol = 1e-12, maxit = 4000): { x: Float64Array; it: number; res: number } {
	const n = b.length;
	const x = new Float64Array(n);
	const r = Float64Array.from(b);
	const bn = Math.max(ref, 1e-300);
	const z = r.map((v, i) => (diag[i] > 0 ? v / diag[i] : v));
	const p = Float64Array.from(z);
	let rz = r.reduce((s, v, i) => s + v * z[i], 0);
	let it = 0, res = Math.sqrt(r.reduce((s, v) => s + v * v, 0)) / bn;
	while (it < maxit && res > tol) {
		const Ap = apply(p);
		const pAp = p.reduce((s, v, i) => s + v * Ap[i], 0);
		if (!(pAp > 0)) break;
		const a = rz / pAp;
		for (let i = 0; i < n; i++) (x[i] += a * p[i], (r[i] -= a * Ap[i]));
		for (let i = 0; i < n; i++) z[i] = diag[i] > 0 ? r[i] / diag[i] : r[i];
		const rz2 = r.reduce((s, v, i) => s + v * z[i], 0);
		const beta = rz2 / rz;
		rz = rz2;
		for (let i = 0; i < n; i++) p[i] = z[i] + beta * p[i];
		res = Math.sqrt(r.reduce((s, v) => s + v * v, 0)) / bn;
		it++;
	}
	return { x, it, res };
}

const mulv = (a: Float64Array, b: Float64Array): Float64Array => a.map((v, i) => v * b[i]);
const divv = (a: Float64Array, b: Float64Array): Float64Array => a.map((v, i) => v / b[i]);
export const inner = (a: Float64Array, b: Float64Array, s: Float64Array): number => a.reduce((t, v, i) => t + v * b[i] * s[i], 0);
export const maxAbs = (a: Float64Array): number => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

// Diagonal of A diag(w) Aᵀ for a sparse A with ±1 entries, or of Aᵀ diag(w) A
function diagAAt(A: Sparse, w: Float64Array): Float64Array {
	return Float64Array.from(A.idx, (row) => row.reduce((s, j) => s + w[j], 0));
}
function diagAtA(A: Sparse, w: Float64Array): Float64Array {
	const out = new Float64Array(A.cols);
	A.idx.forEach((row, r) => row.forEach((j) => (out[j] += w[r])));
	return out;
}

// The exact part dα of a k-form ω: the ⋆-orthogonal projection onto im d_{k−1}
export function exactPart(c: Complex, st: Stars, w: Float64Array, k: 1 | 2): { da: Float64Array; it: number; res: number } {
	const km = (k - 1) as 0 | 1;
	const S = st.s[k];
	const A = incidence(c, km);
	const op = (a: Float64Array): Float64Array => dT(c, km, mulv(S, d(c, { deg: km, x: a }).x));
	const Sw = mulv(S, w);
	const rhs = dT(c, km, Sw);
	// For the vertex Laplacian, remove the constant (its kernel) from the right-hand side
	if (km === 0) {
		const mean = rhs.reduce((s, v) => s + v, 0) / rhs.length;
		for (let i = 0; i < rhs.length; i++) rhs[i] -= mean;
	}
	const sol = pcg(op, diagAtA(A, S), rhs, Math.sqrt(Sw.reduce((s, v) => s + v * v, 0)));
	return { da: d(c, { deg: km, x: sol.x }).x, it: sol.it, res: sol.res };
}
// The co-exact part δβ of a k-form ω: δβ = ⋆_k⁻¹ d_kᵀ γ with d_k ⋆_k⁻¹ d_kᵀ γ = d_k ω
export function coexactPart(c: Complex, st: Stars, w: Float64Array, k: 1 | 2): { db: Float64Array; it: number; res: number } {
	const S = st.s[k];
	const A = incidence(c, k);
	const op = (g: Float64Array): Float64Array => d(c, { deg: k, x: divv(dT(c, k, g), S) }).x;
	const rhs = d(c, { deg: k, x: w }).x;
	if (maxAbs(rhs) === 0) return { db: new Float64Array(w.length), it: 0, res: 0 };
	const sol = pcg(op, diagAAt(A, Float64Array.from(S, (v) => 1 / v)), rhs, Math.sqrt(w.reduce((s, v) => s + v * v, 0)));
	return { db: divv(dT(c, k, sol.x), S), it: sol.it, res: sol.res };
}

export interface Hodge {
	k: 1 | 2;
	exact: Float64Array;
	coexact: Float64Array;
	harmonic: Float64Array;
	norms: [number, number, number, number]; // ‖ω‖, ‖dα‖, ‖δβ‖, ‖h‖ in the ⋆ norm
	residuals: { reconstruct: number; dh: number; deltah: number; orth: number };
}
export function hodge(c: Complex, st: Stars, w: Cochain): Hodge {
	if (w.deg !== 1 && w.deg !== 2) throw new Error('Hodge decomposition here is for 1- and 2-forms');
	const k = w.deg;
	const S = st.s[k];
	const { da } = exactPart(c, st, w.x, k);
	const { db } = coexactPart(c, st, w.x, k);
	const h = w.x.map((v, i) => v - da[i] - db[i]);
	const nrm = (a: Float64Array): number => Math.sqrt(inner(a, a, S));
	const scaleW = Math.max(nrm(w.x), 1e-300);
	const dh = maxAbs(d(c, { deg: k, x: h }).x);
	const deltah = maxAbs(divv(dT(c, (k - 1) as 0 | 1, mulv(S, h)), st.s[k - 1]));
	return {
		k,
		exact: da,
		coexact: db,
		harmonic: h,
		norms: [nrm(w.x), nrm(da), nrm(db), nrm(h)],
		residuals: {
			reconstruct: maxAbs(w.x.map((v, i) => v - da[i] - db[i] - h[i])),
			dh,
			deltah,
			orth: (Math.abs(inner(da, db, S)) + Math.abs(inner(da, h, S)) + Math.abs(inner(db, h, S))) / (scaleW * scaleW),
		},
	};
}

// Closed representatives of a basis of H^k, in exact integers/rationals
export function cohomologyReps(c: Complex, k: 1 | 2): { name: string; w: Cochain }[] {
	const consts: VPoly[] = [0, 1, 2].map((a) => [0, 1, 2].map((b) => P.c(a === b ? 1 : 0)) as VPoly);
	if (c.kind === 'torus')
		return k === 1
			? consts.map((F, a) => ({ name: `d${'xyz'[a]}`, w: R1(c, F) }))
			: consts.map((F, a) => ({ name: ['dy∧dz', 'dz∧dx', 'dx∧dy'][a], w: R2(c, F) }));
	if (c.kind === 'tunnel' && k === 1) return [{ name: 'cut', w: tunnelCut(c) }];
	return [];
}

// Harmonic basis: project each representative away from im d (it is already closed)
export function harmonicBasis(c: Complex, st: Stars, k: 1 | 2): { name: string; h: Float64Array; rep: Cochain }[] {
	return cohomologyReps(c, k).map(({ name, w }) => {
		const { da } = exactPart(c, st, w.x, k);
		return { name, h: w.x.map((v, i) => v - da[i]), rep: w };
	});
}

// Gram matrix ⟨h_i, h_j⟩_⋆ and its determinant (nonzero ⇔ independent)
export function gram(hs: Float64Array[], S: Float64Array): { G: number[][]; det: number } {
	const G = hs.map((a) => hs.map((b) => inner(a, b, S)));
	const n = G.length;
	const M = G.map((r) => [...r]);
	let det = 1;
	for (let i = 0; i < n; i++) {
		let p = i;
		for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
		if (p !== i) ([M[i], M[p]] = [M[p], M[i]], (det = -det));
		det *= M[i][i];
		if (M[i][i] === 0) return { G, det: 0 };
		for (let r = i + 1; r < n; r++) {
			const f = M[r][i] / M[i][i];
			for (let s = i; s < n; s++) M[r][s] -= f * M[i][s];
		}
	}
	return { G, det };
}

// --- Whitney interpolation: the field inside a tetrahedron, at its barycentre ---------

// Gradients of the barycentric coordinates λ₀ … λ₃
export function baryGrads(p: V3[]): V3[] {
	const a = sub(p[1], p[0]), b = sub(p[2], p[0]), e = sub(p[3], p[0]);
	const det = dot(a, cross(b, e));
	const g1 = scale(cross(b, e), 1 / det), g2 = scale(cross(e, a), 1 / det), g3 = scale(cross(a, b), 1 / det);
	return [scale(add(add(g1, g2), g3), -1), g1, g2, g3];
}
// W_ij = λ_i ∇λ_j − λ_j ∇λ_i; at the barycentre (∇λ_j − ∇λ_i)/4
export function whitney1(c: Complex, t: number, w: Float64Array): V3 {
	const g = baryGrads(tetPts(c, t));
	let u: V3 = [0, 0, 0];
	PAIRS.forEach(([i, j], k) => (u = add(u, scale(sub(g[j], g[i]), w[c.tets[t].e[k]] / 4))));
	return u;
}
// W_ijk = 2(λ_i ∇λ_j×∇λ_k + λ_j ∇λ_k×∇λ_i + λ_k ∇λ_i×∇λ_j); at the barycentre half the bracket
export function whitney2(c: Complex, t: number, w: Float64Array): V3 {
	const g = baryGrads(tetPts(c, t));
	let u: V3 = [0, 0, 0];
	TRIPLES.forEach(([i, j, k], m) => {
		const v = add(add(cross(g[j], g[k]), cross(g[k], g[i])), cross(g[i], g[j]));
		u = add(u, scale(v, w[c.tets[t].f[m]] / 2));
	});
	return u;
}
