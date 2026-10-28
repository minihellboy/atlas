// Real points of y² = x³ + ax + b and the chord-and-tangent group law (pure math)

// The three real roots e1 < e2 < e3 of x³ + ax + b when 4a³ + 27b² < 0
export function realRoots(a: number, b: number): [number, number, number] {
	const r = 2 * Math.sqrt(-a / 3);
	const phi = Math.acos(((3 * b) / (2 * a)) * Math.sqrt(-3 / a)) / 3;
	const xs = [0, 1, 2].map((k) => r * Math.cos(phi - (2 * Math.PI * k) / 3)).sort((p, q) => p - q);
	return [xs[0], xs[1], xs[2]];
}

export const cubic = (a: number, b: number, x: number): number => x * x * x + a * x + b;

// P + Q for P ≠ ±Q; also returns the third intersection −(P + Q) and the slope
export function addPoints(px: number, py: number, qx: number, qy: number): { x: number; y: number; ny: number; slope: number } {
	const slope = (qy - py) / (qx - px);
	const x = slope * slope - px - qx;
	const ny = py + slope * (x - px); // −(P+Q) = (x, ny) lies on the line PQ
	return { x, y: -ny, ny, slope };
}
