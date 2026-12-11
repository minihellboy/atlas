import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { figure, readout, slider } from '../../figure';
import { LANFORD_RADIUS, lanfordSum, lanfordTerm, yuleProbability } from '../math';
import { axes, C, curve, dot, fmt, gridIn, legend, panelIn, polyline, svgIn } from '../plot';

const KMAX = 16;

// Figure 6: Lanford's bound C(s+k−1, k)(2νt)^k on the k-th Duhamel term,
// against the probabilities of the same trees in the branching process
export function lanfordFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Lanford’s series and its radius',
		`A model in which every disk collides at the same rate ${tex`\nu`}, so the mean free time is ${tex`\tau = 1/\nu`}. The ${tex`k`}-th term of the Duhamel expansion of an ${tex`s`}-particle marginal adds ${tex`k`} disks; bounding each gain and loss operator by its size gives ${tex`\binom{s+k-1}{k}(2\nu t)^k`} (gold). The same trees, weighted by their actual probabilities in the branching process where each disk present recruits a new one at rate ${tex`\nu`}, have ${tex`p_k = \binom{s+k-1}{k} e^{-s\nu t}(1 - e^{-\nu t})^k`} (blue). <b>Left</b>: the terms for ${tex`k = 0, \dots, ${KMAX - 1}`} on a log scale at the chosen time. <b>Right</b>: the sum of each series as a function of ${tex`t`}: the bound is ${tex`(1 - 2\nu t)^{-s}`} and blows up at ${tex`t = \tau/2`}; the probabilities sum to 1 at every time. The radius comes from counting the ${tex`\binom{s+k-1}{k}`} trees and ignoring the cancellation between gain and loss, not from anything the gas does at ${tex`t = \tau/2`}. For hard spheres the rate grows with speed and the analogous bound is worse; Gallagher, Saint-Raymond and Texier state their time of validity as a fraction of the mean time to a first collision.`,
	);
	const grid = gridIn(fig.body, 'h6-two');
	const pL = panelIn(grid, 'Terms of the series');
	const pR = panelIn(grid, 'Sum of the series');
	const svgL = svgIn(pL, 420, 300, 'Lanford bound terms and tree probabilities');
	const svgR = svgIn(pR, 420, 300, 'Sum of the bound against time');
	let t = 0.4;
	let s = 1;
	slider(fig.controls, 'time t', { min: 0, max: 1.5, step: 0.01, value: t, format: (v) => `${v.toFixed(2)} τ` }, (v) => {
		t = v;
		draw();
	});
	slider(fig.controls, 'disks at the root s', { min: 1, max: 4, step: 1, value: s }, (v) => {
		s = v;
		draw();
	});
	const out = readout(fig.controls);

	function draw(): void {
		svgL.replaceChildren();
		svgR.replaceChildren();
		const box = { l: 54, t: 34, w: 346, h: 220 };
		const a = axes(svgL, box, [-0.6, KMAX - 0.4], [1e-6, 1e6], {
			ylog: true,
			xticks: [0, 3, 6, 9, 12, 15],
			yticks: [1e-6, 1e-3, 1, 1e3, 1e6],
			yfmt: (v) => fmt(v),
			xlabel: 'k = disks added',
			ylabel: 'term',
		});
		const bw = (a.X(1) - a.X(0)) * 0.36;
		const base = a.Y(1e-6);
		for (let k = 0; k < KMAX; k++) {
			const L = lanfordTerm(s, k, 2 * t), P = yuleProbability(s, k, t);
			const yl = Math.max(a.Y(1e6), a.Y(Math.max(L, 1e-7)));
			const yp = a.Y(Math.max(P, 1e-7));
			if (L > 0) el('rect', { x: a.X(k) - bw, y: yl, width: bw, height: Math.max(0, base - yl), fill: C.gold, opacity: 0.85 }, a.g);
			if (P > 0) el('rect', { x: a.X(k), y: yp, width: bw, height: Math.max(0, base - yp), fill: C.blue, opacity: 0.85 }, a.g);
		}
		polyline(a, [[-0.6, 1], [KMAX - 0.4, 1]], { stroke: C.muted, 'stroke-dasharray': '3 3' });
		legend(svgL, 250, 50, [['Lanford bound', C.gold], ['tree probability', C.blue]]);

		const b = axes(svgR, box, [0, 1.5], [0, 8], {
			xticks: [0, 0.5, 1, 1.5],
			yticks: [0, 2, 4, 6, 8],
			xfmt: (v) => `${v}τ`,
			xlabel: 'time t',
			ylabel: 'sum over k',
		});
		curve(b, (x) => lanfordSum(s, 2 * x), 0, LANFORD_RADIUS - 1e-4, { stroke: C.gold, 'stroke-width': 2 }, false, 300);
		polyline(b, [[0, 1], [1.5, 1]], { stroke: C.blue, 'stroke-width': 2 });
		polyline(b, [[LANFORD_RADIUS, 0], [LANFORD_RADIUS, 8]], { stroke: C.red, 'stroke-dasharray': '5 4' });
		dot(b, t, 1, 4.5, C.blue);
		const Ls = lanfordSum(s, 2 * t);
		if (Number.isFinite(Ls) && Ls < 8) dot(b, t, Ls, 4.5, C.gold);
		legend(svgR, 230, 50, [['bound 1/(1 − 2t/τ)ˢ', C.gold], ['Σ p_k = 1', C.blue], ['radius τ/2', C.red, '5 4']]);
		let exact = 0;
		for (let k = 0; k < 400; k++) exact += yuleProbability(s, k, t);
		out.textContent = `bound: ${Number.isFinite(Ls) ? Ls.toFixed(3) : 'diverges'} · Σ p_k (k < 400) = ${exact.toFixed(6)} · mean number of disks s·exp(t/τ) = ${(s * Math.exp(t)).toFixed(2)}`;
	}

	draw();
}
