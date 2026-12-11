// Web Worker for the hard-disk simulations on the page. Every figure that
// runs particles gets its own worker, so a long sweep in one figure never
// blocks the animation of another, and nothing heavy runs on the main thread.
import {
	areaFraction,
	chiHenderson,
	collisionRate,
	DiskGas,
	emptyLog,
	epsFor,
	fourthMomentRatio,
	HomogeneousDSMC,
	backwardCluster,
	collisionIntegralMC,
	initialGas,
	makeGas,
	meanFreePath,
	meanSpeed,
	mulberry32,
	homogeneousVelocities,
	placeDisks,
	shearAmplitude,
	slabFields,
	speedHistogram,
	stress,
	temperature,
	velocityH,
	type Preset,
	type VelocityPreset,
} from './math';

export type Job =
	| { type: 'live-init'; N: number; lambda: number; preset: Preset; seed: number }
	| { type: 'live-step'; dt: number }
	| { type: 'scaling'; lambda: number; Ns: number[]; seed: number }
	| { type: 'log'; N: number; lambda: number; seed: number; window: number }
	| { type: 'recoll'; lambda: number; Ns: number[]; windows: number[]; seed: number; samples: number }
	| { type: 'homog'; preset: VelocityPreset; N: number; lambda: number; seed: number; cs: number[] }
	| { type: 'shear'; N: number; lambda: number; U: number; seed: number; tMax: number; frames: number }
	| { type: 'mc'; samples: number; seed: number };

export interface ScalingRow {
	N: number;
	eps: number;
	phi: number;
	chi: number;
	nu: number; // measured collisions per disk per unit time
	nuBG: number; // 2 n ε √(πT)
	lambda: number; // measured mean free path
	lambdaBG: number;
	collisions: number;
}

export interface RecollRow {
	N: number;
	eps: number;
	rho: number[]; // mean recollision number per window
	frac: number[]; // fraction of clusters with ρ > 0
	size: number[]; // mean cluster size
	repeats: number[]; // mean number of atoms repeating a pair
}

export interface HomogRow {
	c: number; // collisions per disk so far
	gas: Moments;
	dsmc: Moments;
}

export interface Moments {
	H: number;
	R4: number;
	pxy: number;
	aniso: number;
	hist: Float64Array;
}

export interface ShearFrame {
	t: number;
	A: number; // amplitude of u_y(x) = A sin 2πx
	Tth: number; // thermal temperature from the energy balance
	uy: Float64Array; // slab averages of u_y
	pxy: Float64Array; // slab averages of the kinetic stress ⟨c_x c_y⟩
	collisions: number;
}

export type Reply =
	| { type: 'live'; pos: Float32Array; vel: Float32Array; t: number; collisions: number; eps: number; N: number }
	| { type: 'scaling'; row: ScalingRow }
	| { type: 'log'; t: Float64Array; i: Int32Array; j: Int32Array; xi: Float64Array; yi: Float64Array; xj: Float64Array; yj: Float64Array; vi: Float64Array; vj: Float64Array; tEnd: number; tau: number; eps: number; N: number; pos: Float64Array; vel: Float64Array }
	| { type: 'recoll'; row: RecollRow }
	| { type: 'homog'; row: HomogRow; N: number; phi: number }
	| { type: 'shear'; frame: ShearFrame; eps: number; phi: number; energy: number }
	| { type: 'mc'; d2: { nuEta: number; nu: number }; d3: { nuEta: number; nu: number } }
	| { type: 'done'; job: string; ms: number };

const post = (r: Reply, transfer: Transferable[] = []): void => (self as unknown as Worker).postMessage(r, transfer);

let live: DiskGas | null = null;
const HIST_BINS = 40;
const HIST_MAX = 4;
const STEP_BUDGET = 60000; // events per animation step at most

function moments(v: Float64Array, N: number): Moments {
	const s = stress(v, N);
	return { H: velocityH(v, N), R4: fourthMomentRatio(v, N), pxy: s.pxy, aniso: s.aniso, hist: speedHistogram(v, N, HIST_BINS, HIST_MAX) };
}

self.onmessage = (e: MessageEvent<Job>) => {
	const job = e.data;
	const t0 = performance.now();
	if (job.type === 'live-init') {
		live = makeGas(initialGas(job.N, job.lambda, job.preset, job.seed));
		sendLive();
	} else if (job.type === 'live-step') {
		if (!live) return;
		live.advance(live.t + job.dt, STEP_BUDGET);
		sendLive();
	} else if (job.type === 'scaling') {
		for (const N of job.Ns) {
			const g = initialGas(N, job.lambda, 'equilibrium', job.seed + N);
			const gas = makeGas(g);
			const tau = job.lambda / meanSpeed(1);
			gas.advance(tau);
			const c0 = gas.collisions, d0 = gas.distance(), s0 = gas.t;
			gas.advance(s0 + Math.max(6, 60000 / N) * tau);
			const T = temperature(gas.v, N), dt = gas.t - s0, coll = gas.collisions - c0;
			const phi = areaFraction(N, g.eps);
			post({
				type: 'scaling',
				row: {
					N,
					eps: g.eps,
					phi,
					chi: chiHenderson(phi),
					nu: (2 * coll) / (N * dt),
					nuBG: collisionRate(N, g.eps, T),
					lambda: (gas.distance() - d0) / (2 * coll),
					lambdaBG: meanFreePath(N, g.eps),
					collisions: coll,
				},
			});
		}
	} else if (job.type === 'log') {
		const gas = makeGas(initialGas(job.N, job.lambda, 'equilibrium', job.seed));
		const tau = job.lambda / meanSpeed(1);
		gas.advance(2 * tau);
		gas.log = emptyLog();
		gas.advance(2 * tau + job.window * tau);
		const L = gas.log;
		const r: Reply = {
			type: 'log',
			t: Float64Array.from(L.t),
			i: Int32Array.from(L.i),
			j: Int32Array.from(L.j),
			xi: Float64Array.from(L.xi),
			yi: Float64Array.from(L.yi),
			xj: Float64Array.from(L.xj),
			yj: Float64Array.from(L.yj),
			vi: Float64Array.from(L.vi),
			vj: Float64Array.from(L.vj),
			tEnd: gas.t,
			tau,
			eps: gas.eps,
			N: job.N,
			pos: gas.positions() as Float64Array,
			vel: Float64Array.from(gas.v),
		};
		post(r, [r.pos.buffer, r.vel.buffer, r.t.buffer, r.i.buffer, r.j.buffer, r.xi.buffer, r.yi.buffer, r.xj.buffer, r.yj.buffer, r.vi.buffer, r.vj.buffer]);
	} else if (job.type === 'recoll') {
		const wmax = Math.max(...job.windows);
		for (const N of job.Ns) {
			const gas = makeGas(initialGas(N, job.lambda, 'equilibrium', job.seed + N));
			const tau = job.lambda / meanSpeed(1);
			gas.advance(2 * tau);
			gas.log = emptyLog();
			gas.advance(2 * tau + wmax * tau);
			const S = Math.min(N, job.samples);
			const row: RecollRow = { N, eps: gas.eps, rho: [], frac: [], size: [], repeats: [] };
			for (const W of job.windows) {
				let rho = 0, size = 0, any = 0, rep = 0;
				for (let p = 0; p < S; p++) {
					const c = backwardCluster(gas.log, p, gas.t, W * tau);
					rho += c.rho;
					size += c.members.length;
					if (c.rho) any++;
					for (const a of c.atoms) if (a.repeat) rep++;
				}
				row.rho.push(rho / S);
				row.frac.push(any / S);
				row.size.push(size / S);
				row.repeats.push(rep / S);
			}
			post({ type: 'recoll', row });
		}
	} else if (job.type === 'homog') {
		const N = job.N;
		const vel = homogeneousVelocities(job.preset, N, mulberry32(job.seed));
		const eps = epsFor(N, job.lambda);
		const gas = new DiskGas(N, eps, placeDisks(N, eps, mulberry32(job.seed + 1)), vel);
		const ds = new HomogeneousDSMC(vel, mulberry32(job.seed + 2));
		const phi = areaFraction(N, eps);
		// time steps small against a collision time in each simulation's own units
		const dtGas = 0.02 / collisionRate(N, eps, 1), dtDs = 0.02 / collisionRate(1, 1, 1);
		for (const c of job.cs) {
			while ((2 * gas.collisions) / N < c) gas.advance(gas.t + dtGas);
			while ((2 * ds.collisions) / N < c) ds.step(dtDs);
			post({ type: 'homog', row: { c, gas: moments(gas.v, N), dsmc: moments(ds.v, N) }, N, phi });
		}
	} else if (job.type === 'mc') {
		post({ type: 'mc', d2: collisionIntegralMC(2, job.samples, mulberry32(job.seed)), d3: collisionIntegralMC(3, job.samples, mulberry32(job.seed + 1)) });
		return;
	} else if (job.type === 'shear') {
		const g = initialGas(job.N, job.lambda, 'shear', job.seed, job.U);
		const gas = makeGas(g);
		const N = job.N;
		const E = gas.energy() / N;
		const phi = areaFraction(N, g.eps);
		const bins = 24;
		for (let k = 0; k <= job.frames; k++) {
			gas.advance((k / job.frames) * job.tMax);
			const pos = gas.positions();
			const A = shearAmplitude(pos, gas.v, N);
			const f = slabFields(pos, gas.v, N, bins);
			const pxy = new Float64Array(bins), cnt = new Float64Array(bins);
			for (let i = 0; i < N; i++) {
				const b = Math.min(bins - 1, Math.floor(pos[2 * i] * bins));
				pxy[b] += (gas.v[2 * i] - f.ux[b]) * (gas.v[2 * i + 1] - f.uy[b]);
				cnt[b]++;
			}
			for (let b = 0; b < bins; b++) pxy[b] = (pxy[b] / Math.max(1, cnt[b])) * f.rho[b];
			post({ type: 'shear', frame: { t: gas.t, A, Tth: E - (A * A) / 4, uy: f.uy, pxy, collisions: gas.collisions }, eps: g.eps, phi, energy: E });
		}
	}
	if (job.type !== 'live-init' && job.type !== 'live-step') post({ type: 'done', job: job.type, ms: performance.now() - t0 });
};

function sendLive(): void {
	const g = live!;
	const pos = new Float32Array(2 * g.N);
	g.positions(pos);
	const vel = Float32Array.from(g.v);
	post({ type: 'live', pos, vel, t: g.t, collisions: g.collisions, eps: g.eps, N: g.N }, [pos.buffer, vel.buffer]);
}
