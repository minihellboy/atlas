import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer } from '../../figure';
import { DISTS, quadForm, rng, sample, type Dist, type Quad } from '../math';
import { axes, C, label, serif } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 420;
const A = { x0: 60, x1: 520, y0: 52, y1: 330 };
const B = { x0: 640, x1: 1070, y0: 52, y1: 330 };
const NS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000];
const COLORS: Record<Dist, string> = { ball: C.green, cube: C.blue, gauss: '#d6d6e0', l1: C.violet, exp: C.accent };
const BINS = 60, RMAX = 2;

export function thinShellFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'Thin shells: where the mass of a high-dimensional convex body lives',
		`Each distribution is put in isotropic position (mean 0, covariance ${tex`I`}) and sampled exactly, 3000 points each. Left: the histogram of ${tex`|X|/\sqrt{n}`}. As ${tex`n`} grows every one of them piles up near 1, a shell of width ${tex`O(1)`} around the sphere of radius ${tex`\sqrt{n}`}. Right: the variance of a quadratic form ${tex`X^{\mathsf T}MX`} divided by ${tex`8\operatorname{tr}(M^2)`}. With ${tex`M = I`} this is the thin-shell ratio ${tex`\operatorname{Var}|X|^2/8n`}; the sharp bound ${tex`\operatorname{Var}|X|^2 \le 8n`} (Chen–Klartag) is attained by independent exponential coordinates. For general ${tex`M`} it is Letwin's July 2026 inequality ${tex`\operatorname{Var}(X^{\mathsf T}MX) \le 8\operatorname{tr}(M^2)`}, the starting point of the proof. Bars show ±2 standard errors.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, fig.body);
	const left = el('g', {}, svg), right = el('g', {}, svg);

	let ni = 7, quad: Quad = 'id', seed = 1, timer = 0;

	function run(): void {
		const n = NS[ni];
		const S = n >= 500 ? 2000 : 3000;
		const Q = quadForm(quad, n, 100 + seed);
		const r = rng(seed * 7919);
		const x = new Float64Array(n);
		const res = DISTS.map((d) => {
			const hist = new Float64Array(BINS);
			const qs = new Float64Array(S);
			for (let s = 0; s < S; s++) {
				sample(d.id, x, r);
				let rr = 0;
				for (let i = 0; i < n; i++) rr += x[i] * x[i];
				const b = Math.floor((Math.sqrt(rr / n) / RMAX) * BINS);
				if (b < BINS) hist[b]++;
				qs[s] = quad === 'id' ? rr : Q.q(x);
			}
			// Variance and its standard error (delta method from the 4th central moment)
			let m = 0;
			for (const q of qs) m += q;
			m /= S;
			let m2 = 0, m4 = 0;
			for (const q of qs) {
				const e = (q - m) ** 2;
				m2 += e;
				m4 += e * e;
			}
			m2 /= S - 1;
			m4 /= S;
			const se = Math.sqrt(Math.max(0, m4 - m2 * m2) / S);
			return { d, hist: Array.from(hist, (c) => c / S / (RMAX / BINS)), ratio: m2 / (8 * Q.hs2), se: se / (8 * Q.hs2) };
		});
		draw(res, n);
	}

	function draw(res: { d: (typeof DISTS)[number]; hist: number[]; ratio: number; se: number }[], n: number): void {
		left.replaceChildren();
		const yMax = Math.max(1, Math.ceil(Math.max(...res.flatMap((r) => r.hist)) * 1.1));
		const px = (v: number): number => A.x0 + (v / RMAX) * (A.x1 - A.x0);
		const py = (v: number): number => A.y1 - (v / yMax) * (A.y1 - A.y0);
		const yStep = yMax > 12 ? 5 : yMax > 5 ? 2 : yMax > 2 ? 1 : 0.5;
		const yt: [number, string][] = [];
		for (let v = 0; v <= yMax + 1e-9; v += yStep) yt.push([v, String(v)]);
		axes(left, A, [0, 0.5, 1, 1.5, 2].map((v) => [v, String(v)]), yt, px, py);
		label(left, A.x0, A.y0 - 22, `the length |X| / √n of a random point, n = ${n}`, 13, C.text, serif);
		label(left, A.x1, A.y1 + 32, '|X| / √n →', 10, C.muted, { 'text-anchor': 'end' });
		label(left, A.x0 - 46, A.y0 - 6, 'density', 10, C.muted);
		for (const r of res) {
			const pts: number[] = [];
			r.hist.forEach((h, b) => pts.push(px((b * RMAX) / BINS), py(h), px(((b + 1) * RMAX) / BINS), py(h)));
			el('path', { d: pathD(pts), fill: 'none', stroke: COLORS[r.d.id], 'stroke-width': 1.6, 'stroke-opacity': 0.9 }, left);
		}

		right.replaceChildren();
		const top = Math.max(1.25, ...res.map((r) => r.ratio + 2 * r.se + 0.1));
		const bw = (B.x1 - B.x0) / res.length;
		const qy = (v: number): number => B.y1 - (v / top) * (B.y1 - B.y0);
		axes(right, B, [], [0, 0.25, 0.5, 0.75, 1].map((v) => [v, v.toFixed(2)]), (v) => v, qy);
		el('line', { x1: B.x0, x2: B.x1, y1: qy(1), y2: qy(1), stroke: C.red, 'stroke-width': 1.5 }, right);
		label(right, B.x0 + 6, qy(1) - 6, quad === 'id' ? 'Var|X|² = 8n (sharp bound)' : 'Var(XᵀMX) = 8 tr M²  (Letwin\'s bound)', 10, C.red);
		el('line', { x1: B.x0, x2: B.x1, y1: qy(0.25), y2: qy(0.25), stroke: C.dim, 'stroke-dasharray': '3 4' }, right);
		el('line', { x1: B.x0 + 4, x2: B.x0 + 22, y1: B.y1 + 42, y2: B.y1 + 42, stroke: C.dim, 'stroke-dasharray': '3 4' }, right);
		label(right, B.x0 + 28, B.y1 + 46, 'Gaussian: exactly ¼ for every M', 10, C.dim);
		label(right, B.x0, B.y0 - 22, quad === 'id' ? 'thin-shell ratio  Var|X|² / 8n' : `Var(XᵀMX) / 8 tr M²,  M ${quad === 'diag' ? 'random diagonal' : 'random rank 4'}`, 13, C.text, serif);
		res.forEach((r, i) => {
			const x = B.x0 + i * bw + bw * 0.22, w = bw * 0.56;
			el('rect', { x, width: w, y: qy(r.ratio), height: Math.max(0, B.y1 - qy(r.ratio)), fill: COLORS[r.d.id], 'fill-opacity': 0.75, rx: 2 }, right);
			el('line', { x1: x + w / 2, x2: x + w / 2, y1: qy(r.ratio + 2 * r.se), y2: qy(Math.max(0, r.ratio - 2 * r.se)), stroke: '#e4e4ee', 'stroke-width': 1.2 }, right);
			label(right, x + w / 2, qy(r.ratio + 2 * r.se) - 6, r.ratio.toFixed(3), 11, C.text, { 'text-anchor': 'middle' });
			const name = r.d.id === 'l1' ? 'ℓ₁ ball' : r.d.id === 'exp' ? 'exponential' : r.d.label;
			label(right, x + w / 2, B.y1 + 16, name, 11, COLORS[r.d.id], { 'text-anchor': 'middle' });
		});
		const legend = res.map((r) => r.d);
		legend.forEach((d, i) => {
			const name = d.id === 'l1' ? 'ℓ₁ ball' : d.id === 'exp' ? 'exp. coordinates' : d.label;
			const x = A.x0 + 6 + (i % 3) * 150, y = A.y1 + 52 + Math.floor(i / 3) * 18;
			el('line', { x1: x, x2: x + 18, y1: y - 4, y2: y - 4, stroke: COLORS[d.id], 'stroke-width': 2 }, left);
			label(left, x + 24, y, name, 11, COLORS[d.id]);
		});
		out.textContent = `n = ${n} · ${n >= 500 ? 2000 : 3000} samples per distribution`;
	}

	const schedule = (): void => {
		clearTimeout(timer);
		out.textContent = 'sampling…';
		timer = window.setTimeout(run, 40);
	};
	slider(fig.controls, 'dimension n', { min: 0, max: NS.length - 1, step: 1, value: ni, format: (v) => String(NS[v]) }, (v) => {
		ni = v;
		schedule();
	});
	const qb: HTMLButtonElement[] = [];
	for (const [k, name] of [['id', 'M = I (thin shell)'], ['diag', 'random diagonal M'], ['rank', 'random rank-4 M']] as [Quad, string][])
		qb.push(
			button(fig.controls, name, (b) => {
				quad = k;
				qb.forEach((x) => x.classList.toggle('on', x === b));
				schedule();
			}),
		);
	qb[0].classList.add('on');
	button(fig.controls, 'Resample', () => {
		seed++;
		schedule();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);
	schedule();
}
