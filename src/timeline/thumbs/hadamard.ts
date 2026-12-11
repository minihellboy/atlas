import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// A Hadamard matrix of order 20 (Paley's, from the squares modulo 19): light
// cells are +1, dark −1. Two rows are picked out in turn and compared entry by
// entry; they agree in exactly ten places and differ in ten, so their inner
// product is 0. The 2026 matrices of order 668 and beyond have the same
// property and are checked the same way.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const p = 19, n = p + 1, C = 7.6, X0 = 14, Y0 = 14;
	const chi = new Int8Array(p).fill(-1);
	chi[0] = 0;
	for (let x = 1; x < p; x++) chi[(x * x) % p] = 1;
	const M: number[][] = [new Array<number>(n).fill(1)];
	for (let x = 0; x < p; x++) M.push([-1, ...Array.from({ length: p }, (_, y) => (x === y ? 1 : chi[(((y - x) % p) + p) % p]))]);
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) el('rect', { x: X0 + j * C, y: Y0 + i * C, width: C - 0.8, height: C - 0.8, fill: M[i][j] > 0 ? '#c8c8d4' : '#22222e' }, svg);
	const bars = [0, 1].map(() => el('rect', { x: X0 - 2, width: n * C + 3.2, height: C + 1.2, fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.2 }, svg));
	const marks = Array.from({ length: n }, (_, j) => el('rect', { x: X0 + j * C, y: Y0 + n * C + 5, width: C - 0.8, height: 4 }, svg));
	const RX = 182;
	text(svg, RX, 26, 'H·Hᵀ = n·I', { 'font-size': 11, fill: '#e4e4ea' });
	const line1 = text(svg, RX, 50, '', { 'font-size': 9, fill: '#f2c14e' });
	const line2 = text(svg, RX, 64, '', { 'font-size': 9 });
	const line3 = text(svg, RX, 78, '', { 'font-size': 9, fill: '#5fad56' });
	text(svg, RX, 110, 'order 668: open', { 'font-size': 9 });
	text(svg, RX, 122, 'from 2004 to 2026', { 'font-size': 9 });
	text(svg, RX, 146, '12 new orders, 2026', { 'font-size': 9, fill: '#f2c14e' });
	text(svg, RX, 170, 'picture: order 20', { 'font-size': 7.5, fill: '#5c5c6c' });
	return (time) => {
		const step = Math.floor(time / 1.6);
		const a = (step * 7) % n, b = (a + 1 + ((step * 5) % (n - 1))) % n;
		bars[0].setAttribute('y', String(Y0 + a * C - 1));
		bars[1].setAttribute('y', String(Y0 + b * C - 1));
		let agree = 0;
		for (let j = 0; j < n; j++) {
			const same = M[a][j] === M[b][j];
			if (same) agree++;
			marks[j].setAttribute('fill', same ? '#5fad56' : '#e2574c');
		}
		line1.textContent = `rows ${a + 1} and ${b + 1}`;
		line2.textContent = `agree ${agree}, differ ${n - agree}`;
		line3.textContent = `inner product ${agree - (n - agree)}`;
	};
};
