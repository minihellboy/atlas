import { circuitCover } from '../../scenes/cycles/cdc';
import { petersen } from '../../scenes/cycles/graphs';
import { assignLanes, cyclePath, laneDirections } from '../../scenes/cycles/lanes';
import { createSvg, el, H, hsl, text, view, W, type Thumb } from '../../overview/thumbs/svg';

// The Petersen graph turning slowly while the cycles of a double cover (found
// by the same exact search as the lab demo: 5 cycles, the fewest possible)
// are drawn one after another, each edge in two lanes, until every edge
// carries two colors and its counter dot turns white
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const g = petersen();
	const { n, edges, pos } = g;
	const cover = circuitCover(n, edges, { order: 'fewest' });
	const cycles = cover ? cover.cycles : [];
	const lanes = assignLanes(cycles, edges.length);
	const dirs = laneDirections(pos, edges);
	const paths = cycles.map((c, i) => cyclePath(pos, c, lanes[i], dirs, 0.052, 0.13, 6, 4));
	const colors = cycles.map((_, i) => hsl(i / cycles.length + 0.95, 0.85, 0.62));

	const R = 62, cx = W / 2, cy = H / 2 + 6;
	const edgeLayer = el('g', { stroke: '#3a3f4e', 'stroke-width': 1.1, 'stroke-linecap': 'round' }, svg);
	const edgeLines = edges.map(() => el('line', {}, edgeLayer));
	const cycleLayer = el('g', { fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
	const strokes = cycles.map((_, i) => el('path', { stroke: colors[i] }, cycleLayer));
	const heads = cycles.map((_, i) => el('circle', { r: 2.6, fill: '#fff', stroke: colors[i], 'stroke-width': 1.2 }, svg));
	const dots = edges.map(() => el('circle', { r: 1.9 }, svg));
	const vertices = Array.from({ length: n }, () => el('circle', { r: 3, fill: '#d9dce4' }, svg));
	text(svg, 10, 15, 'cycle double cover · Petersen');
	const status = text(svg, 10, H - 8, '');
	const chipsX = W - 10 - cycles.length * 12;
	const chips = cycles.map((_, i) =>
		el('rect', { x: chipsX + i * 12, y: 7, width: 9, height: 9, rx: 2, fill: colors[i], opacity: 0.25 }, svg)
	);
	cycles.forEach((c, i) => text(svg, chipsX + i * 12 + 4.5, 14.2, String(c.verts.length), { 'font-size': 6.5, fill: '#0d0d12', 'text-anchor': 'middle' }));

	const DRAW = 1.5, GAP = 0.25, HOLD = 3;
	const PERIOD = cycles.length * (DRAW + GAP) + HOLD;
	const v: number[] = [];
	const sx = new Float64Array(n), sy = new Float64Array(n);
	const counts = new Int32Array(edges.length);

	return (time) => {
		const t = time % PERIOD;
		const yaw = time * 0.22;
		const pitch = 1.12 + 0.2 * Math.sin(time * 0.31);
		for (let i = 0; i < n; i++) {
			view(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2], yaw, pitch, v);
			sx[i] = cx + R * v[0];
			sy[i] = cy - R * v[1];
			vertices[i].setAttribute('cx', sx[i].toFixed(1));
			vertices[i].setAttribute('cy', sy[i].toFixed(1));
			vertices[i].setAttribute('opacity', (0.65 + 0.35 * Math.tanh(v[2] + 0.5)).toFixed(2));
		}
		edges.forEach(([a, b], e) => {
			const line = edgeLines[e];
			line.setAttribute('x1', sx[a].toFixed(1));
			line.setAttribute('y1', sy[a].toFixed(1));
			line.setAttribute('x2', sx[b].toFixed(1));
			line.setAttribute('y2', sy[b].toFixed(1));
		});

		counts.fill(0);
		const fade = t > PERIOD - 0.6 ? (PERIOD - t) / 0.6 : 1;
		let twice = 0;
		cycles.forEach((c, i) => {
			const p = Math.max(0, Math.min(1, (t - i * (DRAW + GAP)) / DRAW));
			const P = paths[i].points;
			const N = P.length / 3;
			const upto = p >= 1 ? N : Math.floor(p * N);
			let d = '';
			for (let k = 0; k < upto; k++) {
				view(P[3 * k], P[3 * k + 1], P[3 * k + 2], yaw, pitch, v);
				d += `${k ? 'L' : 'M'}${(cx + R * v[0]).toFixed(1)} ${(cy - R * v[1]).toFixed(1)}`;
				if (k === upto - 1 && p < 1) {
					heads[i].setAttribute('cx', (cx + R * v[0]).toFixed(1));
					heads[i].setAttribute('cy', (cy - R * v[1]).toFixed(1));
				}
			}
			if (p >= 1 && d) d += 'Z';
			strokes[i].setAttribute('d', d);
			strokes[i].setAttribute('opacity', fade.toFixed(2));
			heads[i].setAttribute('display', p > 0 && p < 1 && upto > 0 ? 'inline' : 'none');
			chips[i].setAttribute('opacity', p > 0 ? (p < 1 ? '1' : '0.85') : '0.25');
			c.edges.forEach((e, k) => {
				if (p >= paths[i].edgeMid[k]) counts[e]++;
			});
		});
		edges.forEach(([a, b], e) => {
			const dot = dots[e];
			dot.setAttribute('cx', ((sx[a] + sx[b]) / 2).toFixed(1));
			dot.setAttribute('cy', ((sy[a] + sy[b]) / 2).toFixed(1));
			dot.setAttribute('fill', counts[e] >= 2 ? '#ffffff' : counts[e] === 1 ? '#e8b04a' : '#2a2f3b');
			if (counts[e] >= 2) twice++;
		});
		status.textContent = twice === edges.length ? `✓ ${cycles.length} cycles · every edge exactly twice` : `edges covered twice: ${twice} / ${edges.length}`;
		status.setAttribute('fill', twice === edges.length ? '#7fe0a2' : '#9a9aaa');
	};
};
