// Exact arithmetic behind the E8 deep dive: the golden ring Z[φ], Hurwitz
// units and icosians, the E8 lattice built from icosians, the binary
// icosahedral character table and its McKay graph, theta series and
// modular forms with BigInt coefficients, the Golay code from the
// icosahedron, Leech lattice minimal vectors and the sporadic group orders.
// Kept free of DOM imports so the Node tests can compile it on its own.

// --- Z[φ]: numbers p + qφ with φ² = φ + 1, rational p, q kept as halves ----------

export const PHI = (1 + Math.sqrt(5)) / 2;

// p + qφ with p, q integers divided by 2^e (e = 0, 1, 2); exact as long as the
// numerators stay below 2^53, which they do by a wide margin here
export interface Gold {
	p: number; // numerator of the rational part
	q: number; // numerator of the φ part
	e: number; // denominator 2^e
}

export const gold = (p: number, q: number, e = 0): Gold => normalize({ p, q, e });

function normalize(x: Gold): Gold {
	let { p, q, e } = x;
	while (e > 0 && p % 2 === 0 && q % 2 === 0) {
		p /= 2;
		q /= 2;
		e--;
	}
	return { p: p + 0, q: q + 0, e };
}

function align(a: Gold, b: Gold): [number, number, number, number, number] {
	const e = Math.max(a.e, b.e);
	const sa = 2 ** (e - a.e), sb = 2 ** (e - b.e);
	return [a.p * sa, a.q * sa, b.p * sb, b.q * sb, e];
}

export function gadd(a: Gold, b: Gold): Gold {
	const [ap, aq, bp, bq, e] = align(a, b);
	return normalize({ p: ap + bp, q: aq + bq, e });
}

export const gneg = (a: Gold): Gold => ({ p: -a.p + 0, q: -a.q + 0, e: a.e });
export const gsub = (a: Gold, b: Gold): Gold => gadd(a, gneg(b));

// (a + bφ)(c + dφ) = ac + bd + (ad + bc + bd)φ
export function gmul(a: Gold, b: Gold): Gold {
	return normalize({ p: a.p * b.p + a.q * b.q, q: a.p * b.q + a.q * b.p + a.q * b.q, e: a.e + b.e });
}

export const geq = (a: Gold, b: Gold): boolean => a.p === b.p && a.q === b.q && a.e === b.e;
export const gval = (a: Gold): number => (a.p + a.q * PHI) / 2 ** a.e;
export const gzero = (a: Gold): boolean => a.p === 0 && a.q === 0;
// Galois conjugate φ ↦ −1/φ = 1 − φ: p + qφ ↦ (p + q) − qφ
export const gconj = (a: Gold): Gold => normalize({ p: a.p + a.q, q: -a.q, e: a.e });
// The Euclidean form of the icosian E8: replace φ by 1
export const gtrace1 = (a: Gold): number => (a.p + a.q) / 2 ** a.e;

export function gstr(a: Gold): string {
	const d = 2 ** a.e;
	const frac = (n: number): string => (n % d === 0 ? String(n / d) : `${n}/${d}`);
	if (a.q === 0) return frac(a.p);
	const qs = a.q === d ? 'φ' : a.q === -d ? '−φ' : `${frac(a.q).replace('-', '−')}φ`;
	if (a.p === 0) return qs;
	return `${frac(a.p).replace('-', '−')} ${a.q < 0 ? '−' : '+'} ${qs.replace('−', '')}`;
}

// --- Quaternions over Z[φ] ---------------------------------------------------------

export type GQ = [Gold, Gold, Gold, Gold]; // w + x i + y j + z k

export function gqmul(a: GQ, b: GQ): GQ {
	const [a0, a1, a2, a3] = a, [b0, b1, b2, b3] = b;
	const s = (...xs: Gold[]): Gold => xs.reduce(gadd);
	return [
		s(gmul(a0, b0), gneg(gmul(a1, b1)), gneg(gmul(a2, b2)), gneg(gmul(a3, b3))),
		s(gmul(a0, b1), gmul(a1, b0), gmul(a2, b3), gneg(gmul(a3, b2))),
		s(gmul(a0, b2), gneg(gmul(a1, b3)), gmul(a2, b0), gmul(a3, b1)),
		s(gmul(a0, b3), gmul(a1, b2), gneg(gmul(a2, b1)), gmul(a3, b0)),
	];
}

export const gqconj = (a: GQ): GQ => [a[0], gneg(a[1]), gneg(a[2]), gneg(a[3])];
export const gqscale = (c: Gold, a: GQ): GQ => a.map((x) => gmul(c, x)) as GQ;
export const gqeq = (a: GQ, b: GQ): boolean => a.every((x, i) => geq(x, b[i]));
export const gqkey = (a: GQ): string => a.map((x) => `${x.p},${x.q},${x.e}`).join(';');
export const gqnum = (a: GQ): [number, number, number, number] => [gval(a[0]), gval(a[1]), gval(a[2]), gval(a[3])];
// Re(a b̄), the quaternion inner product, an element of Z[φ]
export const gqdot = (a: GQ, b: GQ): Gold => gqmul(a, gqconj(b))[0];

const Z = gold(0, 0), ONE = gold(1, 0), HALF = gold(1, 0, 1), HPHI = gold(0, 1, 1), HINV = gold(-1, 1, 1);
const signs = (n: number): number[][] =>
	Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (_, k) => ((m >> k) & 1 ? -1 : 1)));
const sgn = (s: number, x: Gold): Gold => (s < 0 ? gneg(x) : x);

// The 24 Hurwitz units: ±1, ±i, ±j, ±k and ½(±1 ± i ± j ± k). As a group this
// is the binary tetrahedral group 2T; as points of S³, the 24-cell.
export function hurwitzUnits(): GQ[] {
	const out: GQ[] = [];
	for (let k = 0; k < 4; k++)
		for (const s of [1, -1]) {
			const q: GQ = [Z, Z, Z, Z];
			q[k] = sgn(s, ONE);
			out.push(q);
		}
	for (const s of signs(4)) out.push(s.map((t) => sgn(t, HALF)) as GQ);
	return out;
}

// The 12 even permutations of four slots
export const EVEN_PERMS: number[][] = (() => {
	const out: number[][] = [];
	const perm = (a: number[], k: number): void => {
		if (k === a.length) {
			let inv = 0;
			for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (a[i] > a[j]) inv++;
			if (inv % 2 === 0) out.push(a.slice());
			return;
		}
		for (let i = k; i < a.length; i++) {
			[a[k], a[i]] = [a[i], a[k]];
			perm(a, k + 1);
			[a[k], a[i]] = [a[i], a[k]];
		}
	};
	perm([0, 1, 2, 3], 0);
	return out;
})();

// The 120 icosians of norm 1: the Hurwitz units plus ½(±φ, ±1, ±φ⁻¹, 0) under
// even permutations of the coordinates. As a group this is the binary
// icosahedral group 2I ≅ SL(2, 5); as points of S³, the 600-cell.
export function icosianUnits(): GQ[] {
	const out = hurwitzUnits();
	const base = [HPHI, HALF, HINV, Z];
	for (const perm of EVEN_PERMS)
		for (const s of signs(3)) {
			const q: GQ = [Z, Z, Z, Z];
			for (let k = 0; k < 4; k++) q[perm[k]] = k < 3 ? sgn(s[k], base[k]) : Z;
			out.push(q);
		}
	return out;
}

// Exact group check: every product lands in the set, and every element has its inverse there
export function closure(units: GQ[]): { products: number; closed: boolean; identity: boolean; inverses: boolean } {
	const keys = new Set(units.map(gqkey));
	let closed = true;
	for (const a of units) for (const b of units) if (!keys.has(gqkey(gqmul(a, b)))) closed = false;
	const one: GQ = [ONE, Z, Z, Z];
	return {
		products: units.length ** 2,
		closed,
		identity: keys.has(gqkey(one)),
		inverses: units.every((u) => keys.has(gqkey(gqconj(u))) && gqeq(gqmul(u, gqconj(u)), one)),
	};
}

// Element order in the unit group
export function order(u: GQ): number {
	const one: GQ = [ONE, Z, Z, Z];
	let p = u;
	for (let n = 1; n <= 240; n++) {
		if (gqeq(p, one)) return n;
		p = gqmul(p, u);
	}
	return Infinity;
}

// Conjugacy classes {g u g⁻¹}, ordered by element order then by real part
export function conjugacyClasses(units: GQ[]): GQ[][] {
	const keys = units.map(gqkey);
	const index = new Map(keys.map((k, i) => [k, i]));
	const seen = new Uint8Array(units.length);
	const classes: GQ[][] = [];
	for (let i = 0; i < units.length; i++) {
		if (seen[i]) continue;
		const cls: GQ[] = [];
		for (const g of units) {
			const c = gqmul(gqmul(g, units[i]), gqconj(g));
			const j = index.get(gqkey(c))!;
			if (!seen[j]) {
				seen[j] = 1;
				cls.push(units[j]);
			}
		}
		classes.push(cls);
	}
	return classes.sort((a, b) => order(a[0]) - order(b[0]) || gval(b[0][0]) - gval(a[0][0]));
}

// --- Characters and the McKay graph ------------------------------------------------

export interface McKay {
	classes: { size: number; order: number; re: Gold }[];
	irreps: { dim: number; chi: number[]; from: string }[]; // characters on the classes
	adjacency: number[][]; // V ⊗ ρ_i = ⊕ A_ij ρ_j for the defining 2-dim representation V
	sumSquares: number;
}

// Character of the (n+1)-dim irreducible representation Sym^n of SU(2) at an
// element with real part w = cos θ: sin((n+1)θ)/sin θ
export function su2Character(n: number, w: number): number {
	if (Math.abs(w - 1) < 1e-12) return n + 1;
	if (Math.abs(w + 1) < 1e-12) return (n % 2 ? -1 : 1) * (n + 1);
	const t = Math.acos(Math.max(-1, Math.min(1, w)));
	return Math.sin((n + 1) * t) / Math.sin(t);
}

// The irreducible characters of a finite subgroup of SU(2) whose characters are
// real (true for 2I), found McKay's way: restrict Sym^n for n = 0, 1, 2, …,
// remove the irreducibles already found, and keep what is new. A remainder of
// norm 2 is two new irreducibles at once; it is split later, when one of its
// halves turns up on its own.
export function mckay(units: GQ[], maxN = 40): McKay {
	const classes = conjugacyClasses(units).map((c) => ({ size: c.length, order: order(c[0]), re: c[0][0] }));
	const G = units.length;
	const ip = (a: number[], b: number[]): number => classes.reduce((s, c, k) => s + c.size * a[k] * b[k], 0) / G;
	const irreps: { dim: number; chi: number[]; from: string }[] = [];
	let pending: { chi: number[]; from: string }[] = [];
	const reduce = (chi: number[]): number[] => {
		let r = chi.slice();
		for (const ir of irreps) {
			const m = Math.round(ip(r, ir.chi));
			if (m) r = r.map((x, k) => x - m * ir.chi[k]);
		}
		return r;
	};
	const add = (chi: number[], from: string): void => {
		irreps.push({ dim: Math.round(chi[0]), chi: chi.map((x) => (Math.abs(x) < 1e-9 ? 0 : x)), from });
		// Pending norm-2 remainders may now split
		const still: typeof pending = [];
		const freed: typeof pending = [];
		for (const p of pending) {
			const r = reduce(p.chi);
			const n = Math.round(ip(r, r));
			if (n === 1) freed.push({ chi: r, from: p.from });
			else if (n > 1) still.push({ chi: r, from: p.from });
		}
		pending = still;
		for (const f of freed) add(f.chi, f.from);
	};
	const total = classes.length;
	for (let n = 0; n <= maxN && irreps.length < total; n++) {
		const chi = classes.map((c) => su2Character(n, gval(c.re)));
		const r = reduce(chi);
		const norm = Math.round(ip(r, r));
		if (norm === 1) add(r, `Sym${n}`);
		else if (norm >= 2) pending.push({ chi: r, from: `Sym${n}` });
	}
	const V = classes.map((c) => 2 * gval(c.re));
	const adjacency = irreps.map((a) => irreps.map((b) => Math.round(ip(a.chi.map((x, k) => x * V[k]), b.chi)) + 0));
	return { classes, irreps, adjacency, sumSquares: irreps.reduce((s, r) => s + r.dim * r.dim, 0) };
}

// Write x as a + bφ with small integers or halves, for printing characters
export function goldenForm(x: number): string {
	for (let d = 1; d <= 2; d++)
		for (let b = -8; b <= 8; b++) {
			const a = Math.round((x - (b * PHI) / d) * d);
			if (Math.abs(a / d + (b * PHI) / d - x) < 1e-9) return gstr(gold(a * (2 / d), b * (2 / d), 1));
		}
	return x.toFixed(3);
}

// --- E8 from the icosians -----------------------------------------------------------

// The 240 roots: the 120 unit icosians and φ⁻¹ times them. Under the form
// ⟨x, y⟩ = Re(x ȳ) with φ replaced by 1, they have norm 1 and inner products
// in {0, ±½, ±1}: E8 scaled by 1/√2.
export function icosianE8(): { roots: GQ[]; kind: number[] } {
	const units = icosianUnits();
	const inv = gold(-1, 1); // φ⁻¹ = φ − 1
	return { roots: [...units, ...units.map((u) => gqscale(inv, u))], kind: [...units.map(() => 0), ...units.map(() => 1)] };
}

export const e8dot = (a: GQ, b: GQ): number => gtrace1(gqdot(a, b));

// For each root, how many others sit at each inner product; E8 gives 1, 56, 126, 56, 1
export function innerProductProfile(roots: GQ[]): { values: number[]; counts: number[]; uniform: boolean; norms: boolean } {
	const values = [1, 0.5, 0, -0.5, -1];
	let first: number[] | null = null;
	let uniform = true;
	let norms = true;
	for (const a of roots) {
		const counts = values.map(() => 0);
		for (const b of roots) {
			const v = e8dot(a, b);
			const k = values.indexOf(v);
			if (k < 0) uniform = false;
			else counts[k]++;
		}
		if (e8dot(a, a) !== 1) norms = false;
		if (!first) first = counts;
		else if (counts.some((c, k) => c !== first![k])) uniform = false;
	}
	return { values, counts: first!, uniform, norms };
}

// The isometry to R⁸: x ↦ (√(φ/√5) x, √(1/(φ√5)) x^σ), σ the Galois conjugation;
// it turns "replace φ by 1" into the ordinary dot product
export function embedR8(x: GQ): number[] {
	const c1 = Math.sqrt(PHI / Math.sqrt(5)), c2 = Math.sqrt(1 / (PHI * Math.sqrt(5)));
	return [...x.map((t) => c1 * gval(t)), ...x.map((t) => c2 * gval(gconj(t)))];
}

// Simple roots for a generic linear functional, then the Coxeter element as an 8 × 8 matrix
export function coxeterMatrix(vecs: number[][]): { simple: number[][]; c: number[][] } {
	const f = [0.913, 0.402, 0.297, 0.183, 0.151, 0.107, 0.071, 0.037];
	const dot = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);
	const pos = vecs.filter((v) => dot(v, f) > 0);
	// Simple = positive roots that are not the sum of two positive roots
	const isSum = (v: number[]): boolean =>
		pos.some((a) => pos.some((b) => a !== b && v.every((x, i) => Math.abs(x - a[i] - b[i]) < 1e-9)));
	const simple = pos.filter((v) => !isSum(v));
	let c: number[][] = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? 1 : 0)));
	for (const a of simple) {
		const s = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? 1 : 0) - (2 * a[i] * a[j]) / dot(a, a)));
		c = c.map((row) => s[0].map((_, j) => row.reduce((acc, x, k) => acc + x * s[k][j], 0)));
	}
	return { simple, c };
}

// --- Sphere packing densities -------------------------------------------------------

// Volume of the unit ball in R^n
export function ballVolume(n: number): number {
	// V_n = π^{n/2} / Γ(n/2 + 1), with Γ(m + 1) = m! and Γ(m + 3/2) = (1/2)(3/2)…(m + 1/2)·√π
	let g = n % 2 === 0 ? 1 : Math.sqrt(Math.PI);
	for (let k = n % 2 === 0 ? 1 : 0.5; k <= n / 2 + 1e-9; k++) g *= k;
	return Math.PI ** (n / 2) / g;
}

// Record lattice packings (centre density δ = ρⁿ / covolume), with the status of optimality
export const PACKINGS: { n: number; name: string; delta: number; deltaTex: string; status: 'proved' | 'lattice' | 'record'; who?: string }[] = [
	{ n: 1, name: 'ℤ', delta: 1 / 2, deltaTex: '1/2', status: 'proved', who: 'trivial' },
	{ n: 2, name: 'A₂ (hexagonal)', delta: 1 / (2 * Math.sqrt(3)), deltaTex: '1/(2\\sqrt3)', status: 'proved', who: 'Thue 1890, Fejes Tóth 1940' },
	{ n: 3, name: 'D₃ (fcc)', delta: 1 / (4 * Math.SQRT2), deltaTex: '1/(4\\sqrt2)', status: 'proved', who: 'Hales 1998; Flyspeck 2014' },
	{ n: 4, name: 'D₄ (Hurwitz)', delta: 1 / 8, deltaTex: '1/8', status: 'lattice', who: 'best lattice: Korkine–Zolotarev 1872' },
	{ n: 5, name: 'D₅', delta: 1 / (8 * Math.SQRT2), deltaTex: '1/(8\\sqrt2)', status: 'lattice', who: 'best lattice: Korkine–Zolotarev 1877' },
	{ n: 6, name: 'E₆', delta: 1 / (8 * Math.sqrt(3)), deltaTex: '1/(8\\sqrt3)', status: 'lattice', who: 'best lattice: Blichfeldt 1935' },
	{ n: 7, name: 'E₇', delta: 1 / 16, deltaTex: '1/16', status: 'lattice', who: 'best lattice: Blichfeldt 1935' },
	{ n: 8, name: 'E₈ (icosians)', delta: 1 / 16, deltaTex: '1/16', status: 'proved', who: 'Viazovska 2016' },
	{ n: 12, name: 'K₁₂', delta: 1 / 27, deltaTex: '1/27', status: 'record' },
	{ n: 16, name: 'Λ₁₆ (Barnes–Wall)', delta: 1 / 16, deltaTex: '1/16', status: 'record' },
	{ n: 24, name: 'Λ₂₄ (Leech)', delta: 1, deltaTex: '1', status: 'proved', who: 'Cohn–Kumar–Miller–Radchenko–Viazovska 2016' },
];

export const density = (n: number, delta: number): number => delta * ballVolume(n);

// --- q-series with BigInt coefficients ----------------------------------------------

export type Series = bigint[]; // coefficients of q⁰ … q^{N−1}

export function sigma(k: number, n: number): bigint {
	let s = 0n;
	for (let d = 1; d <= n; d++) if (n % d === 0) s += BigInt(d) ** BigInt(k);
	return s;
}

export function eisenstein(k: 4 | 6, N: number): Series {
	const c = k === 4 ? 240n : -504n;
	return Array.from({ length: N }, (_, n) => (n === 0 ? 1n : c * sigma(k - 1, n)));
}

export function smul(a: Series, b: Series): Series {
	const N = Math.min(a.length, b.length);
	const out: Series = new Array(N).fill(0n);
	for (let i = 0; i < N; i++) if (a[i]) for (let j = 0; i + j < N; j++) out[i + j] += a[i] * b[j];
	return out;
}

// Δ = q ∏ (1 − qⁿ)²⁴
export function delta(N: number): Series {
	let p: Series = new Array(N).fill(0n);
	p[0] = 1n;
	for (let n = 1; n < N; n++)
		for (let r = 0; r < 24; r++) {
			const next = p.slice();
			for (let i = n; i < N; i++) next[i] -= p[i - n];
			p = next;
		}
	return [0n, ...p.slice(0, N - 1)];
}

// j = E4³ / Δ, returned as the coefficients of q⁻¹, q⁰, q¹, …
export function jCoefficients(N: number): Series {
	const e4 = eisenstein(4, N + 1);
	const num = smul(smul(e4, e4), e4); // starts 1 + 720q + …
	const d = delta(N + 2).slice(1); // Δ/q = 1 − 24q + …
	// Divide the power series num by d (leading coefficient 1)
	const out: Series = new Array(N).fill(0n);
	for (let n = 0; n < N; n++) {
		let s = num[n];
		for (let k = 1; k <= n; k++) s -= d[k] * out[n - k];
		out[n] = s;
	}
	return out;
}

// Number of E8 vectors of each norm 2n, n < N, counted directly from
// E8 = D8 ∪ (D8 + ½·1): integer vectors with even coordinate sum, and
// half-odd vectors whose coordinate sum is even
export function e8Counts(N: number): Series {
	const maxNorm4 = 8 * (N - 1); // norms measured in quarters: Σ (2y_i)² = 4·norm
	// dp over coordinates: key (quarter-norm, sum of 2y_i mod 4)
	const run = (odd: boolean): bigint[] => {
		let dp = new Map<string, bigint>([['0,0', 1n]]);
		const R = Math.floor(Math.sqrt(maxNorm4)) + 1;
		for (let c = 0; c < 8; c++) {
			const next = new Map<string, bigint>();
			for (const [key, cnt] of dp) {
				const [nm, s] = key.split(',').map(Number);
				for (let t = -R; t <= R; t++) {
					if (Math.abs(t) % 2 !== (odd ? 1 : 0)) continue;
					const n2 = nm + t * t;
					if (n2 > maxNorm4) continue;
					const k = `${n2},${(((s + t) % 4) + 4) % 4}`;
					next.set(k, (next.get(k) ?? 0n) + cnt);
				}
			}
			dp = next;
		}
		const out: bigint[] = new Array(N).fill(0n);
		for (const [key, cnt] of dp) {
			const [nm, s] = key.split(',').map(Number);
			// coordinate sum Σ y_i = (Σ t_i)/2 must be even ⇔ Σ t_i ≡ 0 (mod 4)
			if (s !== 0 || nm % 8 !== 0) continue;
			out[nm / 8] += cnt;
		}
		return out;
	};
	const a = run(false), b = run(true);
	return a.map((x, i) => x + b[i]);
}

// Leech theta series: the unique weight-12 form 1 + 0·q + … , θ = E4³ − 720 Δ
export function leechTheta(N: number): Series {
	const e4 = eisenstein(4, N);
	const e43 = smul(smul(e4, e4), e4);
	const d = delta(N);
	return e43.map((x, i) => x - 720n * d[i]);
}

// θ(it) = Σ c_n e^{−2π n t} for a series in q = e^{2πiτ}
export const thetaAt = (c: Series, t: number): number => c.reduce((s, x, n) => s + Number(x) * Math.exp(-2 * Math.PI * n * t), 0);

// --- The Golay code from the icosahedron --------------------------------------------

// Icosahedron: vertex 0 on top, 1–5 the upper ring, 6–10 the lower ring
// (lower k sits between upper k and upper k+1), 11 at the bottom
export function icosahedronEdges(): [number, number][] {
	const e: [number, number][] = [];
	for (let k = 0; k < 5; k++) {
		const u = 1 + k, u1 = 1 + ((k + 1) % 5), l = 6 + k, l1 = 6 + ((k + 1) % 5);
		e.push([0, u], [u, u1], [u, l], [u1, l], [l, l1], [l, 11]);
	}
	return e;
}

// Generator rows [I | J − A]: codeword bits 0–11 are a set S of vertices, bit
// 12 + v says whether an odd number of vertices of S are not neighbours of v
// (counting v itself). Codewords are 24-bit masks.
export function golayCode(): number[] {
	const adj = Array.from({ length: 12 }, () => new Array<number>(12).fill(0));
	for (const [a, b] of icosahedronEdges()) adj[a][b] = adj[b][a] = 1;
	const rows = Array.from({ length: 12 }, (_, i) => {
		let m = 1 << i;
		for (let v = 0; v < 12; v++) if (!adj[i][v]) m |= 1 << (12 + v);
		return m;
	});
	const words: number[] = [];
	for (let s = 0; s < 4096; s++) {
		let w = 0;
		for (let i = 0; i < 12; i++) if ((s >> i) & 1) w ^= rows[i];
		words.push(w);
	}
	return words;
}

export const popcount = (x: number): number => {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
};

export function weightDistribution(words: number[]): number[] {
	const d = new Array<number>(25).fill(0);
	for (const w of words) d[popcount(w)]++;
	return d;
}

// Every 5-set of the 24 points lies in exactly one octad: S(5, 8, 24)
export function steinerCheck(words: number[]): { octads: number; fiveSets: number; covered: number; exact: boolean } {
	const octads = words.filter((w) => popcount(w) === 8);
	const seen = new Map<number, number>();
	for (const o of octads) {
		const pts: number[] = [];
		for (let i = 0; i < 24; i++) if ((o >> i) & 1) pts.push(i);
		for (let a = 0; a < 8; a++)
			for (let b = a + 1; b < 8; b++)
				for (let c = b + 1; c < 8; c++)
					for (let d = c + 1; d < 8; d++)
						for (let e = d + 1; e < 8; e++) {
							const m = (1 << pts[a]) | (1 << pts[b]) | (1 << pts[c]) | (1 << pts[d]) | (1 << pts[e]);
							seen.set(m, (seen.get(m) ?? 0) + 1);
						}
	}
	let exact = true;
	for (const v of seen.values()) if (v !== 1) exact = false;
	return { octads: octads.length, fiveSets: 42504, covered: seen.size, exact: exact && seen.size === 42504 };
}

export const octadThrough = (words: number[], five: number): number | undefined =>
	words.find((w) => popcount(w) === 8 && (w & five) === five);

// Leech lattice vectors of minimal norm (32 in the √8-scaled integer model),
// counted shape by shape from the code, with the membership rules checked:
// even type: positions ≡ 2 (mod 4) form a codeword, sum ≡ 0 (mod 8);
// odd type: positions ≡ 3 (mod 4) form a codeword, sum ≡ 4 (mod 8)
export function leechMinimal(words: number[]): { shape: string; count: number }[] {
	const inCode = new Set(words);
	const mod = (a: number, m: number): number => ((a % m) + m) % m;
	const member = (x: number[]): boolean => {
		const odd = mod(x[0], 2);
		if (x.some((t) => mod(t, 2) !== odd)) return false;
		let mask = 0;
		for (let i = 0; i < 24; i++) if (mod(x[i], 4) === (odd ? 3 : 2)) mask |= 1 << i;
		const s = x.reduce((a, b) => a + b, 0);
		return inCode.has(mask) && mod(s, 8) === (odd ? 4 : 0);
	};
	// (±4, ±4, 0²²)
	let c44 = 0;
	for (let i = 0; i < 24; i++)
		for (let j = i + 1; j < 24; j++)
			for (const a of [4, -4])
				for (const b of [4, -4]) {
					const x = new Array<number>(24).fill(0);
					x[i] = a;
					x[j] = b;
					if (member(x)) c44++;
				}
	// (±2⁸, 0¹⁶) on any 8 positions: only octads can pass, so try octads and all sign patterns
	let c2 = 0;
	for (const o of words.filter((w) => popcount(w) === 8)) {
		const pts: number[] = [];
		for (let i = 0; i < 24; i++) if ((o >> i) & 1) pts.push(i);
		for (let s = 0; s < 256; s++) {
			const x = new Array<number>(24).fill(0);
			pts.forEach((p, k) => (x[p] = (s >> k) & 1 ? -2 : 2));
			if (member(x)) c2++;
		}
	}
	// (±3, ±1²³): for each position and each codeword there is one candidate
	let c3 = 0;
	for (let p = 0; p < 24; p++)
		for (const c of words) {
			const x = Array.from({ length: 24 }, (_, i) => (i === p ? ((c >> i) & 1 ? 3 : -3) : (c >> i) & 1 ? -1 : 1));
			if (member(x)) c3++;
		}
	return [
		{ shape: '(±2⁸, 0¹⁶)', count: c2 },
		{ shape: '(∓3, ±1²³)', count: c3 },
		{ shape: '(±4², 0²²)', count: c44 },
	];
}

// --- The sporadic groups -------------------------------------------------------------

export type Family = 'Mathieu' | 'Leech' | 'Monster' | 'Pariah';

export interface Sporadic {
	name: string;
	family: Family;
	factors: [number, number][]; // prime, exponent
	order: string; // decimal, as published in the ATLAS (checked against the factors)
	found: string;
	lives: string;
}

export const SPORADICS: Sporadic[] = [
	{ name: 'M11', family: 'Mathieu', factors: [[2, 4], [3, 2], [5, 1], [11, 1]], order: '7920', found: 'Mathieu 1861', lives: 'stabiliser of a point in M12' },
	{ name: 'M12', family: 'Mathieu', factors: [[2, 6], [3, 3], [5, 1], [11, 1]], order: '95040', found: 'Mathieu 1861', lives: 'sharply 5-transitive on 12 points; 2·M12 is the automorphism group of the ternary Golay code' },
	{ name: 'M22', family: 'Mathieu', factors: [[2, 7], [3, 2], [5, 1], [7, 1], [11, 1]], order: '443520', found: 'Mathieu 1861–73', lives: 'fixes two of the 24 points in M24' },
	{ name: 'M23', family: 'Mathieu', factors: [[2, 7], [3, 2], [5, 1], [7, 1], [11, 1], [23, 1]], order: '10200960', found: 'Mathieu 1861–73', lives: 'fixes one of the 24 points in M24' },
	{ name: 'M24', family: 'Mathieu', factors: [[2, 10], [3, 3], [5, 1], [7, 1], [11, 1], [23, 1]], order: '244823040', found: 'Mathieu 1861–73', lives: 'automorphisms of the binary Golay code and of S(5, 8, 24)' },
	{ name: 'Co1', family: 'Leech', factors: [[2, 21], [3, 9], [5, 4], [7, 2], [11, 1], [13, 1], [23, 1]], order: '4157776806543360000', found: 'Conway 1968', lives: 'automorphisms of the Leech lattice modulo ±1' },
	{ name: 'Co2', family: 'Leech', factors: [[2, 18], [3, 6], [5, 3], [7, 1], [11, 1], [23, 1]], order: '42305421312000', found: 'Conway 1968', lives: 'fixes a Leech vector of norm 4 (type 2)' },
	{ name: 'Co3', family: 'Leech', factors: [[2, 10], [3, 7], [5, 3], [7, 1], [11, 1], [23, 1]], order: '495766656000', found: 'Conway 1968', lives: 'fixes a Leech vector of norm 6 (type 3)' },
	{ name: 'HS', family: 'Leech', factors: [[2, 9], [3, 2], [5, 3], [7, 1], [11, 1]], order: '44352000', found: 'Higman–Sims 1968', lives: 'fixes a 2-3-3 triangle in the Leech lattice' },
	{ name: 'McL', family: 'Leech', factors: [[2, 7], [3, 6], [5, 3], [7, 1], [11, 1]], order: '898128000', found: 'McLaughlin 1969', lives: 'fixes a 2-2-3 triangle in the Leech lattice' },
	{ name: 'Suz', family: 'Leech', factors: [[2, 13], [3, 7], [5, 2], [7, 1], [11, 1], [13, 1]], order: '448345497600', found: 'Suzuki 1969', lives: '6·Suz acts on the Leech lattice viewed over the Eisenstein integers' },
	{ name: 'J2', family: 'Leech', factors: [[2, 7], [3, 3], [5, 2], [7, 1]], order: '604800', found: 'Hall–Janko 1968', lives: 'a rank-3 graph on 100 vertices; J2 ⊂ G₂(4) ⊂ Suz (the Suzuki chain), and (A₅ × J2):2 is a maximal subgroup of Co1' },
	{ name: 'M', family: 'Monster', factors: [[2, 46], [3, 20], [5, 9], [7, 6], [11, 2], [13, 3], [17, 1], [19, 1], [23, 1], [29, 1], [31, 1], [41, 1], [47, 1], [59, 1], [71, 1]], order: '808017424794512875886459904961710757005754368000000000', found: 'Fischer, Griess 1973; constructed by Griess 1982', lives: 'automorphisms of the 196884-dim Griess algebra and of the moonshine module' },
	{ name: 'B', family: 'Monster', factors: [[2, 41], [3, 13], [5, 6], [7, 2], [11, 1], [13, 1], [17, 1], [19, 1], [23, 1], [31, 1], [47, 1]], order: '4154781481226426191177580544000000', found: 'Fischer 1973; Leon–Sims 1977', lives: 'centraliser of an involution in M is 2·B' },
	{ name: 'Fi24′', family: 'Monster', factors: [[2, 21], [3, 16], [5, 2], [7, 3], [11, 1], [13, 1], [17, 1], [23, 1], [29, 1]], order: '1255205709190661721292800', found: 'Fischer 1971', lives: 'centraliser of an element of order 3 (class 3A) in M is 3·Fi24′' },
	{ name: 'Fi23', family: 'Monster', factors: [[2, 18], [3, 13], [5, 2], [7, 1], [11, 1], [13, 1], [17, 1], [23, 1]], order: '4089470473293004800', found: 'Fischer 1971', lives: '3-transposition group, inside B' },
	{ name: 'Fi22', family: 'Monster', factors: [[2, 17], [3, 9], [5, 2], [7, 1], [11, 1], [13, 1]], order: '64561751654400', found: 'Fischer 1971', lives: '3-transposition group, inside ²E₆(2); S₃ × Fi22:2 is a maximal subgroup of B' },
	{ name: 'Th', family: 'Monster', factors: [[2, 15], [3, 10], [5, 3], [7, 2], [13, 1], [19, 1], [31, 1]], order: '90745943887872000', found: 'Thompson 1976; Smith', lives: 'centraliser of an element of order 3 in M is 3 × Th' },
	{ name: 'HN', family: 'Monster', factors: [[2, 14], [3, 6], [5, 6], [7, 1], [11, 1], [19, 1]], order: '273030912000000', found: 'Harada–Norton 1976', lives: 'centraliser of an element of order 5 in M is 5 × HN' },
	{ name: 'He', family: 'Monster', factors: [[2, 10], [3, 3], [5, 2], [7, 3], [17, 1]], order: '4030387200', found: 'Held 1969', lives: 'centraliser of an element of order 7 in M is 7 × He' },
	{ name: 'J1', family: 'Pariah', factors: [[2, 3], [3, 1], [5, 1], [7, 1], [11, 1], [19, 1]], order: '175560', found: 'Janko 1965', lives: 'inside G₂(11); the first new sporadic group since Mathieu' },
	{ name: 'J3', family: 'Pariah', factors: [[2, 7], [3, 5], [5, 1], [17, 1], [19, 1]], order: '50232960', found: 'Janko 1968; Higman–McKay 1969', lives: 'its triple cover has a 9-dim representation over GF(4)' },
	{ name: 'J4', family: 'Pariah', factors: [[2, 21], [3, 3], [5, 1], [7, 1], [11, 3], [23, 1], [29, 1], [31, 1], [37, 1], [43, 1]], order: '86775571046077562880', found: 'Janko 1976', lives: 'a 112-dim representation over GF(2)' },
	{ name: 'O′N', family: 'Pariah', factors: [[2, 9], [3, 4], [5, 1], [7, 3], [11, 1], [19, 1], [31, 1]], order: '460815505920', found: 'O’Nan 1976', lives: 'predicted from its involution centraliser 4·L₃(4):2' },
	{ name: 'Ru', family: 'Pariah', factors: [[2, 14], [3, 3], [5, 3], [7, 1], [13, 1], [29, 1]], order: '145926144000', found: 'Rudvalis 1972; Conway–Wales 1973', lives: '2·Ru acts on a 28-dim lattice over the Gaussian integers' },
	{ name: 'Ly', family: 'Pariah', factors: [[2, 8], [3, 7], [5, 6], [7, 1], [11, 1], [31, 1], [37, 1], [67, 1]], order: '51765179004000000', found: 'Lyons 1972; Sims 1973', lives: 'existence proved by Sims by computer; smallest faithful representation 111-dim over GF(5)' },
];

export const orderFromFactors = (f: [number, number][]): bigint => f.reduce((s, [p, e]) => s * BigInt(p) ** BigInt(e), 1n);

// Dimensions of the smallest irreducible representations of the Monster,
// χ₁ … χ₆ (ATLAS; OEIS A001379)
export const MONSTER_DIMS = [1n, 196883n, 21296876n, 842609326n, 18538750076n, 19360062527n];

// The graded pieces V_n of the moonshine module, n = 1 … 4, as sums of Monster
// irreducibles: parts are [multiplicity, index into MONSTER_DIMS]. These are
// the actual module decompositions (Conway–Norton 1979; McKay–Strauss 1990,
// tabulated in OEIS A055791), not just some way of writing the number: from
// q⁴ on, the dimensions satisfy relations such as χ₁ − χ₃ + χ₄ + χ₅ − χ₆ = 0,
// so the coefficient alone does not determine the decomposition.
export const MOONSHINE: { n: number; parts: [number, number][] }[] = [
	{ n: 1, parts: [[1, 0], [1, 1]] },
	{ n: 2, parts: [[1, 0], [1, 1], [1, 2]] },
	{ n: 3, parts: [[2, 0], [2, 1], [1, 2], [1, 3]] },
	{ n: 4, parts: [[2, 0], [3, 1], [2, 2], [1, 3], [1, 5]] },
];

// Greedy split of a coefficient into the dimensions above, largest first: what
// the number alone suggests. It agrees with the module up to q³ and fails at q⁴.
export function greedyParts(c: bigint, dims: bigint[] = MONSTER_DIMS.slice(0, 5)): [number, number][] {
	const out: [number, number][] = [];
	let r = c;
	for (let k = dims.length - 1; k >= 0; k--) {
		const m = r / dims[k];
		if (m > 0n) out.unshift([Number(m), k]);
		r -= m * dims[k];
	}
	return out;
}
