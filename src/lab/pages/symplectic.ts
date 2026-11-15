import { tex } from '../../tex';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `${tex`p' = p + K\sin\theta,\ \ \theta' = \theta + p'`} on the torus: area-preserving, and chaotic once ${tex`K`} is large enough`,
	tag: `<b>Phase space</b> of a kicked rotor: each colour is one orbit, a few thousand iterates of one starting point`,
	legend: [
		[C.grey, `A <b>closed curve</b> running across the picture is an invariant circle: the orbit winds around it for ever and can never cross it.`],
		[C.grey, `A <b>chain of islands</b> surrounds a periodic orbit: the rotor is locked to the kicks in a resonance.`],
		[C.grey, `A <b>speckled region</b> is one chaotic orbit. Nearby starting points separate exponentially fast.`],
		[C.grey, `In the <b>torus</b> view the square is rolled up: ${tex`\theta`} and ${tex`p`} are both angles.`],
	],
	controls: `<b>K</b> is the strength of the kick. <b>view</b> morphs between the flat square and the torus. <b>color</b> switches between colouring by orbit and by the finite-time Lyapunov exponent, which is near zero on regular orbits and positive on chaotic ones. Click the picture to start an orbit there.`,
	tries: [
		{
			title: 'From order to chaos',
			text: 'Raise the kick strength from 0. Straight lines bend, resonances open into islands, and the last barrier breaks near K = 0.9716.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('K preset', '0 (integrable)');
				say(`${tex`K = 0`}: no kick. The momentum ${tex`p`} never changes, so every orbit is a horizontal line: the rotor turns at constant speed.`);
				await wait(6);
				scene.set('K preset', '0.5 (KAM circles + islands)');
				say(`${tex`K = 0.5`}: most lines survive as wavy invariant circles (the KAM theorem). Where the rotation number is rational they break into island chains with thin chaotic layers between.`);
				await wait(9);
				scene.set('K preset', '≈0.9716 (last KAM circle)');
				say(`${tex`K \approx 0.9716`}: the last invariant circle, the one with golden-mean rotation number, is about to break. Until it does, no orbit can travel from the bottom of the picture to the top.`);
				await wait(9);
				scene.set('K preset', '1.5 (global chaos)');
				say(`${tex`K = 1.5`}: the barrier is gone. One chaotic orbit wanders over all momenta, and the rotor's energy grows by diffusion.`);
				await wait(8);
			},
		},
		{
			title: 'Roll it up',
			text: 'Both coordinates are angles, so phase space is a torus. Watch the square close up.',
			async run(stage, { say, tween, wait }) {
				const scene = await stage.lab();
				scene.set('K preset', '0.5 (KAM circles + islands)');
				scene.set('view', 'square');
				await wait(2);
				say(`Gluing the left edge to the right makes a cylinder; gluing top to bottom closes it into a torus. Invariant circles become rings around it.`);
				await tween(8, (t) => scene.set('morph', t, false));
				await wait(4);
				await tween(5, (t) => scene.set('morph', 1 - t, false));
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>A rotor spins freely and receives a kick at regular intervals, whose strength depends on its angle at that moment. Between kicks the angle advances by the momentum; at a kick the momentum changes by ${tex`K\sin\theta`}. Chirikov's <b>standard map</b> is one period of this, and it is the model to which the motion near any resonance of a Hamiltonian system reduces.</p>
			<p>The Jacobian of the map has determinant 1, so it <b>preserves area</b>: a blob of initial conditions may be stretched and folded but never shrinks. In two dimensions that is the same as preserving the symplectic form ${tex`d\theta\wedge dp`}. There are no attractors, and regular and chaotic motion coexist side by side for ever.</p>`],
		['Which circles survive', `
			<p>At ${tex`K = 0`} an orbit on the line ${tex`p = 2\pi\omega`} advances by the fraction ${tex`\omega`} of a turn each step. Kolmogorov, Arnold and Moser proved that for small ${tex`K`} the circles with sufficiently irrational ${tex`\omega`} survive, deformed. The measure of irrationality is how badly ${tex`\omega`} is approximated by fractions, and the worst-approximable number is the golden mean, whose continued fraction is all 1s. Its circle is the last to go, at ${tex`K \approx 0.971635`} (Greene, 1979).</p>
			<p>The finite-time Lyapunov exponent in the scene is the average rate of stretching along an orbit, computed from the product of the Jacobians. For the standard map at large ${tex`K`} it approaches ${tex`\log(K/2)`}.</p>`],
	],
	connections: [
		['Symplectic geometry', `Area in phase space is a 2-form; ${lab('forms')} integrates forms over regions and shows Stokes' theorem exactly.`],
		['Reversible dynamics that mixes', `${lab('boltzmann')} does with many particles what the chaotic sea does with one rotor.`],
		['Tori', `The torus as a quotient of the plane, and what its lattice says about it, appears on the Hopf surface page.`],
	],
};
