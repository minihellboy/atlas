import { el, text } from '../../../overview/thumbs/svg';
import { button, readout, wideHost } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import { adaptedBasis, J, nablaJ, nijenhuis, nijenhuisByBrackets, norm, randomPoint, S2, S6, scale, sub, type Sphere } from '../math';

const W = 1100, H = 420;

// Figure 5: the Nijenhuis tensor at a point, in a J-adapted orthonormal basis,
// for the cross-product structures on S² and S⁶, with its identities checked
export function nijenhuisFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 5',
		'Measuring non-integrability: the Nijenhuis tensor at a point',
		`At a point ${tex`x`}, the grid shows ${tex`|N(b_i, b_j)|`} for a tangent basis ${tex`e_1, Je_1, e_2, Je_2, \dots`}, computed from ${tex`N(X,Y) = (\nabla_{JX}J)Y - (\nabla_{JY}J)X + J(\nabla_Y J)X - J(\nabla_X J)Y`} with ${tex`(\nabla_X J)Y = P_x(X \times Y)`}, the tangential part of the cross product. On ${tex`S^2 \subset \operatorname{Im}\mathbb{H}`} the cross product of two tangent vectors is normal, so ${tex`\nabla J = 0`} and ${tex`N = 0`}: the sphere is Kähler, the Riemann sphere. On ${tex`S^6 \subset \operatorname{Im}\mathbb{O}`} the grid lights up. ${tex`N`} vanishes on each complex line ${tex`\{X, JX\}`} (the dark 2×2 blocks on the diagonal) and is the same size at every point, because ${tex`G_2`} acts transitively on ${tex`S^6`} preserving ${tex`J`}. The readout checks the formula against the definition ${tex`[JX,JY] - J[JX,Y] - J[X,JY] - [X,Y]`}, with Lie brackets taken by finite differences.`,
	);
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Nijenhuis tensor grid' }, wideHost(fig.body, 720));
	const g = el('g', {}, svg);
	const out = readout(fig.controls);
	let S: Sphere = S6;
	let seed = 3;

	function draw(): void {
		g.replaceChildren();
		const x = randomPoint(S.dim, seed);
		const B = adaptedBasis(S, x, seed + 11);
		const n = B.length;
		const cell = n === 6 ? 52 : 90;
		const X0 = 120, Y0 = 60;
		const names = n === 6 ? ['e₁', 'Je₁', 'e₂', 'Je₂', 'e₃', 'Je₃'] : ['e₁', 'Je₁'];
		let maxN = 0;
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const v = norm(nijenhuis(S, x, B[i], B[j]));
				maxN = Math.max(maxN, v);
				const a = Math.min(1, v / 4);
				el('rect', { x: X0 + j * cell, y: Y0 + i * cell, width: cell - 3, height: cell - 3, rx: 3, fill: a < 1e-9 ? '#181822' : `rgba(242,193,78,${0.15 + 0.85 * a})` }, g);
				text(g, X0 + j * cell + (cell - 3) / 2, Y0 + i * cell + cell / 2 + 3, v < 1e-9 ? '0' : v.toFixed(2), { 'font-size': 12, 'text-anchor': 'middle', fill: a > 0.5 ? '#111117' : ink.muted });
			}
		names.forEach((s, k) => {
			text(g, X0 - 10, Y0 + k * cell + cell / 2 + 4, s, { 'font-size': 13, 'text-anchor': 'end', fill: ink.text });
			text(g, X0 + k * cell + cell / 2, Y0 - 10, s, { 'font-size': 13, 'text-anchor': 'middle', fill: ink.text });
		});

		// Identities at this point
		const [X, Y] = [B[0], B[n === 6 ? 2 : 1]];
		const N = nijenhuis(S, x, X, Y);
		const anti = norm(sub(nijenhuis(S, x, Y, X), scale(-1, N)));
		const antilinear = norm(sub(nijenhuis(S, x, J(S, x, X), Y), scale(-1, J(S, x, N))));
		// Bracket check with fields extended from the ambient vectors X, Y
		const brk = norm(sub(nijenhuisByBrackets(S, x, X, Y), N));
		const nearlyK = norm(nablaJ(S, x, X, X));
		const nab = norm(nablaJ(S, x, X, Y));
		const RX = 520;
		const rows: [string, string][] = [
			[S === S6 ? 'S⁶ ⊂ Im 𝕆, J_x v = x × v (octonions)' : 'S² ⊂ Im ℍ, J_x v = x × v (quaternions)', ink.text],
			[`x = (${x.map((t) => t.toFixed(2)).join(', ')})`, ink.muted],
			[`max |N(bᵢ, bⱼ)| = ${maxN < 1e-12 ? '0' : maxN.toFixed(6)}`, maxN < 1e-9 ? ink.green : ink.gold],
			[`|∇J| on (e₁, ${n === 6 ? 'e₂' : 'Je₁'}) = ${nab < 1e-12 ? '0 (Kähler)' : nab.toFixed(6)}`, ink.text],
			[`(∇_X J)X = 0: |…| = ${nearlyK.toExponential(1)}`, ink.muted],
			[`N(Y, X) = −N(X, Y): error ${anti.toExponential(1)}`, ink.muted],
			[`N(JX, Y) = −J N(X, Y): error ${antilinear.toExponential(1)}`, ink.muted],
			[`formula vs brackets (finite differences): ${brk.toExponential(1)}`, ink.muted],
		];
		rows.forEach(([s, c], k) => text(g, RX, 80 + k * 32, s, { 'font-size': k === 0 ? 16 : 14, fill: c }));
		out.textContent = S === S6
			? 'Newlander–Nirenberg: J is integrable (comes from holomorphic charts) exactly when N ≡ 0. This J is not; whether any other J on S⁶ is, is Hopf’s question.'
			: 'On a surface every almost complex structure is integrable: N(X, JX) = 0 and N is antisymmetric, so N = 0 in real dimension 2.';
	}
	select(fig.controls, 'Sphere', ['S⁶ (octonions)', 'S² (quaternions)'], (i) => {
		S = i ? S2 : S6;
		draw();
	});
	button(fig.controls, 'New point', () => {
		seed = (seed * 31 + 7) % 9973;
		draw();
	});
	draw();
}
