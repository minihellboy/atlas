import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `every map on the sphere can be coloured with four colours so that neighbouring countries differ`,
	tag: `<b>A random map on the sphere</b>, coloured step by step`,
	legend: [
		[C.grey, `<b>Countries</b> are the Voronoi cells of random points: each country is the part of the sphere closest to its capital.`],
		[C.grey, `Two countries are <b>neighbours</b> when they share a border, not merely a corner.`],
		[C.grey, `When all four colours already surround a country, the algorithm swaps two colours along a <b>Kempe chain</b> to free one.`],
		[C.grey, `In the <b>defect</b> view, countries with fewer than six neighbours are warm and those with more are cool. The defects always add up to 12.`],
	],
	controls: `<b>countries</b> and <b>seed</b> make a new map; <b>Lloyd steps</b> evens out the cells. <b>play</b> and <b>single step</b> replay the colouring algorithm; <b>follow the algorithm</b> turns the sphere to where it is working. <b>highlight deg ≠ 6</b> and <b>Delaunay graph</b> show the combinatorics underneath.`,
	tries: [
		{
			title: 'Colour a new map',
			text: 'A fresh random map, coloured one country at a time, with Kempe swaps when the algorithm gets stuck.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.press('new random map');
				scene.set('follow the algorithm', true);
				scene.set('play', true);
				say(`Countries are taken in an order that guarantees each has at most five already-coloured neighbours when its turn comes. With four or fewer colours around it, one is free.`);
				await wait(10);
				say(`When all four colours appear around a country, the algorithm looks for two of them that are not connected by a chain of countries alternating between those two colours, and swaps the colours on one side. This is Kempe's idea of 1879.`);
				await wait(10);
			},
		},
		{
			title: 'Twelve pentagons',
			text: 'Count neighbours. Most countries have six; the shortfalls and excesses always sum to exactly 12.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('highlight deg ≠ 6', true);
				say(`Euler's formula ${tex`V - E + F = 2`} for the neighbour graph, in which every face is a triangle, gives ${tex`\sum_{\text{countries}} (6 - \deg) = 12`}. A football has exactly twelve pentagons for the same reason. So every map has a country with at most five neighbours, the starting point of every proof.`);
				await wait(12);
				scene.set('highlight deg ≠ 6', false);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Replace each country by a point and join neighbouring countries: the map becomes a graph drawn on the sphere without crossings. Euler's formula forces such a graph to be sparse, with fewer than ${tex`3V`} edges, so some vertex has at most five neighbours. Remove it, colour the rest, and put it back. If its neighbours use at most three colours, the fourth is free. If it has four neighbours with four different colours, Kempe's chain argument frees one. This already proves the <b>five</b> colour theorem.</p>
			<p>For four colours the bad case is a vertex with five neighbours using all four colours. Kempe believed two simultaneous chain swaps would handle it; Heawood found the flaw in 1890. The scene's algorithm is Kempe's method with retries. It succeeds on random maps in practice, but it is not a proof.</p>`],
		['The theorem', `
			<p>Appel and Haken proved the four colour theorem in 1976 by showing that every map contains one of 1,936 <b>reducible configurations</b>, small pieces that can be coloured after the rest, and checking the reducibility by computer. Robertson, Sanders, Seymour and Thomas simplified this to 633 configurations in 1997, and Gonthier formalized the whole proof in the Coq proof assistant in 2005. It was the first major theorem whose proof no person has checked by hand, and the first to be fully machine-verified.</p>
			<p>The statement is special to the sphere and the plane. On a torus seven colours are needed and suffice, and for every surface other than the sphere the exact number was known by 1968, from a formula of Heawood.</p>`],
	],
	connections: [
		['Edge colourings', `Tait showed the theorem is equivalent to 3-colouring the edges of planar cubic graphs. Graphs without such a colouring, the snarks, are where ${lab('cycles')} gets hard.`],
		['Euler characteristic', `The count ${tex`\sum(6 - \deg) = 12`} is a discrete Gauss–Bonnet theorem; ${lab('forms')} and ${lab('forms3d')} compute the topology of meshes from the same incidence data.`],
		['Machine-checked proofs', `The timeline's status ladders record which 2026 results have Lean proofs; the four colour theorem was the precedent.`],
	],
};
