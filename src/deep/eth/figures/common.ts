import { el, text } from '../../../overview/thumbs/svg';

// Shared drawing helpers for the ETH figures (same palette as the other deep dives)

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
	card: '#111117',
};

export const serif = { 'font-family': 'Georgia, serif' };

export const label = (parent: Element, x: number, y: number, s: string, size = 11, fill = C.muted, extra: Record<string, string | number> = {}): SVGTextElement =>
	text(parent, x, y, s, { 'font-size': size, fill, ...extra });

export interface Box {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
}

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

export const reducedMotion = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Compact numbers: 1234 → 1,234; 1.2e9 → 1.2·10⁹
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (s: string | number): string => String(s).replace(/[-0-9]/g, (ch) => SUP[ch]);

export function num(v: number, digits = 3): string {
	if (!isFinite(v)) return '∞';
	const a = Math.abs(v);
	if (a !== 0 && (a >= 1e6 || a < 1e-3)) {
		const e = Math.floor(Math.log10(a));
		return `${(v / 10 ** e).toFixed(1)}·10${sup(e)}`;
	}
	if (Number.isInteger(v) || a >= 1000) return Math.round(v).toLocaleString('en-US');
	return v.toPrecision(digits);
}

// n given as ln n: plain digits when small, 10^x or 10^(10^y) when huge
export function bigN(lnN: number): string {
	if (!isFinite(lnN)) return '∞';
	const x = lnN / Math.LN10;
	if (x < 6) return Math.floor(Math.exp(lnN)).toLocaleString('en-US');
	if (x < 1e6) return `10${sup(Math.round(x))}`;
	const y = Math.log10(x);
	return `10^(10${sup(y.toFixed(1).replace('.', '·'))})`.replace('·', '.');
}

export function ms(t: number): string {
	if (t < 1) return `${(t * 1000).toFixed(0)} µs`;
	if (t < 1000) return `${t.toFixed(t < 10 ? 1 : 0)} ms`;
	return `${(t / 1000).toFixed(2)} s`;
}

// Wall-clock for 2^bits operations at 10⁹ per second
export function wallClock(bits: number): string {
	if (!isFinite(bits)) return '∞';
	const sec = 2 ** Math.min(bits, 1000) / 1e9;
	if (bits > 1000) return `2^${num(bits, 3)} ops`;
	if (sec < 1e-6) return '< 1 µs';
	if (sec < 1e-3) return `${(sec * 1e6).toFixed(0)} µs`;
	if (sec < 1) return `${(sec * 1e3).toFixed(0)} ms`;
	if (sec < 120) return `${sec.toFixed(1)} s`;
	if (sec < 7200) return `${(sec / 60).toFixed(0)} min`;
	if (sec < 172800) return `${(sec / 3600).toFixed(0)} h`;
	if (sec < 3.15e7 * 2) return `${(sec / 86400).toFixed(0)} days`;
	const yr = sec / 3.156e7;
	if (yr < 1e6) return `${num(Math.round(yr))} years`;
	const uni = sec / 4.35e17;
	return uni < 1 ? `${num(yr)} years` : `${num(uni, 2)} universe ages`;
}
