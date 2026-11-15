import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `a random ${tex`d`}-regular graph can be coupled so that ${tex`G(n, p_1) \subseteq G_{n,d} \subseteq G(n, p_2)`} with ${tex`p_1, p_2 = (1 \mp o(1))\,d/n`}`,
	tag: `<b>Three graphs on the same vertices</b>, stacked: sparse random, regular, denser random`,
	legend: [
		[C.grey, `Bottom layer: ${tex`G(n, p_1)`}, each edge present independently with probability ${tex`p_1 = (1 - \varepsilon)d/n`}.`],
		[C.grey, `Middle layer: a ${tex`d`}-<b>regular</b> graph, every vertex with exactly ${tex`d`} neighbours, containing the bottom layer.`],
		[C.grey, `Top layer: ${tex`G(n, p_2)`} with ${tex`p_2 = (1 + \varepsilon)d/n`}, containing the middle one.`],
		[C.grey, `Edges are revealed in the order of one shared random labelling, so each layer is a prefix of the next.`],
	],
	controls: `<b>n</b>, <b>d</b> and <b>ε</b> set the size, the degree and the gap between the two random graphs. <b>follow one vertex</b> shows its neighbourhood in all three layers. <b>success rate over many samples</b> estimates how often a sandwich exists at these parameters.`,
	tries: [
		{
			title: 'One vertex, three neighbourhoods',
			text: 'Follow a single vertex through the layers: its neighbours below are a subset of its d neighbours in the middle, which are a subset of those above.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('follow one vertex', true);
				scene.set('play', true);
				say(`In the random layers this vertex has about ${tex`(1 \mp \varepsilon)d`} neighbours, give or take the square root. In the middle it has exactly ${tex`d`}.`);
				await wait(12);
				scene.set('follow one vertex', false);
			},
		},
		{
			title: 'Shrink the gap',
			text: 'The conjecture says the two random graphs can be taken almost equal in density. Lower ε and watch how tight the fit becomes.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				say(`With a wide gap there is plenty of room for a regular graph in between.`);
				await tween(8, (t) => scene.set('ε', 0.6 - 0.45 * t, false));
				scene.set('ε', 0.15);
				say(`With a narrow gap the degrees of the bottom graph must not exceed ${tex`d`} anywhere and those of the top must not fall below it. That needs the degree fluctuations, of order ${tex`\sqrt{d\log n}`}, to be small against ${tex`\varepsilon d`}: the reason for the hypothesis ${tex`d \gg \log n`}.`);
				await wait(9);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>There are two standard ways to pick a random graph with average degree ${tex`d`}. In the <b>binomial</b> model ${tex`G(n, p)`} every pair of vertices is joined independently with probability ${tex`p = d/n`}; this is easy to analyse, because the edges are independent. In the <b>regular</b> model ${tex`G_{n,d}`} one picks uniformly among graphs in which every vertex has exactly ${tex`d`} neighbours; this is the natural model for networks and expanders, and hard to analyse, because the edges are not independent.</p>
			<p>Kim and Vu conjectured in 2004 that the two models are close in the strongest possible sense: one can generate all three graphs together so that the regular graph lies between two binomial graphs of nearly the same density. Any property that survives adding or removing edges, such as connectivity, a Hamilton cycle or a large independent set, then transfers from the easy model to the hard one.</p>`],
		['What the scene samples', `
			<p>The two binomial layers are sampled exactly, from one random ordering of all pairs, so that the sparser is a subset of the denser by construction. The middle layer is <i>a</i> ${tex`d`}-regular graph squeezed between them when one exists; it is not a uniform sample from ${tex`G_{n,d}`}, which is what the theorem is about and what makes it hard.</p>
			<p>The condition ${tex`d \gg \log n`} is necessary. At lower degrees a binomial graph has isolated vertices and a regular graph does not, so no sandwich is possible.</p>`],
	],
	connections: [
		['Coupling', `${lab('percolation')} uses the same trick: label every edge once with a random number and read off the configuration at every density from that one labelling.`],
		['Regular graphs', `${lab('cycles')} works with 3-regular graphs, where every vertex has degree exactly 3.`],
	],
};
