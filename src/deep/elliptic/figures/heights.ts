import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { add, curve, digits, pt, qheight, qstr, type Curve, type Point } from '../math';
import { records } from '../records';
import { axes, polyline, short } from './plot';

// Figure 2: heights. The digits of x(nP), computed exactly, grow like n²:
// h(x(nP)) ≈ ĥ(P)·n², the canonical height

interface Case {
	name: string;
	E: Curve;
	P: Point;
	maxDigits: number;
}

const rec31 = records.find((r) => r.rank === 31)!;
const CASES: Case[] = [
	{ name: '37a1: y² + y = x³ − x, P = (0, 0)', E: curve([0, 0, 1, -1, 0]), P: pt(0, 0), maxDigits: 4000 },
	{ name: 'y² = x³ − 7x + 10, P = (1, 2)', E: curve([-7, 10]), P: pt(1, 2), maxDigits: 4000 },
	{ name: 'y² = x³ − 36x, P = (−3, 9)', E: curve([-36, 0]), P: pt(-3, 9), maxDigits: 4000 },
	{ name: 'rank-31 curve (2026), its first point', E: curve(rec31.ainvs), P: pt(rec31.points[0][0], rec31.points[0][1]), maxDigits: 2500 },
];

export function heightsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 2',
		'Multiples of a point: digits grow like n²',
		`Each bar is the number of decimal digits in the numerator or denominator of ${tex`x(nP)`}, whichever is longer, computed exactly with BigInt arithmetic. The bars follow a parabola: one chord step roughly adds the heights of the two points and a little more, so ${tex`h(nP) \approx \hat h(P)\, n^2`}, where ${tex`h(x) = \log\max(|\text{num}|, |\text{den}|)`} and ${tex`\hat h(P) = \lim h(x(nP))/n^2`} is the <b>canonical height</b> (conventions differ by a factor of 2; this is the one where ${tex`\hat h`} is the limit of ${tex`h(x(nP))/n^2`}). The dashed curve is ${tex`n^2 \hat h / \ln 10`} with ${tex`\hat h`} estimated from the last bar. The last option starts from a point of the rank-31 curve, which already has 33 digits: its tenth multiple has 2,449. Searching for points of a curve with large coefficients means searching among numbers this size.`,
	);
	const W = 560, H = 330;
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Digits of the multiples of a rational point' }, fig.body);
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	const tail = readout(fig.controls);
	let C = CASES[0];
	let N = 30;
	let cache: { n: number; h: number; digits: number; x: string }[] = [];
	let cacheFor: Case | null = null;

	// multiples are cached per point; nP = (n − 1)P + P, so extending is cheap
	let lastPoint: Point = null;
	let capped = false;
	function compute(): void {
		if (cacheFor !== C) {
			cache = [];
			cacheFor = C;
			lastPoint = null;
			capped = false;
		}
		while (cache.length < N && !capped) {
			const R = add(C.E, lastPoint, C.P);
			if (!R) break;
			const d = Math.max(digits(R.x.n), digits(R.x.d));
			cache.push({ n: cache.length + 1, h: qheight(R.x), digits: d, x: qstr(R.x) });
			lastPoint = R;
			if (d > C.maxDigits) capped = true;
		}
	}

	function draw(): void {
		compute();
		g.replaceChildren();
		const data = cache.slice(0, N);
		const n = data.length;
		const top = Math.max(...data.map((d) => d.digits));
		const ymax = Math.ceil((top * 1.1) / 10) * 10 || 10;
		const ax = axes(g, { x0: 60, y0: 22, w: 470, h: 250 }, [0, Math.max(N, n) + 1], [0, ymax], {
			xticks: Array.from({ length: 6 }, (_, i) => Math.round((i * N) / 5)).filter((v, i, a) => a.indexOf(v) === i),
			yticks: [0, ymax / 2, ymax].map(Math.round),
			xlabel: 'n',
			ylabel: 'digits of x(nP)',
		});
		const bw = Math.max(1.5, (470 / (N + 1)) * 0.7);
		for (const d of data) el('rect', { x: ax.X(d.n) - bw / 2, y: ax.Y(d.digits), width: bw, height: ax.Y(0) - ax.Y(d.digits), fill: ink.blue, 'fill-opacity': 0.75 }, g);
		const hhat = data[n - 1].h / (n * n);
		const curvePts: [number, number][] = [];
		for (let t = 0; t <= N + 0.5; t += 0.25) curvePts.push([ax.X(t), ax.Y((t * t * hhat) / Math.LN10)]);
		polyline(g, curvePts.filter(([, y]) => y >= 22), { stroke: ink.gold, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' });
		text(g, 530, 40, `n² ĥ / ln 10, ĥ ≈ ${hhat.toPrecision(5)}`, { 'font-size': 12, fill: ink.gold, 'text-anchor': 'end' });
		const ests = data.map((d) => d.h / (d.n * d.n));
		out.textContent = `h(x(nP))/n² at n = ${[1, 2, 5, 10, 20, n].filter((k, i, a) => k <= n && a.indexOf(k) === i).map((k) => `${k}: ${ests[k - 1].toFixed(5)}`).join(' · ')}`;
		tail.textContent = `x(${n}P) = ${short(data[n - 1].x, 14)}  (${data[n - 1].digits} digits)${n < N ? `; stopped at ${C.maxDigits}+ digits` : ''}`;
	}

	select(fig.controls, 'Point', CASES.map((c) => c.name), (i) => {
		C = CASES[i];
		draw();
	});
	slider(fig.controls, 'n up to', { min: 5, max: 60, step: 1, value: N }, (v) => {
		N = v;
		draw();
	});
	fig.controls.append(out, tail);
	draw();
}
