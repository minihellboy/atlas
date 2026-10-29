import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, spacer, whenVisible } from '../../figure';
import { tex } from '../../../tex';
import { splitSvg } from './split';
import { clmBlowupTime, clmExact, CLMSolver, hilbert } from '../math';
import { setPlaying, setRange, setSelected } from '../figure-ui';

const H = 395, N = 2048;

// Each preset carries its Hilbert transform in closed form (H cos kx = sin kx,
// H sin kx = −cos kx), so the exact ‖ω‖∞ can be found at any resolution
interface Preset {
	label: string;
	f: (x: number) => number;
	hf: (x: number) => number;
}

const PRESETS: Preset[] = [
	{ label: 'ω₀ = cos x', f: (x) => Math.cos(x), hf: (x) => Math.sin(x) },
	{ label: 'ω₀ = cos x + 0.6 sin 2x', f: (x) => Math.cos(x) + 0.6 * Math.sin(2 * x), hf: (x) => Math.sin(x) - 0.6 * Math.cos(2 * x) },
];

const exactAt = (p: Preset, t: number, x: number): number => {
	const w = p.f(x), a = 2 - t * p.hf(x), b = t * w;
	return (4 * w) / (a * a + b * b);
};

// Where |ω| peaks: a coarse scan
function peakX(p: Preset, t: number): number {
	let best = 0, bx = 0;
	for (let i = 0; i < 4096; i++) {
		const x = (2 * Math.PI * i) / 4096, v = Math.abs(exactAt(p, t, x));
		if (v > best) {
			best = v;
			bx = x;
		}
	}
	return bx;
}

// Sample points for drawing the exact solution: uniform, plus dense near the spike
function exactSamples(p: Preset, t: number, T: number): number[] {
	const xs: number[] = [];
	for (let i = 0; i <= 1024; i++) xs.push((2 * Math.PI * i) / 1024);
	const c = peakX(p, t), w = Math.max(1e-4, (T - t) * 2);
	for (let i = -300; i <= 300; i++) xs.push(c + (i / 300) * 12 * w * Math.abs(i / 300) ** 1.5);
	return xs.filter((x) => x >= 0 && x <= 2 * Math.PI).sort((a, b) => a - b);
}

// sup over x of the exact solution: a coarse scan, then golden-section refinement
function exactSup(p: Preset, t: number): number {
	const g = (x: number): number => Math.abs(exactAt(p, t, x));
	const M = 4096;
	let best = 0, bx = 0;
	for (let i = 0; i < M; i++) {
		const x = (2 * Math.PI * i) / M, v = g(x);
		if (v > best) {
			best = v;
			bx = x;
		}
	}
	let lo = bx - (2 * Math.PI) / M, hi = bx + (2 * Math.PI) / M;
	const r = (Math.sqrt(5) - 1) / 2;
	for (let k = 0; k < 60; k++) {
		const m1 = hi - r * (hi - lo), m2 = lo + r * (hi - lo);
		if (g(m1) > g(m2)) hi = m2;
		else lo = m1;
	}
	return Math.max(best, g((lo + hi) / 2));
}

export function clmFigure(host: HTMLElement): void {
	const fig = figure(
		host,
		'Figure 4',
		'A one-line model that does blow up: Constantin–Lax–Majda',
		`The CLM equation ${tex`\omega_t=\omega\,H\omega`} keeps a nonlocal stretching term and drops transport. Here ${tex`H`} is the periodic Hilbert transform, with ${tex`H\cos x=\sin x`}. Its exact solution is ${tex`\omega=4\omega_0/\big((2-tH\omega_0)^2+t^2\omega_0^2\big)`}. For these presets, the first forward singularity is at ${tex`T^*=2/\max H\omega_0`}, with the maximum taken over zeros of ${tex`\omega_0`}. Blue is a pseudo-spectral RK4 solution on 2048 points; dashed gold is the exact formula. The readout reports their relative error at grid points. A spectral-tail test stops the numerical curve once the spike becomes too thin to resolve. Right: maximum vorticity against time remaining on log axes; for ${tex`\omega_0=\cos x`}, it is exactly ${tex`4/(4-t^2)\approx1/(T^*-t)`}. This model is not an Euler or Navier–Stokes solution.`,
	);
	const [svgL, svgR] = splitSvg(fig.body, H, [[0, 600], [610, 490]]);
	const L = { x0: 50, x1: 560, y0: 30, y1: 300 };
	const R = { x0: 660, x1: 1080, y0: 30, y1: 300 };
	text(svgL, L.x0, 16, 'ω(x, t) on the circle x ∈ [0, 2π)', { 'font-size': 12, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	text(svgR, R.x0, 16, '‖ω(t)‖∞ against T* − t', { 'font-size': 12, fill: '#e4e4ee', 'font-family': 'Georgia, serif' });
	const leftAxes = el('g', {}, svgL);
	const w0Path = el('path', { fill: 'none', stroke: '#3a3a4a', 'stroke-width': 1.2 }, svgL);
	const numPath = el('path', { fill: 'none', stroke: '#6fb3f2', 'stroke-width': 3, 'stroke-opacity': 0.85 }, svgL);
	const exPath = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, svgL);
	const yLabels = [0, 1, 2, 3, 4].map(() => text(svgL, L.x0 - 6, 0, '', { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' }));
	const yLines = [0, 1, 2, 3, 4].map(() => el('line', { x1: L.x0, x2: L.x1, stroke: '#1c1c26' }, leftAxes));
	for (let k = 0; k <= 4; k++) {
		const x = L.x0 + (k / 4) * (L.x1 - L.x0);
		el('line', { x1: x, x2: x, y1: L.y0, y2: L.y1, stroke: '#1c1c26' }, leftAxes);
		text(leftAxes, x, L.y1 + 14, ['0', 'π/2', 'π', '3π/2', '2π'][k], { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
	}
	([['numerical (RK4, FFT Hilbert transform)', '#6fb3f2'], ['exact formula', '#f2c14e'], ['initial ω₀', '#9696a8']] as [string, string][]).forEach(([l, c], i) => {
		const y = L.y1 + 34 + i * 19;
		el('line', { x1: L.x0, x2: L.x0 + 18, y1: y, y2: y, stroke: c, 'stroke-width': 2, 'stroke-dasharray': i === 1 ? '5 4' : '' }, svgL);
		text(svgL, L.x0 + 24, y + 4, l, { 'font-size': 12, fill: '#c6c6d2' });
	});

	// Right panel: log-log, x = log10(T* − t) from 0 down to −3, y = log10 ‖ω‖∞ from −0.5 to 3.5
	const LX0 = Math.log10(2), LX1 = -3, LY0 = -0.5, LY1 = 3.5;
	const rx = (lx: number): number => R.x0 + ((lx - LX0) / (LX1 - LX0)) * (R.x1 - R.x0);
	const ry = (ly: number): number => R.y1 - ((Math.max(LY0, Math.min(LY1, ly)) - LY0) / (LY1 - LY0)) * (R.y1 - R.y0);
	for (let e = 0; e <= 3; e++) {
		el('line', { x1: R.x0, x2: R.x1, y1: ry(e), y2: ry(e), stroke: '#1c1c26' }, svgR);
		text(svgR, R.x0 - 6, ry(e) + 3, `${10 ** e}`, { 'font-size': 9, 'text-anchor': 'end', fill: '#5c5c6c' });
	}
	for (let e = 0; e >= -3; e--) {
		el('line', { x1: rx(e), x2: rx(e), y1: R.y0, y2: R.y1, stroke: '#1c1c26' }, svgR);
		text(svgR, rx(e), R.y1 + 14, `${10 ** e}`, { 'font-size': 9, 'text-anchor': 'middle', fill: '#5c5c6c' });
	}
	text(svgR, R.x1, R.y1 + 30, 'T* − t  →  0', { 'font-size': 10, 'text-anchor': 'end', fill: '#8a8a9a' });
	const ref = el('path', { fill: 'none', stroke: '#8a8a9a', 'stroke-dasharray': '2 4' }, svgR);
	const refLabel = text(svgR, 0, 0, 'slope −1: 1/(T* − t)', { 'font-size': 10, fill: '#8a8a9a' });
	const exNorm = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 1.6 }, svgR);
	const numDots = el('g', {}, svgR);
	const limit = el('line', { y1: R.y0, y2: R.y1, stroke: '#f07a6e', 'stroke-dasharray': '3 3' }, svgR);
	const limitLabel = text(svgR, 0, R.y0 + 10, 'grid resolution limit', { 'font-size': 9.5, fill: '#f07a6e' });
	const cursor = el('line', { y1: R.y0, y2: R.y1, stroke: '#e4e4ee', 'stroke-opacity': 0.35 }, svgR);
	const curDot = el('circle', { r: 4.5, fill: '#f2c14e' }, svgR);

	let preset = 0, playing = false, lt = LX0, dirty = true, hold = 0; // lt = log10(T* − t)
	let w0: Float64Array = new Float64Array(N), hw0: Float64Array = new Float64Array(N), T = 2, solver = new CLMSolver(w0);
	const ex: Float64Array = new Float64Array(N), xs = new Float64Array(N);
	for (let i = 0; i < N; i++) xs[i] = (2 * Math.PI * i) / N;
	let lostAt = NaN;
	let samples: [number, number][] = [];

	const maxAbs = (a: Float64Array): number => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
	const exactMax = (t: number): number => exactSup(PRESETS[preset], t);
	function resetNumerics(): void {
		solver = new CLMSolver(w0);
		lostAt = NaN;
		samples = [];
		numDots.replaceChildren();
		limit.setAttribute('stroke-opacity', '0');
		limitLabel.textContent = '';
		dirty = true;
	}

	function load(): void {
		const f = PRESETS[preset].f;
		w0 = Float64Array.from(xs, f);
		hw0 = hilbert(w0);
		T = clmBlowupTime(w0, hw0);
		resetNumerics();
		hold = 0;
		let d = '';
		for (let i = 0; i <= 120; i++) {
			const l = LX0 + (i / 120) * (LX1 - LX0), t = T - 10 ** l;
			if (t < 0) continue;
			d += `${d ? 'L' : 'M'}${rx(l).toFixed(1)} ${ry(Math.log10(exactMax(t))).toFixed(1)}`;
		}
		exNorm.setAttribute('d', d);
		// Reference slope −1 through the exact curve at T* − t = 10^-2.5
		const c = Math.log10(exactMax(T - 10 ** -2.5)) - 2.5;
		ref.setAttribute('d', `M${rx(0)} ${ry(c)}L${rx(-3)} ${ry(c + 3)}`);
		refLabel.setAttribute('x', String(rx(-1.2) + 14));
		refLabel.setAttribute('y', String(ry(c + 1.2) + 24));
		lt = Math.log10(T);
		w0Path.setAttribute('d', line(w0, 1.2));
	}

	let yMax = 1.2;
	function line(f: Float64Array, ym: number): string {
		let d = '';
		const step = 2;
		for (let i = 0; i <= N; i += step) {
			const v = f[i % N];
			const x = L.x0 + (i / N) * (L.x1 - L.x0);
			const y = (L.y0 + L.y1) / 2 - (Math.max(-ym, Math.min(ym, v)) / ym) * ((L.y1 - L.y0) / 2);
			d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
		}
		return d;
	}

	function draw(): void {
		const t = Math.max(0, T - 10 ** lt);
		clmExact(w0, hw0, t, ex);
		const m = exactMax(t);
		yMax = Math.max(1.2, m * 1.1);
		for (let k = 0; k <= 4; k++) {
			const v = yMax * (1 - k / 2);
			const y = L.y0 + (k / 4) * (L.y1 - L.y0);
			yLines[k].setAttribute('y1', String(y));
			yLines[k].setAttribute('y2', String(y));
			yLabels[k].setAttribute('y', String(y + 3));
			yLabels[k].textContent = Math.abs(v) < 1e-9 ? '0' : v.toPrecision(3);
		}
		w0Path.setAttribute('d', line(w0, yMax));
		const pr = PRESETS[preset];
		exPath.setAttribute('d', exactSamples(pr, t, T).map((x, i) => `${i ? 'L' : 'M'}${(L.x0 + (x / (2 * Math.PI)) * (L.x1 - L.x0)).toFixed(2)} ${((L.y0 + L.y1) / 2 - (Math.max(-yMax, Math.min(yMax, exactAt(pr, t, x))) / yMax) * ((L.y1 - L.y0) / 2)).toFixed(1)}`).join(''));
		const arrived = solver.t >= t - 1e-12 && solver.resolved;
		if (arrived) {
			numPath.setAttribute('d', line(solver.w, yMax));
			let err = 0;
			for (let i = 0; i < N; i++) err = Math.max(err, Math.abs(solver.w[i] - ex[i]));
			out.innerHTML = `t = ${t.toFixed(4)} · T* = ${T.toFixed(4)} · ‖ω‖∞ exact ${m.toPrecision(6)}, numerical ${maxAbs(solver.w).toPrecision(6)} · max error ${(err / m).toExponential(1)} relative`;
		} else {
			numPath.setAttribute('d', '');
			out.innerHTML = solver.resolved
				? `t = ${t.toFixed(4)} · integrating… (numerical solution at t = ${solver.t.toFixed(4)})`
				: `t = ${t.toFixed(4)} · ‖ω‖∞ exact ${m.toPrecision(6)} · numerical solution stopped at T* − t = ${(10 ** lostAt).toExponential(1)}: the spike is thinner than the grid resolves`;
		}
		cursor.setAttribute('x1', rx(lt).toFixed(1));
		cursor.setAttribute('x2', rx(lt).toFixed(1));
		curDot.setAttribute('cx', rx(lt).toFixed(1));
		curDot.setAttribute('cy', ry(Math.log10(m)).toFixed(1));
	}

	// Advance the numerical solution a bounded amount per frame; record ‖ω‖∞ samples
	function compute(): void {
		const t = Math.max(0, T - 10 ** lt);
		if (solver.t > t + 1e-12) {
			resetNumerics();
		}
		if (!solver.resolved) return;
		const start = performance.now();
		while (solver.t < t - 1e-12 && solver.resolved && performance.now() - start < 8) {
			// Step to the next sample point (every 0.05 decades) or to t
			const nextL = Math.floor(Math.log10(T - solver.t) / 0.05 - 1e-9) * 0.05;
			const target = Math.min(t, T - 10 ** nextL);
			solver.advance(target, 4);
			if (solver.resolved && Math.abs(solver.t - target) < 1e-12 && target < t) {
				samples.push([Math.log10(T - solver.t), Math.log10(maxAbs(solver.w))]);
				el('circle', { cx: rx(samples[samples.length - 1][0]), cy: ry(samples[samples.length - 1][1]), r: 2.2, fill: '#6fb3f2' }, numDots);
			}
		}
		if (!solver.resolved && Number.isNaN(lostAt)) {
			lostAt = Math.log10(T - solver.t);
			limit.setAttribute('x1', rx(lostAt).toFixed(1));
			limit.setAttribute('x2', rx(lostAt).toFixed(1));
			limit.setAttribute('stroke-opacity', '0.8');
			limitLabel.setAttribute('x', (rx(lostAt) + 4).toFixed(1));
			limitLabel.textContent = 'grid resolution limit';
		}
	}

	const pbtns = PRESETS.map((p, i) => {
		const b = button(fig.controls, p.label, () => {
			preset = i;
			pbtns.forEach((x, j) => setSelected(x, j === i));
			load();
			setSlider();
		});
		setSelected(b, i === preset);
		return b;
	});
	const play = button(fig.controls, '', () => {
		playing = !playing;
		setPlaying(play, playing);
	});
	setPlaying(play, playing);
	const tIn = slider(fig.controls, 'Time remaining T* − t', { min: LX1, max: LX0, step: 0.01, value: lt, format: (v) => (10 ** v).toExponential(1) }, (v) => {
		lt = Math.min(v, Math.log10(T));
		playing = false;
		hold = 0;
		dirty = true;
		setPlaying(play, playing);
		setSlider();
	});
	tIn.step = 'any'; // include the exact initial time for either preset
	const setSlider = (): void => {
		tIn.max = String(Math.log10(T));
		setRange(tIn, lt, (10 ** lt).toExponential(1));
	};
	spacer(fig.controls);
	const out = readout(fig.controls);

	load();
	setSlider();
	draw();
	whenVisible(fig.root, (_t, dt) => {
		const previousTime = solver.t, previousLt = lt, wasResolved = solver.resolved;
		if (playing) {
			const t = Math.max(0, T - 10 ** lt);
			// Wait for the numerics to catch up before moving on (until they lose resolution)
			if (!solver.resolved || solver.t >= t - 1e-12) {
				if (lt <= LX1) {
					hold += dt;
					if (hold > 2) {
						hold = 0;
						lt = Math.log10(T);
						resetNumerics();
					}
				} else lt = Math.max(LX1, lt - dt * 0.45);
			}
			setSlider();
		}
		compute();
		if (dirty || lt !== previousLt || solver.t !== previousTime || solver.resolved !== wasResolved) {
			draw();
			dirty = false;
		}
	});
}
