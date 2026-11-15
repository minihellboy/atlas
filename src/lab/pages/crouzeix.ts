import { tex } from '../../tex';
import { ellipseFigure } from '../figures/crouzeix';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `${tex`\|p(A)\| \le 2\,\max_{z \in W(A)} |p(z)|`} for every square matrix ${tex`A`} and polynomial ${tex`p`}, where ${tex`W(A) = \{x^*Ax : \|x\| = 1\}`}`,
	tag: `<b>The complex plane</b> as the floor; above it ${tex`|p(z)|`}, scaled so that its maximum over ${tex`W(A)`} is 1`,
	legend: [
		[C.grey, `The bright region is the <b>numerical range</b> ${tex`W(A)`}, drawn as a glass column. It is convex and contains the eigenvalues.`],
		[C.grey, `The surface is the graph of ${tex`|p(z)|/\max_W|p|`}, coloured by the phase of ${tex`p(z)`}.`],
		[C.white, `White ring at height 1: over ${tex`W(A)`} the surface stays below it, by the scaling.`],
		[C.gold, `Gold ring: the measured ${tex`\|p(A)\|/\max_W|p|`}. This is the quantity the theorem bounds.`],
		[C.red, `Red ring at height <b>2</b>: the bound. The gold ring never rises above it.`],
		[C.violet, `Violet ring at ${tex`1 + \sqrt2`}: the bound of Crouzeix and Palencia (2017), the best known before 2026.`],
	],
	controls: `<b>preset</b> chooses the matrix and <b>degree</b> the polynomial. <b>adversary</b> lets a hill-climber change ${tex`p`}, or ${tex`p`} and ${tex`A`}, to push the gold ring as high as it can. <b>3D ⇄ flat map</b> looks straight down.`,
	tries: [
		{
			title: 'The matrix that needs the 2',
			text: 'For the 2 × 2 Jordan block and p(z) = z the gold ring sits exactly on the red one. The constant cannot be lowered.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('adversary', 'off');
				scene.set('morph A (W breathes)', false);
				scene.set('preset', 'Jordan block 2×2 (extremal)');
				scene.press('p(z) = z');
				say(`${tex`A = \left(\begin{smallmatrix}0 & 1\\ 0 & 0\end{smallmatrix}\right)`} has ${tex`\|A\| = 1`}, but ${tex`x^*Ax = \bar x_1 x_2`} is at most ${tex`\tfrac12`} in size: ${tex`W(A)`} is the disc of radius ${tex`\tfrac12`}. With ${tex`p(z) = z`} the ratio is exactly 2.`);
				await wait(9);
			},
		},
		{
			title: 'Normal matrices need no constant',
			text: 'When A has orthogonal eigenvectors, the numerical range is the polygon spanned by its eigenvalues and the ratio is at most 1.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('adversary', 'off');
				scene.set('preset', 'Normal matrix');
				say(`For a normal matrix ${tex`\|p(A)\|`} is the largest ${tex`|p(\lambda)|`} over the eigenvalues, and the eigenvalues lie in ${tex`W(A)`}. The gold ring is at or below the white one. All the difficulty of the conjecture is in non-normal matrices.`);
				await wait(9);
			},
		},
		{
			title: 'Let an adversary climb',
			text: 'A random matrix, and a search that changes the polynomial and the matrix to raise the ratio. It approaches 2 and stops.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('preset', 'Random n×n');
				scene.set('adversary', 'climb p and A');
				say(`The search moves the roots of ${tex`p`} and the entries of ${tex`A`} uphill for the ratio. Watch the gold ring.`);
				await wait(14);
				say(`It climbs towards the red ring and never crosses it. The search is evidence, not proof; the proof is the 2026 result.`);
				await wait(6);
				scene.set('adversary', 'off');
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>To apply a polynomial to a matrix, substitute: ${tex`p(A) = c_0 I + c_1 A + \dots + c_n A^n`}. How large can ${tex`p(A)`} be? For a normal matrix the answer is easy, the largest value of ${tex`|p|`} on the eigenvalues. For other matrices the eigenvalues say very little: the Jordan block has both eigenvalues 0 and yet ${tex`\|A\| = 1`}.</p>
			<p>The <b>numerical range</b> ${tex`W(A)`} is the set of all values ${tex`x^*Ax`} on unit vectors. It is a convex set (Toeplitz and Hausdorff, 1918–19) that contains the eigenvalues and, unlike them, sees the non-normality: it swells as the eigenvectors become less orthogonal. Crouzeix conjectured in 2004 that it controls every polynomial with the single universal constant 2.</p>`],
		['Why 2, and what was known', `
			<p>The case ${tex`p(z) = z`} is classical. Write ${tex`A = H + iK`} with ${tex`H, K`} Hermitian. The numerical radius ${tex`w(A) = \max_{W(A)}|z|`} bounds both ${tex`\|H\|`} and ${tex`\|K\|`}, so ${tex`\|A\| \le 2\,w(A)`}, and the Jordan block shows this is sharp. The conjecture says no polynomial does worse than ${tex`z`}.</p>
			<p>Crouzeix proved a bound with the constant 11.08 in 2007. Crouzeix and Palencia lowered it to ${tex`1 + \sqrt2 \approx 2.414`} in 2017 with a short argument using the Cauchy transform on the boundary of ${tex`W(A)`}. The constant matters in numerical analysis: it turns pictures of ${tex`W(A)`} into guaranteed convergence rates for iterative methods such as GMRES on non-normal matrices.</p>`],
	],
	figuresLead: `The smallest case, where everything can be seen and the constant 2 appears.`,
	figures: [
		['fig-ellipse', ellipseFigure],
	],
	connections: [
		['Polynomials in the disc', `${lab('sendov')} is another statement about a polynomial and a convex region, proved in the same summer.`],
		['The 2 × 2 case', `For a 2 × 2 matrix ${tex`W(A)`} is an ellipse whose foci are the eigenvalues (the elliptical range theorem). The Jordan block is the degenerate case where the foci coincide and the ellipse is a disc.`],
		['Convex bodies', `${lab('ehrhart')} bounds the volume of a convex body by a lattice condition; the extremal object there is also a single explicit example.`],
	],
};
