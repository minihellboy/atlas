import { mountNav } from '../../nav';
import { entries } from '../../timeline/entries';
import { footHtml, ladderHtml, mountFigure, trackReading, type Sections } from '../page';
import { coreHero } from './figures/hero';
import { alternativesFigure } from './figures/alternatives';
import { auditFigure } from './figures/audit';
import { bkmFigure } from './figures/bkm';
import { clmFigure } from './figures/clm';
import { ns2dFigure } from './figures/ns2d';
import { sagaFigure } from './figures/saga';
import { zoomFigure } from './figures/zoom';
import { residualFigure } from './figures/residual';
import { mechanismFigure } from './figures/mechanism';
import { wavesFigure } from './figures/waves';
import { labelMath } from './figure-ui';
import { tex, texBlock } from '../../tex';
import '../deep.css';
import './navierstokes.css';

// Deep dive: the September 2026 Navier–Stokes blowup results (OpenAI;
// Buckmaster–Alpöge), the priority dispute, and the Lean-vs-paper audit
// (Bastounis–Circelli–Hansen, arXiv:2610.08144). Facts as of 29 October 2026.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'navierstokes')!;
mountNav('deep', 'navierstokes');
document.body.classList.add('navierstokes-page');
document.body.insertAdjacentHTML('afterbegin', '<a class="ns-skip" href="#intuition">Skip to the explanation</a>');

const a = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const URL = {
	clay: 'https://www.claymath.org/news/navier-stokes-announcement/',
	clayProblems: 'https://www.claymath.org/millennium-problems/',
	fefferman: 'https://www.claymath.org/wp-content/uploads/2022/06/navierstokes.pdf',
	openai: 'https://openai.com/index/navier-stokes-solution/',
	nsPaper: 'https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf',
	eulerPaper: 'https://cdn.openai.com/pdf/315b36cd-ec98-4023-8342-93345194ece1/euler.pdf',
	repo: 'https://github.com/openai/NavierStokesAndEuler',
	statement: 'https://cims.nyu.edu/~tristanb/statement.pdf',
	baEuler: 'https://cims.nyu.edu/~tristanb/euler.pdf',
	baBous: 'https://cims.nyu.edu/~tristanb/boussinesq.pdf',
	baIpm: 'https://arxiv.org/abs/2609.16470',
	audit: 'https://arxiv.org/abs/2610.08144',
	wiki: 'https://en.wikipedia.org/wiki/Navier%E2%80%93Stokes_priority_controversy',
	wikiNS: 'https://en.wikipedia.org/wiki/Navier%E2%80%93Stokes_equations',
	unite: 'https://www.unite.ai/buckmaster-and-alpoge-post-ai-fluid-blowup-proofs-dispute-openai-contact/',
	tao: 'https://terrytao.wordpress.com/2026/09/07/finite-time-blowup-with-smooth-forcing-term-for-the-incompressible-porous-medium-boussinesq-and-incompressible-euler-equations/',
	taoToot: 'https://mathstodon.xyz/@tao/117233527638291447',
	quanta: 'https://www.quantamagazine.org/ai-has-solved-one-of-maths-1-million-millennium-prize-problems-20260908/',
	sciam: 'https://www.scientificamerican.com/article/openais-blockbuster-navier-stokes-proof-isnt-what-we-thought-it-was/',
	formal: 'https://google-deepmind.github.io/formal-conjectures/src/FormalConjectures/Millennium/NavierStokes/',
	comparator: 'https://github.com/leanprover/comparator',
};

const SECTIONS: Sections = [
	['intuition', 'The breakthrough in three ideas'],
	['equations', 'What the equations say'],
	['problem', 'The million-dollar question'],
	['hard', 'Why three dimensions are hard'],
	['blowup', 'What blowup looks like'],
	['proof', 'What the proof does'],
	['connections', 'Connections and practical meaning'],
	['road', 'The road to 2026'],
	['week', 'Announcements and follow-ups'],
	['credit', 'Who did what first'],
	['lean', 'Lean is not the paper'],
	['status', 'Where things stand'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress" aria-hidden="true"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#navierstokes">Timeline 2026</a> · Deep dive · Physics &amp; PDE · 7–8 September 2026</p>
			<h1>Finite-time blowup for <span style="white-space:nowrap">Navier–Stokes</span></h1>
			<p class="dek">Can a smooth fluid flow become singular even when the force pushing it stays smooth? OpenAI's September 2026 paper claims yes for three-dimensional Navier–Stokes, starting from rest. It addresses Clay's forced breakdown alternatives (C) and (D). The unforced question remains open, and independent review of the paper is ongoing.</p>
			<dl class="facts">
				<dt>Claim</dt><dd>At every positive viscosity, a smooth force can drive a 3D flow from rest to unbounded speed while its total energy stays uniformly bounded before blowup. ${a(URL.nsPaper + '#page=1', 'Theorem 1.1, p. 1')}</dd>
				<dt>Review</dt><dd>Lean certificates available; independent review of the written proof is ongoing. <a href="#lean">What the certificate establishes →</a></dd>
				<dt>As of</dt><dd><time datetime="2026-10-29">29 October 2026</time></dd>
			</dl>
			<details class="research-context">
				<summary>Papers and contributors</summary>
				<dl class="facts">
				<dt>Papers</dt><dd>OpenAI: ${a(URL.nsPaper, 'Finite time blowup for Navier–Stokes')} (166 pp) and ${a(URL.eulerPaper, '… for the Euler equation')} (57 pp, no force) · Buckmaster–Alpöge: forced ${a(URL.baEuler, 'Euler')} (112 pp), ${a(URL.baBous, 'Boussinesq')} (76 pp), ${a(URL.baIpm, 'IPM')} (57 pp, with Coiculescu)</dd>
				<dt>Made by</dt><dd>An internal OpenAI model, ~10,000 agents for ~88 hours · Tristan Buckmaster (NYU) and Levent Alpöge (Anthropic, in a personal capacity) with Claude, Codex and other models</dd>
				<dt>Builds on</dt><dd>Diego Córdoba and Luis Martínez-Zoroa's forced-blowup program (2023–)</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
				</dl>
			</details>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<main>
	<nav class="reading-guide" aria-label="Reading paths">
		<a href="#intuition"><b>Build intuition</b><span>Peak speed, finite energy, and a smooth external force</span></a>
		<a href="#proof"><b>Follow the construction</b><span>The collapsing core, oscillatory pulses, and smooth force</span></a>
		<a href="#lean"><b>Check the evidence</b><span>The paper, the Lean certificate, and the independent audit</span></a>
	</nav>
	<div class="doc">
		<nav class="toc" aria-label="On this page"><details ${innerWidth > 1300 ? 'open' : ''}><summary>On this page</summary><ol>${SECTIONS.map(([id, title]) => `<li><a href="#${id}">${title}</a></li>`).join('')}</ol></details></nav>
		<article>
			<section id="intuition">
				<h2><small>1</small>The breakthrough in three ideas</h2>
				<p class="lead">Viscosity smooths a flow. The new claim is that a carefully designed, completely smooth force can nevertheless make a three-dimensional flow develop unbounded speed. This uses the ordinary Laplacian viscosity at any fixed positive strength, starts from rest, and keeps total kinetic energy uniformly bounded before the singular time. ${a(URL.nsPaper + '#page=1', 'Theorem 1.1')}</p>
				<div class="ns-idea-grid">
					<a href="#fig-zoom"><b>1. A peak can grow while its region shrinks</b><span>Energy adds up speed squared over space. A tiny fast region can contribute less energy than a large slow one. Explore the volume × speed² budget.</span></a>
					<a href="#fig-residual"><b>2. The force is the leftover of a balance</b><span>Large terms may cancel. The challenge is to keep their sum and every derivative smooth, even when individual terms grow without bound.</span></a>
					<a href="#fig-waves"><b>3. Back-and-forth motion can have a net effect</b><span>A wave can average to zero while its square does not. Spatially varying momentum flux lets oscillations act on the larger flow.</span></a>
				</div>
				<table class="ns-scope-table">
					<caption>The theorem and the questions it leaves unanswered</caption>
					<thead><tr><th scope="col">Question</th><th scope="col">Scope of the release</th></tr></thead>
					<tbody>
						<tr><th scope="row">Some smooth force causes blowup?</th><td>Claimed for every positive viscosity, on ${tex`\R^3`} and the periodic torus: Clay (C) and (D).</td></tr>
						<tr><th scope="row">Blowup with no force, from an initially moving fluid?</th><td>Unresolved by this result. Global regularity versus blowup for admissible unforced 3D Navier–Stokes remains open.</td></tr>
						<tr><th scope="row">Typical flows or small perturbations also blow up?</th><td>Not established by this construction. Existence of a specially designed example is not a genericity or stability theorem.</td></tr>
					</tbody>
				</table>
				<p>Clay asks for a proof of <em>any one</em> of four alternatives. An accepted proof of (C) or (D) can therefore answer its official formulation while leaving the unforced alternatives (A) and (B) unanswered. ${a(URL.fefferman + '#page=2', 'Read the four alternatives')}</p>
				<details class="ns-technical"><summary>Read the quantifiers: what “for every viscosity” means</summary>
					${texBlock`\forall\nu>0\quad\exists\,(f_\nu,u_\nu,p_\nu)\quad\text{with the stated breakdown properties}.`}
					<p>The force and flow may depend on ${tex`\nu`}. This does not assert that one fixed force works for every viscosity, that every force causes blowup, or that setting ${tex`f=0`} preserves the construction.</p>
				</details>
			</section>

			<section id="equations">
				<h2><small>1</small>What the equations say</h2>
				<p class="lead">A fluid, for a mathematician, is a velocity at every point of space. The Navier–Stokes equations say how that velocity changes: Newton's second law, applied to every small parcel of fluid at once.</p>
				<p class="eq-lbl">momentum · incompressibility</p>
				${texBlock`\begin{aligned} \frac{\partial u}{\partial t} + (u\cdot\nabla)u &= \nu\Delta u - \nabla p + f \\ \nabla\cdot u &= 0 \end{aligned}`}
				<p>On the left is the acceleration of a parcel: the change of velocity at a fixed point, plus the change from the parcel moving to where the flow is different. That second term, ${tex`(u\cdot\nabla)u`}, is the fluid carrying its own momentum around, and it is the only nonlinear term. On the right are the forces: viscous friction ${tex`\nu\Delta u`}, which smooths velocity differences out at a rate set by the viscosity ${tex`\nu`}; the pressure gradient; and an external force ${tex`f`}, such as gravity or a stirring paddle. Pressure is another unknown, constrained by incompressibility: solving for it couples the velocity and force across space. Set ${tex`\nu = 0`} and you get the <b>Euler equations</b> of an ideal, frictionless fluid.</p>
				<p>The equations hold up for weather, aircraft and blood flow, but they treat the fluid as a continuum. If a solution started smooth and then developed infinite speed in a finite time, a <b>singularity</b> or <b>blowup</b>, the model itself would have broken down there. Whether that can happen is the question.</p>
				<p>The quantity that tells the story is the <b>vorticity</b> ${tex`\omega = \nabla\times u`}, the local spin of the fluid. Taking the curl of the momentum equation removes the pressure:</p>
				<p class="eq-lbl">vorticity</p>
				${texBlock`\frac{\partial \omega}{\partial t} + (u\cdot\nabla)\omega = (\omega\cdot\nabla)u + \nu\Delta\omega + \nabla\times f`}
				<p>Vorticity is carried along with the flow, diffused by viscosity, and, through ${tex`(\omega\cdot\nabla)u`}, <b>stretched</b>. In a plane flow the spin axis is perpendicular to the plane and the velocity does not change along it, so the stretching term is identically zero. The figure solves the two-dimensional equations in your browser.</p>
				<div id="fig-ns2d"></div>
				<p>Try the shear layer to see that a smooth flow can still develop complicated shapes. For these unforced two-dimensional equations, the maximum principle bounds the largest absolute vorticity by its starting value; the finite grid approximates that bound. Vortex stretching is absent, and smooth flows remain regular for all finite times. Three-dimensional flows have the additional stretching mechanism.</p>
			</section>

			<section id="problem">
				<h2><small>2</small>The million-dollar question</h2>
				<p>In 2000 the Clay Mathematics Institute named the problem one of its seven Millennium Prize Problems, with US$1 million for a solution. The official description, by Charles Fefferman, is precise about what counts. The initial velocity must be smooth and divergence-free. On ${tex`\R^3`}, it and all its derivatives decay faster than any power of ${tex`|x|`}; the force and all its space-time derivatives decay faster than any power of ${tex`|x|+t`}. A solution is physically reasonable if velocity and pressure are smooth for all ${tex`t \ge 0`} and, on ${tex`\R^3`}, the energy ${tex`\int |u|^2\,dx`} is uniformly bounded in time. On the torus ${tex`\R^3/\Z^3`}, spatial periodicity replaces spatial decay, but the force and its derivatives must still decay rapidly in time. ${a(URL.fefferman + '#page=2', 'Official conditions (4)–(11) and alternatives (A)–(D)')}</p>
				<blockquote class="q">To give reasonable leeway to solvers while retaining the heart of the problem, we ask for a proof of one of the following four statements.<cite>C. L. Fefferman, ${a(URL.fefferman, 'Existence and smoothness of the Navier–Stokes equation')}, Clay Mathematics Institute</cite></blockquote>
				<ul>
					<li><b>(A)</b> Existence and smoothness on ${tex`\R^3`}: with <b>no force</b>, every admissible initial velocity has a smooth solution for all time with bounded energy.</li>
					<li><b>(B)</b> The same on the torus ${tex`\R^3/\Z^3`}.</li>
					<li><b>(C)</b> Breakdown on ${tex`\R^3`}: there exist an admissible initial velocity <b>and a smooth, decaying force</b> for which no such solution exists.</li>
					<li><b>(D)</b> Breakdown on the torus: there exist smooth periodic initial data and a smooth periodic force, rapidly decaying in time, for which no global smooth periodic solution exists.</li>
				</ul>
				<p>The two halves are not each other's negations. (A) is about every unforced flow; (C) asks only for one bad force. So (A) and (C) could both be true, and a proof of (C) says nothing about (A). The force in (C) is also a large freedom: any velocity field at all satisfies the equations if you define ${tex`f`} to be whatever is left over. The OpenAI paper says exactly this, and then the catch: "The challenge is to choose a flow that blows up while this residual remains smooth." The leftover force must stay smooth all the way through the blowup time, so the singularity has to come from the fluid's own dynamics, not from an infinite push.</p>
				<div id="fig-alternatives"></div>
				<div class="aside note"><b>Why “turn off the force” changes the problem.</b> Starting from rest with no external force gives the stationary solution ${tex`u=0`}. An unforced blowup example would have to start with nonzero smooth motion. In the paper, the force and flow are constructed together; removing one does not leave the other as a solution.</div>
				<p>For a long time almost everyone attacked (A) or tried to build unforced blowup. Córdoba and Martínez-Zoroa's insight, from 2023 on, was to use the freedom in (C) systematically: build the flow and the force together, and keep the force under control. Buckmaster's statement of 7 September puts it plainly: this route "is not the direction one arrives at in a few days by giving a model the problem statement".</p>
			</section>

			<section id="hard">
				<h2><small>3</small>Why three dimensions are hard</h2>
				<p class="lead">Stretching can amplify vorticity; viscosity smooths it. Which wins depends on scale, and the basic global energy bound is too weak to decide.</p>
				<p><b>Stretching.</b> A vortex tube that is stretched gets thinner and, like a skater pulling in her arms, spins faster. The faster spin can stretch it further. Viscosity fights back, but its effect depends on how thin the tube already is.</p>
				<details class="ns-technical"><summary>Follow the energy: finite work can coexist with an unbounded peak</summary>
					${texBlock`E(t)=\frac12\int|u|^2\,dx,\qquad \frac{dE}{dt}+\nu\int|\nabla u|^2\,dx=\int f\cdot u\,dx.`}
					<p>For a smooth divergence-free flow with the stated decay or periodicity, multiply the equation by ${tex`u`} and integrate. Advection redistributes energy; pressure contributes no net work; viscosity dissipates it. The force injects or removes energy through the right-hand side.</p>
					<p>Here ${tex`|\int f\cdot u|\le\|f\|_2\|u\|_2`} stays bounded before the singular time. The total viscous dissipation over that finite interval is also bounded. These are integral bounds: they do not bound the largest speed at a point. They also explain why a flow starting from rest cannot acquire energy when ${tex`f=0`}.</p>
				</details>
				<p><b>Scaling.</b> On ${tex`\R^3`}, if ${tex`u(x,t)`} solves the unforced equations, so does ${tex`u_\lambda(x,t)=\lambda\,u(\lambda x,\lambda^2t)`} for every ${tex`\lambda>0`}, with the correspondingly scaled pressure and initial data. Under this zoom, kinetic energy ${tex`E=\tfrac12\int|u|^2\,dx`} becomes ${tex`E/\lambda`}. Increasing concentration can therefore coexist with a small energy budget; this scaling observation does not itself construct a singularity. Norms unchanged by the zoom, such as ${tex`\|u\|_{L^3}`}, are called <b>critical</b>; the energy bound is <b>supercritical</b>. Escauriaza, Seregin and Šverák proved in 2003 that a bounded ${tex`L^\infty_tL^3_x`} norm prevents breakdown for the unforced whole-space problem. The gap between the available energy bound and a sufficient regularity bound is central to the difficulty.</p>
				<p>Leray suggested a <b>self-similar</b> solution ${tex`u=(T-t)^{-1/2}\,U\big(x/(T-t)^{1/2}\big)`} that keeps its shape while it shrinks. Nečas, Růžička and Šverák ruled out nontrivial profiles ${tex`U\in L^3`} of this form in 1996. OpenAI's leading core uses different scales in different directions: it shrinks like ${tex`\tau^{1/2}`} sideways and ${tex`\tau^{1/2-h}`} along its axis, with ${tex`0<h<1/100`} and ${tex`\tau=1-t`}. Its characteristic azimuthal and axial speeds scale like ${tex`\tau^{-1/2-h}`}. ${a(URL.nsPaper + '#page=4', 'Paper §2.1, p. 4')}</p>
				<div id="fig-zoom"></div>
				<details class="ns-technical"><summary>Why a growing Reynolds number does not remove viscosity from the proof</summary>
					${texBlock`\mathrm{Re}_\theta\sim\frac{|u_\theta|\ell_r}{\nu}\asymp\tau^{-h},\qquad \mathrm{Re}_r\sim\frac{|u_r|\ell_r}{\nu}=O(1).`}
					<p>The length and velocity chosen in a Reynolds number matter. Fast swirl makes the angular number grow, but radial inflow and radial diffusion stay in competition. In the paper, ${tex`|u_r|/\ell_r=O(\tau^{-1})`} and ${tex`\nu/\ell_r^2\asymp\tau^{-1}`}; neither disappears from the leading balance. ${a(URL.nsPaper + '#page=4', '§2.1, pp. 4–5')}</p>
				</details>
				<p>Two older theorems frame what any singularity must look like. Leray showed in 1934 that finite-energy weak solutions exist for all time, but not that they are smooth or unique. Caffarelli, Kohn and Nirenberg proved in 1982 that the singular set of a suitable weak solution has zero one-dimensional parabolic Hausdorff measure. This strongly limits its size; it does not say the singularities must be isolated. And in 2016 Tao showed that an averaged version of the equations, with the same energy identity, does blow up: any proof of (A) must use finer structure of the nonlinearity than energy estimates alone.</p>
			</section>

			<section id="blowup">
				<h2><small>4</small>What blowup looks like</h2>
				<p>For admissible smooth data and forcing, a smooth solution exists for a short time. For three-dimensional Navier–Stokes with fixed ${tex`\nu>0`}, loss of smoothness at a finite maximal time ${tex`T`} requires the maximum speed to become unbounded. Euler is different: its velocity gradient can become unbounded without unbounded speed. The Beale–Kato–Majda continuation criterion of 1984 characterises breakdown of a classical three-dimensional Euler solution by divergence of its time-integrated maximum vorticity:</p>
				<p class="eq-lbl">Beale–Kato–Majda</p>
				${texBlock`\int_0^T \sup_x |\omega(x,t)|\,dt = \infty`}
				<p>This criterion concerns an actual Euler solution on its interval of classical existence, with the required smoothness and decay or periodicity assumptions (and regular forcing in the forced case). A curve drawn with a divergent integral does not establish that any fluid follows it. Both 2026 Euler papers claim this divergence for their constructed solutions. To see a quantity race to infinity, it helps to have an equation simple enough to solve exactly: the 1985 Constantin–Lax–Majda model keeps a nonlocal stretching term in one dimension and drops transport.</p>
				<div id="fig-clm"></div>
				<p>For ${tex`\omega_0 = \cos x`} the exact solution gives ${tex`\|\omega(t)\|_\infty = 4/(4-t^2)`}, which the page checks against the numerical solution. Near ${tex`T^* = 2`} that is about ${tex`1/(T^* - t)`}: exactly the borderline rate at which the BKM integral diverges, slowly.</p>
				<div id="fig-bkm"></div>
				<div class="aside">The model is an analogy, not evidence. Putting transport back into such models can change the outcome, and the real 3D question has many more ways to escape. What the models do show is the shape of the task: blowup is a race between amplification and everything that would stop it, run over infinitely many scales.</div>
			</section>

			<section id="proof">
				<h2><small>5</small>What the proof does</h2>
				<p class="lead">${a(URL.nsPaper + '#page=1', 'OpenAI’s Theorem 1.1')}: for every ${tex`\nu>0`} there are a force ${tex`f\in C_c^\infty(\R^3\times(0,\infty))`} and smooth ${tex`u,p`} on ${tex`\R^3\times[0,1)`}, starting from ${tex`u=0`} and supported in a fixed compact set, with uniformly bounded kinetic energy and ${tex`\limsup_{t\uparrow1}\|u(t)\|_\infty=\infty`}. Smoothness is claimed before the singular time, not at it; the force remains smooth through that time.</p>
				<p>The proof reverses the usual prediction problem. Instead of taking an arbitrary force and predicting the flow, it builds the flow and pressure, then proves that their momentum residual defines an admissible force:</p>
				${texBlock`f=\partial_tu+(u\cdot\nabla)u-\nu\Delta u+\nabla p.`}
				<p>That identity is easy to write down. The difficult part is arranging all the cancellations and derivative bounds. Try the four balances below: even 99.9% cancellation, or a bounded leftover, can fail the smooth-force requirement.</p>
				<div id="fig-residual"></div>
				<details class="ns-technical"><summary>Smooth is stronger than bounded, and different from analytic</summary>
					<p>A smooth function has derivatives of every order. The function ${tex`g(\tau)=e^{-1/\tau^2}`} for ${tex`\tau>0`}, extended by zero for ${tex`\tau\le0`}, has every derivative zero at the join while being positive on one side. This is a standard example of a <b>flat</b> smooth function; it is not the paper’s force formula. An analytic function, in contrast, is locally determined by its convergent Taylor series.</p>
					<p>The example concerns regularity in time. A separate spatial result makes the distinction relevant to this construction: under specific anisotropic Type II bounds and exact axisymmetry in a collapsing core, ${a('https://arxiv.org/abs/2609.20803', 'Constantin–Ignatova–Vicol')} rule out blowup with forcing that is spatially analytic locally uniformly in time. Their result constrains constructions with those hypotheses; it does not prove regularity for every unforced 3D flow.</p>
				</details>
				<div id="fig-mechanism"></div>
				<div id="fig-waves"></div>
				<p>The construction has three parts. Compare ${a(URL.nsPaper + '#page=3', '§2, physical mechanism')}, ${a(URL.nsPaper + '#page=6', '§3, proof outline')}, and ${a(URL.nsPaper + '#page=125', 'Corollary 10.6, periodic construction')} in the original paper.</p>
				<ul>
					<li><b>A collapsing vortex core.</b> Fluid spirals in towards an axis and flows out along it, in a profile that is self-similar to leading order, with the anisotropic scales of Figure 3. Viscosity is not a nuisance here but part of the balance: the radial Reynolds number stays bounded, so diffusion competes with the inflow at every scale, while the swirl Reynolds number grows like ${tex`\tau^{-h}`}.</li>
					<li><b>Pulses that supply the missing force.</b> Joining the core to the outside flow leaves a momentum imbalance in a surrounding annulus that becomes unbounded as ${tex`t\uparrow 1`}, so it cannot be paid for by a smooth force. Instead the flow carries ring-shaped oscillatory pulses, each seeded by an exponentially small force and amplified by the background shear, whose averaged quadratic momentum fluxes cancel the singular part of the imbalance. Their wavelength is sheared shorter until viscosity damps them; successive families sit at ever finer scales. Corrections to every order remove what is left.</li>
					<li><b>A smooth outside and a cutoff.</b> Beyond the annulus the flow is a purely rotating heat exterior. At each fixed positive radius it has a smooth limit at the singular time, allowing spatial and temporal cutoffs that preserve smooth forcing. The fixed compact spatial support then permits rescaling into a periodic cell and periodisation, giving (D) via Corollary 10.6.</li>
				</ul>
				<p>Córdoba and Martínez-Zoroa's program, which Buckmaster and Alpöge extended, also stacks amplified high-frequency layers, but as Tao summarised it, "the low frequency components are used to exponentially amplify the high frequency components, allowing them to take over the dynamics at just the right time before blowup for the next iteration to proceed." In OpenAI's construction the amplified pulses instead feed a mean force back onto a single collapsing vortex. Scientific American's summary, after talking to experts reading the paper: "OpenAI's proof builds its unnatural force in a totally distinct way."</p>
				<p>The <b>Euler companion</b> paper goes further in one respect: it uses no force at all. From smooth, compactly supported initial data on ${tex`\R^3`} it constructs a solution with ${tex`\limsup \|\nabla u\|_\infty = \infty`} and a divergent BKM integral at a finite time. It is not a prize problem, but unforced blowup from smooth data in the whole space had been open; OpenAI says this was the "easier" problem its agents solved first, with nearly 100 agents in about 50 hours.</p>
				<h3 style="font:600 20px var(--serif);color:#ececf4;margin:26px 0 8px">What the Lean certificate covers</h3>
				<p>The ${a(URL.repo, 'repository')} formalises both papers in Lean 4 with Mathlib, in roughly 2,650 files. Its top-level targets are "Comparator challenges": reference statements of alternatives (C) and (D) adapted from Google DeepMind's ${a(URL.formal, 'Formal Conjectures')} formalisation of Fefferman's text, which the ${a(URL.comparator, 'Comparator')} tool checks the proof against. The (C) target reads:</p>
				<div class="lean-code" tabindex="0" role="region" aria-label="Lean statement of whole-space breakdown; scroll horizontally to read">theorem navier_stokes_breakdown_R3 (nu : ℝ) (hnu : nu > 0) :
    ∃ (u₀ : ℝ³ → ℝ³) (f : ℝ³ → ℝ → ℝ³),
    InitialVelocityConditionDecay u₀ ∧ ForceConditionDecay f ∧
    ¬ (∃ v p, NavierStokesExistenceAndSmoothnessRn nu u₀ f v p)</div>
				<p>If those definitions match Fefferman's statement, the proof has no proof holes or unapproved extra axioms, and the checking pipeline is sound, a successful check establishes the formal version of (C). That guarantee concerns the statement being checked. It does not certify every intermediate claim or argument in the 166-page paper. The repository provides separate ${a(URL.repo + '/tree/main/ComparatorChallenges', 'Comparator checking instructions')}; this page does not rerun that formal verification.</p>
			</section>

			<section id="connections">
				<h2><small>6</small>Connections and practical meaning</h2>
				<p class="lead">The construction connects several familiar ideas in a surprising way. These connections help interpret the mathematics; they do not turn this particular singular flow into an engineering design or a prediction about ordinary turbulence.</p>
				<div class="ns-connections">
					<div><h3>Turbulence and Reynolds stress</h3><p>Average a flow and you lose information about its fluctuations. Their correlations remain as an extra stress in the averaged equations. Turbulence models try to estimate this missing information; this proof deliberately constructs oscillations with a useful mean stress. It does not solve the general turbulence-closure problem.</p><p class="ns-source">Connection: ${a('https://ntrs.nasa.gov/api/citations/20210016636/downloads/NASA-TM-20210016636-final%20updated.pdf', 'NASA’s turbulence-modeling account, Appendix A')}.</p></div>
					<div><h3>CFD and resolving a shrinking region</h3><p>A global energy graph can look well behaved while a local peak gets taller and narrower. A fixed grid can miss that peak. The practical lesson is to track local quantities and assess spatial and temporal convergence. A finite animation cannot resolve arbitrarily small scales or prove a singularity.</p><p class="ns-source">Verification practice: ${a('https://www.grc.nasa.gov/www/wind/valid/tutorial/verassess.html', 'NASA’s CFD verification guidance')}.</p></div>
					<div><h3>Inverse design and control</h3><p>Forward prediction asks “given the input, what motion follows?” This construction asks “which motion and input can be made consistent?” That is a useful connection to inverse design. A practical actuator, however, has limits on spatial detail, timing and feedback; robustness and implementability are not consequences of this existence theorem.</p><p class="ns-source">Mathematical starting point: ${a(URL.nsPaper + '#page=3', 'paper §2, defining force by the residual')}.</p></div>
					<div><h3>Smooth breakdown versus weak continuation</h3><p>Loss of a classical smooth solution does not mean that every mathematical notion of fluid motion ceases to exist. Leray’s weak solutions satisfy an integrated version of the equations and an energy inequality. A singularity raises further questions about continuation, uniqueness and physical interpretation.</p><p class="ns-source">Background: ${a(URL.fefferman + '#page=3', 'Fefferman on weak solutions')}. Real fluids also have microscopic scales that the continuum model omits.</p></div>
				</div>
			</section>

			<section id="road">
				<h2><small>6</small>The road to 2026</h2>
				<p>Ninety years of partial results, read with hindsight, split into two programs: pin down regularity criteria and rule scenarios out, or construct a singularity in some nearby problem and creep towards the real one. The constructions moved fastest after 2013, first with computers, then with forcing.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Setting</th></tr>
					<tr><td>1933–34</td><td>Wolibner, Hölder: 2D Euler is globally regular. Leray: weak solutions of 3D Navier–Stokes exist for all time; he proposes self-similar blowup</td><td class="bound">regularity · weak</td></tr>
					<tr><td>1982</td><td>Caffarelli–Kohn–Nirenberg: singular set has zero 1D parabolic measure</td><td class="bound">partial regularity</td></tr>
					<tr><td>1984</td><td>Beale–Kato–Majda: Euler blows up iff ${tex`\int \|\omega\|_\infty\,dt = \infty`}</td><td class="bound">criterion</td></tr>
					<tr><td>1996</td><td>Nečas–Růžička–Šverák: no Leray self-similar blowup with profile in ${tex`L^3`}</td><td class="bound">scenario excluded</td></tr>
					<tr><td>2003</td><td>Escauriaza–Seregin–Šverák: bounded ${tex`L^3`} norm prevents blowup</td><td class="bound">critical criterion</td></tr>
					<tr><td>2013</td><td>Luo–Hou: numerical evidence of Euler blowup at the wall of a cylinder</td><td class="bound">numerics, boundary</td></tr>
					<tr><td>2014–16</td><td>Tao: blowup for an averaged Navier–Stokes equation</td><td class="bound">model</td></tr>
					<tr><td>2017–19</td><td>Buckmaster–Vicol: weak solutions of Navier–Stokes are not unique (convex integration)</td><td class="bound">weak</td></tr>
					<tr><td>2019–21</td><td>Elgindi: Euler blowup on ${tex`\R^3`} from ${tex`C^{1,\alpha}`} data</td><td class="bound">Euler, rough data</td></tr>
					<tr><td>2021–22</td><td>Albritton–Brué–Colombo: non-unique Leray solutions with a force in ${tex`L^1L^2`}, singular at ${tex`t = 0`}</td><td class="bound">NS, rough force</td></tr>
					<tr><td>2022–23</td><td>Chen–Hou: computer-assisted proof of Euler and Boussinesq blowup with a boundary, smooth data</td><td class="bound">Euler, boundary</td></tr>
					<tr><td>2023</td><td>Córdoba–Martínez-Zoroa: forced Euler blowup, force in ${tex`C^{1,1/2-\eps}\cap L^2`}. With Zheng: unforced Euler blowup, data smooth away from one point</td><td class="bound">Euler, forced</td></tr>
					<tr><td>2024</td><td>Córdoba–Martínez-Zoroa(–Zheng): hypodissipative Navier–Stokes with a rough force; IPM with a smooth source</td><td class="bound">forced</td></tr>
					<tr><td>2025</td><td>Wang et al. (Google DeepMind with Buckmaster, Gómez-Serrano, Lai and others): families of <i>unstable</i> self-similar singularities found numerically to near machine precision</td><td class="bound">numerics</td></tr>
					<tr class="now"><td>2026</td><td>Buckmaster–Alpöge: Euler, Boussinesq and IPM with smooth force. OpenAI: Navier–Stokes with smooth force, (C) and (D); unforced Euler from smooth data</td><td class="bound">claims, Lean-checked</td></tr>
				</table>
				<p>Two numerical facts shaped expectations. The 2013 Luo–Hou scenario needed a wall, and Fefferman, quoted in Quanta, explains why that matters: with a boundary a singularity "tells you the fluid can form a singularity thanks to its interaction with the boundary — but without a boundary it's the fluid doing the crazy stuff." And the 2025 DeepMind-led paper argued that in the boundary-free problems the relevant singularities would be <i>unstable</i>, needing initial data tuned with infinite precision. Córdoba, quoted in the same Quanta article: "Ten years ago, nobody believed there was a singularity for Navier-Stokes."</p>
			</section>

			<section id="week">
				<h2><small>7</small>Announcements and follow-ups</h2>
				<p class="lead">The mathematics and the dispute arrived together. This chronology uses the parties' own documents where they exist, and says so where it relies on reporting.</p>
				<div id="fig-saga"></div>
				<ol class="chrono">
					<li style="--c: var(--accent)"><time>15–22 Aug</time>Buckmaster and Alpöge obtain smooth-forced blowup for Boussinesq and Euler, and check it in Lean a week later. <span class="s">(${a(URL.statement, 'statement')})</span></li>
					<li style="--c: var(--blue)"><time>28 Aug – 1 Sep</time>OpenAI starts training a new internal model; on 1 September, "inspired by these rumors", it sets agents on all open Millennium problems. <span class="s">(${a(URL.openai, 'OpenAI')})</span></li>
					<li style="--c: var(--accent)"><time>2–3 Sep</time>Alpöge contacts OpenAI; Buckmaster emails a mathematician there, explaining the work is personal and will be posted with its formalisation. <span class="s">(${a(URL.wiki, 'Wikipedia')}; ${a(URL.statement, 'statement')})</span></li>
					<li style="--c: var(--blue)"><time>5–6 Sep</time>OpenAI's agents reach a resolution after about 88 hours; Lean takes 17 more. On the 6th OpenAI contacts Buckmaster; two calls follow. <span class="s">(${a(URL.openai, 'OpenAI')}; ${a(URL.statement, 'statement')})</span></li>
					<li style="--c: var(--accent)"><time>7 Sep, 23:58 ET</time>Buckmaster posts a statement and the three preprints with Lean code. Tao calls it "a remarkable achievement". <span class="s">(${a('https://mastodon.social/@tristanbuckmaster/117233413705701198', 'Mastodon')}; ${a(URL.taoToot, 'Tao')})</span></li>
					<li style="--c: var(--blue)"><time>8 Sep</time>OpenAI announces Navier–Stokes blowup, (C) and (D), with a paper, an unforced Euler companion and the Lean repository. Public dispute follows. <span class="s">(${a(URL.openai, 'OpenAI')}; ${a(URL.wiki, 'Wikipedia')})</span></li>
					<li style="--c: var(--blue)"><time>10 Sep</time>OpenAI updates its post: Buckmaster's Codex prompts "could not have influenced the system in any way". <span class="s">(${a(URL.openai, 'OpenAI')})</span></li>
					<li style="--c: var(--green)"><time>11 Sep</time>Clay: the problem "has apparently been settled"; credit by a "deliberately unhurried" process. Fields medallists publish an open letter. <span class="s">(${a(URL.clay, 'Clay')}; ${a(URL.wiki, 'Wikipedia')})</span></li>
					<li style="--c: var(--violet)"><time>9–28 Sep</time>Follow-up preprints: density of blowup forces, constraints on the force, a readable rewrite of the profile construction. <span class="s">(arXiv 2609.10262, 2609.20803, 2609.35406)</span></li>
					<li style="--c: var(--violet)"><time>6 Oct</time>Bastounis, Circelli and Hansen: the Lean code does not faithfully translate the paper. <span class="s">(${a(URL.audit, 'arXiv:2610.08144')})</span></li>
					<li style="--c: var(--green)"><time>13 Oct</time>Scientific American: experts now see the two groups' methods as different. <span class="s">(${a(URL.sciam, 'Scientific American')})</span></li>
				</ol>
			</section>

			<section id="credit">
				<h2><small>8</small>Who did what first</h2>
				<p>Some things are not in dispute. Buckmaster and Alpöge posted smooth-forced <b>Euler</b> blowup first, about twelve hours before OpenAI's announcement, and OpenAI's post recognises it: "We recognize the priority of their work on forced Euler and congratulate them on their remarkable mathematical achievement." The forced <b>Navier–Stokes</b> result, the one that matches Clay's (C) and (D), is OpenAI's; Buckmaster and Alpöge have announced a <i>hypodissipative</i> Navier–Stokes result but not released it. Both groups credit the underlying program to Córdoba and Martínez-Zoroa, and neither is after the money: OpenAI says it will not claim the prize, and Buckmaster said he had no interest in it, only in the pair being credited as "part of the [mathematical] story" (as reported by Wikipedia). What is disputed is how the two efforts are connected.</p>
				<div class="columns">
					<div class="panel" style="--c: var(--accent)">
						<h3>Buckmaster's account</h3>
						<ul>
							<li>The forced route is "the route Luis and Diego opened and the one Levent and I had quietly chosen to attack. Almost nobody else I know of was working on it." Hearing "forced" was "a bright red flag".</li>
							<li>He was told "very little human input" had been used; during the call it emerged that a team had worked on the problem, starting with easier ones including Euler, and that the prompt shown to him had itself been written with Codex.</li>
							<li>OpenAI's first prompt, he says it was eventually agreed, had been sent "in the past few days, after information about our work had reached OpenAI." He asked whether the model had been trained on their Codex sessions and "did not get an answer."</li>
							<li>He was offered a sequenced release, or a paper by him alone presenting OpenAI's result; Bubeck wanted Alpöge removed from authorship. He declined.</li>
							<li>"I have not seen OpenAI's proof. … I do not know whether our data was used. I am not accusing anyone of anything."</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--blue)">
						<h3>OpenAI's account</h3>
						<ul>
							<li>The effort began on 1 September "after hearing a rumor which we later realized was related to Levent Alpöge, an Anthropic employee, and Tristan Buckmaster".</li>
							<li>"We (the researchers and the agents) did not see any of their work through any means until they released it publicly — in particular, no specific user data was accessed in order to solve this problem."</li>
							<li>It contacted the pair "to offer a concurrent release of our result and to recognize their priority in a joint announcement", believing they too had Navier–Stokes, and offered them the prompts and later the proof.</li>
							<li>10 September update: Buckmaster's Codex prompts over the preceding two months "could not have influenced the system in any way, including through training."</li>
							<li>"Our proofs also differ significantly. In the Euler case, Alpöge and Buckmaster proved a result with external forcing, while OpenAI's system proved a result without external forcing."</li>
						</ul>
					</div>
				</div>
				<p>According to Wikipedia's summary of the coverage, Sébastien Bubeck disputed parts of Buckmaster's version on X and apologised for his wording, Sam Altman said OpenAI had acted in good faith and that the methods "appear to be different", Alpöge replied that OpenAI's proof "looks more along the lines of another Euler blowup proof we had", and an OpenAI spokesperson later said no user inputs submitted after 3 July could have influenced the system.</p>
				<p>On the mathematical question of resemblance, the clearest later evidence is from people reading the paper. OpenAI's own introduction cites Córdoba–Martínez-Zoroa and describes its mechanism as "a different role for the amplified disturbances". Scientific American, after talking to several groups working through the paper, reported on 13 October that "the resemblance between the two groups' methods now seems merely skin-deep", quoting Gonzalo Cao-Labora: "When you go to the details, it is a different approach." The same article notes that some experts think a smaller, earlier OpenAI agent team did follow the program, and quotes Camillo De Lellis on the influence question: "I honestly don't see a factual resolution of this."</p>
				<div class="aside note">This page does not adjudicate priority. The Clay rules leave credit to the Institute's own process, which it calls deliberately unhurried. The documents above are what each side has put on the record.</div>
				<p>The wider reaction was about the profession as much as the proof. Tao worried that "even the rumor of someone working on a problem can trigger a massive amount of AI-powered effort to flatten it before the original research project has time to reach its full potential". Buckmaster called it "a Deep Blue-Kasparov moment" and asked for "serious and unhurried discussion". On 11 September Fields medallists published the open letter "A Severe Misalignment of AI in Mathematics" against treating open problems as benchmarks.</p>
			</section>

			<section id="lean">
				<h2><small>9</small>Lean is not the paper</h2>
				<p>On 6 October Alexander Bastounis, Fabian Circelli and Anders Hansen posted ${a(URL.audit, '"Navier-Stokes lost in translation"')}. Their target is the inference that translating a written proof into accepted Lean code validates the written argument. They distinguish producing <i>some</i> checked proof of an already-formalised theorem, without proof holes or extra axioms, from faithfully translating every definition, statement and argument. The first can establish the theorem while leaving mistakes in the original written proof undetected.</p>
				<blockquote class="q">Meeting the success criterion of (i) does not mean that the original NL proof is correct. Indeed, a full Lean compilation of the 'translation' does not guarantee a semantically faithful translation.<cite>Bastounis, Circelli, Hansen, arXiv:2610.08144, §1</cite></blockquote>
				<p>They then compare OpenAI's paper with the Lean code at commit f9e8bc5 and give two worked examples where the formal lemma is not the paper's lemma.</p>
				<div id="fig-audit"></div>
				<ul>
					<li><b>One more derivative in Lean.</b> In Lemma 8.6 the paper bounds the inverse of a transport operator on a 2D torus using four extra derivatives; the cited Lean results consistently use five. "The Lean code produced by OpenAI often has stronger conditions on bounds on the derivatives of various functions than the corresponding results in the NL paper."</li>
					<li><b>A different bound by a different argument.</b> In the uniqueness lemma 10.5, the paper's pressure-flux estimate (10.19) and the closest Lean declaration differ in form, in the inequalities used and in whether they hold for almost every ${tex`t`} or every ${tex`t`}.</li>
					<li><b>Possibly more.</b> They stress the two examples are not claimed to be the only ones, and for the Euler companion they predict that "the likelihood of substantial mistranslations is very high", without having checked it in the same detail.</li>
				</ul>
				<p>The audit does not claim that OpenAI's written proof is false. It identifies mismatches in intermediate statements and arguments; it does not provide an independent verification of the top-level formal theorem or its dependencies. Its conclusion is that a Lean certificate cannot replace review of the written argument. The authors also prove a general obstruction to automatically resolving ambiguities in arbitrary mathematical texts; that result does not make checking a particular, explicit theorem impossible.</p>
				<div class="aside">For a reader, the practical upshot is modest and important. A Lean certificate is excellent evidence that the formal statement is true, and that statement deserves its own check against the problem. The paper is a separate object: until someone has read it against the code, a weaker lemma in Lean can hide a gap in the prose, and the other way round.</div>
			</section>

			<section id="status">
				<h2><small>10</small>Where things stand</h2>
				<p>As of 29 October 2026:</p>
				<div class="columns">
					<div class="panel" style="--c: var(--accent)">
						<h3>Claimed, machine-checked, not yet refereed</h3>
						<ul>
							<li>Navier–Stokes breakdown with a smooth force, alternatives (C) and (D), every ${tex`\nu > 0`} (OpenAI)</li>
							<li>Unforced Euler blowup on ${tex`\R^3`} from smooth, compactly supported data (OpenAI)</li>
							<li>Euler, 2D Boussinesq and IPM blowup with smooth forcing (Buckmaster, Alpöge; IPM with Coiculescu)</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--green)">
						<h3>Still open</h3>
						<ul>
							<li>Alternatives (A) and (B): can an <i>unforced</i> 3D Navier–Stokes flow blow up, or do all stay smooth?</li>
							<li>Unforced blowup for hypodissipative Navier–Stokes; Buckmaster and Alpöge's smooth-forced version is announced, unreleased</li>
							<li>A human-readable account of OpenAI's whole argument</li>
						</ul>
					</div>
				</div>
				<p><b>Clay's process.</b> The Institute's statement of 11 September does not award anything: the prize rules "describe the process for evaluating what has been achieved and for assigning credit. The process is deliberately unhurried, but we will provide updates." Its Millennium Prize page now lists Navier–Stokes on its own under "Active problems", separate from both the unsolved problems and the solved Poincaré conjecture. Clay's president Martin Bridson stressed, in Nature's report as summarised by Wikipedia, that a solution must appear in peer-reviewed form and then be scrutinised further.</p>
				<p><b>Independent checking</b> is under way but unfinished. Within three weeks there were follow-ups that take the construction as their input: Cao, Chi and Nie show that blowup forces are dense in a weak topology; Constantin, Ignatova and Vicol prove that in constructions of this type the force can be neither zero near the singular point nor real analytic; Lei and Ren, calling OpenAI's work "a major advance", rewrote the profile construction in readable form, with the pulse part still to come. None of these is a referee's verdict, and the audit shows why the Lean build cannot stand in for one.</p>
				<p><b>The unforced problem</b> remains open. A counterexample must satisfy the initial-data and domain conditions of (A) or (B); blowup in one setting does not by itself establish a counterexample in the other. Removing the force from this construction would require a new argument: the paper constructs the force and flow together. For constructions satisfying the structural hypotheses of ${a('https://arxiv.org/abs/2609.20803', 'Constantin–Ignatova–Vicol')}, including the relevant Type II bounds and exact axisymmetry in the core, the force cannot vanish near the singular point or be spatially real analytic locally uniformly in time.</p>
				<p>Try a related demo in the lab: ${'<a href="' + BASE + 'lab/#vortex">leapfrogging vortex rings</a>'}.</p>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources</h2>
				<ol class="sources">
					<li>OpenAI, ${a(URL.openai, 'On the Navier–Stokes Millennium Prize Problem')}, 8 September 2026 (updated 10 September); ${a(URL.nsPaper, 'Finite time blowup for Navier–Stokes')}; ${a(URL.eulerPaper, 'Finite time blowup for the Euler equation')}; ${a(URL.repo, 'Lean repository openai/NavierStokesAndEuler')}.</li>
					<li>T. Buckmaster, ${a(URL.statement, 'statement')}, 7 September 2026; L. Alpöge, T. Buckmaster, ${a(URL.baEuler, 'Blowup for the Euler equations with smooth forcing')}, ${a(URL.baBous, 'Blowup for the Boussinesq equations with smooth forcing')}; L. Alpöge, T. Buckmaster, M. P. Coiculescu, ${a(URL.baIpm, 'arXiv:2609.16470')}.</li>
					<li>Clay Mathematics Institute, ${a(URL.clay, 'Navier–Stokes announcement')}, 11 September 2026; ${a(URL.clayProblems, 'The Millennium Prize Problems')}; C. L. Fefferman, ${a(URL.fefferman, 'Existence and smoothness of the Navier–Stokes equation')}.</li>
					<li>A. Bastounis, F. Circelli, A. C. Hansen, ${a(URL.audit, 'Navier-Stokes lost in translation: Why Lean verification of AI autoformalisation does not guarantee correct natural language proofs')}, arXiv:2610.08144, 6 October 2026.</li>
					<li>T. Tao, ${a(URL.tao, 'blog post')}, 7 September 2026, and ${a(URL.taoToot, 'Mathstodon threads')}, 8 September 2026.</li>
					<li>${a(URL.wiki, 'Wikipedia: Navier–Stokes priority controversy')} (for reported statements on X and in the press that are not available in primary form here); ${a(URL.unite, 'Unite.AI')}, 8 September 2026.</li>
					<li>K. Kakaes, ${a(URL.quanta, 'AI Has Solved One of Math\'s $1 Million Millennium Prize Problems')}, Quanta, 8 September 2026; J. Howlett, ${a(URL.sciam, 'OpenAI\'s blockbuster Navier-Stokes proof isn\'t what we thought it was')}, Scientific American, 13 October 2026.</li>
					<li>Follow-ups: S. Cao, Z. Chi, P. Nie, ${a('https://arxiv.org/abs/2609.10262', 'arXiv:2609.10262')}; P. Constantin, M. Ignatova, V. Vicol, ${a('https://arxiv.org/abs/2609.20803', 'arXiv:2609.20803')}; Z. Lei, X. Ren, ${a('https://arxiv.org/abs/2609.35406', 'arXiv:2609.35406')}.</li>
					<li>Background: J. Leray, Acta Math. 63 (1934); L. Caffarelli, R. Kohn, L. Nirenberg, CPAM 35 (1982); J. T. Beale, T. Kato, A. Majda, CMP 94 (1984); P. Constantin, P. Lax, A. Majda, CPAM 38 (1985); J. Nečas, M. Růžička, V. Šverák, Acta Math. 176 (1996); L. Escauriaza, G. Seregin, V. Šverák, Russian Math. Surveys 58 (2003); T. Tao, ${a('https://arxiv.org/abs/1402.0290', 'arXiv:1402.0290')}; T. Buckmaster, V. Vicol, ${a('https://arxiv.org/abs/1709.10033', 'arXiv:1709.10033')}; T. Elgindi, ${a('https://arxiv.org/abs/1904.04795', 'arXiv:1904.04795')}; D. Albritton, E. Brué, M. Colombo, ${a('https://arxiv.org/abs/2112.03116', 'arXiv:2112.03116')}; J. Chen, T. Hou, ${a('https://arxiv.org/abs/2210.07191', 'arXiv:2210.07191')}, ${a('https://arxiv.org/abs/2305.05660', 'arXiv:2305.05660')}; G. Luo, T. Hou, ${a('https://arxiv.org/abs/1310.0497', 'arXiv:1310.0497')}; D. Córdoba, L. Martínez-Zoroa, ${a('https://arxiv.org/abs/2309.08495', 'arXiv:2309.08495')}, ${a('https://arxiv.org/abs/2410.22920', 'arXiv:2410.22920')}; with F. Zheng, ${a('https://arxiv.org/abs/2308.12197', 'arXiv:2308.12197')}, ${a('https://arxiv.org/abs/2407.06776', 'arXiv:2407.06776')}; Y. Wang et al., ${a('https://arxiv.org/abs/2509.14185', 'arXiv:2509.14185')}.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">The numerical figures check analytic identities, core scaling laws or a resolved model solution. The residual lab is exact scalar algebra; the construction storyboard is a schematic; neither is a simulation or verification of the full blowup solution. The wave averages are computed by quadrature. Applications above are interpretive connections, with engineering references where applicable. Statements about the 2026 papers paraphrase their texts; quotations are verbatim from the cited sources.</p>
			</section>
		</article>
	</div>
	</main>
	${footHtml('navierstokes')}`;

SECTIONS.forEach(([id], i) => { app.querySelector(`#${id} h2 small`)!.textContent = String(i + 1); });

mountFigure('fig-ns2d', ns2dFigure);
mountFigure('fig-alternatives', alternativesFigure);
mountFigure('fig-zoom', zoomFigure);
mountFigure('fig-clm', clmFigure);
mountFigure('fig-bkm', bkmFigure);
mountFigure('fig-saga', sagaFigure);
mountFigure('fig-audit', auditFigure);
mountFigure('fig-residual', residualFigure);
mountFigure('fig-mechanism', mechanismFigure);
mountFigure('fig-waves', wavesFigure);

// Short instructions stay next to each visual; detailed methods remain in captions.
const guides: [string, string, string, string[], string[]][] = [
	['ns2d', '2D simulation', 'Choose a flow and press Play. Changing the flow or viscosity restarts the simulation. Smooth two-dimensional flows do not blow up.', ['Energy, enstrophy and maximum vorticity relative to their initial values'], ['Vorticity on the periodic square: amber anticlockwise, blue clockwise']],
	['alternatives', 'Theorem map', 'Select A, B, C or D to read its full statement and source below. Use the second view to compare related equations.', [], []],
	['zoom', 'Scaling illustration', 'This invented profile uses the paper’s core exponents. Move time remaining toward zero and compare rising speed with falling core energy. Both views use colour relative to their current peak.', ['Relative speed, core energy, L³ norm and Reynolds number as time remaining decreases'], ['The illustrative core in a fixed physical window', 'The same core in coordinates that shrink with it']],
	['clm', 'Toy model', 'Press Play to compare a numerical solution with the exact formula. The numerical curve stops when the grid no longer resolves the spike.', ['CLM vorticity: numerical solution and exact formula', 'Maximum CLM vorticity against the time remaining before its singularity'], []],
	['bkm', 'Euler continuation test', 'Choose a growth exponent to see whether its time integral converges. These prescribed rates illustrate a criterion; they do not construct fluid solutions.', ['Prescribed peak vorticity growth rates', 'Time integral of the prescribed vorticity rate, with numerical quadrature and exact formula'], []],
	['residual', 'Exact cancellation analogy', 'Compare an uncorrected, almost-cancelled, bounded, and smooth leftover as time runs out. The formulas are illustrative scalar balances, not a fluid solution.', ['Magnitudes of a growing positive term, the leftover after cancellation and its time derivative'], []],
	['mechanism', 'Construction storyboard', 'Select a stage or play through the construction. Open the technical view to connect each step to the momentum equation.', ['Schematic central vortex and annulus, with oscillatory pulse families at the selected construction stage'], []],
	['waves', 'Exact averaging example', 'Change the correlation between two zero-mean velocities. Their averaged product can be positive, zero or negative; the values are computed by quadrature.', ['Two zero-mean velocity components, their product and their mean momentum flux'], []],
	['saga', 'Source timeline', 'Use the event list or Previous and Next to read the chronology. Each event links to its sources.', [], []],
	['audit', 'Audit examples', 'Compare the written and Lean factorisations, then change the derivative count to explore the Fourier sums. These examples concern intermediate arguments.', ['The incorrect written factorisation and the correct Lean factorisation of the audit polynomial', 'Fourier lattice partial sums for different derivative counts'], []],
];
for (const [id, kind, instruction, svgLabels, canvasLabels] of guides) {
	const root = app.querySelector<HTMLElement>(`#fig-${id} .fig`);
	if (!root) continue;
	const title = root.querySelector<HTMLElement>('.fig-head span')!;
	title.id = `ns-${id}-title`;
	root.setAttribute('aria-labelledby', title.id);
	const hint = document.createElement('p');
	hint.className = 'figure-guide';
	hint.id = `ns-${id}-help`;
	const tag = document.createElement('strong');
	tag.textContent = kind;
	hint.append(tag, ` ${instruction}`);
	if (svgLabels.length && id !== 'mechanism') {
		const scrollNote = document.createElement('span');
		scrollNote.className = 'chart-scroll-note';
		scrollNote.textContent = ' Scroll charts horizontally to read all labels on small screens.';
		hint.appendChild(scrollNote);
	}
	root.querySelector('.fig-head')!.after(hint);
	const controls = root.querySelector<HTMLElement>('.controls')!;
	controls.setAttribute('role', 'group');
	controls.setAttribute('aria-label', `${kind} controls`);
	controls.setAttribute('aria-describedby', hint.id);
	[...root.querySelectorAll<SVGSVGElement>('.fig-body svg')].filter(svg => !svg.closest('.zoom-grid, .katex')).forEach((svg, i) => {
		if (!svgLabels[i]) return;
		svg.setAttribute('role', 'img');
		svg.setAttribute('aria-label', svgLabels[i]);
		svg.closest('.split-panel')?.setAttribute('aria-label', `${kind}: ${svgLabels[i]}; scroll horizontally to read all labels`);
	});
	root.querySelectorAll('.zoom-grid svg').forEach(svg => svg.setAttribute('aria-hidden', 'true'));
	root.querySelectorAll('canvas').forEach((canvas, i) => {
		canvas.setAttribute('role', 'img');
		canvas.setAttribute('aria-label', canvasLabels[i]);
	});
}

coreHero(app.querySelector<HTMLElement>('.hero-thumb')!);
app.querySelectorAll('details.ns-technical').forEach(details => labelMath(details, details.querySelector('summary')!.textContent!));
trackReading(app, SECTIONS);
