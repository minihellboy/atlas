import { el } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, slider } from '../../figure';
import { panel, select, studyFigure } from '../../study';
import { choiCrouzeix, crouzeixPalencia, eigHermitian, eigs, fromRoots, gauss, jordan, mulberry32, numericalRadius, polyRoots, randomGaussian, type CMat, type CPReport, type Poly } from '../math';
import { axesCross, C, chartAxes, drawEigs, label, legend, line, num, planeView, sci, svgIn, TE_17_7, whenNear } from './common';

export interface PairPreset {
	name: string;
	a: () => CMat;
	p: () => Poly;
	note: string;
}

const poly = (re: number[], im: number[]): Poly => ({ re: Float64Array.from(re), im: Float64Array.from(im) });

// Found by a Nelder–Mead search (maximise ‖f(A)‖ subject to m₁ ≤ −0.03, δ = 0.05·μ(A));
// m₁ stays negative, near −0.03, for δ/μ from 0.01 to 0.1 and under boundary refinement
export const NEG = (): CMat => ({
	n: 3,
	re: Float64Array.from([-0.226, -0.262, 0.313, 0.039, 0.898, 0.059, -0.661, 0.305, -0.309]),
	im: Float64Array.from([-0.591, 0.755, 0.425, -0.241, 0.71, -0.606, -0.993, -0.008, 0.468]),
});

export const PAIRS: PairPreset[] = [
	{ name: 'Jordan J₂, p(z) = z', a: () => jordan(2), p: () => poly([0, 1], [0, 0]), note: 'W(J₂) is the disc of radius 1/2; ‖J₂‖ = 1 = 2·max |z| on it' },
	{ name: 'Choi–Crouzeix Ξ₃, p(z) = z²', a: () => choiCrouzeix(3), p: () => poly([0, 0, 1], [0, 0, 0]), note: 'W(Ξ₃) is the unit disc and ‖Ξ₃²‖ = 2' },
	{ name: 'Trefethen–Embree (17.7), quadratic', a: TE_17_7, p: () => fromRoots([-1, 0.5], [0.5, -1]), note: 'p has roots −1 + 0.5i and 0.5 − i' },
	{ name: 'A 3 × 3 pair with m₁ < 0', a: NEG, p: () => poly([-1.107, 1.675, 1], [-0.358, 0.016, 0]), note: 'a pair found by a numerical search for which the quantity m₁ of Figure 8 is negative while ‖f(A)‖ > 1' },
	{ name: 'Random 3 × 3 pair', a: () => randomGaussian(3, mulberry32(11)), p: () => fromRoots([0.3, -0.4], [0.2, 0.1]), note: 'press New random pair for another' },
];

const relDelta = (s: number): number => 10 ** s;

// Figure 7: the Crouzeix–Palencia argument, executed. On the boundary of
// Ω = W(A) + δD: the double-layer density μ(σ, A) (positive, total mass 2I), the
// function g = C(conj f) (bounded by 1 on Ω), the operator f(A) + g(A)* (norm ≤ 2),
// and the Ransford–Schwenninger inequality that turns these into 1 + √2.
export function cpFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'The Crouzeix–Palencia argument, computed on the boundary',
		`Left: ${tex`\Omega_\delta = W(A) + \delta\,\mathbb D`}, a convex domain slightly larger than ${tex`W(A)`}, with the eigenvalues; ${tex`f = p/\max_{\partial\Omega}|p|`}, so ${tex`\|f\|_\Omega = 1`}. Its boundary is sampled finely (hundreds to a thousand points) and every integral below is a quadrature over those points. Middle: the values ${tex`f(\partial\Omega)`} (gold) and ${tex`g(\partial\Omega)`} (green), where ${tex`g`} is the Cauchy transform of ${tex`\bar f`}. Crouzeix and Palencia's Lemma 1 says ${tex`|g| \le 1`}: the green curve stays inside the unit circle, and for the extremal pairs it collapses to the centre. Right: the smallest and largest eigenvalue of the double-layer density ${tex`\mu(\sigma, A)`} along the boundary. Both are ${tex`\ge 0`} because ${tex`W(A) \subset \Omega`}, and ${tex`\int \mu\,|d\sigma| = 2I`}. The table below checks the chain ${tex`\|f(A) + g(A)^*\| \le 2`}, then ${tex`\|f(A)\|^4 \le \|f(A)+g(A)^*\|\,\|f(A)\|^3 + \|(fgf)(A)\|\,\|f(A)\|`}, which forces ${tex`\|f(A)\| \le 1 + \sqrt 2`}. The slider sets ${tex`\delta`} relative to the numerical radius; as ${tex`\delta \to 0`} the bounds pass to ${tex`W(A)`} itself.`,
	);
	const grid = document.createElement('div');
	grid.className = 'cz-grid even';
	grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(260px, 1fr))';
	fig.body.appendChild(grid);
	const p1 = panel(grid, 'Ω and the spectrum');
	const p2 = panel(grid, 'f and g on ∂Ω');
	const p3 = panel(grid, 'eigenvalues of μ(σ, A) along ∂Ω');
	const S = 320;
	const svg1 = svgIn(p1, S, S, 'Domain and eigenvalues');
	const svg2 = svgIn(p2, S, S + 44, 'Images of the boundary under f and g');
	const svg3 = svgIn(p3, S, S, 'Eigenvalues of the double layer density along the boundary');
	const table = document.createElement('div');
	table.className = 'cz-table';
	fig.body.appendChild(table);

	let pi = 0;
	let A = PAIRS[0].a();
	let P = PAIRS[0].p();
	let s = -1.6;
	let rep: CPReport | null = null;
	let delta = 0;
	const rand = mulberry32(99);

	function compute(): void {
		const scale = Math.max(numericalRadius(A, 120), 0.2);
		delta = relDelta(s) * scale;
		rep = crouzeixPalencia(A, P, delta, 2, 0.015 * scale);
		draw();
	}

	function draw(): void {
		if (!rep) return;
		const r = rep;
		// left: Ω
		svg1.replaceChildren();
		const cont = r.contour;
		const xs = cont.x.length;
		let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
		for (let k = 0; k < cont.x.length; k++) {
			x0 = Math.min(x0, cont.x[k]);
			x1 = Math.max(x1, cont.x[k]);
			y0 = Math.min(y0, cont.y[k]);
			y1 = Math.max(y1, cont.y[k]);
		}
		const half = Math.max(x1 - x0, y1 - y0) * 0.58;
		const v = planeView(svg1, { l: 30, t: 6, w: 284, h: 284 }, [(x0 + x1) / 2, (y0 + y1) / 2], half);
		axesCross(v, false);
		let d = '';
		for (let k = 0; k < cont.x.length; k++) d += `${k ? 'L' : 'M'}${v.X(cont.x[k]).toFixed(1)},${v.Y(cont.y[k]).toFixed(1)}`;
		el('path', { d: d + 'Z', fill: 'rgba(111,179,242,0.08)', stroke: C.blue, 'stroke-width': 1.6 }, v.g);
		const ev = eigs(A);
		drawEigs(v, ev.re, ev.im, 3.6);
		const roots = rootsOf(P);
		for (let k = 0; k < roots.re.length; k++) {
			const x = v.X(roots.re[k]), y = v.Y(roots.im[k]);
			if (x > 30 && x < 314 && y > 6 && y < 290) el('path', { d: `M${x - 4},${y - 4}l8,8m0,-8l-8,8`, stroke: C.red, 'stroke-width': 1.6 }, v.g);
		}
		label(svg1, 30, S - 12, `${xs} boundary points; × roots of p`, 11, C.muted);
		// middle: values
		svg2.replaceChildren();
		const w = planeView(svg2, { l: 18, t: 50, w: 296, h: 296 }, [0, 0], 1.12);
		el('circle', { cx: w.X(0), cy: w.Y(0), r: w.X(1) - w.X(0), fill: 'none', stroke: C.muted, 'stroke-dasharray': '4 4' }, w.g);
		const path = (re: Float64Array, im: Float64Array): string => {
			let dd = '';
			for (let k = 0; k < re.length; k++) dd += `${k ? 'L' : 'M'}${w.X(re[k]).toFixed(1)},${w.Y(im[k]).toFixed(1)}`;
			return dd + 'Z';
		};
		el('path', { d: path(r.fBoundary.fr, r.fBoundary.fi), fill: 'none', stroke: C.gold, 'stroke-width': 1.6 }, w.g);
		el('path', { d: path(r.gBoundary.gr, r.gBoundary.gi), fill: 'none', stroke: C.green, 'stroke-width': 2 }, w.g);
		el('circle', { cx: w.X(0), cy: w.Y(0), r: 2, fill: C.muted }, w.g);
		legend(svg2, 22, 14, [['f(∂Ω)', C.gold], ['|z| = 1', C.muted, '4 4']], 11);
		legend(svg2, 170, 14, [['g(∂Ω), g = C(f̄)', C.green]], 11);
		// right: eigenvalues of μ along the boundary
		svg3.replaceChildren();
		const lo: [number, number][] = [], hi: [number, number][] = [];
		let s0 = 0, top = 0;
		for (let j = 0; j < cont.x.length; j++) {
			const { values } = eigHermitian(r.mu[j]);
			lo.push([s0, values[0]]);
			hi.push([s0, values[values.length - 1]]);
			top = Math.max(top, values[values.length - 1]);
			s0 += cont.w[j];
		}
		const yTop = top * 1.1;
		const ch = chartAxes(svg3, { l: 46, t: 22, w: S - 60, h: S - 64 }, [0, s0], [-0.08 * yTop, yTop], {
			xticks: [0, s0 / 2, s0],
			yticks: [0, yTop / 2, yTop].map((x) => Number(x.toPrecision(2))),
			xfmt: (x) => num(x, 2),
			xlabel: 'arc length',
		});
		line(ch, [[0, 0], [s0, 0]], { stroke: C.muted, 'stroke-dasharray': '3 3' });
		line(ch, hi, { stroke: C.violet, 'stroke-width': 1.6 });
		line(ch, lo, { stroke: C.green, 'stroke-width': 1.8 });
		legend(svg3, 56, 40, [
			['λ_max μ(σ, A)', C.violet],
			['λ_min μ(σ, A)', C.green],
		], 11);
		const ok = (b: boolean): string => `<span class="${b ? 'cz-ok' : 'cz-bad'}">${b ? '✓' : '✗'}</span>`;
		const bound = 1 + Math.SQRT2;
		const rows: [string, string, string][] = [
			['quadrature check ‖(1/2πi)∫f(σ)(σ−A)⁻¹dσ − f(A)‖', sci(r.consistency, 1), ''],
			['mass ‖∫μ(σ, A)|dσ| − 2I‖', sci(r.massError, 1), ''],
			['min over ∂Ω of λ_min μ / λ_max μ', num(r.minEig, 6), ok(r.minEig > -1e-9)],
			['max_∂Ω |g|  (Lemma 1: ≤ 1)', num(r.gMax, 6), ok(r.gMax <= 1 + 1e-6)],
			['‖f(A) + g(A)*‖  (≤ 2)', num(r.sNorm, 6), ok(r.sNorm <= 2 + 2e-3)],
			['‖f(A)‖⁴', num(r.rsLeft, 6), ''],
			['‖f(A)+g(A)*‖‖f(A)‖³ + ‖(fgf)(A)‖‖f(A)‖', num(r.rsRight, 6), ok(r.rsLeft <= r.rsRight + 1e-6)],
			['‖f(A)‖ = ‖p(A)‖ / max_∂Ω |p|', num(r.kappa, 6), ok(r.kappa <= bound)],
			['1 + √2', num(bound, 6), ''],
			['the 2026 bound', '2', ok(r.kappa <= 2 + 1e-9)],
		];
		table.innerHTML = `<p class="study-note">${PAIRS[pi].note}. δ = ${sci(delta, 2)}.</p><table><tbody>${rows.map(([a, b, c2]) => `<tr><td>${a}</td><td>${b}</td><td>${c2}</td></tr>`).join('')}</tbody></table>`;
	}

	select(fig.controls, 'pair', PAIRS.map((p) => p.name), (i) => {
		pi = i;
		A = PAIRS[i].a();
		P = PAIRS[i].p();
		compute();
	});
	slider(fig.controls, 'δ / μ(A)', { min: -2.5, max: 0, step: 0.1, value: s, format: (v) => sci(relDelta(v), 1) }, (v) => {
		s = v;
		compute();
	});
	button(fig.controls, 'New random pair', () => {
		pi = PAIRS.length - 1;
		A = randomGaussian(3, rand);
		P = fromRoots([gauss(rand) * 0.6, gauss(rand) * 0.6], [gauss(rand) * 0.6, gauss(rand) * 0.6]);
		compute();
	});
	whenNear(fig.root, compute);
}

function rootsOf(p: Poly): { re: Float64Array; im: Float64Array } {
	let d = p.re.length - 1;
	while (d > 0 && Math.hypot(p.re[d], p.im[d]) < 1e-14) d--;
	if (d < 1) return { re: new Float64Array(0), im: new Float64Array(0) };
	const lr = p.re[d], li = p.im[d], l2 = lr * lr + li * li;
	const re = new Float64Array(d + 1), im = new Float64Array(d + 1);
	for (let k = 0; k <= d; k++) {
		re[k] = (p.re[k] * lr + p.im[k] * li) / l2;
		im[k] = (p.im[k] * lr - p.re[k] * li) / l2;
	}
	return polyRoots({ re, im });
}

