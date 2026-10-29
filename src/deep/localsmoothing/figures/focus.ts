import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { focusWave, pCrit, radialPow, T0, type FocusWave } from '../math';
import { axes, C, choice, label, lin, pow10, serif, stage } from './common';

// Figure 1: the radial wave of Proposition 8.1, computed by radial Fourier
// integration. Left: |u(·, t)| on a plane through the focus. Right: the ratio
// ‖u(t)‖_p / ‖f‖_p over time against the L² ratio (exactly 1 by Plancherel),
// and the spacetime average over I = [1, 2].

const W = 1100, H = 430;
const IMG = { x: 24, y: 34, s: 372 };
const G = { x0: 520, x1: 1070, y0: 46, y1: 352 };
const L = 1.75; // half-width of the slice; the image is masked to the disc r ≤ L
const PX = 360;
const SHARP = 3; // a gentle bump: wide band of frequencies, short focus

// Time offsets Δ = |t − 3/2|: fine near the focus, where the norm changes on the
// scale 1/N, coarse further out
function deltaGrid(N: number): number[] {
	const d: number[] = [];
	const fine = 1 / (4 * N);
	for (let x = 0; x < 0.15 - 1e-9; x += fine) d.push(x);
	for (let k = 15; k <= 150; k++) d.push(k / 100);
	return d;
}

export function focusFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		'A radial wave focusing at the origin and leaving it',
		`Data ${tex`\hat f_N(\xi) = e^{3i|\xi|/2}\psi(|\xi|/N)`}: a shell of radius ${tex`3/2`} at ${tex`t = 0`} with frequencies between ${tex`5N/4`} and ${tex`7N/4`}, evolved by ${tex`e^{-it|D|}`} and computed in the browser by radial Fourier integration in ${tex`n`} dimensions (left: a slice through the focus). At ${tex`t = 3/2`} the ${tex`L^p`} norm is about ${tex`N^{(n-1)(1/2-1/p)}`} times the initial one. It builds up like ${tex`|t - \tfrac32|^{-(n-1)(1/2-1/p)}`} as the shell shrinks and holds its peak only for a time of order ${tex`1/N`}, so the ${tex`L^p`} average over ${tex`I = [1, 2]`} (green) is smaller; how much smaller is figure 9. The dashed line is the ${tex`L^2`} ratio, which must stay at 1; its drift measures the numerical error. The asymptotic picture needs ${tex`N`} large, the more so in high dimensions: at smaller ${tex`N`} the focal region is still wide when the shell is far away.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cv = canvas(IMG.x, IMG.y, IMG.s, IMG.s, PX);
	const ctx = cv.getContext('2d')!;
	const img = ctx.createImageData(PX, PX);
	el('rect', { x: IMG.x - 0.5, y: IMG.y - 0.5, width: IMG.s + 1, height: IMG.s + 1, fill: 'none', stroke: C.axis }, svg);
	const tLab = label(svg, IMG.x + 10, IMG.y + 20, '', 13, C.text, serif);
	const ampLab = label(svg, IMG.x + IMG.s - 10, IMG.y + IMG.s - 12, '', 11, C.muted, { 'text-anchor': 'end' });
	label(svg, IMG.x, IMG.y - 12, '|u(x, t)| on a plane through the focus', 12, C.muted, serif);
	const sc = IMG.s / (2 * L);
	el('line', { x1: IMG.x + 12, x2: IMG.x + 12 + sc, y1: IMG.y + IMG.s - 14, y2: IMG.y + IMG.s - 14, stroke: C.muted }, svg);
	label(svg, IMG.x + 12 + sc / 2, IMG.y + IMG.s - 20, '1', 10, C.muted, { 'text-anchor': 'middle' });

	const px = lin(0, 3, G.x0, G.x1);
	const plot = el('g', {}, svg);
	const curves = el('g', {}, svg);
	const cursor = el('line', { y1: G.y0, y2: G.y1, stroke: C.accent, 'stroke-opacity': 0.7 }, svg);
	const dot = el('circle', { r: 4, fill: C.blue }, svg);

	let n = 3, p = 4, N = 160, scaleMode: 'frame' | 'fixed' = 'frame';
	let F: FocusWave | null = null;
	let ratio: number[] = [], l2: number[] = [], maxAbs: number[] = [], avg = 0, lo = -0.5, hi = 1;
	let pixIdx = new Int32Array(0), pixFrac = new Float32Array(0);
	let t = 0.3, playing = true, busy = false;

	const py = (lr: number): number => G.y1 - ((lr - lo) / (hi - lo)) * (G.y1 - G.y0);

	const norms = (): void => {
		if (!F) return;
		const D = F.deltas, K = D.length - 1;
		const data = radialPow(F, K, p), data2 = radialPow(F, K, 2);
		ratio = D.map((_, k) => (radialPow(F!, k, p) / data) ** (1 / p));
		l2 = D.map((_, k) => Math.sqrt(radialPow(F!, k, 2) / data2));
		// spacetime ratio over |t − t₀| ≤ 1/2: trapezoid on the (non-uniform) grid, both sides
		let s = 0;
		for (let k = 0; D[k + 1] <= 0.5 + 1e-9; k++) s += 0.5 * (ratio[k] ** p + ratio[k + 1] ** p) * (D[k + 1] - D[k]);
		avg = (2 * s) ** (1 / p);
		hi = Math.max(1, Math.ceil(Math.log10(ratio[0]) * 2 + 0.3) / 2);
		drawPlot();
	};

	const drawPlot = (): void => {
		plot.replaceChildren();
		curves.replaceChildren();
		const yt: [number, string][] = [];
		for (let k = Math.ceil(lo); k <= hi; k++) yt.push([k, pow10(k)]);
		el('rect', { x: px(1), y: G.y0, width: px(2) - px(1), height: G.y1 - G.y0, fill: 'rgba(95,211,166,0.07)' }, plot);
		axes(plot, G, [[0, '0'], [0.5, ''], [1, '1'], [1.5, '3/2'], [2, '2'], [2.5, ''], [3, '3']], yt, px, py);
		label(plot, G.x0, G.y0 - 18, `‖u(t)‖_p / ‖f‖_p with p = ${p.toFixed(2)}, log scale`, 12, C.text);
		label(plot, G.x1, G.y1 + 32, 'time t →', 10, C.muted, { 'text-anchor': 'end' });
		label(plot, (px(1) + px(2)) / 2, G.y1 - 8, 'I = [1, 2]', 10, C.green, { 'text-anchor': 'middle' });
		if (!F) return;
		const D = F.deltas, K = D.length - 1;
		const line = (vals: number[]): string => {
			const pts: number[] = [];
			for (let k = K; k >= 0; k--) pts.push(px(T0 - D[k]), py(Math.log10(vals[k])));
			for (let k = 1; k <= K; k++) pts.push(px(T0 + D[k]), py(Math.log10(vals[k])));
			return pathD(pts);
		};
		el('path', { d: line(l2), fill: 'none', stroke: C.muted, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }, curves);
		el('path', { d: line(ratio), fill: 'none', stroke: C.blue, 'stroke-width': 1.8 }, curves);
		el('line', { x1: px(1), x2: px(2), y1: py(Math.log10(avg)), y2: py(Math.log10(avg)), stroke: C.green, 'stroke-width': 2.5 }, curves);
		label(curves, px(2) + 6, py(Math.log10(avg)) + 4, `average over I: ${avg.toFixed(2)}`, 10, C.green);
		label(curves, px(T0) + 8, py(Math.log10(ratio[0])) - 4, `focus: ${ratio[0].toFixed(2)}`, 10, C.blue);
		label(curves, px(0.04), py(0) + 14, 'L² ratio', 10, C.muted);
	};

	const recompute = (): void => {
		busy = true;
		out.textContent = 'computing…';
		setTimeout(() => {
			F = focusWave(n, N, deltaGrid(N), Math.max(L + 0.05, 1.5 + 30 / N), 4, SHARP);
			maxAbs = F.re.map((a, k) => {
				let m = 0;
				for (let i = 0; i < a.length; i++) m = Math.max(m, Math.hypot(a[i], F!.im[k][i]));
				return m;
			});
			// pixel → radial grid position, computed once per wave; −1 outside the disc
			pixIdx = new Int32Array(PX * PX);
			pixFrac = new Float32Array(PX * PX);
			for (let j = 0; j < PX; j++)
				for (let i = 0; i < PX; i++) {
					const x = -L + ((i + 0.5) / PX) * 2 * L, y = -L + ((j + 0.5) / PX) * 2 * L;
					const r = Math.hypot(x, y);
					const q = r / F.dr;
					const qi = Math.floor(q);
					pixIdx[j * PX + i] = r > L || qi + 1 >= F.r.length ? -1 : qi;
					pixFrac[j * PX + i] = q - qi;
				}
			busy = false;
			norms();
			paint();
		}, 20);
	};

	// nearest grid index for |t − t₀|
	const indexOf = (d: number): number => {
		const D = F!.deltas;
		let a = 0, b = D.length - 1;
		while (b - a > 1) {
			const m = (a + b) >> 1;
			if (D[m] <= d) a = m;
			else b = m;
		}
		return d - D[a] < D[b] - d ? a : b;
	};

	const paint = (): void => {
		if (!F || busy) return;
		const K = F.deltas.length - 1;
		const k = indexOf(Math.abs(t - T0));
		const re = F.re[k], im = F.im[k];
		const scale = scaleMode === 'frame' ? maxAbs[k] : maxAbs[0];
		const d = img.data;
		for (let q = 0; q < PX * PX; q++) {
			const i = pixIdx[q];
			let v = 0;
			if (i >= 0) {
				const f = pixFrac[q];
				v = Math.hypot(re[i] * (1 - f) + re[i + 1] * f, im[i] * (1 - f) + im[i + 1] * f) / scale;
				if (scaleMode === 'fixed') v = Math.sqrt(v);
			}
			v = Math.min(1, v);
			// dark → blue → amber
			d[4 * q] = v < 0.5 ? 13 + (111 - 13) * 2 * v : 111 + (250 - 111) * (2 * v - 1);
			d[4 * q + 1] = v < 0.5 ? 13 + (150 - 13) * 2 * v : 150 + (210 - 150) * (2 * v - 1);
			d[4 * q + 2] = v < 0.5 ? 18 + (230 - 18) * 2 * v : 230 + (110 - 230) * (2 * v - 1);
			d[4 * q + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
		tLab.textContent = `t = ${t.toFixed(2)}`;
		ampLab.textContent = `max |u| = ${(maxAbs[k] / maxAbs[K]).toFixed(1)} × max |f|`;
		cursor.setAttribute('x1', String(px(t)));
		cursor.setAttribute('x2', String(px(t)));
		dot.setAttribute('cx', String(px(t)));
		dot.setAttribute('cy', String(py(Math.log10(ratio[k]))));
		const drift = Math.max(...l2.map((v) => Math.abs(v - 1)));
		out.textContent = `‖u(t)‖_p/‖f‖_p = ${ratio[k].toFixed(2)} · at the focus ${ratio[0].toFixed(2)} · over I ${avg.toFixed(2)} · p_c = ${pCrit(n).toFixed(2)} · L² drift ${(drift * 100).toFixed(2)}%`;
	};

	button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	slider(fig.controls, 'n', { min: 2, max: 5, step: 1, value: n }, (v) => {
		n = v;
		recompute();
	});
	slider(fig.controls, 'p', { min: 2, max: 8, step: 0.05, value: p, format: (v) => v.toFixed(2) }, (v) => {
		p = v;
		norms();
		paint();
	});
	choice<number>(fig.controls, [[80, 'N = 80'], [160, '160']], N, (v) => {
		N = v;
		recompute();
	});
	choice<'frame' | 'fixed'>(fig.controls, [['frame', 'colour per frame'], ['fixed', 'one scale (√)']], scaleMode, (v) => {
		scaleMode = v;
		paint();
	});
	spacer(fig.controls);
	const out = readout(fig.controls);

	// Click or drag on the plot to scrub time
	const scrub = (e: PointerEvent): void => {
		const r = svg.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * W;
		if (x < G.x0 || x > G.x1) return;
		t = Math.min(3, Math.max(0, ((x - G.x0) / (G.x1 - G.x0)) * 3));
		paint();
	};
	svg.addEventListener('pointerdown', scrub);
	svg.addEventListener('pointermove', (e) => e.buttons && scrub(e));

	drawPlot();
	let started = false;
	whenVisible(fig.root, (_, dt) => {
		if (!started) {
			started = true;
			recompute();
		}
		if (!playing || busy) return;
		// slow down near the focus so the peak is visible
		const speed = 0.06 + 0.34 * Math.min(1, Math.abs(t - T0) / 0.3);
		t += dt * speed;
		if (t > 3) t = 0;
		paint();
	});
}
