import { mountNav } from '../../nav';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/kls';
import { heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { ballWalkFigure } from './figures/ballwalk';
import { cutsFigure } from './figures/cuts';
import { historyFigure } from './figures/history';
import { iterationFigure } from './figures/iteration';
import { localizeFigure } from './figures/localize';
import { spectralFigure } from './figures/spectral';
import { thinShellFigure } from './figures/thinshell';
import '../deep.css';
import './kls.css';

// Deep dive: the Kannan–Lovász–Simonovits conjecture, proved in October 2026 by
// Song–Zhang (arXiv:2610.01447) and Bizeul–Klartag–Lehec (arXiv:2610.05474)

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'kls')!;
mountNav('deep', null, 'timeline');

const SZ = 'https://arxiv.org/abs/2610.01447';
const BKL = 'https://arxiv.org/abs/2610.05474';
const BK = 'https://arxiv.org/abs/2610.07728';
const LET = 'https://arxiv.org/abs/2607.24164';
const MSR = 'https://www.microsoft.com/en-us/research/blog/solving-a-31-year-old-grand-challenge-in-mathematics-the-kls-conjecture/';
const LEAN = 'https://github.com/HongruZhao/KLS500';
const a = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

const SECTIONS: Sections = [
	['problem', 'Cutting a convex body in two'],
	['conjecture', 'The conjecture, precisely'],
	['sampling', 'Why algorithms care'],
	['shell', 'Thin shells and slices'],
	['history', 'Thirty-one years of bounds'],
	['localization', 'Stochastic localization'],
	['proof', 'The October proofs'],
	['found', 'How it was found'],
	['status', 'Status and consequences'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#kls">Timeline 2026</a> · Deep dive · Geometry · 4 October 2026</p>
			<h1>The KLS conjecture</h1>
			<p class="dek">Cut a convex body in two so that the cut is as small as possible relative to the smaller piece. In 1995 Kannan, Lovász and Simonovits predicted that a flat cut is always nearly the best, by a factor that does not grow with the dimension. In October 2026 two groups proved it, both with heavy use of AI tools.</p>
			<dl class="facts">
				<dt>Papers</dt><dd>${a(SZ, 'An O(1) Bound for the KLS Constant')} · 140 pages · v1 1 Oct, v2 4 Oct<br>${a(BKL, 'Presenting a proof of the Kannan–Lovász–Simonovits conjecture')} · 32 pages · 4 Oct</dd>
				<dt>Authors</dt><dd>Zhao Song (independent researcher), Xinzhi Zhang (Microsoft Research) · Pierre Bizeul, Boaz Klartag, Joseph Lehec</dd>
				<dt>Result</dt><dd><span class="m">C_P(μ) ≤ C</span> and <span class="m">ψ_n ≤ C</span> for every isotropic log-concave μ on ℝⁿ, with C independent of n</dd>
				<dt>AI</dt><dd>Song–Zhang: over 100 approaches explored with AI tools, the authors choosing which to pursue. Bizeul–Klartag–Lehec: "most proofs and mathematical ideas" found by ChatGPT</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="problem">
				<h2><small>1</small>Cutting a convex body in two</h2>
				<p class="lead">Take a convex body, a shape without dents. Cut it into two pieces. How small can the cut be, compared with the smaller of the two pieces?</p>
				<p>The ratio <b>cut area ÷ smaller volume</b> is the cost of a cut; in the plane it is cut length ÷ smaller area. A cheap cut is a bottleneck: little surface separating a lot of mass. A dumbbell has one at its neck. A convex body cannot have a neck, but it can be long, and then a short cut across its long axis is cheap. The best cut of any shape, curved or straight, defines the body's <b>Cheeger constant</b>.</p>
				<p>The conjecture is a claim about which cut wins. For a convex body the cheapest cut is always, up to a constant factor, a straight one: a hyperplane. In the plane or in space that is not hard to believe, and it is easy to check. The figure halves a polygon with a straight line in every direction and measures each cut exactly.</p>
				<div id="fig-cuts"></div>
				<p>The figure already contains a fact that holds in every dimension. Measure the cost of a straight halving cut against the spread σ<sub>θ</sub> of the body across it and you always get a number between 1/√3 and √2: the shadow of a convex body on a line has a log-concave density, and for one-dimensional log-concave densities that range is a classical fact. So among straight cuts the cheapest one runs across the direction of largest spread, and its cost is about 1/σ<sub>max</sub>.</p>
				<p>What is not visible in two dimensions is the hard part. In ℝⁿ a curved cut has far more freedom than a hyperplane, and the conjecture asks for a constant that works for every n at once, for n = 3 and for n = 10<sup>9</sup>. In the 1995 paper Kannan, Lovász and Simonovits could only guarantee that curved cuts are at most a factor of about √n better. Closing that gap took 31 years.</p>
			</section>

			<section id="conjecture">
				<h2><small>2</small>The conjecture, precisely</h2>
				<p>The modern statement is about <b>log-concave</b> probability measures: densities of the form e<sup>−V</sup> with V convex. Uniform measures on convex bodies are log-concave (V is 0 inside and +∞ outside), and so are Gaussians. A measure is <b>isotropic</b> if its mean is 0 and its covariance is the identity; any convex body can be put in isotropic position by an affine map, which fixes the scale in every direction.</p>
				<div class="kls-eq"><small>Cheeger constant and the KLS constant</small>h(μ) = inf over sets A of μ⁺(A) / min(μ(A), 1 − μ(A)),  ψ_μ = 1 / h(μ)<br>ψ_n = sup { ψ_μ : μ isotropic log-concave on ℝⁿ }<br><small style="margin-top:8px">KLS conjecture (1995)</small>ψ_n ≤ C for a universal constant C</div>
				<p>Here μ⁺(A) is the boundary measure of A, the surface area of the cut weighted by the density. Isotropic position matters: it makes the best flat cut cost about 1, so the conjecture says no curved cut is cheaper than that by more than a fixed factor. In the original geometric language: <i>the isoperimetric inequality in a convex body is saturated, up to a universal constant, by half-spaces</i>.</p>
				<p>Three formulations turn out to be equivalent, up to changing the constants, by work of Cheeger, Buser, Ledoux, Gromov and V. Milman, and E. Milman:</p>
				<ul>
					<li><b>Isoperimetry.</b> Every cut A of a convex body K has surface Vol<sub>n−1</sub>(∂A ∩ K) ≥ c · min(Vol(A ∩ K), Vol(K \\ A)), for K isotropic.</li>
					<li><b>Poincaré inequality.</b> Var f(X) ≤ C · E|∇f(X)|² for every smooth f. The best C is the Poincaré constant C<sub>P</sub>(μ), the inverse of the smallest non-zero eigenvalue of the Neumann Laplacian. For log-concave measures C<sub>P</sub> ≤ 4ψ<sub>μ</sub>² and ψ<sub>μ</sub>² ≤ π·C<sub>P</sub>.</li>
					<li><b>Concentration.</b> Every 1-Lipschitz function f with mean 0 has P(|f(X)| ≥ t) ≤ 2e<sup>−ct</sup>.</li>
				</ul>
				<p>The second form has a clean reading. Testing linear functions f(x) = ⟨x, u⟩ gives C<sub>P</sub>(μ) ≥ ‖Cov μ‖, the largest variance in any direction. The conjecture, now theorem, says this is sharp up to a constant for every log-concave measure: <span class="m">‖Cov μ‖ ≤ C_P(μ) ≤ C·‖Cov μ‖</span>. <b>The Poincaré constant of a log-concave measure is decided by linear functions.</b> The classical bound it improves on is Payne and Weinberger's C<sub>P</sub> ≤ diam(K)²/π² from 1960, which uses the diameter. For an isotropic cube or ball the squared diameter is of order n, and for an isotropic simplex of order n², while ‖Cov‖ = 1.</p>
				<p>The next figure computes all of these quantities on a grid: the Poincaré constant from the Laplacian's eigenvector, good curved cuts from its level sets, and the best straight cut. For every convex shape the cheapest cut costs about 1/σ<sub>max</sub>, as the conjecture says. The dumbbell shows what convexity buys: its neck is a cut far cheaper than its spread would suggest.</p>
				<div id="fig-spectral"></div>
				<div class="aside">In two dimensions none of this is surprising, and any fixed dimension gives some constant. The entire content of the conjecture is that the constant does not depend on n. A grid in the plane can show what the quantities are, not why they stay bounded in ℝ<sup>1000</sup>.</div>
			</section>

			<section id="sampling">
				<h2><small>3</small>Why algorithms care</h2>
				<p>The conjecture comes from computer science. In 1989 Dyer, Frieze and Kannan found the first polynomial-time algorithm to approximate the volume of a convex body in ℝⁿ given only a membership oracle. It had to be randomized: deterministic algorithms provably cannot approximate the volume within reasonable factors (Elekes; Bárány and Füredi). The randomness comes from <b>sampling</b>: to estimate a volume you need nearly uniform random points in the body, and you get them by running a random walk until it forgets where it started.</p>
				<p>The simplest is the <b>ball walk</b>: from x, pick a random point y within distance δ; move there if y is inside the body, otherwise stay. Its speed is governed by <b>conductance</b>, the smallest probability flow across any cut relative to the mass on the smaller side, and conductance is a discrete Cheeger constant. A body with a bottleneck has a cut with little flow across it, and the walk gets stuck on one side.</p>
				<div id="fig-ballwalk"></div>
				<p>Kannan, Lovász and Simonovits proved their isoperimetric bound with a <b>localization lemma</b>, which reduces inequalities in ℝⁿ to one-dimensional ones, in order to bound such conductances, and conjectured that the bound should be dimension-free. The KLS constant enters the running time of the samplers: for the ball walk in an isotropic body from a warm start, the number of steps is about n²ψ<sub>n</sub>², up to logarithmic factors. Lee and Vempala's bound ψ<sub>n</sub> ≲ n<sup>1/4</sup> gave O*(n<sup>2.5</sup>) steps; with ψ<sub>n</sub> bounded it is O*(n²). Similarly, Jia, Laddha, Lee and Vempala (2020) reduced putting a body in isotropic position to Õ(n³ψ²) oracle calls and volume computation to Õ(n<sup>3.5</sup>ψ² + n³/ε²).</p>
				<div class="aside note">For algorithms most of the gain had arrived earlier: since Chen (2021) and Klartag–Lehec (2022) the factor ψ<sub>n</sub> was already n<sup>o(1)</sup>, then polylogarithmic. A constant removes the last logarithmic factors. The conceptual news is that those factors are not needed.</div>
			</section>

			<section id="shell">
				<h2><small>4</small>Thin shells and slices</h2>
				<p>KLS sat at the top of a hierarchy of conjectures about high-dimensional convex bodies, each implied by the one above.</p>
				<ul>
					<li><b>Thin shell</b> (Anttila, Ball and Perissinaki; Bobkov and Koldobsky, early 2000s): for X isotropic log-concave, Var|X|² ≤ Cn, so |X| = √n ± O(1). Almost all the mass lies in a thin spherical shell. KLS implies it at once, by applying the Poincaré inequality to f(x) = |x|²: Var|X|² ≤ 4C<sub>P</sub>·E|X|² = 4C<sub>P</sub>·n.</li>
					<li><b>Slicing</b> (Bourgain, 1980s): every convex body of volume 1 has a hyperplane section of area at least a universal constant. Eldan and Klartag (2011) showed thin shell implies slicing; Ball and Nguyen (2012) gave a more direct route from KLS.</li>
				</ul>
				<p>Both lower rungs fell before KLS. Klartag and Lehec resolved the slicing problem in December 2024, building on a bound of Guan, and Bizeul gave a second proof weeks later. Klartag and Lehec settled thin shell in 2025, and Chen and Klartag obtained the sharp Var|X|² ≤ 8n, with equality for independent exponential coordinates. A partial converse was known since Eldan (2013): thin shell implies KLS up to polylogarithmic factors. By mid-2026, only the top rung was open.</p>
				<div id="fig-thinshell"></div>
				<p>The right half of the figure is the input that turned out to matter. On 27 July 2026 Brayden Letwin posted ${a(LET, 'The KLS constant is O(log<sup>1/4</sup> n)')}, built on the quadratic-form inequality <span class="m">Var(XᵀMX) ≤ 2·E|∇(XᵀMX)|² = 8·tr(M²)</span> for isotropic log-concave X and every symmetric M: KLS for quadratic polynomials. Combined with Klartag's improved Lichnerowicz inequality it gives C<sub>P</sub> ≲ √log n, so ψ<sub>n</sub> ≲ log<sup>1/4</sup> n. Both October proofs start here.</p>
			</section>

			<section id="history">
				<h2><small>5</small>Thirty-one years of bounds</h2>
				<p>The table follows the one in Song and Zhang's paper. All bounds are on ψ<sub>n</sub> up to a universal constant factor; Poincaré bounds are their squares.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Bound on ψ<sub>n</sub></th></tr>
					<tr><td>1995</td><td>Kannan–Lovász–Simonovits: the conjecture, and a bound via their localization lemma</td><td class="bound">√n</td></tr>
					<tr><td>2011</td><td>Bobkov; Guédon–Milman: via thin-shell estimates</td><td class="bound">n^(5/12)</td></tr>
					<tr><td>2013</td><td>Eldan: stochastic localization; thin shell implies KLS up to polylog</td><td class="bound">n^(1/3) √log n</td></tr>
					<tr><td>2017</td><td>Lee–Vempala (Annals 2024): a simpler localization, controlling the covariance directly</td><td class="bound">n^(1/4)</td></tr>
					<tr><td>2021</td><td>Chen: the first subpolynomial bound</td><td class="bound">exp(C√(log n · log log n))</td></tr>
					<tr><td>2022</td><td>Klartag–Lehec: the first polylogarithmic bound</td><td class="bound">log⁵ n</td></tr>
					<tr><td>2022</td><td>Jambulapati–Lee–Vempala: a smaller exponent</td><td class="bound">log^3.2226 n</td></tr>
					<tr><td>2023</td><td>Klartag: improved log-concave Lichnerowicz inequality</td><td class="bound">√log n</td></tr>
					<tr><td>2026</td><td>Letwin (27 July): the quadratic-form inequality</td><td class="bound">log^(1/4) n</td></tr>
					<tr><td>2026</td><td>Song–Zhang v1 (1 October): iterated logarithms</td><td class="bound">4^(log*(n+2))</td></tr>
					<tr class="now"><td>2026</td><td>Song–Zhang v2 and Bizeul–Klartag–Lehec (4 October); Balasubramanian–Kasiviswanathan (6 October, claimed C<sub>P</sub> ≤ 25)</td><td class="bound">O(1)</td></tr>
				</table>
				<div id="fig-history"></div>
				<p>Here log* n is the number of times you must take a natural logarithm to get from n down to 1; it is at most 4 for every n up to about 10<sup>1656520</sup>. A 4<sup>log* n</sup> bound is not constant, but in any physical sense it might as well be. The step from there to a true constant took three days.</p>
			</section>

			<section id="localization">
				<h2><small>6</small>Stochastic localization</h2>
				<p>Almost every advance since 2013 runs through Ronen Eldan's <b>stochastic localization</b>. The idea is to deform the measure μ, randomly and gradually, into something simple, in a way that is fair on average. In the version used by Lee and Vempala, at time t the measure is</p>
				<div class="kls-eq">μ_t(dx) ∝ exp(⟨c_t, x⟩ − t|x|²/2) μ(dx),   dc_t = a_t dt + dW_t<br><small style="margin-top:6px">a_t = barycentre of μ_t, A_t = covariance of μ_t, W_t a Brownian motion</small></div>
				<p>Three properties make it useful:</p>
				<ol class="kls-steps">
					<li><b>It is fair.</b> For every set E, μ<sub>t</sub>(E) is a martingale, so its average over the randomness stays μ(E) forever.</li>
					<li><b>It becomes simple.</b> The factor e<sup>−t|x|²/2</sup> makes μ<sub>t</sub> more log-concave than a Gaussian of variance 1/t, and such measures satisfy Gaussian isoperimetry at scale 1/√t: any cut costs at least about √t.</li>
					<li><b>It is slow while the covariance is small.</b> The martingale μ<sub>t</sub>(E) moves at a rate controlled by √‖A<sub>t</sub>‖. If ‖A<sub>t</sub>‖ stays bounded up to time t<sub>0</sub>, then μ<sub>t</sub>(E) is typically still near μ(E) at t<sub>0</sub>, and Gaussian isoperimetry for μ<sub>t<sub>0</sub></sub> transfers back: μ⁺(E) ≳ √t<sub>0</sub> · μ(E) for small μ(E).</li>
				</ol>
				<p>So bounding ψ<sub>n</sub> becomes bounding how long the covariance A<sub>t</sub> stays O(1). Its growth is driven by third moments: dA<sub>t</sub> = ∫(x − a<sub>t</sub>)(x − a<sub>t</sub>)<sup>T</sup>⟨x − a<sub>t</sub>, dW<sub>t</sub>⟩ dμ<sub>t</sub> − A<sub>t</sub>² dt. Bounds on the matrices E[⟨X, u⟩ XX<sup>T</sup>] are exactly what Letwin's inequality supplies: ‖E⟨X, u⟩XX<sup>T</sup>‖<sub>HS</sub>² ≤ 8|u|², dimension-free.</p>
				<div id="fig-localize"></div>
				<p>Each improvement in the table above is, roughly, a better way to keep A<sub>t</sub> under control for longer. Up to Klartag's √log n the analysis was about second and third moments. The 2026 proofs go to all orders.</p>
			</section>

			<section id="proof">
				<h2><small>7</small>The October proofs</h2>
				<p>Song and Zhang's 140 pages follow a bootstrap. They work with smooth measures ν of covariance at most I whose potential has curvature D²W ⪰ aI, aim for a Poincaré bound that does not depend on a, and pass to general measures by approximation at the end. In their own outline:</p>
				<ol class="kls-steps">
					<li><b>Polynomials of every degree.</b> Using localization with the inverse covariance and Letwin's inequality for the third moments, an induction on degree gives Var P<sub>d</sub>[T] ≤ C<sup>d</sup>(d!)⁴‖T‖<sub>HS</sub>² for the degree-d polynomials P<sub>d</sub>[T] whose lower derivatives have mean zero. Dimension-free, with an explicit price in the degree.</li>
					<li><b>From polynomials to the Poincaré constant.</b> The curvature comparison (their Theorem 5.1): if the normalised polynomial fluctuations satisfy c<sub>k</sub> ≤ R<sup>k</sup>ℓ(k)<sup>k</sup>/(k+1)², then C<sub>P</sub>(ν) ≲ R²·ℓ(d)²·a<sup>−1/(d+1)</sup>. The proof starts from the first eigenfunction f, repeatedly applies ∇H<sup>−1/2</sup> and recentres, and uses Bochner's formula to show the energy drops by at least a times the norm at every step; the losses from recentring are paid for by the polynomial bounds. A too-small spectral gap would make the energy run out. Choosing d ≈ log(1/a) gives C<sub>P</sub> ≲ log²(e + 1/a).</li>
					<li><b>Feeding the bound back.</b> The new Poincaré bound, applied to localized measures, improves the polynomial coefficients, which improves the Poincaré bound by one more logarithm. After r rounds the bound involves ℓ<sub>r</sub>(1/a), the r-fold iterated logarithm, at a cost growing like (r+1)<sup>1/3</sup>. Gaussian localization to time about 1/log n makes curvature a ≈ 1/log n, which gives a bound in the dimension involving only log* n, the kind of result announced in the 1 October version.</li>
					<li><b>Repeated height reduction.</b> The whole refinement can be run again with the improved coefficients, each repetition adding another log-star and costing a fixed factor C*.</li>
					<li><b>Paying for infinitely many rounds.</b> Replace the fixed factor by losses e<sup>Cα<sub>i</sub></sup> with geometrically shrinking budgets α<sub>i</sub> = 2<sup>−i</sup>/16, control the higher-degree tails by a convergent sum Σ k<sup>M</sup>e<sup>−c√k</sup>, and the accumulated constant stays bounded. That removes the dependence on a, and so on n.</li>
				</ol>
				<div id="fig-iteration"></div>
				<p>Bizeul, Klartag and Lehec take a shorter road in 32 pages. Starting from the same third-moment bound, they prove by induction, again with Eldan's localization and the inverse covariance, that all cumulants of an isotropic log-concave measure are controlled: |κ<sub>m</sub>(u, ·, …, ·)|² ≤ K<sup>m−1</sup>((m−1)!)²|u|². For a test function f they study the <b>tilt average</b> F<sub>f</sub>(z) = ∫f e<sup>⟨z,x⟩</sup>dμ / ∫e<sup>⟨z,x⟩</sup>dμ. A <b>suspension</b> construction, built from independent copies of μ, realises the derivatives of F<sub>f</sub> as mixed cumulants of an isotropic log-concave measure in a higher dimension, which gives |∇<sup>d</sup>F<sub>f</sub>(0)|/d! ≤ R<sup>d</sup>‖f‖ with R universal. Song and Zhang's criterion then says that Taylor coefficients bounded like this force C<sub>P</sub> ≤ C·R². Their abstract calls the criterion "the crucial step in the proof".</p>
				<p>A third proof, by Krishnakumar Balasubramanian and Shiva Kasiviswanathan, appeared on 6 October and was revised on 8 October. Its abstract describes a deterministic variational argument with an explicit bound C<sub>P</sub> ≤ 25; according to the arXiv comments, the revision replaced the stochastic localization used in the first version.</p>
			</section>

			<section id="found">
				<h2><small>8</small>How it was found</h2>
				<p>Both papers disclose substantial AI involvement, in different ways.</p>
				<p><b>Song and Zhang</b> close with an "Acknowlegements and AI Disclosure" section. It names the tools used (GPT-6 Astra, GPT-5.6 Sol, Claude Fable 5 and Fable 5.1) and tells the story. Song learned of the problem from Haotian Jiang nearly a decade earlier; attempts around 2019–2020 and 2022–2024 failed. After reading Letwin's proof the authors saw a possible improvement from log<sup>1/4</sup> to log<sup>1/6</sup>, and from 28 July 2026 they explored more than 100 approaches with AI tools: "Candidate approaches were generated collaboratively, with the authors deciding which ones to prioritize." They reached log<sup>1/6</sup>; on 30 September they found the route to a bound in log* n; the repeated height reduction was inspired by the first author's work on linear programming. "All of the proofs have been carefully verified by the authors and several AI tools."</p>
				<p>The ${a(MSR, 'Microsoft Research blog post')} of 21 October, by Zhang, adds detail about the process. Several agents explored variations in parallel; the researcher read intermediate results, pruned unpromising directions and passed the most promising one to the next round, for about a hundred research trajectories. A separate track of unguided attempts with several leading models, at roughly the same token budget, fell short. The post credits the AI tools with exploring approaches, carrying out derivations, preparing the manuscript and checking proofs internally, and the researchers with setting the direction, selecting ideas, assembling the argument and verifying the proof; it describes the recursive method and the error-bounding argument as the researchers' own.</p>
				<p><b>Bizeul, Klartag and Lehec</b> are blunter. Their introduction opens:</p>
				<blockquote class="kls-quote">The Kannan-Lovász-Simonovits (KLS) conjecture from [19] poses little challenge for contemporary AI tools, given the remarkable progress in our understanding of high-dimensional convex bodies in recent decades.<cite>Bizeul, Klartag, Lehec, arXiv:2610.05474, §1</cite></blockquote>
				<blockquote class="kls-quote">Most proofs and mathematical ideas in this paper were found by ChatGPT; a notable exception is the idea to use suspension which was suggested by the authors. The role of the authors has been mostly to understand these proofs and improve their exposition.<cite>Acknowledgements</cite></blockquote>
				<p>The two proofs are not independent in idea: Bizeul–Klartag–Lehec use the Song–Zhang criterion from the 1 October version, and both start from Letwin's July inequality. They are independent in execution, and they reach the constant by different arguments, which is what makes the result credible so quickly.</p>
			</section>

			<section id="status">
				<h2><small>9</small>Status and consequences</h2>
				<p>Neither paper has been refereed. A Lean 4 project by GitHub user HongruZhao, ${a(LEAN, 'KLS500')}, formalizes the statement with explicit constants: Var<sub>μ</sub>(f) ≤ 500·∫|∇f|²dμ for every isotropic log-concave μ, and h(μ) ≥ 100/(197√500) ≈ 0.023. Its README says the development follows chiefly the cumulant and suspension approach of Bizeul–Klartag–Lehec, including the Song–Zhang criterion, with quantitative refinements; that the axiom check of the main results finds only Lean's three standard axioms; and that the best universal Poincaré constant therefore lies between 4 and 500. The lower bound 4 is the Poincaré constant of a single exponential coordinate.</p>
				<div class="aside note">On this site's ladder: announced, checked (two write-ups that reach the constant by different arguments, one by the authors of the slicing and thin-shell proofs) and Lean-formalized; not yet published in a journal. A Lean check confirms the formal statement in that repository, not every page of the papers.</div>
				<div class="columns">
					<div class="panel" style="--c: var(--green)">
						<h3>Now unconditional</h3>
						<ul>
							<li>Dimension-free isoperimetry, Poincaré and exponential concentration for every log-concave measure, with C<sub>P</sub>(μ) ≈ ‖Cov μ‖</li>
							<li>Sampler bounds that carried a factor ψ<sub>n</sub>²: ball walk from a warm start in O*(n²) steps for isotropic bodies</li>
							<li>Isotropic rounding in Õ(n³ψ²) and volume in Õ(n<sup>3.5</sup>ψ² + n³/ε²) oracle calls (Jia–Laddha–Lee–Vempala): the ψ factor, already polylogarithmic, is gone</li>
							<li>Every result proved "assuming KLS", as the Microsoft post notes</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--accent)">
						<h3>Open or unchanged</h3>
						<ul>
							<li>The value of the constant: between 4 and 500 per the Lean project; 25 claimed by Balasubramanian–Kasiviswanathan</li>
							<li>Slicing and thin shell: already settled in 2024–2026, now also corollaries</li>
							<li>Refereeing of 140 + 32 pages</li>
							<li>Samplers still need a warm start and a rounding step; KLS does not remove those costs</li>
						</ul>
					</div>
				</div>
			</section>

			<section id="sources">
				<h2><small>10</small>Sources</h2>
				<ol class="sources">
					<li>Z. Song, X. Zhang, ${a(SZ, 'An O(1) Bound for the KLS Constant')}, arXiv:2610.01447 (v1 1 October 2026 as "An O(4<sup>log* n</sup>) Bound for the KLS Constant"; v2 4 October 2026).</li>
					<li>P. Bizeul, B. Klartag, J. Lehec, ${a(BKL, 'Presenting a proof of the Kannan–Lovász–Simonovits conjecture')}, arXiv:2610.05474, 4 October 2026.</li>
					<li>K. Balasubramanian, S. Kasiviswanathan, ${a(BK, 'A Dimension-Free Bound on the Poincaré Constant of Isotropic Log-Concave Measures')}, arXiv:2610.07728, 6 and 8 October 2026.</li>
					<li>B. Letwin, ${a(LET, 'The KLS constant is O(log<sup>1/4</sup> n)')}, arXiv:2607.24164, 27 July 2026.</li>
					<li>X. Zhang, ${a(MSR, 'Solving a 31-year-old grand challenge in mathematics: the KLS conjecture')}, Microsoft Research blog, 21 October 2026.</li>
					<li>${a(LEAN, 'KLS500')}: Lean 4 formalization, GitHub repository HongruZhao/KLS500.</li>
					<li>R. Kannan, L. Lovász, M. Simonovits, Isoperimetric problems for convex bodies and a localization lemma, Discrete Comput. Geom. 13 (1995).</li>
					<li>R. Eldan, Thin shell implies spectral gap up to polylog via a stochastic localization scheme, GAFA 23 (2013).</li>
					<li>Y. T. Lee, S. Vempala, ${a('https://arxiv.org/abs/1612.01507', "Eldan's stochastic localization and the KLS conjecture: isoperimetry, concentration and mixing")}, Annals of Math. 199 (2024).</li>
					<li>Y. Chen, An almost constant lower bound of the isoperimetric coefficient in the KLS conjecture, GAFA 31 (2021).</li>
					<li>B. Klartag, J. Lehec, Bourgain's slicing problem and KLS isoperimetry up to polylog, GAFA 32 (2022); ${a('https://arxiv.org/abs/2412.15044', "Affirmative resolution of Bourgain's slicing problem using Guan's bound")}, GAFA 35 (2025).</li>
					<li>B. Klartag, Logarithmic bounds for isoperimetry and slices of convex sets, Ars Inveniendi Analytica (2023).</li>
					<li>H. Jia, A. Laddha, Y. T. Lee, S. Vempala, ${a('https://arxiv.org/abs/2008.02146', 'Reducing isotropy and volume to KLS')}, arXiv:2008.02146.</li>
					<li>L. E. Payne, H. F. Weinberger, An optimal Poincaré inequality for convex domains, Arch. Rational Mech. Anal. 5 (1960).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">The figures compute what they show: exact halving cuts of polygons, Neumann eigenvectors and sweep cuts on a grid, exact isotropic samplers, ball walks and Eldan's process, all in the browser. Figures 5 and 7 set unknown universal constants to 1 and show shapes, not values. Statements about the 2026 papers follow their abstracts, introductions and disclosures; consult them for exact hypotheses.</p>
			</section>
		</article>
	</div>
	<footer class="deep-foot"><a href="${BASE}timeline/#kls">← Back to the timeline</a></footer>`;

mountFigure('fig-cuts', cutsFigure);
mountFigure('fig-spectral', spectralFigure);
mountFigure('fig-ballwalk', ballWalkFigure);
mountFigure('fig-thinshell', thinShellFigure);
mountFigure('fig-history', historyFigure);
mountFigure('fig-localize', localizeFigure);
mountFigure('fig-iteration', iterationFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
