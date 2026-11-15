import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `a convex body in ${tex`\R^n`} whose centroid is its only interior lattice point has volume at most ${tex`(n+1)^n/n!`}`,
	tag: `<b>A convex body among the lattice points</b> ${tex`\Z^3`}, with its exact volume and centroid`,
	legend: [
		[C.grey, `The <b>body</b> ${tex`K`}. Its centroid is at the origin.`],
		[C.grey, `Lattice points are sorted exactly against the faces: <b>interior</b>, <b>on the boundary</b>, or outside. Only the origin may be interior.`],
		[C.grey, `The <b>ghost</b> is the extremal simplex with vertices ${tex`(3,-1,-1), (-1,3,-1), (-1,-1,3), (-1,-1,-1)`}, of volume ${tex`32/3`}.`],
		[C.grey, `The side panel shows the same problem in the plane, where the bound is ${tex`9/2`}.`],
	],
	controls: `<b>body</b> chooses a fixed shape or a search. <b>scale about centroid</b> grows the body until a second lattice point enters. In the search modes, <b>play</b> runs a random search for a larger body; <b>ghost extremal simplex</b> shows what it would have to beat.`,
	tries: [
		{
			title: 'The simplex that wins',
			text: 'The extremal body is a tetrahedron, not something round or symmetric. Its volume is 32/3 ≈ 10.67.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('play', false);
				scene.set('body', 'extremal simplex');
				say(`The simplex with vertices ${tex`-\mathbb{1}`} and ${tex`-\mathbb{1} + 4e_i`}. Its faces pass through many lattice points, but only the origin is strictly inside. Volume ${tex`4^3/3! = 32/3`}.`);
				await wait(8);
				scene.set('body', 'cube [−1,1]³');
				say(`The cube ${tex`[-1, 1]^3`} is the best <i>centrally symmetric</i> body, with volume ${tex`2^3 = 8`}: that is Minkowski's theorem. Dropping the symmetry and keeping only the centroid condition allows ${tex`32/3`}.`);
				await wait(9);
			},
		},
		{
			title: 'Search for something bigger',
			text: 'A hill-climbing search deforms a body, keeping the centroid at the origin and all other lattice points out. It stays below the bound.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('ghost extremal simplex', true);
				scene.set('body', 'hill-climb search');
				scene.set('play', true);
				say(`Each step moves a vertex, recomputes the hull, volume and centroid exactly, and keeps the change if the body is still admissible and larger.`);
				await wait(16);
				say(`The volume creeps up towards ${tex`32/3`} and does not pass it. This is an illustration of the theorem, not its proof.`);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Minkowski's theorem is the founding result of the geometry of numbers: a convex body that is <b>symmetric</b> about the origin and contains no other lattice point in its interior has volume at most ${tex`2^n`}. The cube ${tex`[-1, 1]^n`} attains it. Without some condition tying the body to the origin there is no bound at all: a long thin needle can avoid every lattice point.</p>
			<p>Ehrhart proposed in 1964 to replace symmetry by a weaker condition: the origin is the <b>centroid</b> of the body. Then the conjectured bound is ${tex`(n+1)^n/n!`}, larger than ${tex`2^n`}, and the extremal body is a simplex, the one whose vertices are ${tex`-\mathbb{1}`} and ${tex`-\mathbb{1} + (n+1)e_i`}. Its volume is that of the standard simplex scaled by ${tex`n + 1`}.</p>`],
		['What was proved', `
			<p>Ehrhart proved the bound in the plane, and for simplices in every dimension. For general convex bodies in dimension 3 and up it stayed open. The 2026 result proves the inequality ${tex`\operatorname{vol}(K) \le (n+1)^n/n!`} in every dimension; whether the simplex is the <i>only</i> body attaining it is still open.</p>
			<p>The scene computes with exact rational arithmetic where it matters: a lattice point is classified by integer inequalities, and the volume and centroid come from a decomposition of the hull into tetrahedra.</p>`],
	],
	connections: [
		['Lattices', `The densest lattices, and why dimension 8 and 24 are special, are the subject of the E₈ deep dive. The ${lab('unitdistance')} demo counts pairs of lattice points exactly.`],
		['Extremal examples', `Like ${lab('crouzeix')} and ${lab('sendov')}, the statement is sharp and one explicit object attains it.`],
	],
};
