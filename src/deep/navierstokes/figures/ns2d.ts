import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { initialVorticity, NS2D, type Initial } from '../math';
import { reducedMotion, setPlaying, setSelected } from '../figure-ui';

const N = 128;
const PW = 640, PH = 440; // plot viewBox

// Diverging colour map for vorticity: blue (clockwise) – dark – amber/red (anticlockwise)
function colormap(): Uint8ClampedArray {
	const lut = new Uint8ClampedArray(256 * 3);
	const bg = [13, 13, 18], neg = [111, 179, 242], pos = [242, 160, 90], hot = [255, 236, 170];
	for (let i = 0; i < 256; i++) {
		const v = (i / 255) * 2 - 1, a = Math.abs(v);
		let c: number[];
		if (v < 0) c = bg.map((b, k) => b + (neg[k] - b) * a);
		else c = bg.map((b, k) => (a < 0.75 ? b + (pos[k] - b) * (a / 0.75) : pos[k] + (hot[k] - pos[k]) * ((a - 0.75) / 0.25)));
		lut.set(c, i * 3);
	}
	return lut;
}

export function ns2dFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 1',
		`Two-dimensional Navier–Stokes on a ${tex`128\times128`} periodic grid`,
		`Vorticity ${tex`\omega`} (amber anticlockwise, blue clockwise) under ${tex`\omega_t+u\cdot\nabla\omega=\nu\Delta\omega`} on ${tex`[0,2\pi)^2`}, computed by a pseudo-spectral method: FFTs for derivatives and ${tex`-\Delta\psi=\omega`}, the 2/3 dealiasing rule, and fourth-order Runge–Kutta with the viscous term integrated exactly. The plot shows kinetic energy, enstrophy and ${tex`\max|\omega|`}, relative to their starting values. For the continuum unforced 2D equation, maximum absolute vorticity cannot increase and enstrophy cannot increase; the finite spectral approximation can overshoot the maximum principle. The Taylor–Green preset has no nonlinear contribution: with ${tex`k=2`}, vorticity decays as ${tex`e^{-2\nu k^2t}`} and energy and enstrophy as ${tex`e^{-4\nu k^2t}`}. The dashed line checks vorticity; the readout compares its measured and exact decay rates.`,
	);
	const grid = document.createElement('div');
	grid.className = 'ns-grid';
	fig.body.appendChild(grid);
	const canvas = document.createElement('canvas');
	canvas.className = 'field';
	canvas.width = canvas.height = 512;
	grid.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	const small = document.createElement('canvas');
	small.width = small.height = N;
	const sctx = small.getContext('2d')!;
	const img = sctx.createImageData(N, N);
	const lut = colormap();

	const plotWrap = document.createElement('div');
	plotWrap.className = 'plot';
	plotWrap.tabIndex = 0;
	plotWrap.setAttribute('role', 'region');
	plotWrap.setAttribute('aria-label', 'Simulation diagnostics chart; scroll horizontally to read all labels');
	grid.appendChild(plotWrap);
	const svg = el('svg', { viewBox: `0 0 ${PW} ${PH}` }, plotWrap);
	const X0 = 50, X1 = PW - 16, Y0 = 34, Y1 = 330;
	const axes = el('g', {}, svg);
	const curves = ['#6fb3f2', '#5fd3a6', '#f2c14e'].map((c) => el('path', { fill: 'none', stroke: c, 'stroke-width': 1.8 }, svg));
	const exact = el('path', { fill: 'none', stroke: '#e4e4ee', 'stroke-width': 1, 'stroke-dasharray': '3 4', opacity: 0.7 }, svg);
	const legend = [
		['energy E(t) / E(0)', '#6fb3f2'],
		['enstrophy Z(t) / Z(0)', '#5fd3a6'],
		['max |ω| (t) / max |ω| (0)', '#f2c14e'],
	];
	legend.forEach(([label, c], i) => {
		el('line', { x1: X0, x2: X0 + 16, y1: Y1 + 46 + i * 18, y2: Y1 + 46 + i * 18, stroke: c, 'stroke-width': 2 }, svg);
		text(svg, X0 + 22, Y1 + 50 + i * 18, label, { 'font-size': 12, fill: '#c6c6d2' });
	});
	const exactLabel = text(svg, X0 + 300, Y1 + 86, '', { 'font-size': 12, fill: '#c6c6d2' });
	text(svg, X1, Y1 + 30, 'time t →', { 'font-size': 11, 'text-anchor': 'end', fill: '#8a8a9a' });

	let kind: Initial = 'vortices', seed = 1, nu = 1e-3, playing = !reducedMotion();
	let ns = new NS2D(N, nu);
	const field = new Float64Array(N * N);
	let lastU = 1, scale = 1, E0 = 1, Z0 = 1, W0 = 1, tMax = 10, peakW = 0;
	let hist: number[][] = [];

	function axesFor(tm: number): void {
		axes.replaceChildren();
		for (let v = 0; v <= 1.0001; v += 0.25) {
			const y = Y1 - v * (Y1 - Y0) / 1.1;
			el('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: '#1e1e28' }, axes);
			text(axes, X0 - 6, y + 3, v.toFixed(2), { 'font-size': 10, 'text-anchor': 'end', fill: '#5c5c6c' });
		}
		const step = tm <= 10 ? 2 : tm <= 40 ? 10 : 20;
		for (let t = 0; t <= tm + 1e-9; t += step) {
			const x = X0 + (t / tm) * (X1 - X0);
			el('line', { x1: x, x2: x, y1: Y0, y2: Y1, stroke: '#1e1e28' }, axes);
			text(axes, x, Y1 + 15, String(t), { 'font-size': 10, 'text-anchor': 'middle', fill: '#5c5c6c' });
		}
		el('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: '#3a3a48' }, axes);
		text(axes, X0, Y0 - 14, 'each quantity relative to its value at t = 0', { 'font-size': 11, fill: '#8a8a9a' });
	}
	const px = (t: number): number => X0 + (t / tMax) * (X1 - X0);
	const py = (v: number): number => Y1 - (Math.min(v, 1.1) * (Y1 - Y0)) / 1.1;

	function reset(): void {
		ns = new NS2D(N, nu);
		ns.setVorticity(initialVorticity(kind, N, seed));
		const d = ns.diagnostics();
		E0 = d.energy;
		Z0 = d.enstrophy;
		W0 = ns.vorticity(field).maxW;
		scale = W0;
		peakW = W0;
		tMax = 10;
		hist = [[0, 1, 1, 1]];
		axesFor(tMax);
		draw();
	}

	function draw(): void {
		const { maxW, maxU } = ns.vorticity(field);
		lastU = maxU;
		peakW = Math.max(peakW, maxW);
		const data = img.data;
		for (let y = 0; y < N; y++)
			for (let x = 0; x < N; x++) {
				const v = field[(N - 1 - y) * N + x] / scale;
				const k = Math.max(0, Math.min(255, Math.round((v * 0.5 + 0.5) * 255))) * 3;
				const o = (y * N + x) * 4;
				data[o] = lut[k];
				data[o + 1] = lut[k + 1];
				data[o + 2] = lut[k + 2];
				data[o + 3] = 255;
			}
		sctx.putImageData(img, 0, 0);
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(small, 0, 0, canvas.width, canvas.height);

		const d = ns.diagnostics();
		const last = hist[hist.length - 1];
		if (ns.t - last[0] > tMax / 300) hist.push([ns.t, d.energy / E0, d.enstrophy / Z0, maxW / W0]);
		if (ns.t > tMax) {
			tMax = tMax < 40 ? tMax * 2 : tMax + 40;
			axesFor(tMax);
		}
		for (let c = 0; c < 3; c++) curves[c].setAttribute('d', hist.map((h, i) => `${i ? 'L' : 'M'}${px(h[0]).toFixed(1)} ${py(h[c + 1]).toFixed(1)}`).join(''));
		if (kind === 'taylor') {
			// Wavevector (±2, ±2): |k|² = 8, so ω ∝ e^{−8νt} = e^{−2νk²t} with k = 2
			const K2 = 8;
			let p = '';
			for (let i = 0; i <= 100; i++) {
				const t = (i / 100) * tMax;
				p += `${i ? 'L' : 'M'}${px(t).toFixed(1)} ${py(Math.exp(-nu * K2 * t)).toFixed(1)}`;
			}
			exact.setAttribute('d', p);
			exactLabel.textContent = 'exact vorticity e^(−2νk²t)';
			const rate = maxW > 0 && ns.t > 0 ? -Math.log(maxW / W0) / ns.t : 0;
			out.innerHTML = `t = ${ns.t.toFixed(2)} · measured decay rate of ω <b>${ns.t > 0 ? rate.toPrecision(8) : '—'}</b> · exact 2νk² = ${(nu * K2).toPrecision(8)}`;
		} else {
			exact.setAttribute('d', '');
			exactLabel.textContent = '';
			out.innerHTML = `t = ${ns.t.toFixed(2)} · E/E₀ ${(d.energy / E0).toFixed(4)} · Z/Z₀ ${(d.enstrophy / Z0).toFixed(4)} · peak max|ω| / initial ${(peakW / W0).toFixed(4)}`;
		}
	}

	const buttons: HTMLButtonElement[] = [];
	const presets: [Initial, string][] = [
		['vortices', 'Random vortices'],
		['shear', 'Shear layer'],
		['merger', 'Vortex merger'],
		['taylor', 'Taylor–Green'],
	];
	for (const [k, label] of presets) {
		const b = button(fig.controls, label, () => {
			if (k === 'vortices' && kind === 'vortices') seed++;
			kind = k;
			buttons.forEach((x) => setSelected(x, x === b));
			reset();
		});
		setSelected(b, k === kind);
		buttons.push(b);
	}
	const viscosity = slider(fig.controls, 'Viscosity ν', { min: -4, max: -1.5, step: 0.05, value: Math.log10(nu), format: (v) => (10 ** v).toExponential(1) }, (v) => {
		nu = 10 ** v;
		viscosity.setAttribute('aria-valuetext', nu.toExponential(1));
		reset();
	});
	viscosity.setAttribute('aria-valuetext', nu.toExponential(1));
	const play = button(fig.controls, '', () => {
		playing = !playing;
		setPlaying(play, playing);
	});
	setPlaying(play, playing);
	button(fig.controls, 'Restart', () => reset());
	spacer(fig.controls);
	const out = readout(fig.controls);

	reset();
	whenVisible(fig.root, () => {
		if (!playing) return;
		const start = performance.now();
		const dx = (2 * Math.PI) / N;
		// One or two RK4 steps per frame, CFL-limited
		for (let s = 0; s < 2; s++) {
			const dt = Math.min((0.45 * dx) / Math.max(lastU, 1e-6), 0.05);
			ns.step(dt);
			if (performance.now() - start > 9) break;
		}
		draw();
	});
}
