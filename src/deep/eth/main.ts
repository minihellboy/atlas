import { mountNav } from '../../nav';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/eth';
import { tex, texBlock } from '../../tex';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { benchFigure } from './figures/bench';
import { costsFigure } from './figures/costs';
import { growthFigure } from './figures/growth';
import { historyFigure } from './figures/history';
import { octonionFigure } from './figures/octonion';
import { parityFigure } from './figures/parity';
import { phaseFigure } from './figures/phase';
import { pillarsFigure } from './figures/pillars';
import { sparsifyFigure } from './figures/sparsify';
import { swapsFigure } from './figures/swaps';
import { webFigure } from './figures/web';
import { samplingFigure } from './figures/sampling';
import { transfersFigure } from './figures/transfers';
import '../deep.css';
import './eth.css';

// Deep dive: the October 2026 claimed refutations of the Exponential Time
// Hypothesis (OpenAI, "The Exponential Time Hypothesis is False", and,
// independently, Anthropic, "A 2^{o(n)} Time Algorithm for 3-SAT")

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'eth')!;
mountNav('deep', 'eth');

const URL = {
	paper: 'https://github.com/openai/math/blob/main/preprints/The-Exponential-Time-Hypothesis-is-False-October-25-2026/paper.pdf',
	doc: 'https://github.com/openai/math/blob/main/lean/docs/378.md',
	lean: 'https://github.com/openai/math/blob/main/lean/ComparatorChallenges/SubexponentialSAT.lean',
	final: 'https://github.com/openai/math/blob/main/lean/OAI/Algorithms/SubexponentialSAT/SqrtLogSpace/Final.lean',
	announce: 'https://openai.com/index/building-scientific-understanding-with-academic-communities/',
	anthropic: 'https://github.com/anthropics/formal-math/tree/main/eth',
	anthropicPdf: 'https://github.com/anthropics/formal-math/blob/main/eth/paper.pdf',
	anthropicLean: 'https://github.com/anthropics/formal-math/blob/main/eth/MainResults.lean',
	letter: 'https://docs.google.com/document/d/1adB0IhJgLzsmbfCgoLrtoJTjnlPf74UnyjMo35P5JHo/edit',
	unite: 'https://www.unite.ai/openai-says-its-models-produced-three-proofs-in-math-cs-and-physics/',
	tnw: 'https://thenextweb.com/news/openai-exponential-time-hypothesis-false-kakeya-yang-mills',
	wikiEth: 'https://en.wikipedia.org/wiki/Exponential_time_hypothesis',
	wikiAI: 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_by_artificial_intelligence',
	threesum: `${BASE}deep/threesum/`,
	ns: `${BASE}deep/navierstokes/#lean`,
};
const a = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

const SECTIONS: Sections = [
	['hypothesis', 'The hypothesis'],
	['bench', 'A SAT bench in the browser'],
	['threshold', 'Where the hard formulas are'],
	['history', 'Forty years of exponents'],
	['claim', 'October 2026: two claims'],
	['growth', 'Subexponential, for an engineer'],
	['algorithm', 'How the OpenAI algorithm counts'],
	['general', 'From three occurrences to any k-CNF'],
	['anthropic', 'The other proof: tensor networks'],
	['counting', 'Counting, space, determinism'],
	['sampling', 'From counts to uniform solutions'],
	['transfers', 'Spend the saving on a reduction'],
	['web', 'What falls, what stands'],
	['lean', 'What the Lean statement certifies'],
	['review', 'Verification and review'],
	['sources', 'Sources'],
];

// The comparator statement, verbatim (lean/ComparatorChallenges/SubexponentialSAT.lean)
const LEAN_SRC = `noncomputable def runtimeScale (n : ℕ) : ℝ :=
  (n : ℝ) * (Real.log (Real.log ((n : ℝ) + 16))) ^ 2 /
    Real.sqrt (Real.log ((n : ℝ) + 16))

noncomputable def runtimeBound (constant exponentConstant : ℝ)
    (degree inputBits numVars : ℕ) : ℝ :=
  constant * ((inputBits : ℝ) + 1) ^ degree *
    (2 : ℝ) ^ (exponentConstant * runtimeScale numVars)

theorem exact_count_and_sat (k : ℕ) (hk : 2 ≤ k) :
    ∃ (machine : Computation.PrimitiveMachine)
      (countTape answerTape : Fin machine.tapeCount)
      (C A S : ℝ) (d e : ℕ),
      0 < C ∧ 0 < A ∧ 0 < S ∧ 0 < d ∧ 0 < e ∧
      ∀ (n : ℕ) (F : SAT.CNF (Fin n)), SAT.WidthAtMost k F →
        ∃ (time : ℕ) (final : LocatedCfg machine),
          Computation.Trace (locatedStep machine) time
            (locatedInit machine (Encoding.encodeCNF F)) final ∧
          final.config.tapes countTape =
            Turing.Tape.mk₁ ((countWord (SAT.count F)).map some) ∧
          final.config.tapes answerTape =
            Turing.Tape.mk₁ [some (decide (0 < SAT.count F))] ∧
          final.config.state = Sum.inl (decide (0 < SAT.count F)) ∧
          BinaryArithmetic.toNat (countWord (SAT.count F)) = SAT.count F ∧
          (countWord (SAT.count F)).length ≤ n + 1 ∧
          (time : ℝ) ≤ OAI.Algorithms.SubexponentialSAT.SqrtLog.Statement.runtimeBound C A d
            (Encoding.formulaBitLength F) n ∧
          ∀ (prefixSteps : ℕ) (intermediate : LocatedCfg machine),
            prefixSteps ≤ time →
            Computation.Trace (locatedStep machine) prefixSteps
              (locatedInit machine (Encoding.encodeCNF F)) intermediate →
            (visitedSpace intermediate : ℝ) ≤
              S * ((Encoding.formulaBitLength F : ℝ) + 1) ^ e := by
  sorry`;

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const leanHtml = LEAN_SRC.split('\n')
	.map((line, i) => `<span class="n">${i + 1}</span>${esc(line).replace(/\b(theorem|def|noncomputable|by|sorry)\b/g, '<span class="k">$1</span>')}`)
	.join('\n');

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#eth">Timeline 2026</a> · Deep dive · Complexity · 26 October 2026</p>
			<h1>The Exponential Time Hypothesis, refuted?</h1>
			<p class="dek">For 27 years, most lower bounds in algorithms rested on one assumption: 3-SAT needs exponential time. In October 2026 two AI labs independently claimed deterministic algorithms that count the solutions of any ${tex`k`}-CNF formula in time ${tex`2^{O(n \log\log n/\sqrt{\log n})}`}. That bound is subexponential and still far from polynomial, and for practical purposes it is useless.</p>
			<dl class="facts">
				<dt>Papers</dt><dd>OpenAI, ${a(URL.paper, 'The Exponential Time Hypothesis is False')} · 17 Oct, revised 25 Oct<br>Anthropic (Claude), ${a(URL.anthropicPdf, `A ${tex`2^{o(n)}`} Time Algorithm for 3-SAT`)} · 49 pages · 26 Oct</dd>
				<dt>Bound</dt><dd>${tex`(n+m)^{O_k(1)} \cdot 2^{O_k(n \log\log n / \sqrt{\log n})}`} time, polynomial space; ${tex`2^{O(n/\sqrt{\log n})}`} when ${tex`m = O(n)`}</dd>
				<dt>Lean</dt><dd>OpenAI: ${a(URL.doc, `the weaker exponent ${tex`n(\log\log n)^2/\sqrt{\log n}`}`)}, with a polynomial-space bound · Anthropic: ${a(URL.anthropicLean, 'its full Main Theorem')}</dd>
				<dt>Found</dt><dd>Both on 16 October 2026, by an internal OpenAI model and by an internal Claude model</dd>
				<dt>Reviewers</dt><dd>Russell Impagliazzo, Ramamohan Paturi (UC San Diego), Ryan Williams (MIT)</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="hypothesis">
				<h2><small>1</small>The hypothesis</h2>
				<p class="lead">Take ${tex`n`} Boolean variables and a list of clauses, each an OR of at most three literals such as ${tex`x_3 \lor \lnot x_7 \lor x_9`}. Is there an assignment that makes every clause true?</p>
				<p>That is <b>3-SAT</b>, the canonical NP-complete problem (Cook 1971). Checking an assignment is easy; the obvious algorithm tries all ${tex`2^n`} rows of the truth table. At ${tex`n = 100`} that is ${tex`10^{30}`} rows. Fifty years of algorithm design brought the worst case down from ${tex`2^n`} to about ${tex`1.307^n`}, still exponential. In 1999 Russell Impagliazzo and Ramamohan Paturi turned that experience into a precise conjecture. Define, for each clause width ${tex`k`},</p>
				<div class="eq"><small>The exponents ${tex`s_k`} (Impagliazzo–Paturi 1999)</small>${texBlock`s_k = \inf\,\{\, \delta \geq 0 : k\text{-SAT on } n \text{ variables can be solved in time } O(2^{\delta n}) \,\}`}<small>Exponential Time Hypothesis (ETH)</small><div class="eq-line">${tex`s_3 > 0`}: some ${tex`\delta > 0`} has no ${tex`2^{\delta n}`}-time algorithm for 3-SAT</div><small>Strong ETH (SETH)</small><div class="eq-line">${tex`s_k \to 1`} as ${tex`k \to \infty`}: for wide clauses, nothing beats brute force by an exponential factor</div></div>
				<p>With Francis Zane they proved the <b>sparsification lemma</b> (2001), which makes ETH robust: it does not matter whether you measure in variables ${tex`n`} or clauses ${tex`m`}, and 3-SAT is as hard as ${tex`k`}-SAT for every ${tex`k`} up to the constant in the exponent. ETH became the default assumption behind "this algorithm is optimal" statements for NP-hard problems, and SETH did the same for problems in P, such as edit distance. In 2019 Ryan Williams, asked to put numbers on it, estimated a 70% chance that ETH is true and 25% for SETH (as cited in the Anthropic paper).</p>
				<div class="aside"><b>Subexponential is not polynomial.</b> Refuting ETH means ${tex`s_3 = 0`}: 3-SAT in ${tex`2^{o(n)}`}, that is ${tex`2^{\eps n}`} for every ${tex`\eps > 0`} eventually. A function like ${tex`2^{n/\sqrt{\log n}}`} qualifies, and it is still superpolynomial: at ${tex`n = 10^6`} it is about ${tex`2^{270\,000}`}. ETH implies P ≠ NP, but its failure says nothing about P vs NP. Subexponential bounds also do not transfer through general polynomial-time reductions, since a reduction can blow ${tex`n`} up to ${tex`n^2`}; this is why not every NP problem becomes subexponential (OpenAI paper, §1).</div>
			</section>

			<section id="bench">
				<h2><small>2</small>A SAT bench in the browser</h2>
				<p>Before the theory, the engineering. The bench below generates a random formula and runs five classical solvers on it, each real code and each counting its own work. <b>Brute force</b> scans all ${tex`2^n`} assignments with bit masks. <b>DPLL</b> (Davis–Putnam–Logemann–Loveland, 1962) branches on a variable, propagates forced unit clauses, and backtracks on conflict. The <b>#SAT counter</b> is DPLL that does not stop at the first model: it splits the formula into variable-disjoint components, multiplies their counts, and caches components it has seen, the core idea of practical model counters. <b>Schöning's walk</b> starts from a random assignment and flips a random variable of a random violated clause, restarting every ${tex`3n`} flips; its expected running time is ${tex`(4/3)^n`} for 3-SAT. <b>PPZ</b> assigns variables in a random order, guessing unless a clause forces the value.</p>
				<div id="fig-bench"></div>
				<p>Two engineering lessons. First, on random formulas DPLL with a decent branching rule is astonishingly good: a few hundred decisions at ${tex`n = 100`}, nowhere near ${tex`2^{100}`}. Second, the randomized solvers are <b>one-sided</b>: they can prove satisfiability by exhibiting a model, but on an unsatisfiable formula they can only run out of budget. Every worst-case bound in this story is about the hardest formula of each size, and the 2026 algorithms, like DPLL and brute force, are deterministic and complete, and they count.</p>
			</section>

			<section id="threshold">
				<h2><small>3</small>Where the hard formulas are</h2>
				<p>Random 3-CNF formulas have a sharp <b>satisfiability threshold</b>. With few clauses per variable almost every formula is satisfiable and easy; with many, almost every formula is unsatisfiable and a solver finds a short refutation. In between, near ${tex`\alpha = m/n \approx 4.27`}, satisfiable and unsatisfiable formulas look alike and DPLL works hardest. The figure measures this on 3,900 fresh formulas.</p>
				<div id="fig-phase"></div>
				<p>The threshold is a statement about averages, and ETH is not. The hypothesis is about the <i>worst</i> formula, and its proof-theoretic cousins are unconditional: resolution, the proof system underlying DPLL and clause learning, needs exponentially long refutations of random 3-CNFs above the threshold (Chvátal–Szemerédi 1988). So no DPLL-style solver can be subexponential, and the 2026 algorithms are not DPLL-style. They are algebraic.</p>
			</section>

			<section id="history">
				<h2><small>4</small>Forty years of exponents</h2>
				<p>The history of 3-SAT algorithms is a history of shaving the base of an exponential. Monien and Speckenmeyer (1985) branched cleverly and got below ${tex`2^n`}. Paturi, Pudlák and Zane (1997) and then PPSZ added randomness and bounded resolution; Schöning's 1999 random walk hit ${tex`(4/3)^n`} with a three-line algorithm. After that, progress came in the third decimal: Hertli extended PPSZ's 1.308 to all formulas (2011), Hansen, Kaplan, Zamir and Zwick biased its guesses (2019), and a 2026 preprint by Jiang and Cai reached ${tex`1.307031578^n`}. Deterministic algorithms lagged (Liu 2018: ${tex`1.32793^n`}), and exact counting lagged further (#3-SAT at ${tex`1.637^n`}, Kutzkov).</p>
				<div id="fig-history"></div>
				<p>For SETH the telling pattern was in ${tex`k`}: PPSZ and Schöning save only about a factor ${tex`2^{\Theta(n/k)}`}, so their bases tend to 2 as clauses widen. The 2026 claims do not move a base. They change the form of the bound.</p>
			</section>

			<section id="claim">
				<h2><small>5</small>October 2026: two claims</h2>
				<p>On 26 October 2026 OpenAI ${a(URL.announce, 'announced')} three results produced by internal models, one of them a disproof of ETH. Its model found the natural-language disproof on 16 October; OpenAI formalized it in Lean on 17 October, revised the manuscript on 25 October with sharper bounds in the number of clauses ${tex`m`}, and released the paper and Lean code on GitHub. The same day Anthropic published ${a(URL.anthropic, 'its own paper and Lean proof')}: according to it, "the core algorithm was found on October 16 by an internal Claude research model with 14M output tokens and no human input", and "independently and concurrently, an internal model at OpenAI claims to have proven a similar result". Both algorithms are deterministic and both <i>count</i> satisfying assignments.</p>
				<div class="table-scroll"><table class="history">
					<tr><th>Source</th><th>What is claimed</th><th>Time bound</th></tr>
					<tr><td>OpenAI</td><td>Theorem 1.1, any number of clauses ${tex`m`}; space ${tex`(n+m)^{O_k(1)}`} bits</td><td class="bound">${tex`(n+m)^{O_k(1)} \cdot 2^{O_k(n \log\log n/\sqrt{\log n})}`}</td></tr>
					<tr><td>OpenAI</td><td>Theorem 1.1, sparse formulas, ${tex`m \leq Dn`}</td><td class="bound">${tex`(n+m)^{O_{k,D}(1)} \cdot 2^{O_{k,D}(n/\sqrt{\log n})}`}</td></tr>
					<tr><td>OpenAI</td><td>Lean, per ${a(URL.doc, '378.md')}: exact count, SAT bit, polynomially many tape cells; ${tex`L`} = input bit length</td><td class="bound">${tex`(L+1)^{O_k(1)} \cdot 2^{O_k(n (\log\log n)^2/\sqrt{\log n})}`}</td></tr>
					<tr><td>Anthropic</td><td>Theorem 1, constant independent of ${tex`k`}, word RAM; Lean on Mathlib's Turing machines</td><td class="bound sm">${tex`2^{O(\min\{k^2 n \log\log n/\sqrt{\log n},\ km/\sqrt{\log m}\})}`}</td></tr>
					<tr class="now"><td>Both</td><td>Consequence: ETH, SETH, #ETH, Gap-ETH and NSETH are false</td><td class="bound">${tex`s_3 = 0`}</td></tr>
				</table></div>
				<p>The square root matters: the saving in the exponent is a factor of about ${tex`\sqrt{\log n}`}, so the abstract of the OpenAI paper writes the bound as ${tex`2^{n/(\log n)^{1/2+o(1)}}`}. Both papers are emphatic that this is theory. Anthropic's: "Our result is purely asymptotic … the bound we prove does not improve on the ${tex`2^n`} of exhaustive search unless ${tex`n > 10^{10\,000}`}" for 3-CNFs with ${tex`m = 5n`}, and not unless ${tex`n > 10^{10^8}`} for its bound in ${tex`n`} alone. OpenAI's announcement: "Finding such algorithms, and turning theoretical advances into practical improvements, will require significant further research."</p>
				<div class="aside note">As of 29 October 2026 both claims are announced and machine-checked in Lean, neither has been independently verified in public, and neither is peer reviewed. The OpenAI result is being examined by a group around the hypothesis's original authors (section 13). The rest of this page follows the papers' own descriptions; "the algorithm" means OpenAI's unless stated otherwise.</div>
			</section>

			<section id="growth">
				<h2><small>6</small>Subexponential, for an engineer</h2>
				<p>How much is ${tex`2^{n/\sqrt{\log n}}`}? Less than ${tex`2^n`} by a factor that grows without bound, and more than any polynomial. The calculator puts the three claimed bounds next to brute force, the best exponential algorithm, and some reference curves. The hidden constant in the exponent is unknown for all three claimed bounds, so it is a slider.</p>
				<div id="fig-growth"></div>
				<p>Read the right panel first. On a doubly logarithmic axis the claimed exponents creep towards zero: subexponential, as advertised, but at a rate of ${tex`1/\sqrt{\log n}`}. To halve the exponent per variable you must raise ${tex`n`} to the fourth power. With ${tex`c = 1`} the curves look competitive at modest ${tex`n`}, but ${tex`c = 1`} is a fiction. With the parameters the proofs actually use, both papers place the break-even point with brute force at sizes like ${tex`10^{10^8}`}, beyond any physical computation. Brute force at ${tex`n = 100`} already needs ${tex`4\cdot 10^{13}`} years.</p>
				<div class="aside">The engineering content of the result is not a faster SAT solver. It is a proof that the exponential wall is not where everyone assumed, and in principle a map of where the algebraic slack is. OpenAI's announcement says as much: the refutation "reopens questions about how much faster these tasks could become, and may help guide the search for better algorithms".</div>
			</section>

			<section id="algorithm">
				<h2><small>7</small>How the OpenAI algorithm counts</h2>
				<p>The paper's §2 explains the whole algorithm for a special case first: a 3-CNF in which every variable occurs in at most three clauses. Section 8 below explains why that case is enough. Here is the argument in six steps, following the paper.</p>
				<ol class="steps">
					<li><b>Counting as a polynomial sum.</b> Give each clause its satisfaction polynomial, e.g. ${tex`x_a \lor \lnot x_b \lor x_c \mapsto \Phi = 1 - (1 - X_a)X_b(1 - X_c)`}, which is 1 on satisfying inputs and 0 otherwise. Then ${tex`\#F = \sum_{x\in\{0,1\}^n} \prod_e \Phi_e(x)`}. With three occurrences per variable the product has degree at most ${tex`3n`}. This is still a sum of ${tex`2^n`} terms.</li>
					<li><b>The dream.</b> If the variables split into ${tex`r`} groups of size ${tex`\leq 2n/r`} with every clause inside one group, the sum would factor into a product of ${tex`r`} group sums, costing ${tex`r\cdot 2^{2n/r}`}. Real formulas, especially expanders, have no such split: every balanced cut is crossed by ${tex`\Omega(n)`} clauses.</li>
					<li><b>Deform the formula.</b> Introduce a parameter ${tex`T`} and replace each occurrence of ${tex`X_v`} in clause ${tex`e`} by a <i>replacement linear form</i> ${tex`\langle P_{e,v}(T), X\rangle`} whose coefficients are polynomials in ${tex`T`} of degree ${tex`\leq R`}, and which equals ${tex`X_v`} at ${tex`T = 0`}. The deformed sum ${tex`H(T)`} is a polynomial with ${tex`H(0) = \#F`} and ${tex`\deg H \leq 3nR`}. At ${tex`T = 0`} nothing has changed; the forms are designed to be convenient at the other points ${tex`T = 1, \dots, Q`}.</li>
					<li><b>At each point, separate the groups by fixing a few measurements.</b> At ${tex`t \in [Q]`} the forms admit an <b>${tex`(r, \tau, D)`}-design</b>: groups ${tex`S_1 \dots S_r`}, an integer measurement matrix ${tex`C_g`} per group with at most ${tex`2\tau n`} rows in total and row sums of absolute values ${tex`\leq D`}, and an assigned group for every clause, such that each clause's forms depend on other groups only through their measurements ${tex`y_h = C_h x_h`}. Fix all measurement values, and the sum factors into group sums again: ${tex`H(t) = \sum_y \prod_g B_{t,g}(y)`}, at cost ${tex`{(2D + 1)^{2\tau n}} \cdot r \cdot 2^{2n/r}`}, in polynomial space (Lemma 3.2).</li>
					<li><b>Recover ${tex`H(0)`} from Taylor coefficients.</b> ${tex`Q`} values are not enough to pin down a polynomial of degree ${tex`3nR`}, so the algorithm computes the first ${tex`J = \lfloor 3nR/Q \rfloor + 1`} Taylor coefficients of ${tex`H`} at each ${tex`t`}; since ${tex`QJ > 3nR`} these determine ${tex`H`} (Hermite interpolation), hence ${tex`H(0) = \#F`}. The Taylor coefficients need care, because the shifts ${tex`P(t + z) - P(t)`} are not covered by the design. The paper gives them a separate formal input ${tex`X`}, notes that the coefficient of ${tex`z^j`} has degree ${tex`\leq j`} in ${tex`X`}, and recovers the sum at ${tex`X = x`} by inclusion–exclusion over pairs ${tex`U \subseteq E \subseteq [n]`} with ${tex`|E| \leq q`}: ${tex`C_q = \sum_{j\leq q} \binom{n}{j} 2^j`} restricted sums, each computed as in step 4.</li>
					<li><b>Balance three costs.</b> Up to polynomial factors the time is ${tex`C_q \cdot {(2D+1)^{2\tau n}} \cdot 2^{2n/r}`}, whose exponent per variable is about ${tex`(R/Q)\cdot\log(2Q/R) + \tau \log(2D + 1) + 1/r`}.</li>
				</ol>
				<p>Each of the three terms must go to zero: Taylor data wants ${tex`R \ll Q`}, cheap measurements want small ${tex`\tau`} and ${tex`D`}, and small groups want large ${tex`r`}. The paper's parameter choice (2.19) makes all three ${tex`O((\log\log n)^2/\sqrt{\log n})`}. The figure evaluates them exactly, including the side conditions the construction needs.</p>
				<div id="fig-costs"></div>
				<p><b>Where the ${tex`\sqrt{\log n}`} comes from.</b> The construction (next) needs degree ${tex`R \approx \sqrt{Q}`} to cover most of a binomial distribution of width ${tex`\sqrt{Q}`}, so the Taylor term is about ${tex`R/Q \approx 1/\sqrt{Q}`}. And ${tex`Q`} cannot be large: the auxiliary dimension ${tex`D = r^{2Q}`} must stay below ${tex`n^{1/128}`} so that the occurrences can be spread evenly over it (${tex`12D^2 \leq M`}, Lemma 4.5), which forces ${tex`Q \lesssim \log n / \log\log n`}. Together: ${tex`R/Q \approx \sqrt{\log\log n / \log n}`}. <b>The two ${tex`\log\log n`} factors</b> come from that division by ${tex`\log r \approx \log\log n`} and from the logarithm in the Taylor cost, ${tex`\log(2Q/R) \approx \log\log n`}; the group term ${tex`1/r = \nu^2/\sqrt{\lambda}`} is set to the same order. With the paper's own constants the bound applies only once ${tex`\lambda = \log_2 n \geq 1.1\cdot 10^{10}`}, and beats brute force from ${tex`\lambda \approx 7.6\cdot 10^{10}`}, as the figure computes.</p>

				<h3 style="font:600 20px var(--serif);color:#eee;margin:26px 0 8px">The alien part: a low-degree polynomial in swaps</h3>
				<p>Williams told TechCrunch that "some parts [of OpenAI's proof] are, maybe you could say routine, but then yes, there are two or three alien-looking parts". The construction of the replacement forms (§2.7, §4) is one candidate. The problem: a clause must, at each of ${tex`Q`} points, read its inputs from one assigned group, while at ${tex`T = 0`} it must read the true variable. Interpolating a different linear form at each point would cost degree ${tex`Q`}. The paper does it with degree ${tex`R \ll Q`}.</p>
				<p>It works on auxiliary coordinates ${tex`u \in ([r] \times [r])^Q`}: at each point ${tex`s`}, the pair ${tex`(a(s), d(s))`} records the group of a variable and the group assigned to a clause. Write ${tex`\zeta_u = ((I - M_0)\zeta)_u + \sum_w M_0[u, w]\, \zeta_w`}. If every row of ${tex`I - M_0`} lies in the row space of a small measurement matrix ${tex`C`}, the first part is a function of measurements. In the second part, a coefficient ${tex`M_0[u, w]`} crosses groups only at the points ${tex`E_{u,w} = \{s : a_w(s) \neq d_u(s)\}`}; multiplying it by ${tex`\varphi_{u,w}(T) = \prod_{s\in E}(1 - T/s)`} keeps it at ${tex`T = 0`} and kills it exactly there, at degree ${tex`|E_{u,w}|`}. So ${tex`M_0`} needs two properties: it fixes everything outside a small set of directions, and its nonzero entries have ${tex`|E_{u,w}| < R`}.</p>
				<p>The answer is a polynomial in commuting permutation matrices. Let ${tex`\Pi_s`} swap the pair at position ${tex`s`}. The complete swap ${tex`V_0 = \prod \Pi_s`} maps every coordinate into its compatible group (${tex`E = \varnothing`}), and ${tex`M_0 = V_0 f(W_0)`} with ${tex`W_0 = \tfrac12 \sum (I - \Pi_s)`} can undo at most ${tex`\deg f = R - 1`} swaps. On the product eigenbasis, ${tex`j`} factors of eigenvalue ${tex`-1`} give ${tex`M_0\psi = (-1)^j f(j)\psi`}, so choosing ${tex`f`} to interpolate ${tex`(-1)^j`} on ${tex`R`} consecutive values of ${tex`j`} near the binomial mean fixes almost every direction, and the few left over become the rows of ${tex`C`}. The interpolation of ${tex`(-1)^j`} echoes Alman and Williams's work on matrix rigidity. The figure builds this matrix and checks it entry by entry.</p>
				<div id="fig-swaps"></div>
				<p>The rest of §4 places the real variables into these coordinates: schedules ${tex`a_v, d_e \in [r]^Q`} chosen by derandomized balancing (method of conditional expectations), ${tex`h`} copies of the coordinate set so that occurrences sharing a label do not collide, and every measurement split into per-group pieces. The counts then fit the design of step 4: ${tex`hD \leq 6n`} and ${tex`\sum c_{t,g} \leq 2\tau n`}.</p>
			</section>

			<section id="general">
				<h2><small>8</small>From three occurrences to any ${tex`k`}-CNF</h2>
				<p>A general ${tex`k`}-CNF can have many more clauses than variables, and the special case needs each variable in at most three clauses. The bridge is the <b>sparsification lemma</b> of Impagliazzo, Paturi and Zane (2001), in a counting-preserving form (Dell, Husfeldt, Marx, Taslaman, Wahlén 2014) with Calabro–Impagliazzo–Paturi's bounds. It is the reason ETH could be stated in ${tex`n`} or in ${tex`m`} interchangeably: a formula is split into at most ${tex`2^{\sigma n}\cdot\mathrm{poly}`} formulas, each with only ${tex`O_k((\sigma^{-1} \log(1/\sigma))^{k-1})`} occurrences per variable, whose solution sets partition the original one. The figure runs the paper's exact branching rule (Appendix A) on a small formula and checks the partition against all ${tex`2^n`} assignments.</p>
				<div id="fig-sparsify"></div>
				<p><b>The weaker route (§2.8)</b> already refutes ETH. Sparsify, rewrite every long clause into 3-clauses with OR gates (Tseitin), and replace a variable occurring ${tex`s`} times by ${tex`s`} copies tied together by Tovey's implication cycle ${tex`(\lnot x_1 \lor x_2) \land \dots \land (\lnot x_s \lor x_1)`}. Each step preserves the count exactly. The leaves have ${tex`O_k(Bn)`} variables, so the cost is ${tex`2^{O(\sigma n + Bn(\log\log n)^2/\sqrt{\log n})}`}, and ${tex`\sigma \approx (\log n)^{-1/(2k)}`} gives ${tex`2^{n(\log\log n)^{k+1}/(\log n)^{1/(2k)}}`}, which is ${tex`2^{o(n)}`} for every ${tex`k`}.</p>
				<p><b>The faster route (§2.9, §5, §6)</b> keeps the original ${tex`n`} variables. Instead of one constraint per clause, it builds ${tex`O(n)`} <b>parity tests</b> over ${tex`\F_2`}, each "an even number of these few clauses is violated", whose common zeros are exactly the satisfying assignments:</p>
				<ul>
					<li><b>Expander-code tests first.</b> The edges of a Tanner code (Sipser–Spielman construction, found by deterministic exhaustive search over small Cayley graphs) carry the clause-violation bits, so any non-satisfying assignment that passes must violate at least ${tex`m/P`} clauses (Lemma 6.1).</li>
					<li><b>Greedy tests next.</b> A short random test then catches each such assignment with probability ${tex`\geq 1/4`}. The algorithm derandomizes this by exact counting: it appends the candidate test that leaves the fewest assignments passing, eliminating a quarter of the impostors each time; ${tex`3n`} rows suffice (Lemma 6.2).</li>
					<li><b>Parity as an integer polynomial.</b> The evenness of ${tex`L_i(x)`}, the number of violated clauses in test ${tex`i`}, is encoded by the Beigel–Tarui polynomial ${tex`p_\ell`}, exact modulo ${tex`2^\ell`} with ${tex`\ell = n + 1`} (more than enough, since ${tex`\#F \leq 2^n`}). Multiplying ${tex`m_{\text{test}}`} such factors naively gives quadratic degree; writing ${tex`p_\ell = \sum e_j(Y)h(Y)^j`} with ${tex`h = Y(Y - 1)`} even at every integer, any term with ${tex`\ell`} copies of ${tex`h`} vanishes mod ${tex`2^\ell`}, so truncating across all tests keeps the degree linear (Lemma 5.2).</li>
				</ul>
				<div id="fig-parity"></div>
				<p>After branching on the ${tex`O(n/\sqrt{\log n})`} most frequent variables, every variable sits in polylogarithmically many tests, the step 4 machinery applies to the tests as factors, and the result is the exponent ${tex`\rho(n) = n(\log\log n)^2/\sqrt{\log n}`} of Proposition 6.4. This is the version formalized in Lean.</p>
				<p><b>The sharper Theorem 1.1 (Appendix D)</b> uses a different engine: contraction of Boolean tensor networks. Theorem D.1 contracts a bipartite network with ${tex`s`} one-bit wires in ${tex`2^{O(s/\sqrt{\log s})}`} time and polynomial space, by recursing on wires, deforming the wire identifications so that only ports in one group interact at an interpolation node, expanding the cross-group interactions in "modes" whose coefficients carry powers of 2, and tapering the Hermite multiplicities by 2-adic valuation. A formula becomes a network of clause tables joined by trees of equality tensors, with ${tex`O(n + m)`} wires. <b>That is why ${tex`m \leq Dn`} gives ${tex`n/\sqrt{\log n}`}</b>: ${tex`s = n + m \leq (1 + D)n`}, and no ${tex`\log\log n`} appears. For arbitrary density the parity tests are encoded with ${tex`O(n \log\log n)`} wires, which gives ${tex`n \log\log n/\sqrt{\log n}`}.</p>
			</section>

			<section id="anthropic">
				<h2><small>9</small>The other proof: tensor networks</h2>
				<p>Anthropic's paper reaches the same form of bound by a recursion on dense tensor networks. A clause becomes a node; two clauses sharing variables are joined by an edge that carries one bit per shared variable and tests that the copies agree, so the count is a sum of products over edge bits (equation (2) there). Merging groups of nodes and enumerating the bits that cross between groups is ordinary divide and conquer, and fails on expanders for the reason above. The new ingredient is a way to <b>rewrite crossing edges</b>.</p>
				<p>Place the nodes of an instance on a ${tex`g \times g`} grid. Every pair of crossing diagonals of a grid rectangle is a pair of equality tests between opposite corners, and the eight-square identity of Degen (1818) and Graves (1843), the multiplicativity of the octonion norm, rewrites twice their product as a sum of two terms. One factors along the rows of the rectangle, the other along its columns, both times a parity over the four corners. Merging all rows (or all columns) into single nodes then turns each term's edges into ordinary edges between ${tex`g`} nodes, with about ${tex`11/12`} of the original bits. The figure checks the identity at all 4096 settings.</p>
				<div id="fig-octonion"></div>
				<p>The recursion has levels with ${tex`K_\ell = 9K_{\ell-1}^{16}`} nodes; level ${tex`\ell`}'s exponent obeys ${tex`e_\ell = (11/12 + 2/K_{\ell-1})\,e_{\ell-1} + 5/K_{\ell-1}`}, so ${tex`e_\ell \leq 1.12\cdot(11/12)^\ell \to 0`}, and any ${tex`\delta > 0`} is reached at a constant level: 3-SAT in ${tex`O(2^{\delta m})`} for every ${tex`\delta`}, hence ${tex`2^{o(n)}`} after sparsification. Letting the number of levels grow with the input gives the ${tex`2^{O(km/\sqrt{\log m})}`} bound. The paper notes that its algorithm lies outside the model of Austrin, Kaski and Kubjas, in which a single contraction order must be fixed, because it expands the sum into a signed sum of networks and contracts different terms in different orders; in that model it computes that no algorithm for its recursive problem beats about 49% of brute force's exponent.</p>
				<div class="aside note">The two proofs share a skeleton: express the count as a sum of products, deform it so that a cheap factorization appears, and pay for the deformation with interpolation or cancellation. The OpenAI paper's Appendix D, which gives its sharpest bound, is itself a tensor-network contraction. Whether the two are the same idea in different clothes is one of the questions the community examination will answer. The Anthropic README gives a six-sentence condensed description from which, it says, a current Claude model can rederive the ${tex`O(2^{\delta n})`} refutation.</div>
			</section>

			<section id="counting">
				<h2><small>10</small>Counting, space, determinism</h2>
				<p><b>Counting is at least as hard as deciding.</b> ${tex`\#F > 0`} decides satisfiability, so a counting algorithm refutes ETH and the counting version #ETH at once; the converse fails in general, since #2-SAT is #P-complete while 2-SAT is linear-time. With a counter in hand, the standard self-reduction finds a satisfying assignment with ${tex`n`} more counts (fix ${tex`x_1`}, count, keep the half with solutions), and choosing each bit with probability proportional to the two counts samples a uniformly random solution (Jerrum–Valiant–Vazirani). Both claims count deterministically, which is also why NSETH, a hypothesis about certifying <i>un</i>satisfiability, falls.</p>
				<p><b>Polynomial space.</b> Many fast exponential algorithms buy time with memory: split-and-list methods store ${tex`2^{n/2}`} or ${tex`2^{n/3}`} partial assignments. The OpenAI algorithm processes interpolation points, measurement tuples and groups one at a time, and walks the sparsification tree depth-first, so it keeps only indices and running sums (Lemma 3.2, Proposition 6.4). The Lean statement certifies this: at <i>every</i> step the machine has visited at most ${tex`S\cdot(L+1)^e`} tape cells.</p>
				<p><b>Determinism.</b> Schöning's walk and PPSZ are randomized and one-sided, and derandomizing them cost a little in the base (Moser–Scheder 2011, Liu 2018). ETH was usually stated for deterministic algorithms, with randomized variants alongside; a deterministic ${tex`2^{o(n)}`} algorithm refutes all of them. Only one corollary uses randomness: OpenAI's Max-${tex`k`}-SAT approximation samples clauses.</p>
			</section>

			<section id="sampling">
				<h2><small>Computing connection</small>From counts to uniform solutions</h2>
				<p class="lead">An exact count tells you how much of the solution space lies behind each decision.</p>
				<p>Let ${tex`C(\sigma)`} be the number of satisfying completions of a prefix assignment ${tex`\sigma`}. Then ${tex`C(\sigma)=C(\sigma0)+C(\sigma1)`}. To find a witness, follow any child with positive count. To sample uniformly, choose a child in proportion to its count:</p>
				<div class="study-eq">${texBlock`\Pr(x_i=b\mid\sigma)=\frac{C(\sigma b)}{C(\sigma)},\qquad \Pr(x_1\cdots x_n)=\prod_{i=1}^n\frac{C(x_1\cdots x_i)}{C(x_1\cdots x_{i-1})}=\frac1{C(\varnothing)}.`}</div>
				<p>The product telescopes because a satisfying complete assignment has count 1. A fair coin at each feasible branch is generally biased: two branches can contain very different numbers of completions. The distinction matters when a “random example” is supposed to represent the entire feasible space.</p>
				<div id="fig-sampling"></div>
				<details class="proof-detail"><summary>The algorithmic cost and the sampling guarantee</summary>
					<p>Restricting a variable never increases clause width, so the fixed-${tex`k`} theorem can be used at every step. Polynomially many exact-count calls give witness search or exact uniform sampling with polynomial overhead, as OpenAI discusses after Theorem 1.1. Uniformly draw an integer rank in ${tex`[0,\#F)`} and descend through blocks of ranks whose sizes are the conditional counts; the lab implements this bijection directly.</p>
					<p>If ${tex`\#F=0`}, sampling a satisfying assignment is undefined. If counts are approximate, their errors accumulate through the branch probabilities and need an explicit total-variation analysis. The exact-count theorem does not automatically provide weighted sampling under an arbitrary prior.</p>
				</details>
				<p>For hardware verification, a witness is a counterexample input; for constrained test generation, a uniform witness avoids favoring one feasible subtree merely because of the variable order. Exact model counts also compute conditional event probabilities under a uniform Boolean prior. These are uses of counting as a primitive. The new worst-case exponent does not by itself make industrial instances faster.</p>
				<p>This gives a concrete connection to <a href="${BASE}deep/kls/#relaxation">KLS sampling</a>. The SAT construction uses conditional counts to sample a discrete feasible set without a Markov-chain mixing argument. KLS instead controls bottlenecks for continuous log-concave measures. In both cases, a sampler needs a mathematical reason that it reaches the intended distribution.</p>
			</section>

			<section id="transfers">
				<h2><small>Proof mechanism</small>Spend the saving on a reduction</h2>
				<p>A reduction is an algorithm with a bill. If a source instance of size ${tex`s`} becomes a fixed-width SAT instance with ${tex`n(s)`} variables, ${tex`L(s)`} input bits and encoding time ${tex`R(s)`}, the transferred upper bound is</p>
				<div class="study-eq">${texBlock`T_{\mathrm{source}}(s)\le R(s)+\operatorname{poly}(L(s))\,2^{O\!\left(n(s)\log\log n(s)/\sqrt{\log n(s)}\right)}.`}</div>
				<p>To certify ${tex`2^{o(s)}`} from this bound, the exponent, encoding cost and polynomial input factor must all fit. A polynomial-time reduction can still use ${tex`n=s^2`}; that produces ${tex`2^{O(s^2\log\log s/\sqrt{\log s})}`}, which gives no subexponential guarantee in ${tex`s`}. Even ${tex`n=s\log s`} spends too much for this particular bound. Linear variable growth preserves the asymptotic saving.</p>
				<div id="fig-transfers"></div>
				<details class="proof-detail"><summary>A concrete encoding: proper 3-colorings</summary>
					<p>For each vertex ${tex`v`}, introduce ${tex`x_{v,1},x_{v,2},x_{v,3}`}. One clause requires at least one color, and three binary clauses forbid pairs of colors at the same vertex. For each edge ${tex`uv`}, three binary clauses ${tex`\lnot x_{u,c}\lor\lnot x_{v,c}`} forbid equal colors.</p>
					<p>This is width-3 CNF with exactly ${tex`3|V|`} variables and ${tex`4|V|+3|E|`} clauses. Each labeled proper coloring has exactly one satisfying assignment, so the encoding also preserves the count. The claimed fixed-width #SAT theorem therefore yields ${tex`2^{o(|V|)}`} time for this problem, with polynomial graph-input overhead. Sparse graphs can use the sharper sparse-formula exponent.</p>
					<p>For a circuit encoding, auxiliary variables must be counted as well. A Tseitin construction preserves counts only when every satisfying input has a unique satisfying extension, with the output constrained to true. Adding arbitrary helper choices can preserve satisfiability while multiplying the number of solutions.</p>
				</details>
				<p>The quantifiers matter too: ${tex`\forall k\ \exists A_k`} allows a different algorithm and constants for each fixed width. It does not provide one uniform fast bound when ${tex`k=k(n)`} grows with input size. The <a href="${BASE}deep/threesum/#applications">3SUM data-structure budget</a> has the same discipline: charge the preprocessing, every query, and the exact regime in which the estimate holds.</p>
				<p class="study-note">Primary locations: OpenAI, Theorem 1.1 and §1.1; Anthropic, Main Theorem and §7. The count-to-sample argument and the 3-coloring encoding are derived here; the small count tree uses exhaustive evaluation and is independently checked.</p>
			</section>

			<section id="web">
				<h2><small>11</small>What falls, what stands</h2>
				<p>Hundreds of papers prove lower bounds of the form "if ETH (or SETH) holds, problem ${tex`X`} has no algorithm faster than ${tex`T`}". The Anthropic paper reports a literature search finding more than 800 papers with at least one result that rests only on ETH or a hypothesis implying it. If the claims hold, every such result loses its premise. That is <b>not</b> the same as ${tex`X`} becoming faster. A lower bound that was conditional becomes unsupported; an algorithm follows only if a reduction runs the other way, from ${tex`X`} to fixed-width SAT with not many more variables. Some bounds also follow from weaker hypotheses that still stand: Orthogonal Vectors, or SAT with unbounded clause width, which a fixed-${tex`k`} theorem does not touch.</p>
				<div id="fig-web"></div>
				<p>The surviving column matters as much as the falling ones. NP-hardness, every unconditional lower bound, and P ≠ NP if it is true are all untouched. On the positive side, Williams's connection between SAT algorithms and circuit lower bounds turns the claim into a new lower bound: OpenAI derives that some language in ${tex`\mathrm{E}^{\mathrm{NP}}`} needs more than ${tex`c\cdot n\sqrt{\log n}`} gates infinitely often, and Anthropic that ${tex`\mathrm{E}^{\mathrm{NP}}`} has no linear-size circuits.</p>
				<p>This month also took out the other two pillars of fine-grained complexity. On 5 October Alman and Vassilevska Williams posted truly subquadratic 3SUM and truly subcubic APSP, from an algorithm found by Claude (see the ${a(URL.threesum, '3SUM deep dive')}). Three weeks later ETH and SETH followed. Orthogonal Vectors, the usual route from SETH to problems in P, is still standing, so lower bounds that rest on OV are still supported.</p>
				<div id="fig-pillars"></div>
			</section>

			<section id="lean">
				<h2><small>12</small>What the Lean statement certifies</h2>
				<p>A Lean proof certifies a formal statement, and the statement is what has to be read. OpenAI's is the comparator challenge ${a(URL.lean, 'SubexponentialSAT.lean')}: the file states the theorem with <code>sorry</code>, and Lean's Comparator tool checks that the proof in the library (${a(URL.final, 'SqrtLogSpace/Final.lean')}) proves exactly this statement using only the axioms propext, Quot.sound and Classical.choice. Here are the two definitions and the theorem, verbatim:</p>
				<pre class="lean">${leanHtml}</pre>
				<ol class="lean-notes">
					<li><span>1–3</span><span><b>The time scale.</b> ${tex`\mathrm{runtimeScale}(n) = n\cdot(\ln\ln(n + 16))^2/\sqrt{\ln(n + 16)}`}, natural logarithms; the ${tex`+16`} keeps the logarithms positive for small ${tex`n`}. This is ${tex`\rho(n)`}, the weaker exponent of Proposition 6.4, not Theorem 1.1's ${tex`n \log\log n/\sqrt{\log n}`}.</span></li>
					<li><span>5–8</span><span><b>The time bound.</b> ${tex`C\cdot(L + 1)^d\cdot 2^{A\cdot\mathrm{runtimeScale}(n)}`}, with ${tex`L`} the input's bit length. The polynomial factor is in the input length, not in ${tex`n`}, so it absorbs reading the input.</span></li>
					<li><span>10–14</span><span><b>One machine per ${tex`k`}, constants existential.</b> For each ${tex`k \geq 2`} there exist a machine, two designated tapes and constants ${tex`C, A, S > 0`} and ${tex`d, e > 0`}. Nothing bounds the constants, so the statement is asymptotic, like the ${tex`O(\cdot)`} on paper. The constants may depend on ${tex`k`}.</span></li>
					<li><span>15</span><span><b>Every formula.</b> For every ${tex`n`} and every CNF over Fin n with all clauses of width ${tex`\leq k`}. Formulas are Finsets of Finsets of literals, so there are no repeated clauses or literals; variables may be declared and unused.</span></li>
					<li><span>16–18</span><span><b>The machine model.</b> A run of time steps from the initial configuration on input encodeCNF F. PrimitiveMachine has finitely many tapes over the alphabet ${tex`\{\text{blank}, 0, 1\}`}; each state reads one tape and either halts with a Boolean or moves that head or writes one symbol. One step does one such action: a multitape Turing machine. The proof's machine is compiled from a bit-level program into one with 1220 tapes.</span></li>
					<li><span>16–18</span><span><b>The canonical encoding.</b> encodeCNF writes ${tex`n`} in unary, then the clauses as sorted lists of sorted literal codes ${tex`2v + [\text{positive}]`}, each number in unary, each list element framed by interleaved 1-bits. Because Finsets are sorted first, every formula has exactly one encoding, and ${tex`L`} is polynomial in ${tex`n`} for fixed ${tex`k`}.</span></li>
					<li><span>19–25</span><span><b>Exact output.</b> On halting, the count tape holds exactly the binary digits of SAT.count F, defined in the file as the cardinality of the set of satisfying assignments, at most ${tex`n + 1`} bits, least significant first. The answer tape holds one bit, ${tex`\text{count} > 0`}, and the machine halts in the accepting or rejecting state accordingly. So it both counts and decides.</span></li>
					<li><span>26–27</span><span><b>Time.</b> The number of steps is at most runtimeBound C A d L n.</span></li>
					<li><span>28–33</span><span><b>Space, at every prefix.</b> For every intermediate configuration reached within the run, visitedSpace, the sum over tapes of the span of cells the head has visited, is at most ${tex`S(L+1)^e`}. This is a polynomial-space guarantee on the whole run, not only at the end.</span></li>
				</ol>
				<p><b>What it does not certify.</b> It does not certify the paper's sharper Theorem 1.1: the Lean bound has ${tex`(\log\log n)^2`} where the 25 October manuscript has ${tex`\log\log n`}, and nothing about the ${tex`m \leq Dn`} case. That is the gap between 378.md's two paragraphs. It does not certify the reading "ETH is false" either. That step needs the standard facts that a multitape Turing machine is polynomially equivalent to the RAM model, and that 3-CNFs have polynomial encoding length; both are routine, but they are outside the formal statement. It does not give the constants, so it does not tell you when the algorithm beats ${tex`2^n`}. And it says nothing about the paper's other corollaries. Anthropic's Lean files take a different approach: ${a(URL.anthropicLean, 'MainResults.lean')} defines ${tex`s_3`} over Mathlib's multi-stack Turing machines and states ETHIsFalse as ${tex`\lnot(0 < s_3)`} directly, together with a Main Theorem with explicit exponent ${tex`2^{C\cdot\min\{km/\sqrt{\log m},\ k^2 n \log\log n/\sqrt{\log n}\}}`} and one constant ${tex`C`} for all ${tex`k`}. It has no space bound, and it is checked by a second, independent kernel (nanoda); OpenAI's comparator configuration disables that check. Anthropic's appendix adds that its Lean development "was written by AI models and reviewed by other instances of the same models; at the time of writing no person is known to have checked it".</p>
				<div class="aside">The lesson from the Navier–Stokes claims (see the ${a(URL.ns, 'Lean-vs-paper audit')}) applies here: a green check certifies the formal statement, and that statement still needs its own reading against the claim. The paper is a separate object. Here the formal statements are short and conventional, which is the best case, and the gap that matters is not between Lean and the claim. It is between a ${tex`2^{o(n)}`} theorem and anything a computer could run.</div>
			</section>

			<section id="review">
				<h2><small>13</small>Verification and review</h2>
				<p>OpenAI's announcement (26 October 2026) describes a new release process: for the computer-science result it formed "an external group of collaborators to explain the result, while making the AI output publicly available for anyone to examine and build on". The group is led by <b>Russell Impagliazzo</b> and <b>Ramamohan Paturi</b> of UC San Diego, who proposed ETH with Francis Zane, and <b>Ryan Williams</b> of MIT. The announcement lists four principles: transparency (no non-disclosure agreements), no academic credit sought by OpenAI, recognition for the group's explanatory work, and independence (participation is voluntary and unpaid). OpenAI agreed to the group's requests that all raw data of the results be made public, and that it fund a conference on the implications of the work for the field.</p>
				<blockquote class="q">Our involvement should not be taken as certification of the claim. A result of this significance requires careful, independent scrutiny and an understanding that others can reconstruct, question, and build upon.<cite>Impagliazzo, Paturi, Williams, ${a(URL.letter, 'message to the TCS community')}, released with the announcement (accessed 27–29 October 2026)</cite></blockquote>
				<p>The letter separates two efforts. The first is organizing the community's examination of the claim: how researchers can contribute independently while sharing questions, gaps, corrections and verified steps; how to make the argument accessible; and how to study its consequences "while clearly distinguishing established conclusions from possibilities that remain to be explored". The second is developing norms for AI-generated breakthroughs: early access and conflicts of interest, credit for checking and explaining work, and supporting students as methods change. It proposes a virtual meeting before the end of 2026, a community repository maintained by the three, a feedback form and a discussion blog, and links Anthropic's refutation among the resources.</p>
				<p>Early reactions, as reported on 27 October: Paturi told the Washington Times "If it holds up, it would be a major advance in our understanding of the limits of computation". Williams told TechCrunch the proof has "two or three alien-looking parts". Fedor Fomin told New Scientist "This came as a complete surprise, a shock … Nobody I know expected it", and Leslie Ann Goldberg said "Assuming that it is confirmed, this is an enormous breakthrough" (quotes as collected on Wikipedia's ETH article).</p>
				<div class="columns">
					<div class="panel" style="--c: var(--accent)">
						<h3>Established, as of 29 October 2026</h3>
						<ul>
							<li>Two independent manuscripts, both dated October 2026, claim deterministic #${tex`k`}-SAT in ${tex`2^{O(n \log\log n/\sqrt{\log n})}`}</li>
							<li>Both have Lean proofs of formal statements that imply ${tex`s_3 = 0`}, checked by the respective repositories' tooling</li>
							<li>OpenAI's Lean statement includes polynomial space; its exponent is the weaker ${tex`n(\log\log n)^2/\sqrt{\log n}`}</li>
							<li>All artifacts are public; the review group signed no NDAs</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--green)">
						<h3>Open</h3>
						<ul>
							<li>Independent human verification of either natural-language proof</li>
							<li>A human-readable exposition; how the two proofs relate</li>
							<li>Machine-checking of OpenAI's sharper Theorem 1.1</li>
							<li>Which ETH- and SETH-based results have a second foundation, and which problems actually get faster</li>
							<li>Whether the exponent can go below ${tex`n/\sqrt{\log n}`}, and whether any of this can be made practical</li>
						</ul>
					</div>
				</div>
			</section>

			<section id="sources">
				<h2><small>14</small>Sources</h2>
				<ol class="sources">
					<li>OpenAI, ${a(URL.paper, 'The Exponential Time Hypothesis is False')}, 17 October 2026, revised 25 October 2026. Theorem 1.1, §§2–6, Appendices A, D.</li>
					<li>OpenAI, ${a(URL.doc, 'lean/docs/378.md')} (scope of the formalization, latest commit 26 October 2026) and ${a(URL.lean, 'ComparatorChallenges/SubexponentialSAT.lean')}.</li>
					<li>OpenAI, ${a(URL.announce, 'Working with academic communities to build scientific understanding')}, 26 October 2026 (read via the Internet Archive).</li>
					<li>Claude (Anthropic), ${a(URL.anthropicPdf, `A ${tex`2^{o(n)}`} Time Algorithm for 3-SAT`)}, 26 October 2026, and ${a(URL.anthropic, 'anthropics/formal-math/eth')} (README, MainResults.lean).</li>
					<li>R. Impagliazzo, R. Paturi, R. Williams, ${a(URL.letter, 'Message to the TCS Community on ETH')}, October 2026.</li>
					<li>${a(URL.wikiEth, 'Wikipedia: Exponential time hypothesis')} (reactions from the Washington Times, TechCrunch, New Scientist, Business Insider, 27 October 2026); ${a(URL.wikiAI, 'Wikipedia: List of mathematical discoveries by artificial intelligence')}.</li>
					<li>${a(URL.unite, 'Unite.AI')}, ${a(URL.tnw, 'The Next Web')}, 26–27 October 2026.</li>
					<li>R. Impagliazzo, R. Paturi, On the complexity of k-SAT, JCSS 62 (2001); R. Impagliazzo, R. Paturi, F. Zane, Which problems have strongly exponential complexity?, JCSS 63 (2001).</li>
					<li>U. Schöning, A probabilistic algorithm for k-SAT and constraint satisfaction problems, FOCS 1999; R. Paturi, P. Pudlák, M. Saks, F. Zane, An improved exponential-time algorithm for k-SAT, J. ACM 52 (2005).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Every figure except the history chart and the timeline computes what it shows: the solvers, the threshold sweep, the sparsification tree, the parameter costs, the swap matrix, the parity lift and the eight-square identity run in the page and are checked against brute force or exact arithmetic. Figures 6–9 are faithful small-scale versions of steps of the two proofs, not the algorithms themselves, which only pay off for astronomically large ${tex`n`}.</p>
			</section>
		</article>
	</div>
	${footHtml('eth')}`;

mountFigure('fig-bench', benchFigure);
mountFigure('fig-phase', phaseFigure);
mountFigure('fig-history', historyFigure);
mountFigure('fig-growth', growthFigure);
mountFigure('fig-costs', costsFigure);
mountFigure('fig-swaps', swapsFigure);
mountFigure('fig-sparsify', sparsifyFigure);
mountFigure('fig-parity', parityFigure);
mountFigure('fig-octonion', octonionFigure);
mountFigure('fig-web', webFigure);
mountFigure('fig-pillars', pillarsFigure);
mountFigure('fig-sampling', samplingFigure);
mountFigure('fig-transfers', transfersFigure);

// Hero: the timeline thumbnail, full size
heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
