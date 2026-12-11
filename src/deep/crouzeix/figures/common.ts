import { el, text } from '../../../overview/thumbs/svg';
import { ink } from '../../study';
import { choiCrouzeix, fromRows, grcar, jordan, mulberry32, randomGaussian, scaled, toeplitz, type Boundary, type CMat } from '../math';

// Shared pieces for the Crouzeix figures: colours, number formatting, a view of
// the complex plane (SVG over an optional canvas), line charts with log axes,
// the matrix presets, and a worker factory.

export const C = { ...ink, violet: '#b48cf2', dim: '#5c5c6c', grid: '#1e1e28', axis: '#3a3a48', bg: '#0b0b0f' };

export const num = (v: number, d = 3): string => {
	if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
	const a = Math.abs(v);
	const s = a !== 0 && (a >= 1e5 || a < 1e-3) ? sci(a, d - 1) : a.toFixed(d);
	return (v < 0 && Number(a.toFixed(d)) !== 0 ? '−' : '') + s;
};

export const sci = (v: number, d = 2): string => {
	if (!Number.isFinite(v)) return '∞';
	if (v === 0) return '0';
	const e = Math.floor(Math.log10(Math.abs(v)));
	const m = v / 10 ** e;
	return `${m.toFixed(d)}·10${sup(e)}`;
};

// plain digits below 10⁴, scientific notation above
export const big = (v: number): string => (Number.isFinite(v) && Math.abs(v) < 1e4 ? num(v, 3) : sci(v, 2));

export const sup = (s: string | number): string => String(s).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)] ?? d).join('');

export const label = (parent: Element, x: number, y: number, s: string, size = 12, fill: string = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

// --- The complex plane ------------------------------------------------------------

export interface PlaneView {
	svg: SVGSVGElement;
	g: SVGGElement;
	X: (x: number) => number;
	Y: (y: number) => number;
	box: { l: number; t: number; w: number; h: number };
	range: [number, number, number, number];
	canvas?: HTMLCanvasElement;
	toComplex: (px: number, py: number) => [number, number];
}

// A square-pixel view of [x0, x1] × [y0, y1] inside an SVG of viewBox W × H
export function planeView(svg: SVGSVGElement, box: PlaneView['box'], center: [number, number], halfWidth: number): PlaneView {
	const halfHeight = (halfWidth * box.h) / box.w;
	const x0 = center[0] - halfWidth, x1 = center[0] + halfWidth, y0 = center[1] - halfHeight, y1 = center[1] + halfHeight;
	const X = (x: number): number => box.l + ((x - x0) / (x1 - x0)) * box.w;
	const Y = (y: number): number => box.t + ((y1 - y) / (y1 - y0)) * box.h;
	const g = el('g', {}, svg);
	return { svg, g, X, Y, box, range: [x0, x1, y0, y1], toComplex: (px, py) => [x0 + ((px - box.l) / box.w) * (x1 - x0), y1 - ((py - box.t) / box.h) * (y1 - y0)] };
}

export function axesCross(v: PlaneView, ticks = true): void {
	const [x0, x1, y0, y1] = v.range;
	const { l, t, w, h } = v.box;
	el('rect', { x: l, y: t, width: w, height: h, fill: 'none', stroke: C.line }, v.g);
	if (x0 < 0 && x1 > 0) el('line', { x1: v.X(0), x2: v.X(0), y1: t, y2: t + h, stroke: C.axis, 'stroke-width': 1 }, v.g);
	if (y0 < 0 && y1 > 0) el('line', { x1: l, x2: l + w, y1: v.Y(0), y2: v.Y(0), stroke: C.axis, 'stroke-width': 1 }, v.g);
	if (!ticks) return;
	const step = niceStep((x1 - x0) / 5);
	for (let x = Math.ceil(x0 / step) * step; x <= x1 + 1e-9; x += step) {
		if (Math.abs(x) < 1e-12) continue;
		label(v.g, v.X(x), t + h + 15, fmtTick(x), 10, C.dim, { 'text-anchor': 'middle' });
	}
	for (let y = Math.ceil(y0 / step) * step; y <= y1 + 1e-9; y += step) {
		if (Math.abs(y) < 1e-12) continue;
		label(v.g, l - 5, v.Y(y) + 3.5, `${fmtTick(y)}i`, 10, C.dim, { 'text-anchor': 'end' });
	}
}

const fmtTick = (v: number): string => {
	const s = Math.abs(v) < 1e-9 ? '0' : Number(v.toPrecision(3)).toString();
	return s.replace('-', '−');
};

export function niceStep(raw: number): number {
	const e = 10 ** Math.floor(Math.log10(raw));
	const m = raw / e;
	return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
}

export function boundaryPath(v: PlaneView, xs: ArrayLike<number>, ys: ArrayLike<number>, closed = true): string {
	let d = '';
	for (let k = 0; k < xs.length; k++) d += `${k ? 'L' : 'M'}${v.X(xs[k]).toFixed(1)},${v.Y(ys[k]).toFixed(1)}`;
	return closed ? d + 'Z' : d;
}

export function drawRange(v: PlaneView, b: Boundary | { x: ArrayLike<number>; y: ArrayLike<number> }, attrs: Record<string, string | number> = {}): SVGPathElement {
	return el('path', { d: boundaryPath(v, b.x, b.y), fill: 'rgba(111, 179, 242, 0.10)', stroke: C.blue, 'stroke-width': 1.8, ...attrs }, v.g);
}

export function drawEigs(v: PlaneView, re: ArrayLike<number>, im: ArrayLike<number>, r = 3.2, fill: string = C.gold): void {
	let d = '';
	for (let k = 0; k < re.length; k++) {
		const x = v.X(re[k]), y = v.Y(im[k]);
		if (x < v.box.l - 4 || x > v.box.l + v.box.w + 4 || y < v.box.t - 4 || y > v.box.t + v.box.h + 4) continue;
		d += `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
	}
	el('path', { d, fill, stroke: '#0b0b0f', 'stroke-width': 0.8 }, v.g);
}

// Colour for log10 σ_min: near black where σ_min is large, through violet to a
// dull orange where it is tiny (deep inside the pseudospectra)
const HEAT: [number, number, number][] = [
	[12, 12, 17],
	[34, 22, 58],
	[74, 36, 92],
	[128, 52, 84],
	[170, 84, 60],
	[196, 128, 64],
];
export function heatColour(lv: number, lo: number, hi: number): [number, number, number] {
	const t = Math.max(0, Math.min(1, (hi - lv) / (hi - lo))) * (HEAT.length - 1);
	const i = Math.min(HEAT.length - 2, Math.floor(t)), f = t - i;
	const a = HEAT[i], b = HEAT[i + 1];
	return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

// Colours for the level curves σ_min = 10^level, level = −1, −2, …
export function levelColour(level: number): string {
	const t = Math.min(1, (-level - 1) / 9);
	return `hsl(${48 - 60 * t} ${90 - 20 * t}% ${72 - 22 * t}%)`;
}

// --- Line charts --------------------------------------------------------------------

export interface Chart {
	g: SVGGElement;
	X: (v: number) => number;
	Y: (v: number) => number;
	box: { l: number; t: number; w: number; h: number };
}

export function chartAxes(
	parent: SVGElement,
	box: Chart['box'],
	xr: [number, number],
	yr: [number, number],
	o: { ylog?: boolean; xlog?: boolean; xticks: number[]; yticks: number[]; xfmt?: (v: number) => string; yfmt?: (v: number) => string; xlabel?: string; ylabel?: string },
): Chart {
	const g = el('g', {}, parent);
	const tx = (v: number): number => (o.xlog ? Math.log10(v) : v);
	const ty = (v: number): number => (o.ylog ? Math.log10(Math.max(v, 1e-300)) : v);
	const [xa, xb] = xr.map(tx), [ya, yb] = yr.map(ty);
	const X = (v: number): number => box.l + ((tx(v) - xa) / (xb - xa)) * box.w;
	const Y = (v: number): number => box.t + box.h - ((ty(v) - ya) / (yb - ya)) * box.h;
	const fx = o.xfmt ?? ((v: number) => fmtTick(v)), fy = o.yfmt ?? ((v: number) => fmtTick(v));
	for (const v of o.yticks) {
		el('line', { x1: box.l, x2: box.l + box.w, y1: Y(v), y2: Y(v), stroke: C.line }, g);
		label(g, box.l - 6, Y(v) + 4, fy(v), 11, C.muted, { 'text-anchor': 'end' });
	}
	for (const v of o.xticks) {
		el('line', { x1: X(v), x2: X(v), y1: box.t + box.h, y2: box.t + box.h + 4, stroke: C.muted }, g);
		label(g, X(v), box.t + box.h + 17, fx(v), 11, C.muted, { 'text-anchor': 'middle' });
	}
	el('line', { x1: box.l, x2: box.l + box.w, y1: box.t + box.h, y2: box.t + box.h, stroke: C.muted }, g);
	el('line', { x1: box.l, x2: box.l, y1: box.t, y2: box.t + box.h, stroke: C.line }, g);
	if (o.xlabel) label(g, box.l + box.w, box.t + box.h + 32, o.xlabel, 11, C.muted, { 'text-anchor': 'end' });
	if (o.ylabel) label(g, box.l, box.t - 9, o.ylabel, 11, C.muted);
	return { g, X, Y, box };
}

// A polyline clipped to the vertical extent of the chart: segments that leave
// the box end at its edge instead of running along it
export function line(c: Chart, pts: [number, number][], attrs: Record<string, string | number>): SVGPathElement {
	const top = c.box.t, bottom = c.box.t + c.box.h;
	let d = '';
	let prev: [number, number] | null = null;
	const inside = (y: number): boolean => y >= top - 0.5 && y <= bottom + 0.5;
	const cut = (a: [number, number], b: [number, number]): [number, number] => {
		const edge = (a[1] < top) !== (b[1] < top) ? top : bottom;
		const f = (edge - a[1]) / (b[1] - a[1]);
		return [a[0] + f * (b[0] - a[0]), edge];
	};
	const P = (p: [number, number]): string => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
	for (const [x, y] of pts) {
		const cur: [number, number] = [c.X(x), c.Y(y)];
		if (!Number.isFinite(cur[0]) || !Number.isFinite(cur[1])) {
			prev = null;
			continue;
		}
		if (prev) {
			const a = inside(prev[1]), b = inside(cur[1]);
			if (a && b) d += `L${P(cur)}`;
			else if (a && !b) d += `L${P(cut(prev, cur))}`;
			else if (!a && b) d += `M${P(cut(prev, cur))}L${P(cur)}`;
			else if ((prev[1] < top && cur[1] > bottom) || (prev[1] > bottom && cur[1] < top)) {
				// crosses the whole box in one step
				const e1 = cut(prev, cur);
				const f = ((e1[1] === top ? bottom : top) - prev[1]) / (cur[1] - prev[1]);
				d += `M${P(e1)}L${P([prev[0] + f * (cur[0] - prev[0]), e1[1] === top ? bottom : top])}`;
			}
		} else if (inside(cur[1])) d += `M${P(cur)}`;
		prev = cur;
	}
	return el('path', { d, fill: 'none', ...attrs }, c.g);
}

export function legend(parent: SVGElement, x: number, y: number, items: [string, string, string?][], size = 11.5): void {
	items.forEach(([s, color, dash], i) => {
		const yy = y + i * (size + 7);
		el('line', { x1: x, x2: x + 18, y1: yy - 4, y2: yy - 4, stroke: color, 'stroke-width': 2, 'stroke-dasharray': dash ?? '' }, parent);
		label(parent, x + 24, yy, s, size, color);
	});
}

export const powTicks = (lo: number, hi: number, every = 1): number[] => {
	const out: number[] = [];
	for (let e = Math.ceil(Math.log10(lo)); e <= Math.floor(Math.log10(hi)); e += every) out.push(10 ** e);
	return out;
};

export const pow10 = (v: number): string => (v === 1 ? '1' : v === 10 ? '10' : `10${sup(Math.round(Math.log10(v)))}`);

export function svgIn(parent: HTMLElement, w: number, h: number, aria: string): SVGSVGElement {
	return el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': aria }, parent);
}

// --- Matrix presets -------------------------------------------------------------------

export interface Preset {
	name: string;
	make: () => CMat;
	note: string;
}

export const TE_17_7 = (): CMat => fromRows([[-5, 4, 4], [0, [-2, -2], 4], [0, 0, [-0.3, 1]]]);
export const TE_14_17 = (): CMat => fromRows([[0, 1, 2], [-0.01, 0, 3], [0, 0, 0]]);

export const spectrumPresets: Preset[] = [
	{ name: 'Jordan block, n = 12', make: () => jordan(12), note: 'one eigenvalue, 0, of multiplicity 12 and a single eigenvector' },
	{ name: 'Grcar, n = 32', make: () => grcar(32), note: 'the Toeplitz matrix with −1 below the diagonal and 1 on it and on three diagonals above' },
	{ name: 'Toeplitz z⁻¹ + z²/4, n = 32', make: () => toeplitz(32, { [-1]: 1, 2: 0.25 }), note: 'a banded Toeplitz matrix whose symbol traces a three-lobed curve' },
	{ name: 'Trefethen–Embree (17.7), n = 3', make: TE_17_7, note: 'the 3 × 3 matrix of Trefethen–Embree Figures 14.1 and 17.1' },
	{ name: 'Random, n = 32', make: () => randomGaussian(32, mulberry32(4)), note: 'complex Gaussian entries of variance 1/n' },
	{ name: 'Choi–Crouzeix Ξ₆', make: () => choiCrouzeix(6), note: 'nilpotent, with W(Ξ₆) the unit disc' },
	{ name: 'Your matrix', make: () => scaled(jordan(3), 1), note: 'edit the entries below' },
];

// A Worker for this page; each figure owns one, created when it first scrolls into view
export const spawn = (): Worker => new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });

// Run fn once, the first time el comes within a screen of the viewport
export function whenNear(el: Element, fn: () => void): void {
	const io = new IntersectionObserver(
		(entries) => {
			if (entries.some((e) => e.isIntersecting)) {
				io.disconnect();
				fn();
			}
		},
		{ rootMargin: '600px 0px' },
	);
	io.observe(el);
}

export function matrixHtml(a: CMat, digits = 2): string {
	const n = a.n;
	const cell = (k: number): string => {
		const re = a.re[k], im = a.im[k];
		if (Math.abs(re) < 1e-12 && Math.abs(im) < 1e-12) return '0';
		const r = Math.abs(re) < 1e-12 ? '' : num(re, digits);
		const i = Math.abs(im) < 1e-12 ? '' : `${im < 0 ? '−' : r ? '+' : ''}${num(Math.abs(im), digits)}i`;
		return r + i;
	};
	let out = '';
	for (let i = 0; i < n; i++) out += (i ? '; ' : '') + Array.from({ length: n }, (_, j) => cell(i * n + j)).join(' ');
	return out;
}
