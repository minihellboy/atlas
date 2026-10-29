import { el, pathD } from '../../../overview/thumbs/svg';
import { tex } from '../../../tex';
import { readout, slider } from '../../figure';
import { chart, ink, label, panel, playback, select, studyFigure } from '../../study';
import { observableResponse, tiltedDensity, tiltResponse, type Law } from '../response';

export function responseFigure(host: HTMLElement): void {
	const fig = studyFigure(host, 'Proof lab A', 'Tilt the distribution; watch an observable respond',
		`Each base law has mean 0 and variance 1. Gold is the exact exponentially tilted density; blue is the base density. Right: the first four cumulants, calculated from the log-partition function. The mixture is deliberately not log-concave: covariance alone cannot exclude a bottleneck. The displayed derivative identity ${tex`F_f'(z)=\operatorname{Cov}_{\mu_z}(f,X)`} is checked by quadrature and a centered finite difference. Only the finite plot window is shown; density outside it is not discarded from the formulas.`);
	fig.body.classList.add('study-grid');
	const left = panel(fig.body, 'Reweight by exp(zx), then normalize');
	const svg = chart(left, 'Original and tilted probability densities');
	const right = panel(fig.body, 'Derivatives are statistics');
	const stats = document.createElement('div'); right.appendChild(stats);
	const explanation = document.createElement('p'); explanation.className = 'study-note'; right.appendChild(explanation);
	let law: Law = 'uniform', z = 0, observable = 0;
	const laws: Law[] = ['uniform', 'gaussian', 'exponential', 'mixture'];
	const fs = [(x: number) => x, (x: number) => x * x, Math.sin];
	const out = readout(fig.controls);
	function draw(): void {
		svg.replaceChildren();
		const s = tiltResponse(law, z), X = (x: number): number => 40 + (x + 4) / 14 * 440;
		const max = Math.max(0.5, ...Array.from({ length: 701 }, (_, i) => tiltedDensity(law, z, -4 + i / 50)));
		const Y = (y: number): number => 255 - y / max * 205;
		el('line', { x1: 40, x2: 480, y1: 255, y2: 255, stroke: ink.line }, svg);
		for (const x of [-4, -2, 0, 2, 4, 6, 8, 10]) label(svg, X(x) - 4, 276, String(x), ink.muted, 11);
		for (const [parameter, color] of [[0, ink.blue], [z, ink.gold]] as const) {
			const xy: number[] = [];
			for (let i = 0; i <= 700; i++) { const x = -4 + i / 50; xy.push(X(x), Y(tiltedDensity(law, parameter, x))); }
			el('path', { d: pathD(xy), stroke: color, 'stroke-width': 2, fill: 'none' }, svg);
		}
		el('line', { x1: X(s.mean), x2: X(s.mean), y1: 38, y2: 255, stroke: ink.green, 'stroke-dasharray': '4 4' }, svg);
		label(svg, 40, 24, `z = ${z.toFixed(2)} · mean = ${s.mean.toFixed(3)}`, ink.text, 13);
		stats.innerHTML = `<p>κ₁ = mean: <b>${s.mean.toFixed(5)}</b></p><p>κ₂ = variance: <b>${s.variance.toFixed(5)}</b></p><p>κ₃ = centered third moment: <b>${s.k3.toFixed(5)}</b></p><p>κ₄ = centered fourth moment − 3 variance²: <b>${s.k4.toFixed(5)}</b></p>`;
		explanation.textContent = law === 'exponential' ? 'The normalization ceases to exist at z = 1. Uniform local control near zero is different from control of all possible tilts.' : law === 'mixture' ? 'Two narrow modes can have the same covariance as one Gaussian while making transitions between modes much slower.' : 'The full KLS proof controls all tensor entries in all dimensions, at all derivative orders; these four scalar cumulants expose only the mechanism.';
		const h = 0.0001, f = fs[observable];
		const response = observableResponse(law, z, f);
		const derivative = (observableResponse(law, z + h, f).average - observableResponse(law, z - h, f).average) / (2 * h);
		out.textContent = `E_z f = ${response.average.toFixed(5)} · finite-difference derivative = ${derivative.toFixed(5)} · Cov_z(f,X) = ${response.covariance.toFixed(5)} · residual = ${Math.abs(derivative - response.covariance).toExponential(1)}`;
		svg.setAttribute('aria-label', `${law} density tilted by ${z.toFixed(2)}. Mean ${s.mean.toFixed(3)}, variance ${s.variance.toFixed(3)}.`);
	}
	select(fig.controls, 'Base law', ['Uniform interval', 'Standard Gaussian', 'Shifted exponential', 'Two modes · not log-concave'], (i) => { law = laws[i]; draw(); });
	select(fig.controls, 'Observable f', ['x', 'x²', 'sin x'], (i) => { observable = i; draw(); });
	const range = slider(fig.controls, 'Tilt z', { min: -0.7, max: 0.7, step: 0.01, value: z }, (v) => { z = v; draw(); });
	let phase = 0;
	playback(fig.controls, fig.root, (dt) => { phase += dt * 0.5; range.value = String(0.7 * Math.sin(phase)); range.dispatchEvent(new Event('input')); });
	fig.controls.appendChild(out); draw();
}
