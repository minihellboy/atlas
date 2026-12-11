import { tex } from '../../../tex';
import { button, figure, readout } from '../../figure';
import { areaFraction, chiHenderson, epsFor } from '../math';
import { axes, C, choice, curve, dot, fmt, gridIn, legend, makeWorker, panelIn, polyline, svgIn, whenNear } from '../plot';
import type { Job, Reply, ScalingRow } from '../worker';

const NS = [125, 250, 500, 1000, 2000, 4000, 8000, 16000];

// Figure 2: the Boltzmann–Grad limit. N grows, ε = 1/(2√2 N λ) shrinks, the
// mean free path stays fixed and the area fraction goes to zero; the measured
// collision rate approaches the Boltzmann value, and Enskog's factor χ(φ)
// accounts for the excess at finite density
export function scalingFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'The Boltzmann–Grad limit, measured',
		`Each point is a separate simulation in equilibrium (temperature 1) with ${tex`N`} disks of diameter ${tex`\varepsilon = 1/(2\sqrt2\,N\lambda)`}, so that ${tex`N\varepsilon`} and the predicted mean free path ${tex`\lambda`} stay fixed while the area fraction ${tex`\varphi = N\pi\varepsilon^2/4`} falls like ${tex`1/N`}. <b>Left</b>: the measured number of collisions per disk per unit time, divided by Boltzmann's value ${tex`\nu = 2n\varepsilon\sqrt{\pi T}`}. The grey curve is Enskog's correction ${tex`\chi(\varphi) = (1 - 7\varphi/16)/(1-\varphi)^2`}, the pair correlation at contact from Henderson's equation of state; nothing is fitted. <b>Right</b>: the measured mean free path (distance travelled divided by collisions) against ${tex`\lambda`} and ${tex`\lambda/\chi`}. The excess over Boltzmann is a finite-size effect of the disks themselves; it disappears in the limit. The simulations run in a background worker, largest last.`,
	);
	const grid = gridIn(fig.body, 'h6-two');
	const pL = panelIn(grid, 'Collision rate / Boltzmann');
	const pR = panelIn(grid, 'Mean free path');
	const svgL = svgIn(pL, 420, 300, 'Measured collision rate divided by the Boltzmann prediction, against N');
	const svgR = svgIn(pR, 420, 300, 'Measured mean free path against N');
	const table = document.createElement('div');
	table.className = 'h6-table';
	fig.body.appendChild(table);

	let lambda = 0.05;
	let rows: ScalingRow[] = [];
	let worker: Worker | null = null;
	let seed = 1;
	choice<string>(fig.controls, [['0.05', 'λ = 0.05'], ['0.1', 'λ = 0.1']], '0.05', (v) => {
		lambda = Number(v);
		run();
	});
	button(fig.controls, 'run again', () => {
		seed++;
		run();
	});
	const out = readout(fig.controls);

	function run(): void {
		worker?.terminate();
		worker = makeWorker();
		rows = [];
		draw();
		out.textContent = 'running…';
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'scaling') {
				rows.push(e.data.row);
				draw();
			} else if (e.data.type === 'done') out.textContent = `${rows.length} simulations, ${(e.data.ms / 1000).toFixed(1)} s`;
		};
		const job: Job = { type: 'scaling', lambda, Ns: NS, seed: seed * 1000 };
		worker.postMessage(job);
	}

	const phiOf = (N: number): number => areaFraction(N, epsFor(N, lambda));

	function draw(): void {
		svgL.replaceChildren();
		svgR.replaceChildren();
		const box = { l: 50, t: 34, w: 350, h: 220 };
		const ymax = lambda < 0.07 ? 2 : 1.3;
		const a = axes(svgL, box, [100, 20000], [0.9, ymax], {
			xlog: true,
			xticks: [100, 1000, 10000],
			yticks: lambda < 0.07 ? [1, 1.25, 1.5, 1.75, 2] : [1, 1.1, 1.2, 1.3],
			xfmt: (v) => fmt(v),
			xlabel: 'N (log scale)',
			ylabel: 'ν measured / ν Boltzmann',
		});
		polyline(a, [[100, 1], [20000, 1]], { stroke: C.muted, 'stroke-dasharray': '4 4' });
		curve(a, (N) => chiHenderson(phiOf(N)), 100, 20000, { stroke: C.muted, 'stroke-width': 1.5 }, true);
		for (const r of rows) dot(a, r.N, r.nu / r.nuBG, 4.5, C.gold);
		legend(svgL, 250, 54, [['Enskog χ(φ)', C.muted], ['Boltzmann', C.muted, '4 4'], ['measured', C.gold]]);

		const b = axes(svgR, box, [100, 20000], [0, lambda * 1.2], {
			xlog: true,
			xticks: [100, 1000, 10000],
			yticks: [0, lambda * 0.25, lambda * 0.5, lambda * 0.75, lambda],
			xfmt: (v) => fmt(v),
			yfmt: (v) => fmt(v, 4),
			xlabel: 'N (log scale)',
			ylabel: 'mean free path',
		});
		polyline(b, [[100, lambda], [20000, lambda]], { stroke: C.muted, 'stroke-dasharray': '4 4' });
		curve(b, (N) => lambda / chiHenderson(phiOf(N)), 100, 20000, { stroke: C.muted, 'stroke-width': 1.5 }, true);
		for (const r of rows) dot(b, r.N, r.lambda, 4.5, C.blue);
		legend(svgR, 250, 200, [['λ/χ(φ)', C.muted], ['λ', C.muted, '4 4'], ['measured', C.blue]]);

		table.innerHTML = `<table class="h6-small"><thead><tr><th>N</th><th>ε</th><th>area fraction φ</th><th>collisions</th><th>ν / ν<sub>B</sub></th><th>χ(φ)</th><th>λ measured</th></tr></thead><tbody>${rows
			.map(
				(r) =>
					`<tr><td>${r.N.toLocaleString('en')}</td><td>${r.eps.toExponential(2)}</td><td>${(r.phi * 100).toFixed(2)}%</td><td>${r.collisions.toLocaleString('en')}</td><td>${(r.nu / r.nuBG).toFixed(4)}</td><td>${r.chi.toFixed(4)}</td><td>${r.lambda.toFixed(4)}</td></tr>`,
			)
			.join('')}</tbody></table>`;
	}

	draw();
	whenNear(fig.root, run);
}
