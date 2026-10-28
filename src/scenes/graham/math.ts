// Pure math for Graham's rearrangement conjecture (no three.js).
//
// Statement (Graham 1971; Erdős–Graham problem list): for a prime p and any
// set A ⊆ Z_p \ {0} of size k, there is an ordering a_1, …, a_k of A whose
// partial sums s_j = a_1 + … + a_j (j = 1, …, k) are pairwise distinct mod p.
//
// Note the empty sum s_0 = 0 is NOT one of the sums: s_i = s_j with 1 ≤ i < j
// means the block a_{i+1} + … + a_j ≡ 0, so the condition is "no zero-sum
// block that does not start at a_1". A prefix may sum to 0 (e.g. when
// ΣA ≡ 0 the last sum s_k is 0, which is unavoidable and allowed).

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

export type Rng = () => number;

export const mod = (x: number, p: number): number => ((x % p) + p) % p;

export function primesUpTo(n: number): number[] {
	const out: number[] = [];
	for (let q = 2; q <= n; q++) {
		let prime = true;
		for (let d = 2; d * d <= q; d++) if (q % d === 0) prime = false;
		if (prime) out.push(q);
	}
	return out;
}

export function shuffle<T>(a: T[], rng: Rng): T[] {
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		const t = a[i];
		a[i] = a[j];
		a[j] = t;
	}
	return a;
}

// --- Sets ----------------------------------------------------------------------

export type SetType = 'random' | 'interval' | 'progression' | 'symmetric' | 'all nonzero';

export const SET_TYPES: SetType[] = ['random', 'interval', 'progression', 'symmetric', 'all nonzero'];

// A k-subset of Z_p \ {0}, sorted. k is clamped to 1 … p − 1
export function makeSet(p: number, k: number, type: SetType, rng: Rng): number[] {
	k = Math.max(1, Math.min(p - 1, Math.round(k)));
	let out: number[];
	switch (type) {
		case 'interval': // {1, 2, …, k}
			out = Array.from({ length: k }, (_, i) => i + 1);
			break;
		case 'progression': {
			// {b, b + d, …, b + (k−1)d} with 0 avoided: shift b so the AP misses 0
			const d = 1 + Math.floor(rng() * (p - 1));
			// The p residues b + t·d (t = 0 … p−1) hit 0 exactly once, at t0; keep the k right after it
			const b = d; // t = 0 → d, …, t = p − 2 → (p−1)d ≡ −d, t = p − 1 → 0
			const offset = Math.floor(rng() * (p - k)); // any window of length k inside t ∈ [0, p−2]
			out = Array.from({ length: k }, (_, i) => mod(b + (offset + i) * d, p));
			break;
		}
		case 'symmetric': {
			// {±1, ±2, …}: ΣA ≡ 0 when k is even, the classic hard-looking case
			out = [];
			for (let i = 1; out.length < k; i++) {
				out.push(i);
				if (out.length < k) out.push(p - i);
			}
			break;
		}
		case 'all nonzero':
			out = Array.from({ length: p - 1 }, (_, i) => i + 1);
			break;
		default: {
			const all = shuffle(
				Array.from({ length: p - 1 }, (_, i) => i + 1),
				rng
			);
			out = all.slice(0, k);
		}
	}
	return out.sort((x, y) => x - y);
}

// --- Partial sums and collisions -------------------------------------------------

export function partialSums(order: ArrayLike<number>, p: number, out?: Int32Array): Int32Array {
	const s = out ?? new Int32Array(order.length);
	let acc = 0;
	for (let j = 0; j < order.length; j++) {
		acc = (acc + order[j]) % p;
		s[j] = acc;
	}
	return s;
}

// Scratch counters, grown on demand
let counts = new Int32Array(256);
let firstAt = new Int32Array(256);

// Number of colliding pairs {i < j} with s_i = s_j (0 iff the ordering is valid)
export function collisionPairs(order: ArrayLike<number>, p: number): number {
	if (counts.length < p) counts = new Int32Array(p);
	counts.fill(0, 0, p);
	let acc = 0;
	let pairs = 0;
	for (let j = 0; j < order.length; j++) {
		acc = (acc + order[j]) % p;
		pairs += counts[acc]++;
	}
	return pairs;
}

export interface Collision {
	i: number; // 1-based: s_i = s_j, the zero-sum block is a_{i+1} … a_j
	j: number;
	residue: number;
}

// The first collision along the walk (smallest j, then its earlier partner i)
export function firstCollision(order: ArrayLike<number>, p: number): Collision | null {
	if (firstAt.length < p) firstAt = new Int32Array(p);
	firstAt.fill(0, 0, p);
	let acc = 0;
	for (let j = 1; j <= order.length; j++) {
		acc = (acc + order[j - 1]) % p;
		if (firstAt[acc]) return { i: firstAt[acc], j, residue: acc };
		firstAt[acc] = j;
	}
	return null;
}

// All steps j (1-based) whose sum repeats an earlier one, and the residues hit more than once
export function collisionInfo(sums: Int32Array, p: number): { repeated: Uint8Array; multiplicity: Int32Array } {
	const multiplicity = new Int32Array(p);
	for (let j = 0; j < sums.length; j++) multiplicity[sums[j]]++;
	const repeated = new Uint8Array(sums.length);
	for (let j = 0; j < sums.length; j++) if (multiplicity[sums[j]] > 1) repeated[j] = 1;
	return { repeated, multiplicity };
}

// --- Repair heuristic --------------------------------------------------------------
//
// Illustration only, NOT the procedure in the proof. One repair step picks a
// collision s_i = s_j (i < j), i.e. a zero-sum block a_{i+1} … a_j, tries
// several swaps of one block element with an element outside the block, and
// keeps the swap leaving the fewest colliding pairs (ties broken at random,
// worse swaps allowed so it cannot freeze). Swapping a block element with an
// outside one changes that block's sum by a nonzero amount (the two elements
// are distinct), so the chosen zero-sum block is always destroyed, although
// new collisions may appear elsewhere.

export function swapAt(a: number[], u: number, v: number): void {
	const t = a[u];
	a[u] = a[v];
	a[v] = t;
}

export interface Swap {
	u: number; // 0-based positions swapped, u < v
	v: number;
	i: number; // 1-based collision s_i = s_j that was attacked
	j: number;
	before: number; // colliding pairs before and after
	after: number;
}

export class Repairer {
	readonly p: number;
	readonly a: number[];
	readonly s: Int32Array; // s[q] = a_1 + … + a_{q+1} (0-based)
	readonly cnt: Int32Array; // how many partial sums land on each residue
	cost = 0; // colliding pairs Σ C(cnt, 2)

	constructor(order: number[], p: number) {
		this.p = p;
		this.a = order.slice();
		this.s = partialSums(this.a, p);
		this.cnt = new Int32Array(p);
		for (const r of this.s) this.cost += this.cnt[r]++;
	}

	get valid(): boolean {
		return this.cost === 0;
	}

	// Change in colliding pairs if positions u < v were swapped: sums s_u … s_{v−1} shift by a_v − a_u
	delta(u: number, v: number): number {
		const { s, cnt, p } = this;
		const d = mod(this.a[v] - this.a[u], p);
		let delta = 0;
		for (let q = u; q < v; q++) delta -= --cnt[s[q]];
		for (let q = u; q < v; q++) delta += cnt[(s[q] + d) % p]++;
		for (let q = u; q < v; q++) cnt[(s[q] + d) % p]--;
		for (let q = u; q < v; q++) cnt[s[q]]++;
		return delta;
	}

	apply(u: number, v: number): void {
		if (u > v) [u, v] = [v, u];
		const { s, cnt, p } = this;
		const d = mod(this.a[v] - this.a[u], p);
		for (let q = u; q < v; q++) {
			this.cost -= --cnt[s[q]];
			s[q] = (s[q] + d) % p;
			this.cost += cnt[s[q]]++;
		}
		swapAt(this.a, u, v);
	}

	// A collision as 0-based step indices lo < hi with s[lo] = s[hi]
	pickCollision(rng: Rng, first: boolean): [number, number] | null {
		if (this.cost === 0) return null;
		const { s, cnt } = this;
		const k = s.length;
		if (first) {
			const c = firstCollision(this.a, this.p)!;
			return [c.i - 1, c.j - 1];
		}
		// A uniformly random colliding step, paired with its nearest equal neighbour
		let bad = 0;
		for (let q = 0; q < k; q++) if (cnt[s[q]] > 1) bad++;
		let pick = Math.floor(rng() * bad);
		let q = 0;
		for (; q < k; q++) if (cnt[s[q]] > 1 && pick-- === 0) break;
		for (let o = 1; o < k; o++) {
			if (q - o >= 0 && s[q - o] === s[q]) return [q - o, q];
			if (q + o < k && s[q + o] === s[q]) return [q, q + o];
		}
		return null;
	}

	step(rng: Rng, candidates = 32, first = false): Swap | null {
		const c = this.pickCollision(rng, first);
		if (!c) return null;
		const [lo, hi] = c;
		const k = this.a.length;
		const len = hi - lo; // block = positions lo+1 … hi
		const outside = k - len;
		const before = this.cost;
		let best = Infinity;
		let bu = -1;
		let bv = -1;
		for (let t = 0; t < candidates; t++) {
			const u = lo + 1 + Math.floor(rng() * len);
			let v = Math.floor(rng() * outside);
			if (v > lo) v += len; // skip the block
			const a = Math.min(u, v);
			const b = Math.max(u, v);
			const score = this.delta(a, b) + rng() * 0.9;
			if (score < best) {
				best = score;
				bu = a;
				bv = b;
			}
		}
		this.apply(bu, bv);
		return { u: bu, v: bv, i: lo + 1, j: hi + 1, before, after: this.cost };
	}

	// Simulated annealing with random swaps (a stronger search, used when the
	// illustrated repair is slow, e.g. for k close to p). Returns true once valid
	anneal(rng: Rng, iterations: number, temperature: { T: number }): boolean {
		const k = this.a.length;
		for (let it = 0; it < iterations && this.cost > 0; it++) {
			let u = Math.floor(rng() * k);
			let v = Math.floor(rng() * k);
			if (u === v) continue;
			if (u > v) [u, v] = [v, u];
			const delta = this.delta(u, v);
			if (delta <= 0 || rng() < Math.exp(-delta / temperature.T)) this.apply(u, v);
			temperature.T = Math.max(0.15, temperature.T * 0.9999);
		}
		return this.cost === 0;
	}
}

// Number of illustrated repair steps from a given ordering, or −1 after maxSteps
export function repairCount(order: number[], p: number, rng: Rng, maxSteps = 2000): number {
	const r = new Repairer(order, p);
	for (let n = 0; n <= maxSteps; n++) {
		if (r.valid) {
			for (let q = 0; q < order.length; q++) order[q] = r.a[q];
			return n;
		}
		r.step(rng);
	}
	return -1;
}

// --- An explicit ordering of all of Z_p \ {0} --------------------------------------
//
// With g a primitive root, a_j = (g − 1)·g^(j−1) for j = 1 … p−1 runs through
// every nonzero residue once, and telescoping gives s_j = g^j − 1, which are
// distinct for j = 1 … p−1 (the last one is g^(p−1) − 1 = 0).

export function primitiveRoot(p: number): number {
	if (p === 2) return 1;
	const factors: number[] = [];
	let n = p - 1;
	for (let d = 2; d * d <= n; d++) {
		if (n % d === 0) factors.push(d);
		while (n % d === 0) n /= d;
	}
	if (n > 1) factors.push(n);
	const pow = (b: number, e: number): number => {
		let r = 1;
		b %= p;
		for (; e > 0; e >>= 1, b = (b * b) % p) if (e & 1) r = (r * b) % p;
		return r;
	};
	for (let g = 2; g < p; g++) if (factors.every((f) => pow(g, (p - 1) / f) !== 1)) return g;
	return 1;
}

export function primitiveRootOrdering(p: number): number[] {
	const g = primitiveRoot(p);
	const out: number[] = [];
	let x = mod(g - 1, p);
	for (let j = 1; j < p; j++) {
		out.push(x);
		x = (x * g) % p;
	}
	return out;
}

// --- Exact search for small p --------------------------------------------------------

// Depth-first search for a valid ordering of A (p ≤ 31 so residue sets fit in a bitmask).
// Returns the ordering or null, and the number of search nodes visited
export function findValidOrdering(A: number[], p: number): { order: number[] | null; nodes: number } {
	const k = A.length;
	const order = new Array<number>(k);
	let nodes = 0;
	const full = (1 << k) - 1;
	const dfs = (used: number, seen: number, sum: number, depth: number): boolean => {
		nodes++;
		if (used === full) return true;
		for (let t = 0; t < k; t++) {
			if (used & (1 << t)) continue;
			const s = (sum + A[t]) % p;
			if (seen & (1 << s)) continue;
			order[depth] = A[t];
			if (dfs(used | (1 << t), seen | (1 << s), s, depth + 1)) return true;
		}
		return false;
	};
	const ok = dfs(0, 0, 0, 0);
	return { order: ok ? order : null, nodes };
}

// Is the ordering valid (all k partial sums distinct)?
export function isValid(order: ArrayLike<number>, p: number): boolean {
	return collisionPairs(order, p) === 0;
}

// Subset of Z_p \ {0} from a bitmask over 1 … p−1
export function subsetFromMask(mask: number, p: number): number[] {
	const out: number[] = [];
	for (let r = 1; r < p; r++) if (mask & (1 << (r - 1))) out.push(r);
	return out;
}

// A certificate that A has a valid ordering: first the cheap randomized
// repair, then (if that stalls) the exact depth-first search. Either way the
// returned ordering is checked, so a non-null result is a proof for this A.
export function certify(A: number[], p: number, rng: Rng, repairBudget = 400): { order: number[] | null; method: 'repair' | 'search' } {
	const order = shuffle(A.slice(), rng);
	if (repairCount(order, p, rng, repairBudget) >= 0 && isValid(order, p)) return { order, method: 'repair' };
	const r0 = new Repairer(order, p);
	if (r0.anneal(rng, 200000, { T: 1.5 }) && isValid(r0.a, p)) return { order: r0.a.slice(), method: 'repair' };
	const r = findValidOrdering(A, p);
	return { order: r.order && isValid(r.order, p) ? r.order : null, method: 'search' };
}

// Multiplying by a unit c maps valid orderings to valid orderings, so it is
// enough to check one set per dilation class {c·A}. True iff mask is the
// smallest bitmask in its class
export function isCanonical(mask: number, p: number): boolean {
	for (let c = 2; c < p; c++) {
		let m = 0;
		for (let r = 1; r < p; r++) if (mask & (1 << (r - 1))) m |= 1 << (((r * c) % p) - 1);
		if (m >>> 0 < mask >>> 0) return false;
	}
	return true;
}
