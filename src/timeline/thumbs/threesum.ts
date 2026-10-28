import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';
import { threeSumScan } from '../illustrations/threesum';

// 3SUM: do three of n integers sum to 0? The classic O(n²) scan: fix a[i],
// then walk two pointers inwards over the sorted rest. Zero-sum triples found
// so far are drawn as arcs. The 2026 algorithm beats n² for polynomially
// bounded integers (not shown: it is far subtler than this scan).
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const A = [-18, -17, -11, -9, -7, -1, 3, 5, 9, 10, 13, 15, 17, 22, 24, 25];
	const { steps, triples } = threeSumScan(A);
	const LY = 66, X0 = 18, X1 = 302;
	const xOf = (v: number): number => X0 + ((v + 19) / 45) * (X1 - X0);

	el('line', { x1: X0 - 6, x2: X1 + 6, y1: LY, y2: LY, stroke: '#3a3a48' }, svg);
	el('line', { x1: xOf(0), x2: xOf(0), y1: LY - 4, y2: LY + 4, stroke: '#6a6a7a' }, svg);
	const arcs = el('g', { fill: 'none', 'stroke-width': 1.2 }, svg);
	const dots = A.map((v, j) => {
		const c = el('circle', { cx: xOf(v), cy: LY, r: 3, fill: '#5b6b8c' }, svg);
		text(svg, xOf(v), LY - (j % 2 ? 16 : 8), String(v), { 'text-anchor': 'middle', 'font-size': 7, fill: '#6a6a7a' });
		return c;
	});
	const ptr = ['#e2574c', '#f2c14e', '#4d9de0'].map((color) => el('path', { fill: color }, svg));
	const eq = text(svg, 10, 15, '', { 'font-size': 9.5, fill: '#e4e4ea' });
	const counter = text(svg, 310, 15, '', { 'font-size': 8, 'text-anchor': 'end' });
	const foundLabel = text(svg, 10, 120, '', { 'font-size': 8, fill: '#5fad56' });

	text(svg, 10, 146, 'textbook scan: O(n²)', { 'font-size': 8.5 });
	text(svg, 10, 160, '2026, deterministic: O(n^1.9992)', { 'font-size': 8.5, fill: '#f2c14e' });
	text(svg, 10, 173, '(integers bounded by poly(n))', { 'font-size': 7.5, fill: '#5c5c6c' });
	text(svg, 310, 160, 'APSP: O(n^2.9995)', { 'font-size': 8, 'text-anchor': 'end', fill: '#8ab4dc' });

	const RATE = 7;
	const HOLD = 3;
	let drawn = -1;

	return (time) => {
		const total = steps.length / RATE + HOLD;
		const t = time % total;
		const k = Math.min(steps.length - 1, Math.floor(t * RATE));
		const s = steps[k];
		if (k < drawn) {
			arcs.replaceChildren();
			drawn = -1;
		}
		// Arcs for every triple found up to step k
		for (; drawn < k; drawn++) {
			const st = steps[drawn + 1];
			if (st.sum !== 0) continue;
			const [a, b, c] = [A[st.i], A[st.lo], A[st.hi]];
			const hue = (triples.findIndex((tr) => tr[0] === st.i && tr[1] === st.lo) * 0.17) % 1;
			const color = `hsl(${hue * 360 + 100} 60% 60%)`;
			for (const [p, q] of [[a, b], [b, c]]) {
				const r = (xOf(q) - xOf(p)) / 2;
				el('path', { d: `M${xOf(p)} ${LY + 4}A${r} ${Math.min(r, 30) * 0.9} 0 0 0 ${xOf(q)} ${LY + 4}`, stroke: color, 'stroke-opacity': 0.75 }, arcs);
			}
		}
		for (let j = 0; j < A.length; j++) dots[j].setAttribute('fill', j === s.i ? '#e2574c' : j === s.lo ? '#f2c14e' : j === s.hi ? '#4d9de0' : j < s.i ? '#2e3444' : '#5b6b8c');
		[s.i, s.lo, s.hi].forEach((j, m) => {
			const x = xOf(A[j]);
			const y = LY - 25;
			ptr[m].setAttribute('d', `M${x - 3.5} ${y - 5}L${x + 3.5} ${y - 5}L${x} ${y}Z`);
		});
		const fmt = (v: number): string => (v < 0 ? `(${v})` : String(v));
		eq.textContent = `${fmt(A[s.i])} + ${fmt(A[s.lo])} + ${fmt(A[s.hi])} = ${s.sum}${s.sum === 0 ? '  ✓' : s.sum < 0 ? '  → lo' : '  ← hi'}`;
		eq.setAttribute('fill', s.sum === 0 ? '#5fad56' : '#e4e4ea');
		counter.textContent = `n = ${A.length} · step ${k + 1} / ${steps.length}`;
		const found = steps.slice(0, k + 1).filter((x) => x.sum === 0).length;
		foundLabel.textContent = `${found} zero-sum triple${found === 1 ? '' : 's'} found`;
	};
};
