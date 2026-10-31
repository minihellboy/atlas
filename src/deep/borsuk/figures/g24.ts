import { el, text } from '../../../overview/thumbs/svg';
import { button, readout } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { bitHas, g24, gfName, isoIntersections, newScan, row, scanTriangles, srgCheck, triangleLocal, vand, vlist, type P3 } from '../math';

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const pstr = (p: P3): string => `(${p.map(gfName).join(' : ')})`;

// Figure 7: the G₂(4) graph built live from the projective plane over GF(16).
// Left: the 65 points of the Hermitian unital and the 15-sets T(A) of two
// vertices. Right: the common neighbourhood of a triangle, which is always the
// bipartite co-Heawood graph, so no clique has more than five vertices.
export function g24Figure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'The G₂(4) graph from the projective plane over GF(16), and why its cliques stop at 5',
		`Built in your browser: the field ${tex`\mathrm{GF}(16) = \mathbb{F}_2[\alpha]/(\alpha^4 + \alpha + 1)`}, the 273 points of the projective plane ${tex`\mathrm{PG}(2, 16)`}, the Hermitian form ${tex`h(u, w) = \sum u_i w_i^4`}, its 65 isotropic points (the <b>Hermitian unital</b>, the ring in the first panel) and 208 non-isotropic points. A vertex ${tex`A`} is a triple of pairwise orthogonal non-isotropic points; there are 416. The three lines through pairs of ${tex`A`} meet the unital in 15 points ${tex`T(A)`}, and ${tex`A \sim A'`} when ${tex`|T(A) \cap T(A')| = 3`} (Brouwer's model). Second panel: pick a triangle ${tex`u, v, w`}; the vertices adjacent to all three always number 14 and form a bipartite graph (edges only cross between the two columns). A bipartite graph has no triangle, so a clique has at most ${tex`3 + 2 = 5`} vertices. <i>Check every triangle</i> runs this test on all ${tex`416 \cdot 100 \cdot 36 / 6 = 249{,}600`} of them.`,
	);
	const g = g24();
	const srg = srgCheck(g);
	const inter = isoIntersections(g);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const lp = panel(grid, 'Two vertices on the unital');
	const rp = panel(grid, 'The common neighbours of a triangle');

	// Left: ring of 65 isotropic points
	const svgL = el('svg', { viewBox: '0 0 500 470', role: 'img', 'aria-label': 'Hermitian unital with two 15-point sets' }, lp);
	const RC = 175, CX = 250, CY = 215;
	el('circle', { cx: CX, cy: CY, r: RC, fill: 'none', stroke: '#24242e' }, svgL);
	const iso = g.isotropic.map((_, i) => {
		const a = -Math.PI / 2 + (2 * Math.PI * i) / 65;
		return el('circle', { cx: CX + RC * Math.cos(a), cy: CY + RC * Math.sin(a), r: 4 }, svgL);
	});
	const centre = [0, 1, 2].map((k) => text(svgL, CX, CY - 22 + k * 24, '', { 'font-size': 15, 'text-anchor': 'middle', fill: ink.text }));
	const triLines = [0, 1].map((k) => text(svgL, 10, 430 + k * 20, '', { 'font-size': 12, fill: k ? ink.blue : ink.gold }));

	// Right: the tower and the local graph
	const svgR = el('svg', { viewBox: '0 0 500 470', role: 'img', 'aria-label': 'Common neighbourhood of a triangle' }, rp);
	const tower = ['all vertices', 'N(u)', 'N(u) ∩ N(v)', 'N(u) ∩ N(v) ∩ N(w)'];
	const towerVals = tower.map((t, k) => {
		text(svgR, 10, 22 + k * 22, t, { 'font-size': 13, fill: ink.muted });
		const bar = el('rect', { x: 180, y: 10 + k * 22, height: 14, fill: [ink.muted, ink.gold, ink.blue, ink.green][k], 'fill-opacity': 0.7 }, svgR);
		const v = text(svgR, 0, 22 + k * 22, '', { 'font-size': 13, fill: ink.text });
		return { bar, v };
	});
	const localG = el('g', {}, svgR);
	const localNote = text(svgR, 250, 448, '', { 'font-size': 13, 'text-anchor': 'middle', fill: ink.muted });
	text(svgR, 250, 466, 'gold edge + u, v, w: a 5-clique', { 'font-size': 13, 'text-anchor': 'middle', fill: ink.gold });

	let u = 0, v = vlist(row(g, 0))[0];
	let tri: [number, number, number] = [0, v, vlist(vand(row(g, 0), row(g, v)))[0]];
	const out = readout(fig.controls);
	const scanOut = readout(fig.controls);
	scanOut.innerHTML = `srg check: ${srg.v} vertices, degrees {${srg.degrees}}, ${srg.edges.toLocaleString('en')} edges, λ ∈ {${srg.lambdas}}, μ ∈ {${srg.mus}} ✓ · |T ∩ T′| = 3 on all ${inter.adjacent[3].toLocaleString('en')} edges; ${Object.entries(inter.non).map(([s, c]) => `${s} on ${c.toLocaleString('en')}`).join(', ')} non-edges`;

	function paintPair(): void {
		const su = new Set(g.iso15[u]), sv = new Set(g.iso15[v]);
		iso.forEach((c, i) => {
			const a = su.has(i), b = sv.has(i);
			c.setAttribute('fill', a && b ? '#ffffff' : a ? ink.gold : b ? ink.blue : '#34344a');
			c.setAttribute('r', a && b ? '7' : a || b ? '5' : '3');
		});
		const both = g.iso15[u].filter((i) => sv.has(i)).length;
		const adj = bitHas(g.adj, u, v);
		centre[0].textContent = `|T(u) ∩ T(v)| = ${both}`;
		centre[1].textContent = adj ? 'adjacent: u ∼ v' : 'not adjacent';
		centre[1].setAttribute('fill', adj ? ink.green : ink.red);
		centre[2].textContent = adj ? '‖x_u − x_v‖² = 144' : '‖x_u − x_v‖² = 192 (the diameter)';
		centre[2].setAttribute('fill', ink.muted);
		triLines[0].textContent = `u = { ${g.vertices[u].map((i) => pstr(g.nonisotropic[i])).join(', ')} }`;
		triLines[1].textContent = `v = { ${g.vertices[v].map((i) => pstr(g.nonisotropic[i])).join(', ')} }`;
		out.textContent = `vertex ${u} (gold) and vertex ${v} (blue): 15 unital points each, ${both} shared (white)`;
	}

	function paintTriangle(): void {
		const [a, b, c] = tri;
		const sizes = [g.n, vlist(row(g, a)).length, vlist(vand(row(g, a), row(g, b))).length];
		const L = triangleLocal(g, a, b, c);
		sizes.push(L.common.length);
		towerVals.forEach(({ bar, v: t }, k) => {
			const w = (290 * sizes[k]) / g.n;
			bar.setAttribute('width', String(Math.max(2, w)));
			t.setAttribute('x', String(186 + Math.max(2, w)));
			t.textContent = String(sizes[k]);
		});
		localG.replaceChildren();
		const side = L.side ?? L.common.map((_, i) => i % 2);
		const cols = [0, 1].map((s) => L.common.map((_, i) => i).filter((i) => side[i] === s));
		const P = new Map<number, [number, number]>();
		cols.forEach((col, s) => col.forEach((i, k) => P.set(i, [s ? 370 : 130, 125 + k * (295 / Math.max(1, col.length - 1))])));
		const [ea, eb] = L.edges[0] ?? [-1, -1];
		for (const [i, j] of L.edges) {
			const [x1, y1] = P.get(i)!, [x2, y2] = P.get(j)!;
			const hi = i === ea && j === eb;
			el('line', { x1, y1, x2, y2, stroke: hi ? ink.gold : '#5a5a70', 'stroke-width': hi ? 3 : 1.2 }, localG);
		}
		for (const [i, [x, y]] of P) {
			el('circle', { cx: x, cy: y, r: 9, fill: i === ea || i === eb ? ink.gold : ink.green, stroke: '#0b0b0f' }, localG);
			text(localG, x + (x < 250 ? -16 : 16), y + 4, String(L.common[i]), { 'font-size': 11, 'text-anchor': x < 250 ? 'end' : 'start', fill: ink.muted });
		}
		const degs = [...new Set(L.degrees)];
		localNote.textContent = `${L.common.length} vertices, ${L.edges.length} edges, degrees {${degs}}, ${L.side ? 'bipartite: no triangle' : 'NOT bipartite'}`;
	}

	button(fig.controls, 'Adjacent pair', () => {
		u = Math.floor(Math.random() * g.n);
		v = pick(vlist(row(g, u)));
		paintPair();
	});
	button(fig.controls, 'Non-adjacent pair', () => {
		u = Math.floor(Math.random() * g.n);
		do v = Math.floor(Math.random() * g.n);
		while (v === u || bitHas(g.adj, u, v));
		paintPair();
	});
	button(fig.controls, 'New triangle', () => {
		const a = Math.floor(Math.random() * g.n);
		const b = pick(vlist(row(g, a)));
		const c = pick(vlist(vand(row(g, a), row(g, b))));
		tri = [a, b, c];
		paintTriangle();
	});
	const scanBtn = button(fig.controls, 'Check every triangle', () => {
		scanBtn.disabled = true;
		const s = newScan();
		const step = (): void => {
			scanTriangles(g, s, s.u + 12);
			scanOut.textContent = `checked ${s.triangles.toLocaleString('en')} triangles (vertex ${Math.min(s.u, g.n)} of ${g.n}) · common neighbourhoods of size {${[...s.commonSizes]}} · K₅ found: ${s.k5 ? 'yes' : 'not yet'} · K₆ found: ${s.k6 ? 'YES' : 'no'}`;
			if (!s.done) requestAnimationFrame(step);
			else {
				scanOut.innerHTML = `all <b>${s.triangles.toLocaleString('en')}</b> triangles checked: every common neighbourhood has ${[...s.commonSizes]} vertices and contains an edge but no triangle, so <b>ω(G₂(4)) = 5</b> ${s.k5 && !s.k6 ? '✓' : '✗'}`;
				scanBtn.disabled = false;
			}
		};
		step();
	});
	paintPair();
	paintTriangle();
}
