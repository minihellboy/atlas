import { mountNav } from '../../nav';
import { tex, texBlock, texify } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/crouzeix';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { beyondFigure } from './figures/beyond';
import { cpFigure } from './figures/cp';
import { flowFigure } from './figures/flow';
import { lsFigure } from './figures/ls';
import { perturbFigure } from './figures/perturb';
import { rangeFigure } from './figures/range';
import { regionsFigure } from './figures/regions';
import { searchFigure } from './figures/search';
import { transientFigure } from './figures/transient';
import { vonNeumannFigure } from './figures/vonneumann';
import '../deep.css';
import '../study.css';
import './crouzeix.css';

// Deep dive: Crouzeix's conjecture, proved in 2026. For non-normal matrices the
// eigenvalues do not control p(A) or e^{tA}; pseudospectra describe what
// happens, and the numerical range W(A) is a K-spectral set with K = 2. The page
// computes spectra, pseudospectra and numerical ranges, transient growth with
// Kreiss constants, a two-variable model of transition to turbulence, the
// Crouzeix–Palencia double-layer argument on a discretised boundary, the
// quantities in Lorist and Schwenninger's lemma, a search for large Crouzeix
// ratios, and the consequences for matrix functions and GMRES.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'crouzeix')!;
mountNav('deep', 'crouzeix');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const JIN = 'https://www.preprints.org/manuscript/202607.1919/v4';
const JIN_DOI = 'https://doi.org/10.20944/preprints202607.1919.v4';
const JIN_REPO = 'https://github.com/jinshanmu/CrouzeixConjecture/tree/f9d5c8d39bece41ceedf6346ef50ad1fb393260e';
const LS = 'https://arxiv.org/abs/2608.03841v2';
const ESSAY = 'https://alextownsend.net/essays/SIAMNews_CrouzeixConjecture.pdf';
const CP = 'https://arxiv.org/abs/1702.00668v1';
const RS = 'https://arxiv.org/abs/1708.08633v2';
const GO = 'https://doi.org/10.1016/j.laa.2017.04.035';
const MMOR = 'https://arxiv.org/abs/2407.19049';
const BOV = 'https://arxiv.org/abs/2609.03637v1';
const LOOI = 'https://arxiv.org/abs/2611.01416v1';
const WIKI = 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_made_with_artificial_intelligence';

const SECTIONS: Sections = [
	['question', 'Eigenvalues are not enough'],
	['pseudospectra', 'Pseudospectra'],
	['range', 'The numerical range'],
	['transient', 'Transient growth'],
	['flow', 'A stable flow that amplifies'],
	['spectral', 'Spectral sets'],
	['palencia', 'From 11.08 to 1 + √2'],
	['proofs', 'July–August 2026: two proofs of 2'],
	['sharp', 'Why 2 cannot be lowered'],
	['beyond', 'Beyond polynomials'],
	['history', 'The constant over time'],
	['status', 'What is proved, and who checked it'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#crouzeix">Timeline 2026</a> · Deep dive · Matrix analysis · July 2026</p>
			<h1>Crouzeix’s conjecture: what the numerical range controls</h1>
			<p class="dek">For a normal matrix the largest value of ${tex`|p|`} on the eigenvalues is exactly ${tex`\|p(A)\|`}. For a non-normal matrix the eigenvalues can say nothing at all: a nilpotent matrix has only the eigenvalue 0 and can still have powers of norm one. In 2004 Michel Crouzeix conjectured that the numerical range ${tex`W(A)`} always does the job, with a factor of at most 2. This page computes the regions involved (spectrum, pseudospectra, numerical range), shows what they predict for ${tex`e^{tA}`} and ${tex`A^k`}, and then follows the argument from Crouzeix and Palencia's ${tex`1 + \sqrt2`} to the two 2026 proofs of the constant 2.</p>
			<dl class="facts">
				<dt>Question</dt><dd>Is ${tex`\|p(A)\| \le 2\max_{z \in W(A)}|p(z)|`} for every square complex matrix ${tex`A`} and every polynomial ${tex`p`}?</dd>
				<dt>Known</dt><dd>The constant cannot be below 2 (a ${tex`2 \times 2`} Jordan block attains it). Upper bounds: 11.08 (Crouzeix, 2007), then ${tex`1 + \sqrt2`} (${ext(CP, 'Crouzeix and Palencia')}, 2017).</dd>
				<dt>2026</dt><dd>Yes. ${ext(JIN, 'Shanmu Jin')}, preprint first posted 27 July, with the key theorem found in a run of GPT-5.6 Sol; independently ${ext(LS, 'Emiel Lorist and Felix Schwenninger')}, arXiv 4 August. ${texify(entry.story)}</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="question">
				<h2><small>1</small>Eigenvalues are not enough</h2>
				<p class="lead">For a normal matrix the eigenvalues determine ${tex`\|p(A)\|`}; for a non-normal matrix they do not, and no constant can repair that.</p>
				<p>If ${tex`A = U\Lambda U^*`} with ${tex`U`} unitary, then ${tex`p(A) = U p(\Lambda) U^*`} and ${tex`\|p(A)\| = \max_{\lambda \in \sigma(A)}|p(\lambda)|`} for every polynomial ${tex`p`}. Here and throughout ${tex`\|\cdot\|`} is the operator norm induced by the Euclidean norm. If ${tex`A = V\Lambda V^{-1}`} with ${tex`V`} only invertible, the same computation gives</p>
				${texBlock`\max_{\lambda \in \sigma(A)}|p(\lambda)| \;\le\; \|p(A)\| \;\le\; \kappa(V)\max_{\lambda \in \sigma(A)}|p(\lambda)|, \qquad \kappa(V) = \|V\|\,\|V^{-1}\|,`}
				<p>and ${tex`\kappa(V)`} can be arbitrarily large, or infinite when ${tex`A`} cannot be diagonalised. The extreme case is the Jordan block ${tex`J = \left(\begin{smallmatrix}0&1\\0&0\end{smallmatrix}\right)`}: its only eigenvalue is 0, so ${tex`p(z) = z`} vanishes on the spectrum, yet ${tex`\|p(J)\| = 1`}. So there is no inequality ${tex`\|p(A)\| \le C\max_{\sigma(A)}|p|`} with ${tex`C`} independent of ${tex`A`}.</p>
				<p>The question behind this page is whether some other set, computable from ${tex`A`}, does control every polynomial with a constant that depends on nothing. Crouzeix proposed the numerical range ${tex`W(A) = \{x^*Ax : \|x\| = 1\}`} and the constant 2. Figure 1 shows the three regions for one matrix at a time. The numbers to watch are the readouts on the right: the condition number ${tex`\kappa(V)`}, and, at the pointer, ${tex`\sigma_{\min}(zI - A)`}, the smallest singular value, which is ${tex`1/\|(zI - A)^{-1}\|`}.</p>
				<div id="fig-regions"></div>
				<p>For the Grcar and Toeplitz matrices the eigenvalues lie on curves, but ${tex`\sigma_{\min}(zI - A)`} is below ${tex`10^{-8}`} on a whole region around them: at those points ${tex`z`} is an eigenvalue of a matrix within ${tex`10^{-8}`} of ${tex`A`}. The eigenvalues computed in double precision for such matrices are themselves only accurate to that extent. Every curve lies within ${tex`\varepsilon`} of ${tex`W(A)`} (inside it, in these examples), and the pointer readout checks ${tex`\sigma_{\min}(zI - A) \ge \mathrm{dist}(z, W(A))`} wherever you point; section 3 explains why. Pressing <b>Normal matrix</b> keeps the eigenvalues and makes the eigenvectors orthogonal: the shading collapses to small discs and ${tex`W(A)`} to the convex hull of the eigenvalues.</p>
				<div class="aside note">Every figure computes what it shows: Schur factorisations by the shifted QR algorithm, ${tex`\sigma_{\min}`} by inverse Lanczos iteration, numerical ranges by Hermitian eigensolvers, matrix exponentials by scaling and squaring, Kreiss constants by maximisation, double-layer integrals by quadrature on finely sampled boundaries, all in TypeScript, the heavier ones in background workers. The lab demo ${ext(`${BASE}lab/crouzeix/`, 'Crouzeix’s conjecture')} shows the numerical range of random matrices, ${tex`|p|`} over the plane and a hill-climbing adversary; this page does not repeat those.</div>
			</section>

			<section id="pseudospectra">
				<h2><small>2</small>Pseudospectra</h2>
				<p class="lead">The ${tex`\varepsilon`}-pseudospectrum is where the resolvent norm exceeds ${tex`1/\varepsilon`}, which is the same as where a perturbation of norm less than ${tex`\varepsilon`} can move an eigenvalue.</p>
				<p>Following Trefethen and Embree, for ${tex`\varepsilon > 0`}</p>
				${texBlock`\sigma_\varepsilon(A) = \{z : \|(zI - A)^{-1}\| > 1/\varepsilon\} = \{z : \sigma_{\min}(zI - A) < \varepsilon\} = \bigcup_{\|E\| < \varepsilon}\sigma(A + E).`}
				<p>The last equality is a two-line argument. If ${tex`(A + E)v = zv`} with ${tex`\|v\| = 1`}, then ${tex`\|(zI - A)v\| = \|Ev\| < \varepsilon`}. Conversely, if ${tex`(zI - A)v = s\,u`} with unit vectors ${tex`u, v`} and ${tex`s = \sigma_{\min}(zI - A) < \varepsilon`}, then ${tex`E = s\,uv^*`} has norm ${tex`s`} and ${tex`(A + E)v = zv`}.</p>
				<p>Pseudospectra are computed as in Trefethen and Embree's chapter 39: one Schur factorisation ${tex`A = QTQ^*`}, after which ${tex`\sigma_{\min}(zI - T)`} at each grid point needs only a few steps of Lanczos iteration on ${tex`(zI - T)^{-*}(zI - T)^{-1}`}, each step two triangular solves. Two inclusions bracket them. The Bauer–Fike theorem puts ${tex`\sigma_\varepsilon(A)`} inside the union of discs of radius ${tex`\varepsilon\kappa(V)`} about the eigenvalues, which is sharp for normal matrices and useless when ${tex`\kappa(V)`} is huge. The numerical range gives ${tex`\sigma_\varepsilon(A) \subseteq W(A) + \varepsilon\mathbb D`}, whatever the eigenvectors.</p>
				<div id="fig-perturb"></div>
				<p>For the Jordan block of size ${tex`n`} one has ${tex`\sigma_{\min}(zI - J) \approx |z|^n`} for small ${tex`|z|`}, so ${tex`\sigma_\varepsilon(J)`} is close to the disc of radius ${tex`\varepsilon^{1/n}`}. That is the general mechanism: an eigenvalue of algebraic multiplicity ${tex`n`} with a single eigenvector moves by ${tex`O(\varepsilon^{1/n})`}. Pseudospectra describe how a non-normal matrix behaves far better than eigenvalues do, but they are a family of sets, one for each ${tex`\varepsilon`}, and turning them into a bound on ${tex`\|p(A)\|`} requires a contour integral and loses a factor depending on the length of the contour. A single set with a universal constant has to be something else.</p>
			</section>

			<section id="range">
				<h2><small>3</small>The numerical range</h2>
				<p class="lead">${tex`W(A)`} is the set of all Rayleigh quotients ${tex`x^*Ax`} with ${tex`\|x\| = 1`}: a compact convex set containing the spectrum, with a boundary that is cheap to compute.</p>
				<p>If ${tex`Ax = \lambda x`} with ${tex`\|x\| = 1`} then ${tex`x^*Ax = \lambda`}, so ${tex`\sigma(A) \subseteq W(A)`}. The Toeplitz–Hausdorff theorem says ${tex`W(A)`} is convex. For normal ${tex`A`} it is the convex hull of the eigenvalues; for a ${tex`2 \times 2`} matrix it is a filled ellipse with foci at the two eigenvalues (the elliptical range theorem, illustrated in the lab). Two scalars summarise it: the numerical abscissa ${tex`\omega(A) = \max \mathrm{Re}\,W(A)`} and the numerical radius ${tex`\mu(A) = \max |W(A)|`}, which satisfies ${tex`\tfrac12\|A\| \le \mu(A) \le \|A\|`}.</p>
				<p>The boundary comes from Hermitian eigenvalue problems. Since ${tex`\mathrm{Re}(e^{i\theta}x^*Ax) = x^*H_\theta x`} with ${tex`H_\theta = \tfrac12(e^{i\theta}A + e^{-i\theta}A^*)`},</p>
				${texBlock`\max_{z \in W(A)} \mathrm{Re}(e^{i\theta}z) = \lambda_{\max}(H_\theta), \qquad \omega(A) = \lambda_{\max}\big(\tfrac12(A + A^*)\big),`}
				<p>and a unit eigenvector ${tex`x_\theta`} for ${tex`\lambda_{\max}(H_\theta)`} gives a boundary point ${tex`x_\theta^*Ax_\theta`}. Sweeping ${tex`\theta`} traces ${tex`\partial W(A)`}; this is C. R. Johnson's 1978 algorithm, used by every figure on this page (with Lanczos iteration for the larger matrices).</p>
				<p>The numerical range controls the resolvent outside it. For a unit vector ${tex`x`}, ${tex`\|(zI - A)x\| \ge |x^*(zI - A)x| = |z - x^*Ax| \ge \mathrm{dist}(z, W(A))`}, so</p>
				${texBlock`\|(zI - A)^{-1}\| \le \frac{1}{\mathrm{dist}(z, W(A))} \qquad (z \notin W(A)),`}
				<p>which is the inclusion ${tex`\sigma_\varepsilon(A) \subseteq W(A) + \varepsilon\mathbb D`} again. In the other direction, Trefethen and Embree's Theorem 17.4 says that the ${tex`\varepsilon`}-pseudospectral abscissa ${tex`\alpha_\varepsilon(A)`} satisfies ${tex`\alpha_\varepsilon(A) - \varepsilon \to \omega(A)`} as ${tex`\varepsilon \to \infty`}: seen from far away, the pseudospectra are ${tex`W(A)`} fattened by ${tex`\varepsilon`}.</p>
				<div id="fig-range"></div>
			</section>

			<section id="transient">
				<h2><small>4</small>Transient growth</h2>
				<p class="lead">The eigenvalues give the long-time rate of ${tex`e^{tA}`} and ${tex`A^k`}, the numerical range gives the initial rate, and the pseudospectra give the size of the hump in between.</p>
				<p>For ${tex`x' = Ax`} the spectral abscissa ${tex`\alpha(A) = \max\mathrm{Re}\,\sigma(A)`} decides stability: ${tex`\|e^{tA}\| \ge e^{t\alpha(A)}`} and ${tex`\|e^{tA}\|^{1/t} \to e^{\alpha(A)}`}. At the other end, ${tex`\tfrac{d}{dt}\|e^{tA}x\|^2 = 2\,\mathrm{Re}\,\langle Ae^{tA}x, e^{tA}x\rangle \le 2\omega(A)\|e^{tA}x\|^2`}, so</p>
				${texBlock`e^{t\alpha(A)} \le \|e^{tA}\| \le e^{t\omega(A)} \qquad (t \ge 0),`}
				<p>and the right-hand side is sharp as ${tex`t \to 0`}: the initial slope of ${tex`\|e^{tA}\|`} is ${tex`\omega(A)`} (Trefethen–Embree, Theorem 17.1). A matrix with ${tex`\alpha(A) < 0 < \omega(A)`} is stable and must still amplify some initial vectors before they decay. For powers, the analogue of ${tex`\omega`} is the numerical radius: Berger's power inequality ${tex`\mu(A^k) \le \mu(A)^k`} and ${tex`\|B\| \le 2\mu(B)`} give ${tex`\|A^k\| \le 2\mu(A)^k`}.</p>
				<p>The height of the hump is measured by the Kreiss constant</p>
				${texBlock`K(A) = \sup_{\mathrm{Re}\,z > 0}\, \mathrm{Re}(z)\,\|(zI - A)^{-1}\| = \sup_{\varepsilon > 0}\frac{\alpha_\varepsilon(A)}{\varepsilon},`}
				<p>which is large exactly when some ${tex`\varepsilon`}-pseudospectrum reaches much further than ${tex`\varepsilon`} into the right half-plane. Since ${tex`(zI - A)^{-1} = \int_0^\infty e^{-zt}e^{tA}\,dt`}, ${tex`K(A) \le \sup_{t \ge 0}\|e^{tA}\|`}. The Kreiss matrix theorem bounds the hump from above in terms of the same quantity, with a factor that grows only linearly in the dimension:</p>
				${texBlock`K(A) \;\le\; \sup_{t \ge 0}\|e^{tA}\| \;\le\; e\,n\,K(A),`}
				<p>and similarly for ${tex`\sup_k\|A^k\|`} with ${tex`(|z| - 1)\|(zI - A)^{-1}\|`} over ${tex`|z| > 1`} (Trefethen–Embree, Theorems 18.1 and 18.5; Kreiss proved a bound of this kind in 1962; the factor ${tex`en`} is due to Spijker, 1991, the last of nine steps in their history). The first example in Figure 4 is the ${tex`3 \times 3`} matrix of Trefethen and Embree's equation (14.17), with eigenvalues 0 and ${tex`\pm i/10`}; the book reports a hump of about 600.7 near ${tex`t = 30.7`} and ${tex`K(A) \approx 300.3`}, and the figure recomputes both.</p>
				<div id="fig-transient"></div>
				<p>In these examples the hump lies within a small factor of ${tex`K(A)`}, far below ${tex`e\,n\,K(A)`}. For ${tex`0.4\times`} the Grcar matrix of size 100 the spectral radius is about 0.905, but ${tex`\|A^{104}\|`} is about ${tex`6 \times 10^7`} (the figure gives 60,060,433 to eight digits, as Trefethen and Embree report). The eigenvector condition number gives a valid upper bound only when it is finite and is usually far too large.</p>
			</section>

			<section id="flow">
				<h2><small>5</small>A stable flow that amplifies</h2>
				<p class="lead">A linear system whose eigenvalues all decay can amplify a disturbance by a factor proportional to a parameter, and an energy-conserving nonlinearity can then carry the amplified state away from equilibrium.</p>
				<p>Plane Couette flow, the flow between two parallel plates sliding past each other, has no unstable eigenvalues at any Reynolds number (Romanov, 1973), yet in experiments it becomes turbulent. Trefethen, Trefethen, Reddy and Driscoll argued in 1993 that the explanation is non-normality: the linearised operator has pseudospectra that reach far into the right half-plane, transient amplification grows with the Reynolds number ${tex`R`}, and the nonlinear terms, which conserve energy, recycle the amplified perturbation. Their two-variable model (Trefethen–Embree, eq. (21.1)) is</p>
				${texBlock`\frac{d}{dt}\begin{pmatrix}u\\v\end{pmatrix} = \begin{pmatrix}-1/R & 1\\ 0 & -2/R\end{pmatrix}\begin{pmatrix}u\\v\end{pmatrix} + \sqrt{u^2+v^2}\begin{pmatrix}0 & -1\\ 1 & 0\end{pmatrix}\begin{pmatrix}u\\v\end{pmatrix}.`}
				<p>The linear part has eigenvalues ${tex`-1/R`} and ${tex`-2/R`}, but its exponential has the off-diagonal entry ${tex`R(e^{-t/R} - e^{-2t/R})`}, which reaches ${tex`R/4`} at ${tex`t = R\log 2`}; its numerical abscissa is positive for ${tex`R > \sqrt 8`}. A small ${tex`v`} feeds ${tex`u`}, the rotation turns ${tex`u`} back into ${tex`v`}, and the cycle repeats. Trefethen and Embree state that the basin of attraction of the origin shrinks like ${tex`R^{-3}`}, and that for real shear flows the exponent appears closer to ${tex`-1`}.</p>
				<div id="fig-flow"></div>
				<p>The fitted exponent in Figure 5 is close to ${tex`-3`}. The eigenvalues predict decay at the rate ${tex`1/R`} for every disturbance. What they miss is the transient amplification by about ${tex`R/4`} (Figure 4 shows this matrix with ${tex`R = 20`}), which the nonlinear rotation repeats; that is what lets disturbances of size about ${tex`R^{-3}`} escape. The ${ext(`${BASE}deep/navierstokes/`, 'Navier–Stokes deep dive')} is about the equations themselves.</p>
			</section>

			<section id="spectral">
				<h2><small>6</small>Spectral sets</h2>
				<p class="lead">A closed set ${tex`X`} is a ${tex`K`}-spectral set for ${tex`A`} if ${tex`\|f(A)\| \le K\sup_X|f|`} for every rational function ${tex`f`} with poles off ${tex`X`}; Crouzeix's question is whether ${tex`W(A)`} is always ${tex`2`}-spectral.</p>
				<p>Von Neumann's inequality (1951) says that the closed unit disc is a 1-spectral set for every contraction: if ${tex`\|A\| \le 1`} then ${tex`\|p(A)\| \le \max_{|z| \le 1}|p(z)|`}. The spectrum of a normal matrix is 1-spectral, as section 1 showed. A ${tex`K`}-spectral set must contain the spectrum (otherwise take ${tex`f = 1/(z - \lambda)`}), and the smaller the set, the more the inequality says.</p>
				<p>For a matrix with numerical radius ${tex`\mu(A) \le 1`} the unit disc contains ${tex`W(A)`} but need not be 1-spectral, since ${tex`\|A\|`} can be 2. Okubo and Ando (1975) proved that it is 2-spectral: such an ${tex`A`} is similar to a contraction through a matrix ${tex`S`} with ${tex`\|S\|\|S^{-1}\| \le 2`}, and von Neumann's inequality does the rest. That settles Crouzeix's inequality when ${tex`W(A)`} is a disc. For general ${tex`W(A)`}, Delyon and Delyon (1999) proved that ${tex`W(A)`} is ${tex`K`}-spectral with a constant depending on ${tex`W(A)`}; Crouzeix (2004) proved the case ${tex`n = 2`} with the constant 2, conjectured it in general, and in 2007 found the first universal constant, 11.08.</p>
				<div id="fig-vonneumann"></div>
				<p>The four rows of Figure 6 are four different inequalities. Only the first has constant 1, and only because the disc there is much larger than ${tex`W(A)`}; measured against ${tex`W(A)`} the same contractions need more than 1. Greenbaum and Overton's extensive numerical searches (2018) found no ratio above 2 (section 9).</p>
			</section>

			<section id="palencia">
				<h2><small>7</small>From 11.08 to 1 + √2</h2>
				<p class="lead">Crouzeix and Palencia's 2017 proof works with Cauchy integrals over the boundary of a smooth convex domain ${tex`\Omega`} containing ${tex`W(A)`}, and every step can be computed.</p>
				<p>It suffices to prove ${tex`\|f(A)\| \le K`} for ${tex`f`} holomorphic on such an ${tex`\Omega`} with ${tex`\sup_\Omega|f| = 1`}, and let ${tex`\Omega`} shrink to ${tex`W(A)`}. Write ${tex`\nu(\sigma)`} for the outward unit normal and ${tex`ds`} for arc length on ${tex`\partial\Omega`}. Three facts carry the argument. In Lorist and Schwenninger's notation, with</p>
				${texBlock`P(\sigma) = \frac1\pi\,\mathrm{Re}\big(\nu(\sigma)(\sigma I - A)^{-1}\big) = \frac{1}{2\pi}\big(\nu(\sigma)(\sigma I - A)^{-1} + \overline{\nu(\sigma)}(\bar\sigma I - A^*)^{-1}\big),`}
				<ol class="cz-steps">
					<li><b>The double layer is positive and has mass 2.</b> ${tex`P(\sigma) \succeq 0`} for ${tex`\sigma \in \partial\Omega`} because ${tex`W(A) \subset \Omega`} (this is where convexity and the numerical range enter), and ${tex`\int_{\partial\Omega}P(\sigma)\,ds = 2I`}. This kernel goes back to Delyon and Delyon.</li>
					<li><b>It represents ${tex`f(A)`} plus a correction.</b> With ${tex`g`} the Cauchy transform of ${tex`\bar f`}, ${tex`g(z) = \frac{1}{2\pi i}\int_{\partial\Omega}\frac{\overline{f(\sigma)}}{\sigma - z}\,d\sigma`}, the Cauchy integral formula gives ${tex`\int_{\partial\Omega}f(\sigma)P(\sigma)\,ds = f(A) + g(A)^*`}. Since ${tex`P \succeq 0`} with total mass ${tex`2I`}, ${tex`\|f(A) + g(A)^*\| \le 2`}.</li>
					<li><b>The correction is small on ${tex`\Omega`}.</b> Lemma 1 of Crouzeix and Palencia: on a convex domain, ${tex`\sup_\Omega|g| \le \sup_\Omega|f| = 1`}. At a boundary point ${tex`g`} is an average of ${tex`\bar f`} against a probability density, the scalar double layer, which is nonnegative by convexity.</li>
				</ol>
				<p>Ransford and Schwenninger's short version of the last step: with ${tex`T = f(A)`} and ${tex`\kappa = \|T\|`}, write ${tex`T^* = S^* - g(A)`} where ${tex`S = f(A) + g(A)^*`}, so that</p>
				${texBlock`\kappa^4 = \|T^*T\,T^*T\| \le \|S\|\,\kappa^3 + \kappa\,\|(fgf)(A)\|.`}
				<p>If ${tex`K`} is the best constant, ${tex`\|(fgf)(A)\| \le K`} because ${tex`|fgf| \le 1`} on ${tex`\Omega`}; taking the supremum over ${tex`f`} gives ${tex`K^4 \le 2K^3 + K^2`}, that is ${tex`K \le 1 + \sqrt2`}. Figure 7 evaluates each of these quantities by quadrature on a polygonal approximation of ${tex`\partial\Omega`} with several hundred vertices.</p>
				<div id="fig-cp"></div>
				<p>The loss is in the last step: ${tex`(fgf)(A)`} is bounded by the unknown constant itself, and the estimate does not use any relation between ${tex`g(A)`} and the powers of ${tex`T`}. Malman, Mashreghi, O'Loughlin and Ransford later showed that ${tex`1 + \sqrt2`} is never attained. The obstruction shows in Figure 7: ${tex`\|S\| \le 2`} and ${tex`|g| \le 1`} hold with room to spare in most examples, and the chain of inequalities still stops at ${tex`1 + \sqrt2`}.</p>
			</section>

			<section id="proofs">
				<h2><small>8</small>July–August 2026: two proofs of 2</h2>
				<p class="lead">Two independent proofs of the constant 2 appeared eight days apart; both start from the double layer of section 7, and both disclose the use of GPT-5.6 Sol (Sol Pro, in Lorist and Schwenninger's case).</p>
				<p><b>Jin.</b> On 27 July 2026 Shanmu Jin, a postdoctoral researcher and neurosurgery resident at Peking Union Medical College Hospital, posted ${ext(JIN, 'The Numerical Range Is a 2-Spectral Set')} on Preprints.org (version 4, the one read here, was posted on 7 August). It proves ${tex`\|f(A)\| \le 2\max_{W(A)}|f|`} for every ${tex`n \times n`} matrix and every ${tex`f`} holomorphic on a neighbourhood of ${tex`W(A)`}, and notes that 2 is optimal. The central result is a statement about matrix-valued Carathéodory functions:</p>
				<div class="study-eq"><p><b>Theorem 2</b> (Jin, positive-real completion of mass ${tex`m`}). Let ${tex`2 \le m < \infty`}, ${tex`B = S\,\mathrm{diag}(\beta_1, \dots, \beta_n)S^{-1}`} with distinct ${tex`\beta_i`}, and ${tex`T = S\Lambda S^{-1}`} with ${tex`\Lambda = \mathrm{diag}(\lambda_i)`}, ${tex`|\lambda_i| \le 1`} (the ${tex`\lambda_i`} may repeat). If ${tex`H`} is analytic on the unit disc with ${tex`H(0) = I`}, ${tex`\mathrm{Re}\,H(w) \succeq 0`}, and ${tex`H(w) - \tfrac{2}{m}(I - wT)^{-1}`} lies in the algebra generated by ${tex`B^*`} for every ${tex`w`}, then ${tex`\|T\| \le m`}.</p></div>
				<p>The proof samples the kernel of ${tex`H`} at the points ${tex`w_i = \tau\bar\lambda_i`}, ${tex`\tau = 1/m`}, and at the origin. With ${tex`G = S^*S`}, what remains are two ordered weighted Gramians, ${tex`P_{ij} = G_{ij}/(1 - \tau^2\bar\lambda_i\lambda_j)`} and ${tex`Q_{ij} = G_{ij}/(1 - \tau\bar\lambda_i\lambda_j)`}, whose first nonconstant terms give the bound. For Crouzeix's inequality ${tex`m = 2`}: the double layer on a convex domain ${tex`\Omega \supset W(A)`} supplies a completion ${tex`H`} for ${tex`T = f(B)`} whenever ${tex`B`} has simple spectrum, built by a radial Cayley transform. Approximation by matrices with simple spectrum and by the parallel domains ${tex`W(A) + \delta\mathbb D`} (the domains used in Figures 7 and 8) gives the general case; a Krylov compression gives operators on Hilbert space. Jin's data availability statement says that ChatGPT contributed the idea of sampling at scaled conjugate eigenvalues together with the origin, which cancels the correction term, and helped with exposition. Townsend and Greenbaum, who corresponded with Jin, write that Theorem 2 emerged in an autonomous run of GPT-5.6 Sol of about sixteen hours, with a prompt that denied web access. This page has read the statement and the proof of Theorem 2 and the outline of the reduction; it has not re-derived the reduction step by step.</p>
				<p><b>Lorist and Schwenninger.</b> On 4 August Emiel Lorist and Felix Schwenninger posted ${ext(LS, 'A solution to Crouzeix’s conjecture')}, five pages, with a different final step. Their Lemma 1:</p>
				<div class="study-eq"><p><b>Lemma 1</b> (Lorist–Schwenninger). Let ${tex`T`} be a bounded operator on a Hilbert space ${tex`H`}. Suppose there are a Hilbert space ${tex`K`}, a contraction ${tex`Q`} on ${tex`K`} and an isometry ${tex`V : H \to K`} such that the operators ${tex`E_n = 2V^*Q^{*n}V - T^{*n}`}, ${tex`n \ge 1`}, are uniformly bounded and commute with ${tex`T`}. Then ${tex`\|T\| \le 2`}.</p></div>
				<p>The proof takes a unit ${tex`x`} with ${tex`T^*Tx = \kappa^2x`}, ${tex`\kappa = \|T\| > 1`}, and sets ${tex`m_n = \mathrm{Re}\langle E_nT^nx, x\rangle`} and ${tex`u = Q^*VTx - \kappa Vx`}. A completed square gives ${tex`\kappa m_n - m_{n+1} \ge -\|u\|^2/(\kappa(\kappa - 1))`} for every ${tex`n`}, and summing with weights ${tex`\kappa^{-n+1}`} gives (3): ${tex`\kappa m_1 \ge -\|u\|^2/(\kappa - 1)^2`}. Directly, (4): ${tex`\|u\|^2 \le 2\kappa^2 - \kappa m_1 - \kappa^3`}. Together they give ${tex`\|u\|^2(1 - (\kappa - 1)^{-2}) \le \kappa^2(2 - \kappa)`}, which is impossible for ${tex`\kappa > 2`}. For Crouzeix's inequality, take ${tex`T = f(A)`}, ${tex`K = L^2(\partial\Omega; H)`}, ${tex`Vx = P(\cdot)^{1/2}x/\sqrt2`} (an isometry because ${tex`\int P\,ds = 2I`}) and ${tex`Q`} multiplication by ${tex`f`}; then ${tex`E_n`} is the Cauchy transform of ${tex`\overline{f^n}`} evaluated at ${tex`A`}, a function of ${tex`A`}, so it commutes with ${tex`T`}. The new ingredient compared with section 7 is that the identities are used for all ${tex`n`} at once, not only ${tex`n = 1`}. The authors write that GPT-5.6 Sol Pro was used on 25 and 26 July to explore strategies and that they learned of Jin's preprint on 28 July.</p>
				<div id="fig-ls"></div>
				<p>Remark 2 of their paper notes that (4) alone gives ${tex`\kappa \le 1 + \sqrt{1 - m_1}`}, which is at most 2 when ${tex`m_1 \ge 0`}, and that ${tex`m_1`} can be negative for ${tex`3 \times 3`} matrices. The fourth pair in Figure 8 is such an example, found by a numerical search on this page: ${tex`m_1 \approx -0.03`} with ${tex`\|f(A)\| \approx 1.43`}, stable under refinement of the boundary and for ${tex`\delta/\mu(A)`} between 0.01 and 0.1. There the conclusion needs inequality (3).</p>
			</section>

			<section id="sharp">
				<h2><small>9</small>Why 2 cannot be lowered</h2>
				<p class="lead">The constant 2 is attained by a ${tex`2 \times 2`} Jordan block, and numerical searches over larger matrices have found nothing above it.</p>
				<p>For ${tex`J = \left(\begin{smallmatrix}0&1\\0&0\end{smallmatrix}\right)`}, ${tex`W(J)`} is the closed disc of radius ${tex`\tfrac12`}, and ${tex`p(z) = z`} gives ${tex`\|p(J)\| = 1 = 2\max_{W(J)}|p|`}. More generally the Choi–Crouzeix matrix ${tex`\Xi_k`}, the ${tex`k \times k`} matrix with superdiagonal ${tex`\sqrt2, 1, \dots, 1, \sqrt2`} and zeros elsewhere, has ${tex`W(\Xi_k)`} equal to the closed unit disc and ${tex`\Xi_k^{k-1} = 2e_1e_k^{\mathsf T}`}, so ${tex`p(z) = z^{k-1}`} has ratio exactly 2 (the tests check both). Greenbaum and Overton (2018) minimised ${tex`\max_{W(A)}|p|/\|p(A)\|`} by BFGS for ${tex`n = 3, \dots, 8`}, with 100 random starts for each ${tex`n`}: the lowest values agreed with ${tex`0.5`} to between 6 and 15 digits, and no lower value appeared.</p>
				<div id="fig-search"></div>
				<p>Numerical evidence of this kind could never prove the conjecture: the searches are local, and the dimension is unbounded. It did identify the extremal cases. In the 2026 proofs the constant 2 appears as the mass of the double layer, ${tex`\int P\,ds = 2I`}, and in Jin's theorem as the parameter ${tex`m = 2`}.</p>
			</section>

			<section id="beyond">
				<h2><small>10</small>Beyond polynomials</h2>
				<p class="lead">Because ${tex`W(A)`} is a 2-spectral set, any bound for a scalar function on ${tex`W(A)`} becomes a bound for the matrix function, at the cost of a factor 2.</p>
				<p>For ${tex`f`} holomorphic on a neighbourhood of ${tex`W(A)`}, Jin's theorem gives ${tex`\|f(A)\| \le 2\max_{W(A)}|f|`} directly (Townsend and Greenbaum note that it also follows from the polynomial case). Applied to ${tex`f - r`}, it turns a scalar approximation error into a matrix one:</p>
				${texBlock`\|f(A) - r(A)\| \le 2\max_{z \in W(A)}|f(z) - r(z)|.`}
				<p>For GMRES with ${tex`x_0 = 0`}, the residual after ${tex`k`} steps is ${tex`r_k = p(A)b`} for the polynomial of degree ${tex`k`} with ${tex`p(0) = 1`} that minimises ${tex`\|p(A)b\|`}, so</p>
				${texBlock`\frac{\|r_k\|}{\|b\|} \le \min_{\deg p \le k,\ p(0) = 1}\|p(A)\| \le 2\min_{\deg p \le k,\ p(0) = 1}\max_{W(A)}|p| \le 2\rho^k, \qquad \rho = \min_{c}\max_{z \in W(A)}\Big|1 - \frac zc\Big|.`}
				<p>The classical bound (Trefethen and Bau, Theorem 35.2) replaces ${tex`2`} by ${tex`\kappa(V)`} and ${tex`W(A)`} by the spectrum, which is valid but becomes useless, for the reasons of section 1, when ${tex`\kappa(V)`} is large. The new bound has its own obstruction: if ${tex`0 \in W(A)`} then every ${tex`p`} with ${tex`p(0) = 1`} has ${tex`\max_{W(A)}|p| \ge 1`} and the bound says nothing, although GMRES may converge well.</p>
				<div id="fig-beyond"></div>
			</section>

			<section id="history">
				<h2><small>11</small>The constant over time</h2>
				<p class="lead">The best constant ${tex`K`} with ${tex`\|p(A)\| \le K\max_{W(A)}|p|`} for all matrices was known to be at least 2 from the start; the upper bound took twenty-two years to come down to it.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Constant</th></tr>
					<tr><td>1951</td><td>von Neumann: the unit disc is a spectral set for every contraction</td><td class="bound">1 (disc, ‖A‖ ≤ 1)</td></tr>
					<tr><td>1975</td><td>Okubo and Ando: the unit disc is 2-spectral when μ(A) ≤ 1</td><td class="bound">2 (disc)</td></tr>
					<tr><td>1999</td><td>Delyon and Delyon: W(A) is K-spectral, K depending on W(A); the double-layer kernel</td><td class="bound">K(W(A))</td></tr>
					<tr><td>2004</td><td>Crouzeix: the case n = 2, and the conjecture</td><td class="bound">2 (n = 2)</td></tr>
					<tr><td>2007</td><td>Crouzeix: a universal constant</td><td class="bound">11.08</td></tr>
					<tr><td>2017</td><td>Crouzeix and Palencia (SIAM J. Matrix Anal. Appl. 38); shortened by Ransford and Schwenninger (2018)</td><td class="bound">1 + √2</td></tr>
					<tr><td>2018</td><td>Greenbaum and Overton: optimisation for n ≤ 8 finds nothing above 2</td><td class="bound">evidence for 2</td></tr>
					<tr><td>2025</td><td>Malman, Mashreghi, O'Loughlin and Ransford: 1 + √2 is never attained</td><td class="bound">&lt; 1 + √2</td></tr>
					<tr class="now"><td>Jul 2026</td><td>Jin, with GPT-5.6 Sol (Preprints.org, 27 July)</td><td class="bound">2</td></tr>
					<tr class="now"><td>Aug 2026</td><td>Lorist and Schwenninger, independently (arXiv, 4 August)</td><td class="bound">2</td></tr>
				</table>
			</section>

			<section id="status">
				<h2><small>12</small>What is proved, and who checked it</h2>
				<p class="lead">Two preprints prove the inequality with constant 2; neither had been refereed at the time of the sources below, and one claims a Lean formalisation that this page has not built.</p>
				<p><b>Jin's preprint</b> is labelled "not peer-reviewed" on Preprints.org; version 4 (${ext(JIN_DOI, 'doi:10.20944/preprints202607.1919.v4')}) was posted on 7 August 2026. In an ${ext(ESSAY, 'essay dated 15 August 2026')}, Alex Townsend and Anne Greenbaum write that both of them, and Michel Crouzeix, "have checked the proof thoroughly and believe that Dr. Jin's manuscript is correct". Jin's ${ext(JIN_REPO, 'public repository')} contains the prompt, the conversation record, successive manuscripts and a Lean 4 development whose documentation states that the matrix and Hilbert-space theorems are proved with only Lean's standard axioms. This page has not built that development, and the timeline entry does not mark the result as formalised.</p>
				<p><b>Lorist and Schwenninger's proof</b> is arXiv:2608.03841 (version 2, 17 August 2026). The proof of its Lemma 1 is short enough to check by hand, and this page has followed it line by line; the application to Crouzeix's inequality also uses facts about the double layer established in earlier papers, which Figures 7 and 8 check numerically for their examples only. By September later papers were using its lemma: ${ext(BOV, 'Badea, O’Loughlin and Virtanen')} apply it to a conjecture of Clouâtre, Ostermann and Ransford and list three proofs of Crouzeix's conjecture (Jin's, Lorist–Schwenninger's, and one by Luo on Preprints.org, not read here).</p>
				<p><b>What is not covered.</b> Lorist and Schwenninger state that neither their proof nor Jin's yields directly the <i>complete</i> version, in which ${tex`p`} is replaced by matrix-valued polynomials; in their argument the obstruction is the commutativity assumption, which fails after matrix amplification. ${ext(LOOI, 'A November 2026 preprint')} proves the complete version in dimension at most 3 and cites two OpenAI preprints from September 2026 that claim it in all dimensions; this page has not read those.</p>
				<p><b>The timeline entry</b> cites only ${ext(WIKI, 'Wikipedia’s list')}. Its story is consistent with the primary sources above, with one precision: Lorist and Schwenninger posted eight days after Jin, not seven.</p>
			</section>

			<section id="sources">
				<h2><small>13</small>Sources</h2>
				<ol class="sources">
					<li>S. Jin, ${ext(JIN, 'The Numerical Range Is a 2-Spectral Set')}, Preprints.org 202607.1919, version 4 (posted 7 August 2026; version 1, 27 July 2026). Theorem 2, its proof, the outline of sections 4–5 and the data availability statement are summarised in section 8. Repository: ${ext(JIN_REPO, 'jinshanmu/CrouzeixConjecture')} (commit f9d5c8d, 16 August 2026).</li>
					<li>E. Lorist and F. L. Schwenninger, ${ext(LS, 'A solution to Crouzeix’s conjecture')}, arXiv:2608.03841v2 (17 August 2026). Lemma 1, Theorem 3, Remarks 2 and 3, and the AI disclosure statement are used in sections 7, 8 and 12.</li>
					<li>A. Townsend and A. Greenbaum, ${ext(ESSAY, 'The neurosurgery resident who proved Crouzeix’s conjecture')}, essay dated 15 August 2026.</li>
					<li>M. Crouzeix and C. Palencia, ${ext(CP, 'The numerical range is a (1 + √2)-spectral set')}, SIAM J. Matrix Anal. Appl. 38 (2017) 649–655 (arXiv:1702.00668v1). T. Ransford and F. L. Schwenninger, ${ext(RS, 'Remarks on the Crouzeix–Palencia proof that the numerical range is a (1 + √2)-spectral set')}, SIAM J. Matrix Anal. Appl. 39 (2018) 342–345 (arXiv:1708.08633v2).</li>
					<li>A. Greenbaum and M. L. Overton, ${ext(GO, 'Numerical investigation of Crouzeix’s conjecture')}, Linear Algebra Appl. 542 (2018) 225–245. The list of extremal matrices and the optimisation results in section 9 are taken from it.</li>
					<li>L. N. Trefethen and M. Embree, <i>Spectra and Pseudospectra</i>, Princeton University Press, 2005: §14 (transient growth, example (14.17)), §17 (numerical range, Theorems 17.1 and 17.4, matrix (17.7)), §18 (Kreiss matrix theorem), §20–21 (plane Couette flow and the model (21.1)), §39 (computation), and the Grcar example of §42.</li>
					<li>L. N. Trefethen and D. Bau, <i>Numerical Linear Algebra</i>, SIAM, 1997, Lecture 35 (GMRES, Theorem 35.2 and Example 35.1).</li>
					<li>M. Crouzeix, Bounds for analytical functions of matrices, Integral Equations Operator Theory 48 (2004) 461–477; Numerical range and functional calculus in Hilbert space, J. Funct. Anal. 244 (2007) 668–690. B. Delyon and F. Delyon, Bull. Soc. Math. France 127 (1999) 25–41. K. Okubo and T. Ando, Manuscripta Math. 16 (1975) 385–394. (Cited as described in the sources above; not reread for this page.)</li>
					<li>B. Malman, J. Mashreghi, R. O'Loughlin and T. Ransford, ${ext(MMOR, 'Double-layer potentials, configuration constants, and applications to numerical ranges')}, Int. Math. Res. Not. IMRN 2025, rnaf084.</li>
					<li>C. Badea, R. O'Loughlin and J. Virtanen, ${ext(BOV, 'arXiv:2609.03637v1')} (September 2026); A. Looi, ${ext(LOOI, 'arXiv:2611.01416v1')} (November 2026). Used only for the status of later work in section 12.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Numbers recomputed in the page and in <code>npm run test:crouzeix</code>: Schur factorisations are checked by reconstruction; ${tex`\sigma_{\min}(zI - J)`} against the closed form for ${tex`2 \times 2`} Jordan blocks; ${tex`\sigma_{\min}(zI - A) \ge \mathrm{dist}(z, W(A))`} and Bauer–Fike at random points; the numerical range of ${tex`2 \times 2`} matrices against the elliptical range theorem; ${tex`\omega(A) \approx 2.11`} and ${tex`\alpha(A) = -0.3`} for (17.7) with the initial slope of ${tex`\|e^{tA}\|`}; the hump 600.7 at ${tex`t \approx 30.7`} and ${tex`K \approx 300.3`} for (14.17); ${tex`\rho \approx 0.905`} and ${tex`\|A^{104}\| \approx 60{,}060{,}433`} for ${tex`0.4\times`} Grcar(100); ratio 2 for ${tex`J`} and ${tex`\Xi_k`}; von Neumann's and Okubo–Ando's inequalities and the ratio ${tex`\le 2`} on random samples; for the double-layer quadrature, positivity, mass ${tex`2I`} to about ${tex`10^{-5}`}, reproduction of ${tex`f(A)`}, ${tex`|g| \le 1`}, ${tex`\|S\| \le 2`}; for the pair with ${tex`m_1 < 0`}, inequalities (3) and (4) and every telescoping term; the TTRD closed form and threshold scaling; GMRES residuals below ${tex`2\rho^k`}; Taylor errors for ${tex`e^A`} below ${tex`2\max_{W(A)}|e^z - p_k|`}.</p>
			</section>
		</article>
	</div>
	${footHtml('crouzeix')}`;

mountFigure('fig-regions', regionsFigure);
mountFigure('fig-perturb', perturbFigure);
mountFigure('fig-range', rangeFigure);
mountFigure('fig-transient', transientFigure);
mountFigure('fig-flow', flowFigure);
mountFigure('fig-vonneumann', vonNeumannFigure);
mountFigure('fig-cp', cpFigure);
mountFigure('fig-ls', lsFigure);
mountFigure('fig-search', searchFigure);
mountFigure('fig-beyond', beyondFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
