import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `each voter ranks ${tex`A, B, C`} consistently, yet the majority can prefer ${tex`A`} to ${tex`B`}, ${tex`B`} to ${tex`C`} and ${tex`C`} to ${tex`A`}`,
	tag: `<b>The octahedron of rankings</b>: its eight faces are the eight ways to answer three pairwise questions`,
	legend: [
		[C.grey, `The six <b>vertices</b> are the statements ${tex`A > B`}, ${tex`B > A`}, ${tex`B > C`}, …; opposite vertices contradict each other.`],
		[C.grey, `Six <b>faces</b> are the six rankings. Each face touches the three statements that ranking makes.`],
		[C.grey, `The remaining two faces are the <b>cycles</b> ${tex`A > B > C > A`} and its reverse. No single voter can hold them.`],
		[C.grey, `The <b>marker</b> is the average of the voters. The majority outcome is the face it lies under, and it can lie under a cycle face.`],
	],
	controls: `<b>Voters per ranking</b> sets how many voters hold each of the six rankings; the presets load standard profiles. <b>show loop + band</b> draws the ring of six rankings, and <b>show Möbius band</b> the twist that makes cycles possible.`,
	tries: [
		{
			title: 'Three voters, one cycle',
			text: 'One voter each for ABC, BCA and CAB. Every pairwise vote is won two to one, and the wins go round in a circle.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.press('consensus');
				say(`Everyone agrees: the average sits under a ranking face, and the majority ranking is that ranking.`);
				await wait(5);
				scene.press('cycle ABC, BCA, CAB');
				say(`${tex`A`} beats ${tex`B`} (voters 1 and 3), ${tex`B`} beats ${tex`C`} (1 and 2), ${tex`C`} beats ${tex`A`} (2 and 3). The average of three ranking faces has landed under the cycle face between them.`);
				await wait(10);
			},
		},
		{
			title: 'Why averaging can leave the rankings',
			text: 'The six rankings form a ring around the octahedron. A ring is not convex: its middle is somewhere else.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.press('cycle ABC, BCA, CAB');
				scene.set('show loop + band', true);
				say(`Walking from one ranking to the next by swapping two adjacent candidates visits all six and returns: a hexagonal ring. The two cycle faces cap its two ends. Averaging opinions spread around the ring gives a point near the axis, under a cap.`);
				await wait(11);
				scene.set('show Möbius band', true);
				scene.set('animate walker', true);
				say(`Follow the walker once around the ring of rankings. The preference it carries comes back reversed: the band is twisted.`);
				await wait(10);
				scene.set('animate walker', false);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Condorcet observed in 1785 that majority voting on pairs of candidates need not produce a ranking. Encode a voter's opinion by three signs, one for each pair: is ${tex`A`} above ${tex`B`}, ${tex`B`} above ${tex`C`}, ${tex`C`} above ${tex`A`}? There are ${tex`2^3 = 8`} sign patterns, and exactly six of them are consistent rankings. The other two, all three signs equal, are the cycles.</p>
			<p>Majority rule takes each sign by majority, which is the same as taking the sign of each coordinate of the <b>average</b> opinion. The eight sign patterns are the eight faces of an octahedron, and the average of several ranking faces is a point inside it, which may well lie under one of the two forbidden faces. That is the whole paradox: the set of consistent opinions is not convex.</p>`],
		['How often, and what follows', `
			<p>With three candidates and many voters choosing rankings uniformly at random, a cycle occurs with probability ${tex`\tfrac14 - \tfrac{3}{2\pi}\arcsin\tfrac13 \approx 8.8\%`} (Guilbaud, 1952). With more candidates it becomes likely.</p>
			<p>Arrow's theorem (1951) is the general statement: no method of combining rankings of three or more candidates into one ranking satisfies unanimity and independence of irrelevant alternatives, other than letting one voter decide. In the topological reading (Chichilnisky; Baryshnikov) the obstruction is the hole in the ring of rankings: a fair aggregation rule would be a way of averaging points on a circle continuously and symmetrically, and there is none.</p>`],
	],
	connections: [
		['Twisted bands', `The Möbius band here is the same twist as the sign in ${lab('belt')}: going once around brings you back reversed.`],
		['Averaging on a sphere', `Averaging rotations has the same problem: the mean of unit quaternions is not a unit quaternion, which is why ${lab('slerp')} follows the sphere and does not cut through it.`],
		['Random structures', `${lab('percolation')} and ${lab('sandwich')} are the site's other demos of what randomness typically produces.`],
	],
};
