import { tex } from '../../tex';
import { histogramFigure } from '../figures/sendov';
import { C, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `if all roots of ${tex`p`} lie in the closed unit disc, then within distance 1 of each root there is a root of ${tex`p'`}`,
	tag: `<b>The unit disc</b> with the roots of ${tex`p`} and ${tex`p'`}; below it the landscape ${tex`\log|p(z)|`}`,
	legend: [
		[C.grey, `<b>Roots</b> of ${tex`p`}. Drag them; they are kept inside the unit disc.`],
		[C.grey, `<b>Critical points</b>, the roots of ${tex`p'`}.`],
		[C.red, `A <b>link</b> from each root to its nearest critical point, coloured by length: teal near 0, yellow near 0.7, red at 1.`],
		[C.grey, `The <b>convex hull</b> of the roots. By the Gauss–Lucas theorem every critical point lies inside it.`],
		[C.grey, `Below: the surface ${tex`\log|p(z)|`}, coloured by the phase of ${tex`p`}. Roots are pits; critical points are its saddles.`],
	],
	controls: `<b>degree n</b> and <b>preset</b> choose the polynomial; <b>wander</b> lets the roots drift. <b>try to break it</b> starts a simulated-annealing search for roots that push some root as far as possible from every critical point.`,
	tries: [
		{
			title: 'The extremal case',
			text: 'For zⁿ − 1 every root is at distance exactly 1 from the only critical point. The bound cannot be improved.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('wander', false);
				scene.set('preset', 'roots of unity');
				say(`${tex`p(z) = z^n - 1`}: the roots are the ${tex`n`}-th roots of unity, and ${tex`p'(z) = n z^{n-1}`} vanishes only at 0. Every link has length exactly 1.`);
				await wait(9);
			},
		},
		{
			title: 'Try to break it',
			text: 'A search moves the roots to maximise the largest root-to-critical-point distance. It ends near 1, from below.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('wander', false);
				scene.set('preset', 'random');
				await wait(1.5);
				scene.press('try to break it (anneal) / stop');
				say(`The search accepts uphill moves always and downhill moves sometimes. Watch the red link: the worst root's distance to its nearest critical point.`);
				await wait(14);
				say(`The best configurations it finds push a root to the boundary and spread the others, approaching 1. None exceeds it.`);
			},
		},
		{
			title: 'Critical points are saddles',
			text: 'In the landscape of log|p| the roots are bottomless pits, and between any two pits there must be a pass.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('preset', 'two clusters');
				scene.set('show landscape', true);
				scene.set('contours', true);
				say(`${tex`\log|p|`} is harmonic away from the roots, so it has no peaks or basins other than the pits. Its only other flat points are saddles, and those are exactly the critical points.`);
				await wait(10);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>Between two real roots of a polynomial there is a root of its derivative: Rolle's theorem. In the complex plane the corresponding statement is the <b>Gauss–Lucas theorem</b>: the roots of ${tex`p'`} lie in the convex hull of the roots of ${tex`p`}. Gauss's picture explains it. Since</p>
			<p>${tex`\frac{p'(z)}{p(z)} = \sum_j \frac{1}{z - r_j},`}</p>
			<p>a critical point is a place where the forces from equal charges at the roots, falling off like ${tex`1/\text{distance}`}, cancel. Outside the hull all the forces push the same way and cannot cancel.</p>
			<p>Gauss–Lucas says where the critical points are as a group. Sendov's conjecture (1958) asks for one near <i>each</i> root: if the roots all lie in the unit disc, every root has a critical point within distance 1.</p>`],
		['Why it was hard', `
			<p>The statement is sharp, by ${tex`z^n - 1`}, and the difficult roots are those near the boundary of the disc; for a root at the centre it is immediate. It was known for degree at most 8 (Brown and Xiang, 1999), for roots on the unit circle, and, since 2020, for all sufficiently high degrees (Tao), which left an enormous but finite range of degrees.</p>
			<p>The 2026 proof covers every degree ${tex`n \ge 2`} and was formalized in Lean. The timeline entry below has the details and who checked it.</p>`],
	],
	figuresLead: `A statistical look at the statement: how close do polynomials come to the bound?`,
	figures: [
		['fig-histogram', histogramFigure],
	],
	connections: [
		['Polynomials and matrices', `${lab('crouzeix')} bounds a polynomial of a matrix by its values on a convex set.`],
		['Harmonic landscapes', `The surface is the same kind of picture as the ${lab('zeta')}: height ${tex`\log|f|`}, colour the phase, zeros as pits.`],
		['Electrostatics', `The force picture is two-dimensional electrostatics. In three dimensions the corresponding fields are the subject of ${lab('forms3d')}.`],
	],
};
