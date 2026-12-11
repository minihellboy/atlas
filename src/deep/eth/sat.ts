// SAT machinery for the ETH deep dive (no DOM, safe in a worker): random
// k-CNF, five solvers that report what they did, and the disjoint
// sparsification of the OpenAI paper's Appendix A.
//
// A literal is ±(v + 1) for variable v ∈ [0, n); a clause is an array of
// literals; a formula is { n, clauses }.

export interface CNF {
	n: number;
	clauses: number[][];
}

export function rng(seed: number): () => number {
	let s = seed >>> 0 || 1;
	return () => {
		// xorshift32: better low bits than an LCG, which matters for coin flips
		s ^= s << 13;
		s >>>= 0;
		s ^= s >>> 17;
		s ^= s << 5;
		s >>>= 0;
		return s / 2 ** 32;
	};
}

// m clauses, each on k distinct variables with random signs
export function randomCNF(n: number, k: number, m: number, seed: number): CNF {
	const r = rng(seed);
	const clauses: number[][] = [];
	for (let i = 0; i < m; i++) {
		const vars = new Set<number>();
		while (vars.size < Math.min(k, n)) vars.add(Math.floor(r() * n));
		clauses.push([...vars].map((v) => (r() < 0.5 ? -(v + 1) : v + 1)));
	}
	return { n, clauses };
}

// Bench budgets: keep every solver under a few seconds in the worst case
export const LIMITS = { brute: 24, dpllNodes: 3e6, countNodes: 4e5, flips: 4e6, trials: 3e4 };

export const litVar = (l: number): number => Math.abs(l) - 1;
export const litTrue = (l: number, value: boolean): boolean => (l > 0) === value;

export function satisfies(f: CNF, a: ArrayLike<boolean | number>): boolean {
	return f.clauses.every((c) => c.some((l) => litTrue(l, !!a[litVar(l)])));
}

export interface Result<Count extends number | bigint = number | bigint> {
	sat: boolean | null; // null: an incomplete solver gave up
	count?: Count; // #SAT; the component counter uses exact BigInt arithmetic
	nodes: number; // what the solver counts as work: assignments, decisions, flips or trials
	ms: number;
	witness?: boolean[];
	gaveUp?: boolean;
}

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// --- Brute force: all 2ⁿ assignments as bit masks ------------------------------

export function bruteForce(f: CNF): Result<number> {
	const t0 = now();
	const { n } = f;
	if (n > 30) throw new Error('brute force is limited to n ≤ 30');
	const pos = f.clauses.map((c) => c.reduce((s, l) => (l > 0 ? s | (1 << litVar(l)) : s), 0));
	const neg = f.clauses.map((c) => c.reduce((s, l) => (l < 0 ? s | (1 << litVar(l)) : s), 0));
	const m = pos.length;
	let count = 0, first = -1;
	const N = 2 ** n;
	for (let a = 0; a < N; a++) {
		let ok = true;
		for (let i = 0; i < m; i++)
			if ((a & pos[i]) === 0 && (~a & neg[i]) === 0) {
				ok = false;
				break;
			}
		if (ok) {
			if (first < 0) first = a;
			count++;
		}
	}
	const witness = first < 0 ? undefined : Array.from({ length: n }, (_, v) => ((first >> v) & 1) === 1);
	return { sat: count > 0, count, nodes: N, ms: now() - t0, witness };
}

// --- DPLL with unit propagation (decision) ----------------------------------------

// value[v]: 0 unassigned, 1 true, −1 false
const litVal = (value: Int8Array, l: number): number => (l > 0 ? value[l - 1] : -value[-l - 1]);

// Propagates to fixpoint; returns false on a conflict. Assigned variables go on trail.
function propagate(f: CNF, value: Int8Array, trail: number[]): boolean {
	for (let changed = true; changed; ) {
		changed = false;
		for (const c of f.clauses) {
			let free = 0, unit = 0, sat = false;
			for (const l of c) {
				const x = litVal(value, l);
				if (x > 0) {
					sat = true;
					break;
				}
				if (x === 0) {
					free++;
					unit = l;
				}
			}
			if (sat) continue;
			if (free === 0) return false;
			if (free === 1) {
				value[litVar(unit)] = unit > 0 ? 1 : -1;
				trail.push(litVar(unit));
				changed = true;
			}
		}
	}
	return true;
}

// Branch variable: most occurrences in the shortest open clauses
function pickVar(f: CNF, value: Int8Array): number {
	let best = -1, bestScore = -1;
	const score = new Float64Array(f.n);
	for (const c of f.clauses) {
		let free = 0, sat = false;
		for (const l of c) {
			const x = litVal(value, l);
			if (x > 0) sat = true;
			else if (x === 0) free++;
		}
		if (sat || !free) continue;
		const w = 2 ** -free;
		for (const l of c) if (litVal(value, l) === 0) score[litVar(l)] += w;
	}
	for (let v = 0; v < f.n; v++)
		if (value[v] === 0 && score[v] > bestScore) {
			bestScore = score[v];
			best = v;
		}
	return best;
}

export function dpll(f: CNF, maxNodes = Infinity): Result {
	const t0 = now();
	const value = new Int8Array(f.n);
	let nodes = 0, gaveUp = false;
	const undo = (trail: number[], from: number): void => {
		while (trail.length > from) value[trail.pop()!] = 0;
	};
	const trail: number[] = [];
	const solve = (): boolean => {
		if (!propagate(f, value, trail)) return false;
		const v = pickVar(f, value);
		if (v < 0) return true; // every clause satisfied (open clauses would have a free variable)
		for (const s of [1, -1]) {
			if (++nodes > maxNodes) {
				gaveUp = true;
				return false;
			}
			const mark = trail.length;
			value[v] = s;
			trail.push(v);
			if (solve()) return true;
			undo(trail, mark);
			if (gaveUp) return false;
		}
		return false;
	};
	const sat = solve();
	const witness = sat ? Array.from(value, (x) => x > 0) : undefined;
	return { sat: gaveUp ? null : sat, nodes, ms: now() - t0, witness, gaveUp };
}

// --- #SAT: DPLL counting with connected components and a component cache ------------

export function countSAT(f: CNF, maxNodes = Infinity): Result<bigint> {
	const t0 = now();
	const cache = new Map<string, bigint>();
	let nodes = 0, gaveUp = false;

	// Counts assignments of the variables in vars satisfying clauses (all clause
	// variables are in vars). Clauses are reduced: no assigned literals left.
	const count = (clauses: number[][], vars: number[]): bigint => {
		if (gaveUp) return 0n;
		if (!clauses.length) return 1n << BigInt(vars.length);
		for (const c of clauses) if (!c.length) return 0n;
		// Unit propagation: a unit literal is forced, the count is that of the rest
		const unit = clauses.find((c) => c.length === 1);
		if (unit) return count(assign(clauses, unit[0]), vars.filter((v) => v !== litVar(unit[0])));
		// Split into connected components (variables linked by sharing a clause)
		const comps = components(clauses, vars);
		if (comps.length > 1) {
			let prod = 1n;
			for (const [cl, vs] of comps) {
				prod *= count(cl, vs);
				if (!prod) return 0n;
			}
			return prod;
		}
		const key = clauses.map((c) => [...c].sort((a, b) => a - b).join(',')).sort().join(';') + '|' + vars.length;
		const hit = cache.get(key);
		if (hit !== undefined) return hit;
		// Branch on the most frequent variable
		const occ = new Map<number, number>();
		for (const c of clauses) for (const l of c) occ.set(litVar(l), (occ.get(litVar(l)) ?? 0) + 1);
		let v = -1, best = -1;
		for (const [u, k] of occ) if (k > best) [v, best] = [u, k];
		const rest = vars.filter((u) => u !== v);
		let total = 0n;
		for (const l of [v + 1, -(v + 1)]) {
			if (++nodes > maxNodes) {
				gaveUp = true;
				return 0n;
			}
			total += count(assign(clauses, l), rest);
		}
		cache.set(key, total);
		return total;
	};
	const vars = Array.from({ length: f.n }, (_, v) => v);
	const total = count(f.clauses.map((c) => [...new Set(c)]).filter((c) => !c.some((l) => c.includes(-l))), vars);
	return { sat: gaveUp ? null : total > 0n, count: gaveUp ? undefined : total, nodes, ms: now() - t0, gaveUp };
}

// Sets literal l true: drops satisfied clauses, removes the false literal elsewhere
function assign(clauses: number[][], l: number): number[][] {
	const out: number[][] = [];
	for (const c of clauses) {
		if (c.includes(l)) continue;
		out.push(c.includes(-l) ? c.filter((x) => x !== -l) : c);
	}
	return out;
}

function components(clauses: number[][], vars: number[]): [number[][], number[]][] {
	const parent = new Map<number, number>(vars.map((v) => [v, v]));
	const find = (x: number): number => {
		while (parent.get(x)! !== x) {
			parent.set(x, parent.get(parent.get(x)!)!);
			x = parent.get(x)!;
		}
		return x;
	};
	for (const c of clauses) for (let i = 1; i < c.length; i++) parent.set(find(litVar(c[i])), find(litVar(c[0])));
	const groups = new Map<number, [number[][], number[]]>();
	for (const v of vars) {
		const root = find(v);
		if (!groups.has(root)) groups.set(root, [[], []]);
		groups.get(root)![1].push(v);
	}
	for (const c of clauses) groups.get(find(litVar(c[0])))![0].push(c);
	return [...groups.values()];
}

// --- Schöning's random walk (1999): restarts of 3n flips --------------------------

export function schoening(f: CNF, maxFlips: number, seed: number): Result {
	const t0 = now();
	const r = rng(seed);
	const { n, clauses } = f;
	const m = clauses.length;
	const occ: number[][] = Array.from({ length: n }, () => []);
	clauses.forEach((c, i) => c.forEach((l) => occ[litVar(l)].push(i)));
	const a = new Uint8Array(n);
	const trueLits = new Int32Array(m);
	// Unsatisfied clauses as an indexed set for O(1) random choice
	const unsat: number[] = [];
	const where = new Int32Array(m).fill(-1);
	const add = (i: number): void => {
		where[i] = unsat.length;
		unsat.push(i);
	};
	const remove = (i: number): void => {
		const j = where[i], last = unsat.pop()!;
		if (last !== i) {
			unsat[j] = last;
			where[last] = j;
		}
		where[i] = -1;
	};
	let flips = 0;
	while (flips < maxFlips) {
		for (let v = 0; v < n; v++) a[v] = r() < 0.5 ? 1 : 0;
		unsat.length = 0;
		where.fill(-1);
		for (let i = 0; i < m; i++) {
			let t = 0;
			for (const l of clauses[i]) if (litTrue(l, a[litVar(l)] === 1)) t++;
			trueLits[i] = t;
			if (!t) add(i);
		}
		for (let step = 0; step < 3 * n && flips < maxFlips; step++) {
			if (!unsat.length) break;
			const c = clauses[unsat[Math.floor(r() * unsat.length)]];
			const v = litVar(c[Math.floor(r() * c.length)]);
			a[v] ^= 1;
			flips++;
			for (const i of occ[v]) {
				// The clause's literals on v changed truth: recount (clauses are short)
				let t = 0;
				for (const l of clauses[i]) if (litTrue(l, a[litVar(l)] === 1)) t++;
				if (t && !trueLits[i]) remove(i);
				else if (!t && trueLits[i]) add(i);
				trueLits[i] = t;
			}
		}
		if (!unsat.length) return { sat: true, nodes: flips, ms: now() - t0, witness: Array.from(a, (x) => x === 1) };
	}
	return { sat: null, nodes: flips, ms: now() - t0, gaveUp: true };
}

// --- PPZ (Paturi–Pudlák–Zane 1997): random order, forced values when a clause is unit

export function ppz(f: CNF, maxTrials: number, seed: number): Result {
	const t0 = now();
	const r = rng(seed);
	const { n, clauses } = f;
	const occ: number[][] = Array.from({ length: n }, () => []);
	clauses.forEach((c, i) => c.forEach((l) => occ[litVar(l)].push(i)));
	const value = new Int8Array(n);
	const order = Array.from({ length: n }, (_, v) => v);
	for (let trial = 1; trial <= maxTrials; trial++) {
		value.fill(0);
		for (let i = n - 1; i > 0; i--) {
			const j = Math.floor(r() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		for (const v of order) {
			// Forced if some clause has v as its only non-false literal and is not yet satisfied
			let forced = 0;
			for (const i of occ[v]) {
				let sat = false, other = false, lit = 0;
				for (const l of clauses[i]) {
					const x = litVal(value, l);
					if (x > 0) sat = true;
					else if (x === 0) {
						if (litVar(l) === v) lit = l;
						else other = true;
					}
				}
				if (!sat && !other && lit) {
					forced = lit > 0 ? 1 : -1;
					break;
				}
			}
			value[v] = forced || (r() < 0.5 ? 1 : -1);
		}
		const a = Array.from(value, (x) => x > 0);
		if (satisfies(f, a)) return { sat: true, nodes: trial, ms: now() - t0, witness: a };
	}
	return { sat: null, nodes: maxTrials, ms: now() - t0, gaveUp: true };
}

// --- Disjoint sparsification (OpenAI paper, Appendix A) ------------------------------
//
// Branch while some nonempty proper subset H of a width-c clause lies in at
// least θ_j = M^j width-c clauses, j = c − |H| (smallest c first, then largest
// |H|). Children: F_A = G ∧ H and F_B = G ∧ P₁ ∧ … ∧ P_z ∧ ¬ℓ for ℓ ∈ H, where
// H ∪ P_a are the width-c clauses containing H and G is everything else. The
// children split the satisfying assignments of the parent disjointly.

export interface SparseNode {
	clauses: number[][];
	children: SparseNode[];
	H?: number[];
	c?: number;
	empty: boolean; // contains the empty clause
}

const key = (c: number[]): string => c.join(',');

// Sorted, duplicate-free literals; drops tautologies, repeated clauses and
// clauses containing another clause (the antichain condition of Appendix A)
export function normalize(clauses: number[][]): number[][] {
	const set = new Map<string, number[]>();
	for (const c of clauses) {
		const s = [...new Set(c)].sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
		if (s.some((l) => s.includes(-l))) continue;
		set.set(key(s), s);
	}
	const list = [...set.values()].sort((a, b) => a.length - b.length);
	const out: number[][] = [];
	for (const c of list) if (!out.some((d) => d.every((l) => c.includes(l)))) out.push(c);
	return out;
}

function subsets(c: number[]): number[][] {
	const out: number[][] = [];
	for (let mask = 1; mask < (1 << c.length) - 1; mask++) out.push(c.filter((_, i) => (mask >> i) & 1));
	return out;
}

export function sparsify(f: CNF, M: number, maxNodes = 400): { root: SparseNode; nodes: number; truncated: boolean } {
	let nodes = 0, truncated = false;
	const build = (clauses: number[][]): SparseNode => {
		nodes++;
		const node: SparseNode = { clauses, children: [], empty: clauses.some((c) => !c.length) };
		if (node.empty) return node;
		const choice = branchChoice(clauses, M);
		if (!choice) return node;
		if (nodes >= maxNodes) {
			truncated = true;
			return node;
		}
		const { H, c } = choice;
		const hit = clauses.filter((C) => C.length === c && H.every((l) => C.includes(l)));
		const G = clauses.filter((C) => !hit.includes(C));
		const P = hit.map((C) => C.filter((l) => !H.includes(l)));
		node.H = H;
		node.c = c;
		node.children = [build(normalize([...G, H])), build(normalize([...G, ...P, ...H.map((l) => [-l])]))];
		return node;
	};
	return { root: build(normalize(f.clauses)), nodes, truncated };
}

export function branchChoice(clauses: number[][], M: number): { H: number[]; c: number } | null {
	const widths = [...new Set(clauses.map((c) => c.length))].filter((w) => w >= 2).sort((a, b) => a - b);
	for (const c of widths) {
		const deg = new Map<string, { H: number[]; d: number }>();
		for (const C of clauses)
			if (C.length === c)
				for (const H of subsets(C)) {
					const e = deg.get(key(H));
					if (e) e.d++;
					else deg.set(key(H), { H, d: 1 });
				}
		let best: number[] | null = null;
		for (const { H, d } of deg.values()) {
			if (d < M ** (c - H.length)) continue;
			if (!best || H.length > best.length || (H.length === best.length && key(H) < key(best))) best = H;
		}
		if (best) return { H: best, c };
	}
	return null;
}

export function leaves(node: SparseNode): SparseNode[] {
	return node.children.length ? node.children.flatMap(leaves) : [node];
}

// Largest number of clauses any one variable occurs in
export function maxOccurrence(n: number, clauses: number[][]): number {
	const occ = new Int32Array(n);
	for (const c of clauses) for (const l of c) occ[litVar(l)]++;
	return occ.reduce((a, b) => Math.max(a, b), 0);
}
