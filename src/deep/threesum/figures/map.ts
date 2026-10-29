import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { figure, whenVisible } from '../../figure';

const W = 1100, H = 520;

interface Node {
	id: string;
	x: number;
	y: number;
	w: number;
	label: string;
	sub?: string;
	kind: 'algo' | 'core' | 'class' | 'gain' | 'hard' | 'untouched';
	info: string;
}

// Problems and reductions around the result (after Figure 1 of the paper).
// Edge u → v: u reduces to v, so a fast algorithm for v gives one for u.
const NODES: Node[] = [
	{ id: 'thin', x: 30, y: 200, w: 190, kind: 'algo', label: 'Sparse thin matrix product', sub: 'Theorem 1: N²/D^0.063', info: 'For polynomially bounded integer entries, D ≤ N^(1/18) and at most N²/√D wanted positions, Theorem 1 gives O(N²/D^0.063) operations. The broader D ≤ N^ε range, ε < 0.1204, has an existential saving γ > 0 depending on ε and the sparsity exponent; it does not retain the explicit 0.063.' },
	{ id: 'lop', x: 270, y: 200, w: 190, kind: 'core', label: 'Lopsided sparse triangle', sub: 'all edges, middle part n^ε', info: 'Two parts of n vertices and a middle part of n^ε (ε < 0.12): for every edge between the big parts, is it in a triangle? It is exactly the sparse thin matrix product with the edges as wanted entries.' },
	{ id: 'exact', x: 510, y: 200, w: 170, kind: 'class', label: 'Exact Triangle', sub: 'n^2.9983', info: 'Find a triangle whose edge weights sum to zero. Both 3SUM and APSP were known to reduce to it; the paper makes the step to lopsided instances deterministic by hashing weights modulo a prime.' },
	{ id: '3sum', x: 715, y: 90, w: 160, kind: 'class', label: '3SUM', sub: 'n^1.9992', info: 'Do three of n integers sum to zero? Known reductions (Pătraşcu; Kopelowitz–Pettie–Porat; Vassilevska Williams–Xu) send it to Exact Triangle. Equivalent forms such as Convolution 3SUM speed up with it.' },
	{ id: 'apsp', x: 715, y: 310, w: 160, kind: 'class', label: 'APSP', sub: 'n^2.9995', info: 'All-pairs shortest paths with polynomially bounded integer weights. Its subcubic-equivalent class (Vassilevska Williams–Williams 2010 and later) includes (min,+)-product, negative triangle, radius, median, betweenness centrality and replacement paths, so all of them become truly subcubic too.' },
	{ id: 'real', x: 510, y: 380, w: 170, kind: 'gain', label: 'Real-valued 3SUM, APSP', sub: 'n^1.998, n^2.998 expected', info: 'With real numbers and only additions, subtractions and comparisons: a reduction of Chan, Vassilevska Williams and Xu, based on Fredman\'s trick, goes to the counting version of the lopsided problem. Las Vegas randomized.' },
	{ id: 'geo', x: 905, y: 40, w: 185, kind: 'hard', label: '3SUM-hard geometry', sub: 'collinear points, …', info: 'Problems such as "are three of n points on a line?" were shown 3SUM-hard (Gajentaan–Overmars 1995). The reduction goes from 3SUM to them, so they get no speedup; they just lose the evidence that n² is optimal.' },
	{ id: 'cond', x: 905, y: 150, w: 185, kind: 'hard', label: 'Conditional lower bounds', sub: 'dynamic problems, …', info: 'Dozens of "no n^{2−ε} algorithm unless 3SUM fails" results, e.g. Pătraşcu\'s 2010 bounds for dynamic problems, now rest on a hypothesis that is false. Most still might be true; the evidence is gone.' },
	{ id: 'eq', x: 905, y: 310, w: 185, kind: 'gain', label: 'APSP-equivalent problems', sub: 'radius, median, …', info: 'Subcubic equivalence means a truly subcubic algorithm for one gives one for all: (min,+)-product, negative triangle, graph radius and median, betweenness centrality, replacement paths.' },
	{ id: 'untouched', x: 30, y: 380, w: 300, kind: 'untouched', label: 'Not refuted here: OV, OMv, k-SUM (k ≥ 4)', info: 'The 3SUM paper gives no refutation of these hypotheses. It also leaves SETH untouched, but the separate October 26 ETH claims would refute SETH if correct. OV does not follow from the failure of SETH: that implication only runs the other way.' },
];

const EDGES: [string, string, 'speed' | 'hard'][] = [
	['lop', 'thin', 'speed'],
	['exact', 'lop', 'speed'],
	['3sum', 'exact', 'speed'],
	['apsp', 'exact', 'speed'],
	['real', 'lop', 'speed'],
	['eq', 'apsp', 'speed'],
	['3sum', 'geo', 'hard'],
	['3sum', 'cond', 'hard'],
];

const COLORS: Record<Node['kind'], [string, string]> = {
	algo: ['#1f3b2f', '#5fd3a6'],
	core: ['#3d2f12', '#f2a54e'],
	class: ['#1b2c44', '#6fb3f2'],
	gain: ['#1b2c44', '#8ab4dc'],
	hard: ['#1c1c24', '#6a6a7a'],
	untouched: ['#16161c', '#4a4a5a'],
};

export function mapFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'Where the speedup flows',
		`An arrow ${tex`u \to v`} means ${tex`u`} reduces to ${tex`v`}: a fast algorithm for ${tex`v`} gives one for ${tex`u`}. Light travels against the arrows, from the new algorithm outwards. Grey arrows point the other way: those problems inherit no speedup, only lose their hardness evidence. Hover a box for details.`,
	);
	fig.controls.remove();
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const defs = el('defs', {}, svg);
	for (const [id, color] of [['arrow-s', '#5a6f8c'], ['arrow-h', '#4a4a5a']]) {
		const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
		el('path', { d: 'M0 0L10 5L0 10Z', fill: color }, m);
	}
	const byId = new Map(NODES.map((n) => [n.id, n]));
	const NH = 50;
	const anchor = (n: Node, toward: Node): [number, number] => {
		const cx = n.x + n.w / 2, cy = n.y + NH / 2;
		const dx = toward.x + toward.w / 2 - cx, dy = toward.y + NH / 2 - cy;
		const s = Math.min(Math.abs(n.w / 2 / (dx || 1e-9)), Math.abs(NH / 2 / (dy || 1e-9)));
		return [cx + dx * s, cy + dy * s];
	};

	const edgeEls = EDGES.map(([u, v, kind]) => {
		const a = byId.get(u)!, b = byId.get(v)!;
		const [x1, y1] = anchor(a, b);
		const [x2, y2] = anchor(b, a);
		const line = el('line', { x1, y1, x2, y2, stroke: kind === 'speed' ? '#5a6f8c' : '#4a4a5a', 'stroke-width': 1.6, 'marker-end': `url(#arrow-${kind === 'speed' ? 's' : 'h'})`, 'stroke-dasharray': kind === 'hard' ? '4 4' : '' }, svg);
		// Speedup pulses travel from v back to u
		const pulse = kind === 'speed' ? el('circle', { r: 4, fill: '#f2c14e' }, svg) : null;
		return { u, v, line, pulse, x1, y1, x2, y2 };
	});

	const info = el('foreignObject', { x: 30, y: 452, width: 1060, height: 64 }, svg);
	const infoDiv = document.createElement('div');
	infoDiv.style.cssText = 'font: 13px/1.5 system-ui, sans-serif; color: #b6b6c4;';
	info.appendChild(infoDiv);
	const show = (n: Node | null): void => {
		infoDiv.innerHTML = n ? `<b style="color:#eee">${n.label}.</b> ${n.info}` : '<span style="color:#6a6a7a">Hover a box to read what it is and how it connects.</span>';
		for (const e of edgeEls) e.line.setAttribute('stroke-opacity', !n || e.u === n.id || e.v === n.id ? '1' : '0.25');
	};

	for (const n of NODES) {
		const g = el('g', { style: 'cursor: default' }, svg);
		const [fill, stroke] = COLORS[n.kind];
		el('rect', { x: n.x, y: n.y, width: n.w, height: NH, rx: 8, fill, stroke, 'stroke-width': n.kind === 'algo' || n.kind === 'core' ? 2 : 1.2, 'stroke-dasharray': n.kind === 'untouched' ? '4 3' : '' }, g);
		text(g, n.x + n.w / 2, n.y + (n.sub ? 21 : 30), n.label, { 'text-anchor': 'middle', 'font-size': 13, fill: '#ececf4', 'font-family': 'system-ui, sans-serif' });
		if (n.sub) text(g, n.x + n.w / 2, n.y + 38, n.sub, { 'text-anchor': 'middle', 'font-size': 10.5, fill: stroke });
		g.addEventListener('mouseenter', () => show(n));
		g.addEventListener('mouseleave', () => show(null));
	}
	show(null);

	whenVisible(svg, (t) => {
		for (const [i, e] of edgeEls.entries()) {
			if (!e.pulse) continue;
			const s = ((t * 0.45 + i * 0.17) % 1);
			e.pulse.setAttribute('cx', String(e.x2 + (e.x1 - e.x2) * s));
			e.pulse.setAttribute('cy', String(e.y2 + (e.y1 - e.y2) * s));
			e.pulse.setAttribute('opacity', String(Math.sin(Math.PI * s) * 0.9));
		}
	});
}
