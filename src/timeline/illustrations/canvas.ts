// Shared helpers for canvas-based timeline thumbnails (no three.js). The
// canvas is 640×360 for crispness; drawing uses the 320×180 coordinates of
// the SVG thumbnails.

import { H, W } from '../../overview/thumbs/svg';

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function createCanvas(host: HTMLElement): CanvasRenderingContext2D {
	const canvas = document.createElement('canvas');
	canvas.width = W * 2;
	canvas.height = H * 2;
	host.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	ctx.setTransform(2, 0, 0, 2, 0, 0);
	return ctx;
}

export function clear(ctx: CanvasRenderingContext2D, color = '#0d0d12'): void {
	ctx.fillStyle = color;
	ctx.fillRect(0, 0, W, H);
}

export function label(ctx: CanvasRenderingContext2D, x: number, y: number, content: string, color = '#9a9aaa', size = 9, align: CanvasTextAlign = 'left'): void {
	ctx.font = `${size}px ${MONO}`;
	ctx.fillStyle = color;
	ctx.textAlign = align;
	ctx.textBaseline = 'alphabetic';
	ctx.fillText(content, x, y);
}

export function mulberry32(seed: number): () => number {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
