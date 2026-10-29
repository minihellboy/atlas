import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/kls';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { ballWalkFigure } from './figures/ballwalk';
import { cutsFigure } from './figures/cuts';
import { historyFigure } from './figures/history';
import { iterationFigure } from './figures/iteration';
import { localizeFigure } from './figures/localize';
import { spectralFigure } from './figures/spectral';
import { thinShellFigure } from './figures/thinshell';
import { responseFigure } from './figures/response';
import { relaxationFigure } from './figures/relaxation';
import '../deep.css';
import './kls.css';

// Deep dive: the Kannan–Lovász–Simonovits conjecture, proved in October 2026 by
// Song–Zhang (arXiv:2610.01447) and Bizeul–Klartag–Lehec (arXiv:2610.05474)

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'kls')!;
mountNav('deep', 'kls');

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
	['response', 'What a tilt measures'],
	['relaxation', 'From derivatives to forgetting'],
	['proof', 'The October proofs'],
	['found', 'How it was found'],
	['status', 'Status and consequences'],
	['sources', 'Sources'],
];

// Recurring symbols
const n = tex`n`;
const Rn = tex`\R^n`;
const mu = tex`\mu`;
const psin = tex`\psi_n`;
const sigmax = tex`1/\sigma_{\max}`;
const At = tex`A_t`;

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
				<dt>Result</dt><dd>${tex`C_P(\mu) \le C`} and ${tex`\psi_n \le C`} for every isotropic log-concave ${mu} on ${Rn}, with ${tex`C`} independent of ${n}</dd>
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
				<p>The figure already contains a fact that holds in every dimension. Measure the cost of a straight halving cut against the spread ${tex`\sigma_\theta`} of the body across it and you always get a number between ${tex`1/\sqrt{3}`} and ${tex`\sqrt{2}`}: the shadow of a convex body on a line has a log-concave density, and for one-dimensional log-concave densities that range is a classical fact. So among straight cuts the cheapest one runs across the direction of largest spread, and its cost is about ${sigmax}.</p>
				<p>What is not visible in two dimensions is the hard part. In ${Rn} a curved cut has far more freedom than a hyperplane, and the conjecture asks for a constant that works for every ${n} at once, for ${tex`n = 3`} and for ${tex`n = 10^9`}. In the 1995 paper Kannan, Lovász and Simonovits could only guarantee that curved cuts are at most a factor of about ${tex`\sqrt{n}`} better. Closing that gap took 31 years.</p>
			</section>

			<section id="conjecture">
				<h2><small>2</small>The conjecture, precisely</h2>
				<p>The modern statement is about <b>log-concave</b> probability measures: densities of the form ${tex`e^{-V}`} with ${tex`V`} convex. Uniform measures on convex bodies are log-concave (${tex`V`} is 0 inside and ${tex`+\infty`} outside), and so are Gaussians. A measure is <b>isotropic</b> if its mean is 0 and its covariance is the identity; any convex body can be put in isotropic position by an affine map, which fixes the scale in every direction.</p>
				<div class="kls-eq">
					<small>Cheeger constant and the KLS constant</small>
					${texBlock`\begin{gathered} h(\mu) = \inf_{A} \frac{\mu^+(A)}{\min\bigl(\mu(A),\, 1 - \mu(A)\bigr)}, \qquad \psi_\mu = \frac{1}{h(\mu)} \\ \psi_n = \sup\,\{\psi_\mu : \mu \text{ isotropic log-concave on } \R^n\} \end{gathered}`}
					<small>KLS conjecture (1995)</small>
					${texBlock`\psi_n \le C \quad \text{for a universal constant } C`}
				</div>
				<p>Here ${tex`\mu^+(A)`} is the boundary measure of ${tex`A`}, the surface area of the cut weighted by the density. Isotropic position matters: it makes the best flat cut cost about 1, so the conjecture says no curved cut is cheaper than that by more than a fixed factor. In the original geometric language: <i>the isoperimetric inequality in a convex body is saturated, up to a universal constant, by half-spaces</i>.</p>
				<p>Three formulations turn out to be equivalent, up to changing the constants, by work of Cheeger, Buser, Ledoux, Gromov and V. Milman, and E. Milman:</p>
				<ul>
					<li><b>Isoperimetry.</b> Every cut ${tex`A`} of a convex body ${tex`K`} has surface ${tex`\operatorname{Vol}_{n-1}(\partial A \cap K) \ge c\cdot {\min\bigl(\operatorname{Vol}(A \cap K), \operatorname{Vol}(K \setminus A)\bigr)}`}, for ${tex`K`} isotropic.</li>
					<li><b>Poincaré inequality.</b> ${tex`\operatorname{Var} f(X) \le C\cdot \mathbb{E}|\nabla f(X)|^2`} for every smooth ${tex`f`}. The best ${tex`C`} is the Poincaré constant ${tex`C_P(\mu)`}, the inverse of the smallest non-zero eigenvalue of the Neumann Laplacian. For log-concave measures ${tex`C_P \le 4\psi_\mu^2`} and ${tex`\psi_\mu^2 \le \pi\cdot C_P`}.</li>
					<li><b>Concentration.</b> Every 1-Lipschitz function ${tex`f`} with mean 0 has ${tex`\mathbb{P}(|f(X)| \ge t) \le 2e^{-ct}`}.</li>
				</ul>
				<p>The second form has a clean reading. Testing linear functions ${tex`f(x) = \langle x, u\rangle`} gives ${tex`C_P(\mu) \ge \|\mathrm{Cov}\,\mu\|`}, the largest variance in any direction. The conjecture, now theorem, says this is sharp up to a constant for every log-concave measure: ${tex`\|\mathrm{Cov}\,\mu\| \le C_P(\mu) \le C\cdot\|\mathrm{Cov}\,\mu\|`}. <b>The Poincaré constant of a log-concave measure is decided by linear functions.</b> The classical bound it improves on is Payne and Weinberger's ${tex`C_P \le \operatorname{diam}(K)^2/\pi^2`} from 1960, which uses the diameter. For an isotropic cube or ball the squared diameter is of order ${n}, and for an isotropic simplex of order ${tex`n^2`}, while ${tex`\|\mathrm{Cov}\| = 1`}.</p>
				<p>The next figure computes all of these quantities on a grid: the Poincaré constant from the Laplacian's eigenvector, good curved cuts from its level sets, and the best straight cut. For every convex shape the cheapest cut costs about ${sigmax}, as the conjecture says. The dumbbell shows what convexity buys: its neck is a cut far cheaper than its spread would suggest.</p>
				<div id="fig-spectral"></div>
				<div class="aside">In two dimensions none of this is surprising, and any fixed dimension gives some constant. The entire content of the conjecture is that the constant does not depend on ${n}. A grid in the plane can show what the quantities are, not why they stay bounded in ${tex`\R^{1000}`}.</div>
			</section>

			<section id="sampling">
				<h2><small>3</small>Why algorithms care</h2>
				<p>The conjecture comes from computer science. In 1989 Dyer, Frieze and Kannan found the first polynomial-time algorithm to approximate the volume of a convex body in ${Rn} given only a membership oracle. It had to be randomized: deterministic algorithms provably cannot approximate the volume within reasonable factors (Elekes; Bárány and Füredi). The randomness comes from <b>sampling</b>: to estimate a volume you need nearly uniform random points in the body, and you get them by running a random walk until it forgets where it started.</p>
				<p>The simplest is the <b>ball walk</b>: from ${tex`x`}, pick a random point ${tex`y`} within distance ${tex`\delta`}; move there if ${tex`y`} is inside the body, otherwise stay. Its speed is governed by <b>conductance</b>, the smallest probability flow across any cut relative to the mass on the smaller side, and conductance is a discrete Cheeger constant. A body with a bottleneck has a cut with little flow across it, and the walk gets stuck on one side.</p>
				<div id="fig-ballwalk"></div>
				<p>Kannan, Lovász and Simonovits proved their isoperimetric bound with a <b>localization lemma</b>, which reduces inequalities in ${Rn} to one-dimensional ones, in order to bound such conductances, and conjectured that the bound should be dimension-free. The KLS constant enters the running time of the samplers: for the ball walk in an isotropic body from a warm start, the number of steps is about ${tex`n^2\psi_n^2`}, up to logarithmic factors. Lee and Vempala's bound ${tex`\psi_n \lesssim n^{1/4}`} gave ${tex`O^*(n^{2.5})`} steps; with ${psin} bounded it is ${tex`O^*(n^2)`}. Similarly, Jia, Laddha, Lee and Vempala (2020) reduced putting a body in isotropic position to ${tex`\tilde O(n^3\psi^2)`} oracle calls and volume computation to ${tex`\tilde O(n^{3.5}\psi^2 + n^3/\eps^2)`}.</p>
				<div class="aside note">For algorithms most of the gain had arrived earlier: since Chen (2021) and Klartag–Lehec (2022) the factor ${psin} was already ${tex`n^{o(1)}`}, then polylogarithmic. A constant removes the last logarithmic factors. The conceptual news is that those factors are not needed.</div>
			</section>

			<section id="shell">
				<h2><small>4</small>Thin shells and slices</h2>
				<p>KLS sat at the top of a hierarchy of conjectures about high-dimensional convex bodies, each implied by the one above.</p>
				<ul>
					<li><b>Thin shell</b> (Anttila, Ball and Perissinaki; Bobkov and Koldobsky, early 2000s): for ${tex`X`} isotropic log-concave, ${tex`\operatorname{Var}|X|^2 \le Cn`}, so ${tex`|X| = \sqrt{n} \pm O(1)`}. Almost all the mass lies in a thin spherical shell. KLS implies it at once, by applying the Poincaré inequality to ${tex`f(x) = |x|^2`}: ${tex`\operatorname{Var}|X|^2 \le 4C_P\cdot\mathbb{E}|X|^2 = 4C_P\cdot n`}.</li>
					<li><b>Slicing</b> (Bourgain, 1980s): every convex body of volume 1 has a hyperplane section of area at least a universal constant. Eldan and Klartag (2011) showed thin shell implies slicing; Ball and Nguyen (2012) gave a more direct route from KLS.</li>
				</ul>
				<p>Both lower rungs fell before KLS. Klartag and Lehec resolved the slicing problem in December 2024, building on a bound of Guan, and Bizeul gave a second proof weeks later. Klartag and Lehec settled thin shell in 2025, and Chen and Klartag obtained the sharp ${tex`\operatorname{Var}|X|^2 \le 8n`}, with equality for independent exponential coordinates. A partial converse was known since Eldan (2013): thin shell implies KLS up to polylogarithmic factors. By mid-2026, only the top rung was open.</p>
				<div id="fig-thinshell"></div>
				<p>The right half of the figure is the input that turned out to matter. On 27 July 2026 Brayden Letwin posted ${a(LET, 'The KLS constant is O(log<sup>1/4</sup> n)')}, built on the quadratic-form inequality ${tex`\operatorname{Var}(X^{\mathsf T}MX) \le 2\cdot\mathbb{E}|\nabla(X^{\mathsf T}MX)|^2 = 8\operatorname{tr}(M^2)`} for isotropic log-concave ${tex`X`} and every symmetric ${tex`M`}: KLS for quadratic polynomials. Combined with Klartag's improved Lichnerowicz inequality it gives ${tex`C_P \lesssim \sqrt{\log n}`}, so ${tex`\psi_n \lesssim \log^{1/4} n`}. Both October proofs start here.</p>
			</section>

			<section id="history">
				<h2><small>5</small>Thirty-one years of bounds</h2>
				<p>The table follows the one in Song and Zhang's paper. All bounds are on ${psin} up to a universal constant factor; Poincaré bounds are their squares.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Bound on ${psin}</th></tr>
					<tr><td>1995</td><td>Kannan–Lovász–Simonovits: the conjecture, and a bound via their localization lemma</td><td class="bound">${tex`\sqrt{n}`}</td></tr>
					<tr><td>2011</td><td>Bobkov; Guédon–Milman: via thin-shell estimates</td><td class="bound">${tex`n^{5/12}`}</td></tr>
					<tr><td>2013</td><td>Eldan: stochastic localization; thin shell implies KLS up to polylog</td><td class="bound">${tex`n^{1/3}\sqrt{\log n}`}</td></tr>
					<tr><td>2017</td><td>Lee–Vempala (Annals 2024): a simpler localization, controlling the covariance directly</td><td class="bound">${tex`n^{1/4}`}</td></tr>
					<tr><td>2021</td><td>Chen: the first subpolynomial bound</td><td class="bound">${tex`\exp\bigl(C\sqrt{\log n\cdot\log\log n}\bigr)`}</td></tr>
					<tr><td>2022</td><td>Klartag–Lehec: the first polylogarithmic bound</td><td class="bound">${tex`\log^5 n`}</td></tr>
					<tr><td>2022</td><td>Jambulapati–Lee–Vempala: a smaller exponent</td><td class="bound">${tex`\log^{3.2226} n`}</td></tr>
					<tr><td>2023</td><td>Klartag: improved log-concave Lichnerowicz inequality</td><td class="bound">${tex`\sqrt{\log n}`}</td></tr>
					<tr><td>2026</td><td>Letwin (27 July): the quadratic-form inequality</td><td class="bound">${tex`\log^{1/4} n`}</td></tr>
					<tr><td>2026</td><td>Song–Zhang v1 (1 October): iterated logarithms</td><td class="bound">${tex`4^{\log^*(n+2)}`}</td></tr>
					<tr class="now"><td>2026</td><td>Song–Zhang v2 and Bizeul–Klartag–Lehec (4 October); Balasubramanian–Kasiviswanathan (6 October, claimed ${tex`C_P \le 25`})</td><td class="bound">${tex`O(1)`}</td></tr>
				</table>
				<div id="fig-history"></div>
				<p>Here ${tex`\log^* n`} is the number of times you must take a natural logarithm to get from ${n} down to 1; it is at most 4 for every ${n} up to about ${tex`10^{1656520}`}. A ${tex`4^{\log^* n}`} bound is not constant, but in any physical sense it might as well be. The step from there to a true constant took three days.</p>
			</section>

			<section id="localization">
				<h2><small>6</small>Stochastic localization</h2>
				<p>Almost every advance since 2013 runs through Ronen Eldan's <b>stochastic localization</b>. The idea is to deform the measure ${mu}, randomly and gradually, into something simple, in a way that is fair on average. In the version used by Lee and Vempala, at time ${tex`t`} the measure is</p>
				<div class="kls-eq">
					${texBlock`\mu_t(dx) \propto \exp\bigl(\langle c_t, x\rangle - t|x|^2/2\bigr)\,\mu(dx), \qquad dc_t = a_t\,dt + dW_t`}
					<small>${tex`a_t`} = barycentre of ${tex`\mu_t`}, ${At} = covariance of ${tex`\mu_t`}, ${tex`W_t`} a Brownian motion</small>
				</div>
				<p>Three properties make it useful:</p>
				<ol class="kls-steps">
					<li><b>It is fair.</b> For every set ${tex`E`}, ${tex`\mu_t(E)`} is a martingale, so its average over the randomness stays ${tex`\mu(E)`} forever.</li>
					<li><b>It becomes simple.</b> The factor ${tex`e^{-t|x|^2/2}`} makes ${tex`\mu_t`} more log-concave than a Gaussian of variance ${tex`1/t`}, and such measures satisfy Gaussian isoperimetry at scale ${tex`1/\sqrt{t}`}: any cut costs at least about ${tex`\sqrt{t}`}.</li>
					<li><b>It is slow while the covariance is small.</b> The martingale ${tex`\mu_t(E)`} moves at a rate controlled by ${tex`\sqrt{\|A_t\|}`}. If ${tex`\|A_t\|`} stays bounded up to time ${tex`t_0`}, then ${tex`\mu_t(E)`} is typically still near ${tex`\mu(E)`} at ${tex`t_0`}, and Gaussian isoperimetry for ${tex`\mu_{t_0}`} transfers back: ${tex`\mu^+(E) \gtrsim \sqrt{t_0}\cdot\mu(E)`} for small ${tex`\mu(E)`}.</li>
				</ol>
				<p>So bounding ${psin} becomes bounding how long the covariance ${At} stays ${tex`O(1)`}. Its growth is driven by third moments: ${tex`dA_t = \int (x - a_t)(x - a_t)^{\mathsf T}\langle x - a_t, dW_t\rangle\, d\mu_t - A_t^2\, dt`}. Bounds on the matrices ${tex`\mathbb{E}[\langle X, u\rangle XX^{\mathsf T}]`} are exactly what Letwin's inequality supplies: ${tex`\|\mathbb{E}\langle X, u\rangle XX^{\mathsf T}\|_{HS}^2 \le 8|u|^2`}, dimension-free.</p>
				<div id="fig-localize"></div>
				<p>Each improvement in the table above is, roughly, a better way to keep ${At} under control for longer. Up to Klartag's ${tex`\sqrt{\log n}`} the analysis was about second and third moments. The 2026 proofs go to all orders.</p>
			</section>

			<section id="response">
				<h2><small>Proof mechanism</small>What a tilt measures</h2>
				<p class="lead">A covariance is a response coefficient: it tells you how a mean moves when you gently favor one side of a distribution.</p>
				<p>Write ${tex`\Lambda(z)=\log\int e^{\langle z,x\rangle}\,d\mu(x)`} and ${tex`d\mu_z=e^{\langle z,x\rangle-\Lambda(z)}d\mu`}. Differentiating the normalizing factor is essential. It turns an ordinary moment into a centered correlation:</p>
				<div class="study-eq">${texBlock`\nabla\Lambda(z)=\mathbb E_{\mu_z}X,\qquad \nabla^2\Lambda(z)=\operatorname{Cov}_{\mu_z}(X),\qquad \partial_{z_i}\mathbb E_{\mu_z}f=\operatorname{Cov}_{\mu_z}(f,X_i).`}</div>
				<p>The third derivative describes how covariance itself changes. Continuing gives <b>cumulants</b>, the connected parts of higher correlations: in one dimension ${tex`\kappa_4=\mathbb E(X-\mathbb EX)^4-3\operatorname{Var}(X)^2`}. Every Gaussian cumulant above order two is zero. A skew exponential has nonzero cumulants of every order. These are exactly the objects the shorter KLS proof controls.</p>
				<div id="fig-response"></div>
				<details class="proof-detail"><summary>Why four cumulants and a line plot are not enough</summary>
					<p>The needed estimate is for <i>every</i> ${tex`f\in L^2(\mu)`} and <i>every</i> integer ${tex`d\ge1`}, uniformly in the dimension. For ${tex`F_f(z)=\mathbb E_{\mu_z}f`}, the Song–Zhang criterion in Bizeul–Klartag–Lehec’s Theorem 3.1 requires</p>
					<div class="study-eq">${texBlock`\frac{\|\nabla^dF_f(0)\|_{\mathrm{HS}}}{d!}\le R^d\|f\|_{L^2(\mu)}\quad\Longrightarrow\quad C_P(\mu)\le C R^2.`}</div>
					<p>The Hilbert–Schmidt norm sums squares over all ${tex`n^d`} tensor entries. Bounding each direction separately with a dimension-dependent loss does not meet this hypothesis. Nor is it enough to control cumulants of ${tex`X`} while forgetting the arbitrary observable ${tex`f`}.</p>
					<p>The <b>suspension</b> in §7 closes that gap: using independent copies and an added coordinate, it represents the derivatives of a general tilt average as mixed cumulants of a higher-dimensional isotropic log-concave measure. Simply appending ${tex`f(X)`} as a coordinate would generally destroy log-concavity. Preserving the geometric hypothesis is the delicate part of this bridge.</p>
					<p>The cumulant induction, suspension, and spectral criterion therefore do different jobs. They turn a bound on a basic correlation into a bound for every smooth nonlinear observable. The one-dimensional lab checks the derivative identities; it does not verify those uniform steps.</p>
				</details>
				<p>For a technical reader, ${tex`\nabla^2\Lambda`} is also the Fisher information matrix of this exponential family. A natural-gradient step uses its inverse to correct unequal response in different directions. This is a useful connection to preconditioning, while KLS asks a stronger global question: whether any nonlinear observable hides a much slower mode than the linear ones.</p>
			</section>

			<section id="relaxation">
				<h2><small>Computing connection</small>From derivatives to forgetting</h2>
				<p>For a smooth log-concave density ${tex`e^{-V}`}, the reversible Langevin generator is ${tex`L=\Delta-\nabla V\cdot\nabla`}. If ${tex`P_t f`} is the expected future observable starting at ${tex`x`}, integration by parts gives an exact variance budget:</p>
				<div class="study-eq">${texBlock`\frac{d}{dt}\operatorname{Var}_\mu(P_tf)=-2\int|\nabla P_tf|^2\,d\mu\le-\frac{2}{C_P(\mu)}\operatorname{Var}_\mu(P_tf).`}</div>
				<p>Integrating this differential inequality gives ${tex`\operatorname{Var}_\mu(P_tf)\le e^{-2t/C_P}\operatorname{Var}_\mu(f)`}. A small gradient with large variance means a slowly changing observable: the process remembers which side of a bottleneck it started on. KLS rules out such hidden slow modes beyond a universal factor of the covariance scale. The Gaussian model below makes every mode explicit.</p>
				<div id="fig-relaxation"></div>
				<div class="columns">
					<div class="panel" style="--c:var(--green)"><h3>Sampling and inference</h3><p>A posterior with convex negative log-density is log-concave. Rounding its covariance removes linear anisotropy; KLS then controls its continuous Poincaré constant uniformly. A numerical Langevin sampler still has a step size, discretization error and initialization cost.</p></div>
					<div class="panel" style="--c:var(--blue)"><h3>Geometry and algorithms</h3><p>Conductance, spectral gaps and concentration describe the same bottleneck from different viewpoints. The ball-walk application earlier on this page uses a separate discrete conductance argument. Continuous diffusion time cannot simply be read as the number of oracle calls.</p></div>
				</div>
				<p>The <a href="${BASE}deep/localsmoothing/#question">wave problem</a> also controls a time-averaged observable, but through oscillation and focusing rather than reversible diffusion. Comparing the conserved or dissipated quantity in each model is a useful way to decide which kind of estimate a numerical visualization should test.</p>
				<p class="study-note">Primary locations: Bizeul–Klartag–Lehec, §3 (tilt criterion), §§4–6 (cumulants), §7 (suspension). The diffusion calculation is the standard integration-by-parts consequence of the Poincaré inequality, derived above.</p>
			</section>

			<section id="proof">
				<h2><small>7</small>The October proofs</h2>
				<p>Song and Zhang's 140 pages follow a bootstrap. They work with smooth measures ${tex`\nu`} of covariance at most ${tex`I`} whose potential has curvature ${tex`D^2W \succeq aI`}, aim for a Poincaré bound that does not depend on ${tex`a`}, and pass to general measures by approximation at the end. In their own outline:</p>
				<ol class="kls-steps">
					<li><b>Polynomials of every degree.</b> Using localization with the inverse covariance and Letwin's inequality for the third moments, an induction on degree gives ${tex`\operatorname{Var} P_d[T] \le C^d (d!)^4 \|T\|_{HS}^2`} for the degree-${tex`d`} polynomials ${tex`P_d[T]`} whose lower derivatives have mean zero. Dimension-free, with an explicit price in the degree.</li>
					<li><b>From polynomials to the Poincaré constant.</b> The curvature comparison (their Theorem 5.1): if the normalised polynomial fluctuations satisfy ${tex`c_k \le R^k\ell(k)^k/(k+1)^2`}, then ${tex`C_P(\nu) \lesssim R^2\cdot\ell(d)^2\cdot a^{-1/(d+1)}`}. The proof starts from the first eigenfunction ${tex`f`}, repeatedly applies ${tex`\nabla H^{-1/2}`} and recentres, and uses Bochner's formula to show the energy drops by at least ${tex`a`} times the norm at every step; the losses from recentring are paid for by the polynomial bounds. A too-small spectral gap would make the energy run out. Choosing ${tex`d \approx \log(1/a)`} gives ${tex`C_P \lesssim \log^2(e + 1/a)`}.</li>
					<li><b>Feeding the bound back.</b> The new Poincaré bound, applied to localized measures, improves the polynomial coefficients, which improves the Poincaré bound by one more logarithm. After ${tex`r`} rounds the bound involves ${tex`\ell_r(1/a)`}, the ${tex`r`}-fold iterated logarithm, at a cost growing like ${tex`(r+1)^{1/3}`}. Gaussian localization to time about ${tex`1/\log n`} makes curvature ${tex`a \approx 1/\log n`}, which gives a bound in the dimension involving only ${tex`\log^* n`}, the kind of result announced in the 1 October version.</li>
					<li><b>Repeated height reduction.</b> The whole refinement can be run again with the improved coefficients, each repetition adding another log-star and costing a fixed factor ${tex`C^*`}.</li>
					<li><b>Paying for infinitely many rounds.</b> Replace the fixed factor by losses ${tex`e^{C\alpha_i}`} with geometrically shrinking budgets ${tex`\alpha_i = 2^{-i}/16`}, control the higher-degree tails by a convergent sum ${tex`\sum k^M e^{-c\sqrt{k}}`}, and the accumulated constant stays bounded. That removes the dependence on ${tex`a`}, and so on ${n}.</li>
				</ol>
				<div id="fig-iteration"></div>
				<p>Bizeul, Klartag and Lehec take a shorter road in 32 pages. Starting from the same third-moment bound, they prove by induction, again with Eldan's localization and the inverse covariance, that all cumulants of an isotropic log-concave measure are controlled: ${tex`|\kappa_m(u, \cdot, \dots, \cdot)|^2 \le K^{m-1}\bigl((m-1)!\bigr)^2|u|^2`}. For a test function ${tex`f`} they study the <b>tilt average</b> ${tex`F_f(z) = \int f e^{\langle z, x\rangle} d\mu \,/ \int e^{\langle z, x\rangle} d\mu`}. A <b>suspension</b> construction, built from independent copies of ${mu}, realises the derivatives of ${tex`F_f`} as mixed cumulants of an isotropic log-concave measure in a higher dimension, which gives ${tex`|\nabla^d F_f(0)|/d! \le R^d\|f\|`} with ${tex`R`} universal. Song and Zhang's criterion then says that Taylor coefficients bounded like this force ${tex`C_P \le C\cdot R^2`}. Their abstract calls the criterion "the crucial step in the proof".</p>
				<p>A third proof, by Krishnakumar Balasubramanian and Shiva Kasiviswanathan, appeared on 6 October and was revised on 8 October. Its abstract describes a deterministic variational argument with an explicit bound ${tex`C_P \le 25`}; according to the arXiv comments, the revision replaced the stochastic localization used in the first version.</p>
			</section>

			<section id="found">
				<h2><small>8</small>How it was found</h2>
				<p>Both papers disclose substantial AI involvement, in different ways.</p>
				<p><b>Song and Zhang</b> close with an "Acknowlegements and AI Disclosure" section. It names the tools used (GPT-6 Astra, GPT-5.6 Sol, Claude Fable 5 and Fable 5.1) and tells the story. Song learned of the problem from Haotian Jiang nearly a decade earlier; attempts around 2019–2020 and 2022–2024 failed. After reading Letwin's proof the authors saw a possible improvement from ${tex`\log^{1/4}`} to ${tex`\log^{1/6}`}, and from 28 July 2026 they explored more than 100 approaches with AI tools: "Candidate approaches were generated collaboratively, with the authors deciding which ones to prioritize." They reached ${tex`\log^{1/6}`}; on 30 September they found the route to a bound in ${tex`\log^* n`}; the repeated height reduction was inspired by the first author's work on linear programming. "All of the proofs have been carefully verified by the authors and several AI tools."</p>
				<p>The ${a(MSR, 'Microsoft Research blog post')} of 21 October, by Zhang, adds detail about the process. Several agents explored variations in parallel; the researcher read intermediate results, pruned unpromising directions and passed the most promising one to the next round, for about a hundred research trajectories. A separate track of unguided attempts with several leading models, at roughly the same token budget, fell short. The post credits the AI tools with exploring approaches, carrying out derivations, preparing the manuscript and checking proofs internally, and the researchers with setting the direction, selecting ideas, assembling the argument and verifying the proof; it describes the recursive method and the error-bounding argument as the researchers' own.</p>
				<p><b>Bizeul, Klartag and Lehec</b> are blunter. Their introduction opens:</p>
				<blockquote class="kls-quote">The Kannan-Lovász-Simonovits (KLS) conjecture from [19] poses little challenge for contemporary AI tools, given the remarkable progress in our understanding of high-dimensional convex bodies in recent decades.<cite>Bizeul, Klartag, Lehec, arXiv:2610.05474, §1</cite></blockquote>
				<blockquote class="kls-quote">Most proofs and mathematical ideas in this paper were found by ChatGPT; a notable exception is the idea to use suspension which was suggested by the authors. The role of the authors has been mostly to understand these proofs and improve their exposition.<cite>Acknowledgements</cite></blockquote>
				<p>The two proofs are not independent in idea: Bizeul–Klartag–Lehec use the Song–Zhang criterion from the 1 October version, and both start from Letwin's July inequality. They are independent in execution, and they reach the constant by different arguments, which is what makes the result credible so quickly.</p>
			</section>

			<section id="status">
				<h2><small>9</small>Status and consequences</h2>
				<p>Neither paper has been refereed. A Lean 4 project by GitHub user HongruZhao, ${a(LEAN, 'KLS500')}, formalizes the statement with explicit constants: ${tex`\operatorname{Var}_\mu(f) \le 500\cdot\int|\nabla f|^2\, d\mu`} for every isotropic log-concave ${mu}, and ${tex`h(\mu) \ge 100/(197\sqrt{500}) \approx 0.023`}. Its README says the development follows chiefly the cumulant and suspension approach of Bizeul–Klartag–Lehec, including the Song–Zhang criterion, with quantitative refinements; that the axiom check of the main results finds only Lean's three standard axioms; and that the best universal Poincaré constant therefore lies between 4 and 500. The lower bound 4 is the Poincaré constant of a single exponential coordinate.</p>
				<div class="aside note">On this site's ladder: announced, checked (two write-ups that reach the constant by different arguments, one by the authors of the slicing and thin-shell proofs) and Lean-formalized; not yet published in a journal. A Lean check confirms the formal statement in that repository, not every page of the papers.</div>
				<div class="columns">
					<div class="panel" style="--c: var(--green)">
						<h3>Now unconditional</h3>
						<ul>
							<li>Dimension-free isoperimetry, Poincaré and exponential concentration for every log-concave measure, with ${tex`C_P(\mu) \approx \|\mathrm{Cov}\,\mu\|`}</li>
							<li>Sampler bounds that carried a factor ${tex`\psi_n^2`}: ball walk from a warm start in ${tex`O^*(n^2)`} steps for isotropic bodies</li>
							<li>Isotropic rounding in ${tex`\tilde O(n^3\psi^2)`} and volume in ${tex`\tilde O(n^{3.5}\psi^2 + n^3/\eps^2)`} oracle calls (Jia–Laddha–Lee–Vempala): the ${tex`\psi`} factor, already polylogarithmic, is gone</li>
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
	${footHtml('kls')}`;

mountFigure('fig-cuts', cutsFigure);
mountFigure('fig-spectral', spectralFigure);
mountFigure('fig-ballwalk', ballWalkFigure);
mountFigure('fig-thinshell', thinShellFigure);
mountFigure('fig-history', historyFigure);
mountFigure('fig-localize', localizeFigure);
mountFigure('fig-iteration', iterationFigure);
mountFigure('fig-response', responseFigure);
mountFigure('fig-relaxation', relaxationFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
