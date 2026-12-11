import { tex } from '../../tex';
import { C, deep, lab, timeline, type LabPage } from '../content';

export const page: LabPage = {
	lede: `how small can a plane region be in which a unit needle can be turned through ${tex`180°`}? There is no minimum`,
	tag: `<b>A needle turning inside a region</b>, and the area it needs`,
	legend: [
		[C.grey, `The <b>needle</b>: a segment of length 1 that must take every direction while staying inside.`],
		[C.grey, `The <b>disc</b> of diameter 1 has area ${tex`\pi/4 \approx 0.785`}; the <b>deltoid</b> has ${tex`\pi/8 \approx 0.393`}.`],
		[C.grey, `The <b>Perron tree</b>: a triangle cut into ${tex`2^k`} thin triangles which are slid over one another. The overlap grows and the total area shrinks.`],
		[C.grey, `In 3D: <b>tubes</b> of radius ${tex`\delta`} pointing in all directions. How small can their union be?`],
	],
	controls: `<b>shape</b> picks the region. For the Perron tree, <b>depth k</b> is the number of halvings and <b>slide</b> assembles the tree from the cut triangle. <b>part</b> switches to the three-dimensional version with tubes; <b>bush → squeezed</b> tries to pack them.`,
	tries: [
		{
			title: 'Three regions',
			text: 'A disc, then Kakeya\'s own guess, then a set whose area can be made as small as you like.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('part', '2D needle');
				scene.set('shape', 'disk');
				say(`A disc of diameter 1: the needle turns about its midpoint. Area ${tex`\pi/4`}.`);
				await wait(6);
				scene.set('shape', 'deltoid');
				say(`The deltoid, the curve traced by a point of a circle rolling inside one three times larger. The needle slides with both ends on the curve, tangent at a third point. Area ${tex`\pi/8`}, which Kakeya took to be the minimum for a region without holes.`);
				await wait(8);
				scene.set('shape', 'Perron tree');
				say(`Besicovitch, 1928: there is no minimum. Cut a triangle into thin triangles and slide them together so that they overlap heavily. All directions are still present, in an area that tends to 0 with the number of pieces.`);
				await wait(8);
			},
		},
		{
			title: 'Grow the tree',
			text: 'Each level of the construction halves the triangles and pushes the halves together. Watch the area fall.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('part', '2D needle');
				scene.set('shape', 'Perron tree');
				for (const k of [1, 2, 3, 4, 5]) {
					scene.set('depth k', k);
					say(`Depth ${k}: ${2 ** k} triangles, each containing the directions of a ${tex`1/${2 ** k}`} share of the original angle.`);
					await tween(3, (t) => scene.set('slide (assemble)', t, false));
					await wait(1.5);
				}
				say(`The union keeps every direction and loses area at each level. In the limit one gets a set of measure zero containing a unit segment in every direction: a Kakeya set.`);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Kakeya asked in 1917 for the smallest convex region in which a needle of length 1 can be reversed, and the answer is the equilateral triangle of height 1. Without convexity he suggested the deltoid. Besicovitch, who had been studying a different problem, showed that the area can be made arbitrarily small: translate thin triangles so that they overlap, and move the needle from one to the next along long thin corridors that cost almost no area.</p>
			<p>The limiting objects are <b>Kakeya sets</b>: compact sets containing a unit line segment in every direction. They exist with area zero. The question that has occupied analysts since the 1970s is how small they can be in a finer sense.</p>`],
		['The Kakeya conjecture', `
			<p>A set of area zero can still have dimension 2, like a thick dust. The <b>Kakeya conjecture</b> says that it must: a Kakeya set in ${tex`\R^n`} has Hausdorff dimension ${tex`n`}. In the plane this was proved by Davies in 1971. The discrete form is about tubes: ${tex`\delta^{-(n-1)}`} tubes of length 1 and radius ${tex`\delta`}, pointing in separated directions, cannot overlap so much that their union is much smaller than if they were disjoint.</p>
			<p>The conjecture is tied to the deepest questions of Fourier analysis, because a wave packet is concentrated on a tube: restriction, Bochner–Riesz and local smoothing all imply it. Wang and Zahl proved it in ${tex`\R^3`} in 2025, and Hong Wang received a Fields Medal in 2026.</p>`],
	],
	connections: [
		['Kakeya sets', `${deep('kakeya', 'Kakeya sets, from finite fields to three dimensions')} computes the Perron tree's area exactly, runs Dvir's finite-field proof and explains the Wang–Zahl theorem.`],
		['Fourier analysis', `${deep('localsmoothing', 'Local smoothing in every dimension')} explains the chain from Kakeya to restriction and wave equations, and the 2026 claims about it.`],
		['Fields Medals 2026', `${timeline('fields', 'The timeline entry')}; ${lab('boltzmann')} illustrates another of the four.`],
		['Incidences', `${lab('unitdistance')} asks the discrete version: how often can circles of the same radius pass through the same points?`],
	],
};
