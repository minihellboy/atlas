import { el, text } from '../../../overview/thumbs/svg';
import { button, figure, readout, slider, whenVisible } from '../../figure';
import { tex, texBlock } from '../../../tex';
import { setPlaying, setSelected } from '../figure-ui';
import { waveMoments } from '../math';

export function wavesFigure(host: HTMLElement): void {
	const fig = figure(host, 'Figure 8', 'Zero average velocity can still carry a nonzero momentum flux',
		`Exact phase-averaging example: ${tex`w_r=A\cos(n\theta+\phi)`} and ${tex`w_\theta=A\cos(n\theta+\phi+\delta)`}. Each averages to zero, but ${tex`\langle w_rw_\theta\rangle=(A^2/2)\cos\delta`}. With aligned components this is the mean-square identity ${tex`\langle w^2\rangle=A^2/2`}. The values are checked by periodic quadrature on 1024 points. At a fixed radius, multiplication by ${tex`r`} gives the corresponding radial angular-momentum flux per unit density. This example is not a full divergence-free pulse field; its purpose is the averaging identity.`);
	const modes = document.createElement('div');
	modes.className = 'ns-mode-row';
	modes.setAttribute('role', 'group');
	modes.setAttribute('aria-label', 'Velocity correlation');
	fig.body.appendChild(modes);
	const grid = document.createElement('div');
	grid.className = 'ns-waves-grid';
	fig.body.appendChild(grid);
	const chart = document.createElement('div');
	chart.className = 'ns-chart-scroll';
	chart.tabIndex = 0;
	chart.setAttribute('role', 'region');
	chart.setAttribute('aria-label', 'Wave and squared-wave chart; scroll horizontally for the full phase interval');
	grid.appendChild(chart);
	const svg = el('svg', { viewBox: '0 0 650 310' }, chart);
	const X0 = 50, X1 = 620, Y0 = 45, Y1 = 250;
	const px = (x: number): number => X0 + x / (2 * Math.PI) * (X1 - X0);
	const py = (y: number): number => Y1 - (y + 4.4) / 8.8 * (Y1 - Y0);
	for (const v of [-4, -2, 0, 2, 4]) {
		el('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: v === 0 ? '#5b5b70' : '#252530' }, svg);
		text(svg, X0 - 8, py(v) + 4, String(v), { 'text-anchor': 'end' });
	}
	for (let i = 0; i <= 4; i++) text(svg, px(i * Math.PI / 2), Y1 + 18, ['0', 'π/2', 'π', '3π/2', '2π'][i], { 'text-anchor': i === 4 ? 'end' : 'middle' });
	const wave = el('path', { fill: 'none', stroke: '#6fb3f2', 'stroke-width': 2.1 }, svg);
	const partner = el('path', { fill: 'none', stroke: '#5fd3a6', 'stroke-width': 1.7, 'stroke-dasharray': '3 4' }, svg);
	const square = el('path', { fill: 'none', stroke: '#f2c14e', 'stroke-width': 2.1 }, svg);
	const average = el('line', { x1: X0, x2: X1, stroke: '#f2c14e', 'stroke-dasharray': '5 4' }, svg);
	text(svg, X0, 18, 'blue: radial velocity    green: azimuthal velocity', { fill: '#c6c6d2' });
	text(svg, X0, 36, 'amber: their product    amber dashes: its average', { fill: '#c6c6d2' });
	text(svg, X1, 295, 'phase θ around one full turn', { 'text-anchor': 'end' });
	const values = document.createElement('div');
	values.className = 'ns-budget ns-wave-budget';
	values.innerHTML = '<div><span>Both velocity averages ⟨wᵣ⟩, ⟨wθ⟩</span><b class="ns-wave-mean"></b></div><div><span>Mean radial momentum flux ⟨wᵣwθ⟩</span><b class="ns-wave-square"></b></div><p>Aligned: outward motion carries a positive velocity surplus; inward motion carries a deficit. Both products have the same sign. Change the correlation to reverse or cancel the mean flux.</p>';
	grid.appendChild(values);
	const details = document.createElement('details');
	details.className = 'ns-technical';
	details.innerHTML = `<summary>From a squared wave to Reynolds stress</summary>
		${texBlock`\langle w_r\rangle=\langle w_\theta\rangle=0,\qquad \langle w_rw_\theta\rangle=\frac{A^2}{2}\cos\delta.`}
		<p>Multiplying the two cosines produces a constant term plus an oscillatory term whose average vanishes. At fixed correlation, doubling amplitude quadruples the flux; increasing frequency alone leaves its average unchanged. Correlation, not merely the presence of oscillations, determines the direction and size of transport.</p>
		<p>The square matters because advection is quadratic. Schematically decompose a divergence-free flow into its mean and fluctuation, ${tex`u=U+w`}, ${tex`\langle w\rangle=0`}. If averaging commutes with differentiation, the mean momentum equation contains</p>
		${texBlock`\partial_tU+(U\cdot\nabla)U-\nu\Delta U+\nabla P=\langle f\rangle-\nabla\cdot\langle w\otimes w\rangle.`}
		<p>A constant stress has zero divergence and cannot supply this mean force. The paper must control envelopes, vector polarisations and spatial variation to generate the required stress divergence. This is where the scalar identity ends and the difficult geometric construction begins.</p>`;
	details.insertAdjacentHTML('beforeend', `${texBlock`a^TRa=\langle(a\cdot w)^2\rangle\ge0,\qquad |R_{r\theta}|^2\le R_{rr}R_{\theta\theta}.`}
		<p>This is also a covariance matrix from statistics: it is positive semidefinite, although its off-diagonal entries can have either sign. Reversing the flux does not make kinetic energy negative. These constraints help explain why the paper must realise an admissible stress cone, rather than assign arbitrary stress components.</p>`);
	fig.body.appendChild(details);
	let amplitude = 1, frequency = 3, phase = 0, offset = 0, playing = false;
	function draw(): void {
		let d = '', dp = '', d2 = '';
		for (let i = 0; i <= 640; i++) {
			const x = 2 * Math.PI * i / 640, w = amplitude * Math.cos(frequency * x + phase);
			const wp = amplitude * Math.cos(frequency * x + phase + offset);
			d += `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(w).toFixed(1)}`;
			dp += `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(wp).toFixed(1)}`;
			d2 += `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(w * wp).toFixed(1)}`;
		}
		wave.setAttribute('d', d);
		partner.setAttribute('d', dp);
		square.setAttribute('d', d2);
		const exact = amplitude * amplitude / 2 * Math.cos(offset);
		average.setAttribute('y1', String(py(exact)));
		average.setAttribute('y2', String(py(exact)));
		const q = waveMoments(amplitude, frequency, phase, 1024, offset);
		values.querySelector('.ns-wave-mean')!.textContent = Math.max(Math.abs(q.mean), Math.abs(q.partnerMean)) < 1e-12 ? '≈ 0' : q.mean.toExponential(2);
		values.querySelector('.ns-wave-square')!.textContent = (Math.abs(q.flux) < 1e-12 ? 0 : q.flux).toFixed(4);
		const explanation = amplitude === 0 ? 'With zero amplitude there are no perturbations and no momentum flux.' : correlations.find(([delta]) => delta === offset)![2];
		values.querySelector('p')!.textContent = explanation + ' A spatially constant flux still has zero divergence; the full construction needs spatial variation.';
		out.textContent = `A = ${amplitude.toFixed(2)} · n = ${frequency} · quadrature flux = ${(Math.abs(q.flux) < 1e-12 ? 0 : q.flux).toFixed(6)} · exact (A²/2)cos δ = ${exact.toFixed(6)}`;
	}
	const correlations = [
		[0, 'Together: positive flux', 'Outward motion carries a velocity surplus; inward motion carries a deficit. Both products are positive.'],
		[Math.PI / 2, 'Quarter-cycle: zero flux', 'The components are a quarter-cycle apart. Positive and negative products cancel: zero component means do not guarantee a nonzero mean flux.'],
		[Math.PI, 'Opposed: negative flux', 'Outward motion carries a deficit and inward motion carries a surplus. The mean flux reverses sign while the component energies remain positive.'],
	] as const;
	const choices = correlations.map(([delta, label], index) => button(modes, label, () => {
		offset = delta;
		choices.forEach((b, i) => setSelected(b, i === index));
		draw();
	}));
	choices.forEach((b, i) => setSelected(b, i === 0));
	slider(fig.controls, 'Wave amplitude A', { min: 0, max: 2, step: 0.05, value: amplitude, format: v => v.toFixed(2) }, v => { amplitude = v; draw(); });
	slider(fig.controls, 'Oscillations per turn n', { min: 1, max: 16, step: 1, value: frequency }, v => { frequency = v; draw(); });
	const play = button(fig.controls, 'Play', () => { playing = !playing; setPlaying(play, playing); });
	setPlaying(play, playing);
	const out = readout(fig.controls);
	draw();
	whenVisible(fig.root, (_t, dt) => {
		if (!playing) return;
		phase = (phase + dt * 1.5) % (2 * Math.PI);
		draw();
	});
}
