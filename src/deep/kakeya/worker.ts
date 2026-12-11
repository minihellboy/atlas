// Web Worker for the heavier computations: exact Perron-tree areas (Figure 1),
// voxel volumes of unions of δ-tubes in ℝ³ for every configuration and scale,
// streamed one result at a time (Figure 3), and the Heisenberg set (Figure 6)
import { heisenberg, heisenbergDirectionCounts, heisenbergStats, lines3, perronTree, treeArea, voxelUnion, type Config3, type HeisenbergStats } from './math';

export type Job = { type: 'volumes'; configs: Config3[]; exps: number[]; seed: number } | { type: 'heisenberg'; q: number } | { type: 'perron'; key: string; k: number; alpha: number };
export type Reply =
	| { config: Config3; exp: number; volume: number; tubeVolume: number; maxMult: number; n: number; ms: number }
	| { done: true }
	| { key: string; area: number; pieces: number }
	| { q: number; stats: HeisenbergStats; counts: Uint16Array; points: number[]; ms: number };

const post = (r: Reply): void => (self as unknown as Worker).postMessage(r);

self.onmessage = (e: MessageEvent<Job>) => {
	const job = e.data;
	if (job.type === 'perron') {
		const r = treeArea(perronTree(job.k, job.alpha, 1));
		post({ key: job.key, area: r.area, pieces: r.pieces });
		return;
	}
	if (job.type === 'heisenberg') {
		const t0 = performance.now();
		const H = heisenberg(job.q);
		const points: number[] = [];
		H.inH.forEach((v, i) => v && points.push(i));
		post({ q: job.q, stats: heisenbergStats(H), counts: heisenbergDirectionCounts(H), points, ms: performance.now() - t0 });
		return;
	}
	const { configs, exps, seed } = job;
	for (const exp of exps)
		for (const config of configs) {
			const t0 = performance.now();
			const delta = 2 ** -exp;
			const v = voxelUnion(lines3(config, delta, seed), delta);
			post({ config, exp, volume: v.volume, tubeVolume: v.tubeVolume, maxMult: v.maxMult, n: v.n, ms: performance.now() - t0 });
		}
	post({ done: true });
};
