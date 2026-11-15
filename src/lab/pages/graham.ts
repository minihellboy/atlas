import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `any set of nonzero residues modulo a prime ${tex`p`} can be ordered so that its partial sums ${tex`a_1,\ a_1 + a_2,\ \dots`} are all different`,
	tag: `<b>Residues on a circle</b>: the partial sums of an ordering as a walk by chords, lifted to a helix`,
	legend: [
		[C.grey, `Residue ${tex`r`} sits at angle ${tex`2\pi r/p`}. The walk starts at 0 and each step adds the next element of the set.`],
		[C.grey, `In the <b>lifted</b> view the height is the step number, so a valid ordering lands on a different vertical line at every step.`],
		[C.grey, `A <b>collision</b>: two partial sums agree. The steps between them add up to 0, a zero-sum block.`],
		[C.grey, `A <b>repair</b>: a swap that breaks a zero-sum block. The animation repeats this until no collision is left.`],
	],
	controls: `<b>p</b> and <b>k</b> set the prime and the size of the set. <b>step</b> performs one repair, <b>new random ordering</b> starts again. <b>lift</b> morphs between the flat circle and the helix. <b>verify all subsets</b> checks the statement exhaustively for small primes.`,
	tries: [
		{
			title: 'From circle to helix',
			text: 'Flat, the walk is a tangle of chords. Lifted by step number, a collision becomes a return to the same column.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('play', false);
				say(`The walk on the circle: each chord adds one element of the set. Two partial sums collide when the walk visits a point twice.`);
				await tween(3, (t) => scene.set('lift (circle ↔ helix)', 1 - t, false));
				await wait(4);
				await tween(6, (t) => scene.set('lift (circle ↔ helix)', t, false));
				say(`On the helix every step goes one level up. The ordering is valid when all landings are on different vertical lines.`);
				await wait(5);
			},
		},
		{
			title: 'Repair a random ordering',
			text: 'Start from a random order and fix the zero-sum blocks one swap at a time.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.press('new random ordering');
				scene.set('play', true);
				say(`A random ordering usually has a few collisions. Each one marks a block of consecutive elements summing to 0; swapping an element across the block's edge destroys it, and may create others.`);
				await wait(14);
				say(`The idea of the final proof is in this spirit: random first, then local repairs, with an argument that the repairs win. The animation is a heuristic, not that argument.`);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Take the residues ${tex`\{1, 2, 3\}`} modulo 7. In the order ${tex`1, 2, 3`} the partial sums are ${tex`1, 3, 6`}: all different. Modulo 5, the set ${tex`\{1, 2, 3, 4\}`} in the order ${tex`1, 4, 2, 3`} gives ${tex`1, 0, 2, 0`}: the second and fourth sums agree, because the block ${tex`2, 3`} between them adds up to ${tex`0`}. The order ${tex`1, 2, 4, 3`} gives ${tex`1, 3, 2, 0`} and works.</p>
			<p>Graham conjectured in 1971 that a good ordering always exists, for every set of nonzero residues modulo every prime. Two partial sums ${tex`s_i = s_j`} coincide exactly when the elements strictly between them sum to zero, so the task is to order the set with no zero-sum block of consecutive elements.</p>`],
		['Why it took fifty years', `
			<p>For small sets a random ordering works with positive probability and a counting argument finishes. For sets that are almost everything, algebraic constructions work. The middle range, sets of size neither small nor close to ${tex`p`}, resisted both methods.</p>
			<p>The problem was settled for all sufficiently large primes in a sequence of papers ending in February 2026; the last covered the medium-sized sets by starting from a random ordering and repairing every zero-sum stretch by a swap. The scene checks small cases exhaustively: for ${tex`p \le 19`} it runs through every subset.</p>`],
	],
	connections: [
		['Additive combinatorics', `${lab('unitdistance')} is another problem where arithmetic structure and randomness compete.`],
		['Walks on a circle', `The ${lab('symplectic', 'standard map')} iterates a rotation with a kick on the same circle; its orbits are the continuous relatives of these walks.`],
	],
};
