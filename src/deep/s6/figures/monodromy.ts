import { readout, slider } from '../../figure';
import { studyFigure } from '../../study';
import { tex } from '../../../tex';
import { type Mat } from '../lattice';
import { cuspTest, monodromy, report } from '../threefold';

const matrix = (M: Mat, name: string): string =>
	`<div class="s6-mat"><span>${name}</span><table>${M.map((r) => `<tr>${r.map((x) => `<td class="${x === 0 ? 'zero' : ''}">${x < 0 ? `−${-x}` : x}</td>`).join('')}</tr>`).join('')}</table></div>`;

// Figure 13: the monodromy representation on Λ = ℤ⁴, every claim about it
// recomputed from T₀, T₁ and C, and the family of candidate gluings that the
// degeneration at ∞ cuts down to one.
export function monodromyFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 13',
		'Three 4 × 4 integer matrices, and what the cusp demands of them',
		`Top: the monodromy of the fibre lattice ${tex`\Lambda = \Z^4`} around ${tex`0, 1, \infty`} in the basis ${tex`(e_1, e_2, e_3, e_4)`}, with ${tex`T_\infty = (T_0T_1)^{-1}`}, and the statements the topology rests on, each recomputed here by exact integer linear algebra. Bottom: before the fibre at ${tex`\infty`} is used, the identification ${tex`C`} of the local bases at ${tex`0`} and ${tex`1`} is known only up to integers ${tex`a, b`} (shears along the circle ${tex`\delta_0`}) and ${tex`m`} (the lift of ${tex`f_4`}). The Mumford degeneration requires ${tex`N = T_\infty - 1`} to satisfy ${tex`N^2 = 0`} with primitive image of rank 2. Move the sliders: only ${tex`a = b = 0`}, ${tex`m = \pm1`} pass, and the sign of ${tex`m`} is fixed by the linearisation having a zero, not a pole.`,
	);
	const m = monodromy(), r = report();
	const top = document.createElement('div');
	top.className = 's6-mats';
	top.innerHTML = matrix(m.T0, 'T₀ (order 3)') + matrix(m.T1, 'T₁ (order 4)') + matrix(m.Tinf, 'T∞ (unipotent)') + matrix(m.N, 'N = T∞ − 1');
	fig.body.appendChild(top);

	const vec = (v: number[]): string => {
		const s = v.flatMap((x, i) => (x ? [`${x < 0 ? '−' : '+'}${Math.abs(x) === 1 ? '' : Math.abs(x)}e${'₁₂₃₄'[i]}`] : [])).join(' ');
		return s.replace(/^\+/, '');
	};
	const checks: [boolean, string][] = [
		[r.orders[0] === 3 && r.orders[1] === 4, 'T₀³ = 1 and T₁⁴ = 1, with no smaller power'],
		[r.determinants.every((d) => d === 1), 'all three monodromies and C have determinant 1'],
		[r.circle, 'the circle class δ₀ = −2e₁ − e₂ + 3e₃ is fixed by T₀ and T₁, and C δ₁ = δ₀'],
		[r.cusp.squareZero && r.cusp.kernelEqualsImage && r.cusp.primitive, `N² = 0 and ker N = im N = ⟨${r.cusp.image.map(vec).join(', ')}⟩, primitive of rank 2: the two vanishing cycles`],
		[r.psiInvariant && r.invariants[0].length === 1, 'the invariant covectors Λ → ℤ are exactly the multiples of ψ = e₄*'],
		[r.normalClosure, 'the vanishing cycles and their monodromy images span ker ψ = ⟨e₁, e₂, e₃⟩'],
		[r.xiInvariant && r.invariants[1].length === 1 && r.xiSquared === -12, 'the invariant 2-forms are the multiples of ξ, and ξ ∧ ξ = −12 e₁*∧e₂*∧e₃*∧e₄* (type (1, 6))'],
		[r.invariants[2].length === 1 && r.w1Top, 'the invariant 3-forms are the multiples of θ = ξ ∧ ψ'],
		[r.coinvariants.every((f) => f.filter((d) => d === 0).length === 1 && f.every((d) => d <= 1)) && Math.abs(r.xiClass) === 12, 'the coinvariants of V and ∧²V are ℤ, and [ξ] is 12 times a generator'],
		[r.h1.every(Boolean), 'H¹(P¹, j∗V) = H¹(P¹, j∗∧²V) = 0'],
	];
	const list = document.createElement('ul');
	list.className = 's6-checks';
	list.innerHTML = checks.map(([ok, label]) => `<li class="${ok ? 'ok' : 'bad'}"><b>${ok ? '✓' : '✗'}</b> ${label}</li>`).join('');
	fig.body.appendChild(list);

	const bottom = document.createElement('div');
	bottom.className = 's6-mats s6-cusp';
	fig.body.appendChild(bottom);
	const out = readout(fig.controls);
	const state = { a: 0, b: 0, m: 1 };
	function draw(): void {
		const t = cuspTest(state.a, state.b, state.m, 0, 0);
		const sq = (t.N.map((row, i) => row.map((_, j) => t.N[i].reduce((s, x, k) => s + x * t.N[k][j], 0))));
		bottom.innerHTML = matrix(t.N, 'N for this gluing') + matrix(sq, 'N²') +
			`<div class="s6-verdict"><p class="${t.squareZero ? 'ok' : 'bad'}">${t.squareZero ? '✓' : '✗'} N² = 0</p><p class="${t.minorGcd === 1 ? 'ok' : 'bad'}">${t.minorGcd === 1 ? '✓' : '✗'} gcd of 2 × 2 minors of N = ${t.minorGcd}${t.squareZero ? ` = |m(1 − 6b)|` : ''}</p><p class="${t.ok ? 'ok' : 'bad'}"><b>${t.ok ? 'a Mumford degeneration can fill this' : 'no toric filling has this monodromy'}</b></p></div>`;
		out.textContent = `C f₁ = e₁ + ${state.a}δ₀,  C f₃ = e₃ + ${state.b}δ₀,  C f₄ = e₄ + ${state.m}e₁   ·   the paper's C is a = 0, b = 0, m = 1`;
	}
	for (const key of ['a', 'b', 'm'] as const)
		slider(fig.controls, key, { min: -3, max: 3, step: 1, value: state[key] }, (v) => {
			state[key] = v;
			draw();
		});
	draw();
}
