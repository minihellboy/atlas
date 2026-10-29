import { el, pathD } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { tex } from '../../../tex';
import { focusRatios, focusWave, pCrit, scalingDeltas, sFixed, sPlus, type FocusWave } from '../math';
import { axes, C, label, lin, serif, stage } from './common';

// Figure 9: Proposition 8.1, measured. For the focusing data of Figure 1 at
// N = 32 … 128, the ratio ‖U(t)f_N‖/‖f_N‖_p at the focus and in L^p(R^n × [1, 2]),
// on log–log axes. The slopes approach (n−1)(1/2 − 1/p) and s₊(p): the time
// average gains exactly 1/p above p_c, and nothing measurable below it.

const W = 1100, H = 440;
const L = { x0: 70, x1: 540, y0: 52, y1: 356 };
const R = { x0: 640, x1: 1068, y0: 52, y1: 356 };
const NS = [32, 45, 64, 90, 128];
const PS = [2.25, 2.5, 3, 3.5, 4, 5, 6, 7, 8];

export function scalingFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 9',
		'The focusing example, measured: the gain is exactly 1/p',
		`Left: the two ratios for data as in figure 1 (with a narrower bump ${tex`\psi`}, whose Fourier tail reaches the origin less at small ${tex`N`}) at five frequencies ${tex`N`}, with dashed reference lines of the predicted slopes through the last point. Right: slopes fitted over the three largest ${tex`N`} for several ${tex`p`} (dots), against ${tex`(n-1)(\tfrac12 - \tfrac1p)`} (blue) and ${tex`s_+(p)`} (amber). At ${tex`p = p_c`} the averaged ratio still grows, like ${tex`(\log N)^{1/p_c}`} by Proposition 8.1, which shows up as a small positive slope. Everything is computed in the browser from the radial Fourier integral; the first time a dimension is chosen takes a second.`,
	);
	const { svg } = stage(fig.body, W, H);
	const g = el('g', {}, svg);
	let n = 3, p = 6, token = 0;
	const cache = new Map<number, FocusWave[]>();

	const fitSlope = (ys: number[]): number => {
		// least squares of log y on log N over the last three N
		const xs = NS.slice(-3).map(Math.log), zs = ys.slice(-3).map(Math.log);
		const mx = xs.reduce((a, b) => a + b) / 3, mz = zs.reduce((a, b) => a + b) / 3;
		let num = 0, den = 0;
		for (let i = 0; i < 3; i++) {
			num += (xs[i] - mx) * (zs[i] - mz);
			den += (xs[i] - mx) ** 2;
		}
		return num / den;
	};

	const draw = (): void => {
		g.replaceChildren();
		const Fs = cache.get(n);
		const pc = pCrit(n);
		// --- Left panel
		const xl = lin(Math.log10(28), Math.log10(146), L.x0, L.x1);
		label(g, L.x0, L.y0 - 22, `ratio to ‖f_N‖_p,  n = ${n},  p = ${p.toFixed(2)}`, 12, C.text);
		label(g, L.x1, L.y1 + 32, 'frequency N (log scale) →', 10, C.muted, { 'text-anchor': 'end' });
		// --- Right panel axes
		const smax = Math.ceil(sFixed(n, 8) * 4 + 0.5) / 4;
		const xr = lin(2, 8, R.x0, R.x1), yr = lin(0, smax, R.y1, R.y0);
		const yt: [number, string][] = [];
		for (let s = 0; s <= smax + 1e-9; s += smax > 1.2 ? 0.5 : 0.25) yt.push([s, String(s)]);
		axes(g, R, [2, 3, 4, 5, 6, 7, 8].map((v) => [v, String(v)] as [number, string]), yt, xr, yr);
		label(g, R.x0, R.y0 - 22, 'growth exponent against p', 13, C.text, serif);
		label(g, R.x1, R.y1 + 32, 'p →', 10, C.muted, { 'text-anchor': 'end' });
		const cf: number[] = [], cs: number[] = [];
		for (let k = 0; k <= 120; k++) {
			const q = 2 + (6 * k) / 120;
			cf.push(xr(q), yr(sFixed(n, q)));
			cs.push(xr(q), yr(sPlus(n, q)));
		}
		el('path', { d: pathD(cf), stroke: C.blue, 'stroke-width': 1.8, fill: 'none' }, g);
		el('path', { d: pathD(cs), stroke: C.accent, 'stroke-width': 1.8, fill: 'none' }, g);
		el('line', { x1: xr(pc), x2: xr(pc), y1: R.y0, y2: R.y1, stroke: C.accent, 'stroke-dasharray': '3 4', 'stroke-opacity': 0.6 }, g);
		label(g, xr(pc) + 5, R.y0 + 12, `p_c = ${pc.toFixed(2)}`, 10, C.accent);
		el('line', { x1: xr(p), x2: xr(p), y1: R.y0, y2: R.y1, stroke: C.text, 'stroke-opacity': 0.25 }, g);
		if (!Fs) {
			label(g, (L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2, 'computing…', 13, C.muted, { 'text-anchor': 'middle' });
			return;
		}
		const rs = Fs.map((F) => focusRatios(F, p));
		const fx = rs.map((r) => r.fixed), av = rs.map((r) => r.averaged);
		const lo = Math.floor(Math.log10(Math.min(...av)) * 4) / 4 - 0.25, hi = Math.ceil(Math.log10(Math.max(...fx)) * 4) / 4 + 0.25;
		const yl = lin(lo, hi, L.y1, L.y0);
		const ytl: [number, string][] = [];
		for (let k = Math.ceil(lo * 4) / 4; k <= hi; k += hi - lo > 2 ? 0.5 : 0.25) ytl.push([k, 10 ** k >= 100 ? (10 ** k).toFixed(0) : (10 ** k).toPrecision(2)]);
		axes(g, L, NS.map((N) => [Math.log10(N), String(N)] as [number, string]), ytl, xl, yl);
		const series = (vals: number[], pred: number, col: string, name: string): void => {
			const last = NS.length - 1;
			const x0 = Math.log10(NS[0]), x1 = Math.log10(NS[last]);
			const y1 = Math.log10(vals[last]);
			el('path', { d: pathD([xl(x0), yl(y1 - pred * (x1 - x0)), xl(x1), yl(y1)]), stroke: col, 'stroke-dasharray': '5 4', 'stroke-opacity': 0.7, fill: 'none' }, g);
			el('path', { d: pathD(NS.flatMap((N, i) => [xl(Math.log10(N)), yl(Math.log10(vals[i]))])), stroke: col, 'stroke-width': 1.6, fill: 'none' }, g);
			NS.forEach((N, i) => el('circle', { cx: xl(Math.log10(N)), cy: yl(Math.log10(vals[i])), r: 4.5, fill: col }, g));
			label(g, xl(x1) - 6, yl(y1) - 10, `${name}: slope ${fitSlope(vals).toFixed(3)} (predicted ${pred.toFixed(3)})`, 10.5, col, { 'text-anchor': 'end' });
		};
		series(fx, sFixed(n, p), C.blue, 'at the focus');
		series(av, sPlus(n, p), C.green, 'over 1 ≤ t ≤ 2');
		// --- Right panel: measured slopes
		for (const q of [...PS, pc]) {
			const r = Fs.map((F) => focusRatios(F, q));
			el('circle', { cx: xr(q), cy: yr(fitSlope(r.map((x) => x.fixed))), r: 4, fill: C.blue }, g);
			el('circle', { cx: xr(q), cy: yr(Math.max(0, fitSlope(r.map((x) => x.averaged)))), r: 4, fill: C.green }, g);
		}
		label(g, xr(7.9), yr(sFixed(n, 7.9)) - 10, 'fixed time', 10, C.blue, { 'text-anchor': 'end' });
		label(g, xr(7.9), yr(sPlus(n, 7.9)) + 18, 's₊(p)', 10, C.accent, { 'text-anchor': 'end' });
		const gap = fitSlope(fx) - fitSlope(av);
		out.textContent = `measured gain (fixed − averaged slope) = ${gap.toFixed(3)} · 1/p = ${(1 / p).toFixed(3)} · predicted gain ${(sFixed(n, p) - sPlus(n, p)).toFixed(3)}`;
	};

	const load = (): void => {
		const my = ++token;
		if (cache.has(n)) {
			draw();
			return;
		}
		draw();
		const Fs: FocusWave[] = [];
		const dim = n;
		const next = (i: number): void => {
			if (my !== token) return;
			if (i === NS.length) {
				cache.set(dim, Fs);
				draw();
				return;
			}
			out.textContent = `computing N = ${NS[i]} in ${dim} dimensions…`;
			setTimeout(() => {
				Fs.push(focusWave(dim, NS[i], scalingDeltas(NS[i])));
				next(i + 1);
			}, 15);
		};
		next(0);
	};

	slider(fig.controls, 'n', { min: 2, max: 5, step: 1, value: n }, (v) => {
		n = v;
		load();
	});
	slider(fig.controls, 'p', { min: 2.25, max: 8, step: 0.05, value: p, format: (v) => v.toFixed(2) }, (v) => {
		p = v;
		if (cache.has(n)) draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	// compute only when the figure comes near the screen
	const io = new IntersectionObserver(
		([e]) => {
			if (!e.isIntersecting) return;
			io.disconnect();
			load();
		},
		{ rootMargin: '400px 0px' },
	);
	io.observe(fig.root);
	draw();
}
