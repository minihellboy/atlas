import { tex } from '../../tex';
import type { Try } from '../tries';
import { hillHeight, type V3 } from './dec';
import type { FormsStage } from './stage';

// "Try" cards for the forms page: each sets up the stage, draws or animates
// something and says what to look at. The last two drive the 3D scene in
// its frame through the lab bridge.

const TAU = 2 * Math.PI;

export const TRIES: Try<FormsStage>[] = [
	{
		title: 'Stokes, edge by edge',
		text: 'Grow a region on the hill. The sum of dω inside and the circulation around the boundary stay equal at every size.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'hill', form: 'rotation', mode: 'stokes', radius: 0.3 });
			stage.set({ grow: true });
			say(`Adding a triangle to ${tex`R`} adds its three edge values to the left side. Two triangles that share an edge run along it in opposite directions, so that edge cancels and only the boundary is left. Watch the two sums in the panel.`);
			await wait(12);
		},
	},
	{
		title: 'One flow, three flows',
		text: 'A 1-form on the torus is a flow. It splits into a gradient, a swirl and a flow around the hole, and the three are orthogonal.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'torus', form: 'mixed', mode: 'hodge', part: 'form', flow: true, zeros: false });
			say(`The particles follow the whole field ${tex`\omega`}. Colour is its curl ${tex`d\omega`}. It does everything at once.`);
			await wait(5);
			stage.set({ part: 'exact' });
			say(`The <b>exact part</b> ${tex`d\alpha`}: the gradient of the potential ${tex`\alpha`} (colour). Particles run from blue to orange and never come back: a gradient flow has no circulation.`);
			await wait(6);
			stage.set({ part: 'coexact' });
			say(`The <b>co-exact part</b> ${tex`\delta\beta`}: it runs along the level lines of the stream function ${tex`\beta`}, in closed swirls. No sources and no sinks.`);
			await wait(6);
			stage.set({ part: 'harmonic' });
			say(`What is left, ${tex`h`}, has neither sources nor swirls. On a sphere it would be zero. Here it flows round the hole: the part of ${tex`\omega`} that only the topology allows. It is the projection of ${tex`\omega`} onto the two harmonic fields, so the generic part contributes to it as well as ${tex`\tfrac12 d\theta`}.`);
			await wait(6);
			stage.set({ zeros: true });
			const z = stage.info().zeros;
			say(`Zeros of the harmonic field: ${z.plus + z.minus === 0 ? 'none at all' : `${z.plus + z.minus}`}. A torus has ${tex`\chi = 0`}, so a field on it may have no zeros, and the harmonic one has none.`);
			await wait(6);
		},
	},
	{
		title: 'A form as a stack of layers',
		text: 'Needham draws a 1-form as a stack: its integral along a curve is the number of layers crossed. The layers join up exactly when the form is closed.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'torus', form: 'angle', mode: 'hodge', part: 'form', flow: false, zeros: false, stacks: true });
			say(`${tex`d\theta`} as a stack: 24 layers, one every ${tex`2\pi/24`}. Going once round the hole crosses all 24, so ${tex`\oint d\theta = 2\pi`}; going through the hole crosses none. The layers close up into circles, but they are not the level sets of one function: ${tex`\theta`} itself is not defined on the torus.`);
			await wait(9);
			stage.set({ form: 'mixed', part: 'exact' });
			say(`The exact part of a generic form: the level curves of its potential ${tex`\alpha`}, an honest function. Particles of the gradient flow would cross these layers at right angles, roughly.`);
			await wait(7);
			stage.set({ part: 'coexact' });
			say(`The co-exact part is not closed. Its little pieces of layer do not join up: in each triangle the layers that enter do not all leave, and the number that end there is ${tex`d\omega`}. A 2-form counts the ends of a 1-form's stack.`);
			await wait(8);
			stage.set({ part: 'harmonic' });
			say(`The harmonic part is closed again, so its layers join. Its stack is spread out as evenly as the holes allow: harmonic forms have the least energy among closed forms with the same periods.`);
			await wait(8);
			stage.set({ stacks: false, flow: true });
		},
	},
	{
		title: 'Draw a loop, get a closed form',
		text: 'A loop drawn on the sphere is the derivative of its inside. The same loop around the tube of a torus has no inside.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'sphere', mode: 'hodge', part: 'form', flow: true, zeros: false });
			stage.clearDrawing();
			const h = 0.35, rho = Math.sqrt(1 - h * h);
			stage.drawCurve((t) => [rho * Math.cos(TAU * t), rho * Math.sin(TAU * t), h]);
			say(`Every edge the gold loop crosses gets ${tex`\pm1`}, by the direction of the crossing. Each triangle the loop passes through is entered once and left once, so ${tex`d\omega = 0`}: the form is closed. The bar in the panel is all blue: it is <b>exact</b>, ${tex`\omega = df`} with ${tex`f = 1`} inside the loop and ${tex`0`} outside.`);
			await wait(9);
			stage.set({ surface: 'torus' });
			stage.clearDrawing();
			const R = 1.7, r = 0.65, u = 0.35;
			stage.drawCurve((t) => [(R + r * Math.cos(TAU * t)) * Math.cos(u), (R + r * Math.cos(TAU * t)) * Math.sin(u), r * Math.sin(TAU * t)]);
			stage.set({ part: 'harmonic' });
			say(`The same construction around the tube. Still closed, but the loop has no inside, so ${tex`\omega`} is <b>not exact</b>: it has a harmonic part, flowing once round the big circle. Its integral around the longitude is ${tex`\pm1`}: the number of times the longitude crosses the drawn loop. Closed forms are dual to loops (Poincaré duality).`);
			await wait(11);
		},
	},
	{
		title: 'A cut makes two vortices',
		text: 'An open stroke is not closed: dω is +1 at one end and −1 at the other. Its co-exact part is the flow of a vortex pair.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'hill', mode: 'hodge', part: 'form', flow: true, zeros: false });
			stage.clearDrawing();
			const a: V3 = [-1.1, -0.5, 0], b: V3 = [1.1, 0.6, 0];
			stage.drawCurve(
				(t) => {
					const x = a[0] + t * (b[0] - a[0]), y = a[1] + t * (b[1] - a[1]) + 0.35 * Math.sin(Math.PI * t);
					return [x, y, hillHeight(x, y)];
				},
				{ closed: false },
			);
			say(`An open cut. The form is ${tex`\pm1`} on the edges it crosses and zero elsewhere, so ${tex`d\omega`} is nonzero only in the two end triangles: ${tex`+1`} and ${tex`-1`}.`);
			await wait(6);
			stage.set({ part: 'coexact' });
			say(`The co-exact part is the smoothest flow with those two point vortices: particles circle each end in opposite senses, as two line vortices do in a fluid. The cut itself has become invisible.`);
			await wait(8);
			stage.set({ part: 'exact' });
			say(`The exact part is the gradient of a potential that jumps by 1 across the cut. It is what cancels the cut, leaving only the vortices.`);
			await wait(7);
		},
	},
	{
		title: 'Two holes, four harmonic fields',
		text: 'A surface of genus two carries a four-dimensional space of harmonic fields, and every one of them must have zeros.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'pretzel', mode: 'hodge', part: 'harmonic', flow: true, zeros: true, form: 'h:0' });
			const show = (i: number): string => {
				stage.set({ form: `h:${i}` });
				const z = stage.info().zeros;
				return `${tex`h_${i + 1}`}: ${z.minus} saddle${z.minus === 1 ? '' : 's'}${z.plus ? ` and ${z.plus} of index +1` : ''}, index sum ${z.sum}.`;
			};
			say(`Harmonic field ${show(0)} ${tex`b_1 = 2g = 4`}, so there are four independent ones, one for each way around a hole.`);
			await wait(6);
			for (let i = 1; i < 4; i++) {
				say(`${show(i)} The dots are the zeros, the red ones saddles.`);
				await wait(5);
			}
			say(`Poincaré–Hopf: the indices of the zeros of any field add up to ${tex`\chi = 2 - 2g = -2`}, so a field on this surface must vanish somewhere. A harmonic field is the real part of a holomorphic differential, which has exactly ${tex`2g - 2 = 2`} zeros: two saddles. The discrete fields find exactly that.`);
			await wait(10);
		},
	},
	{
		title: 'Count the holes with trees',
		text: 'A tree through the vertices and a tree through the faces use up all edges but 2g. Each leftover edge closes a loop around a hole.',
		async run(stage, { say, wait }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'torus', mode: 'trees' });
			say(`Blue: a spanning tree ${tex`T`} of the vertices, ${tex`V - 1`} edges. Green: a spanning tree ${tex`C`} of the faces through the remaining edges, ${tex`F - 1`} of them. Since ${tex`V - E + F = 2 - 2g`}, exactly ${tex`2g`} edges are left: two on the torus (gold).`);
			await wait(9);
			stage.set({ surface: 'pretzel' });
			say(`Genus two: four edges left, four loops, a basis of ${tex`H_1`}. The same count is the rank computation in the panel: ${tex`b_1 = E - \operatorname{rank} d_0 - \operatorname{rank} d_1`}.`);
			await wait(9);
		},
	},
	{
		title: 'Where the 2π hides',
		text: 'The curvature of the Hopf bundle integrates to 2π over the sphere, yet a closed surface has no boundary. Stokes puts it on a string.',
		async run(stage, { say, wait, tween }) {
			stage.space('surface');
			stage.resetView();
			stage.set({ surface: 'sphere', form: 'monopole', mode: 'stokes', grow: false });
			stage.centre([0, 0, 1]);
			say(`The connection ${tex`A`} of the Hopf bundle on the sphere. A cap grows from the north pole; the panel compares the sum of ${tex`dA`} inside with the circulation of ${tex`A`} round its edge.`);
			await tween(9, (t) => stage.set({ radius: 0.05 + 2 * t }));
			say(`From the north pole down, the circulation around the cap grows towards ${tex`2\pi`}. Over the whole sphere every edge cancels and the sum is ${tex`0`}. The missing ${tex`2\pi`} is in the triangles at the south pole, where ${tex`A`} is singular: the Dirac string.`);
			await wait(7);
			stage.set({ form: 'monopoleS', radius: 0.9 });
			say(`The other gauge, ${tex`A' = A - d\varphi`}: the same curvature, the string at the north pole. No single ${tex`A`} works on the whole sphere; the two differ by ${tex`d\varphi`} on the overlap. That transition is the Hopf bundle.`);
			await wait(9);
		},
	},
	{
		title: 'd twice is zero, in 3D',
		text: 'Apply d to a function and get its gradient. Apply d again and get the curl of a gradient: zero on every face.',
		async run(stage, { say, wait }) {
			stage.resetView();
			stage.set3({ region: 'cube', degree: 0, field: 'bump', grow: false });
			say(`A function on the vertices of a meshed cube, cut open at the slice. One application of ${tex`d`} moves it up one degree: vertices to edges, edges to faces, faces to tetrahedra.`);
			await wait(5);
			stage.applyD();
			say(`${tex`d_0 f`}: the gradient, as a number on every edge. The arrows are the field it interpolates.`);
			await wait(5);
			stage.applyD();
			say(`${tex`d_1 d_0 f`}: the curl of a gradient. Every entry is exactly 0, as rationals, not approximately: the boundary of a boundary is empty, written as a product of two integer matrices.`);
			await wait(9);
			stage.reset3();
		},
	},
	{
		title: 'What a tunnel adds',
		text: 'Split a swirling 1-form on a cube with a tunnel. A harmonic part appears that the solid cube cannot have.',
		async run(stage, { say, wait }) {
			stage.resetView();
			stage.set3({ region: 'cube', degree: 1, field: 'rotation', part: 'harmonic', loops: true, grow: false });
			say(`On the solid cube the swirl splits into a gradient and a curl part. The harmonic part is 0: ${tex`b_1 = 0`}, every closed form is exact.`);
			await wait(6);
			stage.set3({ region: 'tunnel', degree: 1, field: 'rotation', part: 'harmonic' });
			say(`Drill a tunnel and the same split has a third part: a harmonic field with neither divergence nor curl, circulating round the tunnel. ${tex`b_1 = 1`}, the gold sliver in the panel's ${tex`\Omega^1`} bar.`);
			await wait(10);
		},
	},
];
