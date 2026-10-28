// The E8 root system and its Coxeter-plane projections (pure math)

// 240 roots: ±e_i ± e_j (112) and ½(±1, …, ±1) with an even number of minus signs (128)
export function e8Roots(): number[][] {
	const roots: number[][] = [];
	for (let i = 0; i < 8; i++)
		for (let j = i + 1; j < 8; j++)
			for (const a of [1, -1])
				for (const b of [1, -1]) {
					const r = new Array<number>(8).fill(0);
					r[i] = a;
					r[j] = b;
					roots.push(r);
				}
	for (let m = 0; m < 256; m++) {
		let minus = 0;
		const r: number[] = [];
		for (let k = 0; k < 8; k++) {
			const neg = (m >> k) & 1;
			minus += neg;
			r.push(neg ? -0.5 : 0.5);
		}
		if (minus % 2 === 0) roots.push(r);
	}
	return roots;
}

// Bourbaki simple roots in the same coordinates
export const SIMPLE: number[][] = [
	[0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, 0.5],
	[1, 1, 0, 0, 0, 0, 0, 0],
	[-1, 1, 0, 0, 0, 0, 0, 0],
	[0, -1, 1, 0, 0, 0, 0, 0],
	[0, 0, -1, 1, 0, 0, 0, 0],
	[0, 0, 0, -1, 1, 0, 0, 0],
	[0, 0, 0, 0, -1, 1, 0, 0],
	[0, 0, 0, 0, 0, -1, 1, 0],
];

export const dot = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);

export function matMul(a: number[][], b: number[][]): number[][] {
	return a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));
}

export const identity = (n: number): number[][] => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

// Coxeter element c = s1 s2 … s8 (s_α(x) = x − (x·α) α since |α|² = 2)
export function coxeterElement(): number[][] {
	let c = identity(8);
	for (const a of SIMPLE) {
		const s = identity(8).map((row, i) => row.map((x, j) => x - a[i] * a[j]));
		c = matMul(c, s);
	}
	return c;
}

export const apply = (m: number[][], v: number[]): number[] => m.map((row) => dot(row, v));

// Orthonormal basis of the c-invariant plane on which c rotates by 2πm/30
// (m an exponent of E8: 1, 7, 11, 13, 17, 19, 23, 29), via a discrete Fourier projector
export function coxeterPlane(c: number[][], m: number, seed = [1, 0.31, -0.7, 0.2, 0.55, -0.13, 0.9, -0.42]): [number[], number[]] {
	const u = new Array<number>(8).fill(0);
	const w = new Array<number>(8).fill(0);
	let v = seed.slice();
	for (let k = 0; k < 30; k++) {
		const ang = (2 * Math.PI * m * k) / 30;
		for (let i = 0; i < 8; i++) {
			u[i] += Math.cos(ang) * v[i];
			w[i] += Math.sin(ang) * v[i];
		}
		v = apply(c, v);
	}
	const nu = Math.sqrt(dot(u, u));
	const e1 = u.map((x) => x / nu);
	const p = dot(w, e1);
	const w2 = w.map((x, i) => x - p * e1[i]);
	const nw = Math.sqrt(dot(w2, w2));
	return [e1, w2.map((x) => x / nw)];
}

// Pairs of roots at inner product 1 (nearest neighbours, 56 per root)
export function nearestPairs(roots: number[][]): number[] {
	const pairs: number[] = [];
	for (let i = 0; i < roots.length; i++) for (let j = i + 1; j < roots.length; j++) if (Math.abs(dot(roots[i], roots[j]) - 1) < 1e-9) pairs.push(i, j);
	return pairs;
}
