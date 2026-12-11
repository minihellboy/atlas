import { el, text } from '../../overview/thumbs/svg';

// Plotting kit for the Hilbert's-sixth figures: SVG axes (linear or log),
// polylines that skip non-finite points, legends, a canvas helper with
// device-pixel scaling, colour maps and a worker factory.

export const C = {
	text: '#e4e4ee',
	muted: '#9a9aaa',
	dim: '#5c5c6c',
	line: '#30303d',
	grid: '#1d1d26',
	gold: '#f2c14e',
	green: '#5fd3a6',
	blue: '#6fb3f2',
	red: '#f07a6e',
	violet: '#b48cf2',
};

export interface Box {
	l: number;
	t: number;
	w: number;
	h: number;
}

export interface Axes {
	g: SVGGElement;
	X: (v: number) => number;
	Y: (v: number) => number;
	box: Box;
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
	size?: number;
}

export function axes(parent: SVGElement, box: Box, xr: [number, number], yr: [number, number], o: AxisOpts): Axes {
	const g = el('g', {}, parent);
	const fs = o.size ?? 11;
	const tx = (v: number): number => (o.xlog ? Math.log10(v) : v);
	const ty = (v: number): number => (o.ylog ? Math.log10(v) : v);
	const [xa, xb] = xr.map(tx), [ya, yb] = yr.map(ty);
	const X = (v: number): number => box.l + ((tx(v) - xa) / (xb - xa)) * box.w;
	const Y = (v: number): number => box.t + box.h - ((ty(v) - ya) / (yb - ya)) * box.h;
	const fx = o.xfmt ?? fmt, fy = o.yfmt ?? fmt;
	for (const v of o.yticks) {
		el('line', { x1: box.l, x2: box.l + box.w, y1: Y(v), y2: Y(v), stroke: C.grid }, g);
		text(g, box.l - 6, Y(v) + 4, fy(v), { 'font-size': fs, 'text-anchor': 'end', fill: C.muted });
	}
	for (const v of o.xticks) {
		el('line', { x1: X(v), x2: X(v), y1: box.t + box.h, y2: box.t + box.h + 4, stroke: C.muted }, g);
		text(g, X(v), box.t + box.h + fs + 6, fx(v), { 'font-size': fs, 'text-anchor': 'middle', fill: C.muted });
	}
	el('line', { x1: box.l, x2: box.l + box.w, y1: box.t + box.h, y2: box.t + box.h, stroke: C.muted }, g);
	el('line', { x1: box.l, x2: box.l, y1: box.t, y2: box.t + box.h, stroke: C.line }, g);
	if (o.xlabel) text(g, box.l + box.w, box.t + box.h + 2 * fs + 10, o.xlabel, { 'font-size': fs, 'text-anchor': 'end', fill: C.muted, 'font-family': 'system-ui, sans-serif' });
	if (o.ylabel) text(g, box.l, box.t - 8, o.ylabel, { 'font-size': fs, fill: C.muted, 'font-family': 'system-ui, sans-serif' });
	return { g, X, Y, box };
}

export function polyline(a: Axes, pts: [number, number][], attrs: Record<string, string | number>, parent: Element = a.g): SVGPathElement {
	let d = '';
	let pen = false;
	const { t, h } = a.box;
	for (const [x, y] of pts) {
		const px = a.X(x), py = a.Y(y);
		if (!Number.isFinite(px) || !Number.isFinite(py) || py < t - 60 || py > t + h + 60) {
			pen = false;
			continue;
		}
		d += `${pen ? 'L' : 'M'}${px.toFixed(1)},${Math.max(t - 2, Math.min(t + h + 2, py)).toFixed(1)}`;
		pen = true;
	}
	return el('path', { d, fill: 'none', ...attrs }, parent);
}

export function curve(a: Axes, f: (x: number) => number, x0: number, x1: number, attrs: Record<string, string | number>, log = false, n = 160): SVGPathElement {
	const pts: [number, number][] = [];
	for (let i = 0; i <= n; i++) {
		const x = log ? x0 * (x1 / x0) ** (i / n) : x0 + ((x1 - x0) * i) / n;
		pts.push([x, f(x)]);
	}
	return polyline(a, pts, attrs);
}

export function dot(a: Axes, x: number, y: number, r: number, fill: string, extra: Record<string, string | number> = {}): SVGCircleElement | null {
	const px = a.X(x), py = a.Y(y);
	if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
	return el('circle', { cx: px, cy: py, r, fill, ...extra }, a.g);
}

export function legend(parent: SVGElement, x: number, y: number, items: [label: string, color: string, dash?: string][], size = 11): void {
	items.forEach(([label, color, dash], i) => {
		const yy = y + i * (size + 6);
		el('line', { x1: x, x2: x + 16, y1: yy - 4, y2: yy - 4, stroke: color, 'stroke-width': 2, 'stroke-dasharray': dash ?? '' }, parent);
		text(parent, x + 22, yy, label, { 'font-size': size, fill: color, 'font-family': 'system-ui, sans-serif' });
	});
}

export function svgIn(parent: HTMLElement, w: number, h: number, label: string): SVGSVGElement {
	return el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }, parent);
}

export const label = (parent: Element, x: number, y: number, s: string, size = 11, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

// Short numbers with a real minus sign
export function fmt(v: number, d = 2): string {
	if (!Number.isFinite(v)) return '∞';
	if (v === 0) return '0';
	const a = Math.abs(v);
	let s: string;
	const lg = Math.log10(a);
	if ((a >= 1e4 || a <= 1e-3) && Math.abs(lg - Math.round(lg)) < 1e-9) s = `10${sup(Math.round(lg))}`;
	else if (a >= 1e4 || a < 1e-3) s = a.toExponential(1).replace('e', '·10^').replace('^+', '^').replace(/\^(-?\d+)/, (_, e: string) => sup(e));
	else if (Number.isInteger(v)) s = String(a);
	else if (a < 0.1) s = String(Number(a.toPrecision(2)));
	else s = a.toFixed(d).replace(/\.?0+$/, '');
	return (v < 0 ? '−' : '') + s;
}

export const sup = (s: string | number): string => String(s).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)] ?? d).join('');
export const num = (v: number, d = 3): string => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
export const pct = (v: number, d = 1): string => `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(d)}%`;

// A canvas filling its container's width, square or with a given aspect,
// drawn in device pixels; returns the context and the logical size
export function canvasIn(parent: HTMLElement, aspect = 1, className = ''): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; resize: () => { w: number; h: number } } {
	const canvas = document.createElement('canvas');
	if (className) canvas.className = className;
	canvas.style.width = '100%';
	canvas.style.display = 'block';
	parent.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	const resize = (): { w: number; h: number } => {
		const w = Math.max(120, canvas.clientWidth || parent.clientWidth || 300);
		const h = Math.round(w * aspect);
		const dpr = Math.min(2, devicePixelRatio || 1);
		if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			canvas.style.height = `${h}px`;
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		return { w, h };
	};
	return { canvas, ctx, resize };
}

// Diverging blue–grey–red for signed values in [−1, 1]
export function diverging(x: number): string {
	const t = Math.max(-1, Math.min(1, x));
	const mix = (a: number[], b: number[], s: number): string => `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * s)).join(',')})`;
	const mid = [120, 120, 134], lo = [80, 160, 245], hi = [244, 112, 96];
	return t < 0 ? mix(mid, lo, -t) : mix(mid, hi, t);
}

// Sequential dark → gold for densities in [0, 1]
export function inferno(x: number): [number, number, number] {
	const t = Math.max(0, Math.min(1, x));
	const stops: [number, number, number][] = [
		[11, 11, 15],
		[48, 26, 82],
		[140, 46, 102],
		[222, 92, 62],
		[246, 190, 80],
		[252, 244, 200],
	];
	const s = t * (stops.length - 1);
	const i = Math.min(stops.length - 2, Math.floor(s));
	const f = s - i;
	return [0, 1, 2].map((k) => Math.round(stops[i][k] + (stops[i + 1][k] - stops[i][k]) * f)) as [number, number, number];
}

export const reducedMotion = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeWorker(): Worker {
	return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
}

// Start `fn` once, the first time the element comes within a screen of view
export function whenNear(elm: Element, fn: () => void): void {
	const io = new IntersectionObserver(
		(entries) => {
			if (entries.some((e) => e.isIntersecting)) {
				io.disconnect();
				fn();
			}
		},
		{ rootMargin: '400px 0px' },
	);
	io.observe(elm);
}

// A row of toggle buttons; returns a setter
export function choice<T extends string>(parent: HTMLElement, options: [T, string][], value: T, onPick: (v: T) => void): (v: T) => void {
	const wrap = document.createElement('span');
	wrap.className = 'h6-choice';
	parent.appendChild(wrap);
	const buttons = options.map(([v, label]) => {
		const b = document.createElement('button');
		b.textContent = label;
		b.addEventListener('click', () => {
			set(v);
			onPick(v);
		});
		wrap.appendChild(b);
		return [v, b] as const;
	});
	const set = (v: T): void => {
		for (const [k, b] of buttons) b.classList.toggle('on', k === v);
	};
	set(value);
	return set;
}

export function panelIn(parent: HTMLElement, title: string, cls = ''): HTMLElement {
	const p = document.createElement('div');
	p.className = `h6-panel ${cls}`;
	if (title) {
		const h = document.createElement('div');
		h.className = 'h6-panel-title';
		h.innerHTML = title;
		p.appendChild(h);
	}
	parent.appendChild(p);
	return p;
}

export function gridIn(parent: HTMLElement, cls: string): HTMLElement {
	const g = document.createElement('div');
	g.className = cls;
	parent.appendChild(g);
	return g;
}
