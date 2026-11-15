import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `every bridgeless graph has a list of cycles that together use each edge exactly twice`,
	tag: `<b>A graph</b> with a cycle double cover, found by exact search and drawn one cycle at a time`,
	legend: [
		[C.grey, `Each <b>edge</b> has two lanes, one on each side, so that the two cycles through it stay visible.`],
		[C.grey, `Each <b>colour</b> is one cycle of the cover. A cycle is a closed walk that visits no vertex twice.`],
		[C.grey, `The <b>counter</b> on an edge goes 0 → 1 → 2 as the cycles are drawn. A cover is complete when every counter reads 2.`],
		[C.grey, `A <b>bridge</b>, an edge whose removal disconnects the graph, lies on no cycle at all. Such a graph has no cover.`],
	],
	controls: `<b>graph</b> chooses from small cubic graphs, including three snarks. <b>search</b> chooses what the solver minimises. <b>spotlight cycle</b> shows one cycle alone. <b>attach a bridge</b> breaks the hypothesis.`,
	tries: [
		{
			title: 'The cube: use the faces',
			text: 'For a graph drawn on a sphere the boundaries of the faces are a double cover. Every edge borders two faces.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('attach a bridge', false);
				scene.set('graph', 'cube');
				scene.set('play', true);
				say(`Six faces, six cycles of length 4. Each edge of the cube lies on exactly two faces, so each counter ends at 2. Any planar bridgeless graph can be covered this way.`);
				await wait(12);
			},
		},
		{
			title: 'The Petersen graph',
			text: 'It cannot be drawn in the plane and its edges cannot be 3-coloured. A cover exists anyway, and the search finds it.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('attach a bridge', false);
				scene.set('graph', 'Petersen graph');
				scene.set('play', true);
				say(`Ten vertices, fifteen edges, no faces to use. The Petersen graph is the smallest <b>snark</b>, the kind of graph in which a counterexample would have to be found.`);
				await wait(14);
			},
		},
		{
			title: 'A bridge spoils it',
			text: 'Attach an edge whose removal disconnects the graph. No cycle can use it, so no cover exists.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('graph', 'triangular prism');
				scene.set('attach a bridge', true);
				say(`A cycle that leaves through the bridge has no way back. The hypothesis “bridgeless” is exactly what is needed, and the conjecture says it is all that is needed.`);
				await wait(10);
				scene.set('attach a bridge', false);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Draw a graph on a sphere, or on any surface, so that every face is a disc bounded by a cycle. Then the face boundaries cover every edge exactly twice, once from each side. The <b>cycle double cover conjecture</b> (Szekeres 1973, Seymour 1979) says such a family of cycles exists for every graph without a bridge, whether or not a suitable drawing is known. Gluing a disc along each cycle of such a family produces a surface, possibly pinched at some vertices, on which the graph is drawn with every face bounded by a cycle.</p>
			<p>The scene does not use a drawing. It searches for the cycles directly, checks the result (every edge counted exactly twice, every cycle simple), and then animates it.</p>`],
		['Where the difficulty is', `
			<p>It is enough to treat <b>cubic</b> graphs, where three edges meet at every vertex. If the edges of a cubic graph can be coloured with three colours so that all three appear at each vertex, the cover is immediate: the edges of any two colours form disjoint cycles, and the three pairs of colours give three families that cover each edge twice.</p>
			<p>So the problem lives in the cubic graphs that are <i>not</i> 3-edge-colourable: the <b>snarks</b>, named after Lewis Carroll's elusive creature. The Petersen graph is the smallest, the Blanuša snarks and the flower snarks follow. A smallest counterexample would have to be a snark with no cycle shorter than 12 (Huck, 2000).</p>`],
	],
	connections: [
		['Colouring', `${lab('fourcolor')}: the four colour theorem is equivalent to saying that every <i>planar</i> bridgeless cubic graph is 3-edge-colourable (Tait). Snarks are what is left when planarity is dropped.`],
		['Random regular graphs', `${lab('sandwich')} studies cubic graphs and their denser relatives chosen at random.`],
		['Surfaces', `A double cover by cycles is the boundary of a surface glued along the graph. ${lab('forms')} computes on such triangulated surfaces.`],
	],
};
