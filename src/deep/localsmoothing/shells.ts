// The stationary-phase focusing model in Proposition 8.1, with its unknown
// comparison constants suppressed. This integrates the radial scale model;
// it does not evaluate an actual wave solution.
export function focusingShells(n: number, p: number, octaves: number) {
	const a = (n - 1) * (p / 2 - 1), exponent = a - 1;
	const masses = Array.from({ length: octaves }, (_, j) => Math.abs(exponent) < 1e-10
		? Math.LN2
		: Math.exp(exponent * j * Math.LN2) * Math.expm1(exponent * Math.LN2) / exponent);
	const total = masses.reduce((sum, v) => sum + v, 0);
	return { a, exponent, masses, total, norm: total ** (1 / p), sobolev: exponent / p };
}
