import { el, text } from '../../../overview/thumbs/svg';

// A figure body made of an SVG with viewBox W × H and canvases laid exactly over
// rectangles of it (positioned in percentages, so they scale with the SVG)
export function stage(body: HTMLElement, W: number, H: number): { svg: SVGSVGElement; canvas: (x: number, y: number, w: number, h: number, px: number) => HTMLCanvasElement } {
	const wrap = document.createElement('div');
	wrap.className = 'ud-stage';
	body.appendChild(wrap);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, wrap);
	const canvas = (x: number, y: number, w: number, h: number, px: number): HTMLCanvasElement => {
		const c = document.createElement('canvas');
		c.width = px;
		c.height = Math.round((px * h) / w);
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
	eq: '#e8dcb8',
};

export const label = (parent: Element, x: number, y: number, s: string, size = 11, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

export const serif = { 'font-family': 'Georgia, serif' };

export function axes(
	g: Element,
	box: { x0: number; x1: number; y0: number; y1: number },
	xt: [number, string][],
	yt: [number, string][],
	px: (v: number) => number,
	py: (v: number) => number,
): void {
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

// Hue for a direction, so that a vector and its negative share a colour
export const dirHue = (dx: number, dy: number): number => {
	const t = Math.atan2(dy, dx) / Math.PI;
	return ((t % 1) + 1) % 1;
};

export const hslCss = (h: number, s: number, l: number, a = 1): string => `hsla(${h * 360} ${s * 100}% ${l * 100}% / ${a})`;

export const big = (v: number): string => v.toLocaleString('en');

// Toggle-group of buttons; returns a setter that marks the active one
export function choice<T>(parent: HTMLElement, items: [string, T][], initial: T, onPick: (v: T) => void): (v: T) => void {
	const bs = items.map(([name, v]) => {
		const b = document.createElement('button');
		b.textContent = name;
		b.addEventListener('click', () => {
			mark(v);
			onPick(v);
		});
		parent.appendChild(b);
		return [b, v] as const;
	});
	const mark = (v: T): void => bs.forEach(([b, w]) => b.classList.toggle('on', w === v));
	mark(initial);
	return mark;
}
