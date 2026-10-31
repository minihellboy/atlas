// Mathematics for the prime-gaps deep dive (no DOM, safe in a worker):
// a segmented sieve with record gaps, residue-class coverings and the
// Jacobsthal function, the Chinese remainder certificate, smooth numbers
// (Ψ, Dickman's ρ, Rankin's trick), the stages of the Erdős–Rankin sieve,
// the 2026 tilted residue law, and the iterated-logarithm shapes of the
// bounds. Integers that can exceed 2⁵³ are BigInt.

// --- Primes -----------------------------------------------------------------------

export function primesUpTo(n: number): number[] {
	const composite = new Uint8Array(n + 1);
	const out: number[] = [];
	for (let i = 2; i <= n; i++) {
		if (composite[i]) continue;
		out.push(i);
		for (let j = i * i; j <= n; j += i) composite[j] = 1;
	}
	return out;
}

export function isPrimeSmall(n: number): boolean {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
}

function powmod(b: bigint, e: bigint, m: bigint): bigint {
	let r = 1n;
	b %= m;
	while (e > 0n) {
		if (e & 1n) r = (r * b) % m;
		b = (b * b) % m;
		e >>= 1n;
	}
	return r;
}

// Miller–Rabin with the first 13 prime bases: a proof of primality below
// 3 317 044 064 679 887 385 961 981 (Sorenson–Webster 2015), a probable-prime
// test above it
export const MR_PROVEN_BELOW = 3317044064679887385961981n;
const MR_BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];

export function isPrimeBig(n: bigint): boolean {
	if (n < 2n) return false;
	for (const p of MR_BASES) {
		if (n === p) return true;
		if (n % p === 0n) return false;
	}
	let d = n - 1n, s = 0;
	while ((d & 1n) === 0n) {
		d >>= 1n;
		s++;
	}
	outer: for (const a of MR_BASES) {
		let x = powmod(a, d, n);
		if (x === 1n || x === n - 1n) continue;
		for (let r = 1; r < s; r++) {
			x = (x * x) % n;
			if (x === n - 1n) continue outer;
		}
		return false;
	}
	return true;
}

export function smallestFactor(n: bigint, bound: number): number {
	for (let p = 2; p <= bound; p++) if (n % BigInt(p) === 0n) return p;
	return 0;
}

// --- Record gaps by a segmented sieve ---------------------------------------------

export interface GapScan {
	limit: number; // primes ≤ limit were scanned
	primes: number;
	records: [p: number, gap: number][]; // gap p → p + gap larger than all earlier ones
	// tail[c] = number of gaps after primes p ∈ [10³, limit] with gap ≥ c·log p,
	// for c = 0, 0.25, 0.5, …: Cramér's model predicts the fraction e^{−c}
	tail: number[];
	tailTotal: number;
	maxCramer: { p: number; gap: number; ratio: number }; // max of gap / log² p for p ≥ 10³
}

export const TAIL_STEP = 0.25;
export const TAIL_BINS = 49; // c up to 12

// Odd-only segmented Eratosthenes; calls onSegment after each segment so a
// worker can stream progress. Exact for limit < 2⁵³ (in practice ≤ 10¹⁰).
export function scanGaps(limit: number, onSegment?: (scan: GapScan) => void, segment = 1 << 17): GapScan {
	const scan: GapScan = { limit: 0, primes: 0, records: [], tail: new Array(TAIL_BINS).fill(0), tailTotal: 0, maxCramer: { p: 0, gap: 0, ratio: 0 } };
	if (limit < 2) return scan;
	const root = Math.floor(Math.sqrt(limit)) + 1;
	const base = primesUpTo(root).filter((p) => p > 2);
	const next = new Float64Array(base.length); // next odd multiple to strike, as an integer
	for (let i = 0; i < base.length; i++) next[i] = base[i] * base[i];
	const bins = new Uint32Array(TAIL_BINS);
	let last = 2, best = 0, count = 1;
	const mark = new Uint8Array(segment);
	const visit = (n: number): void => {
		const g = n - last;
		if (g > best) {
			best = g;
			scan.records.push([last, g]);
		}
		if (last >= 1000) {
			const lg = Math.log(last);
			const c = g / lg;
			const top = Math.min(TAIL_BINS - 1, Math.floor(c / TAIL_STEP));
			bins[top]++;
			const r = c / lg;
			if (r > scan.maxCramer.ratio) scan.maxCramer = { p: last, gap: g, ratio: r };
		}
		last = n;
		count++;
	};
	for (let lo = 3; lo <= limit; lo += 2 * segment) {
		const hi = Math.min(limit, lo + 2 * segment - 1);
		mark.fill(0);
		for (let i = 0; i < base.length; i++) {
			const p = base[i];
			if (p * p > hi) break;
			let m = next[i];
			if (m < lo) m += Math.ceil((lo - m) / (2 * p)) * 2 * p;
			for (let j = (m - lo) / 2; j < segment && m <= hi; j += p, m += 2 * p) mark[j] = 1;
			next[i] = m;
		}
		const n = Math.min(segment, Math.floor((hi - lo) / 2) + 1);
		for (let j = 0; j < n; j++) if (!mark[j]) visit(lo + 2 * j);
		scan.limit = hi;
		scan.primes = count;
		if (onSegment) {
			finishTail(scan, bins);
			onSegment(scan);
		}
	}
	scan.limit = limit;
	scan.primes = count;
	finishTail(scan, bins);
	return scan;
}

function finishTail(scan: GapScan, bins: Uint32Array): void {
	let acc = 0;
	for (let i = TAIL_BINS - 1; i >= 0; i--) {
		acc += bins[i];
		scan.tail[i] = acc;
	}
	scan.tailTotal = acc;
}

// Maximal gaps from OEIS A002386 (lower prime) and A005250 (gap), as far as
// the browser scan can reach comfortably; tests re-derive every one
export const KNOWN_RECORDS: [number, number][] = [
	[2, 1], [3, 2], [7, 4], [23, 6], [89, 8], [113, 14], [523, 18], [887, 20], [1129, 22], [1327, 34],
	[9551, 36], [15683, 44], [19609, 52], [31397, 72], [155921, 86], [360653, 96], [370261, 112], [492113, 114],
	[1349533, 118], [1357201, 132], [2010733, 148], [4652353, 154], [17051707, 180], [20831323, 210],
	[47326693, 220], [122164747, 222], [189695659, 234], [191912783, 248], [387096133, 250], [436273009, 282],
	[1294268491, 288],
];

// --- Factorial and primorial runs ------------------------------------------------

export const factorial = (n: number): bigint => {
	let f = 1n;
	for (let i = 2n; i <= BigInt(n); i++) f *= i;
	return f;
};

export const primorial = (x: number): bigint => primesUpTo(x).reduce((a, p) => a * BigInt(p), 1n);

// The primes just below and above m (probable primes above MR_PROVEN_BELOW)
export function primeNeighbours(m: bigint): { below: bigint; above: bigint } {
	let below = m - 1n, above = m + 1n;
	while (!isPrimeBig(below)) below--;
	while (!isPrimeBig(above)) above++;
	return { below, above };
}

// --- Covering an interval by residue classes --------------------------------------

// Index of the first prime whose class covers n (n ≡ a_p mod p), or −1
export function coveredBy(n: number, primes: number[], classes: (number | null)[]): number {
	for (let i = 0; i < primes.length; i++) {
		const a = classes[i];
		if (a !== null && a !== undefined && ((n - a) % primes[i] + primes[i]) % primes[i] === 0) return i;
	}
	return -1;
}

export function uncovered(y: number, primes: number[], classes: (number | null)[]): number[] {
	const out: number[] = [];
	for (let n = 1; n <= y; n++) if (coveredBy(n, primes, classes) < 0) out.push(n);
	return out;
}

// counts[a] = #{n ∈ set : n ≡ a mod p}
export function classCounts(set: number[], p: number): Int32Array {
	const c = new Int32Array(p);
	for (const n of set) c[n % p]++;
	return c;
}

export function bestClass(set: number[], p: number): { a: number; count: number } {
	const c = classCounts(set, p);
	let a = 0;
	for (let r = 1; r < p; r++) if (c[r] > c[a]) a = r;
	return { a, count: c[a] };
}

export const sift = (set: number[], p: number, a: number): number[] => set.filter((n) => n % p !== a % p);

// Each prime in turn takes the class that covers the most still-uncovered
// numbers of [1, y] (ties to the smallest residue)
export function greedyClasses(y: number, primes: number[]): number[] {
	let left = Array.from({ length: y }, (_, i) => i + 1);
	return primes.map((p) => {
		const { a } = bestClass(left, p);
		left = sift(left, p, a);
		return a;
	});
}

// Exhaustive search for classes a_p (one per prime) covering all of [1, N].
// Depth-first over the primes in increasing order, classes tried richest
// first; a branch is cut when the uncovered count exceeds what the
// remaining primes could cover at best (each its richest class). Classes
// covering nothing are tried once, as "prime unused".
export interface CoverResult {
	classes: number[] | null;
	nodes: number;
	complete: boolean; // false if nodeLimit stopped the search
}

export function coverSearch(N: number, primes: number[], nodeLimit = 2e7): CoverResult {
	const k = primes.length;
	let nodes = 0;
	let aborted = false;
	const chosen = new Array<number>(k).fill(0);
	// covered multiplicity per position (1..N), so classes can be undone
	const cover = new Int32Array(N + 1);
	let open = N;
	const apply = (p: number, a: number, d: 1 | -1): void => {
		let n = a === 0 ? p : a;
		for (; n <= N; n += p) {
			if (d > 0) {
				if (cover[n]++ === 0) open--;
			} else if (--cover[n] === 0) open++;
		}
	};
	const richest = (p: number): number => {
		const c = new Int32Array(p);
		let best = 0;
		for (let n = 1; n <= N; n++) if (!cover[n]) best = Math.max(best, ++c[n % p]);
		return best;
	};
	const dfs = (i: number): boolean => {
		if (open === 0) {
			for (let j = i; j < k; j++) chosen[j] = 0;
			return true;
		}
		if (i === k) return false;
		if (++nodes > nodeLimit) {
			aborted = true;
			return false;
		}
		let bound = 0;
		for (let j = i; j < k && bound < open; j++) bound += richest(primes[j]);
		if (bound < open) return false;
		const p = primes[i];
		const c = new Int32Array(p);
		for (let n = 1; n <= N; n++) if (!cover[n]) c[n % p]++;
		const order = Array.from({ length: p }, (_, a) => a).sort((a, b) => c[b] - c[a] || a - b);
		let triedEmpty = false;
		for (const a of order) {
			if (c[a] === 0) {
				if (triedEmpty) continue;
				triedEmpty = true;
			}
			apply(p, a, 1);
			chosen[i] = a;
			const ok = dfs(i + 1);
			apply(p, a, -1);
			if (ok) return true;
			if (aborted) return false;
		}
		return false;
	};
	const found = dfs(0);
	return { classes: found ? chosen.slice() : null, nodes, complete: !aborted };
}

// j(P_k): the Jacobsthal function of the k-th primorial, the least m such
// that every m consecutive integers contain one coprime to p_1⋯p_k.
// Y = j − 1 is the longest run [1, Y] that one class per prime can cover.
export interface JacobsthalResult {
	k: number;
	primes: number[];
	j: number;
	classes: number[]; // a covering of [1, j − 1]
	nodes: number;
}

export function jacobsthalPrimorial(k: number, startY = 1): JacobsthalResult {
	const primes = primesUpTo(1000).slice(0, k);
	let Y = Math.max(1, startY);
	let best = coverSearch(Y, primes);
	if (!best.classes) throw new Error('startY too large');
	let nodes = best.nodes;
	for (;;) {
		const r = coverSearch(Y + 1, primes);
		nodes += r.nodes;
		if (!r.complete) throw new Error('search limit reached');
		if (!r.classes) break;
		best = r;
		Y++;
	}
	return { k, primes, j: Y + 1, classes: best.classes!, nodes };
}

// The same quantity by brute force for small m: the longest gap between
// consecutive integers coprime to m, scanning one full period
export function jacobsthalBrute(m: number): number {
	const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
	let prev = 1, best = 1;
	for (let n = 2; n <= m + 1; n++) {
		if (gcd(n, m) === 1) {
			best = Math.max(best, n - prev);
			prev = n;
		}
	}
	return best;
}

// --- Chinese remainder theorem and the composite run ------------------------------

// x ≡ r_i (mod m_i) for pairwise coprime m_i; returns 0 ≤ x < M = ∏ m_i
export function crt(residues: bigint[], moduli: bigint[]): { x: bigint; M: bigint } {
	let x = 0n, M = 1n;
	for (let i = 0; i < moduli.length; i++) {
		const m = moduli[i];
		const r = ((residues[i] % m) + m) % m;
		// x + M t ≡ r (mod m)
		const inv = modInverse(M % m, m);
		const t = ((((r - x) % m) + m) % m * inv) % m;
		x += M * t;
		M *= m;
	}
	return { x, M };
}

function modInverse(a: bigint, m: bigint): bigint {
	let [r0, r1] = [m, ((a % m) + m) % m];
	let [s0, s1] = [0n, 1n];
	while (r1) {
		const q = r0 / r1;
		[r0, r1] = [r1, r0 - q * r1];
		[s0, s1] = [s1, s0 - q * s1];
	}
	if (r0 !== 1n) throw new Error('not invertible');
	return ((s0 % m) + m) % m;
}

export interface Certificate {
	N: bigint; // N + 1, …, N + y are all composite
	M: bigint; // product of the primes used
	witness: number[]; // witness[k − 1] = a prime p with p | N + k and p < N + k
	ok: boolean;
}

// Lemma 1.1 of Ford–Green–Konyagin–Maynard–Tao: if the classes cover [1, y],
// the N in (x, x + M] with N ≡ −a_p (mod p) starts a run of y composites
export function certificate(primes: number[], classes: number[], y: number): Certificate {
	const { x, M } = crt(classes.map((a) => BigInt(-a)), primes.map(BigInt));
	const xmax = BigInt(Math.max(...primes));
	const N = x > xmax ? x : x + M;
	const witness: number[] = [];
	let ok = true;
	for (let k = 1; k <= y; k++) {
		const v = N + BigInt(k);
		const p = primes.find((q) => v % BigInt(q) === 0n);
		if (p === undefined || v <= BigInt(p)) ok = false;
		witness.push(p ?? 0);
	}
	return { N, M, witness, ok };
}

// --- Smooth numbers -------------------------------------------------------------

export function largestPrimeFactors(n: number): Uint32Array {
	const P = new Uint32Array(n + 1);
	P[1] = 1;
	for (let p = 2; p <= n; p++) {
		if (P[p]) continue;
		for (let m = p; m <= n; m += p) P[m] = p;
	}
	return P;
}

// Ψ(x, y) = #{1 ≤ n ≤ x : every prime factor of n is ≤ y} (1 counts)
export function psi(x: number, y: number, lpf: Uint32Array): number {
	let c = 0;
	for (let n = 1; n <= x; n++) if (lpf[n] <= y) c++;
	return c;
}

// Dickman's ρ: ρ = 1 on [0, 1] and u ρ(u) = ∫_{u−1}^{u} ρ(t) dt (equivalent to
// u ρ'(u) = −ρ(u − 1)), by the trapezoid rule on a grid of step 1/steps. The
// right side is a sum of positive terms, so the relative error stays O(h²)
// even where ρ is tiny (ρ(10) ≈ 2.8·10⁻¹¹).
export function dickmanTable(umax: number, steps = 10000): Float64Array {
	const n = Math.ceil(umax * steps);
	const r = new Float64Array(n + 1);
	const h = 1 / steps;
	for (let i = 0; i <= Math.min(n, steps); i++) r[i] = 1;
	// window = Σ_{j=i−steps+1}^{i−1} r[j], maintained as i advances
	let window = 0;
	for (let j = 1; j < steps; j++) window += r[j];
	for (let i = steps + 1; i <= n; i++) {
		window += r[i - 1] - r[i - steps];
		const u = i * h;
		r[i] = (h * (r[i - steps] / 2 + window)) / (u - h / 2);
	}
	return r;
}

export function dickman(u: number, table?: Float64Array, steps = 10000): number {
	if (u <= 1) return 1;
	const t = table ?? dickmanTable(Math.ceil(u) + 1, steps);
	const i = u * steps, i0 = Math.floor(i);
	return t[i0] + (t[Math.min(i0 + 1, t.length - 1)] - t[i0]) * (i - i0);
}

// Rankin's trick (1938): for 0 < σ < 1, Ψ(x, y) ≤ Σ_{n y-smooth} (x/n)^σ
// = x^σ ∏_{p ≤ y} (1 − p^{−σ})^{−1}. Returns log of the right side.
export function rankinLogBound(x: number, y: number, sigma: number, primes: number[]): number {
	let s = sigma * Math.log(x);
	for (const p of primes) {
		if (p > y) break;
		s -= Math.log1p(-(p ** -sigma));
	}
	return s;
}

// The log of the bound is convex in σ (a sum of convex functions), so a
// ternary search finds the best σ in (0, 1)
export function rankinBest(x: number, y: number, primes: number[]): { sigma: number; bound: number } {
	let lo = 0.01, hi = 0.999;
	for (let i = 0; i < 48; i++) {
		const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
		if (rankinLogBound(x, y, a, primes) < rankinLogBound(x, y, b, primes)) hi = b;
		else lo = a;
	}
	const sigma = (lo + hi) / 2;
	return { sigma, bound: Math.exp(rankinLogBound(x, y, sigma, primes)) };
}

// --- The Erdős–Rankin sieve, stage by stage --------------------------------------

// Stage 1: a_p = 0 for p ≤ w and for z < p ≤ x/2. On [1, y] with y < x·w/2
// the survivors are 1, the primes in (x/2, y] and the numbers whose prime
// factors all lie in (w, z] (a composite with a factor > x/2 would have a
// cofactor < 2y/x < w). Stage 2: each prime in (w, z] greedily. Stage 3:
// the primes in (x/2, x], by the chosen strategy.
export interface RankinStages {
	x: number;
	y: number;
	w: number;
	z: number;
	stage1: number[];
	stage1Primes: number;
	stage1Smooth: number;
	stage2: number[];
	stage2Primes: number;
	large: number[]; // the primes in (x/2, x]
}

export function rankinStages(x: number, y: number, w: number, z: number, isPrime: (n: number) => boolean): RankinStages {
	const primes = primesUpTo(x);
	let set: number[] = [];
	for (let n = 1; n <= y; n++) {
		let hit = false;
		for (const p of primes) {
			if (p > x / 2) break;
			if (p > w && p <= z) continue;
			if (n % p === 0) {
				hit = true;
				break;
			}
		}
		if (!hit) set.push(n);
	}
	const stage1 = set;
	const stage1Primes = stage1.filter(isPrime).length;
	for (const p of primes) {
		if (p <= w || p > z) continue;
		set = sift(set, p, bestClass(set, p).a);
	}
	return {
		x, y, w, z,
		stage1,
		stage1Primes,
		stage1Smooth: stage1.length - stage1Primes,
		stage2: set,
		stage2Primes: set.filter(isPrime).length,
		large: primes.filter((p) => p > x / 2),
	};
}

export type Strategy = 'uniform' | 'occupied' | 'richest';

// Stage 3 on a survivor set: each large prime picks one class. Returns the
// survivor count after each prime (index 0 = before any).
export function largePrimeStage(set: number[], large: number[], strategy: Strategy, rng: () => number): { curve: number[]; left: number[] } {
	let left = set.slice();
	const curve = [left.length];
	for (const p of large) {
		let a: number;
		if (strategy === 'uniform') a = Math.floor(rng() * p);
		else {
			const c = classCounts(left, p);
			if (strategy === 'richest') {
				const max = Math.max(0, ...c);
				const top: number[] = [];
				c.forEach((v, r) => { if (v === max) top.push(r); });
				a = top[Math.floor(rng() * top.length)];
			} else {
				const occ: number[] = [];
				c.forEach((v, r) => { if (v > 0) occ.push(r); });
				a = occ.length ? occ[Math.floor(rng() * occ.length)] : 0;
			}
		}
		left = sift(left, p, a);
		curve.push(left.length);
	}
	return { curve, left };
}

// Largest y for which the full sieve (stage 1, greedy stage 2, greedy stage
// 3 with the primes in (x/2, x]) covers [1, y]: a constructive lower bound for
// Y(x). Each large prime always kills at least one survivor if any remain.
export function rankinCovers(x: number, y: number, w: number, z: number, isPrime: (n: number) => boolean): boolean {
	const s = rankinStages(x, y, w, z, isPrime);
	let left = s.stage2;
	for (const p of s.large) {
		if (!left.length) return true;
		left = sift(left, p, bestClass(left, p).a);
	}
	return left.length === 0;
}

// --- The 2026 tilted residue law -------------------------------------------------

// For a prime p in the tilted range, a_p = 0 with probability 1 − (p − 1)β
// and each nonzero class with probability β, where β/(1 − β) = f(p)/(p − 1).
// Then n survives p with probability β(p − 1) if p | n and 1 − β otherwise,
// so P(n survives every p) = A · ∏_{p | n} f(p) with A = ∏ (1 − β_p).
export const tiltBeta = (p: number, f: number): number => f / (p - 1 + f);

export const tiltF = (p: number, t: number, L: number): number => p ** (-t / L);

export function tiltedA(primes: number[], t: number, L: number): number {
	let logA = 0;
	for (const p of primes) logA += Math.log1p(-tiltBeta(p, tiltF(p, t, L)));
	return Math.exp(logA);
}

export function tiltedSurvival(n: number, primes: number[], t: number, L: number): number {
	let s = tiltedA(primes, t, L);
	for (const p of primes) if (n % p === 0) s *= tiltF(p, t, L);
	return s;
}

// One random draw of the classes; class 0 is the tilt, others uniform
export function tiltedDraw(primes: number[], t: number, L: number, rng: () => number): number[] {
	return primes.map((p) => {
		const b = tiltBeta(p, tiltF(p, t, L));
		const u = rng();
		if (u < 1 - (p - 1) * b) return 0;
		return 1 + Math.min(p - 2, Math.floor((u - (1 - (p - 1) * b)) / b));
	});
}

// Exact rational version for the tests: every class tuple enumerated,
// f(p) = fNum/fDen
export interface Frac {
	n: bigint;
	d: bigint;
}

const fr = (n: bigint, d: bigint): Frac => {
	const g = (a: bigint, b: bigint): bigint => (b ? g(b, a % b) : a < 0n ? -a : a);
	const k = g(n, d) || 1n;
	return { n: n / k, d: d / k };
};
export const fadd = (a: Frac, b: Frac): Frac => fr(a.n * b.d + b.n * a.d, a.d * b.d);
export const fmul = (a: Frac, b: Frac): Frac => fr(a.n * b.n, a.d * b.d);
export const fsub = (a: Frac, b: Frac): Frac => fr(a.n * b.d - b.n * a.d, a.d * b.d);
export const feq = (a: Frac, b: Frac): boolean => a.n * b.d === b.n * a.d;

export function tiltLawEnumerated(n: number, primes: number[], f: Frac[]): { enumerated: Frac; formula: Frac } {
	const one: Frac = { n: 1n, d: 1n };
	const betas = primes.map((p, i) => fr(f[i].n, BigInt(p - 1) * f[i].d + f[i].n));
	let enumerated: Frac = { n: 0n, d: 1n };
	const rec = (i: number, prob: Frac, alive: boolean): void => {
		if (!alive) return;
		if (i === primes.length) {
			enumerated = fadd(enumerated, prob);
			return;
		}
		const p = primes[i];
		for (let a = 0; a < p; a++) {
			const pa = a === 0 ? fsub(one, fmul({ n: BigInt(p - 1), d: 1n }, betas[i])) : betas[i];
			rec(i + 1, fmul(prob, pa), n % p !== a);
		}
	};
	rec(0, one, true);
	let formula = one;
	primes.forEach((p, i) => {
		formula = fmul(formula, fsub(one, betas[i]));
		if (n % p === 0) formula = fmul(formula, f[i]);
	});
	return { enumerated, formula };
}

// --- Shapes of the bounds in iterated logarithms -------------------------------

// Each bound is G(X) ≫ log X · shape(L2, L3, L4) with L_k the k-fold
// iterated logarithm of X; constants are unknown and ignored
export interface Bound {
	id: string;
	label: string;
	who: string;
	year: string;
	tex: string; // G(X)/log X up to a constant
	log10: (L2: number, L3: number, L4: number, L1log10: number) => number; // log10 of G/log X
	kind: 'proved' | 'claimed' | 'conjecture' | 'limit';
}

const lg = Math.log10;
export const BOUNDS: Bound[] = [
	{ id: 'westzynthius', label: 'Westzynthius', who: 'E. Westzynthius', year: '1931', tex: '\\frac{L_3}{L_4}', log10: (_a, L3, L4) => lg(L3) - lg(L4), kind: 'proved' },
	{ id: 'erdos', label: 'Erdős', who: 'P. Erdős', year: '1935', tex: '\\frac{L_2}{L_3^2}', log10: (L2, L3) => lg(L2) - 2 * lg(L3), kind: 'proved' },
	{ id: 'rankin', label: 'Rankin', who: 'R. A. Rankin', year: '1938', tex: '\\frac{L_2 L_4}{L_3^2}', log10: (L2, L3, L4) => lg(L2) + lg(L4) - 2 * lg(L3), kind: 'proved' },
	{ id: 'fgkmt', label: 'FGKMT', who: 'Ford, Green, Konyagin, Maynard, Tao', year: '2014', tex: '\\frac{L_2 L_4}{L_3}', log10: (L2, L3, L4) => lg(L2) + lg(L4) - lg(L3), kind: 'proved' },
	{ id: 'gpt56', label: 'GPT-5.6', who: 'GPT-5.6 Pro, prompted by DottedCalculator', year: '2026', tex: '\\frac{L_2}{L_4}', log10: (L2, _b, L4) => lg(L2) - lg(L4), kind: 'claimed' },
	{ id: 'astra', label: 'OpenAI', who: 'OpenAI (GPT-6 Astra)', year: '2026', tex: '\\frac{L_2^2 L_4}{L_3^2}', log10: (L2, L3, L4) => 2 * lg(L2) + lg(L4) - 2 * lg(L3), kind: 'claimed' },
	{ id: 'mp', label: 'Jacobsthal limit (conj.)', who: 'Maier–Pomerance conjecture Y(x) ≤ x(log x)^{2+o(1)}', year: '1990', tex: 'L_2^{2}', log10: (L2) => 2 * lg(L2), kind: 'limit' },
	{ id: 'cramer', label: 'Cramér', who: 'H. Cramér (conjecture)', year: '1936', tex: 'L_1', log10: (_a, _b, _c, s) => s, kind: 'conjecture' },
];

// Iterated logs from s = log10(log X), so X may be far beyond floating point
export function iterated(s: number): { L1log10: number; L2: number; L3: number; L4: number } {
	const L2 = s * Math.LN10;
	const L3 = Math.log(L2);
	const L4 = Math.log(L3);
	return { L1log10: s, L2, L3, L4 };
}

// --- Seeded randomness ----------------------------------------------------------

export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
