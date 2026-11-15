import { readout, slider, wideHost } from '../../../deep/figure';
import { ink, select, studyFigure } from '../../../deep/study';
import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { angleDefects, euler, incidentFaces, type Mesh, morseIndex, norm, ring, sub, surface, type SurfaceName, type V3 } from '../dec';

const W = 1100, H = 440;
const SURF: [SurfaceName, string, number][] = [['sphere', 'sphere', 10], ['torus', 'torus', 10], ['pretzel', 'genus two', 11]];

// Figure 2: three counts of χ that agree. V − E + F; the total angle defect
// over 2π (Gauss–Bonnet); maxima − saddles + minima of a height function
// (Morse, with Banchoff's discrete index). Shaking the vertices changes where
// the curvature sits and which vertices are critical, never the totals.
export function chiFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Three ways to count χ',
		`The Euler characteristic of a closed surface can be read off in three unrelated ways. <b>Combinatorics:</b> ${tex`V - E + F`}. <b>Curvature:</b> at each vertex the angle defect ${tex`K_v = 2\pi - \sum`} (angles), the discrete Gaussian curvature, and ${tex`\sum_v K_v = 2\pi\chi`} (discrete Gauss–Bonnet): when the triangle angles are added up face by face, the ${tex`\pi`} per triangle and the ${tex`2\pi`} per vertex leave exactly ${tex`2\pi(V - E + F)`}, because ${tex`3F = 2E`}. <b>Critical points:</b> for a height function on the vertices, a vertex is a maximum or a minimum if its neighbours are all lower or all higher, and a saddle if they go down, up, down, up around it; Banchoff's index ${tex`1 - \tfrac12(\text{sign changes})`} adds up to ${tex`\chi`} (discrete Morse theory). <b>Shake</b> moves every vertex at random: the curvature spreads into positive and negative parts, critical points appear in pairs, and the three totals do not move. <b>Tilt</b> changes the direction of the height.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A mesh with its critical points, and three counts of the Euler characteristic' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let which = 2, shake = 0, tilt = 0.35;
	let base: Mesh = surface(SURF[which][0], SURF[which][2]);
	select(fig.controls, 'surface', SURF.map((s) => s[1]), (i) => {
		which = i;
		base = surface(SURF[i][0], SURF[i][2]);
		draw();
	}).selectedIndex = which;
	slider(fig.controls, 'shake', { min: 0, max: 0.6, step: 0.01, value: shake, format: (v) => v.toFixed(2) }, (v) => ((shake = v), draw()));
	slider(fig.controls, 'tilt', { min: -1.2, max: 1.2, step: 0.01, value: tilt, format: (v) => `${Math.round((v * 180) / Math.PI)}°` }, (v) => ((tilt = v), draw()));

	// A fixed pseudo-random direction per vertex, so the shake is repeatable
	const jitter = (i: number): V3 => {
		const h = (k: number): number => {
			const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
			return 2 * (x - Math.floor(x)) - 1;
		};
		return [h(1), h(2), h(3)];
	};

	function draw(): void {
		g.replaceChildren();
		const mean = base.edges.reduce((s, [a, b]) => s + norm(sub(base.pos[a], base.pos[b])), 0) / base.edges.length;
		const m: Mesh = { ...base, pos: base.pos.map((p, i) => { const j = jitter(i); return [p[0] + shake * mean * j[0], p[1] + shake * mean * j[1], p[2] + shake * mean * j[2]] as V3; }) };
		const { defect } = angleDefects(m);
		const dir: V3 = [Math.sin(tilt), 0.25 * Math.sin(2 * tilt), Math.cos(tilt)];
		const height = m.pos.map((p, i) => p[0] * dir[0] + p[1] * dir[1] + p[2] * dir[2] + 1e-9 * i);
		const inc = incidentFaces(m);
		const kinds = { max: [] as number[], min: [] as number[], saddle: [] as number[], other: [] as number[] };
		let morse = 0;
		m.pos.forEach((_, v) => {
			const r = ring(m, v, inc[v]);
			if (!r) return;
			const idx = morseIndex(m, height, v, r);
			morse += idx;
			if (idx === 1) (r.every(([, , a]) => height[a] < height[v]) ? kinds.max : kinds.min).push(v);
			else if (idx === -1) kinds.saddle.push(v);
			else if (idx !== 0) kinds.other.push(v);
		});

		// Left: the mesh, projected
		const cx = 300, cy = 225, S = SURF[which][0] === 'sphere' ? 150 : 108;
		// turned 0.3 rad about the vertical, seen from 55° above the horizontal
		const ca = Math.cos(0.3), sa = Math.sin(0.3), ce = Math.cos(0.96), se = Math.sin(0.96);
		const proj = ([x, y, z]: V3): [number, number] => {
			const X = x * ca - y * sa, Y = x * sa + y * ca;
			return [cx + S * X, cy - S * (z * ce + Y * se)];
		};
		const P = m.pos.map(proj);
		el('path', { d: m.edges.map(([a, b]) => `M${P[a][0].toFixed(1)},${P[a][1].toFixed(1)}L${P[b][0].toFixed(1)},${P[b][1].toFixed(1)}`).join(''), stroke: '#3a3a4a', 'stroke-width': 0.6, fill: 'none' }, g);
		const mark = (vs: number[], color: string, shape: 'up' | 'down' | 'x'): void => {
			for (const v of vs) {
				const [x, y] = P[v];
				if (shape === 'x') el('path', { d: `M${x - 5},${y - 5}L${x + 5},${y + 5}M${x - 5},${y + 5}L${x + 5},${y - 5}`, stroke: color, 'stroke-width': 2.4 }, g);
				else el('path', { d: shape === 'up' ? `M${x},${y - 7}L${x + 6},${y + 4}L${x - 6},${y + 4}Z` : `M${x},${y + 7}L${x + 6},${y - 4}L${x - 6},${y - 4}Z`, fill: color }, g);
			}
		};
		mark(kinds.saddle, ink.gold, 'x');
		mark(kinds.max, ink.red, 'up');
		mark(kinds.min, ink.blue, 'down');
		mark(kinds.other, '#d88ce0', 'x');
		// the height direction
		const [hx, hy] = proj([0, 0, 0]), [tx, ty] = proj([dir[0] * 0.9, dir[1] * 0.9, dir[2] * 0.9]);
		el('line', { x1: 40 + (tx - hx) * 0.35, y1: 70 + (ty - hy) * 0.35, x2: 40, y2: 70, stroke: '#77778a', 'stroke-width': 1.5 }, g);
		text(g, 48, 74, 'up', { 'font-size': 11 });

		// Right: the three counts
		const X = 640;
		const V = m.pos.length, E = m.edges.length, F = m.tris.length, chi = euler(m);
		const pos = defect.reduce((s, k) => s + Math.max(k, 0), 0), neg = defect.reduce((s, k) => s + Math.min(k, 0), 0);
		const row = (y: number, title: string, eq: string, color = ink.text): void => {
			text(g, X, y, title, { 'font-size': 13, fill: ink.muted });
			text(g, X, y + 28, eq, { 'font-size': 20, fill: color, 'font-family': 'Georgia, serif' });
		};
		row(50, 'combinatorics', `V − E + F = ${V} − ${E} + ${F} = ${chi}`);
		row(140, 'curvature (Gauss–Bonnet)', `Σ K_v / 2π = ${((pos + neg) / (2 * Math.PI)).toFixed(10)}`);
		// the curvature budget: positive and negative parts as bars
		const scaleK = 380 / Math.max(pos, -neg, 1e-9);
		el('rect', { x: X, y: 182, width: pos * scaleK, height: 10, fill: ink.red, opacity: 0.8 }, g);
		el('rect', { x: X, y: 196, width: -neg * scaleK, height: 10, fill: ink.blue, opacity: 0.8 }, g);
		text(g, X + pos * scaleK + 6, 191, `+${(pos / (2 * Math.PI)).toFixed(3)} · 2π`, { 'font-size': 11 });
		text(g, X + -neg * scaleK + 6, 205, `${(neg / (2 * Math.PI)).toFixed(3)} · 2π`, { 'font-size': 11 });
		row(250, 'critical points of the height (Morse, Banchoff)', `${kinds.max.length} − ${kinds.saddle.length} + ${kinds.min.length}${kinds.other.length ? ' + …' : ''} = ${morse}`);
		text(g, X, 300, '▲ maxima    ✕ saddles    ▼ minima', { 'font-size': 12, fill: ink.muted });
		text(g, X, 350, `all three give χ = ${chi} = 2 − 2g, g = ${(2 - chi) / 2}`, { 'font-size': 15, fill: ink.gold });
		out.textContent = `${V} vertices · curvature total ${(pos + neg).toFixed(12)} = 2π·${chi} · ${kinds.max.length + kinds.min.length + kinds.saddle.length + kinds.other.length} critical vertices`;
	}
	draw();
}
