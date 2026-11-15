import { button, readout, wideHost } from '../../../deep/figure';
import { ink, select, studyFigure } from '../../../deep/study';
import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';

const W = 1100, H = 460;
type P2 = [number, number];

// Figure 3: Whitney's interpolation turns one number per edge back into a
// vector field, linear on each triangle. Its tangential component along an
// edge is the same from both sides and integrates to the edge's number; its
// curl is constant on each triangle and equals dω / area. Click an edge to
// add 1 to it.
export function whitneyFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'From numbers on edges back to a field',
		`The stage stores a 1-form as one number per edge and draws it with Whitney's interpolation (1957): on a triangle with corners ${tex`a, b, c`} and barycentric coordinates ${tex`\lambda_a, \lambda_b, \lambda_c`}, ${tex`W\omega = \sum \omega_{ab}\,(\lambda_a \nabla\lambda_b - \lambda_b \nabla\lambda_a)`}, summed over the three edges. The field is linear on each triangle. Along an edge only that edge's term has a tangential component, so the tangential part is <b>the same from both sides</b> and integrates to ${tex`\omega_{ab}`}: the numbers are recovered exactly. The normal part may jump. The curl is constant on each triangle and equals ${tex`d\omega`} divided by the area (colour). Start from <b>one edge</b> to see a basis field: it lives in the two triangles that contain the edge, runs along the edge, and fades to zero at the opposite corners, with curl ${tex`\pm1`}/area in the two triangles. <b>Constant</b> is reproduced exactly, and <b>rotation</b> has the same curl everywhere. Click any edge to add 1 to it.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Whitney interpolation of a 1-cochain on a triangulated hexagon' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);

	// A hexagon of side 2 in the triangular lattice: 19 vertices, 24 triangles
	const pts: P2[] = [];
	const id = new Map<string, number>();
	for (let a = -2; a <= 2; a++)
		for (let b = -2; b <= 2; b++)
			if (Math.abs(a + b) <= 2) {
				id.set(`${a},${b}`, pts.length);
				pts.push([a + b / 2, (b * Math.sqrt(3)) / 2]);
			}
	const tris: [number, number, number][] = [];
	for (let a = -2; a <= 2; a++)
		for (let b = -2; b <= 2; b++) {
			const k = (x: number, y: number): number | undefined => id.get(`${x},${y}`);
			const up = [k(a, b), k(a + 1, b), k(a, b + 1)], dn = [k(a + 1, b), k(a + 1, b + 1), k(a, b + 1)];
			if (up.every((v) => v !== undefined)) tris.push(up as [number, number, number]);
			if (dn.every((v) => v !== undefined)) tris.push(dn as [number, number, number]);
		}
	const edges: [number, number][] = [];
	const eIndex = new Map<string, number>();
	const edgeOf = (a: number, b: number): number => {
		const key = `${Math.min(a, b)},${Math.max(a, b)}`;
		if (!eIndex.has(key)) (eIndex.set(key, edges.length), edges.push([Math.min(a, b), Math.max(a, b)]));
		return eIndex.get(key)!;
	};
	tris.forEach(([a, b, c]) => (edgeOf(a, b), edgeOf(b, c), edgeOf(c, a)));
	// ω along a → b
	let w = new Float64Array(edges.length);
	const along = (a: number, b: number): number => (a < b ? 1 : -1) * w[edgeOf(a, b)];
	let selected = edgeOf(id.get('0,0')!, id.get('1,0')!);

	const START = ['one edge', 'constant dx', 'rotation x dy − y dx', 'random'];
	let start = 0;
	const reset = (): void => {
		w = new Float64Array(edges.length);
		if (start === 0) w[selected] = 1;
		else
			edges.forEach(([a, b], e) => {
				const [p, q] = [pts[a], pts[b]];
				w[e] = start === 1 ? q[0] - p[0] : start === 2 ? p[0] * q[1] - p[1] * q[0] : Math.round((Math.sin(e * 91.7) * 43758.5) % 3);
			});
	};
	select(fig.controls, 'start from', START, (i) => ((start = i), reset(), draw())).selectedIndex = start;
	button(fig.controls, 'reset', () => (reset(), draw()));

	const S = 92, cx = 300, cy = 230;
	const sx = (p: P2): number => cx + S * p[0], sy = (p: P2): number => cy - S * p[1];
	const perp = (v: P2): P2 => [-v[1], v[0]];
	const area2 = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
	// ∇λ for each corner of a triangle (counter-clockwise)
	const grads = (t: [number, number, number]): P2[] => {
		const [a, b, c] = t.map((v) => pts[v]);
		const A2 = area2(a, b, c);
		return [[b, c], [c, a], [a, b]].map(([p, q]) => {
			const n = perp([q[0] - p[0], q[1] - p[1]]);
			return [n[0] / A2, n[1] / A2] as P2; // points from the opposite edge towards the corner
		});
	};
	const field = (t: [number, number, number], lam: number[]): P2 => {
		const gr = grads(t);
		let x = 0, y = 0;
		for (let i = 0; i < 3; i++) {
			const j = (i + 1) % 3, wij = along(t[i], t[j]);
			x += wij * (lam[i] * gr[j][0] - lam[j] * gr[i][0]);
			y += wij * (lam[i] * gr[j][1] - lam[j] * gr[i][1]);
		}
		return [x, y];
	};
	const ccw = tris.map((t) => (area2(pts[t[0]], pts[t[1]], pts[t[2]]) > 0 ? t : ([t[0], t[2], t[1]] as [number, number, number])));

	function draw(): void {
		g.replaceChildren();
		const dw = ccw.map((t) => along(t[0], t[1]) + along(t[1], t[2]) + along(t[2], t[0]));
		const area = Math.sqrt(3) / 4;
		const top = Math.max(1e-9, ...dw.map((x) => Math.abs(x)));
		ccw.forEach((t, k) => {
			const v = dw[k] / top;
			const col = v >= 0 ? `rgba(224,104,63,${(0.55 * Math.abs(v)).toFixed(3)})` : `rgba(61,123,217,${(0.55 * Math.abs(v)).toFixed(3)})`;
			el('polygon', { points: t.map((i) => `${sx(pts[i])},${sy(pts[i])}`).join(' '), fill: col, stroke: '#3a3a4a' }, g);
		});
		// Arrows on a barycentric grid in each triangle
		const fields: [P2, P2][] = [];
		for (const t of ccw)
			for (let i = 0; i <= 4; i++)
				for (let j = 0; i + j <= 4; j++) {
					const k = 4 - i - j;
					if (i === 0 || j === 0 || k === 0) continue;
					const lam = [i / 4, j / 4, k / 4];
					const p: P2 = [0, 1].map((d) => lam[0] * pts[t[0]][d] + lam[1] * pts[t[1]][d] + lam[2] * pts[t[2]][d]) as P2;
					fields.push([p, field(t, lam)]);
				}
		for (const t of ccw)
			for (const lam of [[1 / 3, 1 / 3, 1 / 3]]) {
				const p: P2 = [0, 1].map((d) => lam[0] * pts[t[0]][d] + lam[1] * pts[t[1]][d] + lam[2] * pts[t[2]][d]) as P2;
				fields.push([p, field(t, lam)]);
			}
		const vmax = Math.max(1e-9, ...fields.map(([, v]) => Math.hypot(...v)));
		for (const [p, v] of fields) {
			const L = Math.hypot(...v) / vmax;
			if (L < 0.02) continue;
			const len = 0.3 * S * Math.sqrt(L), ang = Math.atan2(-v[1], v[0]);
			const x0 = sx(p) - (Math.cos(ang) * len) / 2, y0 = sy(p) - (Math.sin(ang) * len) / 2, x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
			el('path', { d: `M${x0},${y0}L${x1},${y1}M${x1},${y1}L${x1 - 6 * Math.cos(ang - 0.45)},${y1 - 6 * Math.sin(ang - 0.45)}M${x1},${y1}L${x1 - 6 * Math.cos(ang + 0.45)},${y1 - 6 * Math.sin(ang + 0.45)}`, stroke: ink.green, 'stroke-width': 1.5, opacity: 0.4 + 0.6 * L }, g);
		}
		// Edges: clickable, labelled with their numbers
		edges.forEach(([a, b], e) => {
			const pa = pts[a], pb = pts[b];
			el('line', { x1: sx(pa), y1: sy(pa), x2: sx(pb), y2: sy(pb), stroke: e === selected ? ink.gold : '#5a5a6e', 'stroke-width': e === selected ? 3.5 : 1.2 }, g);
			const hitLine = el('line', { x1: sx(pa), y1: sy(pa), x2: sx(pb), y2: sy(pb), stroke: 'transparent', 'stroke-width': 14, style: 'cursor:pointer' }, g);
			hitLine.addEventListener('click', () => {
				selected = e;
				w[e] += 1;
				draw();
			});
			if (Math.abs(w[e]) > 1e-9 && Math.abs(w[e]) < 100) {
				const mx = (sx(pa) + sx(pb)) / 2, my = (sy(pa) + sy(pb)) / 2;
				text(g, mx, my - 4, `${+w[e].toFixed(2)}`, { 'font-size': 11, fill: e === selected ? ink.gold : ink.text, 'text-anchor': 'middle', 'paint-order': 'stroke', stroke: '#0e0e14', 'stroke-width': 3 });
			}
		});
		pts.forEach((p) => el('circle', { cx: sx(p), cy: sy(p), r: 3, fill: '#c8c8d4' }, g));

		// Right: checks on the selected edge
		const [a, b] = edges[selected];
		const pa = pts[a], pb = pts[b], tvec: P2 = [pb[0] - pa[0], pb[1] - pa[1]];
		const sides = ccw.filter((t) => t.includes(a) && t.includes(b)).map((t) => {
			const lam = t.map((v) => (v === a || v === b ? 0.5 : 0));
			const f = field(t, lam);
			return { tangential: f[0] * tvec[0] + f[1] * tvec[1], normal: f[0] * -tvec[1] + f[1] * tvec[0] };
		});
		const X = 640;
		const line = (y: number, s: string, color: string = ink.text, size = 14): void => void text(g, X, y, s, { 'font-size': size, fill: color });
		line(50, `the gold edge, from vertex ${a} to ${b}: ω = ${+w[selected].toFixed(6)}`, ink.gold, 15);
		line(84, 'at its midpoint, the field from each side:', ink.muted, 13);
		sides.forEach((s, i) => {
			line(110 + 46 * i, `side ${i + 1}: tangential ${s.tangential.toFixed(6)}`);
			line(130 + 46 * i, `        normal ${s.normal.toFixed(6)}`, ink.muted, 13);
		});
		line(220, sides.length === 2 ? `tangential parts agree: ${Math.abs(sides[0].tangential - sides[1].tangential) < 1e-12 ? 'yes, exactly' : 'no'}` : 'a boundary edge: one side only', ink.green);
		line(244, `and equal ω (the edge has length 1)`, ink.muted, 13);
		const curlCheck = ccw.map((t, k) => {
			// curl of the linear field = ∂y/∂x − ∂x/∂y, from two finite differences
			const c: P2 = [0, 1].map((d) => (pts[t[0]][d] + pts[t[1]][d] + pts[t[2]][d]) / 3) as P2;
			const at = (p: P2): P2 => {
				const A2 = area2(pts[t[0]], pts[t[1]], pts[t[2]]);
				const lam = [area2(p, pts[t[1]], pts[t[2]]) / A2, area2(pts[t[0]], p, pts[t[2]]) / A2, area2(pts[t[0]], pts[t[1]], p) / A2];
				return field(t, lam);
			};
			const h = 1e-4;
			const curl = (at([c[0] + h, c[1]])[1] - at([c[0] - h, c[1]])[1]) / (2 * h) - (at([c[0], c[1] + h])[0] - at([c[0], c[1] - h])[0]) / (2 * h);
			return Math.abs(curl - dw[k] / area);
		});
		line(300, `curl of the field on every triangle = dω / area`, ink.text);
		line(324, `largest difference over the 24 triangles: ${Math.max(...curlCheck).toExponential(1)}`, ink.muted, 13);
		line(370, 'colour: dω per triangle, orange positive, blue negative', ink.muted, 13);
		out.textContent = `${pts.length} vertices · ${edges.length} edges · ${tris.length} triangles · Σ dω = ${dw.reduce((s, x) => s + x, 0).toFixed(6)} = ∮ around the hexagon`;
	}
	reset();
	draw();
}
