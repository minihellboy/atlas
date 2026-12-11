import { el, text } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { ink, panel, studyFigure } from '../../study';
import { signChangeZeros, winding, zeta, type Box } from '../math';
import { domainColour, svgIn, whenNear, work } from '../plot';

// Figure 3: the argument principle. Domain colouring of ζ on a stretch of the
// strip, a box drawn on it, and the image of the box's boundary under ζ with
// its winding number around 0, which counts the zeros inside.
export function argboxFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'Counting all zeros in a box by winding',
		`Left: ${tex`\zeta(\sigma + it)`} on ${tex`-\tfrac12 \le \sigma \le \tfrac32`} over a stretch of height 20, coloured by phase, darker where ${tex`|\zeta|`} is small: a zero is a black point around which every colour appears once. The horizontal scale is stretched about seven times relative to the vertical. The dashed line is ${tex`\sigma = \tfrac12`}. Right: the image of the boundary of the white box under ${tex`\zeta`}, traced counterclockwise. By the argument principle the number of times it winds around 0 (the cross) equals the number of zeros inside the box, on the line or not. Move the box with the sliders: a box that misses the line still gets winding 0, which is how the computations behind the Riemann hypothesis certify that a stretch of the strip has no zeros off the line. The phase is followed with adaptive steps so that no turn is missed.`,
	);
	const grid = document.createElement('div');
	grid.className = 'study-grid';
	fig.body.appendChild(grid);
	const left = panel(grid, 'ζ on the strip');
	const right = panel(grid, 'ζ(boundary of the box)');
	const CW = 300, CH = 440;
	const canvas = document.createElement('canvas');
	canvas.width = CW;
	canvas.height = CH;
	canvas.className = 'cl-canvas';
	left.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	const svg = svgIn(right, 420, 420, 'Image of the box boundary under zeta');
	const out = readout(fig.controls);

	let T0 = 10;
	const HT = 20, S0 = -0.5, S1 = 1.5;
	const box: Box = { s0: 0.3, s1: 0.8, t0: 19, t1: 28 };
	let img: ImageData | null = null;
	let zerosOnLine: number[] = [];

	const X = (s: number) => ((s - S0) / (S1 - S0)) * CW;
	const Y = (t: number) => CH - ((t - T0) / HT) * CH;

	const paint = (): void => {
		if (img) ctx.putImageData(img, 0, 0);
		else {
			ctx.fillStyle = '#111117';
			ctx.fillRect(0, 0, CW, CH);
		}
		ctx.setLineDash([4, 4]);
		ctx.strokeStyle = 'rgba(255,255,255,0.6)';
		ctx.beginPath();
		ctx.moveTo(X(0.5), 0);
		ctx.lineTo(X(0.5), CH);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 2;
		ctx.strokeRect(X(box.s0), Y(box.t1), X(box.s1) - X(box.s0), Y(box.t0) - Y(box.t1));
		ctx.lineWidth = 1;
		ctx.fillStyle = '#fff';
		ctx.font = '11px ui-monospace, monospace';
		for (const s of [-0.5, 0, 0.5, 1, 1.5]) ctx.fillText(String(s), Math.min(CW - 22, X(s) + 2), CH - 4);
		for (let t = Math.ceil(T0 / 5) * 5; t < T0 + HT; t += 5) if (Y(t) > 16 && Y(t) < CH - 20) ctx.fillText(`t=${t}`, 4, Y(t) - 2);
	};

	let zerosFor = -1;
	const trace = (): void => {
		if (zerosFor !== T0) {
			zerosOnLine = signChangeZeros(Math.max(T0, 1), T0 + HT, undefined, 24);
			zerosFor = T0;
		}
		const w = winding((s, t) => zeta(s, t), box, 0.04);
		svg.replaceChildren();
		let R = 0;
		for (const z of w.curve) R = Math.max(R, Math.hypot(z.re, z.im));
		R = Math.min(R, 6);
		const c = 210, k = 190 / Math.max(R, 1e-9);
		const P = (re: number, im: number) => [c + Math.max(-1.1 * R, Math.min(1.1 * R, re)) * k, c - Math.max(-1.1 * R, Math.min(1.1 * R, im)) * k];
		el('line', { x1: 10, x2: 410, y1: c, y2: c, stroke: ink.line }, svg);
		el('line', { x1: c, x2: c, y1: 10, y2: 410, stroke: ink.line }, svg);
		let d = '';
		w.curve.forEach((z, i) => {
			const [x, y] = P(z.re, z.im);
			d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
		});
		el('path', { d: d + 'Z', fill: 'none', stroke: ink.gold, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
		el('path', { d: `M${c - 7},${c - 7}L${c + 7},${c + 7}M${c - 7},${c + 7}L${c + 7},${c - 7}`, stroke: '#fff', 'stroke-width': 2 }, svg);
		text(svg, 14, 24, `scale: |w| ≤ ${R.toFixed(2)} (clipped at 6)`, { 'font-size': 11, fill: ink.muted });
		const turns = Math.round(w.turns);
		const inside = zerosOnLine.filter((t) => t > box.t0 && t < box.t1 && box.s0 < 0.5 && box.s1 > 0.5);
		out.innerHTML = `Box σ ∈ [${box.s0.toFixed(2)}, ${box.s1.toFixed(2)}], t ∈ [${box.t0.toFixed(1)}, ${box.t1.toFixed(1)}]: winding number <b>${w.turns.toFixed(3)}</b> ≈ ${turns}. Sign changes of Z inside the box: ${inside.length}${inside.length ? ` (t = ${inside.map((t) => t.toFixed(3)).join(', ')})` : ''}. ${turns === inside.length ? '<span class="ok">Every zero in the box is on the line and simple.</span>' : '<span class="bad">The counts differ.</span>'}`;
	};

	let job = 0;
	const refresh = async (): Promise<void> => {
		const my = ++job;
		img = null;
		const r = await work<{ re: Float32Array; im: Float32Array }>({ type: 'domain', s0: S0, s1: S1, t0: T0, t1: T0 + HT, nx: CW / 2, ny: CH / 2 });
		if (my !== job) return;
		const im = ctx.createImageData(CW, CH);
		for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
			const k = (j >> 1) * (CW / 2) + (i >> 1);
			const [R, G, B] = domainColour(r.re[k], r.im[k]);
			const o = 4 * (j * CW + i);
			im.data[o] = R;
			im.data[o + 1] = G;
			im.data[o + 2] = B;
			im.data[o + 3] = 255;
		}
		img = im;
		paint();
	};

	const clampBox = (): void => {
		box.t0 = Math.max(T0 + 0.5, Math.min(box.t0, T0 + HT - 2));
		box.t1 = Math.max(box.t0 + 1, Math.min(box.t1, T0 + HT - 0.5));
	};
	let bottom = 9, height = 9;
	const update = (): void => {
		box.t0 = T0 + bottom;
		box.t1 = box.t0 + height;
		clampBox();
		paint();
		trace();
	};
	slider(fig.controls, 'strip starts at t', { min: 0, max: 200, step: 5, value: 10, format: (v) => String(v) }, (v) => {
		T0 = Math.max(v, 1);
		update();
		void refresh();
	});
	slider(fig.controls, 'box bottom', { min: 0.5, max: 18, step: 0.1, value: bottom, format: (v) => `+${v.toFixed(1)}` }, (v) => {
		bottom = v;
		update();
	});
	slider(fig.controls, 'box height', { min: 1, max: 19, step: 0.1, value: height, format: (v) => v.toFixed(1) }, (v) => {
		height = v;
		update();
	});
	slider(fig.controls, 'left σ', { min: -0.4, max: 1.3, step: 0.01, value: box.s0, format: (v) => v.toFixed(2) }, (v) => {
		box.s0 = Math.min(v, box.s1 - 0.05);
		update();
	});
	slider(fig.controls, 'right σ', { min: -0.3, max: 1.4, step: 0.01, value: box.s1, format: (v) => v.toFixed(2) }, (v) => {
		box.s1 = Math.max(v, box.s0 + 0.05);
		update();
	});
	fig.controls.appendChild(out);
	paint();
	whenNear(host, () => {
		update();
		void refresh();
	});
}
