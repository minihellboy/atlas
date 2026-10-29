import { mountNav } from '../../nav';
import { tex, texBlock, texify } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/koethe';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { columnsFigure } from './figures/columns';
import { equivalencesFigure } from './figures/equivalences';
import { nilpotentFigure } from './figures/nilpotent';
import { scheduleFigure } from './figures/schedule';
import { shearFigure } from './figures/shear';
import { staircaseFigure } from './figures/staircase';
import { tilingsFigure } from './figures/tilings';
import '../deep.css';
import './koethe.css';

// Deep dive: Köthe's conjecture (1930), refuted in September 2026 by
// Adamczewski–Böhmler–Marczinzik (arXiv:2609.07996) and independently by
// Greenfeld–King–Vendramin (arXiv:2609.15080)

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'kothe')!;
mountNav('deep', 'koethe');

const ABM = 'https://arxiv.org/abs/2609.07996';
const GKV = 'https://arxiv.org/abs/2609.15080';
const WIKI = 'https://en.wikipedia.org/wiki/K%C3%B6the_conjecture';
const WIKI_AI = 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_by_artificial_intelligence';
const a = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

const SECTIONS: Sections = [
	['nil', 'Nilpotent, nil, nilpotent ideal'],
	['question', 'The question Köthe asked'],
	['forms', 'Equivalent forms'],
	['staircase', 'Weighted shifts on a staircase'],
	['algebra', 'A nil algebra on two letters'],
	['matrix', 'The matrix that never dies'],
	['columns', 'Two nil columns, one living sum'],
	['remains', 'Countable fields and what remains'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#kothe">Timeline 2026</a> · Deep dive · Algebra · September 2026</p>
			<h1>Köthe’s conjecture is false</h1>
			<p class="dek">An element is nil if some power of it is zero. In 1930 Gottfried Köthe asked whether two left ideals made only of such elements always add up to another one. For 96 years nobody found a ring where they don’t. In September 2026 two independent constructions did, one of them found by an AI model and checked in Lean, built from weighted shifts on an infinite staircase of matrices.</p>
			<dl class="facts">
				<dt>Paper</dt><dd>${a(ABM, 'A counterexample to Köthe’s conjecture and a question of Rowen')} · arXiv:2609.07996 · September 2026</dd>
				<dt>Authors</dt><dd>Tom Adamczewski (Epoch AI), Böhmler, Marczinzik</dd>
				<dt>Result</dt><dd>Over any countable field ${tex`F`}, a nil algebra ${tex`N = F\langle b, c\rangle_+`} on two generators for which ${tex`W = \left(\begin{smallmatrix} b^2 + c & bc \\ b & c \end{smallmatrix}\right) \in M_2(N)`} is not nilpotent. So ${tex`M_2(N)`} is not nil, and Köthe’s conjecture fails</dd>
				<dt>AI</dt><dd>The initial construction was found by a pre-release GPT-6 Astra running in Epoch AI’s LeanOpenProblems harness, prompted by Adamczewski, and verified in Lean 4; the other two authors formalized and reviewed it</dd>
				<dt>Independent</dt><dd>Greenfeld, King, Vendramin, ${a(GKV, 'The Köthe conjecture via point modules')}, arXiv:2609.15080</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}<span style="display:block;margin-top:6px;color:var(--muted);font-size:12px">${texify(entry.caveat ?? '')}</span></dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="nil">
				<h2><small>1</small>Nilpotent, nil, nilpotent ideal</h2>
				<p class="lead">Some nonzero things have a power that is zero. The first example most people meet is a matrix with zeros on and below the diagonal: multiply it by itself enough times and nothing is left.</p>
				<p>An element ${tex`x`} of a ring is <b>nilpotent</b> if ${tex`x^k = 0`} for some ${tex`k \ge 1`}. In a field, or in the integers, only 0 qualifies. Among matrices there are many. The ${tex`3 \times 3`} shift ${tex`N`}, with ones just above the diagonal, sends ${tex`(x, y, z)`} to ${tex`(y, z, 0)`}: it is not zero, ${tex`N^2`} is not zero, but ${tex`N^3 = 0`}. Each application loses a dimension, and the figure shows it happen to a cube.</p>
				<div id="fig-shear"></div>
				<p>The rings in this story are associative but not commutative, and they need not have a 1. A <b>left ideal</b> ${tex`L`} of a ring ${tex`R`} is an additive subgroup closed under multiplication on the left by anything in ${tex`R`}: ${tex`r \in R`} and ${tex`x \in L`} give ${tex`rx \in L`}. A <b>two-sided ideal</b> is closed on both sides. Two notions of smallness for an ideal ${tex`I`} follow, and the whole story turns on the difference between them:</p>
				<ul>
					<li><b>Nil:</b> every element of ${tex`I`} is nilpotent. The exponent may depend on the element.</li>
					<li><b>Nilpotent:</b> one exponent works for everything: ${tex`I^k = 0`}, so every product ${tex`x_1 x_2 \cdots x_k`} of ${tex`k`} elements of ${tex`I`} is zero, equal or not.</li>
				</ul>
				<p>Nilpotent implies nil. The converse fails, and a picture of the failure is again made of triangular matrices: inside a fixed size ${tex`s`}, strictly upper triangular matrices form a nilpotent ideal (any ${tex`s`} of them multiply to 0), but if you allow all finite sizes at once, every single matrix still dies while products of longer and longer chains do not.</p>
				<div id="fig-nilpotent"></div>
				<p>Nilpotent ideals are easy to work with, because one exponent controls everything. Nil ideals can be strange. The most famous strange ones are the Golod–Shafarevich algebras of 1964: finitely generated, nil, and not nilpotent, answering a question of Kurosh. They are the classical source of nil rings with surprising properties. The 2026 counterexample does not use them.</p>
			</section>

			<section id="question">
				<h2><small>2</small>The question Köthe asked</h2>
				<p>Two nil <i>two-sided</i> ideals ${tex`I`} and ${tex`J`} always add up to a nil ideal. Take ${tex`x \in I`} and ${tex`y \in J`}. In the quotient ring ${tex`R/J`} the class of ${tex`x + y`} is the class of ${tex`x`}, which is nilpotent, so ${tex`(x + y)^k \in J`} for some ${tex`k`}, and an element of ${tex`J`} is itself nilpotent. So every ring has a largest nil two-sided ideal, the sum of all of them, called the <b>upper nil radical</b>.</p>
				<p>The argument divides by ${tex`J`}. For left ideals there is no quotient ring to divide by, and in 1930 Gottfried Köthe, studying the structure of rings modulo their radical, asked whether the conclusion survives anyway.</p>
				<div class="koe-eq"><small>Köthe’s conjecture (1930)</small>If ${tex`L_1`} and ${tex`L_2`} are nil left ideals of a ring ${tex`R`}, then ${tex`L_1 + L_2`} is nil.<small style="margin-top:8px">Equivalently</small>A ring with no nonzero nil two-sided ideal has no nonzero nil one-sided ideal.</div>
				<p>The second form says the upper nil radical catches every nil left ideal, as one would hope from a radical. In a commutative ring there is nothing to prove: if ${tex`x^a = 0`} and ${tex`y^b = 0`}, the binomial theorem gives ${tex`(x + y)^{a+b-1} = 0`}. In a left Noetherian ring Levitzki’s theorem makes every nil one-sided ideal nilpotent, and sums of nilpotent left ideals are nilpotent. For algebras over an uncountable field the conjecture is also true, as a consequence of work of Amitsur. A counterexample has to avoid all of these: non-commutative, far from Noetherian, and over a countable field.</p>
				<div class="aside">The statement is about all rings at once, which made it a central problem of ring theory: many questions about nil rings were shown equivalent to it, or to depend on it. It stayed open for 96 years.</div>
			</section>

			<section id="forms">
				<h2><small>3</small>Equivalent forms</h2>
				<p>Most of the attack on Köthe’s conjecture went through reformulations. The most useful came from Krempa in 1972, who moved the question from ideals to matrices and polynomials over a single nil ring ${tex`N`}:</p>
				<ul>
					<li><b>Matrices.</b> Köthe’s conjecture holds if and only if ${tex`M_2(N)`}, the ${tex`2 \times 2`} matrices with entries in ${tex`N`}, is nil for every nil ring ${tex`N`}; equivalently ${tex`M_n(N)`} is nil for every ${tex`n`}.</li>
					<li><b>Polynomials.</b> Köthe’s conjecture holds if and only if ${tex`N[x]`} is Jacobson radical for every nil ring ${tex`N`}.</li>
				</ul>
				<p>The matrix form is the one the 2026 paper breaks. It is very concrete: find a ring ${tex`N`} in which every element is nilpotent, and a ${tex`2 \times 2`} matrix over ${tex`N`} that is not. Each entry of a power ${tex`W^k`} is a sum of products of entries of ${tex`W`}, and nothing forces such sums to be nilpotent just because each element of ${tex`N`} is.</p>
				<p>A nearby question, raised by Amitsur, asked for more: is ${tex`N[x]`} itself nil whenever ${tex`N`} is? Since nil rings are Jacobson radical, a yes would have proved Köthe’s conjecture. Agata Smoktunowicz answered no in 2000 by constructing a nil ring whose polynomial ring is not nil. That was a famous result, and it left Köthe’s conjecture open: ${tex`N[x]`} could still be Jacobson radical.</p>
				<div id="fig-equivalences"></div>
				<table class="history">
					<tr><th>Year</th><th>Event</th></tr>
					<tr><td>1930</td><td>Köthe asks whether nil one-sided ideals must lie in the nil radical (Math. Z. 32)</td></tr>
					<tr><td>1950s</td><td>Amitsur’s work on radicals and algebras over large fields; Köthe’s conjecture follows for algebras over uncountable fields</td></tr>
					<tr><td>1964</td><td>Golod–Shafarevich: finitely generated nil algebras that are not nilpotent (Kurosh problem)</td></tr>
					<tr><td>1972</td><td>Krempa: equivalent forms via ${tex`M_2(N)`} and ${tex`N[x]`}</td></tr>
					<tr><td>2000</td><td>Smoktunowicz: polynomial rings over nil rings need not be nil</td></tr>
					<tr class="now"><td>2026</td><td>Adamczewski–Böhmler–Marczinzik (arXiv:2609.07996): a nil algebra ${tex`N`} with ${tex`M_2(N)`} not nil; the construction found by an AI model and checked in Lean</td></tr>
					<tr class="now"><td>2026</td><td>Greenfeld–King–Vendramin (arXiv:2609.15080): an independent counterexample via point modules</td></tr>
				</table>
			</section>

			<section id="staircase">
				<h2><small>4</small>Weighted shifts on a staircase</h2>
				<p>The paper builds its nil ring inside one big, explicit ring. Let ${tex`k`} be an algebraically closed field containing ${tex`F`}. The ambient ring ${tex`\mathcal{B}`} consists of upper triangular matrices indexed by ${tex`\N \times \N`} with entries in ${tex`k`} and <b>finite bandwidth</b>: for each matrix there is a ${tex`b`} such that the entry ${tex`(n, m)`} vanishes whenever ${tex`m - n > b`}. Such matrices multiply like finite ones, since each entry of a product is a finite sum.</p>
				<p>The three generators are <b>weighted shifts</b>. Choose a nonzero vector ${tex`v_n \in k^3`} for every step ${tex`n`} and put</p>
				${texBlock`\begin{aligned} (a_i)_{n,n+1} &= v_n(i) \qquad (i = 0, 1, 2), \\ &\phantom{{}={}} \text{all other entries } 0 \\[4pt] (a_{i_1} a_{i_2} \cdots a_{i_k})_{n,n+k} &= v_n(i_1) \cdot v_{n+1}(i_2) \cdots v_{n+k-1}(i_k) \end{aligned}`}
				<p>Each ${tex`a_i`} lives on the first superdiagonal, a staircase of single steps. A word of length ${tex`k`} lives on the ${tex`k`}-th superdiagonal, and its entry at ${tex`(n, n+k)`} is a path: start at step ${tex`n`}, climb ${tex`k`} steps, and multiply the weights you meet, using coordinate ${tex`i_j`} of the ${tex`j`}-th vector. Everything about the algebra generated by ${tex`a_0, a_1, a_2`} is encoded in the sequence of vectors ${tex`v_n`}.</p>
				<div id="fig-staircase"></div>
				<p>The second mode of the figure is the paper’s Lemma 2.3. Take a variable ${tex`t`} and the element ${tex`f = a_0 + t\,a_1 + t^2 a_2`} of ${tex`\mathcal{B}[t]`}, polynomials in ${tex`t`} with coefficients in ${tex`\mathcal{B}`}. It is a single weighted shift whose weight at step ${tex`n`} is the polynomial ${tex`p_n(t) = v_n(0) + v_n(1)\,t + v_n(2)\,t^2`}, which is not the zero polynomial because ${tex`v_n \ne 0`}. A right inverse ${tex`g`} of ${tex`1 - f`} would satisfy ${tex`g = 1 + fg`}, and reading that equation entry by entry forces ${tex`g`} to be the geometric series ${tex`\sum f^k`}, with entry ${tex`p_n(t) \cdots p_{n+k-1}(t)`} at ${tex`(n, n+k)`}. A product of nonzero polynomials is nonzero, so ${tex`g`} would be nonzero on every superdiagonal: not of finite bandwidth, not in ${tex`\mathcal{B}[t]`}.</p>
				<div class="koe-eq"><small>Lemma 2.3</small>${tex`1 - (a_0 + t\,a_1 + t^2 a_2)`} has no right inverse in ${tex`\mathcal{B}[t]`}.</div>
				<p>Keep this in mind. It holds for every choice of nonzero vectors, and it is the reason the matrix ${tex`W`} below cannot die.</p>
			</section>

			<section id="algebra">
				<h2><small>5</small>A nil algebra on two letters</h2>
				<p>Let ${tex`A = F\langle a_0, a_1, a_2\rangle_+`} be the ${tex`F`}-linear span of all products of positive length in the three shifts: an algebra without 1, over the small field ${tex`F`}, sitting inside ${tex`\mathcal{B}`}. The paper assumes ${tex`a_0^m = 0`} for some ${tex`m`} and sets</p>
				${texBlock`\begin{aligned} g &= 1 + a_0 + a_0^2 + \cdots + a_0^{m-1} \quad (\text{so } (1 - a_0)\,g = 1) \\ b &= g\,a_1, \quad c = g\,a_2 \\ N &= F\langle b, c\rangle_+ \subseteq A, \quad R = F \cdot 1 + N \end{aligned}`}
				<p>${tex`N`} is spanned by words in ${tex`b`} and ${tex`c`}, and ${tex`b, c`} are themselves elements of ${tex`A`}, so ${tex`N \subseteq A`}. The whole difficulty is to choose the vectors ${tex`v_n`} so that <b>${tex`A`} is nil</b>: every ${tex`F`}-linear combination of words in ${tex`a_0, a_1, a_2`}, of any lengths, must be nilpotent. Then ${tex`N`} is nil too.</p>
				<p>For a single linear element ${tex`x = c_0 a_0 + c_1 a_1 + c_2 a_2`} this is easy to understand, because ${tex`x`} is again a weighted shift, with weight ${tex`\langle c, v_n\rangle`} at step ${tex`n`}. Its power ${tex`x^k`} is zero exactly when every ${tex`k`} consecutive weights include a zero: when ${tex`v_n`} lands on the plane orthogonal to ${tex`c`} often enough. The next figure is a toy built on that observation. It is ours, not the paper’s choice of vectors, and it only handles linear elements.</p>
				<div id="fig-schedule"></div>
				<p>The toy shows two things. First, why a countable field is natural: when ${tex`F`} is countable the algebra ${tex`A`} is a countable set, so its elements can be listed and given their zeros one at a time, each further down the staircase. Second, why the list must leave something alive: each value ${tex`f(t)`} with ${tex`t \in F`} gets killed, but ${tex`f`} itself, with ${tex`t`} a variable, never does. That surviving curve is Lemma 2.3, and it is what the counterexample exploits.</p>
				<p><span class="sketch">sketch</span>The real construction has to make every element of ${tex`A`} nilpotent, not just the linear ones. A power of a general element is a combination of long words, and its entries are polynomials in the coordinates of a block of consecutive vectors ${tex`v_n, v_{n+1}, \ldots`}, homogeneous in each vector separately. Forcing them to vanish means solving multihomogeneous polynomial systems, and over an algebraically closed ${tex`k`} that is a question of counting dimensions. The paper proceeds in three stages:</p>
				<ol class="koe-steps">
					<li><b>Common zeros (Section 3).</b> A common-zero lemma, proved with Veronese and Segre embeddings and the projective dimension theorem, finds nonzero triples solving the multihomogeneous systems that arise.</li>
					<li><b>Prescribing the vectors (Section 4).</b> Rank arguments and the Cauchy–Binet formula control products of consecutive factors, and a periodic prescription of the ${tex`v_n`} is set up. Proposition 4.7 produces a sequence ${tex`(v_n)`} such that every “pencil” has a product of ${tex`N_P`} consecutive factors equal to zero.</li>
					<li><b>Nil (Section 5).</b> From that, Proposition 5.4: ${tex`A`} is nil.</li>
				</ol>
				<p>We do not reproduce those arguments; the summary above is at the level of the paper’s section headings and main statements.</p>
			</section>

			<section id="matrix">
				<h2><small>6</small>The matrix that never dies</h2>
				<p>The matrix in the result is a square:</p>
				${texBlock`H = \begin{pmatrix} b & c \\ 1 & 0 \end{pmatrix}, \qquad W = H^2 = \begin{pmatrix} b^2 + c & bc \\ b & c \end{pmatrix} \in M_2(N)`}
				<p>${tex`H`} itself has a 1 in it, so ${tex`H`} lies in ${tex`M_2(R)`}, not ${tex`M_2(N)`}, but its square has all entries in ${tex`N`}. ${tex`H`} is the companion matrix of the equation ${tex`t^2 = bt + c`}, with coefficients that do not commute, and its powers have a combinatorial description: each entry of ${tex`H^n`} is a sum of words, one for each tiling of a strip by squares and dominoes. These are noncommutative Fibonacci polynomials.</p>
				<div id="fig-tilings"></div>
				<p>Proposition 2.4 of the paper says: if ${tex`A`} is nil, then ${tex`N`} is nil but ${tex`W`} is not nilpotent. The first half is immediate, since ${tex`N \subseteq A`}. For the second, here is one way to see how Lemma 2.3 enters, in three identities. Each was checked by symbolic computation with noncommuting letters.</p>
				<div class="koe-eq">
					<small>(1) factor out ${tex`a_0`}</small>
					${texBlock`1 - a_0 - t\,a_1 - t^2 a_2 = (1 - a_0)(1 - t\,b - t^2 c)`}
					<small>(2) the tilings invert the second factor</small>
					${texBlock`\begin{gathered} (1 - t\,b - t^2 c) \cdot \sum_n t^n P_n = 1, \\ P_n = (H^n)_{11} = b\,P_{n-1} + c\,P_{n-2} \end{gathered}`}
					<small>(3) so</small>
					${texBlock`(1 - f) \cdot \Bigl(\sum_n t^n P_n\Bigr) \cdot g = (1 - a_0)\,g = 1`}
				</div>
				<p>Identity (1) holds because ${tex`(1 - a_0)\,g = 1`}. Identity (2) is the recurrence of the tilings: the first tile is a square or a domino. Now suppose ${tex`W^k = 0`}. Then ${tex`H^{2k} = 0`}, every ${tex`P_n`} with ${tex`n \ge 2k`} vanishes, and ${tex`\sum t^n P_n`} is a polynomial in ${tex`t`} with coefficients in ${tex`\mathcal{B}`}. By (3) it gives a right inverse of ${tex`1 - f`} in ${tex`\mathcal{B}[t]`}, which Lemma 2.3 forbids. So no power of ${tex`W`} is zero.</p>
				<div class="aside note">Read in the other direction: ${tex`W`} packages the series ${tex`\sum t^n P_n`}. Every ${tex`P_n`} is an element of the nil algebra ${tex`N`}, and for each fixed ${tex`n`} it is nilpotent. But the ${tex`P_n`} never stop, because the inverse of ${tex`1 - f`} cannot be a polynomial, and the ${tex`2 \times 2`} matrix ${tex`W`} is a finite object that remembers all of them.</div>
			</section>

			<section id="columns">
				<h2><small>7</small>Two nil columns, one living sum</h2>
				<p>It remains to turn ${tex`W`} into two nil left ideals, as in Köthe’s original question. In ${tex`M_2(R)`} take the matrices supported on one column:</p>
				${texBlock`\begin{gathered} L_0 = \left\{ \begin{pmatrix} x & 0 \\ y & 0 \end{pmatrix} : x, y \in N \right\}, \\[6pt] L_1 = \left\{ \begin{pmatrix} 0 & x \\ 0 & y \end{pmatrix} : x, y \in N \right\} \end{gathered}`}
				<p>Each is a left ideal: multiplying a matrix supported on one column by any matrix on the left keeps it supported on that column, and its entries stay in ${tex`N`} because ${tex`N`} is an ideal of ${tex`R`}. Each is nil, because powers do not mix the entries much:</p>
				${texBlock`\begin{gathered} \begin{pmatrix} x & 0 \\ y & 0 \end{pmatrix}^{\!k} = \begin{pmatrix} x^k & 0 \\ y\,x^{k-1} & 0 \end{pmatrix} \\[10pt] \begin{pmatrix} 0 & x \\ 0 & y \end{pmatrix}^{\!k} = \begin{pmatrix} 0 & x\,y^{k-1} \\ 0 & y^k \end{pmatrix} \end{gathered}`}
				<p>If ${tex`x^m = 0`}, the first power is zero once ${tex`k \ge m + 1`}; likewise for the second with ${tex`y`}. But ${tex`L_0 + L_1`} is all of ${tex`M_2(N)`}, and ${tex`W = \left(\begin{smallmatrix} b^2 + c & 0 \\ b & 0 \end{smallmatrix}\right) + \left(\begin{smallmatrix} 0 & bc \\ 0 & c \end{smallmatrix}\right)`} is in it and is not nilpotent. So ${tex`M_2(R)`} has two nil left ideals whose sum is not nil.</p>
				<div id="fig-columns"></div>
				<p>Through Krempa’s equivalences the failure spreads: ${tex`M_2(N)`} is not nil, so there is a nil ring whose polynomial ring is not Jacobson radical, and there is a ring without nonzero nil two-sided ideals that has a nonzero nil one-sided ideal.</p>
			</section>

			<section id="remains">
				<h2><small>8</small>Countable fields and what remains</h2>
				<p>The construction works over any countable field ${tex`F`}, and it has to: for algebras over uncountable fields Köthe’s conjecture is true. The ambient field ${tex`k`} is algebraically closed and may be large; only the coefficients of the algebra ${tex`A`} must come from ${tex`F`}. That is the split visible in the toy of Figure 5: the vectors ${tex`v_n`} may be chosen freely in ${tex`k^3`}, while the elements to be killed form a countable list.</p>
				<p><b>Rowen’s question.</b> Section 6 of the paper answers a question of Rowen with the same objects. For ${tex`\tilde S = F \cdot I_2 + M_2(N)`} the authors show that ${tex`\mathcal{K}(\tilde S) = M_2(N)`}, that ${tex`\bigcap_d \mathcal{K}(\tilde S)^d = 0`}, and yet ${tex`W \in \mathcal{K}(\tilde S) \setminus \mathfrak{n}(\tilde S)`}. We do not reproduce the definitions of ${tex`\mathcal{K}`} and ${tex`\mathfrak{n}`} or the exact wording of the question here; see the paper.</p>
				<p><b>How it was found.</b> The initial construction was found by an AI model, a pre-release GPT-6 Astra, running in Epoch AI’s LeanOpenProblems harness after a prompt from Tom Adamczewski of Epoch AI, and verified in Lean 4. Böhmler and Marczinzik then formalized and reviewed it; the paper has all three as authors. Later in September, Greenfeld, King and Vendramin posted an independent counterexample built with point modules, a different technique, which makes the disproof much more credible than a single construction would be.</p>
				<div class="aside note">On this site’s ladder: announced, checked (two independent constructions) and Lean-formalized, but not yet published, and there is no published review by ring theorists. The Lean formalization does not cover the equivalence with Köthe’s original formulation in terms of one-sided ideals; that step rests on classical arguments such as the one in Section 7.</div>
				<div class="columns">
					<div class="panel" style="--c: var(--red)">
						<h3>Now known to be false</h3>
						<ul>
							<li>The sum of two nil left ideals is nil</li>
							<li>No nonzero nil ideal ${tex`\Rightarrow`} no nonzero nil one-sided ideal</li>
							<li>${tex`M_2(N)`} and ${tex`M_n(N)`} are nil whenever ${tex`N`} is nil</li>
							<li>${tex`N[x]`} is Jacobson radical whenever ${tex`N`} is nil</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--green)">
						<h3>Still true, or still open</h3>
						<ul>
							<li>Köthe’s conjecture for commutative rings, left Noetherian rings, and algebras over uncountable fields</li>
							<li>A review of the construction by ring theorists, and journal publication</li>
							<li>A formal proof of the equivalence with Köthe’s ideal formulation</li>
							<li>How the two counterexamples, by weighted shifts and by point modules, relate</li>
						</ul>
					</div>
				</div>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources</h2>
				<ol class="sources">
					<li>T. Adamczewski, Böhmler, Marczinzik, ${a(ABM, 'A counterexample to Köthe’s conjecture and a question of Rowen')}, arXiv:2609.07996, September 2026.</li>
					<li>Greenfeld, King, Vendramin, ${a(GKV, 'The Köthe conjecture via point modules')}, arXiv:2609.15080, September 2026.</li>
					<li>G. Köthe, Die Struktur der Ringe, deren Restklassenring nach dem Radikal vollständig reduzibel ist, Math. Z. 32 (1930).</li>
					<li>J. Krempa, Logical connections between some open problems concerning nil rings, Fund. Math. 76 (1972).</li>
					<li>A. Smoktunowicz, Polynomial rings over nil rings need not be nil, J. Algebra 233 (2000).</li>
					<li>E. S. Golod, I. R. Shafarevich, On the class field tower, Izv. Akad. Nauk SSSR 28 (1964).</li>
					<li>${a(WIKI, 'Köthe conjecture')}, Wikipedia.</li>
					<li>${a(WIKI_AI, 'List of mathematical discoveries by artificial intelligence')}, Wikipedia.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">The figures compute what they show, in exact integer arithmetic: products of weighted shifts, the polynomials ${tex`p_n(t)`}, and the words of ${tex`H^n`}. The vectors ${tex`v_n`} in Figures 4 and 5 are a toy schedule chosen for this page, which makes the linear elements on its list nilpotent; they are not the paper’s vectors and do not make ${tex`A`} nil. Descriptions of Sections 3–5 of the paper are summaries of its stated results, not reconstructions of its proofs.</p>
			</section>
		</article>
	</div>
	${footHtml('koethe')}`;

mountFigure('fig-shear', shearFigure);
mountFigure('fig-nilpotent', nilpotentFigure);
mountFigure('fig-equivalences', equivalencesFigure);
mountFigure('fig-staircase', staircaseFigure);
mountFigure('fig-schedule', scheduleFigure);
mountFigure('fig-tilings', tilingsFigure);
mountFigure('fig-columns', columnsFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
