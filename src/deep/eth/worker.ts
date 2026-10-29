// Web Worker for the SAT bench and the phase-transition sweep, so the page
// never blocks. Results are streamed back one solver / one data point at a time.
import { bruteForce, countSAT, dpll, LIMITS, ppz, randomCNF, satisfies, schoening, type Result } from './sat';

export type SolverId = 'brute' | 'dpll' | 'count' | 'schoening' | 'ppz';

export type Job =
	| { type: 'bench'; n: number; k: number; alpha: number; seed: number }
	| { type: 'phase'; ns: number[]; alphas: number[]; trials: number; seed: number };

export type Reply =
	| { type: 'instance'; n: number; m: number; clauses: number[][] }
	| { type: 'result'; solver: SolverId; result: Result; verified: boolean | null; skipped?: string }
	| { type: 'point'; n: number; alpha: number; sat: number; nodes: number; trials: number }
	| { type: 'done' };

const post = (r: Reply): void => (self as unknown as Worker).postMessage(r);

self.onmessage = (e: MessageEvent<Job>) => {
	const job = e.data;
	if (job.type === 'bench') {
		const m = Math.round(job.alpha * job.n);
		const f = randomCNF(job.n, job.k, m, job.seed);
		post({ type: 'instance', n: job.n, m, clauses: f.clauses });
		const run = (solver: SolverId, fn: () => Result, skip?: string): void => {
			if (skip) {
				post({ type: 'result', solver, result: { sat: null, nodes: 0, ms: 0 }, verified: null, skipped: skip });
				return;
			}
			const result = fn();
			const verified = result.witness ? satisfies(f, result.witness) : null;
			post({ type: 'result', solver, result: { ...result, witness: undefined }, verified });
		};
		run('dpll', () => dpll(f, LIMITS.dpllNodes));
		run('count', () => countSAT(f, LIMITS.countNodes));
		run('schoening', () => schoening(f, LIMITS.flips, job.seed * 7 + 1));
		run('ppz', () => ppz(f, LIMITS.trials, job.seed * 13 + 5));
		run('brute', () => bruteForce(f), job.n > LIMITS.brute ? `2^${job.n} assignments: skipped above n = ${LIMITS.brute}` : undefined);
		post({ type: 'done' });
	} else {
		for (const alpha of job.alphas)
			for (const n of job.ns) {
				let sat = 0;
				const nodes: number[] = [];
				for (let t = 0; t < job.trials; t++) {
					const f = randomCNF(n, 3, Math.round(alpha * n), job.seed + t * 7919 + n * 104729 + Math.round(alpha * 1000));
					const r = dpll(f);
					if (r.sat) sat++;
					nodes.push(r.nodes);
				}
				nodes.sort((a, b) => a - b);
				post({ type: 'point', n, alpha, sat: sat / job.trials, nodes: nodes[nodes.length >> 1], trials: job.trials });
			}
		post({ type: 'done' });
	}
};
