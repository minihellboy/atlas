import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// Local smoothing, schematically. Left: a circular wave front in the plane
// focusing to a point at t = 1 and spreading again; its amplitude grows like
// |1 − t|^(−1/2) towards the focus. Right: that amplitude against time. At a
// fixed time the solution can be this bad (Sobolev regularity is lost),
// while averaged over a time window (shaded) it is better behaved. Sogge's
// conjecture (1991) quantifies the gain: σ < 1/p derivatives for p ≥ 2n/(n−1).
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const CX = 74, CY = 92, R0 = 58;
	el('rect', { x: CX - 68, y: CY - 68, width: 136, height: 136, rx: 4, fill: '#101016', stroke: '#23232d' }, svg);
	const halo = el('circle', { cx: CX, cy: CY, fill: 'none', stroke: '#6fb3f2', 'stroke-opacity': 0.25 }, svg);
	const front = el('circle', { cx: CX, cy: CY, fill: 'none', stroke: '#6fb3f2' }, svg);
	const focus = el('circle', { cx: CX, cy: CY, r: 2, fill: '#f2c14e' }, svg);
	const tLabel = text(svg, CX - 62, CY - 56, '', { 'font-size': 8.5 });

	// Amplitude plot over t ∈ [0, 2]
	const GX = 160, GY = 34, GW = 150, GH = 96, CAP = 6;
	const amp = (t: number): number => Math.min(CAP, 1 / Math.sqrt(Math.abs(1 - t) + 0.028));
	const gx = (t: number): number => GX + (t / 2) * GW;
	const gy = (a: number): number => GY + GH - (a / CAP) * GH;
	el('line', { x1: GX, y1: GY + GH, x2: GX + GW, y2: GY + GH, stroke: '#3a3a48' }, svg);
	const band = el('rect', { y: GY, height: GH, fill: 'rgba(95,211,166,0.10)' }, svg);
	const pts: string[] = [];
	for (let i = 0; i <= 300; i++) pts.push(`${gx((2 * i) / 300)},${gy(amp((2 * i) / 300))}`);
	el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#6fb3f2', 'stroke-width': 1.2 }, svg);
	const avgLine = el('line', { stroke: '#5fd3a6', 'stroke-width': 1.6 }, svg);
	const cursor = el('line', { y1: GY, y2: GY + GH, stroke: '#f2c14e', 'stroke-opacity': 0.7 }, svg);
	text(svg, GX, GY - 8, 'amplitude at the focus vs t', { 'font-size': 8.5 });
	text(svg, gx(1), GY + GH + 11, 't = 1', { 'font-size': 8, 'text-anchor': 'middle' });
	text(svg, GX, GY + GH + 24, 'fixed t', { 'font-size': 8, fill: '#6fb3f2' });
	text(svg, GX + GW, GY + GH + 24, 'window mean', { 'font-size': 8, fill: '#5fd3a6', 'text-anchor': 'end' });
	text(svg, 10, 174, 'Sogge 1991: gain σ < 1/p, p ≥ 2n/(n−1) · claimed for all n', { 'font-size': 8, fill: '#9a9aaa' });

	// Mean of amp over a window of width 0.5, by sampling
	const mean = (a: number): number => {
		let s = 0;
		for (let i = 0; i < 64; i++) s += amp(a + ((i + 0.5) / 64) * 0.5);
		return s / 64;
	};

	return (time) => {
		const t = (time * 0.35) % 2;
		const r = Math.abs(1 - t) * R0;
		const a = amp(t);
		front.setAttribute('r', String(Math.max(0.5, r)));
		front.setAttribute('stroke-width', String(0.6 + a * 0.5));
		halo.setAttribute('r', String(Math.max(0.5, r)));
		halo.setAttribute('stroke-width', String(2 + a * 2));
		focus.setAttribute('r', String(1 + a * 0.9));
		focus.setAttribute('opacity', String(Math.min(1, a / CAP + 0.1)));
		tLabel.textContent = `t = ${t.toFixed(2)}`;
		cursor.setAttribute('x1', String(gx(t)));
		cursor.setAttribute('x2', String(gx(t)));
		const w0 = Math.min(1.5, Math.max(0, t - 0.25));
		band.setAttribute('x', String(gx(w0)));
		band.setAttribute('width', String(gx(w0 + 0.5) - gx(w0)));
		const m = mean(w0);
		avgLine.setAttribute('x1', String(gx(w0)));
		avgLine.setAttribute('x2', String(gx(w0 + 0.5)));
		avgLine.setAttribute('y1', String(gy(m)));
		avgLine.setAttribute('y2', String(gy(m)));
	};
};
