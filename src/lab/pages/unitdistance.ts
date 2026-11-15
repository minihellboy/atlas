import { tex } from '../../tex';
import { C, deep, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `${tex`u(n)`}: the largest number of pairs at distance exactly 1 among ${tex`n`} points of the plane`,
	tag: `<b>A point set</b>, rescaled so that its most popular distance is 1, with every unit pair drawn`,
	legend: [
		[C.grey, `<b>Points</b> of a ${tex`k \times k`} piece of a lattice, so ${tex`n = k^2`}.`],
		[C.grey, `<b>Edges</b> join the pairs at distance ${tex`\sqrt m`} in lattice units; scaling by ${tex`1/\sqrt m`} makes them unit pairs.`],
		[C.grey, `The <b>circle</b> around one point passes through all its partners: the lattice points with ${tex`a^2 + b^2 = m`}.`],
		[C.grey, `The <b>chart</b> plots the exact count against ${tex`n`}, with the upper bound ${tex`n^{4/3}`}.`],
	],
	controls: `<b>lattice</b>: square, triangular or a random set for comparison. <b>grid side k</b> sets ${tex`n = k^2`}. <b>best m (auto)</b> picks the distance with the most pairs; turn it off to choose <b>m</b> by hand.`,
	tries: [
		{
			title: 'Why a popular distance exists',
			text: 'In a square grid the distance √m occurs as often as m is a sum of two squares. Some numbers are sums of two squares in many ways.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('lattice', 'square');
				scene.set('grid side k (n = k²)', 14);
				scene.set('best m (auto)', false);
				scene.set('m (unit = √m)', 5);
				say(`${tex`m = 5 = 1^2 + 2^2`}: each point has 8 partners, the knight's moves.`);
				await wait(6);
				scene.set('m (unit = √m)', 25);
				say(`${tex`25 = 0^2 + 5^2 = 3^2 + 4^2`}: 12 partners. Each prime ${tex`\equiv 1 \bmod 4`} dividing ${tex`m`} multiplies the number of representations.`);
				await wait(6);
				scene.set('m (unit = √m)', 65);
				say(`${tex`65 = 5\cdot 13 = 1^2 + 8^2 = 4^2 + 7^2`}: 16 partners. Taking ${tex`m`} a product of many such primes gives ${tex`n^{1 + c/\log\log n}`} unit pairs: Erdős's construction of 1946.`);
				await wait(8);
				scene.set('best m (auto)', true);
			},
		},
		{
			title: 'Lattice against random',
			text: 'A random point set has almost no repeated distances. Structure is what makes unit pairs.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('best m (auto)', true);
				scene.set('lattice', 'triangular');
				say(`The triangular lattice does slightly better than the square one: its norm is ${tex`a^2 + ab + b^2`}, and primes ${tex`\equiv 1 \bmod 3`} play the same role.`);
				await wait(8);
				scene.set('lattice', 'random');
				say(`Random points: the same distance almost never occurs twice. Every good configuration is arithmetic.`);
				await wait(7);
				scene.set('lattice', 'square');
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Place ${tex`n`} points in the plane so that as many pairs as possible are exactly one unit apart. Points on a line give ${tex`n - 1`}. A square grid with unit spacing gives about ${tex`2n`}. Erdős noticed in 1946 that a grid does much better when it is <i>rescaled</i>: choose the distance ${tex`\sqrt m`} that occurs most often among grid points and call that 1. Since ${tex`a^2 + b^2 = m`} has many solutions when ${tex`m`} has many prime factors of the form ${tex`4k + 1`}, the count grows like ${tex`n^{1 + c/\log\log n}`}, faster than any constant times ${tex`n`} but slower than any fixed power ${tex`n^{1 + \varepsilon}`}.</p>
			<p>Everything in the scene is counted in integer lattice coordinates, so the numbers are exact; floating point is used only to place the points on screen.</p>`],
		['The conjecture and its fall', `
			<p>Erdős conjectured that the grid is essentially best: ${tex`u(n) \le n^{1 + o(1)}`}. The best upper bound, ${tex`O(n^{4/3})`}, was proved by Spencer, Szemerédi and Trotter in 1984 from the incidence bound between points and unit circles, and stood for forty years.</p>
			<p>In May 2026 the conjecture was disproved: there are configurations with ${tex`n^{1 + \varepsilon}`} unit pairs for a fixed ${tex`\varepsilon > 0`}. They are still arithmetic, but come from number fields of growing degree whose units have absolute value 1 in every embedding, projected to the plane. ${deep('unitdistance', 'The deep dive')} builds them.</p>`],
	],
	connections: [
		['The construction', `${deep('unitdistance', 'The unit distance conjecture falls')}: CM fields, unit-modulus elements and the shadow of a high-dimensional lattice.`],
		['Lattices', `The densest lattices are the subject of the E₈ deep dive; ${lab('ehrhart')} bounds convex bodies by lattice points.`],
		['Incidence geometry', `${lab('kakeya')} is the continuous cousin: how much can thin tubes in different directions overlap?`],
	],
};
