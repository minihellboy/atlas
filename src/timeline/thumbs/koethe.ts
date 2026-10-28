import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// Illustration of nilpotence, the notion behind nil ideals: a strictly upper
// triangular 6×6 matrix N (entries drifting in time) and its powers N, N², …,
// each power pushes the nonzero band one diagonal further out, and N⁶ = 0.
// Such matrices form a nil (even nilpotent) two-sided ideal of the ring of
// upper triangular matrices. Köthe asked whether a ring with no nonzero nil
// two-sided ideal can still have a nonzero nil one-sided ideal; the 2026
// claim says yes. The picture is about nilpotence, not about that ring.
export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const n = 6, C = 7.2, GAP = 8.5, TOP = 30;
	const tile = n * C;
	const X0 = (320 - (n * tile + (n - 1) * GAP)) / 2;
	const cells: SVGRectElement[][] = [];
	const frames: SVGRectElement[] = [];
	for (let k = 0; k < n; k++) {
		const ox = X0 + k * (tile + GAP);
		frames.push(el('rect', { x: ox - 1.5, y: TOP - 1.5, width: tile + 3, height: tile + 3, rx: 2, fill: 'none', stroke: '#3a3a48' }, svg));
		const row: SVGRectElement[] = [];
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) row.push(el('rect', { x: ox + j * C + 0.4, y: TOP + i * C + 0.4, width: C - 0.8, height: C - 0.8, rx: 0.8 }, svg));
		cells.push(row);
		text(svg, ox + tile / 2, TOP + tile + 13, k === 0 ? 'N' : `N${'¹²³⁴⁵⁶'[k]}`, { 'text-anchor': 'middle', 'font-size': 9, fill: k === n - 1 ? '#5fad56' : '#9a9aaa' });
	}
	text(svg, X0 + (n - 1) * (tile + GAP) + tile / 2, TOP + tile + 25, '= 0', { 'text-anchor': 'middle', 'font-size': 9, fill: '#5fad56' });
	text(svg, 10, 16, 'illustration: a nilpotent matrix', { 'font-size': 8.5 });

	text(svg, 10, 124, 'nil ideal: every element x has xᵏ = 0', { 'font-size': 8.5, fill: '#e4e4ea' });
	text(svg, 10, 140, 'Köthe 1930: no nonzero nil ideal ⇒', { 'font-size': 8.5 });
	text(svg, 10, 152, 'no nonzero nil one-sided ideal?', { 'font-size': 8.5 });
	text(svg, 10, 170, '2026: claimed counterexample · Lean-checked', { 'font-size': 8.5, fill: '#e2574c' });

	const N = new Float64Array(n * n);
	const powers = Array.from({ length: n }, () => new Float64Array(n * n));
	return (time) => {
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) N[i * n + j] = j > i ? 0.25 + 1.05 * Math.sin(time * 0.6 + i * 1.7 + j * 2.3) : 0;
		powers[0].set(N);
		for (let k = 1; k < n; k++) {
			const A = powers[k - 1], B = powers[k];
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					let s = 0;
					for (let m = 0; m < n; m++) s += A[i * n + m] * N[m * n + j];
					B[i * n + j] = s;
				}
		}
		const focus = Math.floor(time / 1.1) % (n + 2);
		for (let k = 0; k < n; k++) {
			const M = powers[k];
			for (let q = 0; q < n * n; q++) {
				const v = M[q];
				const mag = Math.abs(v);
				// colour by sign, brightness by log magnitude; exact zeros stay dark
				const fill = mag < 1e-12 ? '#16161e' : `hsl(${v > 0 ? 38 : 200} 85% ${Math.min(70, 30 + 14 * Math.log2(1 + mag))}%)`;
				cells[k][q].setAttribute('fill', fill);
			}
			frames[k].setAttribute('stroke', k === focus ? '#f2c14e' : '#3a3a48');
		}
	};
};
