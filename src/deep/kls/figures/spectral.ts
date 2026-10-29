import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { cellXY, dumbbell, eig2, fiedler, gridMoments, insideConvex, levelSegments, makeGrid, regularPolygon, sweep, type Grid, type Inside, type Sweep } from '../math';
import { axes, C, fmt, label, serif, stage } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 460;
const N = 96, R = 1.05;
const PX = { x: 24, y: 40, s: 400 }; // the canvas square
const G = { x0: 540, x1: 1070, y0: 58, y1: 250 };

const tri = regularPolygon(3, 1.02, Math.PI / 2).map(([x, y]) => [x, y - 0.12] as [number, number]);
const SHAPES: { name: string; convex: boolean; inside: (neck: number) => Inside }[] = [
	{ name: 'Disc', convex: true, inside: () => (x, y) => x * x + y * y <= 1 },
	{ name: 'Square', convex: true, inside: () => (x, y) => Math.abs(x) <= 0.9 && Math.abs(y) <= 0.9 },
	{ name: 'Triangle', convex: true, inside: () => (x, y) => insideConvex(tri, x, y) },
	{ name: 'Needle', convex: true, inside: () => (x, y) => (x / 1.02) ** 2 + (y / 0.17) ** 2 <= 1 },
	{ name: 'L-shape', convex: false, inside: () => (x, y) => Math.abs(x) <= 0.9 && Math.abs(y) <= 0.9 && !(x > 0 && y > 0) },
	{ name: 'Dumbbell', convex: false, inside: (w) => dumbbell(0.42, 0.58, w) },
];

interface Result {
	g: Grid;
	f: Float64Array;
	lambda: number;
	residual: number;
	cov: number;
	diam: number;
	sw: Sweep;
	flat: { sw: Sweep; f: Float64Array; theta: number };
}

function compute(inside: Inside): Result {
	const g = makeGrid(inside, N, R);
	const m = gridMoments(g);
	const e = eig2(m.cov);
	const F = fiedler(g, e.v);
	const sw = sweep(g, F.f, 80, 0.05, 0.95);
	let flat: Result['flat'] | null = null;
	for (let k = 0; k < 36; k++) {
		const th = (k / 36) * Math.PI;
		const f = new Float64Array(g.cells.length);
		for (let i = 0; i < f.length; i++) {
			const [x, y] = cellXY(g, i);
			f[i] = x * Math.cos(th) + y * Math.sin(th);
		}
		const s = sweep(g, f, 36, 0.05, 0.95);
		if (!flat || s.ratio[s.best] < flat.sw.ratio[flat.sw.best]) flat = { sw: s, f, theta: th };
	}
	return { g, f: F.f, lambda: F.lambda, residual: F.residual, cov: e.l1, diam: m.diam, sw, flat: flat! };
}

export function spectralFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 2',
		'The best cut of any shape, found by the Laplacian',
		`Left: the shape on a 96 × 96 grid, coloured by the Fiedler vector, the lowest non-constant vibration mode of the Neumann Laplacian, computed by inverse iteration with conjugate gradients. Its eigenvalue ${tex`\lambda`} gives the Poincaré constant ${tex`C_P = 1/\lambda`}. Sweeping its level sets gives good curved cuts (green); the best straight cut over 36 directions and all offsets is dashed yellow. Right: the cost ${tex`h\cdot\sigma_{\max}`} of each cut against the fraction of mass it cuts off. For log-concave measures ${tex`C_P \le 4\psi^2`} and ${tex`\psi^2 \le \pi\cdot C_P`}, which brackets the cost of the optimal cut of any shape; the Payne–Weinberger ratio ${tex`\operatorname{diam}^2/(\pi^2\|\mathrm{Cov}\|)`} shows how loose the diameter bound is. For convex shapes no cut costs much less than ${tex`1/\sigma_{\max}`}, the best straight cut is as good as the sweep, and ${tex`C_P/\|\mathrm{Cov}\|`} stays near 1. Narrow the dumbbell's neck: its cheapest cut (here straight, through the neck) falls far below ${tex`1/\sigma_{\max}`} and ${tex`C_P/\|\mathrm{Cov}\|`} grows without bound.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cv = canvas(PX.x, PX.y, PX.s, PX.s, N, N);
	cv.classList.add('pixelated');
	const ctx = cv.getContext('2d')!;
	const img = ctx.createImageData(N, N);

	const X = (x: number): number => PX.x + ((x + R) / (2 * R)) * PX.s;
	const Y = (y: number): number => PX.y + PX.s - ((y + R) / (2 * R)) * PX.s;
	el('rect', { x: PX.x, y: PX.y, width: PX.s, height: PX.s, fill: 'none', stroke: C.axis }, svg);
	const overlay = el('g', {}, svg);
	const title = label(svg, PX.x, 26, '', 13, C.text, serif);
	label(svg, PX.x + PX.s, PX.y + PX.s + 16, 'blue ↔ orange: sign of the Fiedler vector', 10, C.dim, { 'text-anchor': 'end' });

	const clip = el('clipPath', { id: 'kls-spectral-clip' }, svg);
	el('rect', { x: G.x0, y: G.y0, width: G.x1 - G.x0, height: G.y1 - G.y0 }, clip);
	const chart = el('g', {}, svg);
	const nums = el('g', {}, svg);

	let shape = 0, neck = 0.1, res: Result;

	function paint(): void {
		const { g, f } = res;
		let mx = 0;
		for (const v of f) mx = Math.max(mx, Math.abs(v));
		const d = img.data;
		for (let p = 0; p < N * N; p++) {
			const k = g.index[p];
			const row = N - 1 - Math.floor(p / N), col = p % N;
			const o = (row * N + col) * 4;
			if (k < 0) {
				d[o] = 13; d[o + 1] = 13; d[o + 2] = 18; d[o + 3] = 255;
				continue;
			}
			const t = f[k] / mx;
			const a = Math.min(1, Math.abs(t)) ** 0.8;
			const [r, gg, b] = t < 0 ? [63, 125, 196] : [232, 150, 70];
			d[o] = 34 + (r - 34) * a; d[o + 1] = 34 + (gg - 34) * a; d[o + 2] = 44 + (b - 44) * a; d[o + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);

		overlay.replaceChildren();
		const seg = (xy: number[], color: string, dash: string, w: number): void => {
			let d = '';
			for (let i = 0; i < xy.length; i += 4) d += `M${X(xy[i]).toFixed(1)} ${Y(xy[i + 1]).toFixed(1)}L${X(xy[i + 2]).toFixed(1)} ${Y(xy[i + 3]).toFixed(1)}`;
			el('path', { d, stroke: color, 'stroke-width': w, 'stroke-dasharray': dash, fill: 'none', 'stroke-linecap': 'round' }, overlay);
		};
		seg(levelSegments(g, res.flat.f, res.flat.sw.levels[res.flat.sw.best]), C.accent, '6 5', 2.2);
		seg(levelSegments(g, f, res.sw.levels[res.sw.best]), C.green, '', 2.6);
	}

	function plot(): void {
		const s = Math.sqrt(res.cov);
		const a = res.sw.ratio.map((v) => v * s), b = res.flat.sw.ratio.map((v) => v * s);
		const top = Math.max(1, Math.min(6, Math.max(a[res.sw.best], b[res.flat.sw.best]) * 3));
		const yMax = top > 3 ? Math.ceil(top) : Math.ceil(top * 2) / 2;
		const px = (m: number): number => G.x0 + m * (G.x1 - G.x0);
		const py = (v: number): number => G.y1 - (Math.min(v, yMax * 2) / yMax) * (G.y1 - G.y0);
		chart.replaceChildren();
		const yt: [number, string][] = [];
		for (let v = 0; v <= yMax + 1e-9; v += yMax > 3 ? 1 : 0.5) yt.push([v, v.toFixed(1)]);
		axes(chart, G, [0, 0.25, 0.5, 0.75, 1].map((m) => [m, m.toFixed(2)]), yt, px, py);
		label(chart, G.x0, G.y0 - 20, 'cost h·σmax of each cut, by the mass it cuts off', 13, C.text, serif);
		label(chart, G.x1, G.y1 + 32, 'fraction of mass on one side →', 10, C.muted, { 'text-anchor': 'end' });
		const clipped = el('g', { 'clip-path': 'url(#kls-spectral-clip)' }, chart);
		el('path', { d: pathD(res.flat.sw.mass.flatMap((m, i) => [px(m), py(b[i])])), stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '6 5', fill: 'none' }, clipped);
		el('path', { d: pathD(res.sw.mass.flatMap((m, i) => [px(m), py(a[i])])), stroke: C.green, 'stroke-width': 2, fill: 'none' }, clipped);
		el('circle', { cx: px(res.sw.mass[res.sw.best]), cy: py(a[res.sw.best]), r: 5, fill: C.green }, chart);
		el('circle', { cx: px(res.flat.sw.mass[res.flat.sw.best]), cy: py(b[res.flat.sw.best]), r: 5, fill: C.accent }, chart);
		label(chart, G.x0 + 150, G.y0 + 16, '— level sets of the Fiedler vector', 11, C.green);
		label(chart, G.x0 + 150, G.y0 + 32, '- - straight lines (best direction)', 11, C.accent);

		nums.replaceChildren();
		const conv = SHAPES[shape].convex;
		const hS = a[res.sw.best], hF = b[res.flat.sw.best];
		const rows: [string, string, string][] = [
			['smallest Neumann eigenvalue λ', fmt(res.lambda), C.text],
			['Poincaré constant C_P = 1/λ', fmt(1 / res.lambda), C.text],
			['largest variance ‖Cov‖', fmt(res.cov), C.text],
			['C_P / ‖Cov‖   (KLS: ≤ universal C)', fmt(1 / res.lambda / res.cov, 2), conv ? C.green : C.red],
			['sweep cut  h·σmax', fmt(hS), C.green],
			['straight cut  h·σmax', `${fmt(hF)} (×${(hF / hS).toFixed(2)})`, hF / hS < 1.5 ? C.accent : C.red],
			conv
				? ['optimal h·σmax in', `[${(Math.sqrt(res.lambda / Math.PI) * s).toFixed(2)}, ${(2 * Math.sqrt(res.lambda) * s).toFixed(2)}]`, C.muted]
				: ['optimal h·σmax in', 'n/a', C.muted],
			['Payne–Weinberger ratio', conv ? fmt((res.diam * res.diam) / (Math.PI * Math.PI) / res.cov, 2) : 'n/a', C.muted],
		];
		rows.forEach(([k, v, col], i) => {
			const x = G.x0 + (i < 4 ? 0 : 290), y = 316 + (i % 4) * 26;
			label(nums, x, y, k, 11, C.muted);
			label(nums, x + (i < 4 ? 260 : 240), y, v, 12, col, { 'text-anchor': 'end' });
		});
		title.textContent = `${SHAPES[shape].name}${SHAPES[shape].convex ? ' (convex)' : ' (not convex)'}`;
		out.textContent = `${res.g.cells.length.toLocaleString('en')} cells · eigen-residual ${res.residual.toExponential(1)}`;
	}

	let pending = 0;
	function run(): void {
		out.textContent = 'computing…';
		clearTimeout(pending);
		pending = window.setTimeout(() => {
			res = compute(SHAPES[shape].inside(neck));
			paint();
			plot();
		}, 30);
	}

	SHAPES.forEach((s, i) =>
		button(fig.controls, s.name, () => {
			shape = i;
			run();
		}),
	);
	slider(fig.controls, 'dumbbell neck', { min: 0.03, max: 0.42, step: 0.01, value: neck, format: (v) => v.toFixed(2) }, (v) => {
		neck = v;
		if (SHAPES[shape].name !== 'Dumbbell') shape = SHAPES.length - 1;
		run();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	shape = 2;
	run();
}
