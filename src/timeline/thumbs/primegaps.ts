import { el, H, pathD, text, W, type Thumb } from '../../overview/thumbs/svg';
import { createCanvas, label } from '../illustrations/canvas';
import { primesUpTo, recordGaps } from '../illustrations/primes';

// Every gap between consecutive primes below 2·10⁶ (log scale in p), with the
// record gaps lit as a cursor sweeps right. Curves: the average gap log p and
// Cramér's (log p)². The 2026 bound concerns gaps far beyond any computation
// (its iterated logarithms are meaningless at this scale), so it is only quoted.
// The ~150k dots are drawn once into a canvas; an SVG overlay animates.
export const thumb: Thumb = (host) => {
	const wrap = document.createElement('div');
	wrap.style.cssText = 'position:relative;width:100%;height:100%';
	host.appendChild(wrap);
	const ctx = createCanvas(wrap);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', style: 'position:absolute;inset:0' }, wrap);

	const LIMIT = 2_000_000;
	const primes = primesUpTo(LIMIT);
	const records = recordGaps(primes).filter(([p]) => p >= 10);
	const X0 = 30, X1 = 304, Y0 = 26, Y1 = 138;
	const L0 = 1, L1 = Math.log10(LIMIT);
	const G_MAX = 220;
	const xOf = (p: number): number => X0 + ((Math.log10(p) - L0) / (L1 - L0)) * (X1 - X0);
	const yOf = (g: number): number => Y1 - (g / G_MAX) * (Y1 - Y0);

	// Static layer: background, axes, every gap as a faint dot
	ctx.fillStyle = '#0d0d12';
	ctx.fillRect(0, 0, W, H);
	ctx.fillStyle = 'rgba(130, 150, 200, 0.16)';
	for (let i = 3; i + 1 < primes.length; i++) {
		const p = primes[i];
		ctx.fillRect(xOf(p) - 0.3, yOf(primes[i + 1] - p) - 0.3, 0.6, 0.6);
	}
	ctx.strokeStyle = '#2a2a36';
	ctx.lineWidth = 0.8;
	ctx.beginPath();
	for (let e = 1; e <= 6; e++) {
		ctx.moveTo(xOf(10 ** e), Y1);
		ctx.lineTo(xOf(10 ** e), Y1 + 3);
	}
	ctx.moveTo(X0, Y1);
	ctx.lineTo(X1, Y1);
	ctx.stroke();
	for (let e = 2; e <= 6; e += 2) label(ctx, xOf(10 ** e), Y1 + 11, `10${'⁰¹²³⁴⁵⁶'[e]}`, '#5c5c6c', 7, 'center');
	for (const g of [50, 100, 150, 200]) label(ctx, X0 - 4, yOf(g) + 3, String(g), '#5c5c6c', 7, 'right');

	// Overlay: veil over the not-yet-swept part, curves, records, cursor
	const veil = el('rect', { y: Y0 + 44, height: Y1 - Y0 - 44, fill: '#0d0d12', 'fill-opacity': 0.9 }, svg);
	const curve = (f: (p: number) => number): string => {
		const xy: number[] = [];
		for (let k = 0; k <= 100; k++) {
			const p = 10 ** (L0 + ((L1 - L0) * k) / 100);
			xy.push(xOf(p), yOf(f(p)));
		}
		return pathD(xy);
	};
	el('path', { d: curve((p) => Math.log(p)), fill: 'none', stroke: '#5fad56', 'stroke-width': 1.1 }, svg);
	el('path', { d: curve((p) => Math.log(p) ** 2), fill: 'none', stroke: '#8a8fa8', 'stroke-width': 1.1, 'stroke-dasharray': '3 3' }, svg);
	const dots = records.map(([p, g]) => el('circle', { cx: xOf(p), cy: yOf(g), r: 1.9, fill: '#f2c14e' }, svg));
	const cursor = el('line', { y1: Y0 - 6, y2: Y1, stroke: '#fff', 'stroke-opacity': 0.3 }, svg);
	text(svg, 10, 14, 'gaps between primes < 2·10⁶', { 'font-size': 8.5 });
	const recordLabel = text(svg, 310, 14, '', { 'font-size': 8.5, fill: '#f2c14e', 'text-anchor': 'end' });
	el('line', { x1: 40, x2: 54, y1: 37, y2: 37, stroke: '#5fad56', 'stroke-width': 1.1 }, svg);
	text(svg, 58, 40, 'log p: average gap', { 'font-size': 7, fill: '#5fad56' });
	el('line', { x1: 40, x2: 54, y1: 49, y2: 49, stroke: '#8a8fa8', 'stroke-width': 1.1, 'stroke-dasharray': '3 3' }, svg);
	text(svg, 58, 52, "(log p)²: Cramér's guess for records", { 'font-size': 7, fill: '#8a8fa8' });
	el('circle', { cx: 47, cy: 61, r: 1.9, fill: '#f2c14e' }, svg);
	text(svg, 58, 64, 'record gaps', { 'font-size': 7, fill: '#f2c14e' });
	text(svg, 10, 163, 'proven 2026, infinitely often:', { 'font-size': 7.5 });
	text(svg, 10, 174, 'gap > c · log p · log log p / log log log log p', { 'font-size': 7.5, fill: '#e4e4ea' });

	return (time) => {
		const SWEEP = 9, HOLD = 3;
		const t = time % (SWEEP + HOLD);
		const cx = X0 + Math.min(1, t / SWEEP) * (X1 - X0);
		veil.setAttribute('x', cx.toFixed(1));
		veil.setAttribute('width', Math.max(0, X1 + 4 - cx).toFixed(1));
		cursor.setAttribute('x1', cx.toFixed(1));
		cursor.setAttribute('x2', cx.toFixed(1));
		let latest = -1;
		records.forEach(([p], i) => {
			const on = xOf(p) <= cx;
			dots[i].setAttribute('display', on ? 'inline' : 'none');
			if (on) latest = i;
		});
		recordLabel.textContent = latest >= 0 ? `record: ${records[latest][1]} after ${records[latest][0]}` : '';
	};
};
