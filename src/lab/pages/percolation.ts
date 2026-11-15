import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `open each edge of ${tex`\Z^3`} independently with probability ${tex`p`}; an infinite cluster appears at ${tex`p_c \approx 0.2488`}`,
	tag: `<b>An L × L × L box</b> of the cubic lattice, with its open clusters`,
	legend: [
		[C.grey, `<b>Open edges</b> form clusters, the connected pieces. The largest is highlighted.`],
		[C.grey, `<b>Small clusters</b> can be hidden to show the large-scale structure.`],
		[C.grey, `The <b>plot</b> is ${tex`\theta_L(p)`}, the fraction of the box in the largest cluster, for every ${tex`p`} at once.`],
		[C.grey, `The marked ${tex`p_c`} is the threshold of the infinite lattice: ${tex`\approx 0.2488`} for bonds, ${tex`\approx 0.3116`} for sites.`],
	],
	controls: `<b>lattice</b> chooses bond or site percolation and <b>L</b> the box size. <b>p</b> opens edges; because every edge keeps one fixed random label, raising ${tex`p`} only ever adds edges. <b>animate sweep</b> moves ${tex`p`} back and forth across ${tex`p_c`}; <b>compare L = 8, 16, 32</b> shows how the transition sharpens.`,
	tries: [
		{
			title: 'Cross the threshold',
			text: 'Raise p slowly through p_c. Below it every cluster is small; just above, one cluster suddenly spans the box.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('animate sweep', false);
				scene.set('lattice', 'bond');
				say(`${tex`p = 0.15`}: the open edges form small trees and a few loops. The largest cluster is a negligible fraction of the box.`);
				await tween(2, (t) => scene.set('p', 0.26 - 0.11 * t, false));
				await wait(4);
				await tween(10, (t) => scene.set('p', 0.15 + 0.095 * t, false));
				say(`Close to ${tex`p_c`}: clusters of every size, from single edges to pieces as large as the box. The picture looks the same at every scale.`);
				await wait(5);
				await tween(8, (t) => scene.set('p', 0.245 + 0.085 * t, false));
				say(`${tex`p = 0.33`}: one giant cluster has absorbed most of the others. In the infinite lattice it is infinite, and unique.`);
				await wait(5);
			},
		},
		{
			title: 'Exactly at the critical point',
			text: 'Is there an infinite cluster at p_c itself? Set p = p_c and look at how tenuous the largest cluster is.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('animate sweep', false);
				scene.press('set p = p_c');
				say(`At ${tex`p_c`} the largest cluster in a box of side ${tex`L`} has about ${tex`L^{2.52}`} sites: it grows without bound, but its <i>density</i> ${tex`\theta_L`} tends to 0. The question is whether the infinite lattice has an infinite cluster here. It was known that it does not in two dimensions and in high dimensions; three dimensions was the famous open case.`);
				await wait(14);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Percolation is the simplest model of a phase transition. Each edge of a lattice is open with probability ${tex`p`}, independently of all the others, and one asks whether the open edges contain an infinite connected cluster. There is a critical value ${tex`p_c`}: below it, with probability 1, all clusters are finite; above it there is exactly one infinite cluster. The probability ${tex`\theta(p)`} that a given site belongs to it is zero up to ${tex`p_c`} and positive afterwards.</p>
			<p>The scene uses the <b>standard coupling</b>: every edge is given one uniform random label ${tex`U`} and is open at level ${tex`p`} when ${tex`U < p`}. Raising ${tex`p`} then only adds edges, and the configurations for all ${tex`p`} are encoded by the order of the labels. Sorting the edges and merging clusters with a union-find structure, one pass produces the whole curve ${tex`\theta_L(p)`}.</p>`],
		['Is the transition continuous?', `
			<p>On the square lattice ${tex`p_c = \tfrac12`} exactly (Kesten, 1980), and there is no infinite cluster at ${tex`p_c`}: the transition is continuous. Hara and Slade proved the same in high dimensions (19 and above originally, later 11 and above) by the lace expansion. In between, and in particular in three dimensions, whether ${tex`\theta(p_c) = 0`} was one of the best-known open problems in probability, and no exact value of ${tex`p_c`} is known there: the numbers quoted are numerical estimates.</p>
			<p>The 2026 result on the timeline below proves that percolation dies at criticality, by way of an equivalent statement due to Kozma and Nitzan. The simulation shows the phenomenon. It says nothing about the proof.</p>`],
	],
	connections: [
		['Coupling', `${lab('sandwich')} uses the same idea, one random labelling shared by graphs of several densities, to nest three random graphs.`],
		['Random geometry', `${lab('fourcolor')} builds a random map from random points on the sphere.`],
		['Many-body limits', `${lab('boltzmann')} is another case where a simple random-looking microscopic model has a sharp macroscopic law.`],
	],
};
