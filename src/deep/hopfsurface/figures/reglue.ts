import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { bundle } from '../math';

const W = 1100, H = 440;
const TAU: [number, number] = [0.32, 0.92];

// Figure 5: every principal elliptic bundle over ℙ¹. Pick the vector v of the
// period lattice used to reglue the two hemispheres; read off the topology.
export function reglueFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Regluing ℙ¹ × E: one surface for every lattice vector',
		`Cut ${tex`\mathbb{P}^1 \times E`} along the equator ${tex`|w| = 1`} and glue it back after translating each fibre by ${tex`\sigma(w) = \tfrac{\log w}{2\pi i}\, v`}. The logarithm has many values, differing by multiples of ${tex`v`}; if ${tex`v`} is a period of ${tex`E`} the translation is nevertheless well defined, and the result is a compact complex surface ${tex`X_v`}. Click a lattice point to choose ${tex`v`}. Only ${tex`v = 0`} gives the product back. Every other ${tex`v`} gives a surface with ${tex`b_1 = 1`} and ${tex`b_2 = 0`}, so none of them is Kähler, although each is locally the same as the product. ${tex`v = 1`} is the Hopf surface. Topologically ${tex`v`} is the Chern class of a torus bundle over ${tex`S^2`}, and only its divisibility matters.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Choosing a period vector for the regluing' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let pick: [number, number] = [1, 0];
	const R = 3, OX = 260, OY = 222, S = 62;
	const at = (a: number, b: number): [number, number] => [OX + S * (a + b * TAU[0]), OY - S * b * TAU[1]];

	function draw(): void {
		g.replaceChildren();
		const [a0, b0] = pick;
		const [o, e1, e2, e3] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
		el('path', { d: `M${o}L${e1}L${e2}L${e3}Z`, fill: 'rgba(111,179,242,0.08)', stroke: '#3a3a4a' }, g);
		if (a0 || b0) {
			const [x, y] = at(a0, b0);
			el('line', { x1: o[0], y1: o[1], x2: x, y2: y, stroke: ink.gold, 'stroke-width': 2.5 }, g);
		}
		for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
			const [x, y] = at(a, b);
			const info = bundle(a, b);
			const on = a === a0 && b === b0;
			const fill = info.kaehler ? ink.green : info.divisibility === 1 ? ink.blue : '#b48cf2';
			const node = el('g', { tabindex: 0, role: 'button', 'aria-label': `v = ${a} + ${b} tau`, style: 'cursor:pointer' }, g);
			el('circle', { cx: x, cy: y, r: 13, fill: 'transparent' }, node);
			el('circle', { cx: x, cy: y, r: on ? 9 : 6, fill, stroke: on ? '#ffffff' : 'none', 'stroke-width': 2 }, node);
			const choose = (): void => {
				pick = [a, b];
				draw();
			};
			node.addEventListener('click', choose);
			node.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					choose();
				}
			});
		}
		text(g, e1[0] + 2, e1[1] + 24, '1', { 'font-size': 13, fill: ink.text, 'text-anchor': 'middle' });
		text(g, e3[0] - 16, e3[1] - 12, 'τ', { 'font-size': 14, fill: ink.text });
		text(g, 28, 26, 'the period lattice ℤ + ℤτ of E', { 'font-size': 14, fill: ink.text });
		const info = bundle(a0, b0);
		const name = `v = ${a0}${b0 ? ` ${b0 < 0 ? '−' : '+'} ${Math.abs(b0) === 1 ? '' : Math.abs(b0)}τ` : ''}`.replace(/-/g, '−');
		const lines: [string, string, number][] = [
			[name, ink.gold, 18],
			[`divisibility gcd(${Math.abs(a0)}, ${Math.abs(b0)}) = ${info.divisibility}`, ink.muted, 14],
			[`H₁(X) = ${info.h1}`, ink.text, 15],
			[`Betti numbers ${info.betti.join(', ')}`, ink.text, 15],
			[`diffeomorphic to ${info.manifold}`, ink.text, 15],
			[info.complex, info.kaehler ? ink.green : ink.blue, 15],
			[info.kaehler ? 'Kähler, projective' : 'b₁ odd and b₂ = 0: not Kähler', info.kaehler ? ink.green : ink.red, 15],
		];
		lines.forEach(([s, c, f], k) => text(g, 590, 80 + k * 40, s, { 'font-size': f, fill: c }));
		const legend: [string, string][] = [['● product', ink.green], ['● primitive v: S¹ × S³', ink.blue], ['● divisible v: S¹ × lens space', '#b48cf2']];
		legend.forEach(([s, c], k) => text(g, [28, 130, 320][k], H - 14, s, { 'font-size': 12, fill: c }));
		out.textContent = `fibre coordinate over the northern hemisphere = fibre coordinate over the southern + (log w / 2πi)·(${name.slice(4)})`;
	}
	draw();
}
