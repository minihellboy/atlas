import { createSvg, el, pathD, smooth, text, type Thumb } from '../../overview/thumbs/svg';

// The curves |x|ⁿ + |y|ⁿ = 1 (equal to xⁿ + yⁿ = 1 for even n) from the circle
// to the square. On the circle the rational points are dense: (a/c, b/c) for
// every Pythagorean triple, here all with c ≤ 150. For n ≥ 3 Fermat's Last
// Theorem leaves only the four points (±1, 0), (0, ±1).
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = 90, cy = 92, R = 70;

	// Primitive Pythagorean triples from Euclid's formula
	const triples: [number, number, number][] = [];
	for (let m = 2; m * m < 150; m++)
		for (let n = 1; n < m; n++) {
			if ((m - n) % 2 === 0 || gcd(m, n) !== 1) continue;
			const c = m * m + n * n;
			if (c <= 150) triples.push([m * m - n * n, 2 * m * n, c]);
		}
	triples.sort((p, q) => p[2] - q[2]);

	el('line', { x1: cx - R - 8, x2: cx + R + 8, y1: cy, y2: cy, stroke: '#1e1e28' }, svg);
	el('line', { x1: cx, x2: cx, y1: cy - R - 8, y2: cy + R + 8, stroke: '#1e1e28' }, svg);
	const curve = el('path', { fill: '#4d7ea8', 'fill-opacity': 0.08, stroke: '#8ab4dc', 'stroke-width': 1.5 }, svg);
	const dots = el('g', { fill: '#f2c14e' }, svg);
	for (const [a, b, c] of triples)
		for (const [p, q] of [[a, b], [b, a]])
			for (const sx of [1, -1]) for (const sy of [1, -1]) el('circle', { cx: cx + (sx * R * p) / c, cy: cy - (sy * R * q) / c, r: 1.3 }, dots);
	for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) el('circle', { cx: cx + R * x, cy: cy - R * y, r: 2.6, fill: '#e2574c' }, svg);
	const hi = el('circle', { r: 3.4, fill: 'none', stroke: '#fff', 'stroke-width': 1 }, svg);

	const nLabel = text(svg, 10, 15, '', { fill: '#e4e4ea', 'font-size': 9.5 });
	const RX = 186;
	text(svg, RX, 34, 'xⁿ + yⁿ = zⁿ', { fill: '#e4e4ea', 'font-size': 11 });
	const l1 = text(svg, RX, 58, '', { 'font-size': 8.5 });
	const l2 = text(svg, RX, 71, '', { 'font-size': 8.5 });
	const l3 = text(svg, RX, 84, '', { 'font-size': 8.5 });
	text(svg, RX, 134, 'Wiles–Taylor 1995', { 'font-size': 8 });
	text(svg, RX, 147, 'Lean, end to end ✓', { 'font-size': 8.5, fill: '#5fad56' });
	text(svg, RX, 160, '2026', { 'font-size': 8, fill: '#5fad56' });

	const STAGES = [2, 3, 4, 6, 12, 60];
	const HOLD = 2.4, MOVE = 1.2;
	const xy: number[] = [];

	return (time) => {
		const period = HOLD + MOVE;
		const cycle = (time / period) % STAGES.length;
		const i = Math.floor(cycle);
		const f = smooth(Math.max(0, ((cycle - i) * period - HOLD) / MOVE));
		const from = STAGES[i], to = STAGES[(i + 1) % STAGES.length];
		// Interpolate 1/n, so the morph is even across scales
		const n = 1 / (1 / from + (1 / to - 1 / from) * f);
		xy.length = 0;
		for (let k = 0; k < 160; k++) {
			const t = (2 * Math.PI * k) / 160;
			const c = Math.cos(t), s = Math.sin(t);
			xy.push(cx + R * Math.sign(c) * Math.abs(c) ** (2 / n), cy - R * Math.sign(s) * Math.abs(s) ** (2 / n));
		}
		curve.setAttribute('d', pathD(xy, true));
		const onCircle = Math.max(0, 1 - Math.abs(n - 2) * 3);
		dots.setAttribute('opacity', onCircle.toFixed(2));
		const shown = Math.abs(n - 2) < 0.02 ? 2 : n;
		nLabel.textContent = shown >= 59 ? '|x|ⁿ + |y|ⁿ = 1,  n → ∞' : `|x|ⁿ + |y|ⁿ = 1,  n = ${f > 0.01 && f < 0.99 ? shown.toFixed(1) : String(Math.round(shown))}`;

		const triple = triples[Math.floor(time * 1.2) % triples.length];
		if (onCircle > 0.5) {
			const [a, b, c] = triple;
			hi.setAttribute('cx', (cx + (R * a) / c).toFixed(1));
			hi.setAttribute('cy', (cy - (R * b) / c).toFixed(1));
			hi.setAttribute('display', 'inline');
			l1.textContent = 'n = 2: dense';
			l2.textContent = `(${a}/${c}, ${b}/${c})`;
			l3.textContent = `${a}² + ${b}² = ${c}²`;
			l1.setAttribute('fill', '#f2c14e');
		} else {
			hi.setAttribute('display', 'none');
			l1.textContent = 'n ≥ 3: only';
			l2.textContent = '(±1, 0), (0, ±1)';
			l3.textContent = 'are rational';
			l1.setAttribute('fill', '#e2574c');
		}
	};
};

function gcd(a: number, b: number): number {
	while (b) [a, b] = [b, a % b];
	return a;
}
