import { tex } from '../../tex';
import { driftFigure } from '../figures/hopf8';
import { C, deep, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `${tex`h(a, b) = (2\bar a b,\ |a|^2 - |b|^2)`} maps the unit sphere of ${tex`K^2`} onto ${tex`S^d`}, for ${tex`K = \mathbb{C}, \H, \mathbb{O}`} and ${tex`d = 2, 4, 8`}`,
	tag: `<b>A slice</b> of the total space ${tex`S^{2d-1}`}: the fibres that lie in one 3-sphere, in stereographic projection`,
	legend: [
		[C.blue, `Each <b>circle</b> is where one fibre meets the slice. The whole fibre is a sphere ${tex`S^{d-1}`}: a circle for ${tex`\mathbb{C}`}, a 3-sphere for ${tex`\H`}, a 7-sphere for ${tex`\mathbb{O}`}.`],
		[C.white, `The <b>highlighted fibre</b>. Its base point is the white dot in the inset.`],
		[C.gold, `The gold dot in the inset is a reference point on the base.`],
		['#3a3a48', `Inset: the 2-sphere ${tex`\Sigma`} inside the base ${tex`S^d`} whose fibres are exactly the ones meeting the slice.`],
	],
	controls: `<b>algebra</b> switches between the three fibrations. <b>Highlighted fibre</b> moves one fibre over the base; <b>leave Σ</b> tilts its base point off the 2-sphere ${tex`\Sigma`}, and the fibre fades as it leaves the slice. The <b>octonionic lines</b> panel compares true fibres with the orbits one would naively expect.`,
	tries: [
		{
			title: 'Three fibrations, one picture',
			text: 'Switch from complex numbers to quaternions to octonions. The slice looks the same, which is the point: the formula is the same.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('algebra', 'ℂ: S¹ → S³ → S²');
				say(`${tex`K = \mathbb{C}`}: the classical Hopf fibration. The total space is ${tex`S^3`}, so the slice is all of it and every fibre is drawn.`);
				await wait(6);
				scene.set('algebra', 'ℍ: S³ → S⁷ → S⁴');
				say(`${tex`K = \H`}: the total space is ${tex`S^7`} and each fibre is a 3-sphere. The picture shows only a 3-dimensional slice of ${tex`S^7`}; each fibre over ${tex`\Sigma`} meets it in a great circle.`);
				await wait(7);
				scene.set('algebra', '𝕆: S⁷ → S¹⁵ → S⁸');
				say(`${tex`K = \mathbb{O}`}: ${tex`S^{15}`} filled by 7-spheres over ${tex`S^8`}. The octonions are not associative, yet the same formula still works. There is no fourth picture: no further algebra exists.`);
				await wait(7);
			},
		},
		{
			title: 'A fibre leaves the slice',
			text: 'Over the quaternions, tilt one base point off the 2-sphere Σ. Its fibre peels away from the 3-dimensional slice.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('algebra', 'ℍ: S³ → S⁷ → S⁴');
				scene.set('show', true);
				scene.set('sweep χ', false);
				scene.set('leave Σ: χ (°)', 0);
				say(`The highlighted fibre lies over a point of ${tex`\Sigma`}, so it meets the slice in a full great circle.`);
				await wait(4);
				await tween(9, (t) => scene.set('leave Σ: χ (°)', 90 * t, false));
				say(`Its base point has moved off ${tex`\Sigma`} into the other two dimensions of ${tex`S^4`}. The fibre is still a great 3-sphere of ${tex`S^7`}, but it no longer meets the slice: the curve drawn is its nearest great circle, dimmed by its distance.`);
				await wait(5);
				await tween(5, (t) => scene.set('leave Σ: χ (°)', 90 * (1 - t), false));
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Take pairs ${tex`(a, b)`} of numbers from ${tex`K`} with ${tex`|a|^2 + |b|^2 = 1`}: a sphere of dimension ${tex`2d - 1`}. Two pairs are sent to the same point by ${tex`h`} exactly when they lie on the same <b>line through the origin</b> in ${tex`K^2`}, the set ${tex`\{(\alpha, \alpha s)\}`} of all pairs with the same slope ${tex`s = a^{-1}b`}. A line is a copy of ${tex`K`}, so it meets the sphere in a sphere ${tex`S^{d-1}`}. The slopes, together with the vertical line, form ${tex`K \cup \{\infty\} = S^d`}.</p>
			<p>A 7-sphere cannot be drawn, so the scene shows a slice. It picks a 4-dimensional subspace ${tex`W \subset K^2`}, a copy of ${tex`\mathbb{C}^2`}, and draws its unit 3-sphere exactly as the ${lab('hopf')} does. The fibres over a certain 2-sphere ${tex`\Sigma`} of the base meet this slice in great circles; no other fibre meets it at all.</p>`],
		['Why only three', `
			<p>The construction needs ${tex`K`} to be a division algebra with ${tex`|xy| = |x||y|`}, and Hurwitz showed in 1898 that ${tex`\R, \mathbb{C}, \H, \mathbb{O}`} are the only ones. Adams (1960) proved the stronger topological statement: maps ${tex`S^{2d-1} \to S^d`} of Hopf invariant one exist only for ${tex`d = 2, 4, 8`}.</p>
			<p>The octonions are not associative, and that costs something. Over ${tex`\mathbb{C}`} and ${tex`\H`} the fibre through ${tex`(a, b)`} is the orbit ${tex`\{(ua, ub) : |u| = 1\}`}, because ${tex`(ua)^{-1}(ub) = a^{-1}b`}. Over ${tex`\mathbb{O}`} that identity fails, and the orbit drifts off the line. The fibres are still the lines ${tex`\{(\alpha, \alpha s)\}`}, and they are still disjoint, because ${tex`\alpha^{-1}(\alpha s) = s`} holds in any alternative algebra. The side panel measures the drift.</p>`],
	],
	figuresLead: `The one computation that separates the octonions from the other two cases.`,
	figures: [
		['fig-drift', driftFigure],
	],
	connections: [
		['The first one', `${lab('hopf')} is the case ${tex`K = \mathbb{C}`}, with linked views, the roll picture and the linking number.`],
		['Octonions', `${deep('s6', 'The S⁶ page')} builds the octonions from the Fano plane and tests alternativity, the weak form of associativity used here. Their automorphism group is ${tex`G_2`}.`],
		['Division algebras and spheres', `A division algebra of dimension ${tex`d`} makes ${tex`S^{d-1}`} parallelizable, which is why only ${tex`S^1, S^3, S^7`} are. The same pattern decides which spheres are almost complex (${deep('s6', 'S⁶ page, the sphere sieve')}) and gives triality in dimension 8 (${deep('spin', 'Spin(4) and triality')}).`],
		['Exotic spheres', `The quaternionic fibration presents ${tex`S^7`} as a bundle of 3-spheres over ${tex`S^4`}. Milnor's exotic 7-spheres (1956) are the other bundles of the same kind: glue with ${tex`v \mapsto u^h v u^j`} in place of ${tex`v \mapsto uv`}.`],
	],
};
