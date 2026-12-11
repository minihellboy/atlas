// Web Worker for the heavy computations of the Crouzeix page, so the page never
// blocks: σ_min(zI − A) on a grid (streamed row by row), eigenvalues of random
// perturbations, transient norms with Kreiss constants, the TTRD thresholds and
// the Greenbaum–Overton style search for large Crouzeix ratios.
import {
	bfgsRun,
	cmat,
	diskRate,
	distToRange,
	expTaylorErrors,
	gmres,
	eigenvectorCondition,
	eigs,
	expNorms,
	gauss,
	kreissConstant,
	mulberry32,
	norm2,
	numericalAbscissa,
	numericalRadius,
	powerNorms,
	rangeOf,
	ratioAccurate,
	schur,
	sigmaGridRows,
	sigmaMinTriangular,
	spectralAbscissa,
	spectralRadius,
	ttrdThreshold,
	unpackPair,
	fromMsg,
	type CMat,
	type Grid,
	type MatMsg,
} from './math';

export type { MatMsg };


export type Job =
	| { type: 'grid'; id: number; mat: MatMsg; box: [number, number, number, number]; nx: number; ny: number }
	| { type: 'perturb'; id: number; mat: MatMsg; eps: number; count: number; seed: number }
	| { type: 'transient'; id: number; mat: MatMsg; discrete: boolean; horizon: number; samples: number }
	| { type: 'ttrd'; id: number; Rs: number[]; dirs: number }
	| { type: 'optimize'; id: number; n: number; deg: number; runs: number; seed: number }
	| { type: 'beyond'; id: number; mat: MatMsg; K: number; gmres: boolean; seed: number };

export interface RangeMsg {
	x: number[];
	y: number[];
	radius: number;
	abscissa: number;
}

export type Reply =
	| { type: 'meta'; id: number; eigRe: number[]; eigIm: number[]; kappa: number; range: RangeMsg; norm: number }
	| { type: 'rows'; id: number; row0: number; values: Float32Array; done: boolean; ms: number }
	| { type: 'perturb'; id: number; re: number[]; im: number[]; done: boolean; worst: number; far: number }
	| { type: 'transient'; id: number; norms: number[]; dt: number; alpha: number; omega: number; kappa: number; kreiss: number; kz: [number, number]; norm: number; ms: number }
	| { type: 'ttrd'; id: number; R: number; amplitude: number; angle: number }
	| { type: 'run'; id: number; k: number; ratio: number; trace: number[]; x: number[]; n: number; deg: number }
	| { type: 'done'; id: number }
	| { type: 'beyond'; id: number; range: RangeMsg; eigRe: number[]; eigIm: number[]; err: number[]; onW: number[]; onSpec: number[]; rho: number; specRho: number; kappa: number; ms: number };

const post = (r: Reply, transfer: Transferable[] = []): void => (self as unknown as Worker).postMessage(r, transfer);


const rangeMsg = (a: CMat): RangeMsg => {
	const r = rangeOf(a, a.n > 16 ? 180 : 360);
	return { x: Array.from(r.b.x), y: Array.from(r.b.y), radius: r.radius, abscissa: r.abscissa };
};

// Only the latest job of each kind matters: a newer id cancels the older one
const current = new Map<string, number>();
const stale = (type: string, id: number): boolean => current.get(type) !== id;

self.onmessage = (e: MessageEvent<Job>) => {
	const job = e.data;
	current.set(job.type, job.id);
	setTimeout(() => run(job), 0);
};

function run(job: Job): void {
	if (stale(job.type, job.id)) return;
	if (job.type === 'grid') {
		const a = fromMsg(job.mat);
		const s = schur(a);
		const ev = eigs(a);
		post({ type: 'meta', id: job.id, eigRe: Array.from(ev.re), eigIm: Array.from(ev.im), kappa: eigenvectorCondition(s), range: rangeMsg(a), norm: norm2(a) });
		const [x0, x1, y0, y1] = job.box;
		const g: Grid = { nx: job.nx, ny: job.ny, x0, x1, y0, y1, values: new Float32Array(job.nx * job.ny) };
		const t0 = performance.now();
		let row = 0;
		const chunk = (): void => {
			if (stale('grid', job.id)) return;
			const t = performance.now();
			const start = row;
			while (row < g.ny && performance.now() - t < 60) {
				sigmaGridRows(s, g, row, row + 1);
				row++;
			}
			const values = g.values.slice(start * g.nx, row * g.nx);
			post({ type: 'rows', id: job.id, row0: start, values, done: row >= g.ny, ms: performance.now() - t0 }, [values.buffer]);
			if (row < g.ny) setTimeout(chunk, 0);
		};
		chunk();
	} else if (job.type === 'perturb') {
		const a = fromMsg(job.mat);
		const rand = mulberry32(job.seed);
		const sa = schur(a), ea = eigs(a);
		let done = 0;
		const chunk = (): void => {
			if (stale('perturb', job.id)) return;
			const t = performance.now();
			const re: number[] = [], im: number[] = [];
			while (done < job.count && performance.now() - t < 80) {
				const E = cmat(a.n);
				for (let k = 0; k < E.re.length; k++) {
					E.re[k] = gauss(rand);
					E.im[k] = gauss(rand);
				}
				const s = job.eps / norm2(E);
				const b = cmat(a.n);
				for (let k = 0; k < E.re.length; k++) {
					b.re[k] = a.re[k] + s * E.re[k];
					b.im[k] = a.im[k] + s * E.im[k];
				}
				const ev = eigs(b);
				re.push(...ev.re);
				im.push(...ev.im);
				done++;
			}
			// every eigenvalue of A + E with ‖E‖ = ε has σ_min(zI − A) ≤ ε; report the
			// largest ratio and the largest distance from the spectrum of A
			let worst = 0, far = 0;
			for (let k = 0; k < re.length; k++) {
				worst = Math.max(worst, sigmaMinTriangular(sa.t, re[k], im[k]) / job.eps);
				let d = Infinity;
				for (let i = 0; i < a.n; i++) d = Math.min(d, Math.hypot(re[k] - ea.re[i], im[k] - ea.im[i]));
				far = Math.max(far, d);
			}
			post({ type: 'perturb', id: job.id, re, im, done: done >= job.count, worst, far });
			if (done < job.count) setTimeout(chunk, 0);
		};
		chunk();
	} else if (job.type === 'transient') {
		const t0 = performance.now();
		const a = fromMsg(job.mat);
		const ev = eigs(a);
		const s = schur(a);
		const kappa = eigenvectorCondition(s);
		const k = kreissConstant(a, job.discrete, s);
		const dt = job.discrete ? 1 : job.horizon / job.samples;
		const norms = job.discrete ? powerNorms(a, job.horizon) : expNorms(a, dt, job.samples);
		post({
			type: 'transient',
			id: job.id,
			norms: Array.from(norms),
			dt,
			alpha: job.discrete ? spectralRadius(ev) : spectralAbscissa(ev),
			omega: job.discrete ? numericalRadius(a, 120) : numericalAbscissa(a),
			kappa,
			kreiss: k.value,
			kz: [k.zr, k.zi],
			norm: norm2(a),
			ms: performance.now() - t0,
		});
	} else if (job.type === 'ttrd') {
		let i = 0;
		const next = (): void => {
			if (stale('ttrd', job.id) || i >= job.Rs.length) {
				if (!stale('ttrd', job.id)) post({ type: 'done', id: job.id });
				return;
			}
			const R = job.Rs[i++];
			const r = ttrdThreshold(R, job.dirs);
			post({ type: 'ttrd', id: job.id, R, amplitude: r.amplitude, angle: r.angle });
			setTimeout(next, 0);
		};
		next();
	} else if (job.type === 'beyond') {
		const t0 = performance.now();
		const a = fromMsg(job.mat);
		const r = rangeOf(a, a.n > 16 ? 180 : 360);
		const ev = eigs(a);
		const s = schur(a);
		let err: number[], onW: number[] = [], onSpec: number[] = [];
		let rho = NaN, specRho = NaN;
		if (job.gmres) {
			const rand = mulberry32(job.seed);
			const br = new Float64Array(a.n), bi = new Float64Array(a.n);
			for (let i = 0; i < a.n; i++) {
				br[i] = gauss(rand);
				bi[i] = gauss(rand);
			}
			err = gmres(a, br, bi, job.K);
			// when 0 ∈ W(A) no polynomial with p(0) = 1 is smaller than 1 on W(A)
			rho = distToRange(r.b, 0, 0) === 0 ? 1 : diskRate(r.b).rho;
			// the same disc rate for the eigenvalues alone: min_c max_λ |1 − λ/c|
			const eb = { count: ev.re.length, x: Float64Array.from(ev.re), y: Float64Array.from(ev.im), theta: new Float64Array(0), support: new Float64Array(0) };
			specRho = diskRate(eb).rho;
		} else {
			const e = expTaylorErrors(a, job.K, r.b, ev);
			err = e.err;
			onW = e.onW;
			onSpec = e.onSpec;
		}
		post({ type: 'beyond', id: job.id, range: { x: Array.from(r.b.x), y: Array.from(r.b.y), radius: r.radius, abscissa: r.abscissa }, eigRe: Array.from(ev.re), eigIm: Array.from(ev.im), err, onW, onSpec, rho, specRho, kappa: eigenvectorCondition(s), ms: performance.now() - t0 });
	} else if (job.type === 'optimize') {
		const rand = mulberry32(job.seed);
		let k = 0;
		const next = (): void => {
			if (stale('optimize', job.id)) return;
			if (k >= job.runs) {
				post({ type: 'done', id: job.id });
				return;
			}
			const r = bfgsRun(job.n, job.deg, rand, 160);
			const { a, p } = unpackPair(r.x, job.n, job.deg);
			post({ type: 'run', id: job.id, k, ratio: ratioAccurate(a, p, 1440), trace: r.trace, x: r.x, n: job.n, deg: job.deg });
			k++;
			setTimeout(next, 0);
		};
		next();
	}
}
