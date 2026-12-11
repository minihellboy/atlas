import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { thumb } from '../../timeline/thumbs/boltzmann';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { chainFigure } from './figures/chain';
import { dsmcFigure } from './figures/dsmc';
import { lanfordFigure } from './figures/lanford';
import { levelsFigure } from './figures/levels';
import { recollFigure } from './figures/recoll';
import { scalingFigure } from './figures/scaling';
import { shearFigure } from './figures/shear';
import { stressFigure } from './figures/stress';
import { treeFigure } from './figures/tree';
import '../deep.css';
import './hilbert6.css';

// Foundations deep dive: from Newton's laws for hard spheres to Boltzmann's
// equation (the Boltzmann–Grad limit; Lanford's short-time theorem; the
// long-time theorem of Deng, Hani and Ma) and from Boltzmann's equation to the
// fluid equations (Hilbert and Chapman–Enskog expansions). Every figure runs
// an exact event-driven hard-disk simulation, a direct simulation of
// Boltzmann's equation, or an exact computation, in a worker where it is heavy.

const BASE = import.meta.env.BASE_URL;
mountNav('deep', 'hilbert6');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const DHM24 = 'https://arxiv.org/abs/2408.07818v3';
const DHM25 = 'https://arxiv.org/abs/2503.01800v1';
const GSRT = 'https://arxiv.org/abs/1208.5753v2';
const HUA = 'https://arxiv.org/abs/2609.29566v2';
const DJW = 'https://arxiv.org/abs/2611.20208v1';
const BC = 'https://arxiv.org/abs/2609.38061v1';
const GAO = 'https://arxiv.org/abs/2504.06297v1';
const BGSS = 'https://arxiv.org/abs/2201.04514v1';
const MS = 'https://arxiv.org/abs/cond-mat/0002398v1';

const SECTIONS: Sections = [
	['three', 'Three descriptions of one gas'],
	['scaling', 'The Boltzmann–Grad limit'],
	['boltzmann', 'Boltzmann’s equation'],
	['trees', 'Collision histories'],
	['recollisions', 'Recollisions'],
	['lanford', 'Lanford’s theorem and its time limit'],
	['dhm', 'For as long as the solution exists'],
	['fluids', 'From Boltzmann to fluids'],
	['chain', 'The chain of theorems'],
	['open', 'What is not covered'],
	['sources', 'Sources and checks'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow">Foundations · Physics &amp; PDE · Deep dive</p>
			<h1>From Newton to Navier–Stokes</h1>
			<p class="dek">A gas is a very large number of molecules obeying Newton’s laws. It is also, to an excellent approximation, a density in position and velocity obeying Boltzmann’s equation, and, on larger scales, a fluid obeying the Euler or Navier–Stokes equations. Hilbert asked in 1900 for the limits that connect these descriptions. For hard spheres, Lanford proved the first link in 1975 for a short time, and Deng, Hani and Ma proved it in 2024 for as long as the Boltzmann solution exists, then joined it to the fluid equations. This page runs the particles, the Boltzmann equation and the fluid side by side, and shows where each proof needs its estimates.</p>
			<dl class="facts">
				<dt>Newton</dt><dd>${tex`N`} hard spheres of diameter ${tex`\varepsilon`}, moving freely between elastic collisions; reversible in time</dd>
				<dt>Boltzmann</dt><dd>${tex`\partial_t f + v\cdot\nabla_x f = \alpha\, Q(f,f)`} for the one-particle density, in the limit ${tex`\varepsilon\to0`} with ${tex`\alpha = N\varepsilon^{d-1}`} fixed; ${tex`H = \int f\log f`} decreases</dd>
				<dt>Fluids</dt><dd>compressible Euler and incompressible Navier–Stokes–Fourier, as ${tex`\alpha\to\infty`}</dd>
				<dt>Status</dt><dd>${ladderHtml(undefined)} Lanford 1975 (short times); Deng–Hani–Ma, arXiv 2024 and 2025 (long times, and the fluid equations in an iterated limit). Every number in the figures is computed in the page or in <code>npm run test:hilbert6</code></dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="three">
				<h2><small>1</small>Three descriptions of one gas</h2>
				<p class="lead">A gas can be described at three levels of detail, and each level has its own equation.</p>
				<p><b>Particles.</b> ${tex`N`} identical spheres of diameter ${tex`\varepsilon`} move in straight lines. When two touch, with unit vector ${tex`\omega = (x_i - x_j)/\varepsilon`} between their centres, they exchange the component of their relative velocity along ${tex`\omega`}:</p>
				${texBlock`v_i' = v_i - \big((v_i - v_j)\cdot\omega\big)\,\omega, \qquad v_j' = v_j + \big((v_i - v_j)\cdot\omega\big)\,\omega.`}
				<p>This conserves momentum and kinetic energy, and the dynamics is reversible: reverse every velocity and the system retraces its past. The state is a point in a space of dimension ${tex`2dN`}.</p>
				<p><b>The kinetic level.</b> Forget which particle is which and record only the density ${tex`f(t, x, v)`} of particles at position ${tex`x`} with velocity ${tex`v`}. Boltzmann’s equation (Section 3) is a closed equation for ${tex`f`}, and it is not reversible.</p>
				<p><b>The fluid level.</b> Forget the velocity distribution too and keep its first moments: the density ${tex`\rho = \int f\,dv`}, the mean velocity ${tex`\rho u = \int v f\,dv`} and the temperature ${tex`d\rho T = \int |v-u|^2 f\,dv`}. These satisfy the compressible Euler equations, or the Navier–Stokes equations with their viscous and heat-conducting corrections.</p>
				<p>In the follow-up article to his 1900 address, Hilbert described this as a task for mathematics. As quoted by Deng, Hani and Ma: “Boltzmann’s work on the principles of mechanics suggests the problem of developing mathematically the limiting processes, there merely indicated, which lead from the atomistic view to the laws of motion of continua.” Figure 1 shows the three levels computed from a single simulation. The simulation is exact up to rounding: it does not step time, but computes when the next pair of disks will touch, moves everything to that moment and applies the collision law. The <a href="${BASE}lab/boltzmann/">Boltzmann gas lab</a> runs the same kind of dynamics with spheres in three dimensions.</p>
				<div id="fig-levels"></div>
				<p>The figures use disks in the plane because a laptop can run ${tex`10^4`} of them at thousands of collisions per frame. The theorems below cover this case: Deng, Hani and Ma’s first theorem holds in every dimension ${tex`d \ge 2`} and their second in ${tex`d = 2`} and ${tex`3`}. In two dimensions “diameter” and “cross-section” are lengths rather than areas, and the formulas below are written for ${tex`d = 2`} with the general case alongside.</p>
			</section>

			<section id="scaling">
				<h2><small>2</small>The Boltzmann–Grad limit</h2>
				<p class="lead">For Boltzmann’s equation to describe a gas of spheres, collisions must happen at a fixed rate while the spheres themselves occupy a vanishing fraction of space.</p>
				<p>A disk moving at speed ${tex`|g|`} relative to another meets it if their centres come within ${tex`\varepsilon`}, so it sweeps out a strip of width ${tex`2\varepsilon`} and area ${tex`2\varepsilon|g|`} per unit time. With ${tex`n`} disks per unit area the collision rate of one disk is</p>
				${texBlock`\nu = 2\,n\,\varepsilon\,\langle|g|\rangle = 2\,n\,\varepsilon\sqrt{\pi T}, \qquad \lambda = \frac{\langle|v|\rangle}{\nu} = \frac{1}{2\sqrt2\,n\varepsilon},`}
				<p>using the averages ${tex`\langle|g|\rangle = \sqrt{\pi T}`} and ${tex`\langle|v|\rangle = \sqrt{\pi T/2}`} for a planar Maxwellian at temperature ${tex`T`} (unit mass, Boltzmann’s constant 1). In ${tex`d`} dimensions the strip becomes a cylinder of cross-section ${tex`c_{d-1}\varepsilon^{d-1}`}, where ${tex`c_{d-1}`} is the volume of the unit ball in ${tex`\R^{d-1}`}, and ${tex`\lambda = 1/(\sqrt2\,c_{d-1}\, n\,\varepsilon^{d-1})`}.</p>
				<p>In a box of fixed size, ${tex`n`} is proportional to ${tex`N`}, so the mean free path stays fixed when ${tex`N\varepsilon^{d-1}`} does. Grad identified this as the scaling for Boltzmann’s equation: ${tex`N\to\infty`}, ${tex`\varepsilon\to0`}, ${tex`\alpha = N\varepsilon^{d-1}`} fixed. The volume fraction occupied by the spheres is of order ${tex`N\varepsilon^d = \alpha\varepsilon`}, which tends to zero. Each sphere collides about once per unit time, yet the gas becomes ever more dilute. Deng, Hani and Ma call ${tex`\alpha`} the collision rate; its inverse is the Knudsen number, the mean free path measured in units of the box.</p>
				<div id="fig-scaling"></div>
				<p>At small ${tex`N`} the disks collide more often than Boltzmann predicts. Each disk occupies room that the others cannot, and the pair density at contact is larger than the product of the one-particle densities by a factor ${tex`\chi(\varphi)`}. Enskog’s theory of dense gases (1922) puts this factor into the collision rate. The curve in Figure 2 takes ${tex`\chi`} from Henderson’s equation of state for hard disks, and the measurements follow it. In the limit ${tex`\chi \to 1`}. The theorems on this page are all statements about that limit; the Enskog correction, which matters for dense gases and liquids, lies outside them (Section 10).</p>
			</section>

			<section id="boltzmann">
				<h2><small>3</small>Boltzmann’s equation</h2>
				<p class="lead">Boltzmann’s equation counts collisions as if the two particles about to collide were independent of each other.</p>
				<p>In the normalisation of Deng, Hani and Ma,</p>
				${texBlock`(\partial_t + v\cdot\nabla_x)\, f = \alpha \int_{\R^d}\!\int_{S^{d-1}} \big[(v - v_1)\cdot\omega\big]_+ \big(f' f_1' - f f_1\big)\, d\omega\, dv_1,`}
				<p>where ${tex`f = f(t, x, v)`}, ${tex`f_1 = f(t, x, v_1)`}, and the primes denote the same function at the post-collisional velocities ${tex`v' = v - ((v - v_1)\cdot\omega)\,\omega`} and ${tex`v_1' = v_1 + ((v - v_1)\cdot\omega)\,\omega`}. The negative term removes particles of velocity ${tex`v`} at the rate they meet partners of velocity ${tex`v_1`}; the positive term adds those produced by collisions that end with velocity ${tex`v`}. The factor ${tex`[(v-v_1)\cdot\omega]_+`} is the flux of partners through the collision cylinder, as in the derivation of ${tex`\nu`} above.</p>
				<p>The assumption is in the product ${tex`f f_1`}: the density of pairs about to collide at ${tex`x`} is taken to be the product of the one-particle densities. This is the <i>Stosszahlansatz</i>, the assumption on the number of collisions, now usually called molecular chaos. Pairs that have just collided are correlated, since each velocity has been determined by the other, so the assumption is applied only to incoming pairs. That choice distinguishes the past from the future. From it Boltzmann derived the H-theorem: ${tex`H(t) = \iint f\log f\,dx\,dv`} never increases, and it is constant only when ${tex`f`} is a local Maxwellian,</p>
				${texBlock`M(x, v) = \frac{\rho(x)}{(2\pi T(x))^{d/2}}\exp\!\Big(-\frac{|v - u(x)|^2}{2T(x)}\Big).`}
				<p>Loschmidt objected in 1876 that the particle dynamics is reversible: reverse the velocities and ${tex`H`} must increase again. The <a href="${BASE}lab/boltzmann/">lab</a> performs this experiment. The answer that the theorems give is statistical. They concern random initial configurations, chosen independently up to the exclusion of overlaps, and they assert that the Boltzmann description holds with probability tending to one in the limit. The reversed state of an evolved gas is not of this kind: it carries correlations, built by the collisions, that are invisible to ${tex`f`} but steer the gas back to its start.</p>
				<p>Figure 3 compares the particles with a direct simulation of Boltzmann’s equation from the same initial velocities. Bird’s method (1963) represents ${tex`f`} by a sample of velocities and, in each small time step, chooses random pairs and collides them with probability proportional to ${tex`|v - v_1|`}, with a uniformly random impact parameter. Positions play no role; pairs are independent by construction, which is the Stosszahlansatz built into the algorithm. Wagner (1992) gave a convergence proof for the method.</p>
				<div id="fig-dsmc"></div>
				<p>The two simulations agree to within sampling noise in every statistic shown: the speed distribution relaxes to the Maxwell law in a few collisions per disk, the fourth moment ratio reaches 2, and ${tex`H`} decreases to the value of the same estimator on Gaussian samples. The particles know nothing of probabilities or independence; they follow Newton’s laws. That their velocity statistics nevertheless obey an irreversible equation is the phenomenon the theorems explain. (Counting time in collisions per disk removes the small Enskog factor ${tex`\chi`} of Section 2, which speeds up gain and loss equally in a homogeneous gas.)</p>
			</section>

			<section id="trees">
				<h2><small>4</small>Collision histories</h2>
				<p class="lead">The rigorous derivations follow the history of a few particles backwards in time and count the other particles that could have influenced them.</p>
				<p>Let ${tex`f_s(t, x_1, v_1, \dots, x_s, v_s)`} be the joint density of ${tex`s`} particles, the ${tex`s`}-particle marginal. Its rate of change has a transport part and a part from collisions of one of the ${tex`s`} particles with any other, which involves ${tex`f_{s+1}`}. This is the BBGKY hierarchy:</p>
				${texBlock`\partial_t f_s + \sum_{i=1}^{s} v_i\cdot\nabla_{x_i} f_s = \alpha\, C_{s,s+1} f_{s+1}, \qquad s = 1, 2, \dots,`}
				<p>where the transport is understood with the collision law between the ${tex`s`} particles, and ${tex`C_{s,s+1}`} integrates over the position and velocity of an extra particle touching one of the first ${tex`s`}, with a gain part and a loss part as in Boltzmann’s equation. Writing ${tex`S_s(t)`} for the hard-sphere flow of ${tex`s`} particles and iterating Duhamel’s formula expresses ${tex`f_s(t)`} through the initial data (Gallagher, Saint-Raymond and Texier, formula (6.2.1)):</p>
				${texBlock`f_s(t) = \sum_{k\ge0} \alpha^k \!\!\int\limits_{t > t_1 > \dots > t_k > 0}\!\!\! S_s(t - t_1)\, C_{s,s+1}\, S_{s+1}(t_1 - t_2) \cdots C_{s+k-1,s+k}\, S_{s+k}(t_k)\, f_{s+k}(0)\; dt_k \cdots dt_1.`}
				<p>Each term has a picture. Start with ${tex`s`} particles at time ${tex`t`} and run them backwards. At time ${tex`t_1`} a new particle is adjoined, touching one of them, either just before or just after a collision; run all ${tex`s+1`} backwards to ${tex`t_2`}, adjoin another, and so on. Lanford called these pseudo-trajectories. The Boltzmann equation has the same expansion with one difference: between adjunctions its particles move freely, and the only collisions are the ones at which a particle is adjoined. Its pictures are trees.</p>
				<p>Figure 4 draws the history of a real disk in a real simulation rather than a term of the series: every disk that touched it, every disk that touched one of those, and so on back to a time ${tex`W`} before. Its diagram, with one vertical line per disk and one atom per collision, is the structure that Deng, Hani and Ma call a molecule.</p>
				<div id="fig-tree"></div>
			</section>

			<section id="recollisions">
				<h2><small>5</small>Recollisions</h2>
				<p class="lead">The particle dynamics and Boltzmann’s equation differ by the histories in which two particles already connected by earlier collisions meet again.</p>
				<p>In a tree, each collision brings in a particle that has not yet been involved, whose state is independent of the others if the initial data were. A recollision, a collision between two particles already in the history, is a collision between correlated particles, and Boltzmann’s equation does not include it. In the molecule a recollision closes a cycle, so the number of recollisions is the circuit rank of the graph, ${tex`\rho = \#\text{bonds} - \#\text{atoms} + \#\text{components}`}, where the atoms are the collisions and the bonds are the pieces of particle paths between consecutive collisions, which is how Deng and coauthors define it (Definitions 3.1 and 3.13 of ${ext(DHM24, 'arXiv:2408.07818')}). Figure 4 checks that the red atoms counted along the way equal the circuit rank computed from the graph.</p>
				<p>For two particles of the history to meet again, their paths must pass within ${tex`\varepsilon`} of each other. With the number of particles in the history held fixed, the set of initial configurations that do this has measure tending to zero with ${tex`\varepsilon`}. Figure 5 measures how fast in the simulation.</p>
				<div id="fig-recoll"></div>
				<p>The two panels contain the whole difficulty. At a fixed time recollisions disappear in the limit, which is the reason Boltzmann’s equation is correct. But the number of particles in a history grows exponentially with its length, and a proof that sums over histories must also control the histories with recollisions, whose number grows with the number of particles. On the torus there is a further phenomenon: two particles can collide, travel round the box and collide again with nothing in between. Deng, Hani and Ma treat this in their 2025 paper; it requires ${tex`v - v'`} to be nearly parallel to an integer vector. The readout of Figure 4 counts pairs that meet twice in a history.</p>
			</section>

			<section id="lanford">
				<h2><small>6</small>Lanford’s theorem and its time limit</h2>
				<p class="lead">Lanford proved in 1975 that the series for the particles converges to the series for Boltzmann’s equation, for a time equal to a fraction of the mean free time.</p>
				<p>In the form proved in full by Gallagher, Saint-Raymond and Texier (${ext(GSRT, 'arXiv:1208.5753')}): take ${tex`N`} hard spheres in ${tex`\R^d`}, ${tex`d\ge2`}, with initial density ${tex`f_0^{\otimes N}`} restricted to non-overlapping configurations, where ${tex`f_0`} has Gaussian decay in ${tex`v`}. In the Boltzmann–Grad limit, the marginals ${tex`f_s(t)`} converge, in the sense of observables, to ${tex`f(t)^{\otimes s}`}, where ${tex`f`} solves Boltzmann’s equation, for ${tex`t`} up to a time ${tex`T_L > 0`} that depends on the initial bounds. The abstract describes ${tex`T_L`} as “a fraction of the average time of first collision”. Chaos is propagated: particles that were independent at time ${tex`0`} remain independent, in the limit, at time ${tex`t`}.</p>
				<p>The proof shows that the terms of the two series have the same limit, the difference being the pseudo-trajectories with recollisions or overlaps, and that both series converge absolutely and uniformly in ${tex`\varepsilon`}. The second part is where the time limit comes from. The ${tex`k`}-th term contains ${tex`k`} collision operators, each bounded by a rate times the number of particles present, and the time integrals over ${tex`t > t_1 > \dots > t_k > 0`} supply ${tex`t^k/k!`}. Multiplying out, the ${tex`k`}-th term is bounded by ${tex`\binom{s+k-1}{k}(Ct)^k`}, and the sum converges only for ${tex`t < 1/C`}.</p>
				<div id="fig-lanford"></div>
				<p>The figure isolates the mechanism in a model where every particle collides at the same rate. The series of bounds diverges at half a mean free time, while the probabilities of the trees it bounds sum to one at every time. The divergence is a property of estimating each term separately and in absolute value: the gain and loss parts of each collision operator have opposite signs, and the bound counts both. Gallagher, Saint-Raymond and Texier point out (their Section 15.1) that the restriction on the time comes from these a priori estimates rather than from the term-by-term convergence. For hard spheres the rate grows with speed, which makes the constants worse; their Remark 5.1.5 gives an explicit lower bound for the time of validity in terms of the initial bounds.</p>
				<p>Restarting the argument at ${tex`T_L`} is not possible. At ${tex`T_L`} the conclusion is convergence of marginals in a weak sense, not the uniform bounds on the ${tex`N`}-particle density that the argument needs at its start. Illner and Pulvirenti (1986, 1989) obtained a global result in a different regime, a rare cloud of particles expanding into vacuum, where few collisions happen at all. Until 2024, as Deng, Hani and Ma summarise the literature, every result was restricted to short times, near-vacuum data or a linearised setting.</p>
			</section>

			<section id="dhm">
				<h2><small>7</small>For as long as the solution exists</h2>
				<p class="lead">In 2024 Deng, Hani and Ma proved the Boltzmann–Grad limit for hard spheres on any time interval on which the Boltzmann solution exists and is well behaved.</p>
				<div class="aside"><b>Theorem 1 of ${ext(DHM24, 'arXiv:2408.07818v3')}</b> (paraphrased). Fix ${tex`d \ge 2`} and ${tex`\beta > 0`}. Let ${tex`f`} solve Boltzmann’s equation on ${tex`\R^d`} on ${tex`[0, t_{\mathrm{fin}}]`} with ${tex`\|e^{2\beta|v|^2} f(t)\|_{L^\infty} \le A`}, from initial data ${tex`f_0`} that, together with ${tex`\nabla_x f_0`}, is bounded in a weighted norm by ${tex`B_0`}. Take hard spheres of diameter ${tex`\varepsilon`} with random initial data from the grand canonical ensemble built on ${tex`f_0`}, in the Boltzmann–Grad scaling. If ${tex`\varepsilon`} is small enough, depending on ${tex`(d, t_{\mathrm{fin}}, \beta, A, B_0)`}, then uniformly in ${tex`t\in[0,t_{\mathrm{fin}}]`} and ${tex`s \le |\log\varepsilon|`},
				${texBlock`\big\| f_s(t) - f(t)^{\otimes s}\,\mathbf 1_{\mathcal D_s} \big\|_{L^1} \le \varepsilon^{\theta},`}
				where ${tex`\mathcal D_s`} is the set of non-overlapping configurations and ${tex`\theta > 0`} depends only on ${tex`d`}.</div>
				<p>The time ${tex`t_{\mathrm{fin}}`} is arbitrary. If the Boltzmann solution becomes singular at ${tex`t_{\mathrm{sing}}`}, any ${tex`t_{\mathrm{fin}} < t_{\mathrm{sing}}`} is allowed; if it exists and stays bounded forever, the proof allows ${tex`t_{\mathrm{fin}}`} to grow like ${tex`\log|\log\varepsilon|`} (their Remark 1.5). The grand canonical ensemble, in which the number of particles is random, simplifies the algebra of cumulants; they state that the result also holds for a fixed number of particles, with a longer proof. In their 2025 paper (${ext(DHM25, 'arXiv:2503.01800')}, Theorem 1) the same conclusion is proved on the torus ${tex`\mathbb T^d`}, ${tex`d = 2, 3`}, and there ${tex`\alpha`}, ${tex`A`} and ${tex`t_{\mathrm{fin}}`} may grow with ${tex`N`} provided ${tex`\max(1,\alpha)\max(1,A)\max(1,t_{\mathrm{fin}}) \ll (\log|\log\varepsilon|)^{1/2}`}.</p>
				<h3>The method, as far as this page has read it</h3>
				<p>The following summarises Sections 1.3 and 2 of the 2024 paper and the parts of the later sections that the summary points to; the 192-page argument itself is not reproduced or checked here.</p>
				<p><b>Time layers.</b> Both Duhamel series are bounded like ${tex`\sum C^n t^n`} and converge only for short times (their Section 1.3.1). So the interval ${tex`[0, t_{\mathrm{fin}}]`} is divided into layers of a short length ${tex`\tau`} (in this section ${tex`\tau`} is the layer length, as in the paper, not the mean free time of the figures), on each of which the Boltzmann side converges when expanded from the start of the layer.</p>
				<p><b>Cumulants.</b> At the start of a later layer the particles are no longer independent. The departure from independence is recorded by cumulants ${tex`E_H`}, one for each set ${tex`H`} of particles, defined by ${tex`f_s = \prod_j f^A + \sum_{H} \big(\prod_{j\notin H} f^A\big) E_H`}. The goal is ${tex`\|E_H(\ell\tau)\|_{L^1} \le \varepsilon^{c|H|}`} at every layer ${tex`\ell`}.</p>
				<p><b>No induction in a norm.</b> They explain why such a bound cannot be propagated from one layer to the next by any estimate in a norm that is unchanged when velocities are reversed (Section 1.3.3). If it could, one could also run the particles backwards from ${tex`\tau`} to ${tex`0`} and conclude that ${tex`f_s(0)`} is close to ${tex`f(2\tau)^{\otimes s}`}, which is false. The reversibility of the dynamics forbids it; Loschmidt’s objection reappears as an obstruction to a proof technique.</p>
				<p><b>Partial expansion and molecules.</b> Instead, the product part ${tex`f^A`} at the start of each layer is never expanded further back; it is compared directly with the Boltzmann solution. Only the cumulants are expanded, back through earlier layers to time ${tex`0`}. The resulting terms are indexed by molecules, as in Figure 4, with layers as in its layer control. The cumulant bound follows from two estimates: the number of molecules with ${tex`\rho`} recollisions is at most ${tex`C^{|M|}|\log\varepsilon|^{C\rho}`}, a graph-counting fact for graphs of degree at most 4; and the contribution of each is at most ${tex`\tau^{|M|}\varepsilon^{\upsilon\rho}`}. Each recollision costs a power of ${tex`|\log\varepsilon|`} in the count and gains a power of ${tex`\varepsilon`} in size.</p>
				<p><b>Truncation.</b> To keep molecules of size ${tex`|\log\varepsilon|^{O(1)}`}, the proof uses a truncated dynamics in which, within each layer, a collision that would make a cluster larger than ${tex`\Lambda = |\log\varepsilon|^{O(1)}`} particles or give it more than ${tex`\Gamma = O(1)`} recollisions is switched off, the particles passing through each other. The difference from the true dynamics is estimated separately.</p>
				<p><b>Cutting.</b> The gain ${tex`\varepsilon^{\upsilon\rho}`} is the hard part. The integral attached to a molecule is computed by integrating out one piece at a time, ${tex`I_M = I_{M_1}\circ I_{M_2}`}, down to elementary pieces with one or two atoms. A single collision gains nothing; a collision followed by a recollision gains ${tex`\varepsilon^{\upsilon}`}; some pieces lose. The core of the paper is an algorithm, cutting layer by layer, that always finds enough of the gaining pieces. A 2026 preprint of Bruned and Clarisse (${ext(BC, 'arXiv:2609.38061')}) shows that the molecule-reduction algorithm is a graph traversal of Kruskal type that builds a spanning tree.</p>
				<p>On the torus the 2025 paper meets two new problems: pairs can collide twice in a row, and the Burago–Ferleger–Kononenko bound on the number of collisions among a fixed number of hard spheres, used in ${tex`\R^d`}, is no longer available. Both lead to new kinds of elementary molecules.</p>
			</section>

			<section id="fluids">
				<h2><small>8</small>From Boltzmann to fluids</h2>
				<p class="lead">When collisions are very frequent, Boltzmann’s equation forces ${tex`f`} to be close to a local Maxwellian, and the fluid equations are the conditions for it to stay close.</p>
				<p>Put ${tex`\alpha = 1/\delta`} with ${tex`\delta`} small. Hilbert (1912) expanded ${tex`f = F_0 + \delta F_1 + \delta^2 F_2 + \cdots`}. At order ${tex`\delta^{-1}`}, ${tex`Q(F_0, F_0) = 0`}, so ${tex`F_0`} is a local Maxwellian ${tex`M_{\rho,u,T}`}. At the next order ${tex`(\partial_t + v\cdot\nabla_x)F_0 = L F_1`}, with ${tex`L`} the collision operator linearised at ${tex`F_0`}. This is solvable only if the left side is orthogonal to the collision invariants ${tex`1, v, |v|^2`}, the quantities conserved in every collision, and those conditions are the compressible Euler equations,</p>
				${texBlock`\partial_t\rho + \nabla\cdot(\rho u) = 0,\quad \partial_t(\rho u) + \nabla\cdot(\rho u\otimes u) + \nabla p = 0,\quad \partial_t\Big(\rho\tfrac{d T + |u|^2}{2}\Big) + \nabla\cdot\Big(\rho u\tfrac{dT + |u|^2}{2} + pu\Big) = 0,`}
				<p>with ${tex`p = \rho T`}. Chapman (1916) and Enskog (1917) kept the first correction instead of solving order by order. It is ${tex`F_1 = -L^{-1}\big((\partial_t + v\cdot\nabla_x) M\big)`}, which carries a shear stress proportional to the velocity gradient and a heat flux proportional to the temperature gradient. The resulting equations are the Navier–Stokes–Fourier equations, with viscosity and conductivity computed from ${tex`L^{-1}`}.</p>
				<p>For the viscosity the computation reduces to one number. The shear part of the stress is carried by ${tex`\Pi = c_xc_y`}, where ${tex`c = v - u`}; in the first (Sonine) approximation ${tex`L`} damps it at a rate ${tex`\nu_\eta = \langle \Pi, L\Pi\rangle/\langle\Pi,\Pi\rangle`}, and the viscosity is ${tex`\eta = p/\nu_\eta`}. For hard disks ${tex`\nu_\eta`} equals the collision rate ${tex`\nu`}, and for hard spheres it is ${tex`\tfrac45\nu`}, giving</p>
				${texBlock`\eta_0 = \frac{1}{2\varepsilon}\sqrt{\frac{T}{\pi}}\ \ (d = 2), \qquad \eta_0 = \frac{5}{16\,\varepsilon^2}\sqrt{\frac{T}{\pi}}\ \ (d = 3).`}
				<p>The second is the classical first approximation for hard spheres in Chapman and Cowling. Both are independent of the density, as Maxwell found in 1860. Higher Sonine approximations raise the planar value by a factor 1.022, as computed by Gass (1971) and quoted by Montanero and Santos (${ext(MS, 'cond-mat/0002398')}), whose formula, after Gass, adds the Enskog corrections for finite density.</p>
				<div id="fig-stress"></div>
				<p>Figure 7 measures the rate; Figure 8 measures the viscosity itself, in the hydrodynamic way, from the decay of a shear wave. A wave of wavelength one box is a few dozen mean free paths long, so the Knudsen number ${tex`k\lambda`} is about ${tex`0.16`}, small enough for Navier–Stokes to describe the decay.</p>
				<div id="fig-shear"></div>
				<p>Across seeds the measured viscosity at ${tex`N = 8000`}, ${tex`\lambda = 0.025`} lies within about 7% of Enskog’s value, which at this density exceeds Boltzmann’s by 1%; the test suite checks the mean of three seeds against it within 8%. The theorems take a different route to the fluid equations. The incompressible limit is a scaling of small fluctuations: Deng, Hani and Ma’s Proposition 1.6, from Gallagher and Tristani, starts from ${tex`f = M\big(1 + \delta(\rho_0 + v\cdot u_0 + \dots)\big)`} with ${tex`\alpha = 1/\delta`} and follows it for times of order ${tex`1/\delta`}. Then ${tex`(u, \rho)`} solves the incompressible Navier–Stokes–Fourier system with viscosity and diffusivity constants that depend only on ${tex`d`}, and the error is ${tex`O(\delta^{3/2})`}.</p>
				<p>Rigorous hydrodynamic limits from Boltzmann’s equation date from Nishida (1978) and Caflisch (1980) for compressible Euler, and from De Masi, Esposito and Lebowitz (1989) and Bardos and Ukai (1991) near equilibrium for the incompressible equations. Bardos, Golse and Levermore (1991, 1993) set out the program for weak solutions, which Golse and Saint-Raymond (2004) completed for the Navier–Stokes limit with bounded collision kernels. Guo, Jang and Jiang (2009) and Gallagher and Tristani (2020) supply the versions that Deng, Hani and Ma use.</p>
				<p>Why the long-time theorem is needed here: rescaling space and time, Boltzmann’s equation with ${tex`\alpha = 1/\delta`} on a time interval of length 1 is Boltzmann’s equation with ${tex`\alpha = 1`} on an interval of length ${tex`1/\delta`}. The hydrodynamic limit lives at many mean free times, and a theorem valid for a fraction of one mean free time cannot reach it.</p>
			</section>

			<section id="chain">
				<h2><small>9</small>The chain of theorems</h2>
				<p class="lead">Deng, Hani and Ma’s 2025 paper joins their long-time Boltzmann–Grad limit on the torus to the hydrodynamic limits, giving the fluid equations directly from Newton’s laws.</p>
				<p>Theorem 2 of ${ext(DHM25, 'arXiv:2503.01800')} fixes a smooth solution ${tex`(u, \rho)`} of the incompressible Navier–Stokes–Fourier system on ${tex`\mathbb T^d`}, ${tex`d = 2, 3`}, on an interval ${tex`[0, T_{\mathrm{fin}}]`}. It takes hard spheres with about ${tex`\varepsilon^{-(d-1)}\delta^{-1}`} particles, initially distributed near a global Maxwellian with the perturbation of the previous section. Then the empirical velocity and density, the averages over particles ${tex`\tfrac1{\delta N}\sum_j \psi(x_j(t))\,v_j(t)`} and the corresponding density average (with very fast particles, ${tex`|v_j| > \varepsilon^{-\kappa}`}, excluded), converge in probability to ${tex`\int\psi\, u(\delta t)`} and ${tex`\int\psi\,\rho(\delta t)`}. The limit is either iterated, ${tex`\varepsilon\to0`} and then ${tex`\delta\to0`}, or joint under ${tex`\max(1,\delta^{-1})\max(1,\delta^{-1}T_{\mathrm{fin}}) \ll (\log|\log\varepsilon|)^{1/2}`}. Theorem 3 does the same for a smooth solution of compressible Euler on a fixed interval, through the Hilbert expansion to order ${tex`\delta^6`} of Caflisch and Guo, Jang and Jiang. There the one-particle density is within ${tex`O(\delta)`} of the local Maxwellian of the Euler solution.</p>
				<div id="fig-chain"></div>
				<p>The fluid equations at the end of the chain are where the <a href="${BASE}deep/navierstokes/">Navier–Stokes deep dive</a> begins. Theorem 2 is conditional on a smooth solution on ${tex`[0, T_{\mathrm{fin}}]`}: in three dimensions, whether every smooth initial velocity has such a solution for all time is the Millennium problem discussed there. The <a href="${BASE}lab/vortex/">vortex filament lab</a> shows the ideal-fluid end, where stretching of vortex lines is the mechanism by which a singularity could form.</p>
			</section>

			<section id="open">
				<h2><small>10</small>What is not covered</h2>
				<p class="lead">The 2024–25 theorems complete Hilbert’s program for dilute hard-sphere gases in a precise sense, and several natural questions remain outside them.</p>
				<ul>
					<li><b>Dense gases and liquids.</b> The volume fraction ${tex`N\varepsilon^d`} tends to zero in every result here. Shan Gao’s comment (${ext(GAO, 'arXiv:2504.06297')}) argues that for this reason the derivation reaches a rescaled dilute gas rather than a dense fluid, and that the sixth problem remains open in that sense. The Enskog factor ${tex`\chi`} seen in Figures 2 and 8 is a first sign of what density adds.</li>
					<li><b>The size of the parameters.</b> In the joint limit, the inverse Knudsen number ${tex`1/\delta`} may grow only while ${tex`\max(1,\delta^{-1})\max(1,\delta^{-1}T_{\mathrm{fin}}) \ll (\log|\log\varepsilon|)^{1/2}`}. For ${tex`\varepsilon = 10^{-10}`}, ${tex`(\log|\log\varepsilon|)^{1/2} \approx 1.77`}. The authors remark (Remark 1.5(2) of the 2025 paper) that improving this seems hard with their methods.</li>
					<li><b>Long times for global solutions.</b> When the Boltzmann solution is global, the proof reaches times of order ${tex`\log|\log\varepsilon|`}; the authors do not expect this to be optimal and ask whether ${tex`|\log\varepsilon|`} is possible.</li>
					<li><b>Smooth solutions only.</b> The fluid theorems start from a given smooth solution. Compressible Euler solutions generally form shocks in finite time, and the theorem covers the interval before.</li>
					<li><b>Interactions and dimensions.</b> Hard spheres only. Deng, Jiang and Wu (${ext(DJW, 'arXiv:2611.20208')}, November 2026) extend the long-time derivation to short-range repulsive potentials, where a few particles may collide unboundedly often in a short time and three may interact at once. Hua (${ext(HUA, 'arXiv:2609.29566')}, 2026) proves the periodic long-time limit in every dimension ${tex`d\ge4`}, which the 2025 paper had left open. Both are recent preprints; this page has read their abstracts only.</li>
					<li><b>Typical, not all, initial data.</b> The statements concern random initial configurations and hold with probability tending to one. Loschmidt’s reversed state is an example of the exceptional configurations they exclude.</li>
					<li><b>Fluctuations.</b> The theorems describe the average. The fluctuations around it are described by a fluctuating Boltzmann equation, derived for long times at equilibrium by Bodineau, Gallagher, Saint-Raymond and Simonella (${ext(BGSS, 'arXiv:2201.04514')}); away from equilibrium, Deng, Hani and Ma list this as a direction (their Section 1.4.3).</li>
					<li><b>Walls.</b> The particle theorems are on ${tex`\R^d`} or the torus; real gases are in containers.</li>
				</ul>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources and checks</h2>
				<ol class="sources">
					<li>Y. Deng, Z. Hani, X. Ma, ${ext(DHM24, 'Long time derivation of the Boltzmann equation from hard sphere dynamics')}, arXiv:2408.07818v3 (v1 August 2024, v3 July 2025): Theorem 1, Remark 1.5, Sections 1.3 (method), 3 (molecules; recollision number as circuit rank).</li>
					<li>Y. Deng, Z. Hani, X. Ma, ${ext(DHM25, 'Hilbert’s sixth problem: derivation of fluid equations via Boltzmann’s kinetic theory')}, arXiv:2503.01800v1 (March 2025): Theorems 1–3, Propositions 1.6 and 1.8, Remark 1.5; the Hilbert quotations and the survey of earlier results in Section 1.1.</li>
					<li>O. E. Lanford, Time evolution of large classical systems, Lecture Notes in Physics 38 (1975), 1–111.</li>
					<li>I. Gallagher, L. Saint-Raymond, B. Texier, ${ext(GSRT, 'From Newton to Boltzmann: hard spheres and short-range potentials')}, arXiv:1208.5753v2; EMS Zurich Lectures in Advanced Mathematics (2014). Theorem 4 (hard spheres), formula (6.2.1), Remark 5.1.5, Section 15.1.</li>
					<li>C. Cercignani, R. Illner, M. Pulvirenti, <i>The Mathematical Theory of Dilute Gases</i>, Springer (1994), for the BBGKY hierarchy and Lanford’s theorem; R. Illner, M. Pulvirenti, Comm. Math. Phys. 105 (1986) 189–203 and 121 (1989) 143–146.</li>
					<li>D. Hilbert, Begründung der kinetischen Gastheorie, Math. Ann. 72 (1912) 562–577. S. Chapman, T. G. Cowling, <i>The Mathematical Theory of Non-uniform Gases</i>, Cambridge, for the Chapman–Enskog expansion and the hard-sphere viscosity.</li>
					<li>T. Nishida, Comm. Math. Phys. 61 (1978) 119–148; R. E. Caflisch, Comm. Pure Appl. Math. 33 (1980) 651–666; A. De Masi, R. Esposito, J. L. Lebowitz, Comm. Pure Appl. Math. 42 (1989) 1189–1214; C. Bardos, S. Ukai, Math. Models Methods Appl. Sci. 1 (1991) 235–257; C. Bardos, F. Golse, C. D. Levermore, J. Stat. Phys. 63 (1991) 323–344 and Comm. Pure Appl. Math. 46 (1993) 667–753; F. Golse, L. Saint-Raymond, Invent. Math. 155 (2004) 81–161; Y. Guo, J. Jang, N. Jiang, Kinet. Relat. Models 2 (2009) 205–214; I. Gallagher, I. Tristani, Ann. Henri Lebesgue 3 (2020) 561–614; T. Bodineau, I. Gallagher, L. Saint-Raymond, Annals of PDE 3 (2017). Bibliographic details as listed in arXiv:2503.01800.</li>
					<li>G. A. Bird, Approach to translational equilibrium in a rigid sphere gas, Phys. Fluids 6 (1963) 1518; W. Wagner, A convergence proof for Bird’s direct simulation Monte Carlo method for the Boltzmann equation, J. Stat. Phys. 66 (1992) 1011–1044.</li>
					<li>D. Henderson, A simple equation of state for hard discs, Mol. Phys. 30 (1975) 971–972; D. M. Gass, Enskog theory for a rigid disk fluid, J. Chem. Phys. 54 (1971) 1898–1902; J. M. Montanero, A. Santos, ${ext(MS, 'arXiv:cond-mat/0002398v1')}, for the planar Boltzmann viscosity factor 1.022 and the Enskog viscosity of hard disks.</li>
					<li>Recent work read in abstract only: ${ext(HUA, 'Z. Hua, arXiv:2609.29566v2')}; ${ext(DJW, 'Y. Deng, N. Jiang, Y. Wu, arXiv:2611.20208v1')}; ${ext(BC, 'Y. Bruned, V. Clarisse, arXiv:2609.38061v1')}; ${ext(GAO, 'S. Gao, arXiv:2504.06297v1')}; ${ext(BGSS, 'T. Bodineau, I. Gallagher, L. Saint-Raymond, S. Simonella, arXiv:2201.04514v1')}.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">What the figures recompute: the collision rate and mean free path of the planar Boltzmann–Grad formulas against measurement, with Henderson’s ${tex`\chi`} (Figure 2); Bird’s method against the particles for the speed distribution, ${tex`H`} and the fourth moment (Figure 3); backward clusters and their circuit rank from logged collisions (Figures 4, 5); the Lanford bound ${tex`\binom{s+k-1}{k}(2\nu t)^k`}, its sum ${tex`(1-2\nu t)^{-s}`} and the branching probabilities (Figure 6); ${tex`\nu_\eta/\nu`} by Monte Carlo of the linearised collision integral in two and three dimensions and the relaxation of ${tex`P_{xy}`} (Figure 7); the shear viscosity from the decay of a shear wave (Figure 8). Nothing in the figures tests the estimates of the theorems; they show the mechanisms those estimates control. Checks in <code>npm run test:hilbert6</code>: exact conservation and contact geometry of the collision law and the event times; momentum, energy and non-overlap over long runs; the mean free path within 3% of ${tex`\lambda/\chi`}; Bird’s method relaxing to a Maxwellian with ${tex`H`} decreasing; recollision counts equal to circuit ranks and falling with ${tex`N`}; the Lanford sum identity, its radius and the branching probabilities summing to 1; ${tex`\nu_\eta = 2\sqrt\pi`} for unit density; and the measured viscosity within 8% of Enskog’s value at area fraction 2%.</p>
			</section>
		</article>
	</div>
	${footHtml('hilbert6')}`;

mountFigure('fig-levels', levelsFigure);
mountFigure('fig-scaling', scalingFigure);
mountFigure('fig-dsmc', dsmcFigure);
mountFigure('fig-tree', treeFigure);
mountFigure('fig-recoll', recollFigure);
mountFigure('fig-lanford', lanfordFigure);
mountFigure('fig-stress', stressFigure);
mountFigure('fig-shear', shearFigure);
mountFigure('fig-chain', chainFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
