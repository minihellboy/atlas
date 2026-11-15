import { tex } from '../../tex';
import { C, deep, lab, type LabPage } from '../content';

export const page: LabPage = {
	lede: `${tex`\zeta(s) = \sum_{n \ge 1} n^{-s}`}, continued to the whole plane; height ${tex`\log|\zeta|`}, colour ${tex`\arg\zeta`}, over ${tex`-1 \le \operatorname{Re} s \le 2`}`,
	tag: `<b>The critical strip</b>: every zero is a pit where all colours meet`,
	legend: [
		[C.grey, `The <b>surface</b> is ${tex`\log|\zeta(s)|`}. Its colour is the phase of ${tex`\zeta(s)`}, so around a zero the hues run once through the whole wheel.`],
		[C.white, `White dots are the <b>zeros</b> on the line ${tex`\operatorname{Re} s = \tfrac12`}, located by sign changes of Hardy's function.`],
		[C.gold, `The curve along the critical line is <b>Hardy's</b> ${tex`Z(t)`}: real-valued, with ${tex`|Z(t)| = |\zeta(\tfrac12 + it)|`}. It crosses zero exactly at those zeros.`],
		[C.grey, `The spike at ${tex`s = 1`} is the pole, the only singularity. It encodes the divergence of the harmonic series.`],
		[C.grey, `Translucent <b>walls</b> mark a zero-free region: all nontrivial zeros lie between them.`],
	],
	controls: `<b>Im s range T</b> sets how far up the strip the picture goes. <b>Hardy Z(t)</b> draws the real function on the critical line. In <b>Zero-free regions</b>, switch between the classical strip ${tex`0 < \operatorname{Re} s < 1`} and the two narrower bands claimed in 2026; <b>animate narrowing</b> moves between them.`,
	tries: [
		{
			title: 'Zeros as sign changes',
			text: 'On the critical line zeta can be made real. Its zeros are then ordinary sign changes, which a computer can certify.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('show zeros', true);
				scene.set('Hardy Z(t)', true);
				say(`${tex`Z(t) = e^{i\vartheta(t)}\zeta(\tfrac12 + it)`} is real for real ${tex`t`}, because of the functional equation. Each time the curve crosses its axis there is a zero exactly on the critical line: the first at ${tex`t \approx 14.13`}.`);
				await wait(12);
			},
		},
		{
			title: 'Squeeze the strip',
			text: 'The Riemann hypothesis says every zero is on the middle line. Proven regions are far wider; watch the 2026 claims narrow them.',
			async run(stage, { say, wait }) {
				const scene = await stage.lab();
				scene.set('0 < Re < 1 (proven)', true);
				say(`Classically, all nontrivial zeros lie in ${tex`0 < \operatorname{Re} s < 1`}, and nothing better was known in the sense of a fixed strip: the proven zero-free regions thin out to nothing as ${tex`\operatorname{Im} s`} grows.`);
				await wait(8);
				scene.set('animate narrowing', true);
				say(`A <b>quasi-Riemann hypothesis</b> is a strip ${tex`a \le \operatorname{Re} s \le 1 - a`} with fixed ${tex`a > 0`}. The 2026 claims are ${tex`a = \tfrac1{12}`} and ${tex`a = \tfrac18`}. The zeros come in mirror pairs about the centre line, so the walls move in together.`);
				await wait(14);
				scene.set('animate narrowing', false);
			},
		},
	],
	notes: [
		['What you are looking at', `
			<p>For ${tex`\operatorname{Re} s > 1`} the series ${tex`\sum n^{-s}`} converges and equals Euler's product ${tex`\prod_p (1 - p^{-s})^{-1}`} over the primes, which is how ${tex`\zeta`} knows about them. Riemann continued the function to the whole plane, with a single pole at ${tex`s = 1`}, and found the functional equation relating ${tex`\zeta(s)`} to ${tex`\zeta(1 - s)`}. Together with ${tex`\zeta(\bar s) = \overline{\zeta(s)}`} it makes the zeros in the strip symmetric about the line ${tex`\operatorname{Re} s = \tfrac12`}.</p>
			<p>The picture is a <b>domain colouring</b>. A zero of a holomorphic function is a point where ${tex`\log|f| \to -\infty`} and around which the phase winds once, so it shows as a pit with a full colour wheel around it. Counting the windings of the phase around a rectangle counts the zeros inside: the argument principle.</p>`],
		['Why the position of the zeros matters', `
			<p>The explicit formula writes the count of primes up to ${tex`x`} as a main term minus a sum of oscillations ${tex`x^{\rho}`}, one for each zero ${tex`\rho`}. A zero with real part ${tex`\beta`} contributes an error of size ${tex`x^{\beta}`}. So the prime number theorem is the statement that no zero has real part 1; the Riemann hypothesis, all real parts ${tex`\tfrac12`}, is the best possible error ${tex`\sqrt x`}; and a zero-free strip ${tex`\operatorname{Re} s > 1 - a`} gives an error ${tex`x^{1-a}`}.</p>
			<p>Two different questions are on the timeline. One is a <b>zero-free strip</b>, the subject of ${deep('quasirh', 'the quasi-RH deep dive')}. The other is the <b>proportion of zeros on the line</b>: Hardy showed in 1914 that infinitely many are, Selberg a positive proportion, Levinson more than a third; the 2026 result raises the proven share from about 41.6% to 67.25%.</p>`],
	],
	connections: [
		['The proofs', `${deep('quasirh', 'The quasi-Riemann hypothesis')} follows the two 2026 arguments and the scope of their Lean statements.`],
		['Primes', `${deep('primegaps', 'Large gaps between primes')} sieves for stretches without primes; ${deep('elliptic', 'the rank 31 page')} uses the zeta functions of curves.`],
		['Landscapes of analytic functions', `${lab('sendov')} and ${lab('crouzeix')} draw ${tex`\log|p|`} and ${tex`|p|`} for polynomials in the same way.`],
	],
};
