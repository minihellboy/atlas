import { el, pathD } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { chart, ink, label, panel, playback, select, studyFigure } from '../../study';
import { hermite, ouBudget } from '../response';

export function relaxationFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab B', 'A spectral gap is a bound on how long memory survives',
		`An exact Gaussian reference model: ${tex`L=\partial_x^2-x\partial_x`}, with normalized Hermite eigenfunctions ${tex`h_k`} and ${tex`Lh_k=-kh_k`}. Each mode of ${tex`P_tf`} decays as ${tex`e^{-kt}`}. The variance derivative is exactly minus twice the gradient energy. The dotted envelope is ${tex`\operatorname{Var}(f)e^{-2t}`}, from the Gaussian Poincaré constant 1. This solves the Gaussian model, not a general convex-body diffusion or the KLS theorem.`);
	fig.body.classList.add('study-grid');
	const left = chart(panel(fig.body, 'The observable forgets its shape'), 'Initial and evolving Hermite observable');
	const right = chart(panel(fig.body, 'Every nonlinear mode decays'), 'Logarithm of variance and spectral gap envelope');
	let t = 0, preset = 0;
	const modes = [[1, 0.8, 0.4, 0.2], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1]];
	const out = readout(fig.controls);
	function draw(): void {
		const c = modes[preset], initial = ouBudget(c, 0), current = ouBudget(c, t);
		left.replaceChildren(); right.replaceChildren();
		const f = (x: number, time: number): number => c.reduce((sum, v, i) => sum + v * Math.exp(-(i + 1) * time) * hermite(i + 1, x), 0);
		const samples = Array.from({ length: 241 }, (_, i) => -3 + i / 40);
		const amplitude = Math.max(1, ...samples.map((x) => Math.abs(f(x, 0))));
		el('line', { x1: 40, x2: 480, y1: 150, y2: 150, stroke: ink.line }, left);
		for (const [time, color] of [[0, ink.blue], [t, ink.gold]] as const) {
			el('path', { d: pathD(samples.flatMap((x) => [40 + (x + 3) / 6 * 440, 150 - f(x, time) / amplitude * 110])), stroke: color, 'stroke-width': 2, fill: 'none' }, left);
		}
		label(left, 40, 24, `blue: f    gold: P_t f    t = ${t.toFixed(2)}`, ink.muted, 12);
		label(left, 40, 284, 'x from −3 to 3; vertical scale held fixed', ink.muted, 11);
		const X = (time: number): number => 52 + time / 3 * 420;
		const Y = (v: number): number => 250 - (Math.log(Math.max(v, 1e-12) / initial.variance) + 24) / 24 * 205;
		for (const power of [0, -6, -12, -18, -24]) {
			el('line', { x1: 52, x2: 472, y1: Y(initial.variance * Math.exp(power)), y2: Y(initial.variance * Math.exp(power)), stroke: ink.line }, right);
			label(right, 2, Y(initial.variance * Math.exp(power)) + 4, `e^${power}`, ink.muted, 10);
		}
		for (const [envelope, color] of [[true, ink.muted], [false, ink.green]] as const) {
			const xy: number[] = [];
			for (let i = 0; i <= 180; i++) { const time = i / 60; xy.push(X(time), Y(envelope ? initial.variance * Math.exp(-2 * time) : ouBudget(c, time).variance)); }
			el('path', { d: pathD(xy), stroke: color, 'stroke-width': 2, 'stroke-dasharray': envelope ? '4 4' : '', fill: 'none' }, right);
		}
		el('circle', { cx: X(t), cy: Y(current.variance), r: 4, fill: ink.gold }, right);
		label(right, 52, 24, 'variance / initial variance (log scale)', ink.muted, 12);
		for (const time of [0, 1, 2, 3]) label(right, X(time), 275, String(time), ink.muted, 11);
		out.textContent = `t = ${t.toFixed(2)} · variance = ${current.variance.toPrecision(4)} · gradient energy = ${current.energy.toPrecision(4)} · variance / energy = ${current.ratio.toFixed(4)} ≤ 1 · d(variance)/dt = ${(-2 * current.energy).toPrecision(4)}`;
		right.setAttribute('aria-label', out.textContent);
	}
	select(fig.controls, 'Initial modes', ['Mixed 1–4', 'Linear only', 'Quadratic only', 'Fourth mode only'], (i) => { preset = i; draw(); });
	const range = slider(fig.controls, 'Diffusion time', { min: 0, max: 3, step: 0.01, value: t }, (v) => { t = v; draw(); });
	playback(fig.controls, fig.root, (dt) => { t = (t + dt * 0.3) % 3; range.value = String(t); range.dispatchEvent(new Event('input')); });
	fig.controls.appendChild(out); draw();
}
