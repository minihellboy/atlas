import { el, text } from '../../../overview/thumbs/svg';

// Shared drawing for the Yang–Mills figures: the plaquette colour scale, the
// link glyph that shows all four components of a unit quaternion, and small
// plot frames with ticks.

// Re U_p ∈ [−1, 1] → colour. 1 (flat, no curvature) is a dark teal, 0 amber,
// −1 (a full 360° holonomy) deep red.
const STOPS: [number, [number, number, number]][] = [
	[1, [16, 44, 58]],
	[0.75, [28, 104, 112]],
	[0.4, [96, 170, 128]],
	[0, [232, 196, 106]],
	[-0.5, [224, 122, 79]],
	[-1, [150, 44, 58]],
];
export function plaqColor(w: number): string {
	const x = Math.max(-1, Math.min(1, w));
	for (let i = 1; i < STOPS.length; i++) {
		const [w1, c1] = STOPS[i - 1], [w2, c2] = STOPS[i];
		if (x >= w2) {
			const t = (w1 - x) / (w1 - w2);
			return `rgb(${c1.map((c, k) => Math.round(c + (c2[k] - c) * t)).join(',')})`;
		}
	}
	return 'rgb(150,44,58)';
}

// Colour for the z component of a quaternion's vector part: blue (−) to orange (+)
export function zColor(z: number): string {
	const t = Math.max(-1, Math.min(1, z));
	return t >= 0 ? `hsl(28 90% ${62 + 18 * (1 - t)}%)` : `hsl(205 85% ${62 + 18 * (1 + t)}%)`;
}

// Horizontal legend bar for plaqColor
export function plaqLegend(parent: Element, x: number, y: number, w: number, label = '½ Tr U_p = Re U_p'): void {
	const n = 40;
	for (let i = 0; i < n; i++) el('rect', { x: x + (i * w) / n, y, width: w / n + 0.5, height: 8, fill: plaqColor(-1 + (2 * (i + 0.5)) / n) }, parent);
	text(parent, x, y + 20, '−1', { 'font-size': 10, fill: '#8a8a9a' });
	text(parent, x + w / 2, y + 20, '0', { 'font-size': 10, fill: '#8a8a9a', 'text-anchor': 'middle' });
	text(parent, x + w, y + 20, '+1', { 'font-size': 10, fill: '#8a8a9a', 'text-anchor': 'end' });
	text(parent, x, y - 5, label, { 'font-size': 10, fill: '#8a8a9a' });
}

// A link glyph: the link itself (brightness = w = Re U), and at its midpoint
// an arrow showing the (x, y) part of U, coloured by z. The identity is a
// bright line with no arrow; −1 is a dark line with no arrow.
export interface Glyph {
	line: SVGLineElement;
	arrow: SVGPathElement;
	cx: number;
	cy: number;
	scale: number;
}
export function makeGlyph(parent: Element, x1: number, y1: number, x2: number, y2: number, width = 1.6, scale = 6): Glyph {
	const line = el('line', { x1, y1, x2, y2, 'stroke-width': width, 'stroke-linecap': 'round' }, parent);
	const arrow = el('path', { 'stroke-width': Math.max(1, width * 0.8), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
	return { line, arrow, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, scale };
}
export function setGlyph(g: Glyph, q: ArrayLike<number>): void {
	const w = q[0];
	g.line.setAttribute('stroke', `hsl(220 12% ${18 + 50 * (0.5 + 0.5 * w)}%)`);
	const ax = q[1] * g.scale, ay = -q[2] * g.scale; // SVG y points down
	const len = Math.hypot(ax, ay);
	if (len < 0.6) {
		g.arrow.setAttribute('d', '');
		return;
	}
	const ux = ax / len, uy = ay / len, h = Math.min(3.2, len * 0.45);
	const tx = g.cx + ax, ty = g.cy + ay;
	g.arrow.setAttribute(
		'd',
		`M${(g.cx - ax * 0.15).toFixed(1)} ${(g.cy - ay * 0.15).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}M${(tx - ux * h - uy * h * 0.7).toFixed(1)} ${(ty - uy * h + ux * h * 0.7).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${(tx - ux * h + uy * h * 0.7).toFixed(1)} ${(ty - uy * h - ux * h * 0.7).toFixed(1)}`,
	);
	g.arrow.setAttribute('stroke', zColor(q[3]));
}

// --- Plot frames ---------------------------------------------------------------

export interface Plot {
	g: SVGGElement;
	X: (v: number) => number;
	Y: (v: number) => number;
	x0: number;
	y0: number;
	w: number;
	h: number;
}

export interface PlotOpts {
	x0: number;
	y0: number;
	w: number;
	h: number;
	xmin: number;
	xmax: number;
	ymin: number;
	ymax: number;
	xticks: number[];
	yticks: number[];
	xlabel?: string;
	ylabel?: string;
	title?: string;
	logx?: boolean;
	logy?: boolean;
	xfmt?: (v: number) => string;
	yfmt?: (v: number) => string;
}

export function plotFrame(parent: Element, o: PlotOpts): Plot {
	const g = el('g', {}, parent);
	const tx = (v: number): number => (o.logx ? Math.log10(v) : v);
	const ty = (v: number): number => (o.logy ? Math.log10(v) : v);
	const X = (v: number): number => o.x0 + ((tx(v) - tx(o.xmin)) / (tx(o.xmax) - tx(o.xmin))) * o.w;
	const Y = (v: number): number => o.y0 + o.h - ((ty(v) - ty(o.ymin)) / (ty(o.ymax) - ty(o.ymin))) * o.h;
	const fx = o.xfmt ?? String, fy = o.yfmt ?? String;
	for (const v of o.yticks) {
		el('line', { x1: o.x0, x2: o.x0 + o.w, y1: Y(v), y2: Y(v), stroke: '#1e1e28' }, g);
		text(g, o.x0 - 6, Y(v) + 3, fy(v), { 'font-size': 10, 'text-anchor': 'end', fill: '#6a6a7a' });
	}
	for (const v of o.xticks) {
		el('line', { x1: X(v), x2: X(v), y1: o.y0, y2: o.y0 + o.h, stroke: '#1e1e28' }, g);
		text(g, X(v), o.y0 + o.h + 14, fx(v), { 'font-size': 10, 'text-anchor': 'middle', fill: '#6a6a7a' });
	}
	el('rect', { x: o.x0, y: o.y0, width: o.w, height: o.h, fill: 'none', stroke: '#2c2c38' }, g);
	if (o.xlabel) text(g, o.x0 + o.w, o.y0 + o.h + 30, o.xlabel, { 'font-size': 11, 'text-anchor': 'end', fill: '#8a8a9a' });
	if (o.ylabel) text(g, o.x0, o.y0 - 8, o.ylabel, { 'font-size': 11, fill: '#8a8a9a' });
	if (o.title) text(g, o.x0, o.y0 - 26, o.title, { 'font-size': 13, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	return { g, X, Y, x0: o.x0, y0: o.y0, w: o.w, h: o.h };
}

// Path through sampled points of f on [a, b] in plot coordinates, clipped to the frame
export function curvePath(p: Plot, f: (x: number) => number, a: number, b: number, n = 200, log = false): string {
	let d = '';
	let pen = false;
	for (let i = 0; i <= n; i++) {
		const x = log ? a * (b / a) ** (i / n) : a + ((b - a) * i) / n;
		const y = f(x);
		const Y = p.Y(y);
		if (!Number.isFinite(Y) || Y < p.y0 - 0.5 || Y > p.y0 + p.h + 0.5) {
			pen = false;
			continue;
		}
		d += `${pen ? 'L' : 'M'}${p.X(x).toFixed(1)} ${Y.toFixed(1)}`;
		pen = true;
	}
	return d;
}

// Legend entry: a short line or dot and a label
export function legend(parent: Element, x: number, y: number, color: string, label: string, dashed = false, dot = false): void {
	if (dot) el('circle', { cx: x + 9, cy: y - 4, r: 3.5, fill: color }, parent);
	else el('line', { x1: x, x2: x + 18, y1: y - 4, y2: y - 4, stroke: color, 'stroke-width': 2, 'stroke-dasharray': dashed ? '4 3' : '' }, parent);
	text(parent, x + 24, y, label, { 'font-size': 11, fill: '#b8b8c6' });
}

// Point with a vertical error bar
export function errPoint(parent: Element, x: number, y: number, ylo: number, yhi: number, color: string, r = 3.5, hollow = false): void {
	if (Number.isFinite(ylo) && Number.isFinite(yhi)) el('line', { x1: x, x2: x, y1: ylo, y2: yhi, stroke: color, 'stroke-width': 1.2 }, parent);
	el('circle', { cx: x, cy: y, r, fill: hollow ? '#111117' : color, stroke: color, 'stroke-width': 1.3 }, parent);
}
