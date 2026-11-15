import { tex } from '../../tex';
import { C, lab, timeline, type LabPage } from '../content';

export const page: LabPage = {
	lede: `${tex`N`} hard spheres under reversible Newtonian collisions; their velocity statistics relax irreversibly to ${tex`f(v) \propto e^{-|v|^2/2T}`}`,
	tag: `<b>A gas of elastic spheres</b> in a box, simulated collision by collision`,
	legend: [
		[C.grey, `Each <b>sphere</b> moves in a straight line until it hits another or a wall. Collisions conserve momentum and energy exactly.`],
		[C.grey, `The histogram is the distribution of speeds, against the <b>Maxwell–Boltzmann</b> curve for the same energy.`],
		[C.grey, `Boltzmann's ${tex`H = \int f \log f`}, estimated from the velocities. It decreases as the gas equilibrates.`],
		[C.grey, `<b>Loschmidt's reversal</b>: flip every velocity and the gas retraces its history, and ${tex`H`} rises again.`],
	],
	controls: `<b>particles N</b> and <b>mean free path λ</b> are tied together so that ${tex`Nr^2`} stays fixed, the Boltzmann–Grad scaling. <b>reverse all velocities now</b> runs the film backwards; <b>kick at reversal</b> adds a tiny error first. <b>run experiment</b> does both automatically.`,
	tries: [
		{
			title: 'Run time backwards',
			text: 'Let the gas equilibrate, then reverse every velocity. It returns to its improbable initial state, and H climbs back up.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('play', true);
				scene.press('run experiment');
				say(`Forward: the velocities spread out and ${tex`H`} falls. Nothing in Newton's laws distinguishes this direction of time from the other.`);
				await wait(9);
				say(`After the reversal the same laws carry the gas back. The decrease of ${tex`H`} is not a consequence of the dynamics alone: it also needs the initial state to be free of the delicate correlations that the reversed state has.`);
				await wait(12);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>The spheres obey the simplest mechanics there is: free flight and elastic collisions. That dynamics is reversible. Yet the gas visibly forgets how it started. Whatever the initial velocities, their distribution approaches the Maxwell–Boltzmann law, and the quantity ${tex`H`} decreases.</p>
			<p>Boltzmann's equation describes this for the density ${tex`f(t, x, v)`} of particles at position ${tex`x`} with velocity ${tex`v`}:</p>
			<p>${tex`\partial_t f + v\cdot\nabla_x f = Q(f, f),`}</p>
			<p>where the collision term ${tex`Q`} assumes that two particles about to collide are statistically independent. That assumption, molecular chaos, is where the direction of time enters. Loschmidt objected in 1876 that reversing all velocities would make ${tex`H`} increase, and the reversal button performs his experiment. With a perturbation at the level of rounding error the return already fails: the reversed state is special in a way that no approximate copy of it is.</p>`],
		['From particles to the equation', `
			<p>Whether Boltzmann's equation actually follows from Newton's laws is part of Hilbert's sixth problem. The right limit is the <b>Boltzmann–Grad limit</b>: ${tex`N \to \infty`} particles of radius ${tex`r \to 0`} with ${tex`Nr^2`} fixed, so that the mean free path stays constant while the gas becomes infinitely dilute. Lanford proved in 1975 that in this limit the particle system follows the Boltzmann equation, but only for a fraction of the time between two collisions.</p>
			<p>Deng, Hani and Ma extended this in 2024 to as long as the Boltzmann solution exists, and in 2025 went on to derive the equations of fluid mechanics from it. Yu Deng received a Fields Medal in 2026.</p>`],
	],
	connections: [
		['Fields Medals 2026', `${timeline('fields', 'The timeline entry')} lists the four medals; ${lab('kakeya')} illustrates another of them.`],
		['Fluids', `The fluid equations at the end of this chain are those of ${lab('vortex')}, where the smooth-flow question is the Navier–Stokes problem.`],
		['Area-preserving dynamics', `${lab('symplectic', 'The standard map')} is the smallest example of reversible, volume-preserving dynamics that mixes.`],
	],
};
