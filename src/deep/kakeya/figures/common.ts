import { el, text } from '../../../overview/thumbs/svg';

// Shared pieces for the Kakeya figures: colours, labels, number formatting,
// a small plot frame with linear or logarithmic axes, and a canvas laid over
// a rectangle of an SVG.

export const C = {
	text: '#d6d6e0',
	muted: '#8a8a9a',
	dim: '#5c5c6c',
	grid: '#23232d',
	axis: '#3a3a48',
	gold: '#f2c14e',
	green: '#5fd3a6',
	blue: '#6fb3f2',
	red: '#f07a6e',
	violet: '#b48cf2',
	pink: '#e89bd0',
};

// One colour per configuration, used the same way on every figure
export const CONFIG_COLOR: Record<string, string> = {
	bush: C.gold,
	random: C.muted,
	perron: C.green,
	hairbrush: C.violet,
	product: C.green,
};

export const label = (parent: Element, x: number, y: number, s: string, size = 12, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

export const num = (v: number, d = 3): string => {
	if (!Number.isFinite(v)) return '∞';
	const a = Math.abs(v);
	const s = a !== 0 && (a >= 1e5 || a < 1e-3) ? a.toExponential(2).replace('e', '·10^').replace('+', '') : a.toFixed(d);
	return (v < 0 && Number(a.toFixed(d)) !== 0 ? '−' : '') + s;
};

export const frac = (d: number): string => `1/${Math.round(1 / d)}`;

export interface Frame {
	x: (v: number) => number;
	y: (v: number) => number;
	g: SVGGElement;
}

// A plot box at (x0, y0) of size w × h; ranges in data units (for log axes
// pass log values and say so in the tick labels)
export function frame(
	parent: Element,
	box: { x: number; y: number; w: number; h: number },
	xr: [number, number],
	yr: [number, number],
	ticks: { x: [number, string][]; y: [number, string][]; xLabel?: string; yLabel?: string },
): Frame {
	const g = el('g', {}, parent);
	const x = (v: number): number => box.x + ((v - xr[0]) / (xr[1] - xr[0])) * box.w;
	const y = (v: number): number => box.y + box.h - ((v - yr[0]) / (yr[1] - yr[0])) * box.h;
	el('rect', { x: box.x, y: box.y, width: box.w, height: box.h, fill: 'none', stroke: C.axis }, g);
	for (const [v, s] of ticks.x) {
		el('line', { x1: x(v), x2: x(v), y1: box.y, y2: box.y + box.h, stroke: C.grid }, g);
		label(g, x(v), box.y + box.h + 16, s, 11, C.muted, { 'text-anchor': 'middle' });
	}
	for (const [v, s] of ticks.y) {
		el('line', { x1: box.x, x2: box.x + box.w, y1: y(v), y2: y(v), stroke: C.grid }, g);
		label(g, box.x - 6, y(v) + 4, s, 11, C.muted, { 'text-anchor': 'end' });
	}
	if (ticks.xLabel) label(g, box.x + box.w / 2, box.y + box.h + 34, ticks.xLabel, 12, C.muted, { 'text-anchor': 'middle' });
	if (ticks.yLabel) label(g, box.x, box.y - 10, ticks.yLabel, 12, C.muted);
	return { x, y, g };
}

export const polyline = (parent: Element, pts: [number, number][], stroke: string, extra: Record<string, string | number> = {}): SVGPathElement =>
	el('path', { d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(''), fill: 'none', stroke, 'stroke-width': 2, ...extra }, parent);

// Canvases positioned over rectangles of an SVG with the given viewBox; both
// live in a relatively positioned wrapper so they scale together. Canvases
// sit under the SVG, which carries axes and labels.
export function svgWithCanvas(parent: HTMLElement, W: number, H: number, rects: { x: number; y: number; w: number; h: number; px: number }[]): { svg: SVGSVGElement; canvases: HTMLCanvasElement[] } {
	const wrap = document.createElement('div');
	wrap.className = 'kk-stage';
	parent.appendChild(wrap);
	const canvases = rects.map((rect) => {
		const canvas = document.createElement('canvas');
		canvas.width = rect.px;
		canvas.height = Math.round((rect.px * rect.h) / rect.w);
		Object.assign(canvas.style, { left: `${(rect.x / W) * 100}%`, top: `${(rect.y / H) * 100}%`, width: `${(rect.w / W) * 100}%`, height: `${(rect.h / H) * 100}%` });
		wrap.appendChild(canvas);
		return canvas;
	});
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, wrap);
	return { svg, canvases };
}

// Multiplicity → colour (0 transparent, then dark blue → gold on a log scale)
export function multColour(m: number, max: number): [number, number, number, number] {
	if (!m) return [0, 0, 0, 0];
	const t = Math.log(m) / Math.log(Math.max(2, max));
	const a = [40, 90, 150], b = [242, 193, 78];
	return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2]), 255];
}

// Defer work to the next macrotask, so long sequences can be chunked
export const later = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

// Runs once when the element first comes near the viewport
export function onceNear(el: Element, fn: () => void): void {
	const io = new IntersectionObserver(
		(es) => {
			if (es.some((e) => e.isIntersecting)) {
				io.disconnect();
				fn();
			}
		},
		{ rootMargin: '400px' },
	);
	io.observe(el);
}
