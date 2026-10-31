import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// The divergence theorem on a block of lattice cubes: F = (s(x), s(y), s(z))
// with s(t) = t − t³ on [−1, 1]³, a region of cubes growing and shrinking
// about the centre, its visible boundary faces coloured by outward flux, and
// the two sums Σ_cubes ∫ div F and Σ_∂R F·n, equal at every size because each
// interior face is counted twice with opposite signs. On a cube face
// {x = c} the flux of F is s(c)·h² exactly, so both sums are exact.
const N = 5, h = 2 / N, A = 13;
const s = (t: number): number => t - t * t * t;
const X0 = 92, Y0 = 52;
const P = (i: number, j: number, k: number): string => `${(X0 + (i - j) * A * 0.866).toFixed(1)},${(Y0 + (i + j) * A * 0.5 - k * A).toFixed(1)}`;

export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	// The lattice box, back edges faint
	const box = [[0, 0, 0, N, 0, 0], [0, 0, 0, 0, N, 0], [0, 0, 0, 0, 0, N], [N, 0, 0, N, N, 0], [N, 0, 0, N, 0, N], [0, N, 0, N, N, 0], [0, N, 0, 0, N, N], [0, 0, N, N, 0, N], [0, 0, N, 0, N, N], [N, N, 0, N, N, N], [N, 0, N, N, N, N], [0, N, N, N, N, N]];
	for (const [a, b, c, d, e, f] of box) {
		const [x1, y1] = P(a, b, c).split(','), [x2, y2] = P(d, e, f).split(',');
		el('line', { x1, y1, x2, y2, stroke: '#3a3a4c', 'stroke-width': 0.8 }, svg);
	}
	const g = el('g', {}, svg);
	text(svg, 196, 40, 'divergence theorem', { 'font-size': 11, fill: '#e4e4ee' });
	const t1 = text(svg, 196, 72, '', { 'font-size': 10, fill: '#e4e4ee' });
	const t2 = text(svg, 196, 90, '', { 'font-size': 10, fill: '#f2c14e' });
	text(svg, 196, 122, 'interior faces', { 'font-size': 9, fill: '#7a7a8a' });
	text(svg, 196, 134, 'cancel in pairs', { 'font-size': 9, fill: '#7a7a8a' });
	const coord = (i: number): number => -1 + i * h;
	return (time) => {
		const r = 0.6 + 2.0 * (0.5 - 0.5 * Math.cos(time * 0.5));
		const inR = (i: number, j: number, k: number): boolean =>
			i >= 0 && j >= 0 && k >= 0 && i < N && j < N && k < N && Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2, k + 0.5 - N / 2) < r;
		let inside = 0, out = 0;
		const faces: { d: string; f: number; depth: number }[] = [];
		for (let i = 0; i < N; i++)
			for (let j = 0; j < N; j++)
				for (let k = 0; k < N; k++) {
					if (!inR(i, j, k)) continue;
					// ∫ div F over the cube = Σ over its six faces, done axis by axis
					inside += (s(coord(i + 1)) - s(coord(i))) * h * h + (s(coord(j + 1)) - s(coord(j))) * h * h + (s(coord(k + 1)) - s(coord(k))) * h * h;
					const nb: [number, number, number, number, number][] = [
						[1, 0, 0, i + 1, +1], [-1, 0, 0, i, -1], [0, 1, 0, j + 1, +1], [0, -1, 0, j, -1], [0, 0, 1, k + 1, +1], [0, 0, -1, k, -1],
					];
					for (const [di, dj, dk, c, sg] of nb) {
						if (inR(i + di, j + dj, k + dk)) continue;
						const f = sg * s(coord(c)) * h * h;
						out += f;
						if (sg < 0) continue; // only +i, +j, +k faces face the viewer
						const a = di ? i + 1 : i, b = dj ? j + 1 : j, e = dk ? k + 1 : k;
						const q = di ? [[a, b, e], [a, b + 1, e], [a, b + 1, e + 1], [a, b, e + 1]] : dj ? [[a, b, e], [a + 1, b, e], [a + 1, b, e + 1], [a, b, e + 1]] : [[a, b, e], [a + 1, b, e], [a + 1, b + 1, e], [a, b + 1, e]];
						faces.push({ d: `M${q.map(([x, y, z]) => P(x, y, z)).join('L')}z`, f, depth: i + j + k });
					}
				}
		faces.sort((p, q) => p.depth - q.depth);
		g.replaceChildren();
		for (const { d, f } of faces) {
			const v = Math.min(1, Math.abs(f) / (0.4 * h * h));
			el('path', { d, fill: f >= 0 ? `rgba(224,104,63,${0.25 + 0.6 * v})` : `rgba(61,123,217,${0.25 + 0.6 * v})`, stroke: '#f2c14e', 'stroke-opacity': 0.5, 'stroke-width': 0.6 }, g);
		}
		t1.textContent = `∫_R div F = ${inside.toFixed(4)}`;
		t2.textContent = `∮_∂R F·n = ${out.toFixed(4)}`;
	};
};
