import { el, pathD } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { dumbbell, rng, stadium, type Inside } from '../math';
import { axes, C, label, serif, stage } from './common';
import { tex } from '../../../tex';

const W = 1100, H = 420;
const RAD = 0.5, CEN = 0.78; // discs of radius RAD at (±CEN, 0)
const BX = 1.3, BY = 0.52; // world box [-BX, BX] × [-BY, BY]
const PANEL = [{ x: 24, y: 48, w: 430, h: 172 }, { x: 24, y: 236, w: 430, h: 172 }];
const G = { x0: 560, x1: 1070, y0: 60, y1: 340 };
const WALKERS = 2000, TMAX = 6000;

interface Walk {
	inside: Inside;
	x: Float64Array;
	y: Float64Array;
	frac: number[];
	hit: number; // first step with at least 45% on the right, or −1
}

export function ballWalkFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 3',
		'A random walk feels bottlenecks',
		`Two thousand independent ball walks start at the centre of the left disc. Each step proposes a uniformly random point within distance ${tex`\delta`} and moves there only if it is inside the shape; at equilibrium the walkers are uniform, half of them on the right. The top shape is the convex hull of the bottom one. In the dumbbell, mixing waits for walkers to find the neck, and the time grows without bound as the neck narrows. In a convex body that cannot happen: KLS bounds how thin any bottleneck can be, measured against the body's spread, in every dimension.`,
	);
	const { svg, canvas } = stage(fig.body, W, H);
	const cvs = PANEL.map((p) => canvas(p.x, p.y, p.w, p.h, 860));
	const ctxs = cvs.map((c) => c.getContext('2d')!);
	const titles = PANEL.map((p, i) => label(svg, p.x, p.y - 8, '', 12, i ? C.violet : C.blue, serif));
	PANEL.forEach((p) => el('line', { x1: p.x + p.w / 2, x2: p.x + p.w / 2, y1: p.y, y2: p.y + p.h, stroke: C.dim, 'stroke-dasharray': '2 4' }, svg));

	const chart = el('g', {}, svg);
	const px = (t: number): number => G.x0 + (t / TMAX) * (G.x1 - G.x0);
	const py = (v: number): number => G.y1 - v * (G.y1 - G.y0) * 2; // 0 .. 0.5
	axes(chart, G, [0, 1000, 2000, 3000, 4000, 5000, 6000].map((t) => [t, t ? `${t / 1000}k` : '0']), [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((v) => [v, `${Math.round(v * 100)}%`]), px, py);
	label(chart, G.x0, G.y0 - 24, 'share of walkers on the right half', 13, C.text, serif);
	label(chart, G.x1, G.y1 + 32, 'steps of the walk →', 10, C.muted, { 'text-anchor': 'end' });
	el('line', { x1: G.x0, x2: G.x1, y1: py(0.45), y2: py(0.45), stroke: C.green, 'stroke-dasharray': '4 4', 'stroke-opacity': 0.6 }, chart);
	label(chart, G.x1 - 4, py(0.45) + 14, '45%: nearly mixed', 10, C.green, { 'text-anchor': 'end' });
	const lines = [el('path', { fill: 'none', stroke: C.blue, 'stroke-width': 2 }, svg), el('path', { fill: 'none', stroke: C.violet, 'stroke-width': 2 }, svg)];
	const marks = [el('circle', { r: 5, fill: C.blue, visibility: 'hidden' }, svg), el('circle', { r: 5, fill: C.violet, visibility: 'hidden' }, svg)];
	const notes = [label(svg, G.x0 + 8, G.y1 + 56, '', 12, C.blue), label(svg, G.x0 + 8, G.y1 + 76, '', 12, C.violet)];

	let neck = 0.07, delta = 0.08, rate = 20, playing = true, t = 0, seed = 1;
	let walks: Walk[] = [];
	let r = rng(seed);

	function reset(): void {
		r = rng(++seed);
		t = 0;
		walks = [stadium(RAD, CEN), dumbbell(RAD, CEN, neck)].map((inside) => ({
			inside,
			x: new Float64Array(WALKERS).fill(-CEN),
			y: new Float64Array(WALKERS),
			frac: [0],
			hit: -1,
		}));
		titles[0].textContent = 'convex hull (a stadium)';
		titles[1].textContent = `dumbbell, neck width ${(2 * neck).toFixed(2)}`;
		for (let i = 0; i < 2; i++) drawShape(i);
		draw();
	}

	// The shape as a faint fill, cached in the canvas background via a second pass
	const shapes: ImageData[] = [];
	function drawShape(i: number): void {
		const c = cvs[i], ctx = ctxs[i];
		const img = ctx.createImageData(c.width, c.height);
		for (let py = 0; py < c.height; py++)
			for (let pxl = 0; pxl < c.width; pxl++) {
				const x = -BX + ((pxl + 0.5) / c.width) * 2 * BX, y = BY - ((py + 0.5) / c.height) * 2 * BY;
				const o = (py * c.width + pxl) * 4;
				const on = walks[i].inside(x, y);
				img.data[o] = on ? 26 : 13;
				img.data[o + 1] = on ? 26 : 13;
				img.data[o + 2] = on ? 36 : 18;
				img.data[o + 3] = 255;
			}
		shapes[i] = img;
	}

	function step(): void {
		for (const w of walks) {
			let right = 0;
			for (let k = 0; k < WALKERS; k++) {
				// Uniform proposal in the disc of radius δ
				const a = 2 * Math.PI * r(), s = delta * Math.sqrt(r());
				const nx = w.x[k] + s * Math.cos(a), ny = w.y[k] + s * Math.sin(a);
				if (w.inside(nx, ny)) {
					w.x[k] = nx;
					w.y[k] = ny;
				}
				if (w.x[k] > 0) right++;
			}
			const f = right / WALKERS;
			w.frac.push(f);
			if (w.hit < 0 && f >= 0.45) w.hit = w.frac.length - 1;
		}
		t++;
	}

	function draw(): void {
		walks.forEach((w, i) => {
			const c = cvs[i], ctx = ctxs[i];
			ctx.putImageData(shapes[i], 0, 0);
			ctx.fillStyle = i ? '#c8a8ff' : '#9fd0ff';
			for (let k = 0; k < WALKERS; k++) {
				const X = ((w.x[k] + BX) / (2 * BX)) * c.width, Y = ((BY - w.y[k]) / (2 * BY)) * c.height;
				ctx.fillRect(X - 1.2, Y - 1.2, 2.4, 2.4);
			}
			const stride = Math.max(1, Math.floor(w.frac.length / 600));
			const pts: number[] = [];
			for (let s = 0; s < w.frac.length; s += stride) pts.push(px(s), py(w.frac[s]));
			lines[i].setAttribute('d', pathD(pts));
			const last = w.frac[w.frac.length - 1];
			if (w.hit >= 0) {
				marks[i].setAttribute('visibility', 'visible');
				marks[i].setAttribute('cx', String(px(w.hit)));
				marks[i].setAttribute('cy', String(py(w.frac[w.hit])));
			} else marks[i].setAttribute('visibility', 'hidden');
			notes[i].textContent = `${i ? 'dumbbell' : 'stadium'}: ${(last * 100).toFixed(1)}% on the right · ${w.hit >= 0 ? `reached 45% after ${w.hit.toLocaleString('en')} steps` : t >= TMAX ? `not mixed after ${TMAX.toLocaleString('en')} steps` : 'not yet at 45%'}`;
		});
		out.textContent = `step ${t.toLocaleString('en')} · δ = ${delta.toFixed(2)}`;
	}

	const play = button(fig.controls, 'Pause', (b) => {
		playing = !playing;
		b.textContent = playing ? 'Pause' : 'Play';
	});
	button(fig.controls, 'Restart', reset);
	slider(fig.controls, 'neck width', { min: 0.02, max: 0.5, step: 0.01, value: neck, format: (v) => (2 * v).toFixed(2) }, (v) => {
		neck = v;
		reset();
	});
	slider(fig.controls, 'step δ', { min: 0.03, max: 0.2, step: 0.01, value: delta, format: (v) => v.toFixed(2) }, (v) => {
		delta = v;
		reset();
	});
	slider(fig.controls, 'speed', { min: 1, max: 60, step: 1, value: rate, format: (v) => `${v}/frame` }, (v) => (rate = v));
	spacer(fig.controls);
	const out = readout(fig.controls);
	void play;

	reset();
	whenVisible(svg, () => {
		if (!playing || t >= TMAX) return;
		for (let k = 0; k < rate && t < TMAX; k++) step();
		draw();
	});
}
