import { createSvg, el, text, type Thumb } from '../../overview/thumbs/svg';

// Left: counting satisfying assignments of a real random 3-CNF formula by
// brute force, 2ⁿ assignments. Right: log₂ of running time against n for
// brute force 2ⁿ, the best known 3-SAT bound ≈ 1.307ⁿ, and a 2^{o(n)} curve
// (here n / log₂ n, an illustrative shape, not the claimed algorithm's bound).
function rng(seed: number): () => number {
	let s = seed;
	return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export const thumb: Thumb = (host) => {
	const svg = createSvg(host);
	const n = 10;
	const r = rng(7);
	const clauses = Array.from({ length: 30 }, () => {
		const vars = new Set<number>();
		while (vars.size < 3) vars.add(Math.floor(r() * n));
		return [...vars].map((v) => (r() < 0.5 ? -(v + 1) : v + 1));
	});
	const sat = (a: number): boolean => clauses.every((c) => c.some((l) => ((a >> (Math.abs(l) - 1)) & 1) === (l > 0 ? 1 : 0)));
	const prefix = new Uint16Array(1 << n);
	for (let a = 0, s = 0; a < 1 << n; a++) prefix[a] = s += sat(a) ? 1 : 0;

	const fmt = (l: number): string => `${l < 0 ? '¬' : ''}x${Math.abs(l)}`;
	text(svg, 10, 15, clauses.slice(0, 2).map((c) => `(${c.map(fmt).join('∨')})`).join('∧') + '∧…', { 'font-size': 7.5, fill: '#d6d6e0' });
	text(svg, 10, 26, `random 3-CNF · n = ${n} · m = ${clauses.length}`, { 'font-size': 7.5, fill: '#5c5c6c' });

	// 32 × 32 grid of all 1024 assignments
	const S = 3.6, GX = 12, GY = 36;
	const cells = Array.from({ length: 1 << n }, (_, a) => el('rect', { x: GX + (a & 31) * S, y: GY + (a >> 5) * S, width: S - 0.6, height: S - 0.6, fill: '#15151c' }, svg));
	const count = text(svg, 10, 162, '', { 'font-size': 8.5, fill: '#e4e4ea' });

	const P = { x0: 150, x1: 308, y0: 40, y1: 140 };
	const NMAX = 200;
	const px = (m: number): number => P.x0 + (m / NMAX) * (P.x1 - P.x0);
	const py = (v: number): number => P.y1 - (v / NMAX) * (P.y1 - P.y0);
	el('line', { x1: P.x0, x2: P.x1, y1: P.y1, y2: P.y1, stroke: '#3a3a48' }, svg);
	el('line', { x1: P.x0, x2: P.x0, y1: P.y0, y2: P.y1, stroke: '#3a3a48' }, svg);
	const curve = (f: (m: number) => number, color: string, dash = ''): void => {
		let d = '';
		for (let m = 2; m <= NMAX; m += 2) d += `${d ? 'L' : 'M'}${px(m).toFixed(1)} ${py(Math.min(f(m), NMAX)).toFixed(1)}`;
		el('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.3, 'stroke-dasharray': dash }, svg);
	};
	curve((m) => m, '#6a6a7a');
	curve((m) => m * Math.log2(1.307), '#6fb3f2');
	curve((m) => (2.2 * m) / Math.log2(m), '#d3b0f5', '3 2');
	text(svg, P.x0, P.y0 - 8, 'log₂ time vs n', { 'font-size': 8, fill: '#9a9aaa' });
	text(svg, px(84), py(96), '2ⁿ', { 'font-size': 8, fill: '#9a9aaa' });
	text(svg, P.x1, py(62) - 4, '1.307ⁿ', { 'font-size': 8, fill: '#6fb3f2', 'text-anchor': 'end' });
	text(svg, P.x1, py(28) + 10, '2^{o(n)} claimed', { 'font-size': 8, fill: '#d3b0f5', 'text-anchor': 'end' });
	text(svg, 10, 175, 'ETH says 3-SAT needs 2^{Ω(n)}; o(n) curve is schematic', { 'font-size': 7.5, fill: '#5c5c6c' });

	let shown = -1;
	return (time) => {
		const t = time % 10;
		const k = Math.min((1 << n) - 1, Math.floor((t / 7) * (1 << n)));
		if (k < shown) {
			for (const c of cells) c.setAttribute('fill', '#15151c');
			shown = -1;
		}
		for (let a = shown + 1; a <= k; a++) cells[a].setAttribute('fill', sat(a) ? '#5fd3a6' : '#34344a');
		shown = k;
		count.textContent = `${k + 1} / ${1 << n} checked · #SAT = ${prefix[k]}`;
	};
};
