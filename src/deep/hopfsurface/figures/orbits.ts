import { el, text } from '../../../overview/thumbs/svg';
import { readout, slider, spacer, wideHost } from '../../figure';
import { ink, playback, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { drawWeightedOrbits } from '../../weighted';
import { WEIGHTS } from '../math';

const W = 1100, H = 520;
const sup = (n: number): string => (n === 1 ? '' : String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join(''));

// Figure 4: the fibres of a Hopf surface over ℙ¹, seen on the unit sphere S³:
// the Hopf fibration for weights (1, 1), a Seifert fibration with two
// exceptional fibres for coprime weights (p, q)
export function orbitsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 4',
		'The elliptic fibres, cut by the unit sphere',
		`Each fibre of the Hopf surface over ${tex`\mathbb{P}^1`} is a ${tex`\mathbb{C}^*`}-orbit in ${tex`\mathbb{C}^2 \setminus 0`} divided by the dilation; it meets the unit sphere ${tex`S^3`} in the circle drawn here, in stereographic projection. With weights ${tex`(1, 1)`} these circles are the fibres of the Hopf fibration: any two are linked once, and all are alike. With coprime weights ${tex`(p, q)`} the action is ${tex`\lambda\cdot(z_1, z_2) = (\lambda^p z_1, \lambda^q z_2)`}. The blue circle ${tex`z_2 = 0`} is then fixed by the ${tex`p`}-th roots of unity and its neighbours run along it ${tex`p`} times; the green axis ${tex`z_1 = 0`} is covered ${tex`q`} times. On the Hopf surface these are elliptic curves of multiplicity ${tex`p`} and ${tex`q`}. Weights ${tex`(3, 4)`} give the fibration that the complex six-sphere collapses onto.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Orbits of a weighted circle action on the three-sphere' }, wideHost(fig.body, 640));
	const g = el('g', {}, svg);
	const info = el('g', {}, svg);
	const out = readout(fig.controls);
	let [p, q] = WEIGHTS[0];
	let eta = 0.7, count = 4, yaw = 0.5;

	function draw(): void {
		drawWeightedOrbits(g, p, q, eta, count, { cx: 360, cy: 262, scale: 118, yaw, clip: [20, 10, 680, H - 20], id: 'hs-orbit-clip' });
		info.replaceChildren();
		const hopf = p === 1 && q === 1;
		const lines: [string, string, number][] = [
			[`λ·(z₁, z₂) = (λ${sup(p)}z₁, λ${sup(q)}z₂)`, ink.text, 16],
			[`● z₂ = 0: ${p === 1 ? 'an ordinary fibre' : `multiplicity ${p}`}`, ink.blue, 14],
			[`● z₁ = 0: ${q === 1 ? 'an ordinary fibre' : `multiplicity ${q}`}`, ink.green, 14],
			[`● ${count} general fibre${count > 1 ? 's' : ''}${hopf ? ': round circles' : `: (${p}, ${q}) torus knots`}`, ink.gold, 14],
			[`invariant function: z₁${sup(q)} / z₂${sup(p)}`, ink.text, 14],
			[`Hopf surface: (z₁, z₂) ~ (β${sup(p)}z₁, β${sup(q)}z₂)`, ink.text, 14],
			[hopf ? 'an elliptic bundle: no multiple fibres' : `two multiple fibres, of orders ${p} and ${q}`, hopf ? ink.green : ink.gold, 14],
		];
		lines.forEach(([s, c, f], k) => text(info, 730, 120 + k * 36, s, { 'font-size': f, fill: c }));
		out.textContent = hopf
			? 'S³ → S²: the Hopf fibration. Multiply by the circle of dilations and it becomes the Hopf surface over ℙ¹, with fibre a torus.'
			: `S³ → S² with cone points of orders ${p} and ${q}: a Seifert fibration. The total space is still S³.`;
	}
	select(fig.controls, 'weights', WEIGHTS.map(([a, b]) => `(${a}, ${b})${a === 1 && b === 1 ? ': Hopf fibration' : a === 3 && b === 4 ? ': as on S⁶' : ''}`), (i) => {
		[p, q] = WEIGHTS[i];
		draw();
	});
	slider(fig.controls, 'torus', { min: 0.12, max: 1.45, step: 0.01, value: eta, format: (v) => `|z₂| = ${Math.sin(v).toFixed(2)}` }, (v) => {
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
