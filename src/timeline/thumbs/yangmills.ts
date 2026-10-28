import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// SU(2) lattice gauge theory in 2D: every link carries a unit quaternion U.
// A plaquette multiplies the four links around a square, U_p = U₁U₂U₃⁻¹U₄⁻¹;
// the Wilson action is β Σ (1 − Re U_p). Metropolis updates at a coupling β
// that sweeps up and down: larger β, plaquettes closer to the identity.
// A 2D toy for the 4D theory whose continuum existence is claimed.
type Q = [number, number, number, number]; // w, x, y, z

const mul = (a: Q, b: Q): Q => [
	a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
	a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
	a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
	a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const inv = (a: Q): Q => [a[0], -a[1], -a[2], -a[3]];
const norm = (a: Q): Q => {
	const l = Math.hypot(...a);
	return [a[0] / l, a[1] / l, a[2] / l, a[3] / l];
};

export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const NX = 11, NY = 8, C = 16, OX = 14, OY = 34;
	const random = (eps: number): Q => norm([1, eps * (Math.random() - 0.5), eps * (Math.random() - 0.5), eps * (Math.random() - 0.5)]);
	// links[d][x + NX * y], d = 0 along x, d = 1 along y; periodic
	const links: Q[][] = [0, 1].map(() => Array.from({ length: NX * NY }, () => random(6)));
	const at = (x: number, y: number): number => ((x + NX) % NX) + NX * ((y + NY) % NY);
	const plaq = (x: number, y: number): number =>
		mul(mul(links[0][at(x, y)], links[1][at(x + 1, y)]), mul(inv(links[0][at(x, y + 1)]), inv(links[1][at(x, y)])))[0];

	const squares = Array.from({ length: NX * NY }, (_, i) =>
		el('rect', { x: OX + (i % NX) * C + 1.5, y: OY + Math.floor(i / NX) * C + 1.5, width: C - 3, height: C - 3, rx: 2 }, svg),
	);
	const sticks = [0, 1].map((d) =>
		Array.from({ length: NX * NY }, (_, i) => {
			const x = OX + (i % NX) * C, y = OY + Math.floor(i / NX) * C;
			return el('line', { x1: x, y1: y, x2: x + (d ? 0 : C), y2: y + (d ? C : 0), 'stroke-width': 1.3 }, svg);
		}),
	);

	const P = { x0: 210, x1: 308, y0: 44, y1: 130 };
	el('line', { x1: P.x0, x2: P.x1, y1: P.y1, y2: P.y1, stroke: '#3a3a48' }, svg);
	const series = el('path', { fill: 'none', stroke: '#e8c46a', 'stroke-width': 1.2 }, svg);
	const beta = el('path', { fill: 'none', stroke: '#6fb3f2', 'stroke-width': 1, 'stroke-dasharray': '2 2' }, svg);
	text(svg, P.x0, P.y0 - 10, '⟨Re U_p⟩', { 'font-size': 8, fill: '#e8c46a' });
	text(svg, P.x0 + 50, P.y0 - 10, 'β', { 'font-size': 8, fill: '#6fb3f2' });
	text(svg, 10, 15, 'SU(2) links as unit quaternions', { 'font-size': 8.5, fill: '#d6d6e0' });
	const label = text(svg, P.x0, 146, '', { 'font-size': 8 });
	const label2 = text(svg, P.x0, 157, '', { 'font-size': 8 });
	text(svg, 10, 175, 'S = β Σ (1 − Re U_p) · 2D lattice toy; the claim is 4D, continuum', { 'font-size': 7.5, fill: '#5c5c6c' });

	const hist: number[] = [];
	const betas: number[] = [];
	let last = 0;
	return (time) => {
		const b = 0.5 + 7.5 * (0.5 - 0.5 * Math.cos((2 * Math.PI * time) / 16));
		// One Metropolis sweep per frame
		for (let d = 0; d < 2; d++)
			for (let i = 0; i < NX * NY; i++) {
				const x = i % NX, y = Math.floor(i / NX);
				const touched: [number, number][] = d === 0 ? [[x, y], [x, y - 1]] : [[x, y], [x - 1, y]];
				const before = touched.reduce((s, [px, py]) => s + plaq(px, py), 0);
				const old = links[d][i];
				links[d][i] = norm(mul(random(1.2), old));
				const after = touched.reduce((s, [px, py]) => s + plaq(px, py), 0);
				if (Math.random() > Math.exp(b * (after - before))) links[d][i] = old;
			}
		let mean = 0;
		for (let i = 0; i < NX * NY; i++) {
			const w = plaq(i % NX, Math.floor(i / NX));
			mean += w;
			squares[i].setAttribute('fill', `hsl(${42 + (1 - w) * 160} ${50 + 30 * w}% ${12 + 30 * (w * 0.5 + 0.5)}%)`);
		}
		mean /= NX * NY;
		for (let d = 0; d < 2; d++)
			for (let i = 0; i < NX * NY; i++) {
				const q = links[d][i];
				sticks[d][i].setAttribute('stroke', `hsl(${(Math.atan2(q[2], q[1]) / Math.PI) * 180 + 180} 55% ${45 + 25 * q[3]}%)`);
			}
		if (time - last > 0.1) {
			last = time;
			hist.push(mean);
			betas.push(b);
			if (hist.length > 160) hist.shift(), betas.shift();
			const gx = (k: number): number => P.x0 + (k / 159) * (P.x1 - P.x0);
			series.setAttribute('d', hist.map((v, k) => `${k ? 'L' : 'M'}${gx(k).toFixed(1)} ${(P.y1 - Math.max(0, v) * (P.y1 - P.y0)).toFixed(1)}`).join(''));
			beta.setAttribute('d', betas.map((v, k) => `${k ? 'L' : 'M'}${gx(k).toFixed(1)} ${(P.y1 - (v / 8) * (P.y1 - P.y0)).toFixed(1)}`).join(''));
		}
		label.textContent = `β = ${b.toFixed(2)}`;
		label2.textContent = `⟨Re U_p⟩ = ${mean.toFixed(3)}`;
	};
};
