import { el, text } from '../../../overview/thumbs/svg';
import { readout, wideHost } from '../../figure';
import { ink, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { twist } from '../threefold';

const W = 1100, H = 474;
const MS = 7, NS = 7; // m ∈ [−7, 7], n ∈ [−7, 7]

// Figure 14: every pair of logarithmic twists (m, n) and the fundamental group
// it produces. The cells with |4m + 3n| = 1 are the six-spheres.
export function twistsFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 14',
		'Choosing the twists: which threefolds are simply connected',
		`A logarithmic transform at ${tex`t = 0`} is determined by a translation ${tex`a_0`} of order 3 and one at ${tex`t = 1`} by ${tex`a_1`} of order 4; only ${tex`m = 3\psi(a_0)`} and ${tex`n = 4\psi(a_1)`} affect the topology. A cell is dark when the twisted action has fixed points (${tex`3 \mid m`} or ${tex`n`} even), so the quotient is not a manifold. Otherwise ${tex`Y(m, n)`} is a compact complex threefold with ${tex`\pi_1 = \Z/|4m + 3n|`}, read off here as the Smith normal form of the relations ${tex`x_0^3 = c^m`}, ${tex`x_0^{-4} = c^n`}. The gold cells have ${tex`|4m + 3n| = 1`}: each is diffeomorphic to ${tex`S^6`}. Engel's choice is ${tex`(1, -1)`}. For the others the manuscript computes ${tex`H_*(Y; \Z) = (\Z, \Z/p, \Z/p, \Z/p, \Z/p, 0, \Z)`}: rational homology spheres that are not spheres.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Grid of twist parameters and fundamental groups' }, wideHost(fig.body, 760));
	const out = readout(fig.controls);
	const X0 = 70, Y0 = 34, cell = 26;
	const info = el('g', {}, svg);
	const rects = new Map<string, SVGRectElement>();
	let picked = '1,-1';

	text(svg, X0 + cell * (MS + 0.5), H - 10, 'm = 3ψ(a₀): the twist at t = 0', { 'font-size': 13, fill: ink.muted, 'text-anchor': 'middle' });
	const yl = text(svg, 16, Y0 + cell * (NS + 0.5), 'n = 4ψ(a₁): the twist at t = 1', { 'font-size': 13, fill: ink.muted, 'text-anchor': 'middle' });
	yl.setAttribute('transform', `rotate(-90 16 ${Y0 + cell * (NS + 0.5)})`);

	for (let m = -MS; m <= MS; m++) {
		text(svg, X0 + (m + MS + 0.5) * cell, Y0 + (2 * NS + 1) * cell + 15, String(m).replace('-', '−'), { 'font-size': 11, 'text-anchor': 'middle' });
		for (let n = -NS; n <= NS; n++) {
			const t = twist(m, n);
			const x = X0 + (m + MS) * cell, y = Y0 + (NS - n) * cell;
			const sphere = t.free && t.order === 1;
			const fill = !t.free ? '#14141b' : sphere ? ink.gold : `rgba(111,179,242,${Math.max(0.12, 0.55 - 0.012 * t.order)})`;
			const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `m ${m}, n ${n}`, style: 'cursor:pointer' }, svg);
			const r = el('rect', { x, y, width: cell - 2, height: cell - 2, rx: 3, fill, stroke: 'none', 'stroke-width': 2 }, g);
			if (t.free) text(g, x + (cell - 2) / 2, y + cell / 2 + 3, String(t.order), { 'font-size': t.order > 9 ? 10 : 11.5, 'text-anchor': 'middle', fill: sphere ? '#111117' : ink.text, 'pointer-events': 'none' });
			rects.set(`${m},${n}`, r);
			const pick = (): void => {
				picked = `${m},${n}`;
				draw();
			};
			g.addEventListener('click', pick);
			g.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					pick();
				}
			});
		}
	}
	for (let n = -NS; n <= NS; n++) text(svg, X0 - 8, Y0 + (NS - n + 0.5) * cell + 3, String(n).replace('-', '−'), { 'font-size': 11, 'text-anchor': 'end' });

	function draw(): void {
		for (const [key, r] of rects) r.setAttribute('stroke', key === picked ? '#ffffff' : 'none');
		const [m, n] = picked.split(',').map(Number);
		const t = twist(m, n);
		info.replaceChildren();
		const RX = 520;
		const z = (k: number): string => (k === 1 ? '0' : k === 0 ? 'ℤ' : `ℤ/${k}`);
		const lines: [string, string, number][] = [
			[`twists (m, n) = (${m}, ${n})`.replace(/-/g, '−'), ink.text, 17],
			[`a₀ = ${m}/3 · e₄ ,  a₁ = ${n}/4 · f₄`.replace(/-/g, '−'), ink.muted, 14],
			[t.free ? 'both twisted actions are free: a compact complex threefold' : `${m % 3 === 0 ? '3 divides m' : 'n is even'}: the action has fixed points`, t.free ? ink.green : ink.red, 14],
			[`p = 4m + 3n = ${t.p}`.replace(/-/g, '−'), ink.text, 15],
			[`relations 3x₀ = ${m}c, −4x₀ = ${n}c`.replace(/-/g, '−'), ink.muted, 14],
			[`Smith normal form of [[3, ${-m}], [−4, ${-n}]]: diag(${t.factors.join(', ')})`.replace(/-/g, '−'), ink.muted, 14],
			...(t.free
				? ([
						[t.order === 1 ? 'π₁(Y) is trivial' : `π₁(Y) = ${z(t.order)}`, t.order === 1 ? ink.gold : ink.blue, 17],
						[`H∗(Y; ℤ) = (ℤ, ${[1, 2, 3, 4].map(() => z(t.order)).join(', ')}, 0, ℤ)`, ink.text, 14],
						[t.order === 1 ? 'a homotopy sphere, so diffeomorphic to S⁶' : `a rational homology sphere with ${t.order}-torsion, not S⁶`, t.order === 1 ? ink.gold : ink.muted, 15],
					] as [string, string, number][])
				: ([['not a manifold: excluded', ink.muted, 15]] as [string, string, number][])),
		];
		lines.forEach(([s, c, f], k) => text(info, RX, 70 + k * 36, s, { 'font-size': f, fill: c }));
	}
	let spheres = 0, free = 0;
	for (let m = -MS; m <= MS; m++) for (let n = -NS; n <= NS; n++) {
		const t = twist(m, n);
		if (t.free) free++;
		if (t.free && t.order === 1) spheres++;
	}
	out.textContent = `${free} admissible twists in this window, ${spheres} of them six-spheres; the orders that occur are exactly the integers coprime to 6`;
	draw();
}
