import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// Stokes on a grid: cells coloured by the curl of a swirling 1-form, a region
// (a disc of cells) growing and shrinking, its boundary edges drawn with
// arrows, and the two sums ∫_R dα and ∮_∂R α, equal at every size because
// interior edges cancel.
const N = 14, S = 11, X0 = 22, Y0 = 13;

// α = A·dx with A = (−y, x)·g(r): curl = 2g + r g′
const g = (r: number): number => Math.exp(-r * r / 18);
const A = (x: number, y: number): [number, number] => [-y * g(Math.hypot(x, y)), x * g(Math.hypot(x, y))];
const edgeH = (i: number, j: number): number => A(i + 0.5 - N / 2, j - N / 2)[0]; // from (i, j) to (i+1, j)
const edgeV = (i: number, j: number): number => A(i - N / 2, j + 0.5 - N / 2)[1]; // from (i, j) to (i, j+1)
const curl = (i: number, j: number): number => edgeH(i, j) + edgeV(i + 1, j) - edgeH(i, j + 1) - edgeV(i, j);

export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const cells: SVGRectElement[] = [];
	let cmax = 0;
	for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) cmax = Math.max(cmax, Math.abs(curl(i, j)));
	for (let j = 0; j < N; j++)
		for (let i = 0; i < N; i++) {
			const v = curl(i, j) / cmax;
			cells.push(el('rect', { x: X0 + i * S, y: Y0 + (N - 1 - j) * S, width: S - 1, height: S - 1, fill: `rgba(224,104,63,${0.12 + 0.6 * Math.abs(v)})` }, svg));
		}
	const bd = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, svg);
	const heads = el('path', { fill: '#f2c14e' }, svg);
	const t1 = text(svg, 190, 70, '', { 'font-size': 11, fill: '#e4e4ee' });
	const t2 = text(svg, 190, 90, '', { 'font-size': 11, fill: '#f2c14e' });
	text(svg, 190, 120, 'interior edges', { 'font-size': 9, fill: '#7a7a8a' });
	text(svg, 190, 132, 'cancel in pairs', { 'font-size': 9, fill: '#7a7a8a' });
	text(svg, 190, 40, 'Stokes, exactly', { 'font-size': 12, fill: '#e4e4ee' });
	const P = (i: number, j: number): string => `${X0 + i * S - 0.5},${Y0 + (N - j) * S - 0.5}`;
	return (time) => {
		const r = 1.5 + 4.6 * (0.5 - 0.5 * Math.cos(time * 0.6));
		const inR = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2) < r;
		let inside = 0, around = 0, d = '', h = '';
		const arrow = (i0: number, j0: number, i1: number, j1: number): void => {
			const [ax, ay] = P(i0, j0).split(',').map(Number), [bx, by] = P(i1, j1).split(',').map(Number);
			d += `M${ax},${ay}L${bx},${by}`;
			const mx = (ax + bx) / 2, my = (ay + by) / 2, ux = Math.sign(bx - ax), uy = Math.sign(by - ay);
			h += `M${mx + 2.4 * ux},${my + 2.4 * uy}L${mx - 2 * ux - 2 * uy},${my - 2 * uy + 2 * ux}L${mx - 2 * ux + 2 * uy},${my - 2 * uy - 2 * ux}z`;
		};
		for (let j = 0; j < N; j++)
			for (let i = 0; i < N; i++) {
				const on = inR(i, j);
				cells[j * N + i].setAttribute('stroke', on ? '#f2c14e' : 'none');
				cells[j * N + i].setAttribute('stroke-opacity', '0.25');
				if (!on) continue;
				inside += curl(i, j);
				// Counterclockwise boundary edges of the region
				if (!inR(i, j - 1)) (around += edgeH(i, j), arrow(i, j, i + 1, j));
				if (!inR(i + 1, j)) (around += edgeV(i + 1, j), arrow(i + 1, j, i + 1, j + 1));
				if (!inR(i, j + 1)) (around -= edgeH(i, j + 1), arrow(i + 1, j + 1, i, j + 1));
				if (!inR(i - 1, j)) (around -= edgeV(i, j), arrow(i, j + 1, i, j));
			}
		bd.setAttribute('d', d);
		heads.setAttribute('d', h);
		t1.textContent = `∫_R dα = ${inside.toFixed(4)}`;
		t2.textContent = `∮_∂R α = ${around.toFixed(4)}`;
	};
};
