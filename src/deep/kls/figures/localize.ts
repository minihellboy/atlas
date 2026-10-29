import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { eig2, insideConvex, localizeStep, regularPolygon, rng, tilt, type Localizer } from '../math';
import { axes, C, label, serif, stage } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 450;
const N = 96, R = 1;
const PX = { x: 24, y: 40, s: 390 };
const A = { x0: 590, x1: 1070, y0: 44, y1: 190 };
const B = { x0: 590, x1: 1070, y0: 262, y1: 392 };
const T0 = 0.1, TMAX = 300;

const tri = regularPolygon(3, 0.98, Math.PI / 2).map(([x, y]) => [x, y - 0.1] as [number, number]);
const PRESETS: { name: string; logp: (x: number, y: number) => number; concave: boolean }[] = [
	{ name: 'Triangle', concave: true, logp: (x, y) => (insideConvex(tri, x, y) ? 0 : -Infinity) },
	{ name: 'Rectangle', concave: true, logp: (x, y) => (Math.abs(x) <= 0.92 && Math.abs(y) <= 0.42 ? 0 : -Infinity) },
	{ name: 'Two bumps', concave: false, logp: (x, y) => Math.log(Math.exp(-((x + 0.48) ** 2 + y * y) / 0.06) + Math.exp(-((x - 0.48) ** 2 + y * y) / 0.06)) },
];

export function localizeFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 6',
		'Stochastic localization: tilting a measure until it collapses to a point',
		`Eldan's process, simulated on a 96 × 96 grid. At time ${tex`t`} the density is ${tex`p(x)\cdot\exp(\langle c_t, x\rangle - t|x|^2/2)`}, normalised, where ${tex`c_t`} moves by Brownian increments plus the current barycentre ${tex`a_t`}. The ellipse is twice the standard deviation of the current measure and the white trail is ${tex`a_t`}. Top right: the largest eigenvalue of its covariance ${tex`A_t`}; after a while it follows ${tex`1/t`} (dashed), the Gaussian scale. Bottom right: the mass ${tex`\mu_t(E)`} of the half ${tex`E`} left of the dashed line. It is a martingale: its average over runs stays ${tex`\mu(E) = \tfrac12`} (thin grey lines are earlier runs). Proofs about KLS control how fast ${tex`A_t`} can grow before the factor ${tex`e^{-t|x|^2/2}`} makes the measure uniformly log-concave.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cv = canvas(PX.x, PX.y, PX.s, PX.s, N, N);
	const ctx = cv.getContext('2d')!;
	const img = ctx.createImageData(N, N);
	el('rect', { x: PX.x, y: PX.y, width: PX.s, height: PX.s, fill: 'none', stroke: C.axis }, svg);
	const X = (x: number): number => PX.x + ((x + R) / (2 * R)) * PX.s;
	const Y = (y: number): number => PX.y + PX.s - ((y + R) / (2 * R)) * PX.s;
	const medianLine = el('line', { y1: PX.y, y2: PX.y + PX.s, stroke: C.text, 'stroke-opacity': 0.5, 'stroke-dasharray': '5 5' }, svg);
	const eLabel = label(svg, 0, PX.y + 16, 'E', 12, C.text, { 'text-anchor': 'end' });
	const trail = el('path', { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.75, 'stroke-width': 1.2 }, svg);
	const ellipse = el('ellipse', { fill: 'none', stroke: C.accent, 'stroke-width': 1.8 }, svg);
	const centre = el('circle', { r: 3.5, fill: '#ffffff' }, svg);
	const title = label(svg, PX.x, 26, '', 13, C.text, serif);

	// Charts
	const ga = el('g', {}, svg), gb = el('g', {}, svg);
	const lt = (t: number): number => Math.log10(Math.max(T0, t));
	const pxA = (t: number): number => A.x0 + ((lt(t) - lt(T0)) / (lt(TMAX) - lt(T0))) * (A.x1 - A.x0);
	const pyA = (v: number): number => A.y1 - ((Math.log10(Math.max(1e-3, v)) + 3) / 3) * (A.y1 - A.y0);
	const pyB = (v: number): number => B.y1 - v * (B.y1 - B.y0);
	const tTicks: [number, string][] = [0.1, 1, 10, 100].map((t) => [t, String(t)]);
	axes(ga, A, tTicks, [[1, '1'], [0.1, '0.1'], [0.01, '0.01'], [0.001, '0.001']], pxA, pyA);
	axes(gb, B, tTicks, [[0, '0'], [0.5, '½'], [1, '1']], pxA, pyB);
	label(ga, A.x0, A.y0 - 14, 'largest eigenvalue of the covariance A_t', 12, C.text, serif);
	label(gb, B.x0, B.y0 - 14, 'mass μ_t(E) of the left half', 12, C.text, serif);
	label(gb, B.x1, B.y1 + 32, 'time t (log scale) →', 10, C.muted, { 'text-anchor': 'end' });
	el('path', { d: pathD([pxA(1), pyA(1), pxA(TMAX), pyA(1 / TMAX)]), stroke: C.dim, 'stroke-dasharray': '4 4', fill: 'none' }, ga);
	label(ga, pxA(40), pyA(1 / 40) - 8, '1/t', 10, C.dim);
	el('line', { x1: B.x0, x2: B.x1, y1: pyB(0.5), y2: pyB(0.5), stroke: C.dim, 'stroke-dasharray': '2 4' }, gb);
	const pastG = el('g', {}, svg);
	const opPath = el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 2 }, svg);
	const ePath = el('path', { fill: 'none', stroke: C.green, 'stroke-width': 2 }, svg);
	const meanNote = label(svg, B.x0 + 8, B.y1 + 32, '', 11, C.muted);

	let preset = 0, speed = 2, playing = true, run = 0, hold = 0;
	const xs = new Float64Array(N * N), ys = new Float64Array(N * N), logp = new Float64Array(N * N);
	for (let j = 0; j < N; j++)
		for (let i = 0; i < N; i++) {
			xs[j * N + i] = -R + ((i + 0.5) * 2 * R) / N;
			ys[j * N + i] = -R + ((j + 0.5) * 2 * R) / N;
		}
	let L: Localizer, r = rng(1), median = 0;
	let hist: { t: number; op: number; e: number; a: [number, number] }[] = [];
	const finals: number[] = [];
	const past: number[][] = [];

	function load(): void {
		const p = PRESETS[preset];
		for (let k = 0; k < N * N; k++) logp[k] = p.logp(xs[k], ys[k]);
		// Median of the x-marginal defines the half-plane E = {x < median}
		const w = logp.map((v) => (v === -Infinity ? 0 : Math.exp(v)));
		const tot = w.reduce((s, v) => s + v, 0);
		const col = new Float64Array(N);
		for (let k = 0; k < N * N; k++) col[k % N] += w[k] / tot;
		let acc = 0, i = 0;
		while (acc + col[i] < 0.5) acc += col[i++];
		median = -R + ((i + (0.5 - acc) / col[i]) * 2 * R) / N;
		medianLine.setAttribute('x1', String(X(median)));
		medianLine.setAttribute('x2', String(X(median)));
		eLabel.setAttribute('x', String(X(median) - 6));
		title.textContent = `${p.name}${p.concave ? ' (uniform, log-concave)' : ' (not log-concave)'}`;
		finals.length = 0;
		past.length = 0;
		pastG.replaceChildren();
		start();
	}

	function massE(): number {
		let e = 0;
		for (let k = 0; k < N * N; k++) if (xs[k] < median) e += L.w[k];
		return e;
	}

	function start(): void {
		r = rng(1000 + ++run);
		L = { t: 0, c: [0, 0], w: new Float64Array(N * N), mean: [0, 0], cov: [0, 0, 0] };
		tilt(logp, xs, ys, L);
		hist = [{ t: 0, op: eig2(L.cov).l1, e: massE(), a: L.mean }];
		hold = 0;
		draw();
	}

	function finish(): void {
		finals.push(hist[hist.length - 1].e);
		past.push(hist.flatMap((h) => [pxA(h.t), pyB(h.e)]));
		if (past.length > 12) past.shift();
		pastG.replaceChildren();
		for (const p of past) el('path', { d: pathD(p), fill: 'none', stroke: C.muted, 'stroke-opacity': 0.35, 'stroke-width': 1 }, pastG);
	}

	function draw(): void {
		let mx = 0;
		for (let k = 0; k < N * N; k++) mx = Math.max(mx, L.w[k]);
		const d = img.data;
		for (let k = 0; k < N * N; k++) {
			const row = N - 1 - Math.floor(k / N), o = (row * N + (k % N)) * 4;
			const base = logp[k] === -Infinity ? 0 : 1;
			const v = Math.sqrt(L.w[k] / mx);
			const c0 = base ? [24, 26, 36] : [11, 11, 15];
			const c1 = v < 0.5 ? [63, 111, 154] : [242, 193, 78];
			const s = v < 0.5 ? v * 2 : (v - 0.5) * 2;
			const from = v < 0.5 ? c0 : [63, 111, 154];
			d[o] = from[0] + (c1[0] - from[0]) * s;
			d[o + 1] = from[1] + (c1[1] - from[1]) * s;
			d[o + 2] = from[2] + (c1[2] - from[2]) * s;
			d[o + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
		const e = eig2(L.cov);
		ellipse.setAttribute('cx', String(X(L.mean[0])));
		ellipse.setAttribute('cy', String(Y(L.mean[1])));
		ellipse.setAttribute('rx', String(2 * Math.sqrt(e.l1) * (PX.s / (2 * R))));
		ellipse.setAttribute('ry', String(2 * Math.sqrt(Math.max(0, e.l2)) * (PX.s / (2 * R))));
		ellipse.setAttribute('transform', `rotate(${(-Math.atan2(e.v[1], e.v[0]) * 180) / Math.PI} ${X(L.mean[0])} ${Y(L.mean[1])})`);
		centre.setAttribute('cx', String(X(L.mean[0])));
		centre.setAttribute('cy', String(Y(L.mean[1])));
		trail.setAttribute('d', pathD(hist.flatMap((h) => [X(h.a[0]), Y(h.a[1])])));
		opPath.setAttribute('d', pathD(hist.filter((h) => h.t >= T0).flatMap((h) => [pxA(h.t), pyA(h.op)])));
		ePath.setAttribute('d', pathD(hist.flatMap((h) => [pxA(h.t), pyB(h.e)])));
		const now = hist[hist.length - 1];
		const avg = finals.length ? finals.reduce((s, v) => s + v, 0) / finals.length : NaN;
		meanNote.textContent = finals.length ? `average final μ_t(E) over ${finals.length} run${finals.length > 1 ? 's' : ''}: ${avg.toFixed(2)}` : '';
		out.textContent = `t = ${now.t.toFixed(now.t < 10 ? 2 : 0)} · ‖A_t‖ = ${now.op.toExponential(2)} · t·‖A_t‖ = ${(now.t * now.op).toFixed(2)} · μ_t(E) = ${now.e.toFixed(3)}`;
	}

	function advance(): void {
		if (L.t >= TMAX) {
			if (++hold > 90) {
				finish();
				start();
			}
			return;
		}
		for (let k = 0; k < speed && L.t < TMAX; k++) {
			localizeStep(logp, xs, ys, L, Math.min(1.5, 0.003 + 0.02 * L.t), r);
			hist.push({ t: L.t, op: eig2(L.cov).l1, e: massE(), a: L.mean });
		}
		if (L.t >= TMAX) hold = 0;
		draw();
	}

	PRESETS.forEach((p, i) =>
		button(fig.controls, p.name, () => {
			preset = i;
			load();
		}),
	);
	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	button(fig.controls, 'New run', () => {
		if (L.t > 0) finish();
		start();
	});
	slider(fig.controls, 'speed', { min: 1, max: 10, step: 1, value: speed, format: (v) => `${v}×` }, (v) => (speed = v));
	spacer(fig.controls);
	const out = readout(fig.controls);

	load();
	whenVisible(svg, () => {
		if (playing) advance();
	});
}
