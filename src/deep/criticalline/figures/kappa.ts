import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, readout, slider } from '../../figure';
import { ink, panel, select, studyFigure } from '../../study';
import { buildP, buildQ, c1, kappaFrom, pval, type Optimum } from '../kappa';
import { axes, curve, dot, hline, legend, svgIn, vline, whenNear, work } from '../plot';

// Figure 8: the mean-value calculator. Conrey's main term (BCY (3.2)) for the
// single-piece mollifier, κ ≥ 1 − (1/R) log c(P, Q, R, θ), with every parameter
// on a slider, an optimiser, and the optimum as a function of θ computed in a worker.

interface State {
	theta: number;
	R: number;
	a: number[]; // P(x) = x + Σ a_k x(1−x)^k
	q: number[]; // Q(x) = (1 − Σq) + Σ q_k (1−2x)^{2k−1}
}

const PRESETS: { label: string; s: State; note: string }[] = [
	{ label: 'Levinson 1974: P = x, Q = 1 − x, θ = ½', s: { theta: 0.5, R: 1.3, a: [0, 0, 0], q: [0.5, 0, 0, 0] }, note: 'Young: c = 2.35…, κ ≥ 0.34… (arXiv:1002.4403, after (1.3)); Feng’s survey quotes 0.3420 for Levinson 1974.' },
	{ label: 'Q = 1 − x, best P, θ = ½', s: { theta: 0.5, R: 1.2928, a: [-0.24056, 0.13522, -0.01105], q: [0.5, 0, 0, 0] }, note: 'Conrey’s κ* ≥ 0.3485 with Levinson’s V and a general P (as quoted by Feng).' },
	{ label: 'best P, Q, θ = ½', s: { theta: 0.5, R: 1.47606, a: [-0.27812, 0.15908, -0.01481], q: [0.67008, -0.25382, 0.1262, -0.03097] }, note: 'Conrey 1983: κ > 0.3658 (PRZZ quote 0.36581).' },
	{ label: 'best P, Q, θ = 4/7', s: { theta: 4 / 7, R: 1.29158, a: [-0.31424, 0.18272, -0.01896], q: [0.62271, -0.17278, 0.07358, -0.01618] }, note: 'Conrey 1989: κ ≥ 0.4088.' },
	{ label: 'best P, linear Q, θ = 4/7', s: { theta: 4 / 7, R: 1.13169, a: [-0.34234, 0.2016, -0.02253], q: [0.514, 0, 0, 0] }, note: 'Conrey 1989: κ* ≥ 0.4013 (simple zeros: Q linear).' },
	{ label: 'θ = 1 (not admissible)', s: { theta: 1, R: 0.79937, a: [-0.51422, 0.32639, -0.05145], q: [0.50348, -0.04297, 0.00898, -0.00115] }, note: 'No mean-value theorem is known at this length. If the same formula held, a single piece would give 0.588.' },
];

const PUBLISHED: [string, number, string][] = [
	['Levinson 1974', 0.342, '½'],
	['Conrey 1983', 0.3658, '½'],
	['Conrey 1989', 0.4088, '4/7'],
	['BCY 2011 (two pieces)', 0.4105, '4/7, ½'],
	['Feng 2012 (pieces to K = 3)', 0.4128, '4/7, ½'],
	['PRZZ 2020 (Feng’s pieces at 4/7)', 0.417293, '4/7'],
];

export function kappaFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 8',
		'The mean-value calculator: why the length θ is the lever',
		`Conrey's main term for the mollified mean square, as quoted in Bui–Conrey–Young (3.2): ${tex`c(P,Q,R,\theta) = 1 + \frac1\theta\int_0^1\!\!\int_0^1 e^{2Rv}\big(Q(v)P'(u) + \theta Q'(v)P(u) + \theta R\,Q(v)P(u)\big)^2\,du\,dv`}, and the resulting bound ${tex`\kappa \ge 1 - \frac1R\log c`}. Here ${tex`P(x) = x + \sum a_k x(1-x)^k`} (so ${tex`P(0) = 0`}, ${tex`P(1) = 1`}) and ${tex`Q(x) = q_0 + \sum q_k (1 - 2x)^k`} over odd ${tex`k \le 7`} with ${tex`Q(0) = 1`}, which makes ${tex`Q(x) + Q(1-x)`} constant as the method requires; a linear ${tex`Q`} gives simple zeros. The integral is evaluated by 40-point Gauss–Legendre quadrature, exact to rounding for these integrands. <b>Optimise</b> runs Nelder–Mead on ${tex`R`}, ${tex`a_k`} and ${tex`q_k`}. Left: the best ${tex`\kappa`} for each ${tex`\theta`} (computed in a worker; gold with ${tex`Q`} of degree 7, green with ${tex`Q`} linear), the published records as ticks on the right edge, and the current choice as a white dot. Only ${tex`\theta < 4/7`} is proved admissible (dashed lines at ½ and 4/7); beyond that the curve shows what a longer mollifier would give if its mean value obeyed the same formula. The records after 1989 use mollifiers with more than one piece, whose main terms are not this formula; their values are quoted, not recomputed.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid cl-wide-left';
	fig.body.appendChild(grid);
	const left = panel(grid, 'Best κ from Conrey’s formula, by mollifier length θ');
	const right = panel(grid, 'Current choice');
	const narrow = host.clientWidth < 640;
	const KW = narrow ? 400 : 560, KH = narrow ? 340 : 400;
	const svg = svgIn(left, KW, KH, 'Optimal kappa against theta');
	const svgPQ = svgIn(right, 380, 200, 'The polynomials P and Q');
	const info = document.createElement('div');
	info.className = 'cl-kappa-info';
	right.appendChild(info);
	const out = readout(fig.controls);
	let st: State = structuredClone(PRESETS[3].s);
	let note = PRESETS[3].note;
	let curveQ: { theta: number; kappa: number }[] = [];
	let curveLin: { theta: number; kappa: number }[] = [];

	const P = () => buildP(st.a);
	const Q = () => buildQ(st.q);

	const drawLeft = (k: number): void => {
		svg.replaceChildren();
		const a = axes(svg, { l: 46, t: 14, w: KW - 70, h: KH - 60 }, [0.2, 1], [0, 0.7], {
			xticks: narrow ? [0.2, 0.5, 4 / 7, 0.8, 1] : [0.2, 0.4, 0.5, 4 / 7, 0.8, 1],
			yticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7],
			xfmt: (v) => (Math.abs(v - 4 / 7) < 1e-9 ? '4/7' : String(v)),
			yfmt: (v) => v.toFixed(1),
			xlabel: 'θ',
		});
		for (const t of [0.5, 4 / 7]) vline(a, t, { stroke: ink.muted, 'stroke-dasharray': '4 4' });
		el('rect', { x: a.X(4 / 7), y: a.box.t, width: a.X(1) - a.X(4 / 7), height: a.box.h, fill: '#fff', 'fill-opacity': 0.03 }, a.g);
		text(a.g, a.X(0.8), a.Y(0.03), 'not proved admissible', { 'font-size': 11, fill: ink.muted, 'text-anchor': 'middle' });
		for (const [, v] of PUBLISHED) el('line', { x1: a.X(1) - 8, x2: a.X(1), y1: a.Y(v), y2: a.Y(v), stroke: ink.blue, 'stroke-width': 2 }, a.g);
		hline(a, 2 / 3, { stroke: ink.gold, 'stroke-dasharray': '2 4', 'stroke-opacity': 0.7 });
		text(a.g, a.X(1) - 4, a.Y(2 / 3) - 5, '⅔: 2026, by another route', { 'font-size': 11, fill: ink.gold, 'text-anchor': 'end' });
		const path = (c: { theta: number; kappa: number }[], color: string) => {
			if (!c.length) return;
			let d = '';
			c.forEach((p, i) => (d += `${i ? 'L' : 'M'}${a.X(p.theta).toFixed(1)},${a.Y(Math.max(0, p.kappa)).toFixed(1)}`));
			el('path', { d, fill: 'none', stroke: color, 'stroke-width': 2 }, a.g);
		};
		path(curveQ, ink.gold);
		path(curveLin, ink.green);
		if (!curveQ.length) text(a.g, a.X(0.6), a.Y(0.35), 'optimising over θ in a worker…', { 'font-size': 12, fill: ink.muted, 'text-anchor': 'middle' });
		dot(a, st.theta, Math.max(0, k), 5, '#fff', { stroke: '#0b0b0f', 'stroke-width': 1.5 });
		legend(svg, a.X(0.58), a.Y(0.25), [['κ, Q of degree 7', ink.gold], ['κ*, Q linear', ink.green], ['published records', ink.blue]], 11);
	};

	const drawRight = (c: number, k: number): void => {
		svgPQ.replaceChildren();
		const a = axes(svgPQ, { l: 36, t: 12, w: 330, h: 160 }, [0, 1], [-0.2, 1.2], { xticks: [0, 0.5, 1], yticks: [0, 0.5, 1], xlabel: 'x' });
		const p = P(), q = Q();
		curve(a, (x) => pval(p, x), 0, 1, { stroke: ink.gold, 'stroke-width': 2 });
		curve(a, (x) => pval(q, x), 0, 1, { stroke: ink.blue, 'stroke-width': 2 });
		legend(svgPQ, 250, 30, [['P(x)', ink.gold], ['Q(x)', ink.blue]], 11);
		const fmt = (arr: number[]) => arr.map((v) => v.toFixed(4)).join(', ');
		info.innerHTML = `<table class="cl-table"><tr><th>θ</th><td>${st.theta.toFixed(4)}</td></tr><tr><th>R</th><td>${st.R.toFixed(4)}</td></tr><tr><th>a₁, a₂, a₃</th><td>${fmt(st.a)}</td></tr><tr><th>q₁, q₃, q₅, q₇</th><td>${fmt(st.q)}</td></tr><tr><th>c(P, Q, R, θ)</th><td>${c.toFixed(6)}</td></tr><tr><th>κ ≥</th><td><b>${k.toFixed(6)}</b></td></tr></table><p class="study-note">${note}</p><table class="cl-table cl-pub"><tr><th>published</th><th>κ</th><th>θ</th></tr>${PUBLISHED.map(([w, v, t]) => `<tr><td>${w}</td><td>${v}</td><td>${t}</td></tr>`).join('')}</table>`;
	};

	const sliders: HTMLInputElement[] = [];
	const syncSliders = (): void => {
		const vals = [st.theta, st.R, ...st.a, ...st.q];
		sliders.forEach((s, i) => {
			s.value = String(vals[i]);
			s.dispatchEvent(new Event('sync'));
			const o = s.parentElement!.querySelector('output');
			if (o) o.textContent = vals[i].toFixed(i === 0 ? 3 : 3);
		});
	};
	const draw = (): void => {
		const c = c1({ P: P(), Q: Q(), R: st.R, theta: st.theta });
		const k = kappaFrom(c, st.R);
		drawLeft(k);
		drawRight(c, k);
		out.innerHTML = `κ ≥ 1 − log(${c.toFixed(5)})/${st.R.toFixed(4)} = <b>${k.toFixed(6)}</b> at θ = ${st.theta.toFixed(4)}.`;
	};
	const sel = select(fig.controls, 'Preset', PRESETS.map((p) => p.label), (i) => {
		st = structuredClone(PRESETS[i].s);
		note = PRESETS[i].note;
		syncSliders();
		draw();
	});
	sel.selectedIndex = 3;
	button(fig.controls, 'Optimise', async () => {
		const lin = st.q.slice(1).every((v) => v === 0);
		out.textContent = 'optimising in a worker…';
		const o = await work<Optimum>({ type: 'optimise', theta: st.theta, pTerms: 3, qTerms: lin ? 1 : 4, start: { R: st.R, a: st.a, q: lin ? [st.q[0]] : st.q }, iters: 3000 });
		st = { theta: st.theta, R: o.R, a: o.a, q: lin ? [o.q[0], 0, 0, 0] : o.q };
		note = `Optimised at this θ with ${lin ? 'linear Q (simple zeros)' : 'Q of degree 7'}.`;
		syncSliders();
		draw();
	});
	const add = (label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void): void => {
		sliders.push(slider(fig.controls, label, { min, max, step, value: get(), format: (v) => v.toFixed(3) }, (v) => {
			set(v);
			note = 'Edited by hand.';
			draw();
		}));
	};
	add('θ', 0.2, 1, 0.001, () => st.theta, (v) => (st.theta = v));
	add('R', 0.2, 3, 0.001, () => st.R, (v) => (st.R = v));
	for (let i = 0; i < 3; i++) add(`a${'₁₂₃'[i]}`, -1, 1, 0.001, () => st.a[i], (v) => (st.a[i] = v));
	for (let i = 0; i < 4; i++) add(`q${'₁₃₅₇'[i]}`, -1, 1, 0.001, () => st.q[i], (v) => (st.q[i] = v));
	fig.controls.appendChild(out);
	draw();
	whenNear(host, async () => {
		const thetas = Array.from({ length: 17 }, (_, i) => 0.2 + 0.05 * i);
		const [a, b] = await Promise.all([
			work<{ curve: { theta: number; kappa: number }[] }>({ type: 'kappacurve', thetas, pTerms: 3, qTerms: 4 }),
			work<{ curve: { theta: number; kappa: number }[] }>({ type: 'kappacurve', thetas, pTerms: 3, qTerms: 1 }),
		]);
		curveQ = a.curve;
		curveLin = b.curve;
		draw();
	});
}
