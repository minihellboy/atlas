import { button, readout, slider } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { dilationDefect, dOmega, lee, leePeriod, leeWedgeOmega, randomPoint, TRIPLES } from '../math';

// Figure 3: the dilation-invariant Hermitian form on ℂ² ∖ 0 at a point: its
// exterior derivative by finite differences against θ∧ω, and the period of θ
export function metricFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 3',
		'The natural metric, and how it fails to be closed',
		`The form ${tex`\omega = \tfrac{i}{2}\,(dz_1\wedge d\bar z_1 + dz_2 \wedge d\bar z_2)/|z|^2`} is positive and unchanged by every dilation, so it is a Hermitian metric on the Hopf surface. A Kähler metric needs ${tex`d\omega = 0`}. The table evaluates ${tex`d\omega`} at a point by finite differences, in the real coordinates ${tex`(x_1, y_1, x_2, y_2)`}, and compares it with ${tex`\theta \wedge \omega`} for the 1-form ${tex`\theta = -d\log|z|^2`}. They agree: ${tex`d\omega = \theta\wedge\omega`}. Near any point ${tex`\omega`} is a Kähler metric divided by a function, here the flat metric over ${tex`|z|^2`}, which is what locally conformally Kähler means. Globally the function does not exist: ${tex`\theta`} is closed, but its integral once around the circle factor is ${tex`-2\log\lambda \ne 0`}, so it is not ${tex`d`} of anything on the quotient.`,
	);
	const table = document.createElement('div');
	table.className = 'study-table hs-data';
	fig.body.appendChild(table);
	const out = readout(fig.controls);
	let seed = 5, lambda = 2;
	const NAMES = ['x₁', 'y₁', 'x₂', 'y₂'];

	function draw(): void {
		const x = randomPoint(seed), u = randomPoint(seed + 31), v = randomPoint(seed + 77);
		const d = dOmega(x), w = leeWedgeOmega(x);
		const worst = Math.max(...d.map((t, i) => Math.abs(t - w[i])));
		const size = Math.hypot(...d);
		const f = (t: number): string => (t < 0 ? '−' : ' ') + Math.abs(t).toFixed(6);
		table.innerHTML = `<table><thead><tr><th>component</th><th>dω (finite differences)</th><th>θ ∧ ω</th><th>difference</th></tr></thead><tbody>${TRIPLES.map(
			(t, i) => `<tr><th>d${t.map((a) => NAMES[a]).join(' ∧ d')}</th><td>${f(d[i])}</td><td>${f(w[i])}</td><td class="${Math.abs(d[i] - w[i]) < 1e-6 ? 'ok' : 'bad'}">${Math.abs(d[i] - w[i]).toExponential(1)}</td></tr>`,
		).join('')}</tbody></table>
		<p class="hs-note">at the point (${x.map((t) => t.toFixed(3)).join(', ')}), θ = (${lee(x).map((t) => t.toFixed(3)).join(', ')})</p>`;
		const period = leePeriod(x, lambda);
		out.textContent = `${worst < 1e-6 ? '✓' : '✗'} dω = θ∧ω to ${worst.toExponential(1)}, and |dω| = ${size.toFixed(4)} ≠ 0   ·   ω(λu, λv) at λx − ω(u, v) at x = ${dilationDefect(x, u, v, lambda).toExponential(1)}   ·   ∮θ = ${period.toFixed(6)} = −2 log ${lambda.toFixed(2)}`;
	}
	button(fig.controls, 'New point', () => {
		seed += 1;
		draw();
	});
	slider(fig.controls, 'λ', { min: 1.2, max: 5, step: 0.05, value: lambda, format: (v) => v.toFixed(2) }, (v) => {
		lambda = v;
		draw();
	});
	draw();
}
