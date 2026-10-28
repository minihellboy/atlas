import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// KLS in the plane: a convex body (uniform measure is log-concave) cut in half
// by a line at every angle. For each angle, ratio = chord length / half the
// area, the line's isoperimetric cost. KLS says that in any dimension the best
// hyperplane is within a constant factor of the best cut of any shape.
const POLY: [number, number][] = [[-52, -38], [8, -54], [56, -22], [62, 18], [24, 50], [-34, 44], [-64, 4]];

function chord(px: number, py: number, nx: number, ny: number, off: number): [number, number, number, number] | null {
	// Line n·x = off; intersect with the polygon's edges
	const hits: [number, number][] = [];
	for (let i = 0; i < POLY.length; i++) {
		const [ax, ay] = POLY[i];
		const [bx, by] = POLY[(i + 1) % POLY.length];
		const da = nx * (ax + px) + ny * (ay + py) - off;
		const db = nx * (bx + px) + ny * (by + py) - off;
		if (da * db > 0 || da === db) continue;
		const s = da / (da - db);
		hits.push([ax + px + s * (bx - ax), ay + py + s * (by - ay)]);
	}
	return hits.length >= 2 ? [hits[0][0], hits[0][1], hits[1][0], hits[1][1]] : null;
}

export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const CX = 86, CY = 94;
	const inside = (x: number, y: number): boolean =>
		POLY.every(([ax, ay], i) => {
			const [bx, by] = POLY[(i + 1) % POLY.length];
			return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
		});
	const pts: [number, number][] = [];
	for (let y = -60; y <= 60; y += 3.2) for (let x = -70; x <= 70; x += 3.2) if (inside(x, y)) pts.push([x + CX, y + CY]);

	// Precompute the halving line and its cost for each angle in [0, π)
	const N = 180;
	const table = Array.from({ length: N }, (_, i) => {
		const a = (i / N) * Math.PI;
		const nx = Math.cos(a), ny = Math.sin(a);
		const proj = pts.map(([x, y]) => nx * x + ny * y).sort((p, q) => p - q);
		const off = proj[proj.length >> 1];
		const c = chord(CX, CY, nx, ny, off)!;
		const len = Math.hypot(c[2] - c[0], c[3] - c[1]);
		return { nx, ny, off, c, cost: len / (pts.length * 3.2 * 3.2 * 0.5) };
	});
	const min = table.reduce((m, r, i) => (r.cost < table[m].cost ? i : m), 0);
	const max = Math.max(...table.map((r) => r.cost));
	const lo = table[min].cost * 0.85;

	el('polygon', { points: POLY.map(([x, y]) => `${x + CX},${y + CY}`).join(' '), fill: '#16161e', stroke: '#4a4a60' }, svg);
	const dots = pts.map(([x, y]) => el('circle', { cx: x, cy: y, r: 0.9 }, svg));
	const cut = el('line', { stroke: '#f2c14e', 'stroke-width': 1.8 }, svg);

	const G = { x0: 186, x1: 308, y0: 40, y1: 128 };
	el('line', { x1: G.x0, x2: G.x1, y1: G.y1, y2: G.y1, stroke: '#3a3a48' }, svg);
	const gx = (i: number): number => G.x0 + (i / (N - 1)) * (G.x1 - G.x0);
	const gy = (v: number): number => G.y1 - ((v - lo) / (max - lo)) * (G.y1 - G.y0);
	el('path', { d: table.map((r, i) => `${i ? 'L' : 'M'}${gx(i).toFixed(1)} ${gy(r.cost).toFixed(1)}`).join(''), fill: 'none', stroke: '#6fb3f2', 'stroke-width': 1.2 }, svg);
	el('circle', { cx: gx(min), cy: gy(table[min].cost), r: 2.5, fill: '#5fd3a6' }, svg);
	const cursor = el('circle', { r: 2.5, fill: '#f2c14e' }, svg);
	text(svg, G.x0, G.y1 + 10, 'angle of the cut  0 → π', { 'font-size': 7.5, fill: '#5c5c6c' });
	text(svg, G.x0, G.y0 - 6, 'cost = boundary / mass', { 'font-size': 8, fill: '#6fb3f2' });

	text(svg, 10, 15, 'halving a convex body with flat cuts', { 'font-size': 8.5, fill: '#d6d6e0' });
	const label = text(svg, G.x0, 150, '', { 'font-size': 8 });
	text(svg, 10, 173, 'KLS: best flat cut ≥ c · best cut of any shape, c independent of n', { 'font-size': 7.5, fill: '#5fd3a6' });

	return (time) => {
		const i = Math.floor(((time / 9) % 1) * N);
		const r = table[i];
		cut.setAttribute('x1', r.c[0].toFixed(1));
		cut.setAttribute('y1', r.c[1].toFixed(1));
		cut.setAttribute('x2', r.c[2].toFixed(1));
		cut.setAttribute('y2', r.c[3].toFixed(1));
		pts.forEach(([x, y], j) => dots[j].setAttribute('fill', r.nx * x + r.ny * y < r.off ? '#3f6f9a' : '#7a5a9a'));
		cursor.setAttribute('cx', gx(i).toFixed(1));
		cursor.setAttribute('cy', gy(r.cost).toFixed(1));
		label.textContent = `cost ${r.cost.toFixed(3)} · best ${table[min].cost.toFixed(3)}`;
	};
};
