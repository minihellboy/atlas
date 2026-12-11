import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/zerofraction';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { argboxFigure } from './figures/argbox';
import { certificateFigure } from './figures/certificate';
import { countFigure } from './figures/count';
import { hardyFigure } from './figures/hardy';
import { kappaFigure } from './figures/kappa';
import { levinsonFigure } from './figures/levinson';
import { littlewoodFigure } from './figures/littlewood';
import { mollifierFigure } from './figures/mollifier';
import { recordsFigure } from './figures/records';
import { windowFigure } from './figures/window';
import '../deep.css';
import '../study.css';
import './criticalline.css';

// Deep dive: what proportion of the zeros of ζ can be proved to lie on the
// critical line. Hardy's Z and the zero count; Selberg's and Levinson's
// mollifier method with Conrey's mean-value formula computed live; the records
// to PRZZ; Montgomery's pair-correlation route and the August 2026 proof that
// made it unconditional (Alpöge–Furman, with the argument found by Claude),
// and Lamzouri's shorter proof. Every figure computes what it shows.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'zeros')!;
mountNav('deep', 'criticalline');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const AF = 'https://arxiv.org/abs/2608.13637v2';
const AF1 = 'https://arxiv.org/abs/2608.13637v1';
const LAM = 'https://arxiv.org/abs/2609.02882v2';
const POST = 'https://www.anthropic.com/research/riemann-zeta';
const LEAN = 'https://github.com/anthropics/zeta-23-lean';
const AXIOM = 'https://github.com/AxiomMath/ZetaZerosV2';
const PRZZ = 'https://arxiv.org/abs/1802.10521v3';
const BCY = 'https://arxiv.org/abs/1002.4127v2';
const FENG = 'https://arxiv.org/abs/1003.0059v2';
const YOUNG = 'https://arxiv.org/abs/1002.4403v1';
const KRZ = 'https://arxiv.org/abs/1605.02604v3';
const BGSTB = 'https://arxiv.org/abs/2306.04799v1';
const BGSTB2 = 'https://arxiv.org/abs/2501.14545';
const ARYAN = 'https://arxiv.org/abs/1902.05473v1';
const GS = 'https://arxiv.org/abs/2511.20059v2';
const KN1 = 'https://arxiv.org/abs/2609.33043v2';
const KN2 = 'https://arxiv.org/abs/2610.08965v1';
const CZ = 'https://arxiv.org/abs/2610.23467v1';
const LEV = 'https://doi.org/10.1016/0001-8708(74)90074-7';
const CON83 = 'https://doi.org/10.1016/0022-314X(83)90031-8';
const CON89 = 'https://doi.org/10.1515/crll.1989.399.1';
const ODLYZKO = 'https://www-users.cse.umn.edu/~odlyzko/zeta_tables/';

const SECTIONS: Sections = [
	['question', 'On the line, not merely near it'],
	['hardy', 'Hardy’s function'],
	['counting', 'Counting every zero'],
	['levinson', 'Selberg and Levinson'],
	['mollifier', 'The mollifier and Littlewood’s lemma'],
	['meanvalue', 'The mean value, and the length θ'],
	['records', 'From one third to five twelfths'],
	['montgomery', 'Montgomery’s other route'],
	['august', 'August 2026'],
	['meaning', 'What two thirds does and does not say'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#zeros">Timeline 2026</a> · Deep dive · Number theory · August 2026</p>
			<h1>Two thirds of the zeros on the critical line</h1>
			<p class="dek">The Riemann hypothesis says that every nontrivial zero of ${tex`\zeta(s)`} has real part exactly ${tex`\tfrac12`}. What can be proved is a proportion. From 1974 to 2020 the proportion was pushed from one third to just over five twelfths by Levinson's mollifier method. In August 2026 a different route, Montgomery's 1973 pair-correlation argument, was made to work without assuming the Riemann hypothesis, and gave two thirds. The argument was found and first written by Claude; Levent Alpöge and Ralph Furman verified it and are the paper's authors. This page builds both methods from Hardy's function up and computes each step.</p>
			<dl class="facts">
				<dt>Question</dt><dd>What fraction ${tex`\kappa`} of the nontrivial zeros of ${tex`\zeta`}, counted with multiplicity, can be proved to lie on ${tex`\operatorname{Re}s = \tfrac12`}, and what fraction ${tex`\kappa^*`} to be simple as well?</dd>
				<dt>Known</dt><dd>${tex`\kappa \ge 0.417293`} and ${tex`\kappa^* \ge 0.407511`} (${ext(PRZZ, 'Pratt, Robles, Zaharescu and Zeindler')}, 2020)</dd>
				<dt>2026</dt><dd>${tex`\kappa^* \ge 2 - c_{\mathrm{MT}}^{-1} = 0.67250\ldots`}, and at least ${tex`0.83625`} of the zeros are distinct (${ext(AF, 'Alpöge and Furman')}, arXiv, 13 August). A shorter proof by ${ext(LAM, 'Youness Lamzouri')} followed on 2 September.</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="question">
				<h2><small>1</small>On the line, not merely near it</h2>
				<p class="lead">This page is about how many zeros can be shown to sit exactly on the critical line.</p>
				<p>The nontrivial zeros ${tex`\rho = \beta + i\gamma`} of ${tex`\zeta`} lie in the strip ${tex`0 < \beta < 1`}, symmetric about the line ${tex`\beta = \tfrac12`}. Write ${tex`N(T)`} for the number with ${tex`0 < \gamma \le T`}, counted with multiplicity, and ${tex`N_0(T)`} for those with ${tex`\beta = \tfrac12`}. Riemann and von Mangoldt showed that ${tex`N(T) \sim \frac{T}{2\pi}\log\frac{T}{2\pi}`}. The quantity studied here is</p>
				${texBlock`\kappa = \liminf_{T\to\infty}\frac{N_0(T)}{N(T)},`}
				<p>and ${tex`\kappa^*`}, the same with only simple zeros counted in ${tex`N_0`}. The Riemann hypothesis is ${tex`N_0 = N`}. It does not follow from ${tex`\kappa = 1`}, because a sparse set of zeros can stay off the line while the proportion tends to 1.</p>
				<p>There is a second way to approach the hypothesis, and it should be kept apart from this one. A zero-free region pushes zeros <i>away</i> from the line ${tex`\beta = 1`}: no zero has ${tex`\beta > 1 - c/\log\gamma`}, or, in the 2026 result explained in the <a href="${BASE}deep/quasirh/">quasi-Riemann hypothesis deep dive</a>, none has ${tex`\beta > 7/8`}. Such results constrain every zero but place none of them. The results on this page are the opposite: they place a fixed share of the zeros exactly on the line and say nothing about where the rest are.</p>
				<div id="fig-records"></div>
				<p>For 46 years every advance came from one method, Levinson's, and each needed new estimates for long Dirichlet polynomials. The 2026 bound came from a different method and jumped from 0.417 to 0.672. Sections 2–7 explain the first method; sections 8–9 explain the second. The <a href="${BASE}lab/zeta/">zeta lab</a> shows ${tex`\zeta`} itself on the plane and on the line.</p>
				<div class="aside note">Each figure computes what it shows. Zeros are found by the Riemann–Siegel formula with its first five correction terms and checked against Euler–Maclaurin and against Odlyzko's tables. The mean-value constants are integrated by Gauss–Legendre quadrature, and the optimal polynomials are found by Nelder–Mead in a worker. Section 11 says which published numbers are recomputed and which are only quoted.</div>
			</section>

			<section id="hardy">
				<h2><small>2</small>Hardy’s function</h2>
				<p class="lead">On the critical line ${tex`\zeta`} can be rotated to a real function, so zeros on the line become sign changes.</p>
				<p>The functional equation can be written ${tex`\xi(s) = \xi(1-s)`} with ${tex`\xi(s) = \tfrac12 s(s-1)\pi^{-s/2}\Gamma(s/2)\zeta(s)`}. On ${tex`s = \tfrac12 + it`} it says that ${tex`\zeta(\tfrac12+it)`} has the phase ${tex`-\vartheta(t)`} up to sign, where</p>
				${texBlock`\vartheta(t) = \arg\Gamma\big(\tfrac14 + \tfrac{it}2\big) - \tfrac t2\log\pi = \tfrac t2\log\tfrac{t}{2\pi} - \tfrac t2 - \tfrac\pi8 + O(1/t).`}
				<p>So ${tex`Z(t) = e^{i\vartheta(t)}\zeta(\tfrac12 + it)`} is real for real ${tex`t`}, with ${tex`|Z(t)| = |\zeta(\tfrac12+it)|`}. Between two points where ${tex`Z`} has opposite signs there is a zero on the line. In 1914 Hardy showed that ${tex`Z`} changes sign infinitely often, so infinitely many zeros lie on the line. In 1921 he and Littlewood showed that the number up to ${tex`T`} is at least a constant times ${tex`T`}. That is still a vanishing share of ${tex`N(T) \approx \frac{T}{2\pi}\log T`}.</p>
				<p>To compute ${tex`Z`} at height ${tex`t`} one uses the Riemann–Siegel formula. With ${tex`m = \lfloor\sqrt{t/2\pi}\rfloor`} and ${tex`p`} the fractional part of ${tex`\sqrt{t/2\pi}`},</p>
				${texBlock`Z(t) = 2\sum_{n\le m}\frac{\cos(\vartheta(t) - t\log n)}{\sqrt n} + (-1)^{m-1}\Big(\frac{2\pi}t\Big)^{1/4}\sum_{k\ge0}C_k(p)\Big(\frac{2\pi}t\Big)^{k/2}.`}
				<p>This needs only about ${tex`\sqrt t`} terms. The page evaluates ${tex`C_0, \dots, C_4`} from derivatives of ${tex`\Psi(p) = \cos(2\pi(p^2 - p - \tfrac1{16}))/\cos(2\pi p)`}.</p>
				<div id="fig-hardy"></div>
				<p>Sign changes find only zeros of odd multiplicity on the line. They cannot rule out a pair of zeros missed between two samples, a double zero, or a zero off the line. For that one needs the total count.</p>
			</section>

			<section id="counting">
				<h2><small>3</small>Counting every zero</h2>
				<p class="lead">The argument principle counts all the zeros in a region, so comparing it with the sign changes shows whether any are missing.</p>
				<p>If ${tex`f`} is analytic inside and on a closed curve and has no zeros on it, the number of zeros inside equals the number of times ${tex`f`} winds around 0 as the curve is traced once. Applied to ${tex`\xi`} on the rectangle ${tex`[-1, 2] \times [0, T]`} this gives the Riemann–von Mangoldt formula</p>
				${texBlock`N(T) = \frac{\vartheta(T)}{\pi} + 1 + S(T),\qquad S(T) = \frac1\pi\arg\zeta(\tfrac12 + iT),`}
				<p>with the argument followed continuously from ${tex`2`} up to ${tex`2 + iT`} and then across to ${tex`\tfrac12 + iT`}. The term ${tex`S(T)`} is small: it is ${tex`O(\log T)`}, and up to ${tex`T = 1000`} it stays below 1 in absolute value.</p>
				<div id="fig-argbox"></div>
				<p>This is how the Riemann hypothesis is checked numerically. Count the sign changes of ${tex`Z`} up to ${tex`T`}, compute ${tex`N(T)`} from the formula, and if the two agree then every zero up to ${tex`T`} is on the line and simple. The next figure does this up to ${tex`T = 1000`}, where there are 649 zeros. Odlyzko's table of the first 100,000 zeros agrees with these to the shown precision.</p>
				<div id="fig-count"></div>
				<p>Numerical checks cover a finite height. A proportion is a statement about all heights, so it needs a different kind of argument.</p>
			</section>

			<section id="levinson">
				<h2><small>4</small>Selberg and Levinson</h2>
				<p class="lead">Selberg proved that a positive proportion of zeros lie on the line; Levinson found a way to prove that a third do.</p>
				<p>In 1942 Selberg proved ${tex`\kappa > 0`}. He compared ${tex`\int|Z|`} with ${tex`|\int Z|`} over many short intervals: where the two differ, ${tex`Z`} changes sign. Large values of ${tex`|\zeta|`} spoil such averages, so he first multiplied by a short Dirichlet polynomial chosen to cancel them. This was the first <i>mollifier</i>. The proportion his method gives is, in Young's words, “a very small positive percent”.</p>
				<p>Levinson's 1974 paper (${ext(LEV, 'Adv. Math. 13')}) proved ${tex`\kappa > \tfrac13`} by a different device. Instead of counting sign changes, it counts zeros of an auxiliary function to the right of the line, and shows there are few. With ${tex`L = \log T`} take</p>
				${texBlock`V(s) = Q\Big(\!-\frac1L\frac{d}{ds}\Big)\zeta(s),\qquad\text{in the simplest case}\quad V = \zeta + \frac{b}{L}\zeta' ,\; Q(x) = 1 - bx.`}
				<p>Two facts make ${tex`V`} useful. First, on the line, differentiating ${tex`Z(t) = e^{i\vartheta}\zeta(\tfrac12 + it)`} gives</p>
				${texBlock`e^{i\vartheta(t)}V(\tfrac12 + it) = \Big(1 - \frac{b\,\vartheta'(t)}{L}\Big)Z(t) - i\,\frac{b}{L}Z'(t),`}
				<p>so the real part of ${tex`e^{i\vartheta}V`} vanishes exactly at the zeros of ${tex`Z`} (since ${tex`\vartheta'(t) \approx \tfrac12\log\tfrac t{2\pi} < L/b`} for ${tex`b \le 1`}). Levinson used the functional equation to turn this into a count. The zeros of ${tex`\zeta`} off the line number at most twice the zeros of ${tex`V`} with ${tex`\beta \ge \tfrac12`}, up to a negligible error. Second, ${tex`V`} has its zeros pushed to the left. For small ${tex`b`} a zero ${tex`\rho`} of ${tex`\zeta`} becomes a zero of ${tex`V`} near ${tex`\rho - b/L`}; at ${tex`b = 1`} they move further. So few zeros of ${tex`V`} should remain on or to the right of ${tex`\tfrac12`}.</p>
				<div id="fig-levinson"></div>
				<p>Moving zeros to the left is only a heuristic. The proof has to bound the number of zeros of ${tex`V`} with ${tex`\beta \ge \tfrac12`} for every height at once. It does this with an integral.</p>
			</section>

			<section id="mollifier">
				<h2><small>5</small>The mollifier and Littlewood’s lemma</h2>
				<p class="lead">Littlewood's lemma turns a count of zeros into an integral of ${tex`\log|f|`}, and a mollifier keeps that integral small.</p>
				<p>Let ${tex`\sigma_0 = \tfrac12 - R/L`} for a constant ${tex`R > 0`}, and let ${tex`f`} be analytic on the rectangle ${tex`\sigma_0 \le \sigma \le 3`}, ${tex`T \le t \le 2T`}. Littlewood's lemma states</p>
				${texBlock`2\pi\sum_{\beta > \sigma_0}(\beta - \sigma_0) = \int_T^{2T}\log|f(\sigma_0 + it)|\,dt + (\text{three boundary terms}),`}
				<p>the sum running over the zeros of ${tex`f`} in the rectangle. Each zero of ${tex`V`} with ${tex`\beta \ge \tfrac12`} contributes at least ${tex`R/L`} to the left side. On the right, the three other sides of the rectangle give ${tex`o(T)`}, and by concavity of the logarithm</p>
				${texBlock`\int_T^{2T}\log|f(\sigma_0+it)|\,dt \le \frac T2\log\Big(\frac1T\int_T^{2T}|f(\sigma_0+it)|^2\,dt\Big).`}
				<p>Taking ${tex`f = V`} alone gives nothing useful: the mean square of ${tex`|V|`} grows like a power of ${tex`\log T`}. So one takes ${tex`f = V\psi`}, where ${tex`\psi`} is a Dirichlet polynomial that approximates ${tex`1/\zeta`} and so cancels the large values of ${tex`V`}. Zeros of ${tex`\psi`} only add to the left side, so they cost nothing. The mollifier introduced by Levinson and generalised by Conrey is</p>
				${texBlock`\psi(s) = \sum_{n\le y}\frac{\mu(n)\,n^{\sigma_0 - 1/2}}{n^{s}}\,P\Big(\frac{\log(y/n)}{\log y}\Big),\qquad y = T^\theta,`}
				<p>with ${tex`\mu`} the Möbius function and ${tex`P`} a polynomial with ${tex`P(0) = 0`}, ${tex`P(1) = 1`}. If ${tex`\frac1T\int|V\psi(\sigma_0 + it)|^2\,dt \to c`}, the chain of inequalities gives</p>
				${texBlock`\kappa \;\ge\; 1 - \frac1R\log c.`}
				<div id="fig-mollifier"></div>
				<p>The next figure checks Littlewood's lemma on an actual box: both sides are computed, the left by locating each zero of ${tex`V\psi`} with winding numbers.</p>
				<div id="fig-littlewood"></div>
			</section>

			<section id="meanvalue">
				<h2><small>6</small>The mean value, and the length θ</h2>
				<p class="lead">Everything now depends on one asymptotic constant ${tex`c`}, and that constant depends mostly on how long the mollifier can be.</p>
				<p>Computing ${tex`\int|V\psi|^2`} asymptotically is the hard analytic step. Expanding the square gives sums over pairs ${tex`m, n \le y`} of ${tex`\int\zeta(\sigma_0+it)\zeta(\sigma_0 - it)(m/n)^{it}\,dt`}. The diagonal and the off-diagonal terms can be evaluated only while ${tex`y = T^\theta`} is short enough for the error terms to be controlled. Levinson could take ${tex`\theta = \tfrac12 - \eps`}. In 1989 Conrey used the estimates of Deshouillers and Iwaniec for sums of Kloosterman sums to reach ${tex`\theta = \tfrac47 - \eps`} (${ext(CON89, 'J. reine angew. Math. 399')}). In the form quoted by Bui, Conrey and Young (${ext(BCY, 'eq. (3.2)')}) and Young (${ext(YOUNG, 'eq. (1.3)')}), the result for a polynomial ${tex`Q`} with ${tex`Q(0) = 1`} and ${tex`Q'(x) = Q'(1-x)`} is</p>
				${texBlock`c(P, Q, R, \theta) = 1 + \frac1\theta\int_0^1\!\!\int_0^1 e^{2Rv}\Big(\frac{d}{dx}\big[e^{R\theta x}P(x+u)Q(v+\theta x)\big]_{x=0}\Big)^2\,du\,dv,`}
				<p>which expands to the integrand ${tex`e^{2Rv}\big(Q(v)P'(u) + \theta Q'(v)P(u) + \theta R\,Q(v)P(u)\big)^2`} used in the calculator. For Levinson's choice ${tex`P(x) = x`}, ${tex`Q(x) = 1 - x`}, ${tex`\theta = \tfrac12`}, ${tex`R = 1.3`} it gives ${tex`c = 2.3500\ldots`} and ${tex`\kappa \ge 0.3427`}, matching Young's remark that "${tex`c = 2.35\ldots`} so ${tex`\kappa \ge .34`}". Free polynomials at ${tex`\theta = \tfrac12`} give Conrey's 1983 ${tex`0.3658`} (${ext(CON83, 'J. Number Theory 16')}); at ${tex`\theta = \tfrac47`} they give his 1989 ${tex`0.4088`}. When ${tex`Q`} is linear the zeros detected are simple (Heath-Brown and Selberg, for Levinson's ${tex`V`}), and the same optimisation with linear ${tex`Q`} gives the ${tex`\kappa^*`} bounds.</p>
				<div id="fig-kappa"></div>
				<p>The figure shows why the length ${tex`\theta`} matters so much: the optimum rises steadily with ${tex`\theta`}. If the formula held at ${tex`\theta = 1`}, a single piece would give about ${tex`0.588`}. Every later record either found a better shape of mollifier at the same ${tex`\theta`} or justified a longer one. Length is expensive. For a Dirichlet polynomial with arbitrary coefficients the best admissible length known is ${tex`\theta = \tfrac{17}{33}`} (Bettin, Chandee and Radziwiłł, as cited by PRZZ). The length ${tex`\tfrac47`} uses the special structure of the Möbius coefficients.</p>
			</section>

			<section id="records">
				<h2><small>7</small>From one third to five twelfths</h2>
				<p class="lead">After 1989 the records came from mollifiers with more pieces, each needing its own mean-value theorem.</p>
				<div class="cl-records"><table class="cl-table">
					<tr><th>year</th><th>κ ≥</th><th>κ* ≥</th><th>what changed</th></tr>
					<tr><td>1974</td><td class="cl-num">0.3420</td><td></td><td>${ext(LEV, 'Levinson')}: ${tex`V = \zeta + \zeta'/L`}, ${tex`P(x) = x`}, ${tex`\theta = \tfrac12`}. 0.3474 with his 1975 “semi-optimal” mollifier, and the zeros found are simple (Heath-Brown; Selberg), so ${tex`\kappa^* \ge 0.3474`} too.</td></tr>
					<tr><td>1983</td><td class="cl-num">0.3658</td><td>0.3485</td><td>${ext(CON83, 'Conrey')}: general ${tex`P`} and ${tex`Q`}.</td></tr>
					<tr><td>1989</td><td class="cl-num">0.4088</td><td>0.4013</td><td>${ext(CON89, 'Conrey')}: ${tex`\theta = \tfrac47`}.</td></tr>
					<tr><td>2011</td><td class="cl-num">0.4105</td><td>0.4058</td><td>${ext(BCY, 'Bui, Conrey and Young')}: a second piece, ${tex`\chi(s)`} times a Dirichlet polynomial, at ${tex`\theta_2 = \tfrac12`}.</td></tr>
					<tr><td>2012</td><td class="cl-num">0.4128</td><td></td><td>${ext(FENG, 'Feng')}: pieces with coefficients ${tex`\mu * \Lambda^{*k}`}, at ${tex`\theta_F = \tfrac12`}. See below.</td></tr>
					<tr><td>2020</td><td class="cl-num">0.417293</td><td>0.407511</td><td>${ext(PRZZ, 'Pratt, Robles, Zaharescu and Zeindler')}: Feng's mollifier for ${tex`\zeta`} and higher derivatives, all at ${tex`\theta = \tfrac47`}.</td></tr>
				</table></div>
				<p>Feng's number has a history. PRZZ record that Feng first took his pieces at length ${tex`\tfrac47`}, then reduced this to ${tex`\tfrac12`}, giving 0.4128. A gap was later found in the argument that reduced the admissible length to ${tex`\tfrac37`} (and ${tex`\kappa > 0.4107`}) unless the error terms were handled at the level of exponential sums. Pratt and Robles did this and reached ${tex`\theta_F = \tfrac6{11} - \eps`}, which validates Feng's ${tex`\tfrac12`} and so 0.4128. Separately, Feng had asserted that only square-free terms contribute to the main term; PRZZ call this an unproved claim and prove it in the case they need.</p>
				<p>The step from 0.4128 to 0.4173 came from making Feng's pieces admissible at ${tex`\tfrac47`}. PRZZ's title is "More than five-twelfths of the zeros of ζ are on the critical line": ${tex`5/12 = 0.41\overline{6}`}. Their value 41.73 % is the "41.7 %" of the timeline entry. The Anthropic announcement says 41.6 %, which is slightly below it.</p>
				<div class="aside">The main terms for two-piece and Feng-type mollifiers are longer formulas (BCY (3.4) and (3.6); Kühn, Robles and Zeindler (1.6)–(1.8)). I transcribed them and checked the bivariate derivatives against finite differences, but my evaluation does not reproduce the published constants for the published parameters. The discrepancy is probably in my reading of the printed formulas. The values in the table above are therefore quoted, not recomputed. The single-piece values (Levinson, Conrey 1983 and 1989) are recomputed in Figure 8.</div>
			</section>

			<section id="montgomery">
				<h2><small>8</small>Montgomery’s other route</h2>
				<p class="lead">In 1973 Montgomery proved, assuming the Riemann hypothesis, that at least two thirds of the zeros are simple, by studying pairs of zeros rather than individual zeros.</p>
				<p>Montgomery's pair-correlation theorem concerns sums over pairs of zeros ${tex`\gamma, \gamma'`} weighted by a function of ${tex`(\gamma - \gamma')\frac{\log T}{2\pi}`}, the gap in units of the mean spacing. For weights whose Fourier transform is supported in ${tex`[-1, 1]`} it computes these sums asymptotically. Take the weight ${tex`K^2`}, where ${tex`K`} is the normalised Fourier transform of a window ${tex`\psi`} on ${tex`[-\tfrac12, \tfrac12]`}. Then ${tex`\sum_{\gamma,\gamma'}K^2 \sim R(\psi)N`}, and multiple zeros make this sum large: a zero of multiplicity ${tex`m`} contributes ${tex`m^2`} from its pairs with itself. Montgomery deduced that at least ${tex`2 - R(\psi)`} of the zeros are simple. The indicator window gives ${tex`R = \tfrac43`} and the proportion ${tex`\tfrac23`}. The window found by Montgomery and Taylor, ${tex`\cos(\sqrt2\,u)`}, gives ${tex`R = \tfrac12 + \tfrac1{\sqrt2}\cot\tfrac1{\sqrt2}`} and the proportion</p>
				${texBlock`C_0 = \frac32 - \frac1{\sqrt2}\cot\frac1{\sqrt2} = 0.6725007\ldots`}
				<div id="fig-window"></div>
				<p>The Riemann hypothesis entered in two places: in proving the pair-correlation asymptotic, and in reading the sum over zeros as a sum of squares over real ordinates. Off the line ${tex`\gamma - \gamma'`} is complex and ${tex`K^2`} need not be positive. The first use was removed in stages. ${ext(ARYAN, 'Aryan')} (2019) proved an unconditional form for one weight and showed that two thirds of the zeros are simple under a zero-density hypothesis. ${ext(BGSTB, 'Baluyot, Goldston, Suriajaya and Turnage-Butterbaugh')} (2023) proved Montgomery's theorem unconditionally and obtained 61.7 % simple, assuming the zeros between ${tex`T^{3/8}`} and ${tex`T`} lie within ${tex`1/(2\log T)`} of the line. In ${ext(BGSTB2, 'a sequel')} they showed that, if the zeros lie within ${tex`b/(2\log T)`} of the line, then at least ${tex`\tfrac23`} are simple and on it when ${tex`b = 0.3185`}. ${ext(GS, 'Goldston and Suriajaya')} (2025) observed that removing RH from Montgomery's argument would give two thirds simple <i>and on the critical line</i>. The second use of RH was the one left.</p>
			</section>

			<section id="august">
				<h2><small>9</small>August 2026</h2>
				<p class="lead">The 2026 proof removes the last use of the Riemann hypothesis with linear algebra, and Lamzouri then reduced it to a single inequality.</p>
				<p>The paper is ${ext(AF, 'arXiv:2608.13637')} by Levent Alpöge and Ralph Furman (${ext(AF1, 'v1')} 13 August 2026, v2 19 August). Its first page states: "The mathematical argument in this paper was discovered and written by Claude, an AI developed by Anthropic. The listed authors verified the proof and take responsibility for its content." A footnote adds that Jarred Sumner posed the problem and guided the investigation, and that Eric Easley orchestrated the Lean formalisation. Anthropic's ${ext(POST, 'announcement')} is dated 10 August.</p>
				<p>What follows is the argument as far as I have read it in the paper. Weil's explicit formula turns a test function into a sum over zeros and a sum over primes. Alpöge and Furman use ${tex`d`} copies of one window, modulated to frequencies ${tex`k = 0, \dots, d-1`}, with ${tex`d`} about the number of zeros in ${tex`[T, 2T]`}, and assemble the zero side into a ${tex`d \times d`} Hermitian matrix ${tex`\tilde G`}. Their Proposition 4.1 gives its structure. Each simple zero on the line contributes a positive rank-one matrix ${tex`vv^*`}. Each pair ${tex`\rho, 1 - \bar\rho`} of zeros off the line contributes a matrix with one positive and one negative eigenvalue, by Sylvester's law of inertia. The trace of ${tex`\tilde G`} is about ${tex`N`}. The prime side and the unconditional Montgomery theorem give ${tex`\|\tilde G\|_{HS}^2 \sim R(\psi)N`}. Their Lemma 3.2, a rank–trace inequality, then says: if ${tex`P \succeq 0`} has rank at most ${tex`r`} and ${tex`Q`} has at most ${tex`b`} positive eigenvalues, then</p>
				${texBlock`r \;\ge\; 2\operatorname{tr}P + 4\operatorname{tr}Q - 4b - \|P + Q\|_{HS}^2 .`}
				<p>With ${tex`P`} the part from simple zeros on the line, this yields ${tex`N_0^s \ge (2 - R(\psi) - o(1))N`}, which is Montgomery's bound with no hypothesis. The paper says it uses no mollifier, no zero-density estimate and no zero-free region. Its Theorem A states ${tex`\tfrac23`} with the indicator window and ${tex`0.67250\ldots`} with the Montgomery–Taylor window, and ${tex`\tfrac56`} and ${tex`0.83625\ldots`} for distinct zeros. Theorem B is the same for every primitive Dirichlet ${tex`L`}-function.</p>
				<p>${ext(LAM, 'Lamzouri')} (arXiv:2609.02882, v1 2 September, v2 8 September) calls the original argument "technically intricate" and replaces the matrix framework by one Hilbert-space inequality. His Proposition 2.1: for any finite multiset ${tex`Z`} of complex numbers closed under conjugation, the number of simple real points is at least ${tex`2|Z| - \sum_{z,s\in Z}K(z-s)^2`}. Applied to the normalised zeros, with Montgomery's theorem for the sum, it gives the same constants. It also gives two new ones: at least 88.76 % of the zeros are simple or on the line, and the two proportions average at least 83.62 %.</p>
				<div id="fig-certificate"></div>
				<p>Both proofs are machine-checked in some form. Alpöge and Furman's Appendix A describes a Lean 4 formalisation of Theorems A and B at ${ext(LEAN, 'anthropics/zeta-23-lean')}, tag v1.0 (the address now redirects to anthropics/formal-math). The counting functions are defined against Mathlib's <code>riemannZeta</code>, the analytic inputs are proved as theorems rather than assumed, and <code>#print axioms</code> is reported to show only the three standard axioms. Lamzouri's Appendix A describes certificates produced by Axiom Math's AxiomProver (${ext(AXIOM, 'AxiomMath/ZetaZerosV2')}): Proposition 2.1 unconditionally, and his main theorem assuming the unconditional Montgomery theorem and the Riemann–von Mangoldt formula. I have not built either repository.</p>
			</section>

			<section id="meaning">
				<h2><small>10</small>What two thirds does and does not say</h2>
				<p class="lead">Two thirds is a lower bound from a method with a known ceiling, and says nothing about the remaining third.</p>
				<p><b>Not a step towards the Riemann hypothesis in the obvious sense.</b> The authors say so in their section 1.4. The remaining third are "not shown to be off the line, merely not reached by the certificate". The inputs are insensitive to ${tex`o(N)`} zeros off the line, and they also hold for Davenport–Heilbronn and Epstein zeta functions, for which the analogue of the Riemann hypothesis is false. So no refinement of this route can prove the Riemann hypothesis.</p>
				<p><b>A ceiling.</b> Among certificates of the form ${tex`2 - R(\psi)`} the Montgomery–Taylor window is optimal. Over all certificates that use pair correlation with Fourier support in ${tex`[-1, 1]`}, the best possible is about ${tex`0.682`} (their section 7.2). On the Riemann hypothesis, Chirre, Gonçalves and de Laat reached 0.6792 for simple zeros by using information outside ${tex`[-1, 1]`}, which this method does not enter. Going much further would need more of Montgomery's pair-correlation conjecture. If the full conjecture is true, then 100 % of zeros are simple and on the line even without RH (Goldston, Lee, Schettler and Suriajaya, as cited by Lamzouri).</p>
				<p><b>Simple zeros.</b> Both 2026 proofs count zeros that are simple and on the line, so ${tex`\kappa^*`} itself is now ${tex`\ge 0.6725`}. Levinson's method gave simple zeros only for linear ${tex`Q`}, at some cost.</p>
				<p><b>Zero density.</b> Zero-density estimates bound how many zeros lie at distance ${tex`\ge\delta`} from the line. They show that almost all zeros are close to the line, but they never place a zero on it. In 2026 the logic ran the other way. Aryan had needed a zero-density hypothesis, and Baluyot, Goldston, Suriajaya and Turnage-Butterbaugh a hypothesis that the zeros lie very close to the line; the rank–trace inequality made both unnecessary.</p>
				<p><b>After August.</b> Several preprints have since pushed the constants slightly, none refereed as far as I know. Kristian Muri Knausgård (${ext(KN1, '2609.33043')}, ${ext(KN2, '2610.08965')}) claims 0.83699 and then 0.83900 for distinct zeros and 0.67353 for simple zeros on the line. Cobeli and Zaharescu (${ext(CZ, '2610.23467')}) claim more than ${tex`\tfrac89`} simple or on the line. These are not plotted in Figure 1.</p>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources</h2>
				<p class="lead">The primary sources, with the versions read.</p>
				<ol class="sources">
					<li>L. Alpöge, R. Furman, ${ext(AF, 'More than two thirds of the zeros of the Riemann zeta function are simple and on the critical line')}, arXiv:2608.13637v2 (19 August 2026; ${ext(AF1, 'v1')} 13 August). Theorems A and B, Proposition 4.1, Lemma 3.2, §1.4, §7.2, Appendices A and B. Lean: ${ext(LEAN, 'github.com/anthropics/zeta-23-lean')}, tag v1.0.</li>
					<li>Y. Lamzouri, ${ext(LAM, 'A new proof that more than 2/3 of the zeros of the Riemann zeta function are simple and on the critical line')}, arXiv:2609.02882v2 (8 September 2026). Proposition 2.1, (1.1), Appendix A; certificates at ${ext(AXIOM, 'AxiomMath/ZetaZerosV2')}.</li>
					<li>Anthropic, ${ext(POST, 'Learning more about Claude’s mathematical capabilities')}, 10 August 2026.</li>
					<li>K. Pratt, N. Robles, A. Zaharescu, D. Zeindler, ${ext(PRZZ, 'More than five-twelfths of the zeros of ζ are on the critical line')}, arXiv:1802.10521v3; Res. Math. Sci. 7 (2020). The constants 0.417293962 and 0.407511457 and the account of Feng's lengths are taken from here.</li>
					<li>H. M. Bui, J. B. Conrey, M. P. Young, ${ext(BCY, 'More than 41% of the zeros of the zeta function are on the critical line')}, arXiv:1002.4127v2; Acta Arith. 150 (2011). Formula (3.2) is the one in Figure 8.</li>
					<li>S. Feng, ${ext(FENG, 'Zeros of the Riemann zeta function on the critical line')}, arXiv:1003.0059v2; J. Number Theory 132 (2012). The survey of earlier constants (Levinson 0.3420 and 0.3474, Conrey 0.3485, Anderson 0.3532) is taken from its introduction.</li>
					<li>M. P. Young, ${ext(YOUNG, 'A short proof of Levinson’s theorem')}, arXiv:1002.4403v1, (1.3) and the value ${tex`c = 2.35\ldots`}.</li>
					<li>P. Kühn, N. Robles, D. Zeindler, ${ext(KRZ, 'On a mollifier of the perturbed Riemann zeta-function')}, arXiv:1605.02604v3.</li>
					<li>N. Levinson, ${ext(LEV, 'More than one third of zeros of Riemann’s zeta-function are on σ = 1/2')}, Adv. Math. 13 (1974). J. B. Conrey, ${ext(CON83, 'Zeros of derivatives of Riemann’s ξ-function on the critical line')}, J. Number Theory 16 (1983); ${ext(CON89, 'More than two fifths of the zeros of the Riemann zeta function are on the critical line')}, J. reine angew. Math. 399 (1989). Not read in full; their constants are as quoted in [4] and [6].</li>
					<li>S. A. C. Baluyot, D. A. Goldston, A. I. Suriajaya, C. L. Turnage-Butterbaugh, ${ext(BGSTB, 'An unconditional Montgomery theorem for pair correlation of zeros of the Riemann zeta-function')}, arXiv:2306.04799v1; Acta Arith. 214 (2024); ${ext(BGSTB2, 'Pair correlation of zeros of the Riemann zeta function I')}, arXiv:2501.14545. F. Aryan, ${ext(ARYAN, 'On an extension of the Landau–Gonek formula')}, arXiv:1902.05473v1. D. A. Goldston, A. I. Suriajaya, ${ext(GS, 'Zeta zeros on the critical line')}, arXiv:2511.20059v2. Abstracts read; the summaries in section 8 follow them and Lamzouri's introduction.</li>
					<li>K. M. Knausgård, ${ext(KN1, 'arXiv:2609.33043v2')} and ${ext(KN2, 'arXiv:2610.08965v1')}; C. Cobeli, A. Zaharescu, ${ext(CZ, 'arXiv:2610.23467v1')}. Abstracts only.</li>
					<li>A. Odlyzko, ${ext(ODLYZKO, 'tables of zeros of the Riemann zeta function')} (the first 100,000 zeros, used in the tests).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Recomputed in the page and in <code>npm run test:criticalline</code>: zeros of ${tex`Z`} against Odlyzko's table (to ${tex`10^{-9}`} by Euler–Maclaurin below ${tex`t = 100`}, to ${tex`5\cdot10^{-6}`} by Riemann–Siegel up to ${tex`t = 1000`}); ${tex`N(100) = 29`} and ${tex`N(1000) = 649`} from ${tex`\vartheta/\pi + 1 + S`} and from sign changes; winding numbers of boxes; the first failure of Gram's law at ${tex`g_{126}`}; Möbius values and mollifier coefficients; Conrey's ${tex`c`} for Levinson's choice (Young's 2.35) and the optima 0.3427 (Levinson's ${tex`P, Q`}), 0.3486 (${tex`Q = 1-x`}), 0.36582 (${tex`\theta = \tfrac12`}), 0.40896 and 0.40219 (${tex`\theta = \tfrac47`}), which are at or above Conrey's published 0.3485, 0.3658, 0.4088 and 0.4013; ${tex`R(\psi) = \tfrac43`} and ${tex`C_0 = 0.6725007`} for the two windows; Lamzouri's inequality and the rank–trace lemma on configurations. Quoted, not recomputed: every constant from BCY onwards, and everything asymptotic in the 2026 proofs.</p>
			</section>
		</article>
	</div>
	${footHtml('criticalline')}`;

mountFigure('fig-records', recordsFigure);
mountFigure('fig-hardy', hardyFigure);
mountFigure('fig-argbox', argboxFigure);
mountFigure('fig-count', countFigure);
mountFigure('fig-levinson', levinsonFigure);
mountFigure('fig-mollifier', mollifierFigure);
mountFigure('fig-littlewood', littlewoodFigure);
mountFigure('fig-kappa', kappaFigure);
mountFigure('fig-window', windowFigure);
mountFigure('fig-certificate', certificateFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
