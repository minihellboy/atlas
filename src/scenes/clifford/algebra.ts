// Clifford algebras Cl(p, q) on basis blades (bit masks), no three.js. The
// even part of Cl(3, 0) is the quaternions; rotors R = e^{−Bθ/2} rotate by
// the sandwich v ↦ R v R̃; and the algebras repeat with period 8 in p − q
// (Bott periodicity), which the invariants computed here make visible.

export type MV = Float64Array; // coefficients of the 2^n blades

export interface Algebra {
	p: number;
	q: number;
	n: number;
	sig: number[]; // e_i² = sig[i]: +1 for the first p, −1 for the next q
	size: number; // 2^n
}

export const algebra = (p: number, q: number): Algebra => ({ p, q, n: p + q, sig: [...Array(p).fill(1), ...Array(q).fill(-1)], size: 2 ** (p + q) });

export const grade = (blade: number): number => {
	let c = 0;
	for (let b = blade; b; b &= b - 1) c++;
	return c;
};

// e_A e_B = sign · e_{A xor B}: count the transpositions needed to sort, and
// square the generators the blades share
export function bladeProduct(A: Algebra, a: number, b: number): [number, number] {
	let swaps = 0;
	for (let x = a >> 1; x; x >>= 1) swaps += grade(x & b);
	let sign = swaps % 2 ? -1 : 1;
	const common = a & b;
	for (let i = 0; i < A.n; i++) if ((common >> i) & 1) sign *= A.sig[i];
	return [sign, a ^ b];
}

export function mul(A: Algebra, x: MV, y: MV): MV {
	const out = new Float64Array(A.size);
	for (let a = 0; a < A.size; a++) {
		if (!x[a]) continue;
		for (let b = 0; b < A.size; b++) {
			if (!y[b]) continue;
			const [s, c] = bladeProduct(A, a, b);
			out[c] += s * x[a] * y[b];
		}
	}
	return out;
}

export const blade = (A: Algebra, mask: number, c = 1): MV => {
	const v = new Float64Array(A.size);
	v[mask] = c;
	return v;
};

export const add = (x: MV, y: MV): MV => x.map((t, i) => t + y[i]);
export const scale = (c: number, x: MV): MV => x.map((t) => c * t);

// Reversion: reverse the order of the vectors in each blade, sign (−1)^{k(k−1)/2}
export const reverse = (x: MV): MV => x.map((t, a) => (((grade(a) * (grade(a) - 1)) / 2) % 2 ? -t : t));

export const vector = (A: Algebra, v: number[]): MV => {
	const x = new Float64Array(A.size);
	v.forEach((t, i) => (x[1 << i] = t));
	return x;
};

export const gradePart = (x: MV, k: number): MV => x.map((t, a) => (grade(a) === k ? t : 0));

// --- Cl(3, 0): bivectors, rotors and the quaternions ---------------------------------

export const CL3 = algebra(3, 0);
export const E12 = 0b011, E13 = 0b101, E23 = 0b110;

// The unit bivector of the plane with unit normal n: B = n₁ e₂₃ + n₂ e₃₁ + n₃ e₁₂ (the dual of n)
export function bivectorOf(n: number[]): MV {
	const B = new Float64Array(8);
	B[E23] = n[0];
	B[E13] = -n[1]; // e₃₁ = −e₁₃
	B[E12] = n[2];
	return B;
}

// R = e^{−Bθ/2} = cos(θ/2) − B sin(θ/2), since B² = −1
export function rotor(n: number[], theta: number): MV {
	const R = scale(-Math.sin(theta / 2), bivectorOf(n));
	R[0] = Math.cos(theta / 2);
	return R;
}

// v ↦ R v R̃
export const sandwich = (R: MV, v: number[]): MV => mul(CL3, mul(CL3, R, vector(CL3, v)), reverse(R));

// The even subalgebra as quaternions: i = e₃e₂, j = e₁e₃, k = e₂e₁, so that
// i² = j² = k² = ijk = −1; a rotor becomes the unit quaternion of the same rotation
export function toQuaternion(R: MV): [number, number, number, number] {
	return [R[0], -R[E23], R[E13], -R[E12]];
}

export const QUAT_UNITS: Record<string, MV> = {
	i: blade(CL3, E23, -1), // e₃e₂ = −e₂e₃
	j: blade(CL3, E13, 1), // e₁e₃
	k: blade(CL3, E12, -1), // e₂e₁ = −e₁e₂
};

// Quaternion rotation q v q̄, for comparison
export function quatRotate(q: [number, number, number, number], v: number[]): number[] {
	const m = (a: number[], b: number[]): number[] => [
		a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
		a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
		a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
		a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
	];
	return m(m(q, [0, ...v]), [q[0], -q[1], -q[2], -q[3]]).slice(1);
}

// --- Bott periodicity -----------------------------------------------------------------

export type Kind = 'ℝ' | 'ℂ' | 'ℍ' | 'ℝ⊕ℝ' | 'ℍ⊕ℍ';

// The classification by (p − q) mod 8
export const BOTT: Kind[] = ['ℝ', 'ℝ⊕ℝ', 'ℝ', 'ℂ', 'ℍ', 'ℍ⊕ℍ', 'ℍ', 'ℂ'];

export interface Invariants {
	p: number;
	q: number;
	dim: number;
	centre: number; // dimension of the centre
	I2: number; // square of the pseudoscalar e₁…e_n
	kind: Kind;
	matrix: number; // the algebra is Mat(matrix, K) or two copies of it
	label: string;
	consistent: boolean; // the computed invariants agree with the kind
}

export function invariants(p: number, q: number): Invariants {
	const A = algebra(p, q);
	const full = A.size - 1;
	// The centre: blades commuting with every generator
	let centre = 0;
	for (let a = 0; a < A.size; a++) {
		let central = true;
		for (let i = 0; i < A.n && central; i++) {
			const [s1, c1] = bladeProduct(A, a, 1 << i);
			const [s2, c2] = bladeProduct(A, 1 << i, a);
			if (c1 !== c2 || s1 !== s2) central = false;
		}
		if (central) centre++;
	}
	const [I2] = bladeProduct(A, full, full);
	const kind = BOTT[(((p - q) % 8) + 8) % 8];
	const d = kind.startsWith('ℝ') ? 1 : kind.startsWith('ℂ') ? 2 : 4;
	const copies = kind.includes('⊕') ? 2 : 1;
	const matrix = Math.round(Math.sqrt(A.size / (d * copies)));
	// Even n: simple, centre ℝ. Odd n: centre spanned by 1 and I; I² = +1 splits
	// the algebra in two, I² = −1 makes the centre ℂ
	const expectCentre = A.n % 2 ? 2 : 1;
	const consistent =
		centre === expectCentre &&
		matrix * matrix * d * copies === A.size &&
		(A.n % 2 === 0 || (copies === 2 ? I2 === 1 : I2 === -1 && kind === 'ℂ'));
	const label = `${matrix > 1 ? `Mat(${matrix}, ${kind.split('⊕')[0]})` : kind.split('⊕')[0]}${copies === 2 ? ` ⊕ ${matrix > 1 ? `Mat(${matrix}, ${kind.split('⊕')[0]})` : kind.split('⊕')[0]}` : ''}`;
	return { p, q, dim: A.size, centre, I2, kind, matrix, label, consistent };
}
