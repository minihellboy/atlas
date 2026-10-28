import { createSvg, el, pathD, text, type Thumb } from '../../overview/thumbs/svg';
import { addPoints, cubic, realRoots } from '../illustrations/elliptic';

// The real locus of y² = x³ + ax + b (always two components here, never
// singular: 4a³ + 27b² < 0 along the whole morph) and the chord-and-tangent
// group law: the line through P and Q meets the curve a third time at
// −(P+Q); reflecting in the x-axis gives P+Q.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = 92, cy = 92, S = 30;
	const X = (x: number): number => cx + S * x;
	const Y = (y: number): number => cy - S * y;

	el('line', { x1: 8, x2: 204, y1: cy, y2: cy, stroke: '#24242e' }, svg);
	el('line', { x1: cx, x2: cx, y1: 6, y2: 176, stroke: '#24242e' }, svg);
	const curve = el('path', { fill: 'none', stroke: '#8ab4dc', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, svg);
	const chord = el('line', { stroke: '#f2c14e', 'stroke-width': 1, 'stroke-opacity': 0.8 }, svg);
	const mirror = el('line', { stroke: '#e2574c', 'stroke-width': 1, 'stroke-dasharray': '2 2' }, svg);
	const dot = (color: string, name: string) => {
		const c = el('circle', { r: 2.8, fill: color, stroke: '#0d0d12', 'stroke-width': 0.8 }, svg);
		const t = text(svg, 0, 0, name, { fill: color, 'font-size': 8 });
		return { c, t };
	};
	const P = dot('#f2c14e', 'P');
	const Q = dot('#f2c14e', 'Q');
	const N = dot('#b0b0c0', '−(P+Q)');
	const R = dot('#e2574c', 'P+Q');
	const eq = text(svg, 10, 15, '', { 'font-size': 8.5 });

	const RX = 214;
	text(svg, RX, 40, 'E(Q) ≅ Zʳ ⊕ T', { fill: '#e4e4ea', 'font-size': 9.5 });
	text(svg, RX, 62, 'rank ≥ 31:', { fill: '#5fad56', 'font-size': 9.5 });
	text(svg, RX, 75, '31 independent', { 'font-size': 8.5 });
	text(svg, RX, 87, 'rational points', { 'font-size': 8.5 });
	text(svg, RX, 108, 'previous: 29', { 'font-size': 8, fill: '#6a6a7a' });
	text(svg, RX, 150, 'chord–tangent', { 'font-size': 8 });
	text(svg, RX, 161, 'law, real points', { 'font-size': 8 });
	text(svg, RX, 172, '(illustration)', { 'font-size': 8, fill: '#5c5c6c' });

	const place = (d: { c: SVGCircleElement; t: SVGTextElement }, x: number, y: number, dx = 4, dy = -4): void => {
		const ok = Math.abs(y) < 3.3 && x < 3.8;
		d.c.setAttribute('display', ok ? 'inline' : 'none');
		d.t.setAttribute('display', ok ? 'inline' : 'none');
		d.c.setAttribute('cx', X(x).toFixed(1));
		d.c.setAttribute('cy', Y(y).toFixed(1));
		d.t.setAttribute('x', (X(x) + dx).toFixed(1));
		d.t.setAttribute('y', (Y(y) + dy).toFixed(1));
	};

	return (time) => {
		const a = -1.9 + 0.3 * Math.sin(time * 0.31);
		const b = 0.15 + 0.5 * Math.sin(time * 0.23 + 0.7);
		const [e1, e2, e3] = realRoots(a, b);
		const xy: number[] = [];
		// Egg: e1 ≤ x ≤ e2, sampled densely near the roots
		for (let k = 0; k <= 40; k++) {
			const x = e1 + ((e2 - e1) * (1 - Math.cos((Math.PI * k) / 40))) / 2;
			xy.push(X(x), Y(Math.sqrt(Math.max(0, cubic(a, b, x)))));
		}
		for (let k = 40; k >= 0; k--) {
			const x = e1 + ((e2 - e1) * (1 - Math.cos((Math.PI * k) / 40))) / 2;
			xy.push(X(x), Y(-Math.sqrt(Math.max(0, cubic(a, b, x)))));
		}
		xy.push(NaN, NaN);
		// Unbounded branch: x = e3 + t²
		for (let k = -40; k <= 40; k++) {
			const t = (k / 40) * 1.6;
			const x = e3 + t * t;
			xy.push(X(x), Y(Math.sign(t) * Math.sqrt(Math.max(0, cubic(a, b, x)))));
		}
		curve.setAttribute('d', pathD(xy));
		eq.textContent = `y² = x³ ${a < 0 ? '−' : '+'} ${Math.abs(a).toFixed(2)}x ${b < 0 ? '−' : '+'} ${Math.abs(b).toFixed(2)}`;

		// P runs around the egg, Q sits on the unbounded branch
		const th = time * 0.7;
		const px = e1 + ((e2 - e1) * (1 - Math.cos(th))) / 2;
		const py = Math.sign(Math.sin(th) || 1) * Math.sqrt(Math.max(0, cubic(a, b, px)));
		const qx = e3 + 0.35 + 0.25 * Math.sin(time * 0.5);
		const qy = Math.sqrt(cubic(a, b, qx));
		const s = addPoints(px, py, qx, qy);

		// Chord across the plot
		const xa = -3, xb = 3.6;
		chord.setAttribute('x1', X(xa).toFixed(1));
		chord.setAttribute('y1', Y(py + s.slope * (xa - px)).toFixed(1));
		chord.setAttribute('x2', X(xb).toFixed(1));
		chord.setAttribute('y2', Y(py + s.slope * (xb - px)).toFixed(1));
		mirror.setAttribute('x1', X(s.x).toFixed(1));
		mirror.setAttribute('x2', X(s.x).toFixed(1));
		mirror.setAttribute('y1', Y(s.ny).toFixed(1));
		mirror.setAttribute('y2', Y(s.y).toFixed(1));
		place(P, px, py, -9, -4);
		place(Q, qx, qy, 5, 3);
		place(N, s.x, s.ny, 6, s.ny > 0 ? -5 : 10);
		place(R, s.x, s.y, 5, s.y > 0 ? -4 : 9);
	};
};
