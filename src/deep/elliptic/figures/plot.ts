import { el, text } from '../../../overview/thumbs/svg';
import { ink } from '../../study';

// Minimal axes for the elliptic-curve figures: a plot box in a viewBox, linear
// maps, ticks and labels in SVG units

export interface Box {
	x0: number;
	y0: number;
	w: number;
	h: number;
}

export interface Axes {
	X: (v: number) => number;
	Y: (v: number) => number;
	box: Box;
}

export function axes(g: SVGElement, box: Box, xr: [number, number], yr: [number, number], opts: { xticks?: number[]; yticks?: number[]; xfmt?: (v: number) => string; yfmt?: (v: number) => string; xlabel?: string; ylabel?: string; grid?: boolean } = {}): Axes {
	const X = (v: number): number => box.x0 + ((v - xr[0]) / (xr[1] - xr[0])) * box.w;
	const Y = (v: number): number => box.y0 + box.h - ((v - yr[0]) / (yr[1] - yr[0])) * box.h;
	el('rect', { x: box.x0, y: box.y0, width: box.w, height: box.h, fill: 'none', stroke: ink.line }, g);
	const xf = opts.xfmt ?? String, yf = opts.yfmt ?? String;
	for (const t of opts.xticks ?? []) {
		if (opts.grid !== false) el('line', { x1: X(t), x2: X(t), y1: box.y0, y2: box.y0 + box.h, stroke: ink.line, 'stroke-opacity': 0.6 }, g);
		text(g, X(t), box.y0 + box.h + 16, xf(t), { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
	}
	for (const t of opts.yticks ?? []) {
		if (opts.grid !== false) el('line', { x1: box.x0, x2: box.x0 + box.w, y1: Y(t), y2: Y(t), stroke: ink.line, 'stroke-opacity': 0.6 }, g);
		text(g, box.x0 - 6, Y(t) + 4, yf(t), { 'font-size': 12, 'text-anchor': 'end', fill: ink.muted });
	}
	if (opts.xlabel) text(g, box.x0 + box.w / 2, box.y0 + box.h + 34, opts.xlabel, { 'font-size': 12, 'text-anchor': 'middle', fill: ink.muted });
	if (opts.ylabel) text(g, box.x0, box.y0 - 8, opts.ylabel, { 'font-size': 12, fill: ink.muted });
	return { X, Y, box };
}

export function polyline(g: SVGElement, pts: [number, number][], attrs: Record<string, string | number>): SVGPathElement {
	let d = '';
	for (const [x, y] of pts) if (Number.isFinite(x) && Number.isFinite(y)) d += `${d ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
	return el('path', { d, fill: 'none', ...attrs }, g);
}

// Shorten a long integer for display: 1234…5678 (n digits)
export function short(s: string, keep = 8): string {
	const neg = s.startsWith('-');
	const t = neg ? s.slice(1) : s;
	return (neg ? '−' : '') + (t.length <= 2 * keep + 3 ? t : `${t.slice(0, keep)}…${t.slice(-keep)}`);
}

export const superscript = (n: number): string => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)]).join('');

// Runs work(deadline) in idle slices until it returns true
export function chunked(work: () => boolean, onSlice: () => void): () => void {
	let stopped = false;
	const tick = (): void => {
		if (stopped) return;
		const end = performance.now() + 12;
		let done = false;
		while (!done && performance.now() < end) done = work();
		onSlice();
		if (!done) setTimeout(tick, 0);
	};
	setTimeout(tick, 0);
	return () => {
		stopped = true;
	};
}
