import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import type { JacobsthalResult } from '../math';
import { axes, fmtInt, svgIn } from '../plot';
import type { Job, Reply } from '../worker';

// OEIS A048670 (Jacobsthal function of the primorials), first 24 terms, for comparison only
export const A048670 = [2, 4, 6, 10, 14, 22, 26, 34, 40, 46, 58, 66, 74, 90, 100, 106, 118, 132, 152, 174, 190, 200, 216, 234];

// Figure 4: j(P_k) computed exactly by the covering search in a worker,
// k = 1, 2, … streamed; each value checked against OEIS A048670, with the
// covering that attains it and the size of the search
export function jacobsthalFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Jacobsthal’s function of the primorials, computed exactly',
		`For ${tex`P_k = p_1 p_2 \cdots p_k`}, ${tex`j(P_k)`} is the longest gap between consecutive integers coprime to ${tex`P_k`}, and ${tex`j(P_k) - 1`} is the longest interval that one class per prime ${tex`p \le p_k`} can cover. The search behind each row is the one in Figure 3's <b>optimal</b> button: depth-first over the primes, richest classes first, cutting a branch when the survivors outnumber what the remaining primes could cover at best. A row is a theorem twice over: the classes shown cover ${tex`[1, j - 1]`}, and the exhausted search proves that nothing covers ${tex`[1, j]`}. Every value is checked against OEIS A048670. The chart shows ${tex`j(P_k)/p_k`}: it grows, but slowly, and the asymptotic theorems of this page are about how slowly.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid pg-wide-left';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Exact values');
	const right = panel(grid, 'j(Pₖ) / pₖ grows slowly');
	const table = document.createElement('div');
	table.className = 'pg-table pg-jac';
	left.appendChild(table);
	const W = 480, H = 300;
	const svg = svgIn(right, W, H, 'Ratio of the Jacobsthal function to the largest prime');
	const results: (JacobsthalResult & { ms: number })[] = [];
	let worker: Worker | null = null;
	let busy = false;

	function draw(): void {
		table.innerHTML = `<table><thead><tr><th>k</th><th>p<sub>k</sub></th><th>j(P<sub>k</sub>)</th><th>A048670</th><th>j / p<sub>k</sub></th><th>nodes</th><th>a covering of [1, j − 1]: a₂, a₃, a₅, …</th></tr></thead><tbody>${results
			.map((r) => {
				const ok = A048670[r.k - 1] === r.j;
				return `<tr><td>${r.k}</td><td>${r.primes[r.k - 1]}</td><td>${r.j}</td><td class="${ok ? 'ok' : 'bad'}">${A048670[r.k - 1] ?? '–'} ${ok ? '✓' : '✗'}</td><td>${(r.j / r.primes[r.k - 1]).toFixed(2)}</td><td>${fmtInt(r.nodes)}</td><td class="pg-classes">${r.classes.join(' ')}</td></tr>`;
			})
			.join('')}</tbody></table>`;
		svg.replaceChildren();
		const a = axes(svg, { l: 44, t: 24, w: W - 64, h: H - 64 }, [0, 20], [0, 3], {
			xticks: [1, 5, 10, 15, 20],
			yticks: [0, 1, 2, 3],
			xlabel: 'k',
			ylabel: 'j(Pₖ) / pₖ',
		});
		for (const r of results) el('circle', { cx: a.X(r.k), cy: a.Y(r.j / r.primes[r.k - 1]), r: 4, fill: ink.gold }, a.g);
		const last = results[results.length - 1];
		out.textContent = last ? `${busy ? 'searching…' : 'done:'} k = 1…${last.k}; the last search took ${(last.ms / 1000).toFixed(2)} s and ${fmtInt(last.nodes)} nodes. ${results.every((r) => A048670[r.k - 1] === r.j) ? 'All agree with OEIS A048670.' : 'Mismatch with OEIS!'}` : 'searching…';
		more.disabled = busy || (last?.k ?? 0) >= 18;
	}

	function run(from: number, to: number): void {
		worker?.terminate();
		worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
		busy = true;
		worker.onmessage = (e: MessageEvent<Reply>) => {
			const r = e.data;
			if (r.type === 'jacobsthal') results.push({ ...r.result, ms: r.ms });
			if (r.type === 'jdone') {
				busy = false;
				worker?.terminate();
				worker = null;
			}
			draw();
		};
		const startY = results.length ? results[results.length - 1].j - 1 : 1;
		worker.postMessage({ type: 'jacobsthal', from, to, startY } satisfies Job);
		draw();
	}

	const more = button(fig.controls, 'Continue to k = 18 (about a minute)', () => run(results.length + 1, 18));
	const out = readout(fig.controls);
	draw();
	const io = new IntersectionObserver(([entry]) => {
		if (entry.isIntersecting) {
			io.disconnect();
			run(1, 15);
		}
	});
	io.observe(fig.root);
}
