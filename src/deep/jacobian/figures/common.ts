import { el, text } from '../../../overview/thumbs/svg';

// Shared pieces for the Jacobian figures: colours, SVG labels, a stage that
// lays canvases under an SVG, and a checkerboard warp drawn through any map.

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

// The three sheets (preimages sorted by x) keep these colours on every figure
export const SHEET = ['#f07a6e', '#f2c14e', '#6fb3f2'];

export const label = (parent: Element, x: number, y: number, s: string, size = 11, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

export const serif = { 'font-family': 'Georgia, serif' };

// "−0.25" with a real minus sign
export const num = (v: number, d = 3): string => {
	if (!Number.isFinite(v)) return '∞';
	const s = Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? Math.abs(v).toExponential(2) : Math.abs(v).toFixed(d);
	return (v < 0 && Number(s) !== 0 ? '−' : '') + s;
};

export const vec = (v: ArrayLike<number>, d = 3): string => `(${Array.from(v, (x) => num(x, d)).join(', ')})`;

// A figure body made of an SVG with viewBox W × H and canvases laid exactly
// over rectangles of it (positioned in percentages, so they scale together)
export function stage(body: HTMLElement, W: number, H: number): { svg: SVGSVGElement; canvas: (x: number, y: number, w: number, h: number, px: number, py?: number) => HTMLCanvasElement } {
	const wrap = document.createElement('div');
	wrap.className = 'jac-stage';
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

// Shoelace area of a closed polygon [x0, y0, x1, y1, ...] (signed, counterclockwise > 0)
export function shoelace(xy: ArrayLike<number>): number {
	let s = 0;
	const n = xy.length / 2;
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		s += xy[2 * i] * xy[2 * j + 1] - xy[2 * j] * xy[2 * i + 1];
	}
	return s / 2;
}

// The boundary of the cell [x0, x0 + w] × [y0, y0 + h] pushed through f,
// k samples per side, counterclockwise
export function warpCell(f: (x: number, y: number, out: number[]) => number[], x0: number, y0: number, w: number, h: number, k: number): Float64Array {
	const out = new Float64Array(8 * k), p = [0, 0];
	let o = 0;
	const push = (x: number, y: number): void => {
		f(x, y, p);
		out[o++] = p[0];
		out[o++] = p[1];
	};
	for (let i = 0; i < k; i++) push(x0 + (w * i) / k, y0);
	for (let i = 0; i < k; i++) push(x0 + w, y0 + (h * i) / k);
	for (let i = 0; i < k; i++) push(x0 + w - (w * i) / k, y0 + h);
	for (let i = 0; i < k; i++) push(x0, y0 + h - (h * i) / k);
	return out;
}

export interface Grid {
	x0: number;
	y0: number;
	w: number; // whole domain
	h: number;
	nx: number;
	ny: number;
}

// Paint the grid's cells, pushed through f, on a canvas whose pixel (0, 0) is
// world (view.x0, view.y1); colour(i, j) gives each cell's fill
export function paintWarp(
	ctx: CanvasRenderingContext2D,
	f: (x: number, y: number, out: number[]) => number[],
	g: Grid,
	view: { x0: number; x1: number; y0: number; y1: number },
	colour: (i: number, j: number) => string,
	k = 8,
): void {
	const { width: W, height: H } = ctx.canvas;
	const sx = W / (view.x1 - view.x0), sy = H / (view.y1 - view.y0);
	ctx.clearRect(0, 0, W, H);
	const cw = g.w / g.nx, ch = g.h / g.ny;
	const lines = new Path2D();
	for (let j = 0; j < g.ny; j++)
		for (let i = 0; i < g.nx; i++) {
			const b = warpCell(f, g.x0 + i * cw, g.y0 + j * ch, cw, ch, k);
			const path = new Path2D();
			for (let t = 0; t < b.length; t += 2) path.lineTo((b[t] - view.x0) * sx, (view.y1 - b[t + 1]) * sy);
			path.closePath();
			ctx.fillStyle = colour(i, j);
			ctx.fill(path);
			lines.addPath(path);
		}
	ctx.strokeStyle = 'rgba(11, 11, 15, 0.55)';
	ctx.lineWidth = 0.8;
	ctx.stroke(lines);
}
