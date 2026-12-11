import { el, text } from '../../overview/thumbs/svg';
import { ink } from '../study';

// Small SVG plotting kit (adapted from the prime-gaps page): linear or log axes with
// ticks and labels, polylines that skip non-finite points, and a legend

export interface Axes {
	g: SVGGElement;
	X: (v: number) => number;
	Y: (v: number) => number;
	box: { l: number; t: number; w: number; h: number };
}

export interface AxisOpts {
	xlog?: boolean;
	ylog?: boolean;
	xticks: number[];
	yticks: number[];
	xfmt?: (v: number) => string;
	yfmt?: (v: number) => string;
	xlabel?: string;
	ylabel?: string;
}

export const sup = (s: string | number): string => String(s).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)] ?? d).join('');
export const pow10 = (v: number): string => `10${sup(Math.round(Math.log10(v)))}`;

export function axes(parent: SVGElement, box: Axes['box'], xr: [number, number], yr: [number, number], o: AxisOpts): Axes {
	const g = el('g', {}, parent);
	const tx = (v: number): number => (o.xlog ? Math.log10(v) : v);
	const ty = (v: number): number => (o.ylog ? Math.log10(v) : v);
	const [xa, xb] = xr.map(tx), [ya, yb] = yr.map(ty);
	const X = (v: number): number => box.l + ((tx(v) - xa) / (xb - xa)) * box.w;
	const Y = (v: number): number => box.t + box.h - ((ty(v) - ya) / (yb - ya)) * box.h;
	const fx = o.xfmt ?? String, fy = o.yfmt ?? String;
	for (const v of o.yticks) {
		el('line', { x1: box.l, x2: box.l + box.w, y1: Y(v), y2: Y(v), stroke: ink.line }, g);
		text(g, box.l - 6, Y(v) + 4, fy(v), { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
	}
	for (const v of o.xticks) {
		el('line', { x1: X(v), x2: X(v), y1: box.t + box.h, y2: box.t + box.h + 4, stroke: ink.muted }, g);
		text(g, X(v), box.t + box.h + 17, fx(v), { 'font-size': 11, 'text-anchor': 'middle', fill: ink.muted });
	}
	el('line', { x1: box.l, x2: box.l + box.w, y1: box.t + box.h, y2: box.t + box.h, stroke: ink.muted }, g);
	if (o.xlabel) text(g, box.l + box.w, box.t + box.h + 32, o.xlabel, { 'font-size': 11, 'text-anchor': 'end', fill: ink.muted });
	if (o.ylabel) text(g, box.l, box.t - 8, o.ylabel, { 'font-size': 11, fill: ink.muted });
	return { g, X, Y, box };
}

export function polyline(a: Axes, pts: [number, number][], attrs: Record<string, string | number>): SVGPathElement {
	let d = '';
	let pen = false;
	const { t, h } = a.box;
	for (const [x, y] of pts) {
		const px = a.X(x), py = a.Y(y);
		if (!Number.isFinite(px) || !Number.isFinite(py) || py < t - 40 || py > t + h + 40) {
			pen = false;
			continue;
		}
		d += `${pen ? 'L' : 'M'}${px.toFixed(1)},${Math.max(t - 2, Math.min(t + h + 2, py)).toFixed(1)}`;
		pen = true;
	}
	return el('path', { d, fill: 'none', ...attrs }, a.g);
}

export function curve(a: Axes, f: (x: number) => number, x0: number, x1: number, attrs: Record<string, string | number>, log = false, n = 200): SVGPathElement {
	const pts: [number, number][] = [];
	for (let i = 0; i <= n; i++) {
		const x = log ? x0 * (x1 / x0) ** (i / n) : x0 + ((x1 - x0) * i) / n;
		pts.push([x, f(x)]);
	}
	return polyline(a, pts, attrs);
}

export function legend(parent: SVGElement, x: number, y: number, items: [label: string, color: string, dash?: string][], size = 11.5): void {
	items.forEach(([label, color, dash], i) => {
		const yy = y + i * (size + 6);
		el('line', { x1: x, x2: x + 16, y1: yy - 4, y2: yy - 4, stroke: color, 'stroke-width': 2, 'stroke-dasharray': dash ?? '' }, parent);
		text(parent, x + 22, yy, label, { 'font-size': size, fill: color });
	});
}

export function svgIn(parent: HTMLElement, w: number, h: number, label: string): SVGSVGElement {
	return el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }, parent);
}

export const fmtInt = (n: number | bigint): string => n.toLocaleString('en');

export function dot(a: Axes, x: number, y: number, r: number, fill: string, extra: Record<string, string | number> = {}): SVGCircleElement {
	return el('circle', { cx: a.X(x), cy: a.Y(y), r, fill, ...extra }, a.g);
}

export function vline(a: Axes, x: number, attrs: Record<string, string | number>): SVGLineElement {
	return el('line', { x1: a.X(x), x2: a.X(x), y1: a.box.t, y2: a.box.t + a.box.h, ...attrs }, a.g);
}

export function hline(a: Axes, y: number, attrs: Record<string, string | number>): SVGLineElement {
	return el('line', { x1: a.box.l, x2: a.box.l + a.box.w, y1: a.Y(y), y2: a.Y(y), ...attrs }, a.g);
}

// Lazily created module workers, one per job type, so that a slow optimisation for
// one figure does not hold up the grids of another
const workers = new Map<string, Worker>();
let nextId = 1;
const pending = new Map<number, (data: unknown) => void>();
export function work<T>(job: Record<string, unknown>): Promise<T> {
	const kind = String(job.type);
	let w = workers.get(kind);
	if (!w) {
		w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
		w.onmessage = (e: MessageEvent<{ id: number; result: unknown }>) => {
			const f = pending.get(e.data.id);
			pending.delete(e.data.id);
			f?.(e.data.result);
		};
		workers.set(kind, w);
	}
	const id = nextId++;
	return new Promise<T>((resolve) => {
		pending.set(id, resolve as (d: unknown) => void);
		w.postMessage({ id, ...job });
	});
}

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

// Phase → colour for domain colouring (hue = arg), brightness from log|f|
export function domainColour(re: number, im: number): [number, number, number] {
	// hue from the phase; lightness 2/π·atan(|w|^0.7) (black at zeros), with faint rings
	// at |w| = 2^k
	const h = (Math.atan2(im, re) / (2 * Math.PI) + 1) % 1;
	const r = Math.hypot(re, im);
	const lm = Math.log2(r + 1e-300);
	const ring = 0.88 + 0.12 * (lm - Math.floor(lm));
	const light = (2 / Math.PI) * Math.atan(r ** 0.7) * ring;
	const k = (n: number) => (n + h * 6) % 6;
	const f = (n: number) => light * (1 - 0.6 * Math.max(0, Math.min(k(n), 4 - k(n), 1)));
	return [f(5) * 255, f(3) * 255, f(1) * 255];
}
export function heat(u: number): [number, number, number] {
	const x = Math.max(0, Math.min(1, u));
	const stops = [[13, 13, 30], [40, 60, 120], [40, 140, 150], [120, 200, 120], [242, 193, 78], [255, 245, 200]];
	const p = x * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(p)), f = p - i;
	return [0, 1, 2].map((c) => stops[i][c] + f * (stops[i + 1][c] - stops[i][c])) as [number, number, number];
}

// Coalesce bursts of slider input into one call per animation frame
export function frameThrottle(fn: () => void): () => void {
	let queued = false;
	return () => {
		if (queued) return;
		queued = true;
		requestAnimationFrame(() => {
			queued = false;
			fn();
		});
	};
}
