import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/fermat';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { dagFigure } from './figures/dag';
import { descentFigure } from './figures/descent';
import { exponentsFigure } from './figures/exponents';
import { freyFigure } from './figures/frey';
import { genusFigure } from './figures/genus';
import { modularFigure } from './figures/modular';
import '../deep.css';
import './flt.css';

// Deep dive: Fermat's Last Theorem and its 2026 Lean formalization. The page
// follows the architecture of the proof: Fermat's descent for n = 4, the
// reduction to primes, the Frey curve, modularity seen through point counts
// and η-products, Ribet's level lowering to Γ₀(2) where the genus is 0, and
// the dependency graph with what the formal proof covers. Every figure
// computes what it shows; the mathematics is in ./math.ts.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'flt')!;
mountNav('deep', 'flt');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const ANTHROPIC = 'https://www.anthropic.com/research/formalizing-fermats-last-theorem';
const REPO = 'https://github.com/anthropics/fermats-last-theorem';
const PROOF_PATH = 'https://github.com/anthropics/fermats-last-theorem/blob/main/PROOF-PATH.md';
const XENA = 'https://xenaproject.wordpress.com/2026/09/04/flt-anthropic-has-beaten-me-to-it/';
const FLT_PROJECT = 'https://imperialcollegelondon.github.io/FLT/';
const FLT_ANNOUNCE = 'https://leanprover-community.github.io/blog/posts/FLT-announcement/';
const FLT_REGULAR = 'https://arxiv.org/abs/2410.01466v3';
const COMPARATOR = 'https://github.com/leanprover/comparator';
const WIKI_AI = 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_by_artificial_intelligence';
const MARTIN_ONO = 'https://www.ams.org/proc/1997-125-11/S0002-9939-97-03928-2/';
const CWZ = 'https://arxiv.org/abs/math/0006096v2';

const SECTIONS: Sections = [
	['statement', 'Three and a half centuries'],
	['descent', 'Exponent 4 by infinite descent'],
	['primes', 'Reduction to prime exponents'],
	['frey', 'The Frey curve'],
	['modularity', 'Modularity, prime by prime'],
	['ribet', 'Level lowering into an empty space'],
	['architecture', 'The architecture of the proof'],
	['lean', 'What the 2026 formalization checked'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#flt">Timeline 2026</a> · Deep dive · Number theory · 4 September 2026</p>
			<h1>Fermat’s Last Theorem, end to end</h1>
			<p class="dek">Fermat’s claim is about whole numbers. Its proof, completed by Wiles and Taylor in 1994, goes through elliptic curves, Galois representations and modular forms. In September 2026 that proof was announced as completely machine-checked in Lean. This page walks the architecture of the argument, computing a working example of every step, and then says exactly what the formalization covers.</p>
			<dl class="facts">
				<dt>Theorem</dt><dd>For ${tex`n \ge 3`} there are no positive integers ${tex`a, b, c`} with ${tex`a^n + b^n = c^n`}</dd>
				<dt>Proof</dt><dd>Wiles (1995) and Taylor–Wiles (1995), completing a strategy of Frey, Serre and Ribet (1984–1990)</dd>
				<dt>2026</dt><dd>${entry.story}</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="statement">
				<h2><small>1</small>Three and a half centuries</h2>
				<p class="lead">Around 1637 Pierre de Fermat wrote in the margin of his copy of Diophantus that a cube cannot be split into two cubes, nor a fourth power into two fourth powers, nor any higher power into two like powers, and that he had a marvellous proof which the margin was too narrow to hold.</p>
				<p>Nobody has found a proof he could have had. What survives from Fermat himself is an argument for exponent 4, and the next three centuries settled the theorem exponent by exponent: Euler for 3, Dirichlet and Legendre for 5, Lamé for 7, then Kummer for a whole class of primes. None of those methods reaches every exponent. The proof that does was assembled from a different part of mathematics:</p>
				<ol class="flt-arc">
					<li>A solution for exponent ${tex`n`} gives one for every divisor of ${tex`n`}, so it is enough to rule out ${tex`n = 4`} and odd primes ${tex`p`}. Exponent 4 falls to Fermat's descent, and 3 to Euler's.</li>
					<li>From a solution ${tex`a^p + b^p = c^p`} with ${tex`p \ge 5`}, build the elliptic curve ${tex`y^2 = x(x - a^p)(x + b^p)`} (Frey). Its discriminant is a perfect ${tex`2p`}-th power up to a constant, which no ordinary curve has.</li>
					<li>Every semistable elliptic curve over ${tex`\mathbb{Q}`} is <b>modular</b>: its point counts modulo primes are the coefficients of a modular form (Wiles, Taylor–Wiles).</li>
					<li>If the Frey curve were modular, its mod-${tex`p`} representation would come from a modular form of level 2 (Serre's conjecture in this case, proved by Ribet).</li>
					<li>There are no such forms: the space of weight-2 cusp forms of level 2 is zero, because the modular curve ${tex`X_0(2)`} has genus 0. So the solution cannot exist.</li>
				</ol>
				<p>Each of the next five sections makes one of these steps concrete with a computation that runs in your browser. The last two show the dependency structure and what the 2026 Lean proof did with it.</p>
				<div class="aside note">All figures use exact integer arithmetic (BigInt for triples, discriminants and ${tex`q`}-series). Every number quoted in the text is computed by the figures or checked in <code>npm run test:flt</code>. Of course, no actual counterexample exists, so the Frey curve is shown on near misses ${tex`a^p + b^p = C`} where ${tex`C`} is not a ${tex`p`}-th power.</div>
			</section>

			<section id="descent">
				<h2><small>2</small>Exponent 4 by infinite descent</h2>
				<p>Fermat's surviving argument proves that the area of a right triangle with whole-number sides is never a square. The standard modern form of it proves a little more than the case ${tex`n = 4`}: there are no positive integers with</p>
				${texBlock`x^4 + y^4 = z^2,`}
				<p>and hence none with ${tex`x^4 + y^4 = z^4`}. The tool is Euclid's description of Pythagorean triples: every primitive solution of ${tex`X^2 + Y^2 = Z^2`}, with ${tex`X`} odd, is ${tex`(m^2 - n^2,\ 2mn,\ m^2 + n^2)`} for coprime ${tex`m > n > 0`} of opposite parity. Suppose ${tex`(x, y, z)`} is a solution with ${tex`z`} as small as possible. Then it is primitive, so ${tex`(x^2, y^2, z)`} is a primitive triple, and:</p>
				<ol class="flt-arc">
					<li>${tex`x^2 = m^2 - n^2`}, so ${tex`x^2 + n^2 = m^2`}: another primitive triple, with ${tex`n`} even. Write ${tex`n = 2rs`}, ${tex`m = r^2 + s^2`}.</li>
					<li>${tex`y^2 = 2mn = 4rs(r^2 + s^2)`}, and ${tex`r`}, ${tex`s`}, ${tex`r^2 + s^2`} are pairwise coprime. A product of coprime positive integers is a square only if each factor is, so ${tex`r = u^2`}, ${tex`s = v^2`}, ${tex`r^2 + s^2 = w^2`}.</li>
					<li>Then ${tex`u^4 + v^4 = w^2`}, a new solution with ${tex`w \le w^2 = m < m^2 + n^2 = z`}. That contradicts the minimality of ${tex`z`}.</li>
				</ol>
				<p>Seen the other way, a solution would start an infinite strictly decreasing sequence of positive integers ${tex`z > w > \dots`}. The figure runs the chain on actual triples. Every link but the last can be satisfied, and the last one never is.</p>
				<div id="fig-descent"></div>
				<p>The example ${tex`(m, n) = (17, 8)`} shows how close it gets. The triple is ${tex`(225, 272, 353)`} with ${tex`225 = 15^2`}, the inner triple ${tex`(15, 8, 17)`} has ${tex`(r, s) = (4, 1)`}, both squares, and then the chain needs ${tex`m = 17`} to be a square. It is not, so ${tex`272 = 2^4 \cdot 17`} is not a square either. The descent also runs backwards as a polynomial identity: with ${tex`a = u^4`}, ${tex`b = v^4`},</p>
				${texBlock`(a - b)^4 + 16ab(a + b)^2 = \bigl((a + b)^2 + 4ab\bigr)^2,`}
				<p>so a solution ${tex`(u, v, w)`} would produce the larger solution ${tex`(u^4 - v^4,\ 2uvw,\ w^4 + 4u^4v^4)`}. The only fixed point is the trivial ${tex`(1, 0, 1)`}.</p>
			</section>

			<section id="primes">
				<h2><small>3</small>Reduction to prime exponents</h2>
				<p>A solution of ${tex`a^n + b^n = c^n`} is also a solution for every divisor ${tex`d`} of ${tex`n`}: just raise ${tex`a^{n/d}`}, ${tex`b^{n/d}`} and ${tex`c^{n/d}`} to the power ${tex`d`}. Every ${tex`n \ge 3`} is divisible by 4 or by an odd prime, so it suffices to prove the theorem for ${tex`n = 4`} and for every odd prime.</p>
				<div id="fig-exponents"></div>
				<p>The odd primes resisted for two centuries. Euler's proof for ${tex`p = 3`} works in ${tex`\mathbb{Z}[\omega]`}, ${tex`\omega = e^{2\pi i/3}`}. Kummer's idea was to factor ${tex`a^p + b^p = \prod_k (a + \zeta^k b)`} in ${tex`\mathbb{Z}[\zeta_p]`}, which works when ideals there behave well enough: when ${tex`p`} does not divide the class number of ${tex`\mathbb{Q}(\zeta_p)`}. Such primes are called <b>regular</b>. All primes below 37 are regular, but 37 is not, and infinitely many primes are irregular. So no method of this kind could finish the job. The rest of the proof works for every prime ${tex`p \ge 5`} at once (the 2026 Lean proof uses it only for ${tex`p \ge 17`}, having settled 5, 7, 11 and 13 directly).</p>
			</section>

			<section id="frey">
				<h2><small>4</small>The Frey curve</h2>
				<p>In the 1970s Yves Hellegouarch studied the curves ${tex`y^2 = x(x - A)(x + B)`} attached to solutions of ${tex`A + B = C`}. In a 1984 lecture and a 1986 paper, Gerhard Frey proposed using them against Fermat. Given ${tex`a^p + b^p = c^p`}, put ${tex`A = a^p`}, ${tex`B = b^p`}, ${tex`C = c^p`}. The cubic ${tex`x(x - A)(x + B)`} has roots ${tex`0, A, -B`}, whose pairwise differences are ${tex`A`}, ${tex`B`} and ${tex`A + B = C`}, so the discriminant of the curve is</p>
				${texBlock`\Delta = 16\,(ABC)^2 = 16\,(abc)^{2p}.`}
				<p>After a change of variables (possible once ${tex`A \equiv -1 \pmod 4`} and ${tex`32 \mid B`}, which a sign change and a relabelling arrange), the minimal model has discriminant ${tex`(abc)^{2p}/2^8`}. No prime divides both ${tex`\Delta`} and the invariant ${tex`c_4 = A^2 + AB + B^2`}, so the curve is <b>semistable</b>: at each bad prime it degenerates in the mildest possible way, to a node. Its <b>conductor</b>, the number that records the bad primes, is then the radical</p>
				${texBlock`N = \operatorname{rad}(abc) = \prod_{\ell \mid abc} \ell.`}
				<p>So the curve is unusual in a measurable way. Its discriminant is huge, a ${tex`2p`}-th power up to the factor ${tex`2^{-8}`}, while its conductor is tiny by comparison. Szpiro's conjecture (open) says ${tex`|\Delta| \le C_\varepsilon N^{6+\varepsilon}`}, which would rule such curves out for large ${tex`p`}. The actual proof needs no conjecture: it uses the fact that the exponents in ${tex`\Delta`} are multiples of ${tex`p`}.</p>
				<div id="fig-frey"></div>
				<p>Here is why those exponents matter. The ${tex`p`}-torsion points of the curve form a group ${tex`E[p] \cong (\mathbb{Z}/p)^2`} on which ${tex`\operatorname{Gal}(\bar{\mathbb{Q}}/\mathbb{Q})`} acts: the <b>mod-${tex`p`} representation</b> ${tex`\bar\rho_{E,p}`}. Serre (1987) predicted the smallest level at which a modular form could reproduce it. At a prime ${tex`\ell`} of multiplicative reduction, Tate's ${tex`\ell`}-adic uniformisation shows that ${tex`\bar\rho`} is unramified at ${tex`\ell \ne p`} (and finite flat at ${tex`\ell = p`}) exactly when ${tex`p \mid v_\ell(\Delta)`}. For the Frey curve this holds at every odd prime, and fails at 2 because ${tex`v_2(\Delta) = 2p\,v_2(b) - 8`} is never divisible by ${tex`p`}. Serre's predicted level is therefore 2. Serre also showed, using Mazur's work on rational isogenies, that ${tex`\bar\rho_{E,p}`} is irreducible for ${tex`p \ge 5`}.</p>
			</section>

			<section id="modularity">
				<h2><small>5</small>Modularity, prime by prime</h2>
				<p>For a prime ${tex`p`}, reduce the equation of an elliptic curve modulo ${tex`p`} and count its solutions over ${tex`\F_p`}, plus one point at infinity. The count is close to ${tex`p + 1`}, and the defect</p>
				${texBlock`a_p = p + 1 - \#E(\F_p)`}
				<p>is bounded by ${tex`|a_p| \le 2\sqrt p`} (Hasse). The numbers ${tex`a_p`} look erratic. For the curve ${tex`E: y^2 + y = x^3 - x^2 - 10x - 20`} of conductor 11 the counts at ${tex`p = 2, 3, 5, 7, 13`} are ${tex`5, 5, 5, 10, 10`}. Now expand the infinite product</p>
				${texBlock`f(\tau) = \eta(\tau)^2\eta(11\tau)^2 = q\prod_{n \ge 1}(1 - q^n)^2(1 - q^{11n})^2 = q - 2q^2 - q^3 + 2q^4 + q^5 + 2q^6 - 2q^7 - 2q^9 - 2q^{10} + q^{11} - \cdots`}
				<p>with ${tex`q = e^{2\pi i\tau}`}. The coefficients of ${tex`q^2, q^3, q^5, q^7`} are ${tex`-2, -1, 1, -2`}, and ${tex`2 + 1 - 5 = -2`}, ${tex`3 + 1 - 5 = -1`}, ${tex`5 + 1 - 5 = 1`}, ${tex`7 + 1 - 10 = -2`}. The pattern continues for every prime. Here ${tex`f`} is a <b>cusp form of weight 2 and level 11</b>: it satisfies ${tex`f\bigl(\tfrac{a\tau + b}{c\tau + d}\bigr) = (c\tau + d)^2 f(\tau)`} whenever ${tex`\left(\begin{smallmatrix}a & b\\ c & d\end{smallmatrix}\right) \in \mathrm{SL}_2(\mathbb{Z})`} has ${tex`11 \mid c`}, and it vanishes at the cusps. It is also an eigenform of the Hecke operators, which is why its coefficients are multiplicative.</p>
				<div id="fig-modular"></div>
				<p>An elliptic curve over ${tex`\mathbb{Q}`} of conductor ${tex`N`} is <b>modular</b> when there is a weight-2 newform of level ${tex`N`} whose coefficient of ${tex`q^p`} is ${tex`a_p`} for every prime ${tex`p`}. Eichler and Shimura had shown the converse direction: every rational newform of weight 2 comes from an elliptic curve. Taniyama, Shimura and Weil conjectured that every curve arises this way. Wiles proved it for semistable curves, which is all FLT needs; Breuil, Conrad, Diamond and Taylor completed the general case in 2001.</p>
				<p>The figure checks finitely many primes, which proves nothing about the rest. What Wiles proved is the statement for all ${tex`p`} at once, and his route did not count points. He compared two rings: ${tex`R`}, which parametrises all ways of lifting ${tex`\bar\rho_{E,p}`} to ${tex`p`}-adic representations with the right local behaviour, and ${tex`\mathbb{T}`}, a Hecke algebra built from modular forms. Proving ${tex`R = \mathbb{T}`} shows that every such lift, including the one coming from ${tex`E`}, is modular. To get started he needed one prime where ${tex`\bar\rho_{E,p}`} was already known to be modular. For ${tex`p = 3`} that comes from the Langlands–Tunnell theorem, because ${tex`\mathrm{GL}_2(\F_3)`} is soluble. When ${tex`\bar\rho_{E,3}`} is reducible he switched to ${tex`p = 5`} through an auxiliary curve. The gap found in his 1993 argument was in the proof of ${tex`R = \mathbb{T}`}, and Taylor and Wiles closed it in 1994 by a different method.</p>
			</section>

			<section id="ribet">
				<h2><small>6</small>Level lowering into an empty space</h2>
				<p>Combine the last two sections. The Frey curve is semistable, so Wiles makes it modular of level ${tex`N = \operatorname{rad}(abc)`}. Its mod-${tex`p`} representation is irreducible, and unramified at every odd prime of ${tex`N`}. Ribet's theorem (proved in 1986, published 1990) says that under these conditions those primes can be removed from the level one at a time. What is left is a weight-2 newform of level 2 whose coefficients are congruent to the curve's ${tex`a_\ell`} modulo a prime above ${tex`p`}. Frey and Serre had already explained, before Ribet's proof, why this would finish FLT, and Ribet's theorem is why Wiles set out to prove modularity in 1986.</p>
				<p>The last step is a dimension count. Weight-2 cusp forms on ${tex`\Gamma_0(N)`} are the holomorphic differentials ${tex`f(\tau)\,d\tau`} on the compact Riemann surface ${tex`X_0(N) = \Gamma_0(N)\backslash(\mathcal{H} \cup \mathbb{P}^1(\mathbb{Q}))`}, so their dimension is its genus. The quotient map to ${tex`X(1) \cong \mathbb{P}^1`} has degree ${tex`\mu = [\mathrm{SL}_2(\mathbb{Z}) : \pm\Gamma_0(N)]`} and is ramified only over the two elliptic points and the cusp, so Riemann–Hurwitz gives</p>
				${texBlock`g\bigl(X_0(N)\bigr) = 1 + \frac{\mu}{12} - \frac{\nu_2}{4} - \frac{\nu_3}{3} - \frac{\nu_\infty}{2}, \qquad \mu = N\prod_{p \mid N}\Bigl(1 + \frac1p\Bigr).`}
				<p>For ${tex`N = 2`}: ${tex`\mu = 3`}, there is one elliptic point of order 2 (${tex`x^2 + 1 \equiv 0 \bmod 2`} has one solution), none of order 3, and two cusps. So ${tex`g = 1 + \tfrac{3}{12} - \tfrac14 - 0 - 1 = 0`}, and ${tex`S_2(\Gamma_0(2)) = 0`}. The newform Ribet's theorem promises cannot exist. So neither does the Frey curve, nor the solution it came from.</p>
				<div id="fig-genus"></div>
				<p>The table shows how special level 2 is. Fifteen levels up to 100 have genus 0, and the genus grows roughly like ${tex`\mu/12`}, where ${tex`\mu \ge N`}. Ribet's theorem has to remove <i>every</i> odd prime, and figure 3 shows that this needs every odd exponent of ${tex`\Delta`} to be a multiple of ${tex`p`}. For a near miss, the primes of ${tex`C`} stay in the level, the level lands where the genus is positive, and no contradiction arises. The contradiction comes from the hypothesis that ${tex`C`} is a ${tex`p`}-th power.</p>
			</section>

			<section id="architecture">
				<h2><small>7</small>The architecture of the proof</h2>
				<p>Put together, the proof is a graph of theorems from different centuries. The figure draws it with the colouring used in section 8.</p>
				<div id="fig-dag"></div>
				<p>The two hardest nodes are Wiles's modularity theorem and Ribet's level lowering. Both rest on large bodies of earlier work that the graph compresses into single boxes: Mazur's study of the Eisenstein ideal, the Langlands–Tunnell theorem (itself resting on Langlands's base change for ${tex`\mathrm{GL}_2`}), Grothendieck's and Raynaud's theory of finite flat group schemes, and the arithmetic geometry of modular and Shimura curves. Darmon, Diamond and Taylor's 1995 survey, the exposition the 2026 formalization follows, runs to about 150 pages and still cites much of this as background.</p>
			</section>

			<section id="lean">
				<h2><small>8</small>What the 2026 formalization checked</h2>
				<p>A Lean proof is a program whose type is the statement. Lean's kernel, a small type checker, accepts it only if every step follows from the rules of dependent type theory and the declared axioms. Trust then rests on three things: the kernel (and any independent checker run on the same terms), the axioms, and whether the formal statement really says what the theorem says. A long, unreadable proof is acceptable. A wrong statement is not.</p>
				<p>On 4 September 2026 Anthropic announced (${ext(ANTHROPIC, 'announcement')}, ${ext(REPO, 'code')}) that an internal Claude model had produced a complete Lean proof. The facts below come from those two sources and from Kevin Buzzard's ${ext(XENA, 'review')}:</p>
				<dl class="facts flt-facts">
					<dt>Who</dt><dd>Claude, working largely autonomously, directed with occasional high-level instructions by Tianyi Peng (an Anthropic researcher whose group at Columbia builds tools for AI formalization) through a planning system called Prove2Me</dd>
					<dt>When</dt><dd>11 days; the top-level theorem was marked proved at 02:00 UTC on 18 August 2026, and the work was announced on 4 September</dd>
					<dt>Size</dt><dd>About 13 million lines (Buzzard counts over 13.4 million), 29,511 theorems in the final proof, 60,475 modules. The announcement puts it at over five times the size of Mathlib and notes it is likely much longer than it needs to be.</dd>
					<dt>Statement</dt><dd><code>theorem fermat_last_theorem (n : ℕ) (hn : 3 ≤ n) (a b c : ℕ) (ha : 0 &lt; a) (hb : 0 &lt; b) (hc : 0 &lt; c) : a ^ n + b ^ n ≠ c ^ n</code></dd>
					<dt>Axioms</dt><dd><code>propext</code>, <code>Classical.choice</code>, <code>Quot.sound</code>: Lean's three standard axioms. The build fails on any <code>sorry</code>, any added <code>axiom</code>, or <code>native_decide</code>.</dd>
					<dt>Checks</dt><dd>${ext(COMPARATOR, 'comparator')} confirms that the statement matches Mathlib's own <code>FermatLastTheorem</code> and that the proof uses only those axioms. The independent kernel nanoda re-checks all 1,052,234 declarations (built with four patches, which the README says add progress output or speed up definitional-equality search without changing any typing rule). Buzzard compiled it, ran comparator, and inspected the roughly 100 non-mathematical lines, which define a convenience tactic.</dd>
					<dt>Route</dt><dd>Frey, Serre, Ribet, Wiles and Taylor–Wiles, following Darmon–Diamond–Taylor, including Langlands–Tunnell in the octahedral case and Mazur's Eisenstein-ideal argument for Frey curves (see figure 6 for the exact strength of each step)</dd>
					<dt>Builds on</dt><dd>Mathlib (exponents 3 and 4, modular forms), 106 files derived from the Imperial FLT project and from flt-regular (Kummer's theorem, formalized by Best, Birkbeck, Brasca, Rodriguez Boidi, van de Velde and Yang)</dd>
				</dl>
				<p><b>What "fully formalized" covers.</b> The theorem as stated, for all ${tex`n \ge 3`}, follows from Lean's axioms by a proof the kernel accepts. Nothing in the chain is assumed: Langlands–Tunnell, Mazur, Wiles and Ribet are all proved inside the development, in the special forms FLT needs. The README is explicit about what that leaves out. Machine-generated names carry no guarantee, and no tool confirms that an intermediate theorem means what its name suggests. Only the final statement is checked against a human-written one. The general theorems (all of Mazur's results on isogenies, modularity of non-semistable curves, Ribet's theorem for arbitrary mod-${tex`p`} representations) are not formalised. The README reports a build of about 5½ hours with 96 parallel jobs and a peak of 153 GB of memory, and comparator about 15 hours, so re-checking it is a serious job.</p>
				<p><b>Relation to the Imperial FLT project.</b> Buzzard's project, ${ext(FLT_ANNOUNCE, 'announced in April 2024')} and funded by the EPSRC (grant EP/Y022904/1), had as its first goal to <i>reduce</i> FLT to results known by the end of the 1980s, by a more modern route, essentially due to Richard Taylor, built around a modern modularity lifting theorem. The 2026 proof did the opposite: it formalised the 1990s proof, 1980s inputs included, and borrowed the Imperial project's Frey-curve and Galois-representation files. Buzzard calls it a proof of the whole theorem, notes that it completes Freek Wiedijk's list of 100 theorems, and says it adds nothing mathematically, since it follows the early literature faithfully. His project continues, aiming at the modern proof and at the number-theoretic foundations in Mathlib.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Status</th></tr>
					<tr><td>c. 1637</td><td>Fermat's marginal claim; his descent argument for right triangles</td><td class="bound">n = 4</td></tr>
					<tr><td>1770</td><td>Euler: exponent 3</td><td class="bound">n = 3</td></tr>
					<tr><td>1825–39</td><td>Dirichlet and Legendre (5), Lamé (7)</td><td class="bound">n = 5, 7</td></tr>
					<tr><td>1847</td><td>Kummer: all regular primes</td><td class="bound">regular p</td></tr>
					<tr><td>1955–67</td><td>Taniyama, Shimura, Weil: every elliptic curve over ℚ is modular</td><td class="bound">conjecture</td></tr>
					<tr><td>1977</td><td>Mazur: the Eisenstein ideal, rational torsion and isogenies</td><td class="bound">proved</td></tr>
					<tr><td>1980–81</td><td>Langlands, Tunnell: tetrahedral and octahedral Artin representations are modular</td><td class="bound">proved</td></tr>
					<tr><td>1984–87</td><td>Frey's curve; Serre's conjectures, including the ε-conjecture</td><td class="bound">strategy</td></tr>
					<tr><td>1986–90</td><td>Ribet: level lowering, so modularity implies FLT</td><td class="bound">proved</td></tr>
					<tr><td>1993–95</td><td>Wiles: semistable curves are modular; the gap and Taylor–Wiles's repair</td><td class="bound">proved</td></tr>
					<tr><td>2001</td><td>Breuil, Conrad, Diamond, Taylor: all elliptic curves over ℚ are modular</td><td class="bound">proved</td></tr>
					<tr><td>2024</td><td>Imperial FLT project begins; Kummer's theorem formalised (flt-regular)</td><td class="bound">Lean</td></tr>
					<tr class="now"><td>2026</td><td>Complete Lean proof of FLT (Anthropic, Claude; directed by Tianyi Peng)</td><td class="bound">formalized</td></tr>
				</table>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources</h2>
				<ol class="sources">
					<li>Anthropic, ${ext(ANTHROPIC, 'Formalizing Fermat’s Last Theorem')} (4 September 2026); the Lean development ${ext(REPO, 'anthropics/fermats-last-theorem')}, its README and ${ext(PROOF_PATH, 'PROOF-PATH.md')} (step-by-step map with the exact strength of each step).</li>
					<li>K. Buzzard, ${ext(XENA, 'FLT: Anthropic has beaten me to it')}, Xena Project blog (4 September 2026); ${ext(FLT_ANNOUNCE, 'The Fermat’s Last Theorem Project')} (30 April 2024); ${ext(FLT_PROJECT, 'project page')}.</li>
					<li>A. Best, C. Birkbeck, R. Brasca, E. Rodriguez Boidi, R. van de Velde, A. Yang, ${ext(FLT_REGULAR, 'A complete formalization of Fermat’s Last Theorem for regular primes in Lean')}, arXiv:2410.01466v3.</li>
					<li>H. Darmon, F. Diamond, R. Taylor, Fermat’s Last Theorem, <i>Current Developments in Mathematics</i> 1995, International Press, 1–154.</li>
					<li>A. Wiles, Modular elliptic curves and Fermat’s Last Theorem, Ann. of Math. 141 (1995) 443–551. R. Taylor, A. Wiles, Ring-theoretic properties of certain Hecke algebras, Ann. of Math. 141 (1995) 553–572.</li>
					<li>G. Frey, Links between stable elliptic curves and certain diophantine equations, Ann. Univ. Sarav. 1 (1986). J.-P. Serre, Sur les représentations modulaires de degré 2 de Gal(Q̄/Q), Duke Math. J. 54 (1987). K. Ribet, On modular representations of Gal(Q̄/Q) arising from modular forms, Invent. Math. 100 (1990).</li>
					<li>B. Mazur, Modular curves and the Eisenstein ideal, Publ. Math. IHÉS 47 (1977). C. Breuil, B. Conrad, F. Diamond, R. Taylor, On the modularity of elliptic curves over Q, J. Amer. Math. Soc. 14 (2001).</li>
					<li>F. Diamond, J. Shurman, <i>A First Course in Modular Forms</i>, GTM 228, Springer (2005), ch. 3: the genus formula for ${tex`X_0(N)`} and its elliptic points and cusps, and ${tex`\dim S_2(\Gamma_0(N)) = g`}. See also J. Csirik, J. Wetherell, M. Zieve, ${ext(CWZ, 'On the genera of X₀(N)')}.</li>
					<li>Y. Martin, K. Ono, ${ext(MARTIN_ONO, 'Eta-quotients and elliptic curves')}, Proc. AMS 125 (1997): the weight-2 newforms that are η-quotients, used in figure 4.</li>
					<li>${ext(WIKI_AI, 'Wikipedia: list of mathematical discoveries by artificial intelligence')}.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Exact checks in the page and in <code>npm run test:flt</code>: no primitive Pythagorean triple with ${tex`m \le 1500`} has both legs squares, and the descent chain and ascent identity hold exactly; every ${tex`n \le 2000`} has a route; for sample Frey curves ${tex`\Delta = 16(ABC)^2`} (Legendre form) and ${tex`(ABC)^2/2^8`} (integral model), ${tex`c_4 = A^2 + AB + B^2`}, ${tex`1728\Delta = c_4^3 - c_6^2`}, ${tex`\gcd(c_4, \Delta) = 1`} and ${tex`N = \operatorname{rad}(ABC)`}; ${tex`a_p = p + 1 - \#E(\F_p)`} equals the η-product coefficient for all ${tex`p < 200`} on eight curves, with bad primes equal to the primes of the level, the Hasse bound and multiplicativity; the genus formula for ${tex`N \le 100`} against brute-force counts of ${tex`\mu`}, ${tex`\nu_2`}, ${tex`\nu_3`}, and the known genus-0 and genus-1 levels. This page has not rebuilt the Lean development.</p>
			</section>
		</article>
	</div>
	${footHtml('flt')}`;

mountFigure('fig-descent', descentFigure);
mountFigure('fig-exponents', exponentsFigure);
mountFigure('fig-frey', freyFigure);
mountFigure('fig-modular', modularFigure);
mountFigure('fig-genus', genusFigure);
mountFigure('fig-dag', dagFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
