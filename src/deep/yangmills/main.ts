import { mountNav } from '../../nav';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/yangmills';
import { heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { fourDFigure } from './figures/fourd';
import { gaugeFigure } from './figures/gauge';
import { holonomyFigure } from './figures/holonomy';
import { latticeFigure } from './figures/lattice';
import { runningFigure } from './figures/running';
import { wilsonFigure } from './figures/wilson';
import '../deep.css';
import './yangmills.css';

// Deep dive: the claimed existence of four-dimensional quantum Yang–Mills
// theory and QCD (OpenAI, announced 26 October 2026), shepherded by a group
// chaired by David Gross. Every figure runs a real SU(2) lattice gauge theory
// whose link variables are unit quaternions.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'yangmills')!;
mountNav('deep', null, 'timeline');

const OPENAI = 'https://openai.com/index/building-scientific-understanding-with-academic-communities/';
const KITP = 'https://www.kitp.ucsb.edu/sites/default/files/YM_working_group.pdf';
const CLAY = 'https://www.claymath.org/wp-content/uploads/2022/06/yangmills.pdf';
const UNITE = 'https://www.unite.ai/openai-says-its-models-produced-three-proofs-in-math-cs-and-physics/';
const AJ = 'https://www.aljazeera.com/economy/2026/10/27/ai-makes-discoveries-in-mathematics-computer-science-physics-openai-says';
const WOIT = 'https://www.math.columbia.edu/~woit/wordpress/?p=15948';
const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;

const SECTIONS: Sections = [
	['problem', 'Half of a Millennium problem'],
	['field', 'A field made of rotations'],
	['gauge', 'Gauge freedom'],
	['lattice', 'Wilson\'s lattice'],
	['confinement', 'Confinement and the area law'],
	['freedom', 'Asymptotic freedom'],
	['four', 'Four dimensions'],
	['hard', 'Why existence is hard'],
	['claim', 'The October 2026 claim'],
	['settle', 'What it would settle'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#yangmills">Timeline 2026</a> · Deep dive · Physics &amp; PDE · 26 October 2026</p>
			<h1>Yang–Mills and QCD exist</h1>
			<p class="dek">OpenAI says its models have proved that four-dimensional quantum Yang–Mills theory, and QCD with its quarks, exist as rigorous quantum field theories. The proofs run to 1,147 pages, a Lean formalization covers the pure Yang–Mills part, and none of it is public yet. The physicists shepherding it say the mass gap remains open.</p>
			<dl class="facts">
				<dt>Announced</dt><dd>${ext(OPENAI, 'Working with academic communities to build scientific understanding')} · OpenAI, 26 October 2026</dd>
				<dt>Shepherds</dt><dd>David J. Gross (chair), Michael R. Douglas, Arthur Jaffe, Igor R. Klebanov, Nikita Nekrasov</dd>
				<dt>Claim</dt><dd>Rigorous existence of interacting 4D gauge theories with fermions, including QCD; pure Yang–Mills existence as a subproblem, building on Balaban's constructive programme</dd>
				<dt>Not claimed</dt><dd>The mass gap Δ &gt; 0, the other half of the Clay problem; confinement</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="problem">
				<h2><small>1</small>Half of a Millennium problem</h2>
				<p class="lead">The strong nuclear force is described by a theory that nobody has been able to define mathematically.</p>
				<p>Quantum chromodynamics, QCD, is the Yang–Mills gauge theory of the group SU(3) coupled to quarks. Physicists compute with it every day: in perturbation theory at high energies, and numerically on lattices at low ones. What nobody had done is construct it, that is, prove that there is a mathematical object, a quantum field theory satisfying the standard axioms, of which all those calculations are approximations. In 2000 the Clay Mathematics Institute made this one of its seven Millennium Prize problems, in a description written by Arthur Jaffe and Edward Witten:</p>
				<blockquote class="ym-quote">Prove that for any compact simple gauge group G, a non-trivial quantum Yang–Mills theory exists on R<sup>4</sup> and has a mass gap Δ &gt; 0. Existence includes establishing axiomatic properties at least as strong as those cited in [45, 35].<cite>Jaffe and Witten, ${ext(CLAY, 'Quantum Yang–Mills theory')} (Clay problem description). [45] is Streater and Wightman's book, [35] Osterwalder and Schrader's axioms.</cite></blockquote>
				<p>There are two halves. <b>Existence</b>: build the theory, with a Hilbert space, a positive Hamiltonian and Lorentz invariance, and show it is not a free theory in disguise. <b>Mass gap</b>: show that every excitation of the vacuum costs at least some energy Δ &gt; 0, so that the force is short-ranged even though its classical field equations have massless waves. On 26 October 2026 OpenAI announced a proof of the first half, for pure Yang–Mills and for QCD. Nothing has been released to check. This page explains what the claim is about, with figures that run the theory itself, in its simplest non-trivial form: SU(2), whose elements are unit quaternions.</p>
				<div class="aside note">Every figure on this page computes what it shows: the lattice, the heat-bath sampler, the Wilson loops and the 4D runs are real Monte Carlo simulations in your browser, checked against exact results where exact results exist. The October claim itself cannot be checked by anyone outside the shepherding group yet; see <a href="#claim">section 9</a>.</div>
			</section>

			<section id="field">
				<h2><small>2</small>A field made of rotations</h2>
				<p>In 1954 Chen-Ning Yang and Robert Mills asked what would happen if the "isotopic spin" rotation that exchanges protons and neutrons could be chosen independently at every point of spacetime. Comparing two nearby points then needs a rule for carrying an internal frame from one to the other, and that rule is a new field. Electromagnetism is the case where the internal rotation is a phase, a unit complex number. Yang and Mills used SU(2), and SU(2) is exactly the group of unit quaternions:</p>
				<div class="ym-eq">q = w + x<b>i</b> + y<b>j</b> + z<b>k</b>, w² + x² + y² + z² = 1 &nbsp;⟷&nbsp; U = [[w − iz, −y − ix], [y − ix, w + iz]], ½ Tr U = w<br><small>SU(2) is the 3-sphere S³. Each q rotates 3-space by the angle 2 arccos w; q and −q give the same rotation.</small></div>
				<p>On a lattice the rule becomes concrete. Each <b>link</b> between neighbouring sites carries one unit quaternion U, the rotation you apply to the frame when you walk along it (and U⁻¹ when you walk back). Walk around the smallest closed loop, a square <b>plaquette</b>, and the frame need not come back as it was. The leftover rotation U<sub>p</sub> = U₁U₂U₃⁻¹U₄⁻¹ is the <b>holonomy</b>, the discrete form of the field strength F<sub>μν</sub>, the curvature of the connection. Since quaternions do not commute, the order matters, and that is where the gluons' self-interaction comes from: unlike photons, gluons carry the charge they respond to.</p>
				<div id="fig-holonomy"></div>
				<p>The site's <a href="${BASE}lab/#belt">belt trick</a> and <a href="${BASE}lab/#hopf">Hopf fibration</a> demos are about the same S³: a frame comes back unchanged after a 360° rotation, while the quaternion has gone from 1 to −1. The Wilson action below sees that difference. A plaquette with U<sub>p</sub> = −1 rotates the frame by 360°, which looks like nothing, yet it costs the maximal action 2β.</p>
			</section>

			<section id="gauge">
				<h2><small>3</small>Gauge freedom</h2>
				<p>The internal frame at each site is a convention. Rotating the convention at a site x by some g ∈ SU(2) changes every link touching it:</p>
				<div class="ym-eq">U<sub>xy</sub> → g<sub>x</sub> U<sub>xy</sub> g<sub>y</sub>⁻¹ &nbsp;&nbsp;⇒&nbsp;&nbsp; U<sub>p</sub> → g<sub>x</sub> U<sub>p</sub> g<sub>x</sub>⁻¹, &nbsp; ½ Tr U<sub>p</sub> unchanged</div>
				<p>Around a closed loop the g's cancel in pairs except at the base point, where the holonomy gets conjugated. Conjugation rotates a quaternion's axis but keeps its real part, so ½ Tr U<sub>p</sub> = Re U<sub>p</sub> is <b>gauge invariant</b>, and so is the trace of any closed loop. Everything physical is built from such traces. Try it:</p>
				<div id="fig-gauge"></div>
				<p>The axial-gauge button shows how much of the field is bookkeeping. On the 5 × 5 torus there are 50 links but 24 of them, a spanning tree, can be set to exactly 1. In two dimensions this goes further: on an infinite plane with an axial gauge, each remaining link determines one plaquette, so the plaquettes become independent random variables. That is why the 2D theory is exactly solvable, and the next figure uses it as a test.</p>
			</section>

			<section id="lattice">
				<h2><small>4</small>Wilson's lattice</h2>
				<p>In 1974 Kenneth Wilson defined gauge theory on a spacetime lattice with exactly these ingredients: quaternions on links, and an action that charges each plaquette for its curvature,</p>
				<div class="ym-eq">S[U] = β Σ<sub>p</sub> (1 − ½ Tr U<sub>p</sub>) = β Σ<sub>p</sub> (1 − Re U<sub>p</sub>), &nbsp;&nbsp; β = 4/g²<br><small>For small lattice spacing a this becomes the Yang–Mills action ¼ ∫ F<sup>a</sup><sub>μν</sub>F<sup>a</sup><sub>μν</sub> d⁴x. Quantum theory (in imaginary time) is the probability measure e<sup>−S[U]</sup> Π dU, each dU the uniform measure on S³.</small></div>
				<p>On a finite lattice this is an honest, finite-dimensional integral, so it can be sampled. Michael Creutz did exactly that for SU(2) in 1980 with a <b>heat bath</b>: visit each link, hold the others fixed, and redraw it from its exact conditional distribution. The links that share plaquettes with U add up to a quaternion A = kV (the "staple" sum), the link's weight is e<sup>βk Re(UV)</sup>, and X = UV has real part a₀ with density ∝ √(1 − a₀²) e<sup>βk a₀</sup>. The square root is the S³ measure, the exponential is the Boltzmann weight. Sample a₀, pick a random direction for the vector part, and set U = XV⁻¹. Creutz's method samples a₀ efficiently when βk is small; Kennedy and Pendleton's 1985 method when it is large. The figure uses both, plus <b>overrelaxation</b> (U → V⁻¹U⁻¹V⁻¹, which keeps the action fixed and moves the link as far as possible) to decorrelate faster.</p>
				<div id="fig-lattice"></div>
				<p>In two dimensions the plaquettes are independent, each with the single-link density at k = 1, so ⟨½ Tr U<sub>p</sub>⟩ = ∫ a e<sup>βa</sup>√(1−a²) da / ∫ e<sup>βa</sup>√(1−a²) da = I₂(β)/I₁(β), a ratio of modified Bessel functions. (The page computes the Bessel functions itself, by power series and asymptotic expansion, matched to 10<sup>−14</sup>. On the 16 × 16 torus the difference from the infinite-volume result is far below the statistical error.) The limits are instructive: β/4 at strong coupling, and 1 − 3/(2β) at weak coupling, which is equipartition, three quadratic modes per plaquette with ½ each of action β(1 − Re U<sub>p</sub>). The exact solution of 2D lattice gauge theory goes back to Migdal (1975), whose renormalization-group recursion becomes exact in two dimensions; Gross and Taylor (1993) showed that 2D QCD is a string theory.</p>
			</section>

			<section id="confinement">
				<h2><small>5</small>Confinement and the area law</h2>
				<p>Take a closed loop C, multiply the links around it and take ½ Tr: that is the <b>Wilson loop</b> W(C), gauge invariant like the plaquette. For an R × T rectangle it measures the energy of a static quark and antiquark held a distance R apart for a time T: W(R, T) ~ e<sup>−V(R)T</sup>. If W falls off with the <b>area</b>, W ~ e<sup>−σRT</sup>, then V(R) = σR grows without bound and the pair can never be separated. That is confinement, with string tension σ. Wilson showed it holds at strong coupling (small β) in any dimension.</p>
				<div id="fig-wilson"></div>
				<p>In two dimensions the area law is exact at every β, W = u<sup>RT</sup> with u = I₂/I₁, because each enclosed plaquette contributes an independent factor u. That also makes 2D a weak test: there, even electromagnetism confines, since in one space dimension the Coulomb potential is already linear. The real question is four dimensions, at weak coupling, which is where the continuum lives. There the abelian theory does <i>not</i> confine: Guth (1980) and Fröhlich and Spencer (1982) proved that 4D U(1) lattice gauge theory has a Coulomb phase at large β. For SU(2) and SU(3), simulations show the area law persisting at all β, with no phase transition in between. Nobody has proved it.</p>
				<div class="aside">The Creutz ratio χ(R, R) combines four loops so that perimeter and corner contributions cancel, leaving σ. In 2D it equals σ exactly for every R; in 4D it converges to σ only as R grows, and the difficulty is that W is then exponentially small and buried in noise. The hollow points in the figure are the same problem in miniature.</div>
			</section>

			<section id="freedom">
				<h2><small>6</small>Asymptotic freedom</h2>
				<p>In 1973 David Gross and Frank Wilczek, and independently David Politzer, found that in non-abelian gauge theories the effective coupling <i>decreases</i> at short distances. Gluon self-interactions overwhelm the screening by virtual quarks unless there are too many quark flavours. This explained why quarks look nearly free inside protons when struck hard, made QCD the theory of the strong force, and earned the three the 2004 Nobel Prize.</p>
				<div class="ym-eq">μ dg/dμ = −b₀g³ − b₁g⁵ + …, &nbsp; b₀ = (11N/3 − 2n<sub>f</sub>/3)/(16π²), &nbsp; b₁ = (34N²/3 − 10Nn<sub>f</sub>/3 − (N²−1)n<sub>f</sub>/N)/(16π²)²<br><small>SU(N) with n<sub>f</sub> Dirac fermions in the fundamental representation. For SU(3): b₀ &gt; 0 as long as n<sub>f</sub> ≤ 16.</small></div>
				<p>For the mathematician, asymptotic freedom is what makes existence plausible. A continuum limit means sending the lattice spacing a to zero while physical quantities stay fixed, and the coupling at the cutoff scale must then run to zero logarithmically: β = 4/g² → ∞. Short distances are weakly coupled and therefore controllable, at least in principle, by perturbative estimates. OpenAI's announcement puts it plainly: "Asymptotic freedom is also the key mechanism underlying the existence of these theories as mathematically rigorous objects."</p>
				<div id="fig-running"></div>
				<p>The price shows on the right. The lattice spacing shrinks exponentially in β, roughly halving each time β grows by 0.26 for SU(2), and the number of sites needed for a fixed physical volume grows as a<sup>−4</sup>. Lattice QCD lives with this by extrapolating. A proof has to control it uniformly, at every scale at once.</p>
			</section>

			<section id="four">
				<h2><small>7</small>Four dimensions</h2>
				<p>In four dimensions there is no exact solution, so everything rests on simulation, and the same quaternion heat bath works unchanged: each link now sits in six plaquettes instead of two. Creutz's 1980 simulations of exactly this system showed both regimes in one calculation: area-law confinement at strong coupling, and, beyond a crossover near β ≈ 2.2, a string tension scaling with β the way asymptotic freedom predicts. That was the first strong numerical evidence that confinement survives into the continuum.</p>
				<div id="fig-fourd"></div>
				<p>Modern lattice computations go much further: improved actions, controlled continuum and infinite-volume extrapolations, and the spectrum of <b>glueballs</b>, the particles of pure Yang–Mills. For SU(3), Morningstar and Peardon (1999) found the lightest, a 0<sup>++</sup> state, at 1730 ± 50 ± 80 MeV. A massive lightest particle is the mass gap seen numerically. The committee's statement summarises what the lattice community has achieved: "strong evidence for the existence of the continuum limit of the quantum Yang-Mills theory, for confinement and the mass gap, as well as accurate calculations of hadronic masses." Evidence, not proof: every simulation has a nonzero spacing and a finite box.</p>
			</section>

			<section id="hard">
				<h2><small>8</small>Why existence is hard</h2>
				<p>"Exists" has a precise meaning. Osterwalder and Schrader (1973, 1975) gave axioms for Euclidean correlation functions (regularity, Euclidean invariance, symmetry, clustering and, crucially, <b>reflection positivity</b>) under which one can reconstruct a relativistic quantum theory with a Hilbert space and a positive Hamiltonian: the Wightman axioms. Wilson's lattice theory is reflection positive (Osterwalder and Seiler, 1978), which is a large part of why it is the natural starting point. What it lacks is rotation invariance and a continuum. So a construction has to:</p>
				<ul>
					<li>take the lattice spacing to zero with β(a) → ∞ as asymptotic freedom dictates, and show that gauge-invariant correlation functions converge;</li>
					<li>show that the limit recovers full Euclidean (hence Lorentz) invariance and keeps reflection positivity;</li>
					<li>take the volume to infinity, from a torus T⁴ to R⁴;</li>
					<li>show the result is <b>non-trivial</b>: not a free field theory.</li>
				</ul>
				<p>The last point is not pedantry. The other natural 4D candidate, φ⁴ theory, does have continuum limits, but they are free fields: Aizenman (1982) proved this in more than four dimensions, and Aizenman and Duminil-Copin (2021) at four. Jaffe and Witten wrote in 2000: "at present we do not know any non-trivial relativistic field theory that satisfies the Wightman (or any other reasonable) axioms in four dimensions." The Clay description also specifically excludes "weak-existence (compactness)", that is, extracting a convergent subsequence without establishing the limit's properties, as a solution of the existence part.</p>
				<p>The most serious attack was <b>Tadeusz Balaban</b>'s. In a long series of papers in the 1980s he developed a rigorous renormalization group for lattice gauge theories: integrate out short-distance fluctuations block by block, rescale, and prove that the resulting effective actions stay under control uniformly in the lattice spacing. This is <b>ultraviolet stability</b>, first in three dimensions and then in four, where it needs asymptotic freedom to control the flow and separate estimates for large field values. Jaffe and Witten called the 4D extension "a qualitative breakthrough", while noting what was still missing: "These results need to be extended to the study of expectations of gauge-invariant functions of the fields." Separately, Magnen, Rivasseau and Sénéor (1993) constructed the Schwinger functions of 4D SU(2) Yang–Mills with an infrared cutoff. Neither reached a theory on R⁴ satisfying the axioms.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Status</th></tr>
					<tr><td>1954</td><td>Yang–Mills: non-abelian gauge fields (classical)</td><td class="bound">theory</td></tr>
					<tr><td>1973</td><td>Gross–Wilczek, Politzer: asymptotic freedom. Osterwalder–Schrader: Euclidean axioms (1973, 1975)</td><td class="bound">perturbative</td></tr>
					<tr><td>1974</td><td>Wilson: lattice gauge theory, area law at strong coupling</td><td class="bound">lattice</td></tr>
					<tr><td>1975</td><td>Migdal: renormalization-group recursion, exact in 2D</td><td class="bound">2D exact</td></tr>
					<tr><td>1978</td><td>Osterwalder–Seiler: reflection positivity of lattice gauge theories</td><td class="bound">rigorous</td></tr>
					<tr><td>1980</td><td>Creutz: Monte Carlo SU(2), confinement and asymptotic scaling together. Guth: 4D U(1) has a non-confining phase (Fröhlich–Spencer, 1982)</td><td class="bound">numerical · rigorous</td></tr>
					<tr><td>1985–89</td><td>Balaban: ultraviolet stability and renormalization group for lattice gauge theories in 3D and 4D</td><td class="bound">rigorous, partial</td></tr>
					<tr><td>1993</td><td>Magnen–Rivasseau–Sénéor: 4D SU(2) with an infrared cutoff. Gross–Taylor: 2D QCD is a string theory</td><td class="bound">rigorous, partial</td></tr>
					<tr><td>1999</td><td>Morningstar–Peardon: SU(3) glueball spectrum, lightest 0<sup>++</sup> at 1730(50)(80) MeV</td><td class="bound">numerical</td></tr>
					<tr><td>2000</td><td>Jaffe–Witten: the Clay Millennium problem</td><td class="bound">open</td></tr>
					<tr><td>2004</td><td>Douglas: report on the status of the problem</td><td class="bound">open</td></tr>
					<tr><td>2018–24</td><td>Chatterjee: "Yang–Mills for probabilists"; Cao–Chatterjee: a state space for 3D Yang–Mills</td><td class="bound">rigorous, partial</td></tr>
					<tr><td>2026</td><td>Douglas: review in Nature Reviews Physics</td><td class="bound">open</td></tr>
					<tr class="now"><td>2026</td><td>OpenAI: existence of 4D pure Yang–Mills and QCD, building on Balaban</td><td class="bound">claimed, unreleased</td></tr>
				</table>
			</section>

			<section id="claim">
				<h2><small>9</small>The October 2026 claim</h2>
				<p>OpenAI announced three results on 26 October 2026: a proof of the local smoothing conjecture in all dimensions (hence Kakeya and restriction), a refutation of the Exponential Time Hypothesis, and the physics result. For each it asked outside experts to "act as shepherds", and each group chose a different release. For physics, the post says the group "decided to hold off on releasing the AI-produced artifacts and instead work on writing it up themselves." The claim, in OpenAI's words:</p>
				<blockquote class="ym-quote">a mathematically rigorous existence proof of certain interacting quantum field theories containing gauge fields and fermions in four dimensions, including Quantum Chromodynamics (QCD) and a unified completion of the Standard Model of particle physics. Our work builds on Balaban's approach in constructive quantum field theory. As a subproblem, this work also includes a proof of the existence of pure Yang–Mills theory, which is part of the Quantum Yang–Mills Theory Clay Mathematics Institute Millennium Prize problem.<cite>OpenAI, ${ext(OPENAI, 'Working with academic communities to build scientific understanding')}, 26 October 2026</cite></blockquote>
				<p>The "unified completion" is there because the Standard Model as a whole is not asymptotically free: its U(1) hypercharge coupling grows at short distances. The post says the proof "pertains to the simplest grand unified theory that includes the gauge fields and fermions of the Standard Model (as the Standard Model itself cannot be extrapolated to arbitrarily short distances)"; it does not name the theory.</p>
				<table class="history">
					<tr><th>Date</th><th>Event (2026)</th><th>Source</th></tr>
					<tr><td>9 Sep</td><td>Models produce a natural-language proof of Yang–Mills existence</td><td class="bound">OpenAI</td></tr>
					<tr><td>18 Sep</td><td>Models produce the proof for QCD</td><td class="bound">OpenAI</td></tr>
					<tr><td>16 Oct</td><td>Lean formalization of Yang–Mills existence finished; David Gross asked to "assume custody of the proof"; he then chose the rest of the committee</td><td class="bound">OpenAI · committee</td></tr>
					<tr class="now"><td>26 Oct</td><td>Announcement. The committee's statement (dated October 2026) is hosted by the KITP</td><td class="bound">OpenAI · committee</td></tr>
				</table>
				<p>The shepherding committee's statement is the most informative document so far. It credits Balaban explicitly and draws the line around the result:</p>
				<blockquote class="ym-quote">Balaban's ideas were among the important elements that recently enabled OpenAI to follow the theory all the way to infinite distances and prove the existence of its proper continuum limit. But confinement and the mass gap remain very important open challenges.<cite>Douglas, Gross (chair), Jaffe, Klebanov, Nekrasov, ${ext(KITP, 'Proof by OpenAI of the Existence of Quantum Yang-Mills theory: statement by the shepherding committee')}, October 2026</cite></blockquote>
				<p>On verification the committee says: "Before we release it, we would like to be convinced that it is correct." Its first step is "to check that the definitions and problem statement correspond with those which are standard in physics and mathematics, and that the formalization aligns with the informal treatment. Once this validation is done, we will release the Lean proof." Afterwards it plans to release its assessment "together with the full 1147-page LLM proofs." OpenAI's post states that the Lean formalization covers Yang–Mills existence; it does not say whether the QCD proof was formalized.</p>
				<div class="aside note">Status on this site's ladder: <b>announced</b>, and <b>formalized</b> in Lean according to OpenAI, but the formalization is not public. Nobody outside the group can check the proof, the definitions or the Lean statement, and it is not published. The physics result is the only one of the three with no public artifact. Peter Woit criticised this on his blog ("From this press release, it's hard to know exactly what they're claiming to have proved"); in the discussion, John Baez raised two standard checks: a construction on a 4-torus would not by itself reach R⁴, and the limit must be shown to be genuinely Yang–Mills rather than a free theory.</div>
			</section>

			<section id="settle">
				<h2><small>10</small>What it would settle</h2>
				<div class="columns three">
					<div class="panel" style="--c: var(--green)">
						<h3>Would settle, if it holds up</h3>
						<ul>
							<li>The first non-trivial relativistic quantum field theory in four dimensions shown to satisfy the axioms (in 2000 Jaffe and Witten knew of none)</li>
							<li>That pure Yang–Mills and QCD are mathematically well-defined, not only as perturbation series or lattice extrapolations</li>
							<li>That the continuum limit of Wilson's lattice theory exists, which lattice QCD has always assumed</li>
							<li>Asymptotic freedom as a rigorous mechanism, through a renormalization group in the line Balaban started</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--red)">
						<h3>Would not settle</h3>
						<ul>
							<li>The mass gap Δ &gt; 0, the second half of the Clay problem: "confinement and the mass gap remain very important open challenges" (committee)</li>
							<li>Confinement: the area law in 4D at weak coupling</li>
							<li>Chiral symmetry breaking in QCD</li>
							<li>The Millennium Prize, which asks for existence <i>and</i> the gap</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--blue)">
						<h3>Still to be seen</h3>
						<ul>
							<li>Which gauge groups the pure Yang–Mills proof covers (Clay asks for every compact simple G)</li>
							<li>In what sense the theory exists: which axioms, on R⁴ or a torus, with non-triviality</li>
							<li>Whether the Lean definitions match the standard ones, the committee's first task</li>
							<li>Whether the QCD proof is formalized</li>
							<li>A human-readable account of 1,147 pages</li>
						</ul>
					</div>
				</div>
				<p>If the result stands, "does Yang–Mills have a mass gap?" becomes a question about a specific, constructed object instead of a theory nobody could define. In a finite box the spectrum is discrete and a gap above the vacuum is automatic; the Clay problem asks that it survive the continuum and infinite-volume limits. Jaffe and Witten expected the two halves to be entangled: a uniform gap for finite-volume approximations "may play a fundamental role in the proof of existence of the infinite-volume limit." Whether the new proof reaches R⁴ without one, as the committee's phrase "all the way to infinite distances" may suggest, is among the first things readers will want to know.</p>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources</h2>
				<ol class="sources">
					<li>OpenAI, ${ext(OPENAI, 'Working with academic communities to build scientific understanding')}, 26 October 2026: the claim, the dates (9 Sep, 18 Sep, 16 Oct), the shepherds, the release decision.</li>
					<li>M. R. Douglas, D. J. Gross (chair), A. Jaffe, I. R. Klebanov, N. Nekrasov, ${ext(KITP, 'Proof by OpenAI of the Existence of Quantum Yang-Mills theory: statement by the shepherding committee')}, KITP, October 2026: custody, verification plan, 1,147 pages, mass gap and confinement open.</li>
					<li>${ext(UNITE, 'Unite.AI: OpenAI says its models produced three proofs in math, CS and physics')}, 26 October 2026. ${ext(AJ, 'Al Jazeera: AI makes discoveries in mathematics, computer science, physics, OpenAI says')}, 27 October 2026.</li>
					<li>P. Woit, ${ext(WOIT, 'Not Even Wrong')}, 26 October 2026 (critical commentary and discussion).</li>
					<li>A. Jaffe, E. Witten, ${ext(CLAY, 'Quantum Yang–Mills theory')}, Clay Mathematics Institute problem description (2000).</li>
					<li>C. N. Yang, R. L. Mills, Conservation of isotopic spin and isotopic gauge invariance, Phys. Rev. 96 (1954). D. J. Gross, F. Wilczek, Phys. Rev. Lett. 30, 1343 (1973); H. D. Politzer, Phys. Rev. Lett. 30, 1346 (1973).</li>
					<li>K. G. Wilson, Confinement of quarks, Phys. Rev. D 10 (1974). M. Creutz, Monte Carlo study of quantized SU(2) gauge theory, Phys. Rev. D 21 (1980). A. D. Kennedy, B. J. Pendleton, Phys. Lett. B 156 (1985).</li>
					<li>K. Osterwalder, R. Schrader, Comm. Math. Phys. 31 (1973), 42 (1975). K. Osterwalder, E. Seiler, Gauge theories on the lattice, Ann. Phys. 110 (1978).</li>
					<li>T. Balaban, Comm. Math. Phys. 102 (1985) (3D ultraviolet stability); 109 (1987) (renormalization group in 4D) and later papers in the series.</li>
					<li>J. Magnen, V. Rivasseau, R. Sénéor, Construction of YM₄ with an infrared cutoff, Comm. Math. Phys. 155 (1993).</li>
					<li>A. A. Migdal, Recursion equations in gauge field theories, JETP 42 (1975). D. J. Gross, W. Taylor, Two-dimensional QCD is a string theory, Nucl. Phys. B 400 (1993).</li>
					<li>A. Guth, Phys. Rev. D 21 (1980); J. Fröhlich, T. Spencer, Comm. Math. Phys. 83 (1982): the Coulomb phase of 4D U(1).</li>
					<li>M. Aizenman, Comm. Math. Phys. 86 (1982); M. Aizenman, H. Duminil-Copin, Ann. of Math. 194 (2021): triviality of φ⁴.</li>
					<li>C. Morningstar, M. Peardon, Glueball spectrum from an anisotropic lattice study, Phys. Rev. D 60, 034509 (1999).</li>
					<li>S. Chatterjee, ${ext('https://arxiv.org/abs/1803.01950', 'Yang–Mills for probabilists')} (2018); S. Cao, S. Chatterjee, ${ext('https://arxiv.org/abs/2111.12813', 'A state space for 3D Euclidean Yang–Mills theories')}.</li>
					<li>M. R. Douglas, The Yang–Mills Millennium problem, Nat. Rev. Phys. 8, 86–97 (2026).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Figures compute what they show. The heat-bath sampler was checked against the exact density (χ² per bin ≈ 1 for βk from 0.1 to 30); the 2D plaquette and Wilson loops agree with I₂/I₁ and (I₂/I₁)<sup>RT</sup> within statistical errors over several seeds; gauge invariance holds to 10<sup>−15</sup>; the 4D plaquette at β = 2.5 (0.653) agrees with standard values. The 2026 facts are taken only from the documents above; the AI-produced proofs themselves are not available.</p>
			</section>
		</article>
	</div>
	<footer class="deep-foot"><a href="${BASE}timeline/#yangmills">← Back to the timeline</a></footer>`;

mountFigure('fig-holonomy', holonomyFigure);
mountFigure('fig-gauge', gaugeFigure);
mountFigure('fig-lattice', latticeFigure);
mountFigure('fig-wilson', wilsonFigure);
mountFigure('fig-running', runningFigure);
mountFigure('fig-fourd', fourDFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
