import { tex } from '../../../tex';
import { wideHost } from '../../figure';
import { select, studyFigure } from '../../study';
import { grcar, jordan, scaled, shifted, toeplitz, toMsg, ttrdLinear, type CMat } from '../math';
import type { Job, Reply } from '../worker';
import { big, C, chartAxes, label, legend, line, num, pow10, powTicks, sci, spawn, svgIn, TE_14_17, TE_17_7, whenNear } from './common';

interface Case {
	name: string;
	make: () => CMat;
	discrete: boolean;
	horizon: number;
	note: string;
}

const CASES: Case[] = [
	{ name: 'e^(tA): Trefethen–Embree (14.17)', make: TE_14_17, discrete: false, horizon: 400, note: 'eigenvalues 0 and ±i/10; the book reports a peak of about 600.7 near t = 30.7 and K ≈ 300.3' },
	{ name: 'e^(tA): Trefethen–Embree (17.7)', make: TE_17_7, discrete: false, horizon: 8, note: 'α(A) = −0.3 and ω(A) ≈ 2.11: an initial rise, then decay' },
	{ name: 'e^(tA): TTRD model, R = 20', make: () => ttrdLinear(20), discrete: false, horizon: 160, note: 'the linear part of the transition model in Figure 5' },
	{ name: 'e^(tA): −0.3·I + Jordan, n = 6', make: () => shifted(jordan(6), -0.3), discrete: false, horizon: 60, note: 'one defective eigenvalue at −0.3' },
	{ name: 'Aᵏ: 0.4 × Grcar, n = 100', make: () => scaled(grcar(100), 0.4), discrete: true, horizon: 300, note: 'ρ(A) ≈ 0.905, yet ‖A¹⁰⁴‖ ≈ 6·10⁷ (Trefethen–Embree §42)' },
	{ name: 'Aᵏ: 0.9·I + Jordan, n = 8', make: () => shifted(jordan(8), 0.9), discrete: true, horizon: 300, note: 'one eigenvalue 0.9 of multiplicity 8' },
	{ name: 'Aᵏ: Toeplitz 0.5 on, 1 above the diagonal, n = 20', make: () => toeplitz(20, { 0: 0.5, 1: 1 }), discrete: true, horizon: 200, note: 'ρ(A) = 0.5' },
];

// Figure 4: transient growth. ‖e^(tA)‖ or ‖Aᵏ‖ computed (scaling-and-squaring
// exponential, repeated products, Lanczos for the norms) against the bounds
// that the spectrum, the numerical range, the eigenvector condition number and
// the pseudospectra (the Kreiss constant) give.
export function transientFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'Transient growth, and what predicts it',
		`Green: ${tex`\|e^{tA}\|`} (or ${tex`\|A^k\|`}), computed in a worker. Gold: what the eigenvalues predict, ${tex`e^{t\alpha(A)}`} (or ${tex`\rho(A)^k`}): a lower bound and the correct rate as ${tex`t \to \infty`}. Blue: the numerical-range bound, ${tex`e^{t\omega(A)}`} for exponentials (sharp as ${tex`t \to 0`}) and ${tex`2\,\mu(A)^k`} for powers, with ${tex`\mu`} the numerical radius. Violet: ${tex`\kappa(V)\,e^{t\alpha(A)}`}, the bound from diagonalising, off the chart or absent when ${tex`V`} is nearly singular. Red: the Kreiss constant ${tex`K(A)`}, computed by maximising ${tex`\mathrm{Re}\,z\,\|(z - A)^{-1}\|`} over the right half-plane (or ${tex`(|z| - 1)\|(z - A)^{-1}\|`} outside the unit disc), and the Kreiss matrix theorem ${tex`K(A) \le \sup \|e^(tA)\| \le e\,n\,K(A)`}. The hump always lies between the two red lines; how close to the lower one it comes is the practical question.`,
	);
	const W = 980, H = 430;
	const svg = svgIn(wideHost(fig.body, 680), W, H, 'Norms of matrix exponentials or powers with bounds');
	const table = document.createElement('div');
	table.className = 'cz-table';
	fig.body.appendChild(table);
	let ci = 0;
	let data: Extract<Reply, { type: 'transient' }> | null = null;
	let worker: Worker | null = null;
	let id = 0;

	function run(): void {
		data = null;
		draw();
		if (!worker) return;
		const c = CASES[ci];
		id++;
		const job: Job = { type: 'transient', id, mat: toMsg(c.make()), discrete: c.discrete, horizon: c.horizon, samples: 800 };
		worker.postMessage(job);
	}

	function draw(): void {
		svg.replaceChildren();
		const c = CASES[ci];
		if (!data) {
			label(svg, 60, 60, worker ? 'computing norms and the Kreiss constant…' : 'waiting to scroll into view', 14, C.muted);
			table.innerHTML = '';
			return;
		}
		const d = data;
		const T = c.horizon;
		const tOf = (k: number): number => k * d.dt;
		let peak = 0, at = 0;
		d.norms.forEach((v) => (peak = Math.max(peak, v)));
		// the first time the maximum is (nearly) reached: periodic examples repeat it
		at = tOf(d.norms.findIndex((v) => v >= peak * (1 - 1e-3)));
		const n = c.make().n;
		const upper = Math.E * n * d.kreiss;
		const top = Math.max(peak, Number.isFinite(upper) ? upper : peak) * 4;
		const minVal = Math.min(...d.norms.filter((v) => v > 0));
		const bottom = Math.max(1e-12, Math.min(0.5, minVal / 3));
		const yr: [number, number] = [10 ** Math.floor(Math.log10(bottom)), 10 ** Math.ceil(Math.log10(top))];
		const every = Math.log10(yr[1] / yr[0]) > 9 ? 2 : 1;
		const step = T >= 200 ? 50 : T >= 100 ? 20 : T >= 40 ? 10 : T >= 10 ? 2 : 1;
		const xt: number[] = [];
		for (let x = 0; x <= T + 1e-9; x += step) xt.push(x);
		const ch = chartAxes(svg, { l: 64, t: 28, w: W - 300, h: H - 76 }, [0, T], yr, {
			ylog: true,
			xticks: xt,
			yticks: powTicks(yr[0], yr[1], every),
			yfmt: pow10,
			xlabel: c.discrete ? 'k' : 't',
			ylabel: c.discrete ? '‖Aᵏ‖' : '‖e^(tA)‖',
		});
		const ts = Array.from({ length: 201 }, (_, i) => (T * i) / 200);
		if (c.discrete) {
			line(ch, ts.map((t) => [t, d.alpha ** t]), { stroke: C.gold, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
			line(ch, ts.map((t) => [t, 2 * d.omega ** t]), { stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
			if (Number.isFinite(d.kappa)) line(ch, ts.map((t) => [t, d.kappa * d.alpha ** t]), { stroke: C.violet, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' });
		} else {
			line(ch, ts.map((t) => [t, Math.exp(t * d.alpha)]), { stroke: C.gold, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
			line(ch, ts.map((t) => [t, Math.exp(t * d.omega)]), { stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
			if (Number.isFinite(d.kappa)) line(ch, ts.map((t) => [t, d.kappa * Math.exp(t * d.alpha)]), { stroke: C.violet, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' });
		}
		if (Number.isFinite(d.kreiss)) {
			line(ch, [[0, d.kreiss], [T, d.kreiss]], { stroke: C.red, 'stroke-width': 1.3, 'stroke-dasharray': '2 3' });
			line(ch, [[0, Math.E * n * d.kreiss], [T, Math.E * n * d.kreiss]], { stroke: C.red, 'stroke-width': 1.3, 'stroke-dasharray': '8 4' });
		}
		line(ch, d.norms.map((v, k) => [tOf(k), v]), { stroke: C.green, 'stroke-width': 2.4 });
		legend(svg, W - 222, 52, [
			[c.discrete ? '‖Aᵏ‖' : '‖e^(tA)‖', C.green],
			[c.discrete ? 'ρ(A)ᵏ' : 'e^(tα(A))', C.gold, '6 4'],
			[c.discrete ? '2μ(A)ᵏ' : 'e^(tω(A))', C.blue, '6 4'],
			[c.discrete ? 'κ(V)ρ(A)ᵏ' : 'κ(V)e^(tα(A))', C.violet, '3 3'],
			['K(A)', C.red, '2 3'],
			['e·n·K(A)', C.red, '8 4'],
		]);
		const rows: [string, string][] = [
			['n', String(n)],
			[c.discrete ? 'spectral radius ρ(A)' : 'spectral abscissa α(A)', num(d.alpha, 4)],
			[c.discrete ? 'numerical radius μ(A)' : 'numerical abscissa ω(A)', num(d.omega, 4)],
			['κ(V)', Number.isFinite(d.kappa) ? big(d.kappa) : '∞ (numerically)'],
			[`largest ${c.discrete ? '‖Aᵏ‖' : '‖e^(tA)‖'} on the chart`, `${sci(peak, 4)} at ${c.discrete ? 'k' : 't'} = ${num(at, c.discrete ? 0 : 2)}`],
			['Kreiss constant K(A)', Number.isFinite(d.kreiss) ? `${sci(d.kreiss, 4)} at z = ${num(d.kz[0], 4)}${Math.abs(d.kz[1]) < 1e-8 ? '' : ` ${d.kz[1] < 0 ? '−' : '+'} ${num(Math.abs(d.kz[1]), 4)}i`}` : '∞'],
			['upper bound e·n·K(A)', Number.isFinite(d.kreiss) ? sci(Math.E * n * d.kreiss, 3) : '∞'],
			['K(A) ≤ peak ≤ e·n·K(A)', Number.isFinite(d.kreiss) ? (d.kreiss <= peak * (1 + 1e-6) && peak <= Math.E * n * d.kreiss ? '<span class="cz-ok">✓</span>' : '<span class="cz-bad">✗</span>') : '—'],
			['computed in', `${(d.ms / 1000).toFixed(2)} s`],
		];
		table.innerHTML = `<p class="study-note">${c.note}.</p><table><tbody>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
	}

	select(fig.controls, 'matrix', CASES.map((c) => c.name), (i) => {
		ci = i;
		run();
	});
	draw();
	whenNear(fig.root, () => {
		worker = spawn();
		worker.onmessage = (e: MessageEvent<Reply>) => {
			if (e.data.type === 'transient' && e.data.id === id) {
				data = e.data;
				draw();
			}
		};
		run();
	});
}
