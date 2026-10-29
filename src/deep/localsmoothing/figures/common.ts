import { el, text } from '../../../overview/thumbs/svg';

// Shared drawing helpers for the local smoothing figures: an SVG stage with
// canvases laid over rectangles of it, colours, labels and log/linear axes

// A figure body made of an SVG with viewBox W × H and canvases laid exactly over
// rectangles of it (positioned in percentages, so they scale with the SVG)
export function stage(body: HTMLElement, W: number, H: number): { svg: SVGSVGElement; canvas: (x: number, y: number, w: number, h: number, px: number, py?: number) => HTMLCanvasElement } {
	const wrap = document.createElement('div');
	wrap.className = 'lsm-stage';
	body.appendChild(wrap);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, wrap);
	const canvas = (x: number, y: number, w: number, h: number, px: number, py = Math.round((px * h) / w)): HTMLCanvasElement => {
		const c = document.createElement('canvas');
		c.width = px;
		c.height = py;
		Object.assign(c.style, { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
		wrap.insertBefore(c, svg);
		return c;
	};
	return { svg, canvas };
}

export const C = {
	text: '#d6d6e0',
	muted: '#8a8a9a',
	dim: '#5c5c6c',
	grid: '#1e1e28',
	axis: '#3a3a48',
	accent: '#f2c14e',
	green: '#5fd3a6',
	blue: '#6fb3f2',
	red: '#f07a6e',
	violet: '#b48cf2',
};

export const label = (parent: Element, x: number, y: number, s: string, size = 11, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

export const serif = { 'font-family': 'Georgia, serif' };

export type Box = { x0: number; x1: number; y0: number; y1: number };

// Axes frame with grid lines and tick labels
export function axes(g: Element, box: Box, xt: [number, string][], yt: [number, string][], px: (v: number) => number, py: (v: number) => number): void {
	for (const [v, s] of yt) {
		el('line', { x1: box.x0, x2: box.x1, y1: py(v), y2: py(v), stroke: C.grid }, g);
		label(g, box.x0 - 6, py(v) + 3, s, 10, C.dim, { 'text-anchor': 'end' });
	}
	for (const [v, s] of xt) {
		el('line', { x1: px(v), x2: px(v), y1: box.y0, y2: box.y1, stroke: C.grid }, g);
		label(g, px(v), box.y1 + 15, s, 10, C.dim, { 'text-anchor': 'middle' });
	}
	el('line', { x1: box.x0, x2: box.x1, y1: box.y1, y2: box.y1, stroke: C.axis }, g);
	el('line', { x1: box.x0, x2: box.x0, y1: box.y0, y2: box.y1, stroke: C.axis }, g);
}

// Linear map [a, b] → [A, B]
export const lin = (a: number, b: number, A: number, B: number) => (v: number): number => A + ((v - a) / (b - a)) * (B - A);

export const fmt = (v: number, d = 3): string => (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(1) : v.toFixed(d));

// Powers of ten as tick labels: 10^k
export const pow10 = (k: number): string => (k === 0 ? '1' : k === 1 ? '10' : `10${sup(k)}`);
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export const sup = (k: number): string => [...String(k)].map((c) => SUP[c] ?? c).join('');

// A segmented control: one button per option, one of them on
export function choice<T>(parent: HTMLElement, options: [T, string][], value: T, onPick: (v: T) => void): { set: (v: T) => void } {
	const wrap = document.createElement('span');
	wrap.className = 'lsm-choice';
	const buttons = options.map(([v, s]) => {
		const b = document.createElement('button');
		b.textContent = s;
		b.addEventListener('click', () => {
			set(v);
			onPick(v);
		});
		wrap.appendChild(b);
		return [v, b] as const;
	});
	const set = (v: T): void => {
		for (const [w, b] of buttons) b.classList.toggle('on', w === v);
	};
	set(value);
	parent.appendChild(wrap);
	return { set };
}
