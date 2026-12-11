import { gaussian, mulberry32 } from '../../scenes/boltzmann/gas';

// Mathematics for the "From Newton to Navier–Stokes" page.
//
// Everything is in two dimensions on the unit torus T² = R²/Z², with unit
// mass and k_B = 1, so the temperature is T = ⟨|v|²⟩/2. Following Deng–Hani–Ma
// (arXiv:2408.07818, 2503.01800) ε is the DIAMETER of a disk, and the
// Boltzmann–Grad scaling holds N ε^{d−1} = N ε fixed.
//
// Contents
//  - DiskGas: an exact event-driven hard-disk gas on the torus (the lab's 3D
//    HardSphereGas in src/scenes/boltzmann/gas.ts, made periodic and planar),
//    with an optional log of every collision for the collision-tree figures
//  - kinetic theory of the dilute gas: collision rate, mean free path, the
//    Enskog factor, the first Chapman–Enskog viscosity
//  - HomogeneousDSMC: Bird's direct simulation of the spatially homogeneous
//    Boltzmann equation for hard disks
//  - backward collision clusters ("molecules") and their recollision number
//  - the arithmetic of Lanford's series
//  - a Monte Carlo evaluation of the collision integral behind the viscosity

export { gaussian, mulberry32 };

export type Rng = () => number;

// --- Kinetic theory of the dilute hard-disk gas -------------------------------------
//
// A disk of diameter ε hits another when their centres come within ε, so the
// "cross-section" in the plane is a length 2ε (in R³ it is the area πε²). With
// number density n and a Maxwellian at temperature T the relative velocity
// g = v − v₁ is Gaussian with variance 2T per component, ⟨|g|⟩ = √(πT), and
//   ν = 2 n ε √(πT)            collisions per particle per unit time,
//   λ = ⟨|v|⟩/ν = 1/(2√2 n ε)  mean free path, ⟨|v|⟩ = √(πT/2).
// In dimension d the same computation gives λ = 1/(√2 n c ε^{d−1}) with c the
// volume of the unit (d−1)-ball, so fixing λ is fixing N ε^{d−1}.

export const collisionRate = (n: number, eps: number, T: number): number => 2 * n * eps * Math.sqrt(Math.PI * T);
export const meanFreePath = (n: number, eps: number): number => 1 / (2 * Math.SQRT2 * n * eps);
export const meanSpeed = (T: number): number => Math.sqrt((Math.PI * T) / 2);
// Diameter giving mean free path λ for N disks on the unit torus (n = N)
export const epsFor = (N: number, lambda: number): number => 1 / (2 * Math.SQRT2 * N * lambda);
export const areaFraction = (N: number, eps: number): number => (N * Math.PI * eps * eps) / 4;

// Enskog's correction: at area fraction φ the collision rate is multiplied by
// the pair correlation at contact χ(φ). Henderson's equation of state for hard
// disks, Z = (1 + φ²/8)/(1 − φ)², with Z = 1 + 2φχ, gives
//   χ(φ) = (1 − 7φ/16)/(1 − φ)².
export const chiHenderson = (phi: number): number => (1 - (7 * phi) / 16) / (1 - phi) ** 2;

// First Chapman–Enskog (first Sonine) shear viscosity of dilute hard spheres in
// dimension d, unit mass:  η₀ = (d+2) Γ(d/2) / (8 π^{(d−1)/2}) · √T / ε^{d−1}.
// d = 3: 5/(16 ε²) √(T/π) (Chapman–Cowling); d = 2: 1/(2ε) √(T/π).
export function eta0(d: 2 | 3, eps: number, T: number): number {
	const gammaHalf = d === 2 ? 1 : Math.sqrt(Math.PI) / 2;
	return (((d + 2) * gammaHalf) / (8 * Math.PI ** ((d - 1) / 2))) * Math.sqrt(T) / eps ** (d - 1);
}

// Higher Sonine approximations raise the planar value by 2.2 per cent:
// η_B = 1.022 (T/π)^{1/2} / (2ε) is the Boltzmann viscosity of hard disks, and
// Enskog's dense-gas value at area fraction φ (Gass 1971, as quoted by
// Montanero and Santos, arXiv:cond-mat/0002398, eq. (5), with n* = nε² = 4φ/π):
//   η_E = (η_B/χ)(1 + φχ)² + (1/(4ε)) n*² χ (πT)^{1/2}.
export const SONINE_2D = 1.022;
export const etaBoltzmann2D = (eps: number, T: number): number => SONINE_2D * eta0(2, eps, T);
export function etaEnskog2D(eps: number, T: number, phi: number): number {
	const chi = chiHenderson(phi), nstar = (4 * phi) / Math.PI;
	return (etaBoltzmann2D(eps, T) / chi) * (1 + phi * chi) ** 2 + (nstar * nstar * chi * Math.sqrt(Math.PI * T)) / (4 * eps);
}

// Boltzmann's H for the Maxwellian of temperature T in the plane (density 1):
// ∫ M log M = −log(2π e T)
export const maxwellH2D = (T: number): number => -Math.log(2 * Math.PI * Math.E * T);

// --- Initial conditions -------------------------------------------------------------

export type Preset = 'equilibrium' | 'shear' | 'bump' | 'hotcold';
export type VelocityPreset = 'maxwell' | 'samespeed' | 'beams' | 'anisotropic' | 'sheared';

// Random sequential placement of N disks of diameter ε on the unit torus, with
// density proportional to weight(x) ≤ 1 (rejection), using a grid of cells
export function placeDisks(N: number, eps: number, rng: Rng, weight?: (x: number) => number): Float64Array {
	const nc = Math.max(1, Math.floor(1 / (eps * 1.0001)));
	const cs = 1 / nc;
	const head = new Int32Array(nc * nc).fill(-1);
	const next = new Int32Array(N).fill(-1);
	const pos = new Float64Array(2 * N);
	const e2 = eps * eps;
	let placed = 0;
	let tries = 0;
	while (placed < N) {
		if (++tries > 400 * N + 10000) throw new Error('placeDisks: too dense');
		const x = rng(), y = rng();
		if (weight && rng() > weight(x)) continue;
		const cx = Math.floor(x / cs) % nc, cy = Math.floor(y / cs) % nc;
		let ok = true;
		for (let dy = -1; dy <= 1 && ok; dy++) {
			for (let dx = -1; dx <= 1 && ok; dx++) {
				const c = ((cx + dx + nc) % nc) + nc * ((cy + dy + nc) % nc);
				for (let k = head[c]; k >= 0; k = next[k]) {
					let rx = pos[2 * k] - x, ry = pos[2 * k + 1] - y;
					rx -= Math.round(rx);
					ry -= Math.round(ry);
					if (rx * rx + ry * ry < e2) {
						ok = false;
						break;
					}
				}
			}
		}
		if (!ok) continue;
		pos[2 * placed] = x;
		pos[2 * placed + 1] = y;
		const c = cx + nc * cy;
		next[placed] = head[c];
		head[c] = placed;
		placed++;
	}
	return pos;
}

// Remove the mean velocity and rescale so that ⟨|v|²⟩ = 2T exactly
export function normalise(v: Float64Array, T: number): void {
	const N = v.length / 2;
	let mx = 0, my = 0;
	for (let i = 0; i < N; i++) {
		mx += v[2 * i];
		my += v[2 * i + 1];
	}
	mx /= N;
	my /= N;
	let s = 0;
	for (let i = 0; i < N; i++) {
		v[2 * i] -= mx;
		v[2 * i + 1] -= my;
		s += v[2 * i] ** 2 + v[2 * i + 1] ** 2;
	}
	const k = Math.sqrt((2 * T * N) / s);
	for (let j = 0; j < 2 * N; j++) v[j] *= k;
}

// Spatially homogeneous velocity distributions, all with mean 0 and T = 1
export function homogeneousVelocities(preset: VelocityPreset, N: number, rng: Rng): Float64Array {
	const v = new Float64Array(2 * N);
	for (let i = 0; i < N; i++) {
		if (preset === 'samespeed') {
			const a = 2 * Math.PI * rng();
			v[2 * i] = Math.cos(a);
			v[2 * i + 1] = Math.sin(a);
		} else if (preset === 'beams') {
			v[2 * i] = (i % 2 ? 1 : -1) + 0.15 * gaussian(rng);
			v[2 * i + 1] = 0.15 * gaussian(rng);
		} else if (preset === 'anisotropic') {
			v[2 * i] = Math.sqrt(1.6) * gaussian(rng);
			v[2 * i + 1] = Math.sqrt(0.4) * gaussian(rng);
		} else {
			v[2 * i] = gaussian(rng);
			v[2 * i + 1] = gaussian(rng);
		}
	}
	if (preset === 'sheared') {
		// A Maxwellian pushed by a shear: v_x += a v_y, so ⟨v_x v_y⟩ = a ⟨v_y²⟩
		for (let i = 0; i < N; i++) v[2 * i] += 0.5 * v[2 * i + 1];
	}
	normalise(v, 1);
	return v;
}

export interface GasInit {
	N: number;
	eps: number;
	pos: Float64Array;
	vel: Float64Array;
}

// Inhomogeneous presets for the three-levels figure. Everything varies along x:
//  shear:   u_y(x) = U sin 2πx (a transverse wave, which decays by viscosity)
//  bump:    density ∝ 1 + a cos 2πx at uniform temperature (sound waves)
//  hotcold: temperature 1.6 on the left half, 0.4 on the right
export const SHEAR_U = 0.5;
export function initialGas(N: number, lambda: number, preset: Preset, seed: number, U = SHEAR_U): GasInit {
	const rng = mulberry32(seed);
	const eps = epsFor(N, lambda);
	const pos = placeDisks(N, eps, rng, preset === 'bump' ? (x) => (1 + 0.6 * Math.cos(2 * Math.PI * x)) / 1.6 : undefined);
	const vel = new Float64Array(2 * N);
	for (let i = 0; i < 2 * N; i++) vel[i] = gaussian(rng);
	if (preset === 'hotcold') {
		for (let i = 0; i < N; i++) {
			const s = pos[2 * i] < 0.5 ? Math.sqrt(1.6) : Math.sqrt(0.4);
			vel[2 * i] *= s;
			vel[2 * i + 1] *= s;
		}
	}
	normalise(vel, 1);
	if (preset === 'shear') for (let i = 0; i < N; i++) vel[2 * i + 1] += U * Math.sin(2 * Math.PI * pos[2 * i]);
	return { N, eps, pos, vel };
}

// --- The event-driven hard-disk gas on the torus ------------------------------------
//
// Same scheme as the lab's HardSphereGas: between events every disk moves on a
// straight line, positions are stored lazily (x = x0 + v (t − t0)), each disk
// keeps its own earliest predicted event in an indexed binary heap, and a
// predicted collision stores the partner's collision counter so that a stale
// prediction is simply recomputed. The torus replaces the walls: crossing a
// cell face at x = 1 wraps to 0, and pair distances use the nearest image.
// With at least three cells per side and cells no smaller than ε, two disks
// can only collide if they sit in neighbouring cells.
//
// A collision with n = x_j − x_i (|n| = ε) and w = (v_j − v_i)·n/|n|²:
//   v_i ← v_i + w n,  v_j ← v_j − w n,
// which is (1.2) of Deng–Hani–Ma with ω = (x_i − x_j)/ε.

const NONE = 0;
const PAIR = 1;
const CELL = 2;

export interface CollisionLog {
	t: number[];
	i: number[];
	j: number[];
	// positions (wrapped) of i and j, and their velocities just before
	xi: number[];
	yi: number[];
	xj: number[];
	yj: number[];
	vi: number[]; // vx, vy of i, pre-collision
	vj: number[];
}

export const emptyLog = (): CollisionLog => ({ t: [], i: [], j: [], xi: [], yi: [], xj: [], yj: [], vi: [], vj: [] });

export class DiskGas {
	readonly N: number;
	readonly eps: number;
	t = 0;
	readonly x0: Float64Array;
	readonly v: Float64Array;
	readonly t0: Float64Array;
	readonly count: Uint32Array;
	readonly nc: number;
	readonly cs: number;
	private readonly cell: Int32Array;
	private readonly head: Int32Array;
	private readonly next: Int32Array;
	private readonly prev: Int32Array;
	private readonly evTime: Float64Array;
	private readonly evType: Uint8Array;
	private readonly evPartner: Int32Array;
	private readonly evStamp: Uint32Array;
	private readonly heap: Int32Array;
	private readonly hpos: Int32Array;
	// distance travelled: dist + Σ |v_i| (t − tv_i)
	private dist = 0;
	private readonly tv: Float64Array;

	collisions = 0;
	events = 0;
	maxMomentumError = 0;
	maxEnergyError = 0;
	log: CollisionLog | null = null;

	constructor(N: number, eps: number, pos: Float64Array, vel: Float64Array) {
		this.N = N;
		this.eps = eps;
		this.x0 = Float64Array.from(pos);
		this.v = Float64Array.from(vel);
		this.t0 = new Float64Array(N);
		this.tv = new Float64Array(N);
		this.count = new Uint32Array(N);
		const maxCells = Math.max(3, Math.ceil(Math.sqrt(N / 2)));
		this.nc = Math.min(maxCells, Math.floor(1 / (eps * 1.0001)));
		if (this.nc < 3) throw new Error('DiskGas: disks too large for the cell grid');
		this.cs = 1 / this.nc;
		const nc = this.nc;
		this.cell = new Int32Array(2 * N);
		this.head = new Int32Array(nc * nc).fill(-1);
		this.next = new Int32Array(N).fill(-1);
		this.prev = new Int32Array(N).fill(-1);
		for (let i = 0; i < N; i++) {
			for (let a = 0; a < 2; a++) {
				const x = this.x0[2 * i + a] - Math.floor(this.x0[2 * i + a]);
				this.x0[2 * i + a] = x;
				this.cell[2 * i + a] = Math.min(nc - 1, Math.floor(x / this.cs));
			}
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

	private cellIndex(i: number): number {
		return this.cell[2 * i] + this.nc * this.cell[2 * i + 1];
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
		const p = this.prev[i], n = this.next[i];
		if (p >= 0) this.next[p] = n;
		else this.head[this.cellIndex(i)] = n;
		if (n >= 0) this.prev[n] = p;
	}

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
		this.siftUp(this.hpos[i]);
		this.siftDown(this.hpos[i]);
	}

	// Earliest event of disk i after the current time (cell face or collision)
	private predict(i: number): void {
		const { x0, v, t0, cs, nc, cell } = this;
		const now = this.t;
		const dt = now - t0[i];
		const vx = v[2 * i], vy = v[2 * i + 1];
		const px = x0[2 * i] + vx * dt, py = x0[2 * i + 1] + vy * dt;
		let best = Infinity, type = NONE, partner = 0;
		for (let a = 0; a < 2; a++) {
			const p = a ? py : px, va = a ? vy : vx;
			if (va === 0) continue;
			const c = cell[2 * i + a];
			const tc = ((va > 0 ? c + 1 : c) * cs - p) / va;
			if (tc < best) {
				best = tc;
				type = CELL;
				partner = a;
			}
		}
		const e2 = this.eps * this.eps;
		const cx = cell[2 * i], cy = cell[2 * i + 1];
		for (let dy = -1; dy <= 1; dy++) {
			const yy = (cy + dy + nc) % nc;
			for (let dx = -1; dx <= 1; dx++) {
				const c = ((cx + dx + nc) % nc) + nc * yy;
				for (let k = this.head[c]; k >= 0; k = this.next[k]) {
					if (k === i) continue;
					const dk = now - t0[k];
					let rx = x0[2 * k] + v[2 * k] * dk - px;
					let ry = x0[2 * k + 1] + v[2 * k + 1] * dk - py;
					rx -= Math.round(rx);
					ry -= Math.round(ry);
					const ux = v[2 * k] - vx, uy = v[2 * k + 1] - vy;
					const b = rx * ux + ry * uy;
					if (b >= 0) continue; // separating
					const uu = ux * ux + uy * uy;
					const cc = rx * rx + ry * ry - e2;
					const disc = b * b - uu * cc;
					if (disc < 0) continue; // miss
					// smaller root of uu t² + 2 b t + cc = 0, in the stable form
					const tp = cc <= 0 ? 0 : cc / (-b + Math.sqrt(disc));
					if (tp < best) {
						best = tp;
						type = PAIR;
						partner = k;
					}
				}
			}
		}
		this.evTime[i] = now + Math.max(0, best);
		this.evType[i] = type;
		this.evPartner[i] = partner;
		if (type === PAIR) this.evStamp[i] = this.count[partner];
	}

	private moveTo(i: number, t: number): void {
		const dt = t - this.t0[i];
		if (dt !== 0) {
			this.x0[2 * i] += this.v[2 * i] * dt;
			this.x0[2 * i + 1] += this.v[2 * i + 1] * dt;
		}
		this.t0[i] = t;
	}

	private accrue(i: number): void {
		this.dist += Math.hypot(this.v[2 * i], this.v[2 * i + 1]) * (this.t - this.tv[i]);
		this.tv[i] = this.t;
	}

	private collide(i: number, j: number): void {
		const { x0, v } = this;
		this.moveTo(i, this.t);
		this.moveTo(j, this.t);
		this.accrue(i);
		this.accrue(j);
		let nx = x0[2 * j] - x0[2 * i], ny = x0[2 * j + 1] - x0[2 * i + 1];
		nx -= Math.round(nx);
		ny -= Math.round(ny);
		const n2 = nx * nx + ny * ny;
		const w = ((v[2 * j] - v[2 * i]) * nx + (v[2 * j + 1] - v[2 * i + 1]) * ny) / n2;
		const log = this.log;
		if (log) {
			const wrap = (x: number): number => x - Math.floor(x);
			log.t.push(this.t);
			log.i.push(i);
			log.j.push(j);
			log.xi.push(wrap(x0[2 * i]));
			log.yi.push(wrap(x0[2 * i + 1]));
			log.xj.push(wrap(x0[2 * j]));
			log.yj.push(wrap(x0[2 * j + 1]));
			log.vi.push(v[2 * i], v[2 * i + 1]);
			log.vj.push(v[2 * j], v[2 * j + 1]);
		}
		const px = v[2 * i] + v[2 * j], py = v[2 * i + 1] + v[2 * j + 1];
		const e0 = v[2 * i] ** 2 + v[2 * i + 1] ** 2 + v[2 * j] ** 2 + v[2 * j + 1] ** 2;
		v[2 * i] += w * nx;
		v[2 * i + 1] += w * ny;
		v[2 * j] -= w * nx;
		v[2 * j + 1] -= w * ny;
		const dp = Math.hypot(v[2 * i] + v[2 * j] - px, v[2 * i + 1] + v[2 * j + 1] - py);
		if (dp > this.maxMomentumError) this.maxMomentumError = dp;
		const e1 = v[2 * i] ** 2 + v[2 * i + 1] ** 2 + v[2 * j] ** 2 + v[2 * j + 1] ** 2;
		const de = Math.abs(e1 - e0) / e0;
		if (de > this.maxEnergyError) this.maxEnergyError = de;
		this.count[i]++;
		this.count[j]++;
		this.collisions++;
		this.schedule(i);
		this.schedule(j);
	}

	private process(i: number): void {
		this.events++;
		const type = this.evType[i];
		const a = this.evPartner[i];
		if (type === PAIR) {
			if (this.count[a] !== this.evStamp[i]) this.schedule(i);
			else this.collide(i, a);
		} else if (type === CELL) {
			this.moveTo(i, this.t);
			this.unlink(i);
			const k = 2 * i + a;
			if (this.v[k] > 0) {
				if (++this.cell[k] === this.nc) {
					this.cell[k] = 0;
					this.x0[k] -= 1;
				}
			} else if (--this.cell[k] < 0) {
				this.cell[k] = this.nc - 1;
				this.x0[k] += 1;
			}
			this.link(i);
			this.schedule(i);
		} else {
			this.evTime[i] = Infinity;
			this.siftDown(this.hpos[i]);
		}
	}

	// Run all events up to time `target`, or until `budget` events were
	// processed; returns true when the target was reached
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

	// Wrapped positions at the current time
	positions(out: Float64Array | Float32Array = new Float64Array(2 * this.N)): Float64Array | Float32Array {
		for (let i = 0; i < this.N; i++) {
			const dt = this.t - this.t0[i];
			const x = this.x0[2 * i] + this.v[2 * i] * dt, y = this.x0[2 * i + 1] + this.v[2 * i + 1] * dt;
			out[2 * i] = x - Math.floor(x);
			out[2 * i + 1] = y - Math.floor(y);
		}
		return out;
	}

	// Total distance travelled by all disks since time 0
	distance(): number {
		let d = this.dist;
		for (let i = 0; i < this.N; i++) d += Math.hypot(this.v[2 * i], this.v[2 * i + 1]) * (this.t - this.tv[i]);
		return d;
	}

	momentum(): [number, number] {
		let px = 0, py = 0;
		for (let i = 0; i < this.N; i++) {
			px += this.v[2 * i];
			py += this.v[2 * i + 1];
		}
		return [px, py];
	}

	energy(): number {
		let e = 0;
		for (let k = 0; k < 2 * this.N; k++) e += this.v[k] * this.v[k];
		return 0.5 * e;
	}

	// Smallest centre distance over all pairs (nearest image) / ε; ≥ 1 when nothing overlaps
	minGap(): number {
		const p = this.positions();
		let m = Infinity;
		for (let i = 0; i < this.N; i++) {
			for (let j = i + 1; j < this.N; j++) {
				let rx = p[2 * j] - p[2 * i], ry = p[2 * j + 1] - p[2 * i + 1];
				rx -= Math.round(rx);
				ry -= Math.round(ry);
				m = Math.min(m, rx * rx + ry * ry);
			}
		}
		return Math.sqrt(m) / this.eps;
	}
}

export const makeGas = (g: GasInit): DiskGas => new DiskGas(g.N, g.eps, g.pos, g.vel);

// Collision time of two disks of diameter ε in the plane (no periodicity):
// the first t ≥ 0 with |Δx + t Δv| = ε while approaching, or Infinity
export function pairCollisionTime(dx: number, dy: number, ux: number, uy: number, eps: number): number {
	const b = dx * ux + dy * uy;
	if (b >= 0) return Infinity;
	const uu = ux * ux + uy * uy;
	const c = dx * dx + dy * dy - eps * eps;
	const disc = b * b - uu * c;
	if (disc < 0) return Infinity;
	return c <= 0 ? 0 : c / (-b + Math.sqrt(disc));
}

// The elastic collision law on its own: returns [v_i', v_j'] for the unit
// vector ω = (x_i − x_j)/ε (Deng–Hani–Ma (1.2))
export function collisionLaw(vi: [number, number], vj: [number, number], omega: [number, number]): [[number, number], [number, number]] {
	const w = (vi[0] - vj[0]) * omega[0] + (vi[1] - vj[1]) * omega[1];
	return [
		[vi[0] - w * omega[0], vi[1] - w * omega[1]],
		[vj[0] + w * omega[0], vj[1] + w * omega[1]],
	];
}

// --- Measurements on a set of velocities --------------------------------------------

export function temperature(v: ArrayLike<number>, N: number): number {
	let mx = 0, my = 0, s = 0;
	for (let i = 0; i < N; i++) {
		mx += v[2 * i];
		my += v[2 * i + 1];
	}
	mx /= N;
	my /= N;
	for (let i = 0; i < N; i++) s += (v[2 * i] - mx) ** 2 + (v[2 * i + 1] - my) ** 2;
	return s / (2 * N);
}

// ⟨|v|⁴⟩/⟨|v|²⟩², which is 2 for a planar Maxwellian and 1 when all speeds are equal
export function fourthMomentRatio(v: ArrayLike<number>, N: number): number {
	let m2 = 0, m4 = 0;
	for (let i = 0; i < N; i++) {
		const s = v[2 * i] ** 2 + v[2 * i + 1] ** 2;
		m2 += s;
		m4 += s * s;
	}
	return (m4 / N) / (m2 / N) ** 2;
}

// Off-diagonal kinetic stress ⟨v_x v_y⟩ and the anisotropy ⟨v_x² − v_y²⟩/2
export function stress(v: ArrayLike<number>, N: number): { pxy: number; aniso: number } {
	let pxy = 0, a = 0;
	for (let i = 0; i < N; i++) {
		pxy += v[2 * i] * v[2 * i + 1];
		a += v[2 * i] ** 2 - v[2 * i + 1] ** 2;
	}
	return { pxy: pxy / N, aniso: a / (2 * N) };
}

// Plug-in estimate of H = ∫ f log f from a histogram of the velocities with
// square bins of side h on [−B, B]² (points outside go to the edge bins):
// H ≈ Σ_b p_b log(p_b / h²). Biased upward by about (bins used − 1)/(2N).
export function velocityH(v: ArrayLike<number>, N: number, bins = 24, extent = 4): number {
	const B = extent, h = (2 * B) / bins;
	const counts = new Uint32Array(bins * bins);
	const idx = (x: number): number => Math.min(bins - 1, Math.max(0, Math.floor((x + B) / h)));
	for (let i = 0; i < N; i++) counts[idx(v[2 * i]) + bins * idx(v[2 * i + 1])]++;
	let H = 0;
	for (let b = 0; b < counts.length; b++) {
		if (!counts[b]) continue;
		const p = counts[b] / N;
		H += p * Math.log(p / (h * h));
	}
	return H;
}

// Histogram of speeds on [0, smax) with `bins` bins, as a density
export function speedHistogram(v: ArrayLike<number>, N: number, bins: number, smax: number): Float64Array {
	const out = new Float64Array(bins);
	const h = smax / bins;
	for (let i = 0; i < N; i++) {
		const s = Math.hypot(v[2 * i], v[2 * i + 1]);
		const b = Math.floor(s / h);
		if (b < bins) out[b]++;
	}
	for (let b = 0; b < bins; b++) out[b] /= N * h;
	return out;
}

// Speed density of the planar Maxwellian (Rayleigh): (s/T) e^{−s²/2T}
export const rayleigh = (s: number, T: number): number => (s / T) * Math.exp((-s * s) / (2 * T));

// Hydrodynamic fields in `bins` slabs along x: density (relative to the mean),
// mean velocity and temperature (from the velocity spread about the slab mean)
export interface Fields {
	rho: Float64Array;
	ux: Float64Array;
	uy: Float64Array;
	T: Float64Array;
}

export function slabFields(pos: ArrayLike<number>, vel: ArrayLike<number>, N: number, bins: number): Fields {
	const n = new Float64Array(bins), sx = new Float64Array(bins), sy = new Float64Array(bins), s2 = new Float64Array(bins);
	for (let i = 0; i < N; i++) {
		const b = Math.min(bins - 1, Math.floor(pos[2 * i] * bins));
		n[b]++;
		sx[b] += vel[2 * i];
		sy[b] += vel[2 * i + 1];
		s2[b] += vel[2 * i] ** 2 + vel[2 * i + 1] ** 2;
	}
	const f: Fields = { rho: new Float64Array(bins), ux: new Float64Array(bins), uy: new Float64Array(bins), T: new Float64Array(bins) };
	for (let b = 0; b < bins; b++) {
		const m = Math.max(1, n[b]);
		f.rho[b] = (n[b] * bins) / N;
		f.ux[b] = sx[b] / m;
		f.uy[b] = sy[b] / m;
		f.T[b] = Math.max(0, (s2[b] / m - f.ux[b] ** 2 - f.uy[b] ** 2) / 2);
	}
	return f;
}

// Empirical one-particle density in the phase plane (x, v_a), a = 0 or 1:
// counts in xb × vb cells on [0, 1) × [−vmax, vmax), normalised so that the
// cells sum to 1 / (cell area) times the fraction inside
export function phasePlane(pos: ArrayLike<number>, vel: ArrayLike<number>, N: number, a: 0 | 1, xb: number, vb: number, vmax: number): Float64Array {
	const out = new Float64Array(xb * vb);
	const hv = (2 * vmax) / vb;
	for (let i = 0; i < N; i++) {
		const bx = Math.min(xb - 1, Math.floor(pos[2 * i] * xb));
		const bv = Math.floor((vel[2 * i + a] + vmax) / hv);
		if (bv < 0 || bv >= vb) continue;
		out[bx + xb * bv]++;
	}
	const area = (1 / xb) * hv;
	for (let k = 0; k < out.length; k++) out[k] /= N * area;
	return out;
}

// Amplitude of the transverse wave u_y(x) = A sin 2πx: A = (2/N) Σ v_y sin 2πx
export function shearAmplitude(pos: ArrayLike<number>, vel: ArrayLike<number>, N: number): number {
	let s = 0;
	for (let i = 0; i < N; i++) s += vel[2 * i + 1] * Math.sin(2 * Math.PI * pos[2 * i]);
	return (2 * s) / N;
}

// Weighted least squares for a(t) = A e^{−Γ t} on the points with a > 0,
// fitting log a with weights a² (the inverse variance of log a for additive noise)
export function fitExponential(ts: ArrayLike<number>, as: ArrayLike<number>): { A: number; rate: number } {
	let sw = 0, st = 0, sl = 0, stt = 0, stl = 0;
	for (let k = 0; k < ts.length; k++) {
		const a = as[k];
		if (!(a > 0)) continue;
		const w = a * a, t = ts[k], l = Math.log(a);
		sw += w;
		st += w * t;
		sl += w * l;
		stt += w * t * t;
		stl += w * t * l;
	}
	const det = sw * stt - st * st;
	const slope = (sw * stl - st * sl) / det;
	const icpt = (sl - slope * st) / sw;
	return { A: Math.exp(icpt), rate: -slope };
}

// --- Bird's direct simulation of the homogeneous Boltzmann equation -----------------
//
// The spatially homogeneous Boltzmann equation for hard disks,
//   ∂_t f = n ε ∫∫ [(v − v₁)·ω]₊ (f'f₁' − f f₁) dω dv₁,
// is simulated with N velocity samples (Bird 1963; Nanbu 1980). Units with
// n ε = 1, so a pair collides at rate 2|v_i − v_j|/(N − 1) and a disk at rate
// 2⟨|g|⟩ = 2√(πT) (the collision rate ν above). In each step Bird's
// no-time-counter scheme proposes N g_max dt random pairs and accepts each with
// probability |g|/g_max. The impact direction ω has density ∝ (ĝ·ω)₊ on the
// circle, so sin of its angle to ĝ is uniform on [−1, 1].

export class HomogeneousDSMC {
	readonly N: number;
	readonly v: Float64Array;
	t = 0;
	collisions = 0;
	private gmax: number;
	private rest = 0;
	private readonly rng: Rng;

	constructor(v: Float64Array, rng: Rng) {
		this.N = v.length / 2;
		this.v = Float64Array.from(v);
		this.rng = rng;
		let m = 0;
		for (let i = 0; i < this.N; i++) m = Math.max(m, Math.hypot(this.v[2 * i], this.v[2 * i + 1]));
		this.gmax = 2 * m;
	}

	step(dt: number): void {
		const { N, v, rng } = this;
		const want = N * this.gmax * dt + this.rest;
		const k = Math.floor(want);
		this.rest = want - k;
		for (let c = 0; c < k; c++) {
			const i = Math.floor(rng() * N);
			let j = Math.floor(rng() * (N - 1));
			if (j >= i) j++;
			const gx = v[2 * i] - v[2 * j], gy = v[2 * i + 1] - v[2 * j + 1];
			const g = Math.hypot(gx, gy);
			if (g > this.gmax) this.gmax = g;
			if (rng() * this.gmax >= g) continue;
			const s = 2 * rng() - 1, cth = Math.sqrt(1 - s * s);
			const hx = gx / g, hy = gy / g;
			// ω = cos θ ĝ + sin θ ĝ⊥, so (g·ω) = g cos θ ≥ 0
			const ox = cth * hx - s * hy, oy = cth * hy + s * hx;
			const w = g * cth;
			v[2 * i] -= w * ox;
			v[2 * i + 1] -= w * oy;
			v[2 * j] += w * ox;
			v[2 * j + 1] += w * oy;
			this.collisions++;
		}
		this.t += dt;
	}
}

// --- Backward collision clusters ----------------------------------------------------
//
// Fix a disk p and a time t. Going back from t, the disks that can have
// influenced p are found by a growing set S = {p}: each collision (in reverse
// time order) of a member of S with a non-member adds the non-member (a tree
// atom); a collision between two members closes a cycle (a recollision atom).
// The atoms with the disks' trajectory pieces between them form the molecule
// of Deng–Hani–Ma's Definition 3.1, and its recollision number (Definition
// 3.13) ρ = #bonds − #atoms + #components is the number of recollision atoms.

export interface Atom {
	t: number;
	i: number;
	j: number;
	k: number; // index in the log
	recollision: boolean;
	repeat: boolean; // the same pair already met in this cluster
	immediate: boolean; // ... and neither disk collided with anyone in between (impossible in R^d)
}

export interface Member {
	id: number;
	join: number; // time at which it joins (going backwards); tEnd for the root
	order: number;
	parent: number; // the member it collided with when joining, −1 for the root
}

export interface Cluster {
	root: number;
	tEnd: number;
	window: number;
	atoms: Atom[];
	members: Member[];
	rho: number;
}

// `index` must list the log entries in time order (the log is already ordered)
export function backwardCluster(log: CollisionLog, root: number, tEnd: number, window: number): Cluster {
	const members: Member[] = [{ id: root, join: tEnd, order: 0, parent: -1 }];
	const where = new Map<number, number>([[root, 0]]);
	const atoms: Atom[] = [];
	const lastPartner = new Map<number, number>(); // disk → partner at its most recent (earlier-processed) atom
	const met = new Set<string>();
	let hi = log.t.length - 1;
	while (hi >= 0 && log.t[hi] > tEnd) hi--;
	const tStart = tEnd - window;
	for (let k = hi; k >= 0 && log.t[k] >= tStart; k--) {
		const i = log.i[k], j = log.j[k];
		const inI = where.has(i), inJ = where.has(j);
		if (!inI && !inJ) continue;
		const key = i < j ? `${i},${j}` : `${j},${i}`;
		const repeat = met.has(key);
		const immediate = repeat && lastPartner.get(i) === j && lastPartner.get(j) === i;
		met.add(key);
		lastPartner.set(i, j);
		lastPartner.set(j, i);
		if (inI && inJ) {
			atoms.push({ t: log.t[k], i, j, k, recollision: true, repeat, immediate });
			continue;
		}
		const newcomer = inI ? j : i, parent = inI ? i : j;
		where.set(newcomer, members.length);
		members.push({ id: newcomer, join: log.t[k], order: members.length, parent });
		atoms.push({ t: log.t[k], i, j, k, recollision: false, repeat, immediate });
	}
	return { root, tEnd, window, atoms, members, rho: atoms.filter((a) => a.recollision).length };
}

// Circuit rank of the molecule built from a list of atoms: bonds join
// consecutive atoms along each disk's line, ρ = #bonds − #atoms + #components
export function circuitRank(atoms: { i: number; j: number; t: number }[]): number {
	const order = atoms.map((_, a) => a).sort((a, b) => atoms[a].t - atoms[b].t);
	const parent = atoms.map((_, a) => a);
	const find = (a: number): number => {
		while (parent[a] !== a) {
			parent[a] = parent[parent[a]];
			a = parent[a];
		}
		return a;
	};
	const last = new Map<number, number>();
	let bonds = 0;
	for (const a of order) {
		for (const p of [atoms[a].i, atoms[a].j]) {
			const prev = last.get(p);
			if (prev !== undefined) {
				bonds++;
				parent[find(prev)] = find(a);
			}
			last.set(p, a);
		}
	}
	let comps = 0;
	for (let a = 0; a < atoms.length; a++) if (find(a) === a) comps++;
	return bonds - atoms.length + comps;
}

// --- Lanford's series ---------------------------------------------------------------
//
// A model where every disk collides at the constant rate ν (the hard-sphere
// rate depends on the speed, which only makes the constants worse). Expanding
// the s-particle marginal in Duhamel's formula, the k-th term adds k disks,
// one at each collision, through C(s, s+1) ∘ C(s+1, s+2) ∘ …; the collision
// operator on s+j disks is a sum of s+j gain and loss terms, each of size at
// most ν. The time integrals give t^k/k!, so the k-th term is bounded by
//   s (s+1) ⋯ (s+k−1) (2νt)^k / k! = C(s+k−1, k) (2νt)^k,
// and Σ_k C(s+k−1, k) x^k = (1 − x)^{−s}: the bound converges only for
// 2νt < 1, half a mean free time.
// The same trees, weighted by the true probabilities of the branching
// (Yule) process in which each present disk recruits a new one at rate ν,
// have P(k new disks) = C(s+k−1, k) e^{−sνt} (1 − e^{−νt})^k, which sums to 1
// for every t.

export function binomial(n: number, k: number): number {
	if (k < 0 || k > n) return 0;
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return r;
}

export const lanfordTerm = (s: number, k: number, x: number): number => binomial(s + k - 1, k) * x ** k;
export const lanfordSum = (s: number, x: number): number => (x < 1 ? (1 - x) ** -s : Infinity);
export const yuleProbability = (s: number, k: number, nut: number): number =>
	binomial(s + k - 1, k) * Math.exp(-s * nut) * (1 - Math.exp(-nut)) ** k;
// Radius of convergence in units of the mean free time 1/ν
export const LANFORD_RADIUS = 0.5;

// --- The collision integral behind the viscosity ------------------------------------
//
// Linearise f = M(1 + h). The linearised collision operator L is positive and
// ⟨h, Lh⟩ = ¼ ∫∫∫ M M₁ B (h + h₁ − h' − h₁')² with B = ε^{d−1}[(v − v₁)·ω]₊.
// For the shear mode Π = c_x c_y, the first Sonine (Chapman–Enskog) solution
// gives the stress relaxation rate ν_η = ⟨Π, LΠ⟩/⟨Π, Π⟩ and the viscosity
// η = n T / ν_η. Monte Carlo over v, v₁ ~ M and ω uniform on the sphere, in
// units n = T = ε = 1; returns ν_η and the collision rate ν for comparison.
// Exact values: d = 2: ν_η = ν = 2√π; d = 3: ν_η = (16/5)√π, ν = 4√π.

export function collisionIntegralMC(d: 2 | 3, samples: number, rng: Rng): { nuEta: number; nu: number } {
	const area = d === 2 ? 2 * Math.PI : 4 * Math.PI;
	const v = [0, 0, 0], v1 = [0, 0, 0], w = [0, 0, 0];
	let acc = 0, accB = 0;
	for (let s = 0; s < samples; s++) {
		let nw = 0, gw = 0;
		for (let a = 0; a < d; a++) {
			v[a] = gaussian(rng);
			v1[a] = gaussian(rng);
			w[a] = gaussian(rng);
			nw += w[a] * w[a];
		}
		nw = Math.sqrt(nw);
		for (let a = 0; a < d; a++) {
			w[a] /= nw;
			gw += (v[a] - v1[a]) * w[a];
		}
		if (gw <= 0) continue;
		accB += gw;
		const P = v[0] * v[1] + v1[0] * v1[1];
		const vx = v[0] - gw * w[0], vy = v[1] - gw * w[1];
		const v1x = v1[0] + gw * w[0], v1y = v1[1] + gw * w[1];
		const dP = vx * vy + v1x * v1y - P;
		acc += gw * dP * dP;
	}
	return { nuEta: (0.25 * area * acc) / samples, nu: (area * accB) / samples };
}

// --- Small helpers ------------------------------------------------------------------

export function wrapDelta(d: number): number {
	return d - Math.round(d);
}
