import { button, readout, slider } from '../../figure';
import { ink, select, studyFigure } from '../../study';
import { renderTex, tex } from '../../../tex';
import {
	alpha10, cAbs, cRank, dOneForm, muBarMatrix, partNorm, randomField, S2AC, S2CubedAC, S6AC, typeParts, zeroTwoCheck,
	type AlmostComplex, type Cx, type Mode,
} from '../forms';

// Figure 7: at a point of S⁶ (octonionic J), the (0,2) part of dα for a
// (1,0)-form field α, computed by finite differences, against α(N(X, Y))
// from the closed formula for the Nijenhuis tensor; the same for ∂̄∂̄f. The
// integrable comparisons are S² (where Λ^{0,2} = 0) and S² × S² × S².

const MANIFOLDS: [string, AlmostComplex][] = [
	['S⁶ ⊂ Im 𝕆 (octonionic J)', S6AC],
	['S² × S² × S² (complex)', S2CubedAC],
	['S² ⊂ Im ℍ (Riemann sphere)', S2AC],
];

const fmt = (z: Cx, d = 5): string => {
	const re = Math.abs(z[0]) < 5e-13 ? 0 : z[0], im = Math.abs(z[1]) < 5e-13 ? 0 : z[1];
	return `${re < 0 ? '−' : ' '}${Math.abs(re).toFixed(d)} ${im < 0 ? '−' : '+'} ${Math.abs(im).toFixed(d)}i`;
};

export function zeroTwoFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 7',
		'The (0,2) part of dα on S⁶ is the Nijenhuis tensor',
		`At a point ${tex`x`} with a ${tex`J`}-adapted orthonormal basis ${tex`e_1, Je_1, \dots, e_n, Je_n`}, the vectors ${tex`\bar Z_k = e_k + iJe_k`} span ${tex`T^{0,1}`}. The 1-form ${tex`\alpha = \beta - i\,\beta\circ J`}, with ${tex`\beta = \langle c + Bp, dp\rangle`} for a random vector ${tex`c`} and matrix ${tex`B`}, is of type (1,0). The table evaluates ${tex`d\alpha(\bar Z_j, \bar Z_k)`}, the (0,2) component, by central differences of the ambient formula (step ${tex`h`}), and next to it ${tex`\alpha(N(e_j, e_k))`} from the closed formula for ${tex`N`} used in Figure 5. They agree to ${tex`O(h^2)`}, the finite-difference error, so ${tex`(d\alpha)^{0,2}(X + iJX, Y + iJY) = \alpha(N(X, Y))`} with constant exactly 1 in this page's conventions. The second mode checks the consequence for functions, ${tex`\bar\partial\bar\partial f = -(\partial f)\circ N`}. On S² × S² × S², a complex manifold of the same dimension, every entry is zero while ${tex`d\alpha`} itself is not; on S² there is no (0,2) part to compare, which is why every ${tex`J`} on a surface is integrable.`,
	);
	fig.body.classList.add('s6-zt');
	const head = document.createElement('p');
	head.className = 's6-zt-head';
	const table = document.createElement('div');
	table.className = 'study-table s6-zt-table';
	const bars = document.createElement('div');
	bars.className = 's6-zt-bars';
	fig.body.append(head, table, bars);
	const out = readout(fig.controls);

	let M = S6AC;
	let mode: Mode = 'alpha';
	let seed = 2;
	let fieldSeed = 34;
	let h = 1e-4;

	function draw(): void {
		const x = M.point(seed);
		const B = M.basis(x, seed + 3);
		const F = randomField(M.dim, fieldSeed);
		const r = zeroTwoCheck(M, F, mode, x, B, h);
		head.innerHTML = mode === 'alpha'
			? `${renderTex('(d\\alpha)(\\bar Z_j, \\bar Z_k)')} by finite differences against ${renderTex('\\alpha(N(e_j, e_k))')} on ${M.name}`
			: `${renderTex('\\bar\\partial\\bar\\partial f\\,(\\bar Z_j, \\bar Z_k)')} by finite differences against ${renderTex('-(\\partial f)(N(e_j, e_k))')} on ${M.name}, for ${renderTex('f = \\langle c, p\\rangle + \\langle p, Bp\\rangle')}`;
		if (!r.parts.pairs.length) {
			table.innerHTML = `<p class="s6-zt-empty">${renderTex('n = 1')}: ${renderTex('\\Lambda^{0,2} = 0')}, so there is nothing to compare. ${renderTex(mode === 'alpha' ? 'd\\alpha' : 'd\\bar\\partial f')} is a pure (1,1)-form, of size ${partNorm(r.parts.p11).toFixed(4)} here. In real dimension 2, ${renderTex('N(X, JX) = 0')} and antisymmetry force ${renderTex('N = 0')}.</p>`;
		} else {
			const rows = r.parts.pairs.map(([j, k], i) => {
				const z = r.parts.p02[i], w = r.predicted[i];
				const err = cAbs([z[0] - w[0], z[1] - w[1]]);
				return `<tr><th>${j + 1}, ${k + 1}</th><td>${fmt(z)}</td><td>${fmt(w)}</td><td class="${err < 1e-6 ? 'ok' : 'bad'}">${err.toExponential(1)}</td></tr>`;
			}).join('');
			table.innerHTML = `<table><thead><tr><th>j, k</th><th>finite differences</th><th>${mode === 'alpha' ? 'α(N(e<sub>j</sub>, e<sub>k</sub>))' : '−∂f(N(e<sub>j</sub>, e<sub>k</sub>))'}</th><th>|difference|</th></tr></thead><tbody>${rows}</tbody></table>`;
		}
		// Sizes of the three type components of the 2-form
		const parts: [string, number, string, string][] = [
			['(2,0)', partNorm(r.parts.p20), ink.blue, mode === 'alpha' ? '\\partial\\alpha' : '\\mu\\bar\\partial f'],
			['(1,1)', partNorm(r.parts.p11), ink.green, mode === 'alpha' ? '\\bar\\partial\\alpha' : '\\partial\\bar\\partial f'],
			['(0,2)', partNorm(r.parts.p02), ink.gold, mode === 'alpha' ? '\\bar\\mu\\alpha' : '\\bar\\partial\\bar\\partial f'],
		];
		const top = Math.max(1e-9, ...parts.map((p) => p[1]));
		bars.innerHTML = `<p class="s6-zt-sub">size of each type component of ${mode === 'alpha' ? 'dα' : 'd∂̄f'} at x (root sum of squares of the values on Z, Z̄)</p>` + parts.map(([name, v, c, t]) =>
			`<div class="s6-zt-bar"><span>${name}: ${renderTex(t)}</span><i style="width:${M.n === 1 && name !== '(1,1)' ? 0 : Math.max(0.5, (70 * v) / top).toFixed(1)}%;background:${c}"></i><b>${M.n === 1 && name !== '(1,1)' ? 'none' : v < 1e-9 ? '0' : v.toFixed(4)}</b></div>`).join('');

		// μ̄ on Λ^{1,0} at x, and tensoriality: replacing α by gα multiplies the
		// (0,2) part by g(x) and leaves no trace of dg
		let extra = '';
		if (M.n === 3) {
			const { m } = muBarMatrix(M, x, B);
			const rank = cRank(m);
			const a = alpha10(M, F);
			const g = (p: number[]): number => 1 + p[0] * p[0] + 0.5 * p[1];
			const ga = (p: number[], v: number[]): Cx => {
				const z = a(p, v);
				return [g(p) * z[0], g(p) * z[1]];
			};
			const P1 = typeParts((X, Y) => dOneForm(a, x, X, Y, h), B), P2 = typeParts((X, Y) => dOneForm(ga, x, X, Y, h), B);
			let tens = 0;
			P1.p02.forEach((z, i) => (tens = Math.max(tens, cAbs([P2.p02[i][0] - g(x) * z[0], P2.p02[i][1] - g(x) * z[1]]))));
			extra = `  ·  μ̄ : Λ¹·⁰ → Λ⁰·² has rank ${rank} here${rank === 3 ? ' (an isomorphism)' : ''}  ·  (d(gα))⁰·² − g(x)(dα)⁰·² = ${tens.toExponential(1)}`;
		}
		out.textContent = r.parts.pairs.length
			? `max |difference| = ${r.maxError.toExponential(2)} at h = ${h.toExponential(0)}  ·  max |(0,2) entry| = ${r.maxValue < 1e-9 ? '0' : r.maxValue.toFixed(4)}${extra}`
			: 'complex dimension 1: Λ⁰·² = 0 and N = 0 automatically';
	}

	select(fig.controls, 'Manifold', MANIFOLDS.map((m) => m[0]), (i) => {
		M = MANIFOLDS[i][1];
		draw();
	});
	select(fig.controls, 'Check', ['(1,0)-form: (dα)⁰·² = α∘N', 'function: ∂̄∂̄f = −(∂f)∘N'], (i) => {
		mode = i ? 'function' : 'alpha';
		draw();
	});
	slider(fig.controls, 'step h', { min: -6, max: -2, step: 0.5, value: -4, format: (v) => (10 ** v).toExponential(0) }, (v) => {
		h = 10 ** v;
		draw();
	});
	button(fig.controls, 'New point', () => {
		seed = (seed * 31 + 7) % 9973;
		draw();
	});
	button(fig.controls, 'New field', () => {
		fieldSeed = (fieldSeed * 17 + 5) % 9973;
		draw();
	});
	draw();
}
