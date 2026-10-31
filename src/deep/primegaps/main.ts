import { mountNav } from '../../nav';
import { tex, texBlock, texify } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/primegaps';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { boundsFigure } from './figures/bounds';
import { coverFigure } from './figures/cover';
import { gapsFigure } from './figures/gaps';
import { jacobsthalFigure } from './figures/jacobsthal';
import { largeFigure } from './figures/large';
import { runsFigure } from './figures/runs';
import { smoothFigure } from './figures/smooth';
import { tiltFigure } from './figures/tilt';
import '../deep.css';
import '../study.css';
import './primegaps.css';

// Deep dive: large gaps between primes (Erdős problem 4). The timeline
// entry is the August 2026 improvement by GPT-5.6 Pro; the page builds the
// covering method from the sieve of Eratosthenes up: record gaps in the
// data, runs of composites, residue-class coverings and the Chinese
// remainder theorem, Jacobsthal's function computed exactly, Rankin's smooth
// numbers, the large-prime stage of Maynard and Ford–Green–Konyagin–Tao, and
// the 2026 tilted sieve. Every figure computes what it shows.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'primegaps')!;
mountNav('deep', 'primegaps');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const EP4 = 'https://www.erdosproblems.com/4';
const EP4_CLAIMS = 'https://www.erdosproblems.com/forum/thread/4/proof-claims';
const EP4_THREAD = 'https://www.erdosproblems.com/forum/thread/4';
const SOL = 'https://github.com/DottedCalculator/ai-math/blob/main/Erdos_4_GPT_5.6_Sol.pdf';
const LEAN_SOL = 'https://github.com/plby/lean-proofs/blob/main/src/latest/ComparatorChallenges/ErdosProblems/Erdos4.lean';
const OPENAI = 'https://cdn.openai.com/pdf/51126fac-1b68-4128-9666-c908bcc16033/long_gaps.pdf';
const OPENAI_LEAN = 'https://github.com/openai/LongGapsBetweenPrimes';
const FGKMT = 'https://arxiv.org/abs/1412.5029v2';
const FGKT = 'https://arxiv.org/abs/1408.4505v1';
const MAYNARD = 'https://arxiv.org/abs/1408.5110v1';
const TAO_BLOG = 'https://terrytao.wordpress.com/2014/08/21/large-gaps-between-consecutive-prime-numbers/';
const A002386 = 'https://oeis.org/A002386';
const A048670 = 'https://oeis.org/A048670';
const OHP = 'https://doi.org/10.1090/S0025-5718-2013-02787-1';

const SECTIONS: Sections = [
	['question', 'Gaps longer than average'],
	['data', 'What the data show'],
	['runs', 'Runs you can write down'],
	['covering', 'Covering by residue classes'],
	['jacobsthal', 'Jacobsthal’s function'],
	['rankin', 'Rankin’s smooth numbers'],
	['large', 'The large primes'],
	['tilt', 'August 2026: a tilted sieve'],
	['translates', 'September 2026: covering most is enough'],
	['bounds', 'The bounds side by side'],
	['status', 'What is proved, and who checked it'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#primegaps">Timeline 2026</a> · Deep dive · Number theory · August 2026</p>
			<h1>Large gaps between primes</h1>
			<p class="dek">Near ${tex`X`} consecutive primes are ${tex`\log X`} apart on average, and some gaps are much longer. Every proof that they get longer than average works the same way: choose one residue class for each small prime so that the classes cover a long interval, then use the Chinese remainder theorem to move that interval onto integers that are all composite. In August 2026 GPT-5.6 Pro found a new way to choose the classes for the small and medium primes, the part of Rankin's 1938 procedure that every later proof had kept, and gained a factor of about ${tex`\log\log\log X`}. This page builds the method from the sieve of Eratosthenes up and computes every step.</p>
			<dl class="facts">
				<dt>Question</dt><dd>Erdős problem 4: for every ${tex`C > 0`}, are there infinitely many ${tex`n`} with ${tex`p_{n+1} - p_n > C \log n \,\frac{\log_2 n \,\log_4 n}{(\log_3 n)^2}`}? (${tex`\log_k`} is the ${tex`k`}-fold logarithm.)</dd>
				<dt>Known</dt><dd>Yes: ${ext(MAYNARD, 'Maynard')} and ${ext(FGKT, 'Ford–Green–Konyagin–Tao')}, independently, 2014; then ${ext(FGKMT, 'all five')}: ${tex`G(X) \gg \log X \,\frac{\log_2 X \log_4 X}{\log_3 X}`}</dd>
				<dt>2026</dt><dd>${tex`G(X) \gg \log X \,\frac{\log_2 X}{\log_4 X}`} (${ext(SOL, 'preprint')}, 26 August). ${texify(entry.story)}</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="question">
				<h2><small>1</small>Gaps longer than average</h2>
				<p class="lead">How far apart can two consecutive primes be?</p>
				<p>Write ${tex`G(X)`} for the longest gap ${tex`p_{n+1} - p_n`} with ${tex`p_{n+1} \le X`}. By the prime number theorem there are about ${tex`X/\log X`} primes up to ${tex`X`}, so the average gap is ${tex`\log X`} and ${tex`G(X) \ge (1 + o(1)) \log X`}. The question is how much longer than average the longest gaps get. Throughout, ${tex`L_k`} or ${tex`\log_k X`} is the ${tex`k`}-fold iterated logarithm: ${tex`L_1 = \log X`}, ${tex`L_2 = \log\log X`}, and so on.</p>
				<p>In 1931 Westzynthius proved that ${tex`G(X)/\log X \to \infty`}. Erdős improved the rate in 1935, and in 1938 Rankin proved</p>
				${texBlock`G(X) \ge (c + o(1)) \, \log X \, \frac{\log_2 X \,\log_4 X}{(\log_3 X)^2}`}
				<p>with ${tex`c = 1/3`}. For 76 years only the constant moved: to ${tex`\tfrac12 e^\gamma`} (Schönhage), ${tex`e^\gamma`} (Rankin), ${tex`1.31256\,e^\gamma`} (Maier and Pomerance, 1990) and ${tex`2e^\gamma`} (Pintz, 1997). Erdős asked whether ${tex`c`} could be taken arbitrarily large, and offered \$10,000; that is ${ext(EP4, 'problem 4')} on Thomas Bloom's list. In August 2014 James Maynard and, independently, Kevin Ford, Ben Green, Sergei Konyagin and Terence Tao proved that it can. The five then combined their methods and in 2018 published ${tex`G(X) \gg \log X \,\log_2 X \,\log_4 X / \log_3 X`}, a gain of ${tex`\log_3 X`} over Rankin.</p>
				<p>So the 2026 results do not settle problem 4; it was settled in 2014. They improve the iterated logarithms, which is the only way this problem moves. The August improvement wins another factor of about ${tex`\log_3 X`}. In September OpenAI claimed a further ${tex`\log_2 X`} by a different route. Both come with Lean proofs.</p>
				<div class="aside note">Every figure computes what it shows: a segmented sieve in a worker, an exact search for coverings, BigInt arithmetic for the Chinese remainder theorem and for primality, exact counts of smooth numbers. Every value that has a published counterpart is checked against it in the page and in <code>npm run test:primegaps</code>. None of the asymptotic bounds can be seen numerically: at ${tex`X = 10^{18}`}, ${tex`\log_3 X \approx 1.3`} and ${tex`\log_4 X \approx 0.3`}.</div>
			</section>

			<section id="data">
				<h2><small>2</small>What the data show</h2>
				<p>Cramér (1936) modelled the primes as random, with ${tex`n`} prime with probability ${tex`1/\log n`}. In that model the gaps after primes near ${tex`X`} are roughly exponential with mean ${tex`\log X`}, and the largest is about ${tex`\log^2 X`}: Cramér conjectured ${tex`\limsup G(X)/\log^2 X = 1`}. Granville later argued that the model ignores divisibility by small primes and that the limit superior should be at least ${tex`2e^{-\gamma} \approx 1.1229`}. Either way, the truth is believed to be around ${tex`\log^2 X`}, far above every proved lower bound. The best unconditional <i>upper</i> bound is ${tex`G(X) \ll X^{0.525}`} (Baker, Harman and Pintz, 2001); even the Riemann hypothesis only gives ${tex`X^{1/2}\log X`}.</p>
				<div id="fig-gaps"></div>
				<p>The data agree with the model in outline. The tail of the normalized gaps is close to exponential (falling somewhat faster than ${tex`e^{-c}`} for large ${tex`c`} at this height), and the records creep along below ${tex`\log^2 p`}. In the OEIS list of maximal gaps the largest ratio ${tex`g/\log^2 p`} is 0.9206, for the gap of 1,132 after 1,693,182,318,746,371 (${ext(OHP, 'Oliveira e Silva, Herzog and Pardi')} checked every gap below ${tex`4 \cdot 10^{18}`}).</p>
			</section>

			<section id="runs">
				<h2><small>3</small>Runs you can write down</h2>
				<p>To <i>prove</i> long gaps exist one has to exhibit long runs of composite numbers. The textbook example is ${tex`m! + 2, m! + 3, \dots, m! + m`}: ${tex`k`} divides ${tex`m! + k`}. That gives ${tex`m - 1`} composites near ${tex`X = m!`}, but ${tex`\log m! \approx m \log m`}, so the run has length only ${tex`\log X / \log\log X`}, less than the average gap. Replacing ${tex`m!`} by the primorial ${tex`P(m) = \prod_{p \le m} p`} works just as well (each ${tex`k \le m`} has a prime factor ${tex`p \le m`}, which divides ${tex`P(m)`}) and is much smaller: ${tex`\log P(m) = (1 + o(1))\,m`}. The run is now about ${tex`\log X`} long, the average gap, and no better.</p>
				<div id="fig-runs"></div>
				<p>Notice what made the primorial run work: each ${tex`k \in [2, m]`} lies in the residue class ${tex`0 \bmod p`} for some prime ${tex`p \le m`}, and ${tex`P(m) \equiv 0`} modulo all those primes. Nothing forces class 0.</p>
			</section>

			<section id="covering">
				<h2><small>4</small>Covering by residue classes</h2>
				<p>Choose any class ${tex`a_p \bmod p`} for each prime ${tex`p \le x`}. If every integer in ${tex`[1, y]`} lies in at least one chosen class, then by the Chinese remainder theorem there is an ${tex`N`} with ${tex`x < N \le x + P(x)`} and ${tex`N \equiv -a_p \pmod p`} for every ${tex`p \le x`}. For each ${tex`k \le y`} pick a prime with ${tex`k \equiv a_p`}; then ${tex`p \mid N + k`}, and ${tex`N + k > p`}, so ${tex`N + k`} is composite. Since ${tex`\log P(x) \sim x`}, this is a run of ${tex`y`} composites below ${tex`X \approx e^{x}`}.</p>
				<div class="study-eq"><p><b>Lemma</b> (as stated in FGKMT). Let ${tex`Y(x)`} be the largest ${tex`y`} such that one class per prime ${tex`p \le x`} can cover ${tex`[1, y]`}. Then ${tex`G(P(x) + Y(x) + x) \ge Y(x)`}, so ${tex`G(X) \ge Y((1 + o(1)) \log X)`}.</p></div>
				<p>Every lower bound for prime gaps since Westzynthius goes through this lemma, and the whole game is to make ${tex`y`} large compared with ${tex`x`}. Choosing ${tex`a_p = 0`} for all ${tex`p`} covers ${tex`[2, x]`}, the primorial run. To do better the classes have to cooperate. Try it:</p>
				<div id="fig-cover"></div>
				<p>Two things are visible already. A prime ${tex`p`} covers about ${tex`y/p`} positions, so small primes do most of the work and large primes very little. And once the small and medium primes have done what they can, the survivors are mopped up one at a time by primes slightly larger than ${tex`x`}: if at most ${tex`c\,x/\log x`} positions survive, enlarging ${tex`x`} by a constant factor provides enough new primes to give each survivor its own. Every construction below is judged by how few survivors it leaves.</p>
			</section>

			<section id="jacobsthal">
				<h2><small>5</small>Jacobsthal’s function</h2>
				<p>For a positive integer ${tex`m`}, Jacobsthal's function ${tex`j(m)`} is the longest gap between consecutive integers coprime to ${tex`m`}. A run of ${tex`y`} integers each sharing a factor with ${tex`P(x)`} is exactly a covering of ${tex`[1, y]`} by one class per prime (shift the run to start at 1), so ${tex`Y(x) = j(P(x)) - 1`}. Lower bounds for gaps between primes are lower bounds for Jacobsthal's function of a primorial.</p>
				<div id="fig-jacobsthal"></div>
				<p>The exact values are known only for small ${tex`k`}, and they say little about the asymptotics. The best upper bound is ${tex`Y(x) \ll x^2`}, from Iwaniec's work on Jacobsthal's function. Maier and Pomerance conjectured ${tex`Y(x) \ll x (\log x)^{2 + o(1)}`}, and if that is right, no argument through ${tex`Y`} can give more than about ${tex`G(X) \approx \log X \,(\log_2 X)^{2 + o(1)}`}, far below Cramér's ${tex`\log^2 X`}.</p>
			</section>

			<section id="rankin">
				<h2><small>6</small>Rankin’s smooth numbers</h2>
				<p>The Erdős–Rankin construction, in the form used in modern expositions (Ford's lecture notes; section 3 of the OpenAI paper), covers ${tex`[1, y]`} with ${tex`y`} a little larger than ${tex`x \log x`} in three stages.</p>
				<ol>
					<li><b>Zeros.</b> Take ${tex`a_p = 0`} for the very small primes ${tex`p \le w`} and for the medium-large primes ${tex`z < p \le x/2`}. A survivor has no prime factor in those ranges. A composite survivor cannot have a prime factor above ${tex`x/2`} either, since its cofactor would be below ${tex`2y/x < w`}. So the survivors are 1, the primes in ${tex`(x/2, y]`}, and the numbers all of whose prime factors lie in ${tex`(w, z]`}: the <b>${tex`z`}-smooth</b> numbers.</li>
					<li><b>Medium primes.</b> Choose the classes for ${tex`w < p \le z`} at random (Rankin averaged; the modern papers say "random"). Each survivor escapes with probability ${tex`\prod_{w < p \le z}(1 - 1/p) \approx \log w/\log z`}, so some choice leaves at most that fraction.</li>
					<li><b>Large primes.</b> Use the primes in ${tex`(x/2, x]`}, about ${tex`x/(2\log x)`} of them, to remove the rest, one each.</li>
				</ol>
				<p>The point is the first stage. The number of ${tex`z`}-smooth integers up to ${tex`y`}, ${tex`\Psi(y, z)`}, is tiny when ${tex`u = \log y/\log z`} is large: about ${tex`y\,\rho(u)`} with ${tex`\rho(u) = u^{-(1 + o(1))u}`}. Rankin's own bound for it is a one-line trick, ${tex`\Psi(y, z) \le \sum_{n\ z\text{-smooth}} (y/n)^\sigma = y^\sigma \prod_{p \le z}(1 - p^{-\sigma})^{-1}`} for any ${tex`0 < \sigma < 1`}, and it is still how the OpenAI paper bounds ${tex`\Psi`}.</p>
				<div id="fig-smooth"></div>
				<p>Balancing the stages gives the shape of Rankin's bound: with ${tex`w = (\log x)^{O(1)}`} and ${tex`z = x^{c\log_3 x/\log_2 x}`}, the smooth survivors become negligible, and the ${tex`\approx y/\log x`} primes in ${tex`(x/2, y]`} are cut down by ${tex`\log w/\log z`} to about ${tex`x/\log x`}, which the large primes can absorb when ${tex`y \asymp x \log x \,\log_3 x/(\log_2 x)^2`}. That is ${tex`Y(x) \gg x\log x \,\log_3 x/(\log_2 x)^2`}; with ${tex`x \approx \log X`} it becomes Rankin's ${tex`\log X \,\log_2 X \,\log_4 X/(\log_3 X)^2`}. The weak point is stage 3: each large prime removes a single survivor.</p>
			</section>

			<section id="large">
				<h2><small>7</small>The large primes</h2>
				<p>A class mod ${tex`p`} for ${tex`p \in (x/2, x]`} meets ${tex`[1, y]`} in at most ${tex`\lceil 2y/x \rceil`} numbers, a few times ${tex`\log x`}, of which typically none survive. Rankin's stage 3 gets one kill per prime. If each large prime could instead hit a class containing ${tex`r`} survivors, the survivor budget would grow by a factor ${tex`r`}, and that is what was done in 2014.</p>
				<div id="fig-large"></div>
				<p>After stages 1 and 2 the survivors are essentially the primes in ${tex`(x/2, y]`}, so a good class for ${tex`p`} is a ${tex`q`} with many of ${tex`q, q + p, q + 2p, \dots`} prime. Ford, Green, Konyagin and Tao found such classes with the results of Green, Tao and Ziegler on linear equations in primes, which give arithmetic progressions of primes of any fixed length ${tex`r`}. Maynard used his multidimensional sieve from the bounded-gaps work, which finds tuples ${tex`q + h_1 p, \dots, q + h_k p`} containing many primes, with quantitative control. Either way ${tex`r`} can be made as large as one likes, which is exactly "${tex`c`} arbitrarily large". (${ext(TAO_BLOG, 'Tao’s blog post')} describes both.)</p>
				<p>FGKMT then made ${tex`r`} grow like ${tex`\log_2 x`}. The difficulty is overlap: if each prime independently picks a random rich class, many survivors are hit twice and others not at all, and that waste had cost Maynard's quantitative version a factor ${tex`\log_4 X`}. FGKMT replaced independent choices by a hypergraph covering theorem, a generalisation of Pippenger and Spencer's theorem proved by the Rödl nibble: when every survivor lies in about the same number of candidate classes and the classes rarely share pairs of survivors, one can choose classes that cover almost everything with almost no waste. Maynard's sieve weights supply the candidate classes and make the degrees nearly uniform. That gave ${tex`Y(x) \gg x \log x \,\log_3 x / \log_2 x`}.</p>
				<p>Through all of this, stage 1 stayed as Rankin left it: zeros, then the smooth numbers are negligible. The composites were never the problem.</p>
			</section>

			<section id="tilt">
				<h2><small>8</small>August 2026: a tilted sieve</h2>
				<p>On 26 August 2026 the user DottedCalculator posted to the Erdős problems site a 48-page preprint, ${ext(SOL, '“A tilted residue-class construction for long prime-free intervals”')}, dated 25 August and authored by "GPT 5.6 Sol" (the site credits GPT-5.6 Pro). It claims</p>
				${texBlock`Y(x) \gg x \,\frac{\log x}{\log_3 x}, \qquad G(X) \gg \frac{\log X \,\log_2 X}{\log_4 X}.`}
				<p>Its external inputs are classical prime-distribution theorems and two results of FGKMT (their multidimensional sieve estimate and their quantitative hypergraph covering theorem). Thomas Bloom's ${ext(EP4, 'exposition')} isolates two new ideas. Both change stages 1 and 2, the part that had not moved since 1938.</p>
				<p><b>Idea 1: tilt the random choice towards 0.</b> Keep ${tex`a_p = 0`} for ${tex`p \le w`}, but for every ${tex`w < p \le x/2`} choose ${tex`a_p`} at random, taking 0 with high probability: each nonzero class has probability ${tex`\beta_p`}, with ${tex`\beta_p/(1 - \beta_p) = f(p)/(p - 1)`} for a multiplicative weight ${tex`f(p) = p^{-t/\log x}`}. Then a survivor ${tex`n`} of stage 1 escapes every such prime with probability exactly</p>
				${texBlock`\Pr[n \text{ survives}] = A \prod_{p \mid n} f(p), \qquad A = \prod_{w < p \le x/2} (1 - \beta_p).`}
				<p>For a prime ${tex`n`} the product is empty; for a composite with all its factors in range it is ${tex`f(n) \approx e^{-t}`}. The tilt interpolates between Rankin's two kinds of stage: ${tex`t = 0`} is uniform random classes, and ${tex`t \to \infty`} is all zeros.</p>
				<div id="fig-tilt"></div>
				<p>Bloom's computation shows idea 1 alone cannot beat Rankin. To keep the primes in check one needs ${tex`t`} not too large, and then about ${tex`y/\log_2 x`} composites remain, each surviving with probability around ${tex`A e^{-t}`}, still far more than the ${tex`x/\log x`} the large primes can absorb one at a time. Uniform choices for the large primes are useless against them (most classes contain no surviving composite), and class 0 is useless too: none of these composites has a prime factor in ${tex`(x/2, x]`}.</p>
				<p><b>Idea 2: weight the large primes towards classes that hold surviving composites.</b> For half of the primes ${tex`p \in (x/2, x]`}, choose the class ${tex`b`} with probability proportional to ${tex`q^{-k}\binom{m_{p,b}}{k}/\binom{r_{p,b}}{k}`}, where ${tex`m_{p,b}`} counts surviving composites in the class, ${tex`r_{p,b}`} all candidates, and ${tex`q`} is the typical survival probability. Two composites in the same class mod ${tex`p`} differ by ${tex`hp`} with ${tex`|h| < 2y/x < w`}, and neither has a prime factor ${tex`\le w`} or equal to ${tex`p`}, so they are coprime and survive independently enough; with a large constant in the weights, their sum is at most 1 on average. The gain comes from conditioning: given that ${tex`n`} survived, its class is about ${tex`1/q`} times more likely to be rich than a typical class, so each large prime kills ${tex`n`} with probability about ${tex`1/(qp)`} rather than ${tex`1/p`}. With ${tex`t`} a large multiple of ${tex`\log_3 x`} the composites are all removed. The other half of the large primes deals with the surviving primes by the FGKMT machinery, unchanged.</p>
				<p>Neither idea gained anything alone; Bloom reports trying each and getting nothing better than Rankin. Together they give ${tex`Y(x) \gg x\log x/(\log_2 x\,\log_3 x)`} without any of the FGKMT machinery (Bloom's sketch, heuristic as he notes), and with FGKMT on top, the full ${tex`x \log x/\log_3 x`}. Ben Green, one of the FGKMT authors, wrote on the problem's discussion thread:</p>
				<blockquote>“The sieving procedure is different to the Erdos-Rankin one which underpinned all bounds on the problem since 1938, and it wins ${tex`\log_3 N`} over that procedure. The [FGKMT] paper also wins a ${tex`\log_3 N`}. These wins are essentially independent of one another … this new sieving procedure by itself could have claimed the Erdos 10000 dollars for this question, and it could have been discovered in the 1960s (or possibly earlier).” <cite>Ben Green, ${ext(EP4_CLAIMS, '28 August 2026')}</cite></blockquote>
				<p>Bloom's exposition says the same in its own words: the new ideas are "purely 'elementary'" and "could have been discovered decades earlier." Green also called the preprint's exposition "certainly horrific"; DottedCalculator explained that he had asked the model for a self-contained version, every step spelled out, after a 19-page first draft he could not follow.</p>
			</section>

			<section id="translates">
				<h2><small>9</small>September 2026: covering most is enough</h2>
				<p>In early September OpenAI posted an 8-page paper, ${ext(OPENAI, '“Improved long gaps between primes”')}, whose proof it attributes to GPT-6 Astra, with a Lean proof in the repository ${ext(OPENAI_LEAN, 'openai/LongGapsBetweenPrimes')}. It claims</p>
				${texBlock`G(X) \gg \log X \,\frac{(\log_2 X)^2 \,\log_4 X}{(\log_3 X)^2},`}
				<p>Rankin's bound times ${tex`\log_2 X`}. It keeps Rankin's sieve and changes the lemma of section 4 instead. The input is a statement about translates:</p>
				<div class="study-eq"><p><b>Proposition 1.2</b> (OpenAI). There is ${tex`0 < \delta < 1/2`} such that for large ${tex`x`}, with ${tex`Q = P(x)`}: if ${tex`x < H \le x(\log x)^2`} and ${tex`S \subseteq [1, H]`} has at most ${tex`\delta x`} elements, then for every ${tex`0 \le b < Q`} some ${tex`1 \le t \le e^x`} makes ${tex`b + Qt + s`} composite for every ${tex`s \in S`}.</p></div>
				<p>The classes ${tex`a_p`} fix ${tex`N \bmod Q`}; the proposition then chooses which of the ${tex`e^x`} lifts ${tex`N = b + Qt`} to use, so that each leftover ${tex`b + Qt + s`} picks up a prime factor between ${tex`x^6`} and ${tex`e^{x/(\log x)^5}`}. It is proved with a nonnegative weight on ${tex`t`}, the square of a truncated product of divisor sums, in the spirit of Selberg's sieve and Green and Tao's enveloping sieve. The effect is that up to ${tex`\delta x`} survivors may remain after the residue classes, instead of ${tex`O(x/\log x)`}: the sieve only has to cover 99% of the interval. Rankin's balance then gains a factor ${tex`\log x`} in the survivor budget, which becomes ${tex`\log_2 X`} in the gap. As of the forum discussion of 4 September, nobody knew how to combine this gain with the August one; Boris Alexeev, who submitted OpenAI's claim to the site, wrote "I do not know how to combine this ${tex`\log_2`} improvement with either of the other improvements."</p>
			</section>

			<section id="bounds">
				<h2><small>10</small>The bounds side by side</h2>
				<div id="fig-bounds"></div>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>G(X) / log X ≫</th></tr>
					<tr><td>1931</td><td>Westzynthius: gaps are unboundedly larger than average</td><td class="bound">L₃ / L₄</td></tr>
					<tr><td>1935</td><td>Erdős</td><td class="bound">L₂ / L₃²</td></tr>
					<tr><td>1936</td><td>Cramér: random model, conjecture G(X) ~ log² X</td><td class="bound">L₁ (conj.)</td></tr>
					<tr><td>1938</td><td>Rankin; constant improved by Schönhage, Rankin, Maier–Pomerance (1990), Pintz (1997)</td><td class="bound">L₂ L₄ / L₃²</td></tr>
					<tr><td>2014</td><td>Maynard; Ford–Green–Konyagin–Tao: the constant can be arbitrarily large</td><td class="bound">C · L₂ L₄ / L₃²</td></tr>
					<tr><td>2014–18</td><td>Ford–Green–Konyagin–Maynard–Tao, J. Amer. Math. Soc. 31 (2018)</td><td class="bound">L₂ L₄ / L₃</td></tr>
					<tr class="now"><td>Aug 2026</td><td>GPT-5.6 Pro, prompted by DottedCalculator; Lean proof by Boris Alexeev</td><td class="bound">L₂ / L₄</td></tr>
					<tr class="now"><td>Sep 2026</td><td>OpenAI (GPT-6 Astra), with a Lean proof; not combined with the above</td><td class="bound">L₂² L₄ / L₃²</td></tr>
				</table>
			</section>

			<section id="status">
				<h2><small>11</small>What is proved, and who checked it</h2>
				<p><b>The August result</b> is a preprint, not refereed. On 27 August Boris Alexeev ${ext(LEAN_SOL, 'posted a Lean formalization')}, writing that the result "has been formalized unconditionally in Lean"; the statement checked is the gap bound above, ${tex`G(X) \ge C \log X \log_2 X/\log_4 X`} for large ${tex`X`}, alongside the FGKMT bound. The same day Ben Green wrote: "Following a few hours thought and some conversations with Terry Tao and James Maynard I became more or less convinced this is correct." He added that a subset of the FGKMT authors would write a human version on a timescale of months, and later that they "won't be claiming any reward" for it. Bloom's exposition is a heuristic sketch, as it says itself. This page has not rebuilt or audited the Lean development, and found no published human rewrite by the end of October 2026.</p>
				<p><b>The September claim</b> is an 8-page OpenAI preprint whose repository, according to the paper, contains a complete Lean proof of its main theorem. The proof-claims page of the Erdős problems site lists it, with the site's standard warning that a listing is no guarantee of correctness. This page found no independent expert assessment of it.</p>
				<p><b>The timeline entry</b> originally credited the "elementary" remark to Ben Green. The word is Thomas Bloom's, in his exposition; Green's comparable remark is the one quoted in section 8.</p>
			</section>

			<section id="sources">
				<h2><small>12</small>Sources</h2>
				<ol class="sources">
					<li>T. F. Bloom, ${ext(EP4, 'Erdős Problem #4')}, with the exposition of the 2026 argument (last edited 31 August 2026); ${ext(EP4_CLAIMS, 'proof claims and their discussion')}; ${ext(EP4_THREAD, 'comment thread')}. Accessed 31 October 2026.</li>
					<li>GPT 5.6 Sol, ${ext(SOL, 'A tilted residue-class construction for long prime-free intervals')}, preprint dated 25 August 2026, posted by DottedCalculator.</li>
					<li>B. Alexeev, ${ext(LEAN_SOL, 'Lean statement of the Erdős 4 bounds')} in plby/lean-proofs (commits of 27 August 2026).</li>
					<li>OpenAI, ${ext(OPENAI, 'Improved long gaps between primes')}, preprint (September 2026), and ${ext(OPENAI_LEAN, 'openai/LongGapsBetweenPrimes')}.</li>
					<li>K. Ford, B. Green, S. Konyagin, J. Maynard, T. Tao, ${ext(FGKMT, 'Long gaps between primes')}, J. Amer. Math. Soc. 31 (2018) 65–105. The history of the constants in section 1 and the lemma in section 4 are taken from its introduction.</li>
					<li>K. Ford, B. Green, S. Konyagin, T. Tao, ${ext(FGKT, 'Large gaps between consecutive prime numbers')}, Ann. of Math. 183 (2016). J. Maynard, ${ext(MAYNARD, 'Large gaps between primes')}, Ann. of Math. 183 (2016).</li>
					<li>R. A. Rankin, The difference between consecutive prime numbers, J. London Math. Soc. 13 (1938) 242–247. P. Erdős, On the difference of consecutive primes, Quart. J. Math. Oxford 6 (1935) 124–128. E. Westzynthius, Comment. Phys.-Math. Soc. Sci. Fenn. 5 (1931).</li>
					<li>T. Oliveira e Silva, S. Herzog, S. Pardi, ${ext(OHP, 'Empirical verification of the even Goldbach conjecture and computation of prime gaps up to 4·10¹⁸')}, Math. Comp. 83 (2014).</li>
					<li>OEIS ${ext(A002386, 'A002386')} and A005250 (maximal gaps), ${ext(A048670, 'A048670')} (Jacobsthal function of the primorials).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Exact checks run in the page and in <code>npm run test:primegaps</code>: the sieve reproduces π(10⁸) = 5,761,455 and every maximal gap up to 10⁸ in OEIS (to 1.3·10⁹ in the test); the covering search reproduces j(P_k) from A048670 for k ≤ 14 and agrees with a brute-force scan of a full period for k ≤ 8; every covering it returns is verified position by position, and its Chinese-remainder N is checked to start a run of composites; Ψ(x, y) is checked against trial division, ρ(2) = 1 − log 2, and Rankin's bound against Ψ; the tilted survival law A ∏ f(p) is checked against exhaustive enumeration in exact rational arithmetic.</p>
			</section>
		</article>
	</div>
	${footHtml('primegaps')}`;

mountFigure('fig-gaps', gapsFigure);
mountFigure('fig-runs', runsFigure);
mountFigure('fig-cover', coverFigure);
mountFigure('fig-jacobsthal', jacobsthalFigure);
mountFigure('fig-smooth', smoothFigure);
mountFigure('fig-large', largeFigure);
mountFigure('fig-tilt', tiltFigure);
mountFigure('fig-bounds', boundsFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
