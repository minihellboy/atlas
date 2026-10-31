// Web Worker for the two long computations on the page, so it never blocks:
// the segmented sieve (record gaps, streamed segment by segment) and the
// exact Jacobsthal search (streamed one k at a time)
import { jacobsthalPrimorial, scanGaps, type GapScan, type JacobsthalResult } from './math';

export type Job = { type: 'gaps'; limit: number } | { type: 'jacobsthal'; from: number; to: number; startY: number };

export type Reply =
	| { type: 'gaps'; scan: GapScan; done: boolean; ms: number }
	| { type: 'jacobsthal'; result: JacobsthalResult; ms: number }
	| { type: 'jdone' };

const post = (r: Reply): void => (self as unknown as Worker).postMessage(r);

self.onmessage = (e: MessageEvent<Job>) => {
	const job = e.data;
	const t0 = performance.now();
	if (job.type === 'gaps') {
		let lastPost = 0;
		const scan = scanGaps(job.limit, (s) => {
			const now = performance.now();
			if (now - lastPost > 120) {
				lastPost = now;
				post({ type: 'gaps', scan: s, done: false, ms: now - t0 });
			}
		});
		post({ type: 'gaps', scan, done: true, ms: performance.now() - t0 });
	} else {
		let startY = job.startY;
		for (let k = job.from; k <= job.to; k++) {
			const t = performance.now();
			const result = jacobsthalPrimorial(k, startY);
			startY = result.j - 1;
			post({ type: 'jacobsthal', result, ms: performance.now() - t });
		}
		post({ type: 'jdone' });
	}
};
