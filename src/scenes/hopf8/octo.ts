// The algebra behind the #hopf8 lab demo (no DOM). The Hopf maps
//   S^{d−1} → S^{2d−1} → S^d,   (a, b) ↦ (2 ā b, |a|² − |b|²),   d = 2, 4, 8,
// with K = ℂ, ℍ, 𝕆 built by Cayley–Dickson doubling. The fibre through (a, b)
// is the line {(α, α s) : α ∈ K} of slope s = a⁻¹ b (Baez, The Octonions,
// §3.1). In ℍ that is the orbit {(u a, u b)}; in 𝕆 it is not, and the orbit
// drifts across fibres. Also: the 3-sphere slices on which the fibration is
// the complex one, principal angles between a fibre and a slice, the linking
// certificates (Gauss integral, one transverse intersection with a disc), the
// frames x ↦ x eᵢ on S^{d−1}, and Radon–Hurwitz fields from Clifford matrices.

export type Vec = number[];

export const dot = (a: Vec, b: Vec): number => {
	let s = 0;
	for (let i = 0; i < a.length; i++) s += a[i] * b[i];
	return s;
};
export const add = (a: Vec, b: Vec): Vec => a.map((x, i) => x + b[i]);
export const sub = (a: Vec, b: Vec): Vec => a.map((x, i) => x - b[i]);
export const scale = (c: number, a: Vec): Vec => a.map((x) => c * x);
export const norm2 = (a: Vec): number => dot(a, a);
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));
export const normalize = (a: Vec): Vec => scale(1 / norm(a), a);
export const unit = (n: number, i: number): Vec => Array.from({ length: n }, (_, j) => (j === i ? 1 : 0));
export const conj = (x: Vec): Vec => x.map((t, i) => (i ? -t : t));
export const inv = (x: Vec): Vec => scale(1 / norm2(x), conj(x));

export const NAMES: Record<number, string> = { 1: 'ℝ', 2: 'ℂ', 4: 'ℍ', 8: '𝕆', 16: '𝕊' };

// --- Cayley–Dickson multiplication --------------------------------------------------------

// (a, b)(c, d) = (ac − d̄ b, d a + b c̄); used once per dimension to build a table
function cdMul(x: Vec, y: Vec): Vec {
	const n = x.length;
	if (n === 1) return [x[0] * y[0]];
	const h = n / 2;
	const a = x.slice(0, h), b = x.slice(h), c = y.slice(0, h), d = y.slice(h);
	return [...sub(cdMul(a, c), cdMul(conj(d), b)), ...add(cdMul(d, a), cdMul(b, conj(c)))];
}

// e_i e_j = sign · e_idx
const tables = new Map<number, { sign: Int8Array; idx: Uint8Array }>();
function table(n: number): { sign: Int8Array; idx: Uint8Array } {
	let t = tables.get(n);
	if (t) return t;
	const sign = new Int8Array(n * n), idx = new Uint8Array(n * n);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			const p = cdMul(unit(n, i), unit(n, j));
			const k = p.findIndex((v) => v !== 0);
			sign[i * n + j] = p[k];
			idx[i * n + j] = k;
		}
	t = { sign, idx };
	tables.set(n, t);
	return t;
}

// Product in the Cayley–Dickson algebra of dimension x.length (1, 2, 4, 8, 16).
// Integer inputs give exact integer outputs.
export function mul(x: Vec, y: Vec): Vec {
	const n = x.length;
	const { sign, idx } = table(n);
	const out = new Array<number>(n).fill(0);
	for (let i = 0; i < n; i++) {
		const xi = x[i];
		if (!xi) continue;
		for (let j = 0; j < n; j++) {
			const yj = y[j];
			if (!yj) continue;
			out[idx[i * n + j]] += sign[i * n + j] * xi * yj;
		}
	}
	return out;
}

// [x, y, z] = (xy)z − x(yz)
export const associator = (x: Vec, y: Vec, z: Vec): Vec => sub(mul(mul(x, y), z), mul(x, mul(y, z)));

// --- The Hopf map and its fibres ------------------------------------------------------------

// h(a, b) = (2 ā b, |a|² − |b|²) ∈ K × ℝ = ℝ^{d+1}; homogeneous of degree 2,
// so |h| = |a|² + |b|² because |ā b| = |a||b|
export const hopf = (a: Vec, b: Vec): Vec => [...scale(2, mul(conj(a), b)), norm2(a) - norm2(b)];

// Inverse stereographic projection K → S^d: the image of the line of slope s
export const slopeToBase = (s: Vec): Vec => {
	const n = 1 + norm2(s);
	return [...scale(2 / n, s), (2 - n) / n];
};

// Slope of the fibre over a point (v, t) of S^d, null for the south pole t = −1
export function baseToSlope(p: Vec): Vec | null {
	const d = p.length - 1;
	const t = p[d];
	if (1 + t < 1e-12) return null;
	return scale(1 / (1 + t), p.slice(0, d));
}

// The point (α, α s)/|(α, α s)| of S^{2d−1}; s = null is the line {(0, β)}
export function fibrePoint(s: Vec | null, alpha: Vec): Vec {
	if (!s) return [...alpha.map(() => 0), ...normalize(alpha)];
	const p = [...alpha, ...mul(alpha, s)];
	return scale(1 / norm(p), p);
}

export const split = (p: Vec): [Vec, Vec] => [p.slice(0, p.length / 2), p.slice(p.length / 2)];

// Naive orbit (u a, u b) against the line point (u a, (u a) s), s = a⁻¹ b.
// For |a|² + |b|² = 1 and |u| = 1 both are unit vectors; the drift is how far
// their images move from h(a, b) on S^d.
export function drifts(a: Vec, b: Vec, u: Vec): { naive: number; line: number } {
	const h0 = hopf(a, b);
	const ua = mul(u, a);
	const s = mul(inv(a), b);
	return { naive: norm(sub(hopf(ua, mul(u, b)), h0)), line: norm(sub(hopf(ua, mul(ua, s)), h0)) };
}

// Exact integer form of the same comparison, for any integer a ≠ 0, b, u:
//   naive: h(u a, u b) − |u|² h(a, b)                 (zero in ℍ, not in 𝕆)
//   line:  h(|a|² u a, (u a)(ā b)) − |u|²|a|⁴ h(a, b)  (zero in every K)
// The second point is (α, α s) with α = |a|² u a and s = ā b / |a|².
export function exactDefects(a: Vec, b: Vec, u: Vec): { naive: Vec; line: Vec } {
	const ua = mul(u, a), na = norm2(a), nu = norm2(u);
	const h0 = hopf(a, b);
	const naive = sub(hopf(ua, mul(u, b)), scale(nu, h0));
	const line = sub(hopf(scale(na, ua), mul(ua, mul(conj(a), b))), scale(nu * na * na, h0));
	return { naive, line };
}

// Orthonormal basis of the subalgebra generated by a and b: span{1, a, b, ab}
// (associative by Artin's theorem, so a copy of ℝ, ℂ or ℍ)
export function subalgebraBasis(a: Vec, b: Vec): Vec[] {
	return gramSchmidt([unit(a.length, 0), a, b, mul(a, b)]);
}

export function gramSchmidt(vs: Vec[], tol = 1e-9): Vec[] {
	const out: Vec[] = [];
	for (const v of vs) {
		let w = v.slice();
		for (const e of out) w = sub(w, scale(dot(w, e), e));
		const l = norm(w);
		if (l > tol) out.push(scale(1 / l, w));
	}
	return out;
}

// A unit vector orthogonal to the given orthonormal vectors, from the
// standard basis; null if they already span
export function orthogonalUnit(basis: Vec[], n: number): Vec | null {
	for (let i = 0; i < n; i++) {
		const g = gramSchmidt([...basis, unit(n, i)]);
		if (g.length > basis.length) return g[basis.length];
	}
	return null;
}

// --- Slices: a 3-sphere on which the fibration is the complex one ---------------------------

// For a unit imaginary e_K and a unit p, W = ℂ_K ⊕ ℂ_K p ⊂ K². Every 2-plane of
// slopes P is ℂ_K p for some K, p (P p̄ ∋ 1 is a complex line, and
// (y p̄) p = y by alternativity). For s ∈ P and α ∈ ℂ_K, α s = (α z) p lies in
// ℂ_K p because α, z, p sit in the associative subalgebra generated by e_K and
// p. So each fibre over P ∪ {∞} meets the 3-sphere S(W) in a great circle, and
// no other fibre meets it.
export function sliceBasis(d: number, K: number, p: Vec): Vec[] {
	const z = new Array<number>(d).fill(0);
	const eK = unit(d, K);
	return [[...unit(d, 0), ...z], [...eK, ...z], [...z, ...p], [...z, ...mul(eK, p)]];
}

// Slope s = (z₀ + z₁ e_K) p of a point (X, Y, Z) of the base 2-sphere Σ ⊂ S^d
export function sigmaSlope(X: number, Y: number, Z: number, K: number, p: Vec): Vec | null {
	if (1 + Z < 1e-12) return null;
	const z0 = X / (1 + Z), z1 = Y / (1 + Z);
	return add(scale(z0, p), scale(z1, mul(unit(p.length, K), p)));
}

// Coordinates of a point of K² in the basis W, and the part of it outside W
export function coords(W: Vec[], q: Vec): { c: Vec; off: number } {
	const c = W.map((w) => dot(w, q));
	let r = q.slice();
	W.forEach((w, k) => (r = sub(r, scale(c[k], w))));
	return { c, off: norm(r) };
}

// Orthonormal basis (e_j, e_j s)/√(1 + |s|²) of the line of slope s
// (right multiplication by s scales lengths by |s|, so it is orthonormal)
export function lineBasis(s: Vec | null, d: number): Vec[] {
	const z = new Array<number>(d).fill(0);
	if (!s) return Array.from({ length: d }, (_, j) => [...z, ...unit(d, j)]);
	const r = 1 / Math.sqrt(1 + norm2(s));
	return Array.from({ length: d }, (_, j) => scale(r, [...unit(d, j), ...mul(unit(d, j), s)]));
}

// Eigen-decomposition of a symmetric matrix by cyclic Jacobi rotations:
// eigenvalues descending, with unit eigenvectors
export function symEigVec(A: number[][]): { values: number[]; vectors: Vec[] } {
	const n = A.length;
	const a = A.map((r) => r.slice());
	const V = A.map((_, i) => unit(n, i));
	for (let sweep = 0; sweep < 60; sweep++) {
		let off = 0;
		for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
		if (off < 1e-30) break;
		for (let p = 0; p < n; p++)
			for (let q = p + 1; q < n; q++) {
				if (Math.abs(a[p][q]) < 1e-300) continue;
				const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
				const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
				const c = 1 / Math.sqrt(t * t + 1), s = t * c;
				for (let k = 0; k < n; k++) {
					const akp = a[k][p], akq = a[k][q];
					a[k][p] = c * akp - s * akq;
					a[k][q] = s * akp + c * akq;
					const vkp = V[k][p], vkq = V[k][q];
					V[k][p] = c * vkp - s * vkq;
					V[k][q] = s * vkp + c * vkq;
				}
				for (let k = 0; k < n; k++) {
					const apk = a[p][k], aqk = a[q][k];
					a[p][k] = c * apk - s * aqk;
					a[q][k] = s * apk + c * aqk;
				}
			}
	}
	const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
	return { values: order.map((i) => a[i][i]), vectors: order.map((i) => V.map((row) => row[i])) };
}

export const symEig = (A: number[][]): number[] => symEigVec(A).values;

// Principal angles between the fibre (a d-plane) and W (a 4-plane): cosines
// descending, and the great circle of the fibre nearest to S(W), spanned by
// the first two principal vectors u, v. The fibre meets S(W) in a great
// circle iff the first two cosines are 1, and misses it iff the first is < 1.
export function principal(s: Vec | null, W: Vec[]): { cos: number[]; u: Vec; v: Vec } {
	const B = lineBasis(s, W[0].length / 2);
	const M = W.map((w) => B.map((b) => dot(w, b))); // 4 × d
	const G = B.map((_, i) => B.map((_, j) => M.reduce((acc, row) => acc + row[i] * row[j], 0))); // MᵀM, d × d
	const { values, vectors } = symEigVec(G);
	const lift = (x: Vec): Vec => B.reduce((acc, b, i) => add(acc, scale(x[i], b)), new Array<number>(B[0].length).fill(0));
	return {
		cos: values.slice(0, 4).map((x) => Math.sqrt(Math.max(0, Math.min(1, x)))),
		u: lift(vectors[0]),
		v: lift(vectors[1]),
	};
}

export const principalCosines = (s: Vec | null, W: Vec[]): number[] => principal(s, W).cos;

// --- Linking ----------------------------------------------------------------------------------

export type V3 = [number, number, number];

// Gauss linking integral (1/4π) ∮∮ (x − y)·(dx × dy)/|x − y|³ of two closed
// polylines in ℝ³, midpoint rule on every pair of segments
export function gaussLinking(A: V3[], B: V3[]): number {
	let sum = 0;
	for (let i = 0; i < A.length; i++) {
		const a0 = A[i], a1 = A[(i + 1) % A.length];
		const da = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]];
		const ma = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (a0[2] + a1[2]) / 2];
		for (let j = 0; j < B.length; j++) {
			const b0 = B[j], b1 = B[(j + 1) % B.length];
			const db = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]];
			const r = [ma[0] - (b0[0] + b1[0]) / 2, ma[1] - (b0[1] + b1[1]) / 2, ma[2] - (b0[2] + b1[2]) / 2];
			const cx = da[1] * db[2] - da[2] * db[1], cy = da[2] * db[0] - da[0] * db[2], cz = da[0] * db[1] - da[1] * db[0];
			const l = Math.hypot(r[0], r[1], r[2]);
			sum += (r[0] * cx + r[1] * cy + r[2] * cz) / (l * l * l);
		}
	}
	return sum / (4 * Math.PI);
}

// Determinant by Gaussian elimination with partial pivoting
export function det(M: number[][]): number {
	const a = M.map((r) => r.slice());
	const n = a.length;
	let d = 1;
	for (let c = 0; c < n; c++) {
		let p = c;
		for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
		if (Math.abs(a[p][c]) < 1e-300) return 0;
		if (p !== c) ([a[p], a[c]] = [a[c], a[p]], (d = -d));
		d *= a[c][c];
		for (let r = c + 1; r < n; r++) {
			const f = a[r][c] / a[c][c];
			for (let k = c; k < n; k++) a[r][k] -= f * a[c][k];
		}
	}
	return d;
}

// The fibre F₀ = {(α, 0)} over the north pole bounds the d-disc
//   D = {(α, √(1 − |α|²)) : |α| ≤ 1}   (second coordinate real, ≥ 0).
// The line of slope s ≠ 0 meets D where α s is a positive real, i.e. only at
// α ∝ s⁻¹ = s̄/|s|²: one point. Transversality: the 2d × 2d matrix [P, the d
// tangents of D, the d − 1 tangents (β eⱼ, (β eⱼ) s) of the fibre] is
// invertible. With orthonormal tangents its determinant measures how far
// from tangent the two are (1 = orthogonal); its sign is the local intersection number, so lk(F₀, F_s) = ±1.
export function discCertificate(s: Vec): { point: Vec; onDisc: number; onFibre: number; ndet: number } {
	const d = s.length;
	const point = fibrePoint(s, conj(s));
	const [al, second] = split(point);
	const sigma = second[0];
	const onDisc = Math.abs(norm2(al) + sigma * sigma - 1) + norm(second.slice(1));
	const onFibre = norm(sub(second, mul(al, s)));
	// Tangents of D, orthonormalised (Gram–Schmidt keeps the orientation);
	// those of the fibre are orthonormal already, since |β eⱼ|²(1 + |s|²) = 1
	const discT: Vec[] = [];
	for (let i = 0; i < d; i++) {
		const t = new Array<number>(2 * d).fill(0);
		t[i] = 1;
		t[d] = -al[i] / sigma;
		discT.push(t);
	}
	const fibreT: Vec[] = [];
	for (let j = 1; j < d; j++) {
		const g = mul(al, unit(d, j));
		fibreT.push([...g, ...mul(g, s)]);
	}
	const cols = [point, ...gramSchmidt(discT, 0), ...fibreT];
	const M = Array.from({ length: 2 * d }, (_, r) => cols.map((c) => c[r]));
	return { point, onDisc, onFibre, ndet: det(M) };
}

// --- Frames on spheres ------------------------------------------------------------------------

// Gram matrix of {x, x e₁, …, x e_{n−1}} minus the identity, largest entry.
// Zero for ℂ, ℍ, 𝕆 (|x y| = |x||y|), not for the sedenions.
export function frameDefect(x: Vec): number {
	const n = x.length;
	const vs = [x, ...Array.from({ length: n - 1 }, (_, i) => mul(x, unit(n, i + 1)))];
	let worst = 0;
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) worst = Math.max(worst, Math.abs(dot(vs[i], vs[j]) - (i === j ? 1 : 0)));
	return worst;
}

// Radon–Hurwitz number: n = odd · 2^{c + 4d}, 0 ≤ c ≤ 3, gives ρ(n) = 2^c + 8d.
// S^{n−1} has ρ(n) − 1 independent vector fields and no more (Adams 1962).
export function radonHurwitz(n: number): { b: number; c: number; d: number; odd: number; rho: number } {
	let b = 0, odd = n;
	while (odd % 2 === 0) (odd /= 2, b++);
	const c = b % 4, d = (b - c) / 4;
	return { b, c, d, odd, rho: 2 ** c + 8 * d };
}

// Real "Pauli" matrices; tensor words in them are orthogonal ±1 matrices
const PAULI: Record<string, number[]> = { I: [1, 0, 0, 1], P: [0, 1, 1, 0], Q: [1, 0, 0, -1], J: [0, -1, 1, 0] };

// Two words anticommute iff an odd number of positions hold distinct non-I
// letters; a word is skew iff it has an odd number of J's
const anticommute = (u: string, v: string): boolean => {
	let k = 0;
	for (let i = 0; i < u.length; i++) if (u[i] !== 'I' && v[i] !== 'I' && u[i] !== v[i]) k++;
	return k % 2 === 1;
};

// Mutually anticommuting skew words of length k, a largest set found by
// backtracking. Each word A satisfies Aᵀ = −A, A² = −1, so x ↦ A x are
// orthonormal tangent fields on S^{2^k − 1}.
export function cliffordWords(k: number, target: number): string[] {
	const words: string[] = [];
	const rec = (w: string): void => {
		if (w.length === k) {
			if ([...w].filter((c) => c === 'J').length % 2) words.push(w);
			return;
		}
		for (const c of 'IPQJ') rec(w + c);
	};
	rec('');
	let best: string[] = [];
	const grow = (chosen: string[], cands: string[]): boolean => {
		if (chosen.length > best.length) best = chosen.slice();
		if (best.length >= target) return true;
		if (chosen.length + cands.length <= best.length) return false;
		for (let i = 0; i < cands.length; i++) {
			const w = cands[i];
			if (grow([...chosen, w], cands.slice(i + 1).filter((v) => anticommute(w, v)))) return true;
		}
		return false;
	};
	grow([], words);
	return best;
}

// Product of two words up to sign (letters multiply like ±I, P, Q, J)
const LETTER: Record<string, string> = { II: 'I', PP: 'I', QQ: 'I', JJ: 'I', PQ: 'J', QP: 'J', PJ: 'Q', JP: 'Q', QJ: 'P', JQ: 'P' };
const wordProduct = (u: string, v: string): string =>
	[...u].map((c, i) => (c === 'I' ? v[i] : v[i] === 'I' ? c : LETTER[c + v[i]])).join('');

// Words for S^{2^k − 1}: a search for k ≤ 4, then Cl(0, m + 8) = Cl(0, m) ⊗ Cl(0, 8):
// the 8 words F_j for k = 4 padded with I's, and Ω ⊗ A for the words A of
// k − 4, where Ω = F₁⋯F₈ is symmetric and anticommutes with every F_j
const wordCache = new Map<number, string[]>();
export function fieldWords(k: number): string[] {
	let w = wordCache.get(k);
	if (w) return w;
	const target = radonHurwitz(2 ** k).rho - 1;
	if (k <= 4) w = cliffordWords(k, target);
	else {
		const F = fieldWords(4);
		const omega = F.reduce(wordProduct);
		w = [...F.map((f) => f + 'I'.repeat(k - 4)), ...fieldWords(k - 4).map((a) => omega + a)];
	}
	wordCache.set(k, w);
	return w;
}

// Kronecker product of the letters, tensored with the identity on R^odd
export function wordMatrix(w: string, odd = 1): number[][] {
	let M: number[][] = [[1]];
	const kron = (A: number[][], B: number[][]): number[][] =>
		A.flatMap((ra) => B.map((rb) => ra.flatMap((x) => rb.map((y) => x * y))));
	for (const c of w) {
		const p = PAULI[c];
		M = kron(M, [[p[0], p[1]], [p[2], p[3]]]);
	}
	const I = Array.from({ length: odd }, (_, i) => Array.from({ length: odd }, (_, j) => (i === j ? 1 : 0)));
	return kron(M, I);
}

// Fields x ↦ Aᵢ x on S^{n−1} from Clifford words, and the worst deviation of
// {x, A₁x, …} from orthonormal at the given point
export function cliffordFields(n: number): { count: number; mats: number[][][] } {
	const { b, odd } = radonHurwitz(n);
	const words = b === 0 ? [] : fieldWords(b);
	return { count: words.length, mats: words.map((w) => wordMatrix(w, odd)) };
}

export function fieldsDefect(mats: number[][][], x: Vec): number {
	const vs = [x, ...mats.map((A) => A.map((row) => dot(row, x)))];
	let worst = 0;
	for (let i = 0; i < vs.length; i++) for (let j = 0; j < vs.length; j++) worst = Math.max(worst, Math.abs(dot(vs[i], vs[j]) - (i === j ? 1 : 0)));
	return worst;
}

// --- Random numbers ---------------------------------------------------------------------------

export function rng(seed: number): () => number {
	let s = seed >>> 0 || 1;
	return () => {
		s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

// Uniform point on S^{n−1} (Box–Muller)
export function randomUnit(n: number, r: () => number): Vec {
	const v = Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
	return normalize(v);
}

export const randomInt = (n: number, r: () => number, m = 2): Vec => Array.from({ length: n }, () => Math.floor(r() * (2 * m + 1)) - m);
