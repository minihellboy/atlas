// Event-driven hard-sphere gas in the box [0, L]³ with specular walls.
//
// Between events every particle moves on a straight line, so the dynamics is
// solved exactly up to floating-point rounding: we jump from one event to the
// next (pair collision, wall bounce, or a cell crossing for the neighbour
// grid). Positions are stored lazily: particle i was at x0_i at time t0_i and
// moves with velocity v_i, so x_i(t) = x0_i + v_i (t − t0_i).
//
// Each particle keeps only its own earliest predicted event in an indexed
// binary heap. A predicted collision with partner j stores j's collision
// counter; if j has changed velocity since, the event is stale and is simply
// recomputed when it reaches the top of the heap. (This lazy scheme is exact:
// for any pair, whichever particle predicted last saw both current
// trajectories, so a stale entry always pops no later than the true event.)
//
// An elastic collision of equal masses exchanges the normal components of
// the velocities: with n = (x_j − x_i)/|x_j − x_i| and w = (v_j − v_i)·n,
//   v_i ← v_i + w n,  v_j ← v_j − w n,
// which conserves momentum and kinetic energy and is its own time reversal.

const NONE = 0;
const PAIR = 1;
const WALL = 2;
const CELL = 3;

export class HardSphereGas {
	readonly N: number;
	readonly r: number;
	readonly L = 1;
	t = 0;

	readonly x0: Float64Array; // 3N, position at time t0
	readonly v: Float64Array; // 3N
	readonly t0: Float64Array; // N
	readonly count: Uint32Array; // velocity changes per particle

	// Neighbour grid: nc³ cells of size cs ≥ 2r, doubly linked lists
	readonly nc: number;
	readonly cs: number;
	readonly cell: Int32Array; // 3N cell coordinates (tracked by events, not by rounding)
	private readonly head: Int32Array;
	private readonly next: Int32Array;
	private readonly prev: Int32Array;

	// Next event per particle
	private readonly evTime: Float64Array;
	private readonly evType: Uint8Array;
	private readonly evPartner: Int32Array; // partner (PAIR) or axis (WALL / CELL)
	private readonly evStamp: Uint32Array;

	// Indexed min-heap of particles by event time
	private readonly heap: Int32Array;
	private readonly hpos: Int32Array;

	collisions = 0;
	wallHits = 0;
	events = 0;
	maxPairMomentumError = 0; // max |Δ(p_i + p_j)| over all collisions
	maxPairEnergyError = 0; // max relative |Δ(E_i + E_j)| over all collisions

	// Optional tracer: positions at each velocity change of particle `tracer`
	tracer = 0;
	trail: number[] = [];

	constructor(N: number, r: number, positions: Float64Array, velocities: Float64Array) {
		this.N = N;
		this.r = r;
		// Centres must start inside [r, L − r]³, or the first wall event would teleport them
		this.x0 = Float64Array.from(positions, (x) => Math.min(this.L - r, Math.max(r, x)));
		this.v = Float64Array.from(velocities);
		this.t0 = new Float64Array(N);
		this.count = new Uint32Array(N);

		const maxCells = Math.max(3, Math.round(Math.cbrt(N / 1.5)));
		this.nc = Math.max(1, Math.min(maxCells, Math.floor(this.L / (2 * r * 1.001))));
		this.cs = this.L / this.nc;
		const nc = this.nc;
		this.cell = new Int32Array(3 * N);
		this.head = new Int32Array(nc * nc * nc).fill(-1);
		this.next = new Int32Array(N).fill(-1);
		this.prev = new Int32Array(N).fill(-1);
		for (let i = 0; i < N; i++) {
			for (let a = 0; a < 3; a++) this.cell[3 * i + a] = Math.min(nc - 1, Math.max(0, Math.floor(this.x0[3 * i + a] / this.cs)));
			this.link(i);
		}

		this.evTime = new Float64Array(N);
		this.evType = new Uint8Array(N);
		this.evPartner = new Int32Array(N);
		this.evStamp = new Uint32Array(N);
		this.heap = new Int32Array(N);
		this.hpos = new Int32Array(N);
		this.rebuild();
	}

	// --- Cells -------------------------------------------------------------------

	private cellIndex(i: number): number {
		const nc = this.nc;
		return this.cell[3 * i] + nc * (this.cell[3 * i + 1] + nc * this.cell[3 * i + 2]);
	}

	private link(i: number): void {
		const c = this.cellIndex(i);
		const h = this.head[c];
		this.next[i] = h;
		this.prev[i] = -1;
		if (h >= 0) this.prev[h] = i;
		this.head[c] = i;
	}

	private unlink(i: number): void {
		const p = this.prev[i];
		const n = this.next[i];
		if (p >= 0) this.next[p] = n;
		else this.head[this.cellIndex(i)] = n;
		if (n >= 0) this.prev[n] = p;
	}

	// --- Heap --------------------------------------------------------------------

	private swap(a: number, b: number): void {
		const h = this.heap;
		const ia = h[a], ib = h[b];
		h[a] = ib;
		h[b] = ia;
		this.hpos[ib] = a;
		this.hpos[ia] = b;
	}

	private siftUp(k: number): void {
		const h = this.heap, t = this.evTime;
		while (k > 0) {
			const p = (k - 1) >> 1;
			if (t[h[p]] <= t[h[k]]) break;
			this.swap(k, p);
			k = p;
		}
	}

	private siftDown(k: number): void {
		const h = this.heap, t = this.evTime, n = this.N;
		for (;;) {
			const l = 2 * k + 1;
			if (l >= n) break;
			let m = l;
			if (l + 1 < n && t[h[l + 1]] < t[h[l]]) m = l + 1;
			if (t[h[k]] <= t[h[m]]) break;
			this.swap(k, m);
			k = m;
		}
	}

	private rebuild(): void {
		for (let i = 0; i < this.N; i++) this.predict(i);
		for (let i = 0; i < this.N; i++) {
			this.heap[i] = i;
			this.hpos[i] = i;
		}
		for (let k = (this.N >> 1) - 1; k >= 0; k--) this.siftDown(k);
	}

	private schedule(i: number): void {
		this.predict(i);
		const k = this.hpos[i];
		this.siftUp(k);
		this.siftDown(this.hpos[i]);
	}

	// --- Prediction --------------------------------------------------------------

	// Earliest event of particle i after the current time (does not touch the heap)
	private predict(i: number): void {
		const { x0, v, t0, r, L, cs, nc, cell } = this;
		const now = this.t;
		const dt = now - t0[i];
		const px = x0[3 * i] + v[3 * i] * dt;
		const py = x0[3 * i + 1] + v[3 * i + 1] * dt;
		const pz = x0[3 * i + 2] + v[3 * i + 2] * dt;
		const vx = v[3 * i], vy = v[3 * i + 1], vz = v[3 * i + 2];

		let best = Infinity;
		let type = NONE;
		let partner = 0;

		// Walls and cell faces, axis by axis
		for (let a = 0; a < 3; a++) {
			const p = a === 0 ? px : a === 1 ? py : pz;
			const va = a === 0 ? vx : a === 1 ? vy : vz;
			if (va === 0) continue;
			const c = cell[3 * i + a];
			const tw = va > 0 ? (L - r - p) / va : (r - p) / va;
			if (tw < best) {
				best = tw;
				type = WALL;
				partner = a;
			}
			if (va > 0 ? c < nc - 1 : c > 0) {
				const tc = ((va > 0 ? c + 1 : c) * cs - p) / va;
				if (tc < best) {
					best = tc;
					type = CELL;
					partner = a;
				}
			}
		}

		// Pairs in the 27 surrounding cells
		const d2 = 4 * r * r;
		const cx = cell[3 * i], cy = cell[3 * i + 1], cz = cell[3 * i + 2];
		const z0 = Math.max(0, cz - 1), z1 = Math.min(nc - 1, cz + 1);
		const y0 = Math.max(0, cy - 1), y1 = Math.min(nc - 1, cy + 1);
		const xa = Math.max(0, cx - 1), xb = Math.min(nc - 1, cx + 1);
		for (let z = z0; z <= z1; z++) {
			for (let y = y0; y <= y1; y++) {
				for (let x = xa; x <= xb; x++) {
					for (let k = this.head[x + nc * (y + nc * z)]; k >= 0; k = this.next[k]) {
						if (k === i) continue;
						const dk = now - t0[k];
						const ux = v[3 * k] - vx, uy = v[3 * k + 1] - vy, uz = v[3 * k + 2] - vz;
						const dx = x0[3 * k] + v[3 * k] * dk - px;
						const dy = x0[3 * k + 1] + v[3 * k + 1] * dk - py;
						const dz = x0[3 * k + 2] + v[3 * k + 2] * dk - pz;
						const b = dx * ux + dy * uy + dz * uz;
						if (b >= 0) continue; // separating
						const uu = ux * ux + uy * uy + uz * uz;
						const c = dx * dx + dy * dy + dz * dz - d2;
						const disc = b * b - uu * c;
						if (disc < 0) continue; // miss
						// Smaller root of uu t² + 2b t + c = 0, in the stable form
						const tp = c <= 0 ? 0 : c / (-b + Math.sqrt(disc));
						if (tp < best) {
							best = tp;
							type = PAIR;
							partner = k;
						}
					}
				}
			}
		}

		this.evTime[i] = now + Math.max(0, best);
		this.evType[i] = type;
		this.evPartner[i] = partner;
		if (type === PAIR) this.evStamp[i] = this.count[partner];
	}

	// --- Events ------------------------------------------------------------------

	private moveTo(i: number, t: number): void {
		const dt = t - this.t0[i];
		if (dt !== 0) {
			this.x0[3 * i] += this.v[3 * i] * dt;
			this.x0[3 * i + 1] += this.v[3 * i + 1] * dt;
			this.x0[3 * i + 2] += this.v[3 * i + 2] * dt;
		}
		this.t0[i] = t;
	}

	private recordTracer(i: number): void {
		if (i !== this.tracer) return;
		this.trail.push(this.x0[3 * i], this.x0[3 * i + 1], this.x0[3 * i + 2]);
		if (this.trail.length > 3 * 400) this.trail.splice(0, this.trail.length - 3 * 300);
	}

	private collide(i: number, j: number): void {
		const { x0, v } = this;
		this.moveTo(i, this.t);
		this.moveTo(j, this.t);
		const nx = x0[3 * j] - x0[3 * i], ny = x0[3 * j + 1] - x0[3 * i + 1], nz = x0[3 * j + 2] - x0[3 * i + 2];
		const n2 = nx * nx + ny * ny + nz * nz;
		const w = ((v[3 * j] - v[3 * i]) * nx + (v[3 * j + 1] - v[3 * i + 1]) * ny + (v[3 * j + 2] - v[3 * i + 2]) * nz) / n2;

		const px = v[3 * i] + v[3 * j], py = v[3 * i + 1] + v[3 * j + 1], pz = v[3 * i + 2] + v[3 * j + 2];
		const e0 = this.energyOf(i) + this.energyOf(j);
		v[3 * i] += w * nx;
		v[3 * i + 1] += w * ny;
		v[3 * i + 2] += w * nz;
		v[3 * j] -= w * nx;
		v[3 * j + 1] -= w * ny;
		v[3 * j + 2] -= w * nz;
		const dp = Math.hypot(v[3 * i] + v[3 * j] - px, v[3 * i + 1] + v[3 * j + 1] - py, v[3 * i + 2] + v[3 * j + 2] - pz);
		if (dp > this.maxPairMomentumError) this.maxPairMomentumError = dp;
		const de = Math.abs(this.energyOf(i) + this.energyOf(j) - e0) / e0;
		if (de > this.maxPairEnergyError) this.maxPairEnergyError = de;

		this.count[i]++;
		this.count[j]++;
		this.collisions++;
		this.recordTracer(i);
		this.recordTracer(j);
		this.schedule(i);
		this.schedule(j);
	}

	private energyOf(i: number): number {
		const v = this.v;
		return 0.5 * (v[3 * i] ** 2 + v[3 * i + 1] ** 2 + v[3 * i + 2] ** 2);
	}

	private process(i: number): void {
		this.events++;
		const type = this.evType[i];
		const a = this.evPartner[i];
		if (type === PAIR) {
			if (this.count[a] !== this.evStamp[i]) this.schedule(i); // stale
			else this.collide(i, a);
		} else if (type === WALL) {
			this.moveTo(i, this.t);
			const k = 3 * i + a;
			this.x0[k] = this.v[k] > 0 ? this.L - this.r : this.r; // exactly on the wall
			this.v[k] = -this.v[k];
			this.count[i]++;
			this.wallHits++;
			this.recordTracer(i);
			this.schedule(i);
		} else if (type === CELL) {
			this.unlink(i);
			this.cell[3 * i + a] += this.v[3 * i + a] > 0 ? 1 : -1;
			this.link(i);
			this.schedule(i);
		}
	}

	// Run all events up to time `target` (or until `budget` events were
	// processed). Returns true when the target was reached.
	advance(target: number, budget = Infinity): boolean {
		let n = 0;
		while (n < budget) {
			const i = this.heap[0];
			const te = this.evTime[i];
			if (te > target) {
				this.t = target;
				return true;
			}
			this.t = te;
			this.process(i);
			n++;
		}
		return false;
	}

	// --- Observables -------------------------------------------------------------

	positionsAt(t: number, out: Float64Array | Float32Array): void {
		const { x0, v, t0 } = this;
		for (let i = 0; i < this.N; i++) {
			const dt = t - t0[i];
			out[3 * i] = x0[3 * i] + v[3 * i] * dt;
			out[3 * i + 1] = x0[3 * i + 1] + v[3 * i + 1] * dt;
			out[3 * i + 2] = x0[3 * i + 2] + v[3 * i + 2] * dt;
		}
	}

	kineticEnergy(): number {
		let e = 0;
		for (let k = 0; k < 3 * this.N; k++) e += this.v[k] * this.v[k];
		return 0.5 * e;
	}

	// Loschmidt: v → −v for every particle. `perturb(i, v)` may nudge each
	// velocity before the events are recomputed
	reverse(perturb?: (v: Float64Array, k: number) => void): void {
		for (let i = 0; i < this.N; i++) {
			this.moveTo(i, this.t);
			for (let a = 0; a < 3; a++) this.v[3 * i + a] = -this.v[3 * i + a];
			perturb?.(this.v, 3 * i);
			this.count[i]++;
		}
		this.trail.length = 0;
		this.recordTracer(this.tracer);
		this.rebuild();
	}

	// Smallest centre distance / (2r) over all pairs in neighbouring cells (≥ 1 when no overlaps)
	minGap(): number {
		const pos = new Float64Array(3 * this.N);
		this.positionsAt(this.t, pos);
		let m = Infinity;
		for (let i = 0; i < this.N; i++) {
			for (let j = i + 1; j < this.N; j++) {
				const d = Math.hypot(pos[3 * j] - pos[3 * i], pos[3 * j + 1] - pos[3 * i + 1], pos[3 * j + 2] - pos[3 * i + 2]);
				if (d < m) m = d;
			}
		}
		return m / (2 * this.r);
	}
}

// --- Initial conditions ------------------------------------------------------------

export type Preset = 'same speed' | 'two beams' | 'hot | cold' | 'corner';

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

export function gaussian(rng: () => number): number {
	return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

function randomDirection(rng: () => number, out: number[]): void {
	const z = 2 * rng() - 1;
	const phi = 2 * Math.PI * rng();
	const s = Math.sqrt(1 - z * z);
	out[0] = s * Math.cos(phi);
	out[1] = s * Math.sin(phi);
	out[2] = z;
}

// N non-overlapping centres in the box [lo, hi] (per axis): a jittered cubic
// lattice with spacing ≥ 2.1 r, sites picked at random
function latticeIn(N: number, r: number, lo: number[], hi: number[], rng: () => number): Float64Array {
	const ext = [0, 1, 2].map((a) => hi[a] - lo[a] - 2 * r);
	let s = 1;
	const fits = (s: number): number => ext.reduce((p, e) => p * (Math.floor(e / s) + 1), 1);
	let a = 2.1 * r, b = 1;
	for (let it = 0; it < 60; it++) {
		const m = 0.5 * (a + b);
		if (fits(m) >= N) a = m;
		else b = m;
	}
	s = a;
	const m = ext.map((e) => Math.floor(e / s) + 1);
	const total = m[0] * m[1] * m[2];
	const sites = new Uint32Array(total);
	for (let i = 0; i < total; i++) sites[i] = i;
	for (let i = total - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		const t = sites[i];
		sites[i] = sites[j];
		sites[j] = t;
	}
	const jitter = Math.max(0, (s - 2.05 * r) / 2);
	const pos = new Float64Array(3 * N);
	for (let n = 0; n < N; n++) {
		const id = sites[n];
		const idx = [id % m[0], Math.floor(id / m[0]) % m[1], Math.floor(id / (m[0] * m[1]))];
		for (let ax = 0; ax < 3; ax++) {
			// Centre the lattice in the region, then jitter within the spare room
			const span = (m[ax] - 1) * s;
			const base = lo[ax] + r + (ext[ax] - span) / 2 + idx[ax] * s;
			// Clamping only pulls a site back towards its lattice point, so it keeps the spacing
			pos[3 * n + ax] = Math.min(hi[ax] - r, Math.max(lo[ax] + r, base + (rng() * 2 - 1) * jitter));
		}
	}
	return pos;
}

export interface InitialState {
	positions: Float64Array;
	velocities: Float64Array;
}

// All presets have mean squared speed 1, i.e. temperature kT/m = 1/3
export function initialState(preset: Preset, N: number, r: number, seed: number): InitialState {
	const rng = mulberry32(seed);
	const dir = [0, 0, 0];
	let positions: Float64Array;
	const velocities = new Float64Array(3 * N);
	if (preset === 'corner') {
		// Smallest corner cube that still holds the lattice comfortably
		let c = 0.32;
		while (c < 1 && Math.pow(Math.floor((c - 2 * r) / (2.6 * r)) + 1, 3) < N) c += 0.01;
		positions = latticeIn(N, r, [0, 0, 0], [c, c, c], rng);
	} else {
		positions = latticeIn(N, r, [0, 0, 0], [1, 1, 1], rng);
	}
	for (let i = 0; i < N; i++) {
		const left = positions[3 * i] < 0.5;
		let speed = 1;
		if (preset === 'two beams') {
			// Left half flies right, right half flies left, with a 3° spread
			randomDirection(rng, dir);
			const e = 0.05;
			const sx = left ? 1 : -1;
			const vx = sx, vy = e * dir[1], vz = e * dir[2];
			const k = 1 / Math.hypot(vx, vy, vz);
			velocities[3 * i] = vx * k;
			velocities[3 * i + 1] = vy * k;
			velocities[3 * i + 2] = vz * k;
			continue;
		}
		if (preset === 'hot | cold') speed = left ? Math.sqrt(1.6) : Math.sqrt(0.4); // T ratio 4 : 1
		randomDirection(rng, dir);
		velocities[3 * i] = speed * dir[0];
		velocities[3 * i + 1] = speed * dir[1];
		velocities[3 * i + 2] = speed * dir[2];
	}
	// Hot | cold: fix the mean square speed to exactly 1 despite unequal halves
	let s = 0;
	for (let k = 0; k < 3 * N; k++) s += velocities[k] ** 2;
	const k = Math.sqrt(N / s);
	for (let j = 0; j < 3 * N; j++) velocities[j] *= k;
	return { positions, velocities };
}

// Boltzmann–Grad scaling: mean free path λ = 1 / (√2 π n d²) with n = N / L³
// and d = 2r, so N r² = 1 / (4√2 π λ) is held fixed as N grows
export function radiusFor(N: number, lambda: number): number {
	return Math.sqrt(1 / (4 * Math.SQRT2 * Math.PI * lambda * N));
}
