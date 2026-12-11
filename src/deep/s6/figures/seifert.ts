import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider, spacer, wideHost } from '../../figure';
import { ink, playback, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { drawWeightedOrbits } from '../../weighted';

const W = 1100, H = 520;

// Figure 15: the Seifert fibration of S³ with multiplicities 3 and 4, the
// orbits of λ·(z, w) = (λ³z, λ⁴w), in stereographic projection. This is the
// quotient of the six-sphere by the three-dimensional subtorus ker ψ.
export function seifertFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 15',
		'What is left of the fibres: circles in S³, winding 3 and 4 times',
		`The unit sphere ${tex`S^3 \subset \mathbb{C}^2`} in stereographic projection, filled by the orbits of the circle action ${tex`\lambda\cdot(z, w) = (\lambda^3 z, \lambda^4 w)`}. The blue circle ${tex`w = 0`} is fixed by the cube roots of unity, so ${tex`\lambda`} runs around it three times: a fibre of multiplicity 3. The green axis ${tex`z = 0`} (a circle through the point at infinity) has multiplicity 4. Every other orbit is a (3, 4) torus knot lying on a torus ${tex`|z| = \text{const}`}, running 3 times along the blue circle while winding 4 times around it. Shrink the torus onto the blue circle and the knot wraps it three times: the same picture as a general 2-torus of ${tex`Y`} approaching the triple fibre over ${tex`t = 0`}. Collapsing the three torus directions in ${tex`\ker\psi`} turns ${tex`Y \to \mathbb{P}^1`} into exactly this fibration.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Seifert fibration of the three-sphere with multiplicities 3 and 4' }, wideHost(fig.body, 640));
	const g = el('g', {}, svg);
	const info = el('g', {}, svg);
	const out = readout(fig.controls);
	let eta = 0.62, count = 3, yaw = 0.5;

	function draw(): void {
		drawWeightedOrbits(g, 3, 4, eta, count, { cx: 360, cy: 262, scale: 118, yaw, clip: [20, 10, 680, H - 20], id: 's6-seif-clip' });

		info.replaceChildren();
		const RX = 730;
		const lines: [string, string, number][] = [
			['λ·(z, w) = (λ³z, λ⁴w) on S³', ink.text, 16],
			['● w = 0: fibre of multiplicity 3', ink.blue, 14],
			['● z = 0: fibre of multiplicity 4', ink.green, 14],
			[`● ${count} regular fibre${count > 1 ? 's' : ''}: (3, 4) torus knots`, ink.gold, 14],
			[`on the torus |z| = ${Math.cos(eta).toFixed(2)}, |w| = ${Math.sin(eta).toFixed(2)}`, ink.muted, 14],
			['base: S² with cone points of order 3, 4', ink.text, 14],
			['|H₁| = |4m + 3n| = 1  ⇔  the total space is S³', ink.text, 14],
		];
		lines.forEach(([s, c, f], k) => text(info, RX, 120 + k * 36, s, { 'font-size': f, fill: c }));
		out.textContent = eta < 0.25 ? 'near the blue circle each knot runs three times along it: multiplicity 3' : eta > 1.3 ? 'near the green axis each knot runs four times along it: multiplicity 4' : 'S⁶ → S³ → S²: collapse ker ψ in each fibre, then collapse the circles';
	}
	slider(fig.controls, 'torus', { min: 0.12, max: 1.45, step: 0.01, value: eta, format: (v) => `|w| = ${Math.sin(v).toFixed(2)}` }, (v) => {
		eta = v;
		draw();
	});
	slider(fig.controls, 'fibres', { min: 1, max: 5, step: 1, value: count }, (v) => {
		count = v;
		draw();
	});
	spacer(fig.controls);
	playback(fig.controls, fig.root, (dt) => {
		yaw += dt * 0.35;
		draw();
	});
	draw();
}
