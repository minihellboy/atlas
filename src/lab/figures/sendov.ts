import { el, text } from '../../overview/thumbs/svg';
import { button, readout, slider, wideHost } from '../../deep/figure';
import { ink, studyFigure } from '../../deep/study';
import { CriticalSolver, makePreset, mulberry32, sendovDistances, type PresetName } from '../../scenes/sendov/poly';

const W = 1100, H = 450;

// The largest distance from a root to its nearest critical point, for one set of roots in the disc
export function sendovMax(roots: Float64Array, n: number, solver = new CriticalSolver()): number {
	return sendovDistances(roots, n, solver.solve(roots, n)).max;
}

// Figure 1: many random polynomials. The worst distance never exceeds 1.
export function histogramFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 1',
		'Ten thousand polynomials, none above 1',
		`For each polynomial with roots in the unit disc, find its critical points and take the <b>worst</b> root: the one farthest from every critical point. Sendov's statement is that this distance is at most 1. The histogram collects it over thousands of polynomials of the chosen degree, with roots drawn from the chosen family. Random roots give distances well below 1, because a typical root has others nearby and a critical point between them. The families that come close put roots on the boundary and spread them evenly, like the roots of unity, where the distance is exactly 1. The proof has to handle a root on the boundary with all the others conspiring against it.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Histogram of the worst root to critical point distance' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let n = 6, seed = 1;
	const FAMILIES: PresetName[] = ['random', 'clustered', 'boundary root', 'two clusters', 'near-extremal'];
	const COLORS = [ink.blue, ink.green, ink.gold, '#b48cf2', ink.red];

	function draw(): void {
		g.replaceChildren();
		const X0 = 80, X1 = 800, Y0 = 380, HH = 300, BINS = 60, TRIALS = 2000;
		el('rect', { x: X0, y: Y0 - HH, width: X1 - X0, height: HH, fill: '#12121a', stroke: '#2c2c38' }, g);
		const solver = new CriticalSolver();
		let overall = 0, total = 0;
		const maxima: number[] = [];
		const hists = FAMILIES.map((family, f) => {
			const rand = mulberry32(seed * 1000 + f * 17 + n);
			const h = new Array<number>(BINS).fill(0);
			let best = 0;
			for (let k = 0; k < TRIALS; k++) {
				const dmax = sendovMax(makePreset(family, n, rand), n, solver);
				if (!Number.isFinite(dmax)) continue;
				best = Math.max(best, dmax);
				h[Math.min(BINS - 1, Math.floor((dmax / 1.05) * BINS))]++;
				total++;
			}
			maxima.push(best);
			overall = Math.max(overall, best);
			return h;
		});
		const top = Math.max(...hists.flat());
		hists.forEach((h, f) => {
			let d = `M${X0},${Y0}`;
			h.forEach((v, i) => {
				const x = X0 + ((X1 - X0) * i) / BINS, y = Y0 - (HH * 0.95 * v) / top;
				d += `L${x.toFixed(1)},${y.toFixed(1)}L${(x + (X1 - X0) / BINS).toFixed(1)},${y.toFixed(1)}`;
			});
			el('path', { d: `${d}L${X1},${Y0}`, fill: COLORS[f], 'fill-opacity': 0.14, stroke: COLORS[f], 'stroke-width': 1.6 }, g);
		});
		const xOne = X0 + (X1 - X0) / 1.05;
		el('line', { x1: xOne, y1: Y0, x2: xOne, y2: Y0 - HH, stroke: '#e4e4ee', 'stroke-width': 2, 'stroke-dasharray': '6 5' }, g);
		text(g, xOne - 6, Y0 - HH + 18, 'the bound: 1', { 'font-size': 13, 'text-anchor': 'end', fill: '#e4e4ee' });
		for (const v of [0, 0.25, 0.5, 0.75, 1]) text(g, X0 + ((X1 - X0) * v) / 1.05, Y0 + 20, v.toFixed(2), { 'font-size': 12, 'text-anchor': 'middle' });
		text(g, (X0 + X1) / 2, Y0 + 44, 'largest distance from a root to its nearest critical point', { 'font-size': 13, 'text-anchor': 'middle' });
		FAMILIES.forEach((family, f) => text(g, 830, 90 + f * 44, `■ ${family}`, { 'font-size': 14, fill: COLORS[f] }) && text(g, 848, 108 + f * 44, `largest seen ${maxima[f].toFixed(4)}`, { 'font-size': 12 }));
		out.textContent = `${overall <= 1 + 1e-7 ? '✓' : '✗'} degree ${n}: ${total.toLocaleString('en')} polynomials, largest distance ${overall.toFixed(6)} ≤ 1   ·   for the roots of unity it is exactly 1`;
	}
	slider(fig.controls, 'degree n', { min: 3, max: 10, step: 1, value: n }, (v) => {
		n = v;
		draw();
	});
	button(fig.controls, 'New sample', () => {
		seed += 1;
		draw();
	});
	draw();
}
