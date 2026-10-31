import { createSvg, el, hsl, pathD, text, view, type Thumb } from '../../overview/thumbs/svg';
import { add, coords, drifts, fibrePoint, orthogonalUnit, randomUnit, rng, scale, sigmaSlope, sliceBasis, split, subalgebraBasis, unit } from '../../scenes/hopf8/octo';

// Left: fibres of S¹⁵ → S⁸ over a 2-sphere, cut by a 3-sphere slice where
// they are circles, stereographically projected and turning in 4D. Right: the
// naive orbit (ua, ub) drifting off its fibre as u turns (red), while the
// octonionic line (ua, (ua)s) stays on it (green).
const SEG = 64;
const PER = 12;
const LATS = [-35, -65];

export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const p = add(scale(Math.cos(0.5), unit(8, 0)), scale(Math.sin(0.5), unit(8, 2)));
	const Wb = sliceBasis(8, 1, p);
	const circles: { c: number[][]; path: SVGPathElement }[] = [];
	// the circles through the far region are huge; keep them in the left panel
	const clip = el('clipPath', { id: 'hopf8-thumb-clip' }, el('defs', {}, svg));
	el('rect', { x: 0, y: 24, width: 176, height: 156 }, clip);
	const group = el('g', { 'clip-path': 'url(#hopf8-thumb-clip)' }, svg);
	LATS.forEach((latDeg, r) => {
		const lat = (latDeg * Math.PI) / 180;
		for (let i = 0; i < PER; i++) {
			const lon = (i / PER) * 2 * Math.PI + r * 0.25;
			const s = sigmaSlope(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat), 1, p);
			const c = Array.from({ length: SEG + 1 }, (_, k) => {
				const ph = (2 * Math.PI * k) / SEG;
				return coords(Wb, fibrePoint(s, add(scale(Math.cos(ph), unit(8, 0)), scale(Math.sin(ph), unit(8, 1))))).c;
			});
			circles.push({ c, path: el('path', { fill: 'none', stroke: hsl(i / PER, 0.8, 0.45 + 0.15 * r), 'stroke-width': 1, 'stroke-opacity': 0.9 }, group) });
		}
	});
	text(svg, 8, 16, 'S¹⁵ → S⁸, a 3-sphere slice');

	// Drift plot
	const X0 = 186, X1 = 312, Y0 = 136, Y1 = 46;
	const r = rng(3);
	const [a, b] = split(randomUnit(16, r));
	const basis = subalgebraBasis(a, b);
	const w = orthogonalUnit(basis, 8)!;
	const N = 90;
	const naive: number[] = [], line: number[] = [];
	for (let i = 0; i <= N; i++) {
		const th = (2 * Math.PI * i) / N;
		const d = drifts(a, b, add(scale(Math.cos(th), unit(8, 0)), scale(Math.sin(th), w)));
		naive.push(d.naive);
		line.push(d.line);
	}
	const top = Math.max(...naive) * 1.1;
	const X = (i: number): number => X0 + ((X1 - X0) * i) / N;
	const Y = (v: number): number => Y0 - ((Y0 - Y1) * v) / top;
	el('line', { x1: X0, y1: Y0, x2: X1, y2: Y0, stroke: '#3a3a4c' }, svg);
	el('path', { d: pathD(line.flatMap((v, i) => [X(i), Y(v)])), fill: 'none', stroke: '#5fd3a6', 'stroke-width': 2.2 }, svg);
	el('path', { d: pathD(naive.flatMap((v, i) => [X(i), Y(v)])), fill: 'none', stroke: '#f07a6e', 'stroke-width': 1.5 }, svg);
	const dotN = el('circle', { r: 3, fill: '#f07a6e' }, svg);
	const dotL = el('circle', { r: 3, fill: '#5fd3a6' }, svg);
	text(svg, X0, 30, 'drift off the fibre', { fill: '#e4e4ee' });
	text(svg, X0, 154, '(ua, ub)', { fill: '#f07a6e' });
	text(svg, X0 + 58, 154, '(ua, (ua)s)', { fill: '#5fd3a6' });
	text(svg, X0, 168, 'u = cos θ + sin θ w', { 'font-size': 8 });

	const v: number[] = [];
	return (time) => {
		const th = time * 0.25;
		const ct = Math.cos(th), st = Math.sin(th), c6 = Math.cos(th * 0.61), s6 = Math.sin(th * 0.61);
		for (const { c, path } of circles) {
			const xy: number[] = [];
			for (const q of c) {
				// rotate in the (c0, c2) and (c1, c3) planes, then stereographic from c0 = 1
				const w0 = ct * q[0] - st * q[2], w2 = st * q[0] + ct * q[2];
				const w1 = c6 * q[1] - s6 * q[3], w3 = s6 * q[1] + c6 * q[3];
				const d = 1 - w0;
				if (d < 0.04) {
					xy.push(NaN, NaN);
					continue;
				}
				view(w2 / d, w1 / d, w3 / d, time * 0.1, 0.45, v);
				xy.push(90 + 30 * v[0], 104 - 30 * v[1]);
			}
			path.setAttribute('d', pathD(xy));
		}
		const i = Math.floor((time * 12) % (N + 1));
		dotN.setAttribute('cx', X(i).toFixed(1));
		dotN.setAttribute('cy', Y(naive[i]).toFixed(1));
		dotL.setAttribute('cx', X(i).toFixed(1));
		dotL.setAttribute('cy', Y(line[i]).toFixed(1));
	};
};
