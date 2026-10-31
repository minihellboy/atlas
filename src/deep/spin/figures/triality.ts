import { button, readout } from '../../figure';
import { panel, select, studyFigure } from '../../study';
import { tex } from '../../../tex';
import {
	E8, expm, gauss, generatedDimension, infinitesimalTriality, matAdd, matDiff, matScale, oBi, oLeft, ounit, randomOrthogonal, randomSkew, rng,
	schaferDerivation, solveTriality, trialityResidual, tripleDimension, zeros, type Mat,
} from '../math';
import { fmt, heatSvg, octStr, resHtml } from './util';

const SOURCES = ['Haar-random g ∈ SO(8)', 'g = exp(A), A random in so(8)', 'an automorphism g = exp(D), D ∈ g₂', 'left multiplication g = L_u', 'g = B_u : x ↦ u x u'];

// Figure 6: the principle of triality solved live. Any g ∈ SO(8) is written
// as a product of reflections, paired into maps x ↦ u x u, and Moufang's
// identity gives g₁, g₂. Below: the triple Lie algebra and g₂, by exact rank.
export function trialityFigure(host: HTMLElement): void {
	const fig = studyFigure(
		host,
		'Figure 6',
		'Triality solved: g(xy) = g₁(x) g₂(y)',
		`Pick a rotation ${tex`g`} of ${tex`\mathbb{R}^8 = \mathbb{O}`}. The solver writes it as a product of reflections ${tex`r_u(x) = -u\bar x u`}, column by column (Cartan–Dieudonné: at most 8, an even number since ${tex`\det g = 1`}). It pairs them up using ${tex`r_u r_v = B_u B_{\bar v}`}, where ${tex`B_w(x) = wxw`}. Then it applies Moufang's identity ${tex`w(xy)w = (wx)(yw)`}, which says ${tex`B_w(xy) = L_w(x)\,R_w(y)`}. So ${tex`g = B_{w_1} \cdots B_{w_k}`} gives ${tex`g_1 = L_{w_1} \cdots L_{w_k}`} and ${tex`g_2 = R_{w_1} \cdots R_{w_k}`}. The grids show the three ${tex`8 \times 8`} matrices (gold positive, blue negative). The readout checks the relation on all 64 pairs of basis octonions, which suffices because both sides are bilinear. It also checks that ${tex`(-g_1, -g_2)`} works as well, while a single sign flip, or the naive guess ${tex`g_1 = g_2 = g`}, fails. For ${tex`g = \exp A`} a second, independent method solves the linear equations ${tex`A(xy) = B(x)y + xC(y)`} and exponentiates; the two answers agree up to the common sign. For an automorphism (an element of ${tex`G_2`}) the solver returns ${tex`g_1 = g_2 = \pm g`}.`,
	);
	const grids = document.createElement('div');
	grids.className = 'spin-grids';
	fig.body.appendChild(grids);
	const wrap = document.createElement('div');
	wrap.className = 'study-grid';
	fig.body.appendChild(wrap);
	const left = panel(wrap, 'The solution and its checks');
	const right = panel(wrap, 'The Lie algebra: dimensions by exact rank');
	const out = document.createElement('div');
	out.className = 'spin-readout';
	left.appendChild(out);
	const dims = document.createElement('div');
	dims.className = 'spin-readout';
	dims.innerHTML = '<p>computing…</p>';
	right.appendChild(dims);

	// Schafer's derivations span g₂; random automorphisms are exp of combinations
	const ims = E8.slice(1);
	const der: Mat[] = [];
	for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) der.push(schaferDerivation(ims[a], ims[b]));

	let source = 0;
	let seed = 12;
	let flipped = false;

	function makeG(): { g: Mat; A?: Mat; u?: number[] } {
		const r = rng(seed);
		const u = ounit(Array.from({ length: 8 }, () => gauss(r)));
		switch (source) {
			case 1: {
				const A = randomSkew(8, seed, 0.7);
				return { g: expm(A), A };
			}
			case 2: {
				const D = der.reduce((S, d) => matAdd(S, d, 0.25 * gauss(r)), zeros(8));
				return { g: expm(D) };
			}
			case 3:
				return { g: oLeft(u), u };
			case 4:
				return { g: oBi(u), u };
			default:
				return { g: randomOrthogonal(8, seed) };
		}
	}

	function draw(): void {
		const { g, A, u } = makeG();
		const sol = solveTriality(g);
		const s = flipped ? -1 : 1;
		const g1 = matScale(sol.g1, s), g2 = matScale(sol.g2, s);
		grids.innerHTML = [heatSvg(g, 'g'), heatSvg(g1, 'g₁'), heatSvg(g2, 'g₂')].join('');
		const lines: string[] = [];
		lines.push(`<p>g = r<sub>u₁</sub> ⋯ r<sub>u${sol.reflections.length > 0 ? subs(sol.reflections.length) : ''}</sub>: ${sol.reflections.length} reflections (rebuild error ${resHtml(sol.rebuild)}), in ${sol.factors.length / 2} pair${sol.factors.length === 2 ? '' : 's'} r<sub>u</sub>r<sub>v</sub> = B<sub>u</sub>B<sub>v̄</sub>, so g is a product of ${sol.factors.length} maps B<sub>w</sub>${flipped ? '; showing the other sign, (−g₁, −g₂)' : ''}</p>`);
		lines.push(`<p>max over 64 basis pairs of |g(e<sub>i</sub>e<sub>j</sub>) − g₁(e<sub>i</sub>) g₂(e<sub>j</sub>)| = ${resHtml(trialityResidual(g, g1, g2))}</p>`);
		lines.push(`<p>with the other sign (∓g₁, ∓g₂): ${resHtml(trialityResidual(g, matScale(g1, -1), matScale(g2, -1)))} · one sign flipped (−g₁, g₂): <b class="bad">${fmt(trialityResidual(g, matScale(g1, -1), g2), 3)}</b></p>`);
		const naive = trialityResidual(g, g, g);
		lines.push(`<p>naive guess g₁ = g₂ = g: ${naive < 1e-10 ? resHtml(naive) : `<b class="bad">${fmt(naive, 3)}</b>`}${naive < 1e-10 ? ' (g is an automorphism)' : ''}</p>`);
		const a = g1.map((row) => row[0]), b = g2.map((row) => row[0]);
		lines.push(`<p>a = g₁(1) = ${octStr(a)}<br>b = g₂(1) = ${octStr(b)}<br>a b = g(1): ${resHtml(sol.abResidual)}; det g₁ = ${fmt(sol.det1, 6)}, det g₂ = ${fmt(sol.det2, 6)}</p>`);
		if (A) {
			const inf = infinitesimalTriality(A);
			const e1 = expm(inf.B), e2 = expm(inf.C);
			const d = Math.min(matDiff(e1, sol.g1) + matDiff(e2, sol.g2), matDiff(e1, matScale(sol.g1, -1)) + matDiff(e2, matScale(sol.g2, -1)));
			lines.push(`<p>second method: solve A(xy) = B(x)y + xC(y) for B, C (residual ${resHtml(inf.residual)}), then (e<sup>B</sup>, e<sup>C</sup>) differs from (g₁, g₂) up to sign by ${resHtml(d)}</p>`);
		}
		if (source === 2) {
			const d1 = Math.min(matDiff(sol.g1, g), matDiff(sol.g1, matScale(g, -1)));
			const d2 = Math.min(matDiff(sol.g2, g), matDiff(sol.g2, matScale(g, -1)));
			lines.push(`<p>G₂: |g₁ ∓ g| = ${resHtml(d1)}, |g₂ ∓ g| = ${resHtml(d2)}</p>`);
		}
		if (source === 3 && u) lines.push(`<p>L<sub>u</sub>(xy) = u(xy) ≠ (ux)y in general: even for a left multiplication, g₁ is not g. Here u = ${octStr(u)}.</p>`);
		if (source === 4 && u) lines.push(`<p>For B<sub>u</sub> Moufang gives the answer directly, (g₁, g₂) = ±(L<sub>u</sub>, R<sub>u</sub>): |g₁ ∓ L<sub>u</sub>| = ${resHtml(Math.min(matDiff(sol.g1, oLeft(u)), matDiff(sol.g1, matScale(oLeft(u), -1))))}</p>`);
		out.innerHTML = lines.join('');
	}
	const subs = (n: number): string => String(n).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]).join('');

	select(fig.controls, 'g', SOURCES, (i) => {
		source = i;
		draw();
	});
	button(fig.controls, 'New g', () => {
		seed = (seed * 48271) % 2147483647;
		draw();
	});
	button(fig.controls, 'Other sign', (b) => {
		flipped = !flipped;
		b.classList.toggle('on', flipped);
		draw();
	});
	readout(fig.controls).textContent = 'Every click recomputes from scratch; residuals below 1e−10 are shown green.';
	draw();

	// The exact ranks take a few hundred milliseconds: run them after first paint
	setTimeout(() => {
		const free = tripleDimension(false);
		const noA = tripleDimension(false, true);
		const tie = tripleDimension(true);
		const span = generatedDimension(der);
		dims.innerHTML = `
			<p>Unknowns (A, B, C) ∈ so(8)³: ${free.unknowns}. Equations A(e<sub>i</sub>e<sub>j</sub>) = B(e<sub>i</sub>)e<sub>j</sub> + e<sub>i</sub>C(e<sub>j</sub>): ${free.equations} non-zero integer rows, rank ${free.rank}.</p>
			<p><b>Solutions: ${free.unknowns} − ${free.rank} = ${free.dim}</b> = dim so(8).</p>
			<p>With A = 0 the only solution is B = C = 0 (dimension ${noA.dim}), so each A has exactly one (B, C): the infinitesimal principle of triality.</p>
			<p>Diagonal A = B = C (derivations of 𝕆): ${tie.unknowns} unknowns, rank ${tie.rank}, <b>dimension ${tie.dim}</b> = dim g₂, as on the S⁶ page by a different system.</p>
			<p>Schafer’s derivations D<sub>x,y</sub> = [L<sub>x</sub>, L<sub>y</sub>] + [L<sub>x</sub>, R<sub>y</sub>] + [R<sub>x</sub>, R<sub>y</sub>] for the 21 pairs of imaginary units span ${span} dimensions.</p>`;
	}, 50);
}
