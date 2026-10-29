import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { lopsided, triangles, type Lopsided } from '../math';

const W = 1100, H = 440;

export function lopsidedFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Lopsided sparse triangles = a few wanted entries of a thin matrix product',
		`Left: a tripartite graph with two big parts ${tex`A`} and ${tex`B`} and a small middle part ${tex`C`}. Right: ${tex`X`} records the ${tex`A`}–${tex`C`} edges, ${tex`Y`} the ${tex`C`}–${tex`B`} edges, so ${tex`(XY)[a,b]`} counts the triangles through the pair ${tex`a, b`}. Only the entries at ${tex`A`}–${tex`B`} edges are wanted (framed cells); the rest of the ${tex`n^2`} grid is never needed. Hover an edge or a cell.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const graphG = el('g', {}, svg);
	const matG = el('g', {}, svg);
	const hoverG = el('g', { 'pointer-events': 'none' }, svg);

	let n = 14, m = 3, density = 0.22, seed = 5;
	let g: Lopsided;
	let sweep = 0;
	let cells: Map<string, SVGRectElement> = new Map();
	let values: Map<string, SVGTextElement> = new Map();
	let edgeEls: Map<string, SVGLineElement> = new Map();

	const GA = { x: 90, y0: 70, y1: 410 }, GB = { x: 590, y0: 70, y1: 410 };
	const ay = (a: number): number => GA.y0 + (a / (n - 1)) * (GA.y1 - GA.y0);
	const cPos = (c: number): [number, number] => [340 + (c - (m - 1) / 2) * 50, 40];
	const C = 17; // matrix cell size

	function load(): void {
		g = lopsided(n, m, 0.3, 0.3, density, seed);
		sweep = 0;
		graphG.replaceChildren();
		matG.replaceChildren();
		cells = new Map();
		values = new Map();
		edgeEls = new Map();

		// Graph
		for (let a = 0; a < n; a++)
			for (let c = 0; c < m; c++) {
				const [cx, cy] = cPos(c);
				if (g.X[a][c]) el('line', { x1: GA.x, y1: ay(a), x2: cx, y2: cy, stroke: '#3f6f9a', 'stroke-opacity': 0.35 }, graphG);
				if (g.Y[c][a]) el('line', { x1: GB.x, y1: ay(a), x2: cx, y2: cy, stroke: '#7a5a9a', 'stroke-opacity': 0.35 }, graphG);
			}
		for (const [a, b] of g.W) {
			const line = el('line', { x1: GA.x, y1: ay(a), x2: GB.x, y2: ay(b), stroke: '#6a6a7a', 'stroke-opacity': 0.4, 'stroke-width': 1.2 }, graphG);
			line.style.cursor = 'pointer';
			line.addEventListener('mouseenter', () => highlight(a, b));
			line.addEventListener('mouseleave', () => highlight(-1, -1));
			edgeEls.set(`${a},${b}`, line);
		}
		for (let a = 0; a < n; a++) {
			el('circle', { cx: GA.x, cy: ay(a), r: 5, fill: '#4d8ac0' }, graphG);
			el('circle', { cx: GB.x, cy: ay(a), r: 5, fill: '#9a7ac0' }, graphG);
		}
		for (let c = 0; c < m; c++) {
			const [cx, cy] = cPos(c);
			el('circle', { cx, cy, r: 8, fill: '#f2c14e' }, graphG);
		}
		text(graphG, GA.x - 14, GA.y1 + 22, `A  (n = ${n})`, { 'font-size': 12, fill: '#4d8ac0' });
		text(graphG, GB.x - 30, GB.y1 + 22, `B  (n = ${n})`, { 'font-size': 12, fill: '#9a7ac0' });
		text(graphG, cPos(m - 1)[0] + 18, 44, `C  (n^ε = ${m})`, { 'font-size': 12, fill: '#f2c14e' });

		// Matrices: X (n × m) left of the product, Y (m × n) above it
		const PX = 1080 - n * C, PY = 50 + m * C + 14;
		const XX = PX - m * C - 14;
		text(matG, XX, PY - 8, 'X', { 'font-size': 12, fill: '#4d8ac0' });
		text(matG, PX - 16, 44, 'Y', { 'font-size': 12, fill: '#9a7ac0' });
		for (let a = 0; a < n; a++)
			for (let c = 0; c < m; c++) el('rect', { x: XX + c * C, y: PY + a * C, width: C - 2, height: C - 2, rx: 2, fill: g.X[a][c] ? '#3f6f9a' : '#16161e' }, matG);
		for (let c = 0; c < m; c++)
			for (let b = 0; b < n; b++) el('rect', { x: PX + b * C, y: 50 + c * C, width: C - 2, height: C - 2, rx: 2, fill: g.Y[c][b] ? '#7a5a9a' : '#16161e' }, matG);
		const wanted = new Set(g.W.map(([a, b]) => `${a},${b}`));
		for (let a = 0; a < n; a++)
			for (let b = 0; b < n; b++) {
				const key = `${a},${b}`;
				const want = wanted.has(key);
				const r = el('rect', { x: PX + b * C, y: PY + a * C, width: C - 2, height: C - 2, rx: 2, fill: want ? '#1c1c26' : '#101016', stroke: want ? '#8a8a9a' : 'none', 'stroke-width': 1 }, matG);
				if (want) {
					r.style.cursor = 'pointer';
					r.addEventListener('mouseenter', () => highlight(a, b));
					r.addEventListener('mouseleave', () => highlight(-1, -1));
					cells.set(key, r);
					values.set(key, text(matG, PX + b * C + (C - 2) / 2, PY + a * C + 12, '', { 'text-anchor': 'middle', 'font-size': 10, fill: '#0b0b0f', 'pointer-events': 'none' }));
				}
			}
		text(matG, PX, PY + n * C + 18, `XY: ${g.W.length} wanted of ${n * n} entries`, { 'font-size': 12, fill: '#8a8a9a' });
		update();
	}

	function update(): void {
		let tri = 0;
		g.W.forEach(([a, b], i) => {
			const key = `${a},${b}`;
			const done = i < sweep;
			const t = triangles(g, a, b);
			if (done && t > 0) tri++;
			cells.get(key)!.setAttribute('fill', !done ? '#1c1c26' : t > 0 ? `hsl(${45 - t * 8} 85% ${55 + t * 5}%)` : '#2a2a36');
			values.get(key)!.textContent = done ? String(t) : '';
			values.get(key)!.setAttribute('fill', t > 0 ? '#0b0b0f' : '#8a8a9a');
			edgeEls.get(key)!.setAttribute('stroke', done && t > 0 ? '#f2c14e' : '#6a6a7a');
			edgeEls.get(key)!.setAttribute('stroke-opacity', done && t > 0 ? '0.8' : '0.35');
		});
		status.textContent = `${Math.min(sweep, g.W.length)} / ${g.W.length} wanted entries computed · ${tri} edges in a triangle`;
	}

	function highlight(a: number, b: number): void {
		hoverG.replaceChildren();
		if (a < 0) return;
		el('line', { x1: GA.x, y1: ay(a), x2: GB.x, y2: ay(b), stroke: '#ffffff', 'stroke-width': 2.5 }, hoverG);
		for (let c = 0; c < m; c++) {
			if (!(g.X[a][c] && g.Y[c][b])) continue;
			const [cx, cy] = cPos(c);
			el('path', { d: `M${GA.x} ${ay(a)}L${cx} ${cy}L${GB.x} ${ay(b)}Z`, fill: 'rgba(242,193,78,0.12)', stroke: '#f2c14e', 'stroke-width': 2 }, hoverG);
		}
		const PX = 1080 - n * C, PY = 50 + m * C + 14, XX = PX - m * C - 14;
		el('rect', { x: XX - 2, y: PY + a * C - 2, width: m * C + 2, height: C + 2, fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }, hoverG);
		el('rect', { x: PX + b * C - 2, y: 48, width: C + 2, height: m * C + 2, fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }, hoverG);
		el('rect', { x: PX + b * C - 2, y: PY + a * C - 2, width: C + 2, height: C + 2, fill: 'none', stroke: '#fff', 'stroke-width': 2 }, hoverG);
		const t = triangles(g, a, b);
		text(hoverG, 340, 432, `(XY)[${a}, ${b}] = ${t}: ${t ? `${t} triangle${t > 1 ? 's' : ''} through this edge` : 'no triangle'}`, { 'font-size': 12, 'text-anchor': 'middle', fill: '#e4e4ee' });
	}

	button(fig.controls, 'New graph', () => {
		seed++;
		load();
	});
	slider(fig.controls, 'middle part', { min: 1, max: 6, step: 1, value: m }, (v) => {
		m = v;
		load();
	});
	slider(fig.controls, 'A–B density', { min: 0.05, max: 0.6, step: 0.05, value: density, format: (v) => v.toFixed(2) }, (v) => {
		density = v;
		load();
	});
	spacer(fig.controls);
	const status = readout(fig.controls);
	load();

	let acc = 0;
	whenVisible(svg, (_t, dt) => {
		acc += dt * 8;
		if (acc < 1) return;
		sweep += Math.floor(acc);
		acc %= 1;
		if (sweep > g.W.length + 24) sweep = 0;
		update();
	});
}
