import { el, text } from '../../overview/thumbs/svg';
import { ink } from '../study';

// Small SVG plotting kit for the prime-gaps figures: linear or log axes with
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
