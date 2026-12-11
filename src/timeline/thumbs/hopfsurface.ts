import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// The Hopf surface one dimension down: the punctured plane divided by a
// dilation. Dots drift outward along the spirals αˢz; a dot leaving through
// the outer circle of the annulus re-enters at the inner one, because the two
// circles are the same circle of the quotient torus. With ℍ ∖ 0 in place of
// ℂ ∖ 0 the circles are 3-spheres and the quotient is S¹ × S³.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cx = 92, cy = 92, R = 74, r = 26, twist = 0.9;
	el('circle', { cx, cy, r: R, fill: 'rgba(111,179,242,0.10)', stroke: '#6fb3f2', 'stroke-width': 1.3 }, svg);
	el('circle', { cx, cy, r, fill: '#0b0b0f', stroke: '#6fb3f2', 'stroke-width': 1.3 }, svg);
	const ARMS = 7, PER = 3;
	for (let k = 0; k < ARMS; k++) {
		let d = '';
		for (let i = 0; i <= 30; i++) {
			const s = i / 30, rad = r * (R / r) ** s, a = (2 * Math.PI * k) / ARMS + s * twist;
			d += `${i ? 'L' : 'M'}${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy - rad * Math.sin(a)).toFixed(1)}`;
		}
		el('path', { d, fill: 'none', stroke: '#3a4a6c', 'stroke-width': 0.8 }, svg);
	}
	const dots = Array.from({ length: ARMS * PER }, () => el('circle', { r: 2.4, fill: '#f2c14e' }, svg));
	const RX = 186;
	text(svg, RX, 30, '(ℍ ∖ 0) / 2^ℤ', { 'font-size': 11, fill: '#e4e4ea' });
	text(svg, RX, 46, '= S¹ × S³', { 'font-size': 11, fill: '#e4e4ea' });
	text(svg, RX, 74, 'compact, complex', { 'font-size': 9, fill: '#5fad56' });
	text(svg, RX, 88, 'b₁ = 1, b₂ = 0', { 'font-size': 9, fill: '#8ab4dc' });
	text(svg, RX, 102, 'no Kähler metric', { 'font-size': 9, fill: '#e2574c' });
	text(svg, RX, 130, 'fibres over ℙ¹:', { 'font-size': 8.5 });
	text(svg, RX, 142, 'the Hopf fibration', { 'font-size': 8.5 });
	text(svg, RX, 170, 'picture: ℂ ∖ 0', { 'font-size': 7.5, fill: '#5c5c6c' });
	return (time) => {
		dots.forEach((dot, i) => {
			const k = i % ARMS, s = (((time * 0.12 + Math.floor(i / ARMS) / PER) % 1) + 1) % 1;
			const rad = r * (R / r) ** s, a = (2 * Math.PI * k) / ARMS + s * twist;
			dot.setAttribute('cx', (cx + rad * Math.cos(a)).toFixed(1));
			dot.setAttribute('cy', (cy - rad * Math.sin(a)).toFixed(1));
		});
	};
};
