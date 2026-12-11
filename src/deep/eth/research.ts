// Small, exact experiments for the exposition. These are not either SAT algorithm.
export type Rational = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
export function rational(n: bigint, d = 1n): Rational {
	if (!d) throw new RangeError('Zero denominator');
	if (d < 0n) { n = -n; d = -d; }
	const g = gcd(n, d); return { n: n / g, d: d / g };
}
const add = (a: Rational, b: Rational): Rational => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a: Rational, b: Rational): Rational => rational(a.n * b.n, a.d * b.d);
const neg = (a: Rational): Rational => ({ n: -a.n, d: a.d });
export const rationalText = (a: Rational): string => a.d === 1n ? String(a.n) : `${a.n}/${a.d}`;
const choose = (n: number, k: number): bigint => {
	let b = 1n; for (let i = 1; i <= k; i++) b = b * BigInt(n - i + 1) / BigInt(i); return b;
};
// Coefficient of z^j in H(t+z), i.e. H^(j)(t)/j!, not the raw derivative.
export function taylorCoefficient(p: bigint[], t: bigint, j: number): bigint {
	return p.reduce((s, c, i) => i < j ? s : s + c * choose(i, j) * t ** BigInt(i - j), 0n);
}
export function vanishingPolynomial(nodes: bigint[], jets: number): bigint[] {
	let p = [1n];
	for (const t of nodes) for (let j = 0; j < jets; j++) {
		const next = Array<bigint>(p.length + 1).fill(0n);
		p.forEach((c, i) => { next[i] -= t * c; next[i + 1] += c; }); p = next;
	}
	return p;
}
export function recoverHermite(nodes: bigint[], values: bigint[][], degree: number): Rational[] | null {
	if (nodes.length !== values.length || new Set(nodes.map(String)).size !== nodes.length) throw new RangeError('Distinct nodes and matching jets required');
	const rows: Rational[][] = [];
	nodes.forEach((t, k) => values[k].forEach((v, j) => rows.push([
		...Array.from({ length: degree + 1 }, (_, i) => rational(i < j ? 0n : choose(i, j) * t ** BigInt(i - j))), rational(v),
	])));
	if (rows.length <= degree) return null;
	let pivot = 0;
	for (let col = 0; col <= degree; col++) {
		const row = rows.findIndex((r, i) => i >= pivot && r[col].n !== 0n);
		if (row < 0) return null;
		[rows[pivot], rows[row]] = [rows[row], rows[pivot]];
		const inv = rational(rows[pivot][col].d, rows[pivot][col].n);
		rows[pivot] = rows[pivot].map((v) => mul(v, inv));
		for (let i = 0; i < rows.length; i++) if (i !== pivot) {
			const c = rows[i][col]; rows[i] = rows[i].map((v, k) => add(v, neg(mul(c, rows[pivot][k]))));
		}
		pivot++;
	}
	if (rows.some((r) => r.slice(0, degree + 1).every((v) => v.n === 0n) && r[degree + 1].n !== 0n)) throw new RangeError('Inconsistent Taylor data');
	return rows.slice(0, degree + 1).map((r) => r[degree + 1]);
}

// Logarithms avoid ever allocating a number of size n = exp(L).
export function frontierRatios(L: number, epsilon: number, r: number): { claimed: number; weak: number; gap: number } {
	if (!(L > 1 && epsilon > 0 && epsilon < 1 && (r === 1 || r === 2))) throw new RangeError('Invalid asymptotic parameters');
	const claimed = r * Math.log(Math.log(L)) - 0.5 * Math.log(L), weak = -epsilon * L;
	return { claimed, weak, gap: claimed - weak };
}
export function segmentationBudget(L: number, beta: number, csp: boolean): { branch: number; solve: number; total: number; logB: number } {
	if (!(L >= 8 && beta > 0 && beta * Math.log(L) <= L)) throw new RangeError('Require 1 < b ≤ t');
	const logB = beta * Math.log(L), branch = Math.exp(-logB);
	const solve = csp ? 1 / Math.sqrt(L) : logB / Math.sqrt(L + Math.log(logB));
	return { branch, solve, total: branch + solve, logB };
}
