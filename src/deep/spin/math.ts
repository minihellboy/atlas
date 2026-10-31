// The algebra behind the Spin(4) and triality deep dive (no DOM).
//
//   Spin(3) = S³:        unit quaternions rotate Im ℍ by v ↦ q v q̄, two to one
//   Spin(4) = S³ × S³:   every rotation of ℝ⁴ = ℍ is v ↦ q_L v q̄_R, factored
//                         from its matrix; the two rotation angles θ_L ± θ_R
//   so(4) = Λ²₊ ⊕ Λ²₋:   the Hodge star on 2-forms, left and right
//                         multiplications, and the quaternionic instanton
//   D₄ triality:          the weights of V, S₊, S₋ and the order-3 symmetry
//                         permuting them, which is itself a quaternion pair
//   Spin(8) triality:     g(xy) = g₁(x) g₂(y) for any g ∈ SO(8), solved by
//                         Moufang's identity; the triple algebra (dim 28) and
//                         G₂ (dim 14), by exact rank
//
// Quaternions are [w, x, y, z] = w + x i + y j + z k. Octonions use the Fano
// plane of the S⁶ page (e_i e_{i+1} = e_{i+3} mod 7), so the two pages agree.

import { octMul, rank, unitMul } from '../s6/math';

export { octMul, rank, unitMul };

export type Vec = number[];
export type Mat = number[][];
export type Q = [number, number, number, number];

// --- Small linear algebra -------------------------------------------------------------

export const dot = (a: Vec, b: Vec): number => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));
export const zeros = (n: number, m = n): Mat => Array.from({ length: n }, () => new Array<number>(m).fill(0));
export const eye = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));
export const matMul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
export const matVec = (A: Mat, v: Vec): Vec => A.map((r) => dot(r, v));
export const matAdd = (A: Mat, B: Mat, s = 1): Mat => A.map((r, i) => r.map((x, j) => x + s * B[i][j]));
export const matScale = (A: Mat, s: number): Mat => A.map((r) => r.map((x) => s * x));
export const maxAbs = (A: Mat): number => Math.max(...A.map((r) => Math.max(...r.map(Math.abs))));
export const matDiff = (A: Mat, B: Mat): number => maxAbs(matAdd(A, B, -1));
export const col = (A: Mat, j: number): Vec => A.map((r) => r[j]);
export const fromCols = (cols: Vec[]): Mat => cols[0].map((_, i) => cols.map((c) => c[i]));
export const trace = (A: Mat): number => A.reduce((s, r, i) => s + r[i], 0);

// Determinant by Gaussian elimination with partial pivoting
export function det(A: Mat): number {
	const M = A.map((r) => r.slice());
	const n = M.length;
	let d = 1;
	for (let c = 0; c < n; c++) {
		let p = c;
		for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
		if (Math.abs(M[p][c]) < 1e-300) return 0;
		if (p !== c) ([M[p], M[c]] = [M[c], M[p]], (d = -d));
		d *= M[c][c];
		for (let i = c + 1; i < n; i++) {
			const f = M[i][c] / M[c][c];
			for (let j = c; j < n; j++) M[i][j] -= f * M[c][j];
		}
	}
	return d;
}

// Solve A x = b (A square, invertible) by partial pivoting
export function solve(A: Mat, b: Vec): Vec {
	const n = A.length;
	const M = A.map((r, i) => [...r, b[i]]);
	for (let c = 0; c < n; c++) {
		let p = c;
		for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
		[M[p], M[c]] = [M[c], M[p]];
		for (let i = 0; i < n; i++) {
			if (i === c) continue;
			const f = M[i][c] / M[c][c];
			for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j];
		}
	}
	return M.map((r, i) => r[n] / r[i]);
}

// exp of a square matrix: scaling and squaring with a Taylor series
export function expm(A: Mat): Mat {
	const n = A.length;
	const s = Math.max(0, Math.ceil(Math.log2(Math.max(1e-16, maxAbs(A) * n))) + 1);
	const B = matScale(A, 2 ** -s);
	let term = eye(n), sum = eye(n);
	for (let k = 1; k <= 20; k++) {
		term = matScale(matMul(term, B), 1 / k);
		sum = matAdd(sum, term);
	}
	for (let k = 0; k < s; k++) sum = matMul(sum, sum);
	return sum;
}

// Seeded generator (mulberry32) and standard normals
export function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
export function gauss(r: () => number): number {
	return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

// Haar-random element of SO(n) (or O(n) with det −1): Gram–Schmidt on a
// Gaussian matrix, then flip one column for the requested determinant
export function randomOrthogonal(n: number, seed: number, sign: 1 | -1 = 1): Mat {
	const r = rng(seed);
	const cols: Vec[] = [];
	for (let j = 0; j < n; j++) {
		let v = Array.from({ length: n }, () => gauss(r));
		for (let pass = 0; pass < 2; pass++)
			for (const c of cols) {
				const d = dot(v, c);
				v = v.map((x, i) => x - d * c[i]);
			}
		const l = norm(v);
		cols.push(v.map((x) => x / l));
	}
	const M = fromCols(cols);
	if (Math.sign(det(M)) !== sign) for (const row of M) row[0] = -row[0];
	return M;
}

export function randomSkew(n: number, seed: number, scale = 1): Mat {
	const r = rng(seed);
	const A = zeros(n);
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) {
			A[i][j] = scale * gauss(r);
			A[j][i] = -A[i][j];
		}
	return A;
}

// --- Quaternions ---------------------------------------------------------------------

export const qmul = (a: Vec, b: Vec): Q => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const qconj = (a: Vec): Q => [a[0], -a[1], -a[2], -a[3]];
export const qneg = (a: Vec): Q => [-a[0], -a[1], -a[2], -a[3]];
export const qunit = (a: Vec): Q => {
	const l = norm(a);
	return [a[0] / l, a[1] / l, a[2] / l, a[3] / l];
};
// e^{θ n} = cos θ + sin θ n for a unit imaginary n (3-vector)
export const qexp = (theta: number, n: Vec): Q => [Math.cos(theta), Math.sin(theta) * n[0], Math.sin(theta) * n[1], Math.sin(theta) * n[2]];
export const randomUnitQ = (r: () => number): Q => qunit([gauss(r), gauss(r), gauss(r), gauss(r)]);
// The basis 1, i, j, k as 4-vectors
export const E4: Q[] = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];

// Matrices of v ↦ a v and v ↦ v b on ℝ⁴ = ℍ (columns are images of 1, i, j, k)
export const leftMat = (a: Vec): Mat => fromCols(E4.map((e) => qmul(a, e)));
export const rightMat = (b: Vec): Mat => fromCols(E4.map((e) => qmul(e, b)));

// Spin(3) → SO(3): the matrix of v ↦ q v q̄ on Im ℍ
export const rot3 = (q: Vec): Mat => fromCols(E4.slice(1).map((e) => qmul(qmul(q, e), qconj(q)).slice(1)));

// SO(3) → S³ up to sign (Shepperd's method). Returns the representative with
// the largest component positive, a choice that must jump somewhere: there is
// no continuous inverse to the double cover
export function quatFromRot3(R: Mat): Q {
	const t = R[0][0] + R[1][1] + R[2][2];
	const cands = [t, R[0][0], R[1][1], R[2][2]];
	const k = cands.indexOf(Math.max(...cands));
	let q: Q;
	if (k === 0) {
		const s = 2 * Math.sqrt(1 + t);
		q = [s / 4, (R[2][1] - R[1][2]) / s, (R[0][2] - R[2][0]) / s, (R[1][0] - R[0][1]) / s];
	} else if (k === 1) {
		const s = 2 * Math.sqrt(1 + R[0][0] - R[1][1] - R[2][2]);
		q = [(R[2][1] - R[1][2]) / s, s / 4, (R[0][1] + R[1][0]) / s, (R[0][2] + R[2][0]) / s];
	} else if (k === 2) {
		const s = 2 * Math.sqrt(1 + R[1][1] - R[0][0] - R[2][2]);
		q = [(R[0][2] - R[2][0]) / s, (R[0][1] + R[1][0]) / s, s / 4, (R[1][2] + R[2][1]) / s];
	} else {
		const s = 2 * Math.sqrt(1 + R[2][2] - R[0][0] - R[1][1]);
		q = [(R[1][0] - R[0][1]) / s, (R[0][2] + R[2][0]) / s, (R[1][2] + R[2][1]) / s, s / 4];
	}
	return qunit(q);
}

// --- Spin(4) ------------------------------------------------------------------------

// The rotation v ↦ q_L v q̄_R of ℝ⁴
export const so4 = (qL: Vec, qR: Vec): Mat => matMul(leftMat(qL), rightMat(qconj(qR)));
export const applyPair = (qL: Vec, qR: Vec, v: Vec): Q => qmul(qmul(qL, v), qconj(qR));
// Conjugation v ↦ v̄, a reflection of ℝ⁴ (det −1)
export const CONJ: Mat = [[1, 0, 0, 0], [0, -1, 0, 0], [0, 0, -1, 0], [0, 0, 0, -1]];

export interface Factor4 {
	det: number; // of A: +1 rotation, −1 reflection
	p: Q; // A(1)
	B3: Mat; // v ↦ p̄ A(v) on Im ℍ (for det −1: of A∘conj)
	det3: number;
	r: Q; // B3 = rot3(r)
	qL: Q; // = p r
	qR: Q; // = r
	residual: number; // max |A − M(q_L, q_R)| (∘ conj when det = −1)
}

// Factor an orthogonal 4×4 matrix following the derivation on the page:
// p = A(1) is a unit quaternion; v ↦ p̄ A(v) fixes 1, so it is a rotation of
// Im ℍ, hence v ↦ r v r̄; then A(v) = p r v r̄. For det A = −1 the same
// steps applied to A∘conj give A(v) = q_L v̄ q̄_R.
export function factorSO4(A: Mat): Factor4 {
	const d = det(A);
	const A1 = d < 0 ? matMul(A, CONJ) : A;
	const p = qunit(col(A1, 0));
	const B = matMul(leftMat(qconj(p)), A1);
	const B3 = B.slice(1).map((row) => row.slice(1));
	const det3 = det(B3);
	const r = quatFromRot3(B3);
	const qL = qmul(p, r);
	const qR = r;
	return { det: d, p, B3, det3, r, qL, qR, residual: matDiff(A1, so4(qL, qR)) };
}

// Angle of a unit quaternion, in [0, π]
export const qangle = (q: Vec): number => Math.acos(Math.max(-1, Math.min(1, q[0])));

// The two rotation angles of v ↦ q_L v q̄_R: θ_L + θ_R and θ_L − θ_R, where
// q = cos θ + sin θ n. The second sign depends on orientation; |·| is invariant.
export const rotationAngles = (qL: Vec, qR: Vec): [number, number] => {
	const a = qangle(qL), b = qangle(qR);
	return [a + b, a - b];
};

// A unit quaternion a with a i ā = n (n a unit imaginary 3-vector)
export function frameFor(n: Vec): Q {
	// Rotate i to n: half-way quaternion 1 + i·n-ish, with the antipodal case handled
	const c = n[0];
	if (c < -1 + 1e-12) return [0, 0, 0, 1]; // k i k̄ = −i
	// q = (1 + c, i × n) normalised; i × n = (0, −n₂, n₁)
	return qunit([1 + c, 0, -n[2], n[1]]);
}

// The two invariant planes of v ↦ e^{θ_L n} v e^{−θ_R m}: with a i ā = n and
// b i b̄ = m, the map is u ↦ e^{iθ_L} u e^{−iθ_R} in u = ā v b, which turns
// span{1, i} by θ_L − θ_R and span{j, k} by θ_L + θ_R. Returns an orthonormal
// pair spanning each plane in v-coordinates.
export function invariantPlanes(n: Vec, m: Vec): { sum: [Q, Q]; diff: [Q, Q] } {
	const a = frameFor(n), b = frameFor(m);
	const to = (u: Vec): Q => qmul(qmul(a, u), qconj(b));
	return { diff: [to([1, 0, 0, 0]), to([0, 1, 0, 0])], sum: [to([0, 0, 1, 0]), to([0, 0, 0, 1])] };
}

// --- Λ² ℝ⁴ and the Hodge star -------------------------------------------------------------

// A 2-form ω = Σ_{i<j} Ω_ij eᵢ ∧ eⱼ is stored as the antisymmetric matrix Ω,
// which is also the generator of rotations v ↦ Ω v. Orientation e₀e₁e₂e₃ = 1 i j k.
export const PAIRS: [number, number][] = [[0, 1], [0, 2], [0, 3], [2, 3], [3, 1], [1, 2]];
export const PAIR_NAMES = ['e₀₁', 'e₀₂', 'e₀₃', 'e₂₃', 'e₃₁', 'e₁₂'];

export function levi(p: number[]): number {
	let s = 1;
	for (let i = 0; i < p.length; i++)
		for (let j = i + 1; j < p.length; j++) {
			if (p[i] === p[j]) return 0;
			if (p[i] > p[j]) s = -s;
		}
	return s;
}

// (⋆Ω)_kl = ½ Σ_ij ε_ijkl Ω_ij
export function hodge(O: Mat): Mat {
	const S = zeros(4);
	for (let k = 0; k < 4; k++)
		for (let l = 0; l < 4; l++)
			for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) S[k][l] += 0.5 * levi([i, j, k, l]) * O[i][j];
	return S;
}

export const formFromCoeffs = (c: Vec): Mat => {
	const O = zeros(4);
	PAIRS.forEach(([i, j], k) => {
		O[i][j] += c[k];
		O[j][i] -= c[k];
	});
	return O;
};
export const coeffsFromForm = (O: Mat): Vec => PAIRS.map(([i, j]) => O[i][j]);

// The 6 × 6 matrix of ⋆ in the basis PAIRS, computed from ε
export const hodgeMatrix = (): Mat => fromCols(PAIRS.map((_, k) => coeffsFromForm(hodge(formFromCoeffs(PAIRS.map((_, l) => (l === k ? 1 : 0)))))));

// Rank of an integer matrix (exact); used for the ±1 eigenspaces of ⋆
export const intRank = (M: Mat): number => rank(M.map((r) => r.map((x) => Math.round(x))));

// ω ∧ ω = 2 Pf(Ω) e₀₁₂₃, and = ⟨ω, ⋆ω⟩ vol
export const pfaffian = (O: Mat): number => O[0][1] * O[2][3] - O[0][2] * O[1][3] + O[0][3] * O[1][2];
export const formNorm2 = (O: Mat): number => PAIRS.reduce((s, [i, j]) => s + O[i][j] ** 2, 0);

export interface Split {
	plus: Mat; // (Ω + ⋆Ω)/2
	minus: Mat; // (Ω − ⋆Ω)/2
	a: Vec; // imaginary quaternion with Ω₊ = L_a
	b: Vec; // imaginary quaternion with Ω₋ = −R_b, so Ω v = a v − v b
	residualL: number; // |Ω₊ − L_a|
	residualR: number; // |Ω₋ + R_b|
}

// so(4) = Λ²₊ ⊕ Λ²₋ = {left multiplications} ⊕ {right multiplications}
export function splitForm(O: Mat): Split {
	const S = hodge(O);
	const plus = matScale(matAdd(O, S), 0.5);
	const minus = matScale(matAdd(O, S, -1), 0.5);
	const a = col(plus, 0); // L_a(1) = a
	const b = col(minus, 0).map((x) => -x); // −R_b(1) = −b
	return {
		plus, minus, a, b,
		residualL: matDiff(plus, leftMat(a)),
		residualR: matDiff(minus, matScale(rightMat(b), -1)),
	};
}

// exp(Ω) = (v ↦ e^a v e^{−b}): the generator integrates to a quaternion pair
export function expPair(a: Vec, b: Vec): [Q, Q] {
	const la = norm(a), lb = norm(b);
	const ea: Q = la < 1e-15 ? [1, 0, 0, 0] : qexp(la, a.slice(1).map((x) => x / la));
	const eb: Q = lb < 1e-15 ? [1, 0, 0, 0] : qexp(lb, b.slice(1).map((x) => x / lb));
	return [ea, eb];
}

// The quaternion-valued 2-forms dx ∧ dx̄ and dx̄ ∧ dx with x = x₀ + x₁i + x₂j + x₃k.
// Component c ∈ {i, j, k} of the pair (μ, ν) is the c-coefficient of
// e_μ ē_ν − e_ν ē_μ (resp. ē_μ e_ν − ē_ν e_μ). Returns three real 2-forms each.
export function quaternionicForms(): { dxdxbar: Mat[]; dxbardx: Mat[] } {
	const mk = (f: (m: Q, n: Q) => Q): Mat[] =>
		[1, 2, 3].map((c) => {
			const O = zeros(4);
			for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) O[m][n] = f(E4[m], E4[n])[c] - f(E4[n], E4[m])[c];
			return O;
		});
	return { dxdxbar: mk((m, n) => qmul(m, qconj(n))), dxbardx: mk((m, n) => qmul(qconj(m), n)) };
}

// The basic SU(2) = Sp(1) instanton in quaternions: A = Im(x̄ dx)/(1 + |x|²),
// F = dA + A ∧ A, computed by central differences at a point x. Returns the
// curvature components F_μν ∈ Im ℍ (as quaternions) for μ < ν, and the closed
// form dx̄ ∧ dx / (1 + |x|²)² for comparison.
export function instantonCurvature(x: Vec, lambda = 1): { F: Q[][]; closed: Q[][] } {
	const A = (y: Vec, mu: number): Q => {
		const s = lambda * lambda + dot(y, y);
		const p = qmul(qconj(y), E4[mu]);
		return [0, p[1] / s, p[2] / s, p[3] / s];
	};
	const h = 1e-5;
	const dA = (mu: number, nu: number): Q => {
		// ∂_μ A_ν
		const yp = x.slice(), ym = x.slice();
		yp[mu] += h;
		ym[mu] -= h;
		const a = A(yp, nu), b = A(ym, nu);
		return a.map((t, i) => (t - b[i]) / (2 * h)) as Q;
	};
	const F: Q[][] = [], closed: Q[][] = [];
	const s = lambda * lambda + dot(x, x);
	for (let m = 0; m < 4; m++) {
		F.push([]);
		closed.push([]);
		for (let n = 0; n < 4; n++) {
			const am = A(x, m), an = A(x, n);
			const comm = qmul(am, an).map((t, i) => t - qmul(an, am)[i]);
			const d1 = dA(m, n), d2 = dA(n, m);
			F[m].push(d1.map((t, i) => t - d2[i] + comm[i]) as Q);
			const c = qmul(qconj(E4[m]), E4[n]).map((t, i) => t - qmul(qconj(E4[n]), E4[m])[i]);
			closed[m].push(c.map((t) => (lambda * lambda * t) / (s * s)) as Q);
		}
	}
	return { F, closed };
}

// --- D₄: roots, weights and the triality symmetry ---------------------------------------

// Coordinates are stored doubled (integers) so everything stays exact.
export type Rep = 'V' | 'S+' | 'S-';
export interface Weight {
	v2: number[]; // 2 × weight
	rep: Rep;
}

export function d4Weights(): Weight[] {
	const out: Weight[] = [];
	for (let i = 0; i < 4; i++)
		for (const s of [1, -1]) {
			const v2 = [0, 0, 0, 0];
			v2[i] = 2 * s;
			out.push({ v2, rep: 'V' });
		}
	for (let m = 0; m < 16; m++) {
		const v2 = [0, 1, 2, 3].map((k) => (m >> k) & 1 ? -1 : 1);
		const minus = v2.filter((x) => x < 0).length;
		out.push({ v2, rep: minus % 2 ? 'S-' : 'S+' });
	}
	return out;
}

// The 24 roots ±eᵢ ± eⱼ, doubled
export function d4Roots(): number[][] {
	const out: number[][] = [];
	for (let i = 0; i < 4; i++)
		for (let j = i + 1; j < 4; j++)
			for (const s of [1, -1])
				for (const t of [1, -1]) {
					const v = [0, 0, 0, 0];
					v[i] = 2 * s;
					v[j] = 2 * t;
					out.push(v);
				}
	return out;
}

// Simple roots: α₁ = e₁ − e₂, α₂ = e₂ − e₃ (the centre), α₃ = e₃ − e₄, α₄ = e₃ + e₄
export const SIMPLE: number[][] = [[1, -1, 0, 0], [0, 1, -1, 0], [0, 0, 1, -1], [0, 0, 1, 1]];
// Fundamental weights ωᵢ with ⟨ωᵢ, αⱼ⟩ = δᵢⱼ: e₁ (V), e₁ + e₂ (adjoint), ½(1,1,1,−1) (S₋), ½(1,1,1,1) (S₊)
export const FUNDAMENTAL2: number[][] = [[2, 0, 0, 0], [2, 2, 0, 0], [1, 1, 1, -1], [1, 1, 1, 1]];

// Dynkin labels ⟨w, αᵢ⟩ of a doubled weight (exact integers)
export const dynkinLabels = (v2: number[]): number[] => SIMPLE.map((a) => dot(a, v2) / 2);

export interface Triality {
	T2: number[][]; // 2T, an integer matrix
	orthogonal: boolean; // (2T)(2T)ᵀ = 4I
	order3: boolean; // (2T)³ = 8I and 2T ≠ 2I
	det: number;
	simpleImages: number[]; // T αᵢ = α_{simpleImages[i]}
	rootsPreserved: boolean;
	repMap: Record<Rep, Rep>; // where T sends each set of 8 weights
	qL: Q; // T(v) = q_L v q̄_R
	qR: Q;
	angles: [number, number];
	residual: number;
}

// The diagram automorphism α₁ → α₄ → α₃ → α₁ (α₂ fixed) extends to a linear
// map T of ℝ⁴: T = S′ S⁻¹ for the matrices of simple roots and their images.
// Computed in floating point, rounded to halves, then verified exactly.
export function trialityMap(): Triality {
	const perm = [3, 1, 0, 2]; // α₁ ↦ α₄, α₂ ↦ α₂, α₃ ↦ α₁, α₄ ↦ α₃
	const S = fromCols(SIMPLE);
	const Sp = fromCols(perm.map((k) => SIMPLE[k]));
	// T S = S′  ⇒  Sᵀ Tᵀ = S′ᵀ, solved row by row
	const St = transpose(S), Spt = transpose(Sp);
	const Tt = [0, 1, 2, 3].map((r) => solve(St, col(Spt, r)));
	const T = transpose(fromCols(Tt));
	const T2 = T.map((r) => r.map((x) => Math.round(2 * x)));
	const imul = (A: number[][], B: number[][]): number[][] => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
	const ivec = (A: number[][], v: number[]): number[] => A.map((r) => r.reduce((s, x, k) => s + x * v[k], 0));
	const same = (A: number[][], B: number[][]): boolean => A.every((r, i) => r.every((x, j) => x === B[i][j]));
	const I = (c: number): number[][] => eye(4).map((r) => r.map((x) => c * x));
	const orthogonal = same(imul(T2, transpose(T2)), I(4));
	const cube = imul(imul(T2, T2), T2);
	const order3 = same(cube, I(8)) && !same(T2, I(2));
	const simpleImages = SIMPLE.map((a) => {
		const img = ivec(T2, a).map((x) => x / 2);
		return SIMPLE.findIndex((b) => b.every((x, i) => x === img[i]));
	});
	const roots = d4Roots();
	const key = (v: number[]): string => v.join(',');
	const rootSet = new Set(roots.map(key));
	// T2 acts on doubled vectors and doubles them again: divide by 2 (exact, entries stay integers)
	const actD = (v2: number[]): number[] => ivec(T2, v2).map((x) => x / 2);
	const rootsPreserved = roots.every((r) => rootSet.has(key(actD(r))));
	const W = d4Weights();
	const repOf = new Map(W.map((w) => [key(w.v2), w.rep]));
	const repMap = {} as Record<Rep, Rep>;
	for (const rep of ['V', 'S+', 'S-'] as Rep[]) {
		const imgs = new Set(W.filter((w) => w.rep === rep).map((w) => repOf.get(key(actD(w.v2)))));
		repMap[rep] = imgs.size === 1 ? [...imgs][0]! : (`${[...imgs].join('/')}` as Rep);
	}
	const f = factorSO4(T);
	return {
		T2, orthogonal, order3, det: Math.round(det(T)), simpleImages, rootsPreserved, repMap,
		qL: f.qL, qR: f.qR, angles: rotationAngles(f.qL, f.qR), residual: f.residual,
	};
}

// --- Octonions and Spin(8) triality ----------------------------------------------------------

export const E8: Vec[] = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? 1 : 0)));
export const oconj = (x: Vec): Vec => x.map((t, i) => (i ? -t : t));
export const ounit = (x: Vec): Vec => {
	const l = norm(x);
	return x.map((t) => t / l);
};
export const oLeft = (u: Vec): Mat => fromCols(E8.map((e) => octMul(u, e)));
export const oRight = (u: Vec): Mat => fromCols(E8.map((e) => octMul(e, u)));
// B_u : x ↦ u x u (well defined: u and x generate an associative subalgebra)
export const oBi = (u: Vec): Mat => fromCols(E8.map((e) => octMul(octMul(u, e), u)));
// Reflection in the hyperplane ⊥ u: x ↦ x − 2⟨x, u⟩u = −u x̄ u for unit u
export const reflection = (u: Vec): Mat => fromCols(E8.map((e) => e.map((t, i) => t - 2 * dot(e, u) * u[i])));

// max over basis pairs of |g(eᵢeⱼ) − g₁(eᵢ) g₂(eⱼ)|; the relation is bilinear,
// so the 64 basis pairs decide it
export function trialityResidual(g: Mat, g1: Mat, g2: Mat): number {
	let worst = 0;
	for (let i = 0; i < 8; i++)
		for (let j = 0; j < 8; j++) {
			const lhs = matVec(g, octMul(E8[i], E8[j]));
			const rhs = octMul(col(g1, i), col(g2, j));
			for (let k = 0; k < 8; k++) worst = Math.max(worst, Math.abs(lhs[k] - rhs[k]));
		}
	return worst;
}

export interface TrialitySolution {
	reflections: Vec[]; // unit vectors u₁, …, u_m with g = r_{u₁} ⋯ r_{u_m}
	factors: Vec[]; // w₁, …, w_k with g = B_{w₁} ⋯ B_{w_k} (w = u₁, ū₂, u₃, ū₄, …)
	g1: Mat;
	g2: Mat;
	residual: number; // the triality relation
	signResidual: number; // the same with (−g₁, −g₂)
	rebuild: number; // |g − r_{u₁} ⋯ r_{u_m}|
	a: Vec; // g₁(1)
	b: Vec; // g₂(1); a b = g(1)
	abResidual: number;
	det1: number;
	det2: number;
}

// Triality by Moufang's identity. Write g ∈ SO(8) as a product of an even
// number m ≤ 8 of reflections (Cartan–Dieudonné, done column by column);
// pair them: r_u r_v (x) = u (v̄ x v̄) u = B_u B_{v̄}(x). Moufang:
// u(xy)u = (ux)(yu), i.e. B_u(xy) = L_u(x) R_u(y). Hence for
// g = B_{w₁} ⋯ B_{w_k}: g(xy) = (L_{w₁} ⋯ L_{w_k} x)(R_{w₁} ⋯ R_{w_k} y).
export function solveTriality(g: Mat): TrialitySolution {
	let M = g.map((r) => r.slice());
	const reflections: Vec[] = [];
	for (let k = 0; k < 8; k++) {
		const c = col(M, k);
		const d = c.map((t, i) => t - (i === k ? 1 : 0));
		const l = norm(d);
		if (l < 1e-12) continue;
		const u = d.map((t) => t / l);
		reflections.push(u);
		M = matMul(reflection(u), M);
	}
	// M is now the identity: r_{u_m} ⋯ r_{u₁} g = 1, so g = r_{u₁} ⋯ r_{u_m}
	let rebuilt = eye(8);
	for (const u of reflections) rebuilt = matMul(rebuilt, reflection(u));
	const factors = reflections.map((u, i) => (i % 2 ? oconj(u) : u));
	let g1 = eye(8), g2 = eye(8);
	for (const w of factors) {
		g1 = matMul(g1, oLeft(w));
		g2 = matMul(g2, oRight(w));
	}
	const a = col(g1, 0), b = col(g2, 0);
	const ab = octMul(a, b);
	return {
		reflections, factors, g1, g2,
		residual: trialityResidual(g, g1, g2),
		signResidual: trialityResidual(g, matScale(g1, -1), matScale(g2, -1)),
		rebuild: matDiff(g, rebuilt),
		a, b,
		abResidual: Math.max(...col(g, 0).map((t, i) => Math.abs(t - ab[i]))),
		det1: det(g1), det2: det(g2),
	};
}

// Derivations of 𝕆 from Schafer's formula D_{x,y} = [L_x, L_y] + [L_x, R_y] + [R_x, R_y]
export function schaferDerivation(x: Vec, y: Vec): Mat {
	const Lx = oLeft(x), Ly = oLeft(y), Rx = oRight(x), Ry = oRight(y);
	const br = (P: Mat, Q: Mat): Mat => matAdd(matMul(P, Q), matMul(Q, P), -1);
	return matAdd(matAdd(br(Lx, Ly), br(Lx, Ry)), br(Rx, Ry));
}
export const derivationDefect = (D: Mat): number => trialityResidualInf(D, D, D);

// max |A(eᵢeⱼ) − B(eᵢ)eⱼ − eᵢ C(eⱼ)|: the infinitesimal triality relation
export function trialityResidualInf(A: Mat, B: Mat, C: Mat): number {
	let worst = 0;
	for (let i = 0; i < 8; i++)
		for (let j = 0; j < 8; j++) {
			const lhs = matVec(A, octMul(E8[i], E8[j]));
			const r1 = octMul(col(B, i), E8[j]), r2 = octMul(E8[i], col(C, j));
			for (let k = 0; k < 8; k++) worst = Math.max(worst, Math.abs(lhs[k] - r1[k] - r2[k]));
		}
	return worst;
}

// Basis of so(8): E_pq = e_p e_qᵀ − e_q e_pᵀ, p < q
export const SO8_PAIRS: [number, number][] = [];
for (let p = 0; p < 8; p++) for (let q = p + 1; q < 8; q++) SO8_PAIRS.push([p, q]);
const basisSkew = (k: number): Mat => {
	const [p, q] = SO8_PAIRS[k];
	const E = zeros(8);
	E[p][q] = -1;
	E[q][p] = 1; // E e_p = e_q
	return E;
};

// Integer rows of the linear system A(eᵢeⱼ) = B(eᵢ)eⱼ + eᵢC(eⱼ) in the
// coordinates of (A, B, C) ∈ so(8)³; `tie` identifies all three (A = B = C)
export function trialitySystem(tie = false): number[][] {
	const nb = SO8_PAIRS.length;
	const rows: number[][] = [];
	// Basis products as signed unit vectors keep the system integral
	for (let i = 0; i < 8; i++)
		for (let j = 0; j < 8; j++) {
			const [s, k] = unitMul(i, j);
			for (let t = 0; t < 8; t++) {
				const row = new Array<number>(tie ? nb : 3 * nb).fill(0);
				for (let b = 0; b < nb; b++) {
					const E = basisSkew(b);
					// A part: component t of E(s e_k) = s E[t][k]
					const vA = s * E[t][k];
					// B part: component t of (E e_i) e_j
					let vB = 0, vC = 0;
					for (let r = 0; r < 8; r++) {
						if (E[r][i]) {
							const [s1, k1] = unitMul(r, j);
							if (k1 === t) vB += E[r][i] * s1;
						}
						if (E[r][j]) {
							const [s2, k2] = unitMul(i, r);
							if (k2 === t) vC += E[r][j] * s2;
						}
					}
					if (tie) row[b] += vA - vB - vC;
					else {
						row[b] += vA;
						row[nb + b] -= vB;
						row[2 * nb + b] -= vC;
					}
				}
				if (row.some((x) => x)) rows.push(row);
			}
		}
	return rows;
}

export interface TripleDims {
	unknowns: number;
	equations: number;
	rank: number;
	dim: number; // of the solution space
}
// tie: A = B = C (derivations, g₂). dropA: A = 0, which must force B = C = 0
// for the projection (A, B, C) ↦ A to be injective
export function tripleDimension(tie = false, dropA = false): TripleDims {
	const nb = SO8_PAIRS.length;
	const rows = trialitySystem(tie).map((r) => (dropA && !tie ? r.slice(nb) : r));
	const r = rank(rows);
	const unknowns = rows[0].length;
	return { unknowns, equations: rows.length, rank: r, dim: unknowns - r };
}

// Given A ∈ so(8), solve for (B, C) in least squares (the system is consistent
// and the solution unique); returns them with the residual
export function infinitesimalTriality(A: Mat): { B: Mat; C: Mat; residual: number } {
	const nb = SO8_PAIRS.length;
	const rows = trialitySystem(false);
	const a = SO8_PAIRS.map(([p, q]) => A[q][p]); // A = Σ a_b E_b, E e_p = e_q
	// Move the A part to the right-hand side: rows·(a, x) = 0 ⇒ R x = −Rₐ a
	const R = rows.map((r) => r.slice(nb));
	const rhs = rows.map((r) => -r.slice(0, nb).reduce((s, x, k) => s + x * a[k], 0));
	const Rt = transpose(R);
	const N = matMul(Rt, R);
	const x = solve(N, matVec(Rt, rhs));
	const build = (coef: Vec): Mat => coef.reduce((S, c, k) => matAdd(S, basisSkew(k), c), zeros(8));
	const B = build(x.slice(0, nb)), C = build(x.slice(nb));
	return { B, C, residual: trialityResidualInf(A, B, C) };
}

// Dimension of the Lie algebra generated by a list of matrices (numerical rank
// of the iterated brackets, Gram–Schmidt with a tolerance)
export function generatedDimension(gens: Mat[], tol = 1e-9): number {
	const basis: Vec[] = [];
	const flat = (M: Mat): Vec => M.flat();
	const mats: Mat[] = [];
	const tryAdd = (M: Mat): boolean => {
		let v = flat(M);
		for (const b of basis) {
			const d = dot(v, b);
			v = v.map((x, i) => x - d * b[i]);
		}
		const l = norm(v);
		if (l < tol * Math.max(1, norm(flat(M)))) return false;
		basis.push(v.map((x) => x / l));
		mats.push(M);
		return true;
	};
	for (const g of gens) tryAdd(g);
	for (let i = 0; i < mats.length; i++) for (let j = 0; j < i; j++) tryAdd(matAdd(matMul(mats[i], mats[j]), matMul(mats[j], mats[i]), -1));
	return basis.length;
}

// Dimensions in the D_n family: the vector rep has 2n, each half-spinor 2^{n−1}
export const dnDims = (n: number): { vector: number; halfSpinor: number } => ({ vector: 2 * n, halfSpinor: 2 ** (n - 1) });

// The D_n Dynkin diagram (n ≥ 3): a chain 0 – 1 – … – (n−3) with two leaves
// n−2 and n−1 on node n−3. Its automorphisms, counted by brute force.
export function dnEdges(n: number): [number, number][] {
	const e: [number, number][] = [];
	for (let i = 0; i + 1 <= n - 3; i++) e.push([i, i + 1]);
	e.push([n - 3, n - 2], [n - 3, n - 1]);
	return e;
}
export function diagramAutomorphisms(n: number): number {
	const edges = dnEdges(n);
	const key = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
	const set = new Set(edges.map(([a, b]) => key(a, b)));
	let count = 0;
	const perm: number[] = [];
	const used = new Array<boolean>(n).fill(false);
	const rec = (k: number): void => {
		if (k === n) {
			if (edges.every(([a, b]) => set.has(key(perm[a], perm[b])))) count++;
			return;
		}
		for (let v = 0; v < n; v++)
			if (!used[v]) {
				used[v] = true;
				perm[k] = v;
				rec(k + 1);
				used[v] = false;
			}
	};
	rec(0);
	return count;
}
