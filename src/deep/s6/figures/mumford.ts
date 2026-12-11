import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';

const W = 1100, H = 470;
const EDGE = [ink.blue, ink.green, ink.red]; // directions e₁, e₂, e₁ − e₂
type Mode = 'all' | 'vertex' | 'edge' | 'triangle';

// Figure 12: the Mumford degeneration at t = ∞. Left, the ℤ²-periodic
// triangulation whose cone is the fan; right, the central fibre, a hexagon's
// toric surface with opposite sides glued.
export function mumfordFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 12',
		'The fibre at infinity: a tiling, and a hexagon glued to itself',
		`Left: the plane tiled by lattice triangles, invariant under ${tex`\Z^2`}. The cone over this tiling is the fan of an infinite toric threefold whose central fibre has one surface for each vertex, one curve for each edge and one point for each triangle. Each surface is the toric surface of the six rays around a vertex, the del Pezzo surface ${tex`dP_6`}, whose boundary is a hexagon of six ${tex`(-1)`}-curves. Dividing by ${tex`\Z^2`} leaves one vertex, three edges and two triangles (the shaded cell). Right: the result, one ${tex`dP_6`} with opposite sides of its hexagon identified, drawn as the moment polygon. The six corners become two triple points. Every other stratum contains a factor ${tex`\mathbb{C}^*`} and has Euler number 0, so ${tex`e(W) = 2`}: the entire Euler characteristic of ${tex`S^6`} sits in this one fibre.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The periodic triangulation and the glued hexagon' }, wideHost(fig.body, 760));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let mode: Mode = 'all';
	const MODES: [Mode, string, string][] = [
		['all', 'Everything', 'vertex ↔ surface, edge ↔ double curve, triangle ↔ triple point'],
		['vertex', '1 vertex', 'one vertex mod ℤ²  ↔  one component, dP₆: the open orbit (ℂ*)² has Euler number 0'],
		['edge', '3 edges', 'three edges mod ℤ²  ↔  three double curves ℙ¹, each through both triple points: three orbits ℂ*, Euler number 0'],
		['triangle', '2 triangles', 'two triangles mod ℤ²  ↔  two triple points: two fixed points, Euler number 1 + 1 = 2'],
	];
	const buttons = MODES.map(([m, label]) => button(fig.controls, label, () => { mode = m; draw(); }));

	// lattice point (i, j) ↦ picture, with basis e₁ = (1, 0), e₂ = (½, √3/2)
	const S = 78, OX = 230, OY = 250;
	const at = (i: number, j: number): [number, number] => [OX + S * (i + j / 2), OY - S * j * (Math.sqrt(3) / 2)];
	const pt = (p: [number, number]): string => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

	function draw(): void {
		buttons.forEach((b, i) => b.classList.toggle('on', MODES[i][0] === mode));
		g.replaceChildren();
		const on = (m: Mode): number => (mode === 'all' || mode === m ? 1 : 0.14);
		el('clipPath', { id: 's6-mum-clip' }, g).appendChild(el('rect', { x: 20, y: 40, width: 470, height: 410 }));
		const tile = el('g', { 'clip-path': 'url(#s6-mum-clip)' }, g);
		for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) {
			const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
			// the unit cell splits into an up triangle (a, b, c) and a down triangle (b, d, c)
			el('path', { d: `M${pt(a)}L${pt(b)}L${pt(c)}Z`, fill: ink.gold, opacity: 0.2 * on('triangle') }, tile);
			el('path', { d: `M${pt(b)}L${pt(d)}L${pt(c)}Z`, fill: '#b48cf2', opacity: 0.2 * on('triangle') }, tile);
		}
		for (let i = -5; i <= 6; i++) for (let j = -4; j <= 5; j++) {
			const a = at(i, j);
			const ends = [at(i + 1, j), at(i, j + 1), at(i + 1, j - 1)];
			ends.forEach((b, k) => el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: EDGE[k], 'stroke-width': 2.2, opacity: on('edge') }, tile));
		}
		for (let i = -5; i <= 6; i++) for (let j = -4; j <= 5; j++) {
			const a = at(i, j);
			el('circle', { cx: a[0], cy: a[1], r: 5.5, fill: ink.text, opacity: on('vertex') }, tile);
		}
		// one fundamental cell
		const [a, b, c, d] = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
		el('path', { d: `M${pt(a)}L${pt(b)}L${pt(d)}L${pt(c)}Z`, fill: 'rgba(255,255,255,0.08)', stroke: '#ffffff', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, tile);
		text(g, 28, 28, 'the tiling T of ℝ², periodic under ℤ²', { 'font-size': 14, fill: ink.text });

		// the hexagon: moment polygon of dP₆, sides coloured by the edge they are dual to
		const CX = 800, CY = 235, R = 150;
		const corner = (k: number): [number, number] => [CX + R * Math.cos((Math.PI / 3) * k + Math.PI / 6), CY - R * Math.sin((Math.PI / 3) * k + Math.PI / 6)];
		const hex = [0, 1, 2, 3, 4, 5].map(corner);
		el('path', { d: `M${hex.map(pt).join('L')}Z`, fill: 'rgba(228,228,238,0.07)', opacity: on('vertex'), stroke: 'none' }, g);
		text(g, CX, CY - 4, 'dP₆', { 'font-size': 22, 'text-anchor': 'middle', fill: ink.text, 'font-family': 'Georgia, serif', opacity: on('vertex') });
		text(g, CX, CY + 20, 'open orbit (ℂ*)²', { 'font-size': 13, 'text-anchor': 'middle', opacity: on('vertex') });
		for (let k = 0; k < 6; k++) {
			const [p, q] = [hex[k], hex[(k + 1) % 6]];
			const color = EDGE[k % 3];
			el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: on('edge') }, g);
			// arrows: opposite sides are identified by a translation, so they point the same way
			const dir = k < 3 ? 1 : -1;
			const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
			const ux = ((q[0] - p[0]) / R) * dir, uy = ((q[1] - p[1]) / R) * dir;
			el('path', { d: `M${(mx - 9 * ux - 6 * uy).toFixed(1)},${(my - 9 * uy + 6 * ux).toFixed(1)}L${(mx + 9 * ux).toFixed(1)},${(my + 9 * uy).toFixed(1)}L${(mx - 9 * ux + 6 * uy).toFixed(1)},${(my - 9 * uy - 6 * ux).toFixed(1)}`, fill: 'none', stroke: color, 'stroke-width': 2.4, opacity: on('edge') }, g);
		}
		hex.forEach((p, k) => el('circle', { cx: p[0], cy: p[1], r: 8, fill: k % 2 ? '#b48cf2' : ink.gold, stroke: '#0b0b0f', 'stroke-width': 2, opacity: on('triangle') }, g));
		text(g, 610, 28, 'the fibre W: opposite sides glued', { 'font-size': 14, fill: ink.text });
		const rows: [string, string, Mode][] = [
			['1 surface   (ℂ*)²   e = 0', ink.text, 'vertex'],
			['3 curves    ℂ*      e = 0', ink.blue, 'edge'],
			['2 points            e = 2', ink.gold, 'triangle'],
		];
		rows.forEach(([s, c, m], k) => text(g, 560 + k * 180, 440, s, { 'font-size': 12.5, fill: c, opacity: on(m), style: 'white-space:pre' }));
		out.textContent = MODES.find(([m]) => m === mode)![2] + (mode === 'all' ? '  ·  e(W) = 0 + 0 + 2 = 2' : '');
	}
	draw();
}
