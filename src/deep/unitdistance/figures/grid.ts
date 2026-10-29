import { el } from '../../../overview/thumbs/svg';
import { figure, readout, slider, spacer } from '../../figure';
import { circlePoints, divisors, factor, gridHistogram, r2 } from '../math';
import { big, C, choice, dirHue, hslCss, label, serif, stage } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 470;
const G = { x: 24, y: 28, s: 420 }; // grid canvas
const CI = { cx: 615, cy: 150, r: 104 }; // circle panel
const B = { x0: 500, x1: 1076, y0: 362, y1: 436 }; // bar chart
const MS = [1, 2, 5, 25, 65, 325, 1105];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => (n === 1 ? '' : String(n).split('').map((d) => SUP[+d]).join(''));

// Figure 1: Erdős's construction. The k×k grid, rescaled so that √m becomes
// the unit, has one unit pair for every grid difference (a, b) with a² + b² = m
// that fits. Counts are exact: (k − |a|)(k − |b|) pairs per difference vector.
export function gridFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'Erdős\'s grid: choose the distance with the most representations',
		`Left: the ${tex`k \times k`} grid with every pair at distance ${tex`\sqrt{m}`} drawn, coloured by direction. Rescale the plane by ${tex`1/\sqrt{m}`} and each of these becomes a unit distance. Top right: the circle of radius ${tex`\sqrt{m}`} around a grid point meets the integer lattice in ${tex`r_2(m)`} points, so an interior point has ${tex`r_2(m)`} partners. Jacobi's formula counts them from the divisors of ${tex`m`}. Bottom right: the exact pair count for the twelve most frequent squared distances of this grid. Small ${tex`m`} win in small grids; as the grid grows, products of primes 1 mod 4 (5, 13, 17, ...) take over, and choosing ${tex`m`} with about ${tex`\log n/\log\log n`} such primes is what gives Erdős his ${tex`n^{1 + c/\log\log n}`}.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cv = canvas(G.x, G.y, G.s, G.s, 840);
	const ctx = cv.getContext('2d')!;
	const scale = cv.width / G.s;

	const title = label(svg, G.x, G.y - 10, '', 12, C.text, serif);
	const circleG = el('g', {}, svg);
	const info = Array.from({ length: 7 }, (_, i) => label(svg, 760, 60 + i * 23, '', i === 0 ? 14 : 12, i === 0 ? C.eq : C.text));
	const barG = el('g', {}, svg);
	label(svg, B.x0, B.y0 - 24, 'pairs at each squared distance m, this grid (top 12)', 12, C.text, serif);

	let k = 12, m = 65, auto = false;

	function draw(): void {
		const hist = gridHistogram(k);
		let best = 1;
		for (let i = 1; i < hist.length; i++) if (hist[i] > hist[best]) best = i;
		if (auto) m = best;
		const count = m < hist.length ? hist[m] : 0;
		const n = k * k;

		// --- grid and pairs
		ctx.fillStyle = '#111117';
		ctx.fillRect(0, 0, cv.width, cv.height);
		const sp = ((G.s - 24) / Math.max(1, k - 1)) * scale;
		const o = 12 * scale;
		const X = (i: number): number => o + i * sp;
		const Y = (j: number): number => cv.height - o - j * sp;
		const vecs = circlePoints(m).filter(([a, b]) => a > 0 || (a === 0 && b > 0));
		const alpha = Math.max(0.12, Math.min(0.8, 18 / Math.sqrt(Math.max(1, count))));
		ctx.lineWidth = Math.max(0.6, Math.min(1.6, sp / 14));
		for (const [a, b] of vecs) {
			ctx.strokeStyle = hslCss(dirHue(a, b), 0.7, 0.62, alpha);
			ctx.beginPath();
			for (let i = Math.max(0, -a); i < Math.min(k, k - a); i++)
				for (let j = Math.max(0, -b); j < Math.min(k, k - b); j++) {
					ctx.moveTo(X(i), Y(j));
					ctx.lineTo(X(i + a), Y(j + b));
				}
			ctx.stroke();
		}
		ctx.fillStyle = '#c9c9d6';
		const dot = Math.max(1.2, Math.min(4, sp / 6));
		for (let i = 0; i < k; i++)
			for (let j = 0; j < k; j++) {
				ctx.beginPath();
				ctx.arc(X(i), Y(j), dot, 0, 2 * Math.PI);
				ctx.fill();
			}
		title.textContent = `${k} × ${k} grid, all ${big(count)} pairs at distance √${m}`;

		// --- the circle of radius √m
		circleG.replaceChildren();
		const R = Math.sqrt(m);
		const u = CI.r / R;
		const span = Math.ceil(R) + 1;
		if (u >= 5)
			for (let a = -span; a <= span; a++)
				for (let b = -span; b <= span; b++) {
					const x = CI.cx + a * u, y = CI.cy - b * u;
					if (Math.hypot(x - CI.cx, y - CI.cy) > CI.r + 12) continue;
					el('circle', { cx: x, cy: y, r: 1.2, fill: C.dim }, circleG);
				}
		el('circle', { cx: CI.cx, cy: CI.cy, r: CI.r, fill: 'none', stroke: C.accent, 'stroke-width': 1.3 }, circleG);
		const pts = circlePoints(m);
		for (const [a, b] of pts) {
			const col = hslCss(dirHue(a, b), 0.7, 0.62);
			el('line', { x1: CI.cx, y1: CI.cy, x2: CI.cx + a * u, y2: CI.cy - b * u, stroke: col, 'stroke-opacity': 0.55 }, circleG);
			el('circle', { cx: CI.cx + a * u, cy: CI.cy - b * u, r: 3.2, fill: col }, circleG);
		}
		el('circle', { cx: CI.cx, cy: CI.cy, r: 3.2, fill: '#fff' }, circleG);
		label(circleG, CI.cx, CI.cy + CI.r + 30, `${pts.length} lattice points on a² + b² = ${m}`, 11, C.muted, { 'text-anchor': 'middle' });

		// --- divisor bookkeeping
		const ds = divisors(m);
		const d1 = ds.filter((d) => d % 4 === 1), d3 = ds.filter((d) => d % 4 === 3);
		const list = (xs: number[]): string => (xs.length > 8 ? `${xs.slice(0, 7).join(', ')}, … (${xs.length})` : xs.join(', ') || '—');
		info[0].textContent = `m = ${factor(m).map(([p, e]) => `${p}${sup(e)}`).join(' · ') || '1'}`;
		info[1].textContent = `divisors ≡ 1 mod 4: ${list(d1)}`;
		info[2].textContent = `divisors ≡ 3 mod 4: ${list(d3)}`;
		info[3].textContent = `r₂(m) = 4(d₁ − d₃) = 4(${d1.length} − ${d3.length}) = ${r2(m)}`;
		info[4].textContent = `n = ${big(n)} points, ${big(count)} pairs at distance √${m}`;
		info[5].textContent = `pairs / n = ${(count / n).toFixed(2)}   (an interior point: ${r2(m)} / 2)`;
		info[6].textContent = `n^(4/3) = ${big(Math.round(n ** (4 / 3)))}  ·  best m here: ${best} (${big(hist[best])})`;
		info[6].setAttribute('fill', C.muted);

		// --- bar chart of the most popular squared distances
		barG.replaceChildren();
		const top = [...hist.keys()].filter((i) => i > 0).sort((a, b) => hist[b] - hist[a] || a - b).slice(0, 12);
		if (!top.includes(m) && count > 0) top[11] = m;
		top.sort((a, b) => a - b);
		const max = hist[best];
		const bw = (B.x1 - B.x0) / top.length;
		top.forEach((mm, i) => {
			const h = ((B.y1 - B.y0) * hist[mm]) / max;
			const on = mm === m;
			el('rect', { x: B.x0 + i * bw + 4, y: B.y1 - h, width: bw - 8, height: h, fill: on ? C.accent : '#3f6f9a', 'fill-opacity': on ? 0.9 : 0.6 }, barG);
			label(barG, B.x0 + (i + 0.5) * bw, B.y1 + 14, String(mm), 10, on ? C.accent : C.dim, { 'text-anchor': 'middle' });
			label(barG, B.x0 + (i + 0.5) * bw, B.y1 - h - 4, big(hist[mm]), 9, on ? C.accent : C.muted, { 'text-anchor': 'middle' });
		});
		el('line', { x1: B.x0, x2: B.x1, y1: B.y1, y2: B.y1, stroke: C.axis }, barG);

		out.textContent = `n = ${big(n)} · ${big(count)} unit pairs · pairs/n = ${(count / n).toFixed(2)}`;
	}

	slider(fig.controls, 'grid side k', { min: 4, max: 40, step: 1, value: k, format: (v) => `${v}` }, (v) => {
		k = v;
		draw();
	});
	choice(fig.controls, [...MS.map((v) => [`√${v}`, v] as [string, number]), ['most popular', -1]], m, (v) => {
		auto = v === -1;
		if (!auto) m = v;
		draw();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	draw();
}
