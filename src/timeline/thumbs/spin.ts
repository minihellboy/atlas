import { createSvg, el, text, view, type Thumb } from '../../overview/thumbs/svg';
import { applyPair, d4Weights, dot, qexp, qmul, qunit, type Q } from '../../deep/spin/math';

// The 24-cell as 24 unit quaternions, coloured by the three inscribed
// 16-cells (the weights of V, S₊, S₋ of Spin(8)), turned by v ↦ q_L v q̄_R
// with q_L, q_R running at different speeds, and projected stereographically
// from −1. A deep hole of the 24-cell sits at the pole, so nothing starts at
// infinity. Edges join vertices at 60°.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const COLORS: Record<string, string> = { V: '#f2c14e', 'S+': '#5fd3a6', 'S-': '#6fb3f2' };
	const W = d4Weights();
	const c = qunit([-1, 1, 0, 0]); // c · (1 + i)/√2 = −1
	const V = W.map((w) => qmul(c, w.v2.map((x) => x / 2)));
	const edges: [number, number][] = [];
	for (let a = 0; a < 24; a++) for (let b = a + 1; b < 24; b++) if (Math.abs(dot(V[a], V[b]) - 0.5) < 1e-9) edges.push([a, b]);
	const edgePath = el('path', { stroke: '#8a90ad', 'stroke-opacity': 0.35, 'stroke-width': 0.7, fill: 'none' }, svg);
	const dots = W.map((w) => el('circle', { r: 2.6, fill: COLORS[w.rep] }, svg));
	text(svg, 202, 40, 'Spin(4) = S³ × S³', { 'font-size': 9.5, fill: '#e4e4ee' });
	text(svg, 202, 58, 'v ↦ q_L v q̄_R', { 'font-size': 9, fill: '#f2c14e' });
	text(svg, 202, 92, 'V', { 'font-size': 9, fill: COLORS.V });
	text(svg, 220, 92, 'S₊', { 'font-size': 9, fill: COLORS['S+'] });
	text(svg, 242, 92, 'S₋', { 'font-size': 9, fill: COLORS['S-'] });
	text(svg, 202, 106, 'triality: Spin(8)', { 'font-size': 8, fill: '#8a8a9a' });
	const angle = text(svg, 202, 136, '', { 'font-size': 8, fill: '#6a6a7a' });
	const cx = 104, cy = 90, S = 30;
	const p: number[] = [0, 0, 0];
	const nL = [0, 0, 1], nR = [1, 0, 0];
	const update = (time: number): void => {
		const tl = time * 0.3, tr = time * 0.12;
		const qL: Q = qexp(tl, nL), qR: Q = qexp(tr, nR);
		const pts = V.map((v) => {
			const w = applyPair(qL, qR, v);
			const s = 1 / (1 + w[0]);
			view(w[1] * s, w[3] * s, w[2] * s, 0.5 + time * 0.05, 0.3, p);
			const r = Math.hypot(w[1], w[2], w[3]) * s;
			return [cx + S * p[0], cy - S * p[1], r] as const;
		});
		let d = '';
		for (const [a, b] of edges) if (pts[a][2] < 2.6 && pts[b][2] < 2.6) d += `M${pts[a][0].toFixed(1)} ${pts[a][1].toFixed(1)}L${pts[b][0].toFixed(1)} ${pts[b][1].toFixed(1)}`;
		edgePath.setAttribute('d', d);
		pts.forEach(([x, y, r], i) => {
			dots[i].setAttribute('cx', x.toFixed(1));
			dots[i].setAttribute('cy', y.toFixed(1));
			dots[i].setAttribute('opacity', r < 2.6 ? '1' : '0');
		});
		const deg = (x: number): string => `${Math.round((((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 180 / Math.PI)}°`;
		angle.textContent = `θ_L = ${deg(tl)}, θ_R = ${deg(tr)}`;
	};
	// A static first frame, so the card reads before (or without) animation
	update(2);
	return update;
};
