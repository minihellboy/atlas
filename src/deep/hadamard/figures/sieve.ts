import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { SLOTS } from '../data';
import { classicalReach } from '../math';

const W = 1100, H = 470;
const TWELVE = new Set(SLOTS.map((s) => s.order));
const factor = (n: number): string => {
	const out: string[] = [];
	for (let p = 2; p * p <= n; p++) {
		let e = 0;
		while (n % p === 0) { n /= p; e++; }
		if (e) out.push(e > 1 ? `${p}${String(e).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}` : String(p));
	}
	if (n > 1) out.push(String(n));
	return out.join('·');
};

// Figure 2: every order 4t ≤ 2000, by how a Hadamard matrix of that order is obtained
export function sieveFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'The orders up to 2000: what the classical constructions reach',
		`One cell for each multiple of 4 up to 2000. Green cells are reached, on this page, by Sylvester's doubling, by Paley's two constructions (order ${tex`q + 1`} for a prime power ${tex`q \equiv 3 \bmod 4`}, order ${tex`2(q + 1)`} for ${tex`q \equiv 1 \bmod 4`}) and by Kronecker products of these. The first cell they miss is 92. The grey cells were filled between 1962 and 2025 by other methods: further families built on the arrays of the next two sections, and for some orders a matrix found by computer, one order at a time. The twelve gold cells are the orders for which no matrix was known before August 2026. Each is 4 times a prime ${tex`p \equiv 3 \bmod 4`}. Click a cell.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Orders up to 2000 by construction' }, wideHost(fig.body, 760));
	const info = el('g', {}, svg);
	const out = readout(fig.controls);
	const reach = classicalReach(2000);
	const COLS = 25, cell = 26, X0 = 30, Y0 = 26;
	const rects = new Map<number, SVGRectElement>();
	let pick = 668;

	reach.forEach((r, k) => {
		const x = X0 + (k % COLS) * cell, y = Y0 + Math.floor(k / COLS) * (cell - 5);
		const fill = TWELVE.has(r.order) ? ink.gold : r.how ? 'rgba(95,211,166,0.55)' : '#3a3a4a';
		const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `order ${r.order}`, style: 'cursor:pointer' }, svg);
		rects.set(r.order, el('rect', { x, y, width: cell - 2, height: cell - 7, rx: 3, fill, stroke: 'none', 'stroke-width': 2 }, g));
		const choose = (): void => {
			pick = r.order;
			draw();
		};
		g.addEventListener('click', choose);
		g.addEventListener('keydown', (e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				choose();
			}
		});
	});

	function draw(): void {
		for (const [order, r] of rects) r.setAttribute('stroke', order === pick ? '#ffffff' : 'none');
		const r = reach[pick / 4 - 1];
		info.replaceChildren();
		const twelve = TWELVE.has(pick);
		const lines: [string, string, number][] = [
			[`order ${pick} = 4·${pick / 4}`, ink.text, 18],
			[`n − 1 = ${pick - 1} = ${factor(pick - 1)}`, ink.muted, 14],
			[`n/2 − 1 = ${pick / 2 - 1} = ${factor(pick / 2 - 1)}`, ink.muted, 14],
			r.how ? [`reached: ${r.how}`, ink.green, 15] : ['not reached by the classical methods', ink.red, 15],
			twelve ? ['open until 12 August 2026', ink.gold, 15] : r.how ? ['', ink.text, 15] : ['filled by other constructions before 2026', ink.muted, 15],
			twelve ? [`${pick / 4} is prime and ≡ 3 mod 4`, ink.gold, 14] : ['', ink.text, 14],
		];
		lines.forEach(([s, c, f], k) => text(info, 720, 80 + k * 38, s, { 'font-size': f, fill: c }));
	}
	const missed = reach.filter((r) => !r.how);
	out.textContent = `${reach.length - missed.length} of ${reach.length} orders reached by the classical constructions; ${missed.length} missed, the first being ${missed[0].order}; ${TWELVE.size} of those were still open in 2026`;
	const legend: [string, string][] = [['■ Sylvester, Paley, products', ink.green], ['■ other constructions, 1962–2025', ink.muted], ['■ August 2026', ink.gold]];
	legend.forEach(([s, c], k) => text(svg, 720, 340 + k * 28, s, { 'font-size': 13, fill: c }));
	draw();
}
