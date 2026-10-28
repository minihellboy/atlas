// A polynomial map R² → R² with Jacobian determinant ≡ 1: a composition of
// two polynomial shears S1(x, y) = (x, y + a x²) and S2(x, y) = (x + b y², y).
// Each shear has det J = 1, so the composition F = S2 ∘ S1 does too, and
// F preserves area. (Such "tame" maps are invertible; the 2026 counterexample
// in C³ is not of this kind.)

export function shearMap(a: number, b: number, x: number, y: number, out: number[]): number[] {
	const y1 = y + a * x * x;
	out[0] = x + b * y1 * y1;
	out[1] = y1;
	return out;
}

// Exact Jacobian matrix of F at (x, y)
export function jacobian(a: number, b: number, x: number, y: number): [number, number, number, number] {
	const y1 = y + a * x * x;
	// d/dx, d/dy of x2 = x + b y1², y2 = y1
	return [1 + 2 * b * y1 * 2 * a * x, 2 * b * y1, 2 * a * x, 1];
}

// Shoelace area of a closed polygon given as flat [x0, y0, x1, y1, ...]
export function polygonArea(xy: ArrayLike<number>): number {
	let s = 0;
	const n = xy.length / 2;
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		s += xy[2 * i] * xy[2 * j + 1] - xy[2 * j] * xy[2 * i + 1];
	}
	return Math.abs(s) / 2;
}

// The image of the square [x0, x0 + h] × [y0, y0 + h], its boundary sampled k times per side
export function warpedCell(a: number, b: number, x0: number, y0: number, h: number, k: number, out: Float64Array): Float64Array {
	const p = [0, 0];
	let o = 0;
	const push = (x: number, y: number): void => {
		shearMap(a, b, x, y, p);
		out[o++] = p[0];
		out[o++] = p[1];
	};
	for (let i = 0; i < k; i++) push(x0 + (h * i) / k, y0);
	for (let i = 0; i < k; i++) push(x0 + h, y0 + (h * i) / k);
	for (let i = 0; i < k; i++) push(x0 + h - (h * i) / k, y0 + h);
	for (let i = 0; i < k; i++) push(x0, y0 + h - (h * i) / k);
	return out;
}
