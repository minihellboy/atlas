// The McKay correspondence for every finite subgroup of SU(2), computed
// exactly. A group is given by unit quaternion generators with coordinates in
// a cyclotomic field ℚ(ζ_M); it is closed under multiplication there, its
// character table is found by the Burnside–Dixon method (simultaneous
// eigenvectors of the class-multiplication matrices over the finite field
// 𝔽_p with p ≡ 1 mod M, then lifted back to ℤ[ζ_M] through eigenvalue
// multiplicities), and the McKay graph is read off from inner products of
// characters computed in ℤ[ζ_M]. No floating point enters any decision.
// Kept free of DOM imports so the Node tests can compile it on its own.
//
// Why this is exact.
// • Field elements are coefficient vectors in the power basis 1, ζ, …, ζ^{φ(M)−1}
//   of ℚ(ζ_M), reduced modulo the cyclotomic polynomial Φ_M, so equality is
//   equality of vectors. Coefficients are dyadic rationals (the groups need at
//   most halves); they are stored as doubles, which add and multiply dyadics
//   with small numerators without error, and every product is checked to stay
//   in 2⁻⁸ℤ with numerators below 2⁴⁰, so no rounding can happen silently.
// • The class-multiplication coefficients are integer counts from the exact
//   multiplication table. Modulo a prime p ≡ 1 (mod M) with p > 2|G| the class
//   algebra is split semisimple, so the common eigenvectors exist and are
//   unique (Dixon 1967). The eigenvalue multiplicities m_j ∈ {0, …, d} of ρ(g)
//   are recovered from residues, and p > d makes that recovery unique; then
//   χ(g) = Σ m_j ζ_o^j exactly.
// • The result is certified independently: both orthogonality relations are
//   checked in ℤ[ζ_M], and every McKay multiplicity must come out as a rational
//   integer.

// --- Cyclotomic fields ---------------------------------------------------------------

export type Cyc = number[]; // coefficients in the power basis of ℚ(ζ_M)

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;
const mod = (a: number, m: number): number => ((a % m) + m) % m;

// Φ_M by dividing x^M − 1 by Φ_d for every proper divisor d (monic, so exact)
const phiCache = new Map<number, number[]>();
export function cyclotomicPolynomial(M: number): number[] {
	const hit = phiCache.get(M);
	if (hit) return hit;
	// coefficients, lowest degree first
	let p: number[] = new Array(M + 1).fill(0);
	p[0] = -1;
	p[M] = 1;
	for (let d = 1; d < M; d++) {
		if (M % d) continue;
		const q = cyclotomicPolynomial(d);
		const out: number[] = new Array(p.length - q.length + 1).fill(0);
		const r = p.slice();
		for (let i = r.length - 1; i >= q.length - 1; i--) {
			const c = r[i];
			if (!c) continue;
			out[i - q.length + 1] = c;
			for (let j = 0; j < q.length; j++) r[i - q.length + 1 + j] -= c * q[j];
		}
		if (r.some((x) => x !== 0)) throw new Error('cyclotomic division left a remainder');
		p = out;
	}
	phiCache.set(M, p);
	return p;
}

const DYADIC = 256, BOUND = 2 ** 40;
function guard(x: number): number {
	if (!Number.isInteger(x * DYADIC) || Math.abs(x) >= BOUND) throw new Error(`coefficient ${x} left the exact range`);
	return x + 0;
}

export class Cyclo {
	readonly M: number;
	readonly deg: number;
	private readonly pow: Cyc[]; // ζ^k for 0 ≤ k < M in the power basis

	constructor(M: number) {
		this.M = M;
		const phi = cyclotomicPolynomial(M);
		this.deg = phi.length - 1;
		this.pow = [];
		let cur: Cyc = new Array(this.deg).fill(0);
		cur[0] = 1;
		for (let k = 0; k < M; k++) {
			this.pow.push(cur);
			// multiply by ζ: shift, then replace ζ^deg by −(Φ − ζ^deg)
			const top = cur[this.deg - 1];
			const next: Cyc = [0, ...cur.slice(0, this.deg - 1)];
			if (top) for (let j = 0; j < this.deg; j++) next[j] -= top * phi[j];
			cur = next.map((x) => x + 0);
		}
	}

	zero(): Cyc { return new Array(this.deg).fill(0); }
	int(a: number): Cyc { const z = this.zero(); z[0] = a; return z; }
	root(k: number): Cyc { return this.pow[mod(k, this.M)].slice(); }
	add(a: Cyc, b: Cyc): Cyc { return a.map((x, i) => guard(x + b[i])); }
	sub(a: Cyc, b: Cyc): Cyc { return a.map((x, i) => guard(x - b[i])); }
	neg(a: Cyc): Cyc { return a.map((x) => -x + 0); }
	scale(c: number, a: Cyc): Cyc { return a.map((x) => guard(c * x)); }
	sum(xs: Cyc[]): Cyc { return xs.reduce((s, x) => this.add(s, x), this.zero()); }

	// Σ c_k ζ^k with k taken mod M, reduced to the power basis
	fromPowers(c: number[]): Cyc {
		const out = this.zero();
		c.forEach((x, k) => {
			if (!x) return;
			const r = this.pow[mod(k, this.M)];
			for (let j = 0; j < this.deg; j++) out[j] += x * r[j];
		});
		return out.map(guard);
	}

	mul(a: Cyc, b: Cyc): Cyc {
		const c: number[] = new Array(this.M).fill(0);
		for (let i = 0; i < this.deg; i++) {
			if (!a[i]) continue;
			for (let j = 0; j < this.deg; j++) if (b[j]) c[(i + j) % this.M] += a[i] * b[j];
		}
		return this.fromPowers(c);
	}

	// Complex conjugation ζ ↦ ζ⁻¹
	conj(a: Cyc): Cyc {
		const c: number[] = new Array(this.M).fill(0);
		a.forEach((x, k) => (c[mod(-k, this.M)] += x));
		return this.fromPowers(c);
	}

	eq(a: Cyc, b: Cyc): boolean { return a.every((x, i) => x === b[i]); }
	isZero(a: Cyc): boolean { return a.every((x) => x === 0); }
	key(a: Cyc): string { return a.join(','); }
	// The rational number a, or null if a ∉ ℚ
	rational(a: Cyc): number | null { return a.every((x, i) => i === 0 || x === 0) ? a[0] : null; }
	// Numerical value under ζ ↦ e^{2πi/M}, for drawing only
	value(a: Cyc): [number, number] {
		let re = 0, im = 0;
		a.forEach((x, k) => {
			re += x * Math.cos((2 * Math.PI * k) / this.M);
			im += x * Math.sin((2 * Math.PI * k) / this.M);
		});
		return [re, im];
	}
}

// --- Unit quaternions over ℚ(ζ_M) as pairs (α, β) ↔ α + βj -------------------------

// q = w + xi + yj + zk = α + βj with α = w + xi, β = y + zi; as an SU(2)
// matrix [[α, β], [−β̄, ᾱ]]. Multiplication: (α + βj)(γ + δj) = (αγ − βδ̄) + (αδ + βγ̄)j.
export interface Quat {
	a: Cyc;
	b: Cyc;
}

export function qmul(K: Cyclo, p: Quat, q: Quat): Quat {
	return {
		a: K.sub(K.mul(p.a, q.a), K.mul(p.b, K.conj(q.b))),
		b: K.add(K.mul(p.a, q.b), K.mul(p.b, K.conj(q.a))),
	};
}

// tr of the SU(2) matrix = α + ᾱ = 2 Re q
export const qtrace = (K: Cyclo, q: Quat): Cyc => K.add(q.a, K.conj(q.a));
const qkey = (K: Cyclo, q: Quat): string => `${K.key(q.a)}|${K.key(q.b)}`;
// (w, x, y, z) numerically, for drawing
export function qnum(K: Cyclo, q: Quat): [number, number, number, number] {
	const [w, x] = K.value(q.a), [y, z] = K.value(q.b);
	return [w, x, y, z];
}

// --- Finite groups by closure ---------------------------------------------------------

export interface FiniteGroup {
	K: Cyclo;
	elems: Quat[];
	table: number[][]; // table[g][h] = index of g·h
	inv: number[];
	order: number[]; // element orders
}

// Close a set of generators under multiplication, exactly. The full table is
// filled from the right-multiplication permutations by the generators: if
// h = h′s then g·h = (g·h′)·s, so only |G| × (number of generators) products
// are computed in the field.
export function closeGroup(K: Cyclo, gens: Quat[], limit = 2000): FiniteGroup {
	const one: Quat = { a: K.int(1), b: K.zero() };
	const elems: Quat[] = [one];
	const index = new Map<string, number>([[qkey(K, one), 0]]);
	const parent = [-1], via = [-1];
	const right: number[][] = gens.map(() => []);
	for (let x = 0; x < elems.length; x++)
		gens.forEach((s, si) => {
			const y = qmul(K, elems[x], s);
			const k = qkey(K, y);
			let j = index.get(k);
			if (j === undefined) {
				j = elems.length;
				if (j >= limit) throw new Error('group too large');
				index.set(k, j);
				elems.push(y);
				parent.push(x);
				via.push(si);
			}
			right[si][x] = j;
		});
	const n = elems.length;
	const table = Array.from({ length: n }, (_, g) => {
		const row = new Array<number>(n);
		row[0] = g;
		for (let h = 1; h < n; h++) row[h] = right[via[h]][row[parent[h]]];
		return row;
	});
	const inv = table.map((row) => row.indexOf(0));
	const order = elems.map((_, g) => {
		let k = 1;
		for (let p = g; p !== 0; p = table[p][g]) k++;
		return k;
	});
	return { K, elems, table, inv, order };
}

// --- The five families ------------------------------------------------------------------

export type Family = 'cyclic' | 'dihedral' | '2T' | '2O' | '2I';

export interface Spec {
	family: Family;
	n: number; // cyclic: order n; binary dihedral: order 4n; ignored otherwise
}

export interface Named extends FiniteGroup {
	spec: Spec;
	name: string; // plain text
	texName: string;
	expected: string; // the affine diagram McKay predicts
}

// The group as generators over ℚ(ζ_M); M is a multiple of the exponent of
// the group (needed for its characters) and of 4 whenever i is a coordinate
export function su2Group(spec: Spec): Named {
	const { family, n } = spec;
	if (family === 'cyclic') {
		const K = new Cyclo(Math.max(n, 2));
		const g = closeGroup(K, [{ a: K.root(K.M / n), b: K.zero() }]);
		return { ...g, spec, name: `C${n}`, texName: `C_{${n}}`, expected: `Ã${n - 1}` };
	}
	if (family === 'dihedral') {
		const K = new Cyclo(lcm(2 * n, 4));
		const g = closeGroup(K, [{ a: K.root(K.M / (2 * n)), b: K.zero() }, { a: K.zero(), b: K.int(1) }]);
		return { ...g, spec, name: `BD${4 * n}`, texName: `\\mathrm{BD}_{${4 * n}}`, expected: `D̃${n + 2}` };
	}
	const M = family === '2T' ? 12 : family === '2O' ? 24 : 60;
	const K = new Cyclo(M);
	const half = (x: Cyc): Cyc => K.scale(0.5, x);
	const I = K.root(M / 4);
	const gens: Quat[] = [
		{ a: I, b: K.zero() }, // i
		{ a: K.zero(), b: K.int(1) }, // j
		{ a: half(K.add(K.int(1), I)), b: half(K.add(K.int(1), I)) }, // ½(1 + i + j + k)
	];
	if (family === '2O') {
		const sqrt2 = K.add(K.root(M / 8), K.root(-M / 8)); // ζ₈ + ζ₈⁻¹
		gens.push({ a: half(K.mul(sqrt2, K.add(K.int(1), I))), b: K.zero() }); // (1 + i)/√2
	}
	if (family === '2I') {
		const phiInv = K.add(K.root(M / 5), K.root(-M / 5)); // ζ₅ + ζ₅⁻¹ = φ − 1
		const phi = K.add(K.int(1), phiInv);
		gens.push({ a: half(K.add(phi, I)), b: half(phiInv) }); // ½(φ + i + φ⁻¹j)
	}
	const g = closeGroup(K, gens);
	const names = { '2T': ['2T', 'Ẽ6'], '2O': ['2O', 'Ẽ7'], '2I': ['2I', 'Ẽ8'] } as const;
	return { ...g, spec, name: names[family][0], texName: names[family][0], expected: names[family][1] };
}

// --- Arithmetic modulo p ------------------------------------------------------------------

const mulmod = (a: number, b: number, p: number): number => (a * b) % p; // p < 2²⁶ keeps a·b exact
function powmod(a: number, e: number, p: number): number {
	let r = 1;
	a = mod(a, p);
	for (; e > 0; e >>= 1, a = mulmod(a, a, p)) if (e & 1) r = mulmod(r, a, p);
	return r;
}
const invmod = (a: number, p: number): number => powmod(a, p - 2, p);
const isPrime = (p: number): boolean => {
	if (p < 2) return false;
	for (let d = 2; d * d <= p; d++) if (p % d === 0) return false;
	return true;
};

// Basis of {y : X y = 0} over 𝔽_p
function nullspace(X: number[][], p: number): number[][] {
	const rows = X.map((r) => r.map((x) => mod(x, p)));
	const n = rows[0]?.length ?? 0;
	const piv: number[] = [];
	let r = 0;
	for (let c = 0; c < n && r < rows.length; c++) {
		let k = r;
		while (k < rows.length && rows[k][c] === 0) k++;
		if (k === rows.length) continue;
		[rows[r], rows[k]] = [rows[k], rows[r]];
		const s = invmod(rows[r][c], p);
		rows[r] = rows[r].map((x) => mulmod(x, s, p));
		for (let i = 0; i < rows.length; i++)
			if (i !== r && rows[i][c]) {
				const f = rows[i][c];
				rows[i] = rows[i].map((x, j) => mod(x - mulmod(f, rows[r][j], p), p));
			}
		piv.push(c);
		r++;
	}
	const free = Array.from({ length: n }, (_, c) => c).filter((c) => !piv.includes(c));
	return free.map((f) => {
		const y = new Array<number>(n).fill(0);
		y[f] = 1;
		piv.forEach((c, i) => (y[c] = mod(-rows[i][f], p)));
		return y;
	});
}

// Row-reduce a list of vectors; returns the reduced rows and their pivot columns
function rref(vs: number[][], p: number): { rows: number[][]; piv: number[] } {
	const rows = vs.map((v) => v.slice());
	const piv: number[] = [];
	const n = rows[0].length;
	let r = 0;
	for (let c = 0; c < n && r < rows.length; c++) {
		let k = r;
		while (k < rows.length && rows[k][c] === 0) k++;
		if (k === rows.length) continue;
		[rows[r], rows[k]] = [rows[k], rows[r]];
		const s = invmod(rows[r][c], p);
		rows[r] = rows[r].map((x) => mulmod(x, s, p));
		for (let i = 0; i < rows.length; i++)
			if (i !== r && rows[i][c]) {
				const f = rows[i][c];
				rows[i] = rows[i].map((x, j) => mod(x - mulmod(f, rows[r][j], p), p));
			}
		piv.push(c);
		r++;
	}
	return { rows: rows.slice(0, r), piv };
}

// --- Character table and McKay graph -------------------------------------------------------

export interface ClassInfo {
	size: number;
	order: number;
	rep: number; // element index
	members: number[];
	trace: Cyc; // χ_V(g) = tr g = 2 cos θ
	angle: number; // θ ∈ [0, π], for drawing
	power: number[]; // power[k] = class of g^k, 0 ≤ k < order
	inverse: number; // class of g⁻¹
}

export interface Irrep {
	dim: number;
	chi: Cyc[]; // exact values on the classes
	eig: number[][]; // eig[r][j] = multiplicity of ζ_o^j as an eigenvalue of ρ(g_r)
	fs: number; // Frobenius–Schur indicator: 1 real, 0 complex, −1 quaternionic
	depth: number; // distance from the trivial node: first k with ρ ⊂ V^{⊗k}
}

export interface McKay {
	group: Named;
	classes: ClassInfo[];
	irreps: Irrep[]; // irreps[0] is trivial
	A: number[][]; // V ⊗ ρ_i = ⊕_j A_ij ρ_j
	V: number; // index of V among the irreps, or −1 when V is reducible (cyclic groups)
	prime: number;
}

export function mckayData(group: Named): McKay {
	const { K, table, inv, order: ord } = group;
	const n = group.elems.length;

	// Conjugacy classes, ordered by element order, then by trace (largest first)
	const cls = new Array<number>(n).fill(-1);
	const raw: number[][] = [];
	for (let x = 0; x < n; x++) {
		if (cls[x] >= 0) continue;
		const members: number[] = [];
		for (let g = 0; g < n; g++) {
			const y = table[table[g][x]][inv[g]];
			if (cls[y] < 0) {
				cls[y] = raw.length;
				members.push(y);
			}
		}
		raw.push(members);
	}
	const tr = raw.map((m) => qtrace(K, group.elems[m[0]]));
	const perm = raw.map((_, i) => i).sort((i, j) => ord[raw[i][0]] - ord[raw[j][0]] || K.value(tr[j])[0] - K.value(tr[i])[0] || i - j);
	const where = new Array<number>(raw.length);
	perm.forEach((old, k) => (where[old] = k));
	for (let x = 0; x < n; x++) cls[x] = where[cls[x]];
	const k = raw.length;
	const classes: ClassInfo[] = perm.map((old) => {
		const members = raw[old], rep = members[0], o = ord[rep];
		const power: number[] = [];
		for (let e = 0, g = 0; e < o; e++, g = table[g][rep]) power.push(cls[g]);
		const t = tr[old];
		return { size: members.length, order: o, rep, members, trace: t, angle: Math.acos(Math.max(-1, Math.min(1, K.value(t)[0] / 2))), power, inverse: cls[inv[rep]] };
	});
	const M = K.M;
	for (const c of classes) if (M % c.order) throw new Error('field too small for the exponent');

	// A prime p ≡ 1 (mod M) with p > 2|G|, and a primitive M-th root of unity z in 𝔽_p
	let p = M + 1;
	while (!(isPrime(p) && p > 2 * n)) p += M;
	const pf: number[] = [];
	for (let q = 2, r = p - 1; r > 1; q++) if (r % q === 0) { pf.push(q); while (r % q === 0) r /= q; }
	let gen = 2;
	while (pf.some((q) => powmod(gen, (p - 1) / q, p) === 1)) gen++;
	const z = powmod(gen, (p - 1) / M, p);

	// Class-multiplication coefficients c[r][s][t] = #{x ∈ C_r : x⁻¹ g_t ∈ C_s}
	const c = classes.map(() => classes.map(() => new Array<number>(k).fill(0)));
	classes.forEach((Cr, r) => classes.forEach((Ct, t) => {
		for (const x of Cr.members) c[r][cls[table[inv[x]][Ct.rep]]][t]++;
	}));

	// Common eigenvectors of the matrices M_r = (c[r][s][t])_{s,t}: split 𝔽_p^k
	// one matrix at a time until every piece is a line
	let spaces: number[][][] = [Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)))];
	for (let r = 1; r < k && spaces.some((s) => s.length > 1); r++) {
		const next: number[][][] = [];
		for (const S of spaces) {
			if (S.length === 1) { next.push(S); continue; }
			const { rows, piv } = rref(S, p);
			const img = rows.map((b) => c[r].map((row) => row.reduce((acc, x, t) => mod(acc + mulmod(x, b[t], p), p), 0)));
			const X = piv.map((pc) => img.map((u) => u[pc]));
			let found = 0;
			for (let lam = 0; lam < p && found < rows.length; lam++) {
				const ns = nullspace(X.map((row, i) => row.map((x, j) => (i === j ? x - lam : x))), p);
				if (!ns.length) continue;
				found += ns.length;
				next.push(ns.map((y) => rows[0].map((_, t) => y.reduce((acc, yi, i) => mod(acc + mulmod(yi, rows[i][t], p), p), 0))));
			}
			if (found !== rows.length) throw new Error('class matrix not split over F_p');
		}
		spaces = next;
	}
	if (spaces.length !== k) throw new Error('common eigenspaces are not lines');

	// Central character ω → degree d → character mod p → exact character in ℤ[ζ_M]
	let irreps: Irrep[] = spaces.map(([b]) => {
		const s = invmod(b[0], p);
		const w = b.map((x) => mulmod(x, s, p));
		const norm = classes.reduce((acc, C, r) => mod(acc + mulmod(mulmod(w[r], w[C.inverse], p), invmod(C.size, p), p), p), 0);
		const d2 = mulmod(n % p, invmod(norm, p), p);
		let d = 1;
		while (d * d <= n && (d * d) % p !== d2) d++;
		if (d * d > n) throw new Error('no degree');
		const chiP = classes.map((C, r) => mulmod(mulmod(d, w[r], p), invmod(C.size, p), p));
		const eig = classes.map((C) => {
			const o = C.order, zo = powmod(z, M / o, p), io = invmod(o, p);
			const m = Array.from({ length: o }, (_, j) => {
				let s2 = 0;
				for (let e = 0; e < o; e++) s2 = mod(s2 + mulmod(chiP[C.power[e]], powmod(zo, mod(-j * e, o), p), p), p);
				return mulmod(s2, io, p);
			});
			if (m.some((x) => x > d) || m.reduce((a2, b2) => a2 + b2, 0) !== d) throw new Error('multiplicities do not lift');
			return m;
		});
		const chi = classes.map((C, r) => {
			const powers = new Array<number>(M).fill(0);
			eig[r].forEach((m, j) => (powers[(j * M) / C.order] += m));
			return K.fromPowers(powers);
		});
		return { dim: d, chi, eig, fs: 0, depth: 0 };
	});

	// Inner product (1/|G|) Σ |C| a(C) b(C)‾, which must be a rational integer
	const ip = (a: Cyc[], b: Cyc[]): number => {
		const s = K.sum(classes.map((C, r) => K.scale(C.size, K.mul(a[r], K.conj(b[r])))));
		const q = K.rational(s);
		if (q === null || q % n !== 0) throw new Error('inner product is not an integer');
		return q / n + 0;
	};
	const V = classes.map((C) => C.trace);
	let A = irreps.map((a) => irreps.map((b) => ip(a.chi.map((x, r) => K.mul(V[r], x)), b.chi)));

	// Order: trivial first, then by distance from it in the graph, then by dimension
	const triv = irreps.findIndex((ir) => ir.dim === 1 && ir.chi.every((x) => K.eq(x, K.int(1))));
	const dist = irreps.map(() => -1);
	dist[triv] = 0;
	for (const q = [triv]; q.length; ) {
		const a = q.shift()!;
		A[a].forEach((x, b) => { if (x && dist[b] < 0) { dist[b] = dist[a] + 1; q.push(b); } });
	}
	const ordIr = irreps.map((_, i) => i).sort((i, j) => dist[i] - dist[j] || irreps[i].dim - irreps[j].dim || i - j);
	irreps = ordIr.map((i) => ({ ...irreps[i], depth: dist[i] }));
	A = ordIr.map((i) => ordIr.map((j) => A[i][j]));
	for (const ir of irreps) {
		const s = K.sum(classes.map((C) => K.scale(C.size, ir.chi[C.power[2 % C.order]])));
		const q = K.rational(s);
		if (q === null || q % n !== 0) throw new Error('indicator is not an integer');
		ir.fs = q / n + 0;
	}
	const Vi = irreps.findIndex((ir) => ir.chi.every((x, r) => K.eq(x, V[r])));
	return { group, classes, irreps, A, V: Vi, prime: p };
}

// --- Certificates -----------------------------------------------------------------------

// Both orthogonality relations, exactly in ℤ[ζ_M]
export function orthogonality(d: McKay): { rows: boolean; columns: boolean } {
	const K = d.group.K, n = d.group.elems.length;
	const rows = d.irreps.every((a, i) => d.irreps.every((b, j) => {
		const s = K.sum(d.classes.map((C, r) => K.scale(C.size, K.mul(a.chi[r], K.conj(b.chi[r])))));
		return K.eq(s, K.int(i === j ? n : 0));
	}));
	const columns = d.classes.every((C, r) => d.classes.every((_, s) => {
		const t = K.sum(d.irreps.map((ir) => K.mul(ir.chi[r], K.conj(ir.chi[s]))));
		return K.eq(t, K.int(r === s ? n / C.size : 0));
	}));
	return { rows, columns };
}

// Each column of the character table is an eigenvector of A with eigenvalue
// tr(g): Σ_j A_ij χ_j(g) = χ_V(g) χ_i(g), because V ⊗ ρ_i = ⊕ A_ij ρ_j
export function columnsAreEigenvectors(d: McKay): boolean {
	const K = d.group.K;
	return d.classes.every((C, r) => d.irreps.every((ir, i) => {
		const lhs = K.sum(d.irreps.map((jr, j) => K.scale(d.A[i][j], jr.chi[r])));
		return K.eq(lhs, K.mul(C.trace, ir.chi[r]));
	}));
}

// --- The graph ------------------------------------------------------------------------

export interface Diagram {
	family: 'A' | 'D' | 'E';
	rank: number; // r of the finite diagram X_r; the affine one has r + 1 nodes
	label: string; // e.g. 'Ẽ8'
	h: number; // Coxeter number of X_r
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sub = (k: number): string => String(k).split('').map((ch) => SUB[Number(ch)]).join('');

// Recognise the graph of A as an extended Dynkin diagram, from its shape alone
export function affineType(A: number[][]): Diagram | null {
	const k = A.length;
	if (A.some((row, i) => row[i] !== 0 || row.some((x, j) => x !== A[j][i]))) return null;
	const mk = (family: 'A' | 'D' | 'E', rank: number): Diagram => ({
		family, rank, label: `${family}̃${sub(rank)}`.normalize('NFC'),
		h: family === 'A' ? rank + 1 : family === 'D' ? 2 * rank - 2 : rank === 6 ? 12 : rank === 7 ? 18 : 30,
	});
	if (k === 2) return A[0][1] === 2 ? mk('A', 1) : null;
	if (A.some((row) => row.some((x) => x > 1))) return null;
	const deg = A.map((row) => row.reduce((a, b) => a + b, 0));
	const edges = deg.reduce((a, b) => a + b, 0) / 2;
	const seen = new Set([0]);
	for (const q = [0]; q.length; ) { const a = q.shift()!; A[a].forEach((x, b) => { if (x && !seen.has(b)) { seen.add(b); q.push(b); } }); }
	if (seen.size !== k) return null;
	if (edges === k) return deg.every((x) => x === 2) ? mk('A', k - 1) : null;
	if (edges !== k - 1) return null;
	const branch = deg.flatMap((x, i) => (x >= 3 ? [i] : []));
	if (branch.length === 1 && deg[branch[0]] === 4) return k === 5 ? mk('D', 4) : null;
	if (branch.length === 2 && branch.every((b) => deg[b] === 3 && A[b].filter((x, j) => x && deg[j] === 1).length === 2)) return mk('D', k - 1);
	if (branch.length === 1 && deg[branch[0]] === 3) {
		const arms = armLengths(A, branch[0]);
		const key = arms.join(',');
		if (key === '2,2,2') return mk('E', 6);
		if (key === '1,3,3') return mk('E', 7);
		if (key === '1,2,5') return mk('E', 8);
	}
	return null;
}

// Lengths of the arms (in nodes) hanging off a branch node of a tree, sorted
function armLengths(A: number[][], b: number, skip = -1): number[] {
	return A[b].flatMap((x, j) => (x && j !== skip ? [j] : [])).map((j) => {
		let len = 1;
		for (let prev = b, cur = j; ; ) {
			const nx = A[cur].findIndex((y, t) => y && t !== prev && t !== skip);
			if (nx < 0) break;
			[prev, cur] = [cur, nx];
			len++;
		}
		return len;
	}).sort((a, c) => a - c);
}

// Delete the trivial node: for D and E the finite diagram is a tree T_{p,q,r}
// with arms of p − 1, q − 1, r − 1 nodes around one branch node (D_4 included)
export function finiteArms(A: number[][], triv: number): [number, number, number] | null {
	const deg = A.map((row, i) => (i === triv ? 0 : row.reduce((a, x, j) => a + (j === triv ? 0 : x), 0)));
	const b = deg.findIndex((x) => x >= 3);
	if (b < 0 || deg.filter((x) => x >= 3).length !== 1 || deg[b] !== 3) return null;
	const arms = armLengths(A, b, triv).map((x) => x + 1);
	return arms.length === 3 ? [arms[0], arms[1], arms[2]] : null;
}

// The tree T_{p,q,r}: a centre (node 0) with arms of p − 1, q − 1, r − 1 nodes
export function treeT(p: number, q: number, r: number): number[][] {
	const k = p + q + r - 2;
	const A = Array.from({ length: k }, () => new Array<number>(k).fill(0));
	let next = 1;
	for (const len of [p - 1, q - 1, r - 1])
		for (let s = 0, prev = 0; s < len; s++, next++) {
			A[prev][next] = A[next][prev] = 1;
			prev = next;
		}
	return A;
}

// Exact integer determinant by Bareiss's fraction-free elimination
export function det(M: number[][]): number {
	const a = M.map((row) => row.slice());
	const n = a.length;
	let sign = 1, prev = 1;
	for (let k = 0; k < n - 1; k++) {
		if (a[k][k] === 0) {
			const s = a.findIndex((row, i) => i > k && row[k] !== 0);
			if (s < 0) return 0;
			[a[k], a[s]] = [a[s], a[k]];
			sign = -sign;
		}
		for (let i = k + 1; i < n; i++)
			for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
		prev = a[k][k];
	}
	return sign * a[n - 1][n - 1];
}

// The Cartan matrix 2I − A of a graph
export const cartan = (A: number[][]): number[][] => A.map((row, i) => row.map((x, j) => (i === j ? 2 : 0) - x));

// --- Walking the graph: tensor powers and symmetric powers of V ----------------------

// Multiplicities of each irrep in V^{⊗k}: the number of walks of length k from the trivial node
export function tensorPowers(A: number[][], kmax: number): number[][] {
	const out: number[][] = [A.map((_, i) => (i === 0 ? 1 : 0))];
	for (let s = 1; s <= kmax; s++) out.push(A.map((_, j) => out[s - 1].reduce((acc, m, i) => acc + m * A[i][j], 0)));
	return out;
}

// Multiplicities in Sym^k V, from Clebsch–Gordan V ⊗ Sym^{k−1} = Sym^k ⊕ Sym^{k−2}
export function symPowers(A: number[][], kmax: number): number[][] {
	const out: number[][] = [A.map((_, i) => (i === 0 ? 1 : 0))];
	for (let s = 1; s <= kmax; s++)
		out.push(A.map((_, j) => out[s - 1].reduce((acc, m, i) => acc + m * A[i][j], 0) - (s >= 2 ? out[s - 2][j] : 0)));
	return out;
}

// The groups on the page, with the invariant degrees (a, b, c) of Klein's
// generators and the degree of their single relation; the tests check that
// the Molien series computed from the McKay graph is (1 − t^{2c})/((1 − t^a)(1 − t^b)(1 − t^c))
export function invariantDegrees(spec: Spec): [number, number, number] {
	const { family, n } = spec;
	if (family === 'cyclic') return [2, n, n];
	if (family === 'dihedral') return [4, 2 * n, 2 * n + 2];
	return family === '2T' ? [6, 8, 12] : family === '2O' ? [8, 12, 18] : [12, 20, 30];
}

// --- Printing exact values ------------------------------------------------------------

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number): string => String(k).split('').map((ch) => SUP[Number(ch)]).join('');
const minus = (s: string): string => s.replace(/^-/, '−');

// ζ_b^a with gcd(a, b) = 1, named the friendly way where there is one
function rootName(a: number, b: number): string {
	if (b === 1) return '1';
	if (b === 2) return '−1';
	if (b === 4) return a === 1 ? 'i' : '−i';
	if (b === 3) return a === 1 ? 'ω' : 'ω²';
	if (b % 4 === 2) {
		// ζ_b^a = −ζ_{b/2}^{(a + b/2)/2}
		const h = b / 2, e = mod((a + h) / 2, h);
		const inner = rootName(e / gcd(e, h), h / gcd(e, h));
		return inner.startsWith('−') ? inner.slice(1) : `−${inner}`;
	}
	return `ζ${sub(b)}${a === 1 ? '' : sup(a)}`;
}

function linear(u: number, v: number, s: string): string {
	const vs = v === 1 ? s : v === -1 ? `−${s}` : `${minus(String(v))}${s}`;
	if (u === 0) return vs;
	if (u < 0 && v > 0) return `${vs} − ${-u}`;
	return `${minus(String(u))} ${v < 0 ? '−' : '+'} ${vs.replace('−', '')}`;
}

// A readable exact name for x ∈ ℚ(ζ_M): an integer, ± a root of unity, a + b√2,
// a + b√3, a + bφ, ±2cos(aπ/b), or else a sum of roots of unity. Every name is
// confirmed by exact comparison in the field before it is returned.
export function cycName(K: Cyclo, x: Cyc): string {
	const q = K.rational(x);
	if (q !== null) return minus(Number.isInteger(q) ? String(q) : `${q * 2}/2`);
	const M = K.M;
	for (const sgn of [1, -1])
		for (let e = 0; e < M; e++) {
			const r = K.root(e);
			if (K.eq(x, sgn > 0 ? r : K.neg(r))) {
				const g = gcd(e, M), name = rootName(e / g, M / g);
				return sgn > 0 ? name : name.startsWith('−') ? name.slice(1) : `−${name}`;
			}
		}
	const [re, im] = K.value(x);
	if (Math.abs(im) < 1e-9) {
		const quad: [number, Cyc, string][] = [];
		if (M % 8 === 0) quad.push([Math.SQRT2, K.add(K.root(M / 8), K.root(-M / 8)), '√2']);
		if (M % 12 === 0) quad.push([Math.sqrt(3), K.add(K.root(M / 12), K.root(-M / 12)), '√3']);
		if (M % 5 === 0) quad.push([(1 + Math.sqrt(5)) / 2, K.add(K.int(1), K.add(K.root(M / 5), K.root(-M / 5))), 'φ']);
		for (const [val, S, name] of quad)
			for (let v = -8; v <= 8; v++) {
				if (!v) continue;
				const u = Math.round(re - v * val);
				if (Math.abs(u + v * val - re) < 1e-9 && K.eq(x, K.add(K.int(u), K.scale(v, S)))) return linear(u, v, name);
			}
		for (let e = 1; 2 * e < M; e++)
			for (const sgn of [1, -1]) {
				const c = K.add(K.root(e), K.root(-e));
				if (K.eq(x, sgn > 0 ? c : K.neg(c))) {
					const g = gcd(2 * e, M), a = (2 * e) / g, b = M / g;
					return `${sgn > 0 ? '' : '−'}2cos(${a === 1 ? '' : a}π/${b})`;
				}
			}
	}
	return '';
}

// Name a character value, falling back on its eigenvalues: χ(g) = Σ m_j ζ_o^j
export function charName(K: Cyclo, x: Cyc, eig: number[]): string {
	const s = cycName(K, x);
	if (s) return s;
	const o = eig.length;
	return eig.flatMap((m, j) => (m ? [`${m > 1 ? m : ''}${rootName(j / gcd(j, o), o / gcd(j, o))}`] : [])).join(' + ').replace(/\+ −/g, '− ');
}
