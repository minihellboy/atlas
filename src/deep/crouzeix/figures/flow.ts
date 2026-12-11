import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { slider } from '../../figure';
import { panel, studyFigure } from '../../study';
import { ttrdExpNorm, ttrdStep } from '../math';
import type { Job, Reply } from '../worker';
import { C, chartAxes, label, legend, line, num, pow10, powTicks, sci, spawn, svgIn, whenNear } from './common';

const RS = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40];

// Figure 5: the two-variable model of Trefethen, Trefethen, Reddy and Driscoll
// (1993), as in Trefethen–Embree eq. (21.1). Both eigenvalues are negative, yet a
// perturbation of size ~R^{-3} reaches the other attractors: the linear part
// amplifies by a factor ∝ R, and the energy-conserving nonlinear term rotates the
// amplified state onto the vortex direction, which is amplified again.
export function flowFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Stable eigenvalues, unstable flow: a two-variable model',
		`The model of Trefethen, Trefethen, Reddy and Driscoll (1993), in the form of Trefethen–Embree eq. (21.1): ${tex`\dot u = -u/R + v - \|(u,v)\|\,v`}, ${tex`\dot v = -2v/R + \|(u,v)\|\,u`}. The linear part ${tex`A = \left(\begin{smallmatrix}-1/R & 1\\ 0 & -2/R\end{smallmatrix}\right)`} has eigenvalues ${tex`-1/R`} and ${tex`-2/R`}, so the origin is a stable fixed point; the nonlinear term conserves ${tex`u^2 + v^2`}. Left: the size of a solution, integrated by fourth-order Runge–Kutta from an initial state of the chosen size in the most dangerous direction, against the purely linear solution. Right: the smallest initial size that does not return to the origin, found by bisection over 24 directions for each ${tex`R`} in a background worker, on log–log axes, with the peak ${tex`\max_t\|e^{tA}\|`} of the linear part. The threshold falls like a power of ${tex`R`}; the fitted exponent is printed.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'One initial state');
	const right = panel(grid, 'The threshold against R');
	const W = 480, H = 360;
	const svgL = svgIn(left, W, H, 'Size of a solution against time');
	const svgR = svgIn(right, W, H, 'Threshold amplitude against Reynolds number');
	const out = document.createElement('p');
	out.className = 'cz-status';
	fig.body.appendChild(out);

	let R = 10;
	let logA = -2;
	const thresholds = new Map<number, { amplitude: number; angle: number }>();
	let worker: Worker | null = null;
	let id = 0;

	const angleFor = (r: number): number => {
		const t = thresholds.get(r);
		if (t) return t.angle;
		// nearest computed R
		let best = Math.PI / 2, bd = Infinity;
		for (const [k, v] of thresholds) if (Math.abs(Math.log(k / r)) < bd) {
			bd = Math.abs(Math.log(k / r));
			best = v.angle;
		}
		return best;
	};

	function drawLeft(): void {
		svgL.replaceChildren();
		const a = 10 ** logA, phi = angleFor(R);
		const T = 12 * R + 40;
		const dt = Math.min(0.05, 0.02 * R);
		const s = [a * Math.cos(phi), a * Math.sin(phi)];
		const lin = [s[0], s[1]];
		const pts: [number, number][] = [[0, a]], lpts: [number, number][] = [[0, a]];
		let peakLin = a, escaped = false;
		for (let t = 0, k = 0; t < T; t += dt, k++) {
			ttrdStep(R, s, dt, true);
			ttrdStep(R, lin, dt, false);
			if (k % 4 === 0) {
				pts.push([t + dt, Math.hypot(s[0], s[1])]);
				lpts.push([t + dt, Math.hypot(lin[0], lin[1])]);
			}
			peakLin = Math.max(peakLin, Math.hypot(lin[0], lin[1]));
			if (Math.hypot(s[0], s[1]) > 0.3) escaped = true;
		}
		const ch = chartAxes(svgL, { l: 56, t: 26, w: W - 76, h: H - 70 }, [0, T], [1e-8, 10], {
			ylog: true,
			xticks: Array.from({ length: 5 }, (_, i) => Math.round((T * i) / 4)),
			yticks: powTicks(1e-8, 10, 2),
			yfmt: pow10,
			xlabel: 't',
			ylabel: '‖(u, v)‖',
		});
		line(ch, lpts, { stroke: C.blue, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
		line(ch, pts, { stroke: escaped ? C.red : C.green, 'stroke-width': 2.2 });
		legend(svgL, 74, 54, [
			['linear part only', C.blue, '6 4'],
			[escaped ? 'full model: leaves the origin' : 'full model: decays', escaped ? C.red : C.green],
		]);
		const thr = thresholds.get(R);
		out.innerHTML = `R = ${R}: eigenvalues −1/R = ${num(-1 / R, 4)} and −2/R = ${num(-2 / R, 4)}; the linear part amplifies this state ${num(peakLin / a, 2)}-fold (at most ${num(maxGain(R), 2)}). Start ${sci(a, 2)} at angle ${num(phi, 3)}: ${escaped ? '<span class="cz-bad">the solution leaves for a fixed point near (±2/R, ±1)</span>' : '<span class="cz-ok">the solution returns to the origin</span>'}.${thr ? ` Threshold at this R: ${sci(thr.amplitude, 3)}.` : ''}`;
	}

	const maxGain = (r: number): number => {
		let m = 1;
		for (let t = 0; t < 6 * r; t += r / 400) m = Math.max(m, ttrdExpNorm(r, t));
		return m;
	};

	function drawRight(): void {
		svgR.replaceChildren();
		const ch = chartAxes(svgR, { l: 56, t: 26, w: W - 76, h: H - 70 }, [2, 40], [1e-6, 100], {
			xlog: true,
			ylog: true,
			xticks: [2, 5, 10, 20, 40],
			yticks: powTicks(1e-6, 100, 2),
			yfmt: pow10,
			xlabel: 'R',
		});
		const gains = RS.map((r) => [r, maxGain(r)] as [number, number]);
		line(ch, gains, { stroke: C.blue, 'stroke-width': 1.6 });
		for (const [r, g] of gains) el('circle', { cx: ch.X(r), cy: ch.Y(g), r: 2.5, fill: C.blue }, ch.g);
		const pts = RS.filter((r) => thresholds.has(r)).map((r) => [r, thresholds.get(r)!.amplitude] as [number, number]);
		line(ch, pts, { stroke: C.gold, 'stroke-width': 1.8 });
		for (const [r, a] of pts) el('circle', { cx: ch.X(r), cy: ch.Y(a), r: 3.2, fill: C.gold }, ch.g);
		// least-squares slope over R ≥ 8
		const fit = pts.filter(([r]) => r >= 8);
		let slope = NaN;
		if (fit.length >= 3) {
			const xs = fit.map(([r]) => Math.log(r)), ys = fit.map(([, a]) => Math.log(a));
			const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ys.reduce((s, v) => s + v, 0) / ys.length;
			slope = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0) / xs.reduce((s, v) => s + (v - mx) ** 2, 0);
			const c0 = my - slope * mx;
			line(ch, [[6, Math.exp(c0 + slope * Math.log(6))], [40, Math.exp(c0 + slope * Math.log(40))]], { stroke: C.gold, 'stroke-width': 1, 'stroke-dasharray': '4 4' });
		}
		// the current R
		el('line', { x1: ch.X(R), x2: ch.X(R), y1: ch.box.t, y2: ch.box.t + ch.box.h, stroke: '#e4e4ee', 'stroke-opacity': 0.35, 'stroke-dasharray': '3 4' }, ch.g);
		legend(svgR, 74, H - 100, [
			['max_t ‖e^(tA)‖ of the linear part', C.blue],
			[`threshold amplitude${Number.isFinite(slope) ? `, slope ${num(slope, 2)} for R ≥ 8` : ''}`, C.gold],
		]);
		if (pts.length < RS.length) label(svgR, ch.box.l + ch.box.w - 4, ch.box.t + ch.box.h - 8, `bisection: ${pts.length} of ${RS.length} values of R`, 11, C.muted, { 'text-anchor': 'end' });
	}

	slider(fig.controls, 'R', { min: 0, max: RS.length - 1, step: 1, value: RS.indexOf(R), format: (v) => String(RS[v]) }, (v) => {
		R = RS[v];
		drawLeft();
		drawRight();
	});
	slider(fig.controls, 'initial size', { min: -6, max: -0.5, step: 0.05, value: logA, format: (v) => sci(10 ** v, 1) }, (v) => {
		logA = v;
		drawLeft();
	});
	drawLeft();
	drawRight();
	whenNear(fig.root, () => {
		worker = spawn();
		id++;
		worker.onmessage = (e: MessageEvent<Reply>) => {
			const r = e.data;
			if (r.type === 'ttrd' && r.id === id) {
				thresholds.set(r.R, { amplitude: r.amplitude, angle: r.angle });
				drawRight();
				if (r.R === R) drawLeft();
			}
		};
		const job: Job = { type: 'ttrd', id, Rs: RS, dirs: 24 };
		worker.postMessage(job);
	});
}
