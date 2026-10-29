import { el, text } from '../../../overview/thumbs/svg';

export const C = {
	text: '#d6d6e0',
	muted: '#8a8a9a',
	dim: '#5c5c6c',
	grid: '#1e1e28',
	axis: '#3a3a48',
	cell: '#16161e',
	accent: '#f2c14e',
	green: '#5fd3a6',
	blue: '#6fb3f2',
	red: '#f07a6e',
	violet: '#b48cf2',
};

// One colour per generator: a₀ violet, a₁ blue, a₂ green; b (square) blue, c (domino) amber
export const LETTER = [C.violet, C.blue, C.green];
export const SQ = C.blue, DOM = C.accent;

export const label = (parent: Element, x: number, y: number, s: string, size = 11, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

export const serif = { 'font-family': 'Georgia, serif' };
export const mid = { 'text-anchor': 'middle' };
export const end = { 'text-anchor': 'end' };

// Fill for an integer matrix entry: dark for exact zero, amber/blue by sign, brighter when larger
export function valueFill(x: number): string {
	if (x === 0) return C.cell;
	const l = Math.min(68, 34 + 9 * Math.log2(1 + Math.abs(x)));
	return `hsl(${x > 0 ? 38 : 205} 80% ${l}%)`;
}

// A row of small square cells drawn as one matrix; returns the cell rects
export function matrixTiles(parent: Element, x: number, y: number, n: number, cell: number): SVGRectElement[] {
	el('rect', { x: x - 2, y: y - 2, width: n * cell + 4, height: n * cell + 4, rx: 2, fill: 'none', stroke: C.axis }, parent);
	const cells: SVGRectElement[] = [];
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) cells.push(el('rect', { x: x + j * cell + 0.5, y: y + i * cell + 0.5, width: cell - 1, height: cell - 1, rx: 1, fill: C.cell }, parent));
	return cells;
}
