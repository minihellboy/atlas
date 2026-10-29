import { mountNav } from '../../nav';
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
				<dt>Result</dt><dd>Over any countable field F, a nil algebra N = F⟨b, c⟩₊ on two generators for which <span class="m">W = [[b² + c, bc], [b, c]] ∈ M₂(N)</span> is not nilpotent. So M₂(N) is not nil, and Köthe’s conjecture fails</dd>
				<dt>AI</dt><dd>The initial construction was found by a pre-release GPT-6 Astra running in Epoch AI’s LeanOpenProblems harness, prompted by Adamczewski, and verified in Lean 4; the other two authors formalized and reviewed it</dd>
				<dt>Independent</dt><dd>Greenfeld, King, Vendramin, ${a(GKV, 'The Köthe conjecture via point modules')}, arXiv:2609.15080</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}<span style="display:block;margin-top:6px;color:var(--muted);font-size:12px">${entry.caveat}</span></dd>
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
				<p>An element x of a ring is <b>nilpotent</b> if x<sup>k</sup> = 0 for some k ≥ 1. In a field, or in the integers, only 0 qualifies. Among matrices there are many. The 3 × 3 shift N, with ones just above the diagonal, sends (x, y, z) to (y, z, 0): it is not zero, N² is not zero, but N³ = 0. Each application loses a dimension, and the figure shows it happen to a cube.</p>
				<div id="fig-shear"></div>
				<p>The rings in this story are associative but not commutative, and they need not have a 1. A <b>left ideal</b> L of a ring R is an additive subgroup closed under multiplication on the left by anything in R: r ∈ R and x ∈ L give rx ∈ L. A <b>two-sided ideal</b> is closed on both sides. Two notions of smallness for an ideal I follow, and the whole story turns on the difference between them:</p>
				<ul>
					<li><b>Nil:</b> every element of I is nilpotent. The exponent may depend on the element.</li>
					<li><b>Nilpotent:</b> one exponent works for everything: I<sup>k</sup> = 0, so every product x₁x₂⋯x<sub>k</sub> of k elements of I is zero, equal or not.</li>
				</ul>
				<p>Nilpotent implies nil. The converse fails, and a picture of the failure is again made of triangular matrices: inside a fixed size s, strictly upper triangular matrices form a nilpotent ideal (any s of them multiply to 0), but if you allow all finite sizes at once, every single matrix still dies while products of longer and longer chains do not.</p>
				<div id="fig-nilpotent"></div>
				<p>Nilpotent ideals are easy to work with, because one exponent controls everything. Nil ideals can be strange. The most famous strange ones are the Golod–Shafarevich algebras of 1964: finitely generated, nil, and not nilpotent, answering a question of Kurosh. They are the classical source of nil rings with surprising properties. The 2026 counterexample does not use them.</p>
			</section>

			<section id="question">
				<h2><small>2</small>The question Köthe asked</h2>
				<p>Two nil <i>two-sided</i> ideals I and J always add up to a nil ideal. Take x ∈ I and y ∈ J. In the quotient ring R/J the class of x + y is the class of x, which is nilpotent, so (x + y)<sup>k</sup> ∈ J for some k, and an element of J is itself nilpotent. So every ring has a largest nil two-sided ideal, the sum of all of them, called the <b>upper nil radical</b>.</p>
				<p>The argument divides by J. For left ideals there is no quotient ring to divide by, and in 1930 Gottfried Köthe, studying the structure of rings modulo their radical, asked whether the conclusion survives anyway.</p>
				<div class="koe-eq"><small>Köthe’s conjecture (1930)</small>If L₁ and L₂ are nil left ideals of a ring R, then L₁ + L₂ is nil.<br><small style="margin-top:8px">Equivalently</small>A ring with no nonzero nil two-sided ideal has no nonzero nil one-sided ideal.</div>
				<p>The second form says the upper nil radical catches every nil left ideal, as one would hope from a radical. In a commutative ring there is nothing to prove: if x<sup>a</sup> = 0 and y<sup>b</sup> = 0, the binomial theorem gives (x + y)<sup>a+b−1</sup> = 0. In a left Noetherian ring Levitzki’s theorem makes every nil one-sided ideal nilpotent, and sums of nilpotent left ideals are nilpotent. For algebras over an uncountable field the conjecture is also true, as a consequence of work of Amitsur. A counterexample has to avoid all of these: non-commutative, far from Noetherian, and over a countable field.</p>
				<div class="aside">The statement is about all rings at once, which made it a central problem of ring theory: many questions about nil rings were shown equivalent to it, or to depend on it. It stayed open for 96 years.</div>
			</section>

			<section id="forms">
				<h2><small>3</small>Equivalent forms</h2>
				<p>Most of the attack on Köthe’s conjecture went through reformulations. The most useful came from Krempa in 1972, who moved the question from ideals to matrices and polynomials over a single nil ring N:</p>
				<ul>
					<li><b>Matrices.</b> Köthe’s conjecture holds if and only if M₂(N), the 2 × 2 matrices with entries in N, is nil for every nil ring N; equivalently M<sub>n</sub>(N) is nil for every n.</li>
					<li><b>Polynomials.</b> Köthe’s conjecture holds if and only if N[x] is Jacobson radical for every nil ring N.</li>
				</ul>
				<p>The matrix form is the one the 2026 paper breaks. It is very concrete: find a ring N in which every element is nilpotent, and a 2 × 2 matrix over N that is not. Each entry of a power W<sup>k</sup> is a sum of products of entries of W, and nothing forces such sums to be nilpotent just because each element of N is.</p>
				<p>A nearby question, raised by Amitsur, asked for more: is N[x] itself nil whenever N is? Since nil rings are Jacobson radical, a yes would have proved Köthe’s conjecture. Agata Smoktunowicz answered no in 2000 by constructing a nil ring whose polynomial ring is not nil. That was a famous result, and it left Köthe’s conjecture open: N[x] could still be Jacobson radical.</p>
				<div id="fig-equivalences"></div>
				<table class="history">
					<tr><th>Year</th><th>Event</th></tr>
					<tr><td>1930</td><td>Köthe asks whether nil one-sided ideals must lie in the nil radical (Math. Z. 32)</td></tr>
					<tr><td>1950s</td><td>Amitsur’s work on radicals and algebras over large fields; Köthe’s conjecture follows for algebras over uncountable fields</td></tr>
					<tr><td>1964</td><td>Golod–Shafarevich: finitely generated nil algebras that are not nilpotent (Kurosh problem)</td></tr>
					<tr><td>1972</td><td>Krempa: equivalent forms via M₂(N) and N[x]</td></tr>
					<tr><td>2000</td><td>Smoktunowicz: polynomial rings over nil rings need not be nil</td></tr>
					<tr class="now"><td>2026</td><td>Adamczewski–Böhmler–Marczinzik (arXiv:2609.07996): a nil algebra N with M₂(N) not nil; the construction found by an AI model and checked in Lean</td></tr>
					<tr class="now"><td>2026</td><td>Greenfeld–King–Vendramin (arXiv:2609.15080): an independent counterexample via point modules</td></tr>
				</table>
			</section>

			<section id="staircase">
				<h2><small>4</small>Weighted shifts on a staircase</h2>
				<p>The paper builds its nil ring inside one big, explicit ring. Let k be an algebraically closed field containing F. The ambient ring 𝓑 consists of upper triangular matrices indexed by ℕ × ℕ with entries in k and <b>finite bandwidth</b>: for each matrix there is a b such that the entry (n, m) vanishes whenever m − n > b. Such matrices multiply like finite ones, since each entry of a product is a finite sum.</p>
				<p>The three generators are <b>weighted shifts</b>. Choose a nonzero vector v<sub>n</sub> ∈ k³ for every step n and put</p>
				<div class="koe-eq">(a<sub>i</sub>)<sub>n,n+1</sub> = v<sub>n</sub>(i),   all other entries 0   (i = 0, 1, 2)<br>(a<sub>i₁</sub>a<sub>i₂</sub>⋯a<sub>i_k</sub>)<sub>n,n+k</sub> = v<sub>n</sub>(i₁) · v<sub>n+1</sub>(i₂) ⋯ v<sub>n+k−1</sub>(i<sub>k</sub>)</div>
				<p>Each a<sub>i</sub> lives on the first superdiagonal, a staircase of single steps. A word of length k lives on the k-th superdiagonal, and its entry at (n, n+k) is a path: start at step n, climb k steps, and multiply the weights you meet, using coordinate i<sub>j</sub> of the j-th vector. Everything about the algebra generated by a₀, a₁, a₂ is encoded in the sequence of vectors v<sub>n</sub>.</p>
				<div id="fig-staircase"></div>
				<p>The second mode of the figure is the paper’s Lemma 2.3. Take a variable t and the element f = a₀ + t a₁ + t² a₂ of 𝓑[t], polynomials in t with coefficients in 𝓑. It is a single weighted shift whose weight at step n is the polynomial p<sub>n</sub>(t) = v<sub>n</sub>(0) + v<sub>n</sub>(1)t + v<sub>n</sub>(2)t², which is not the zero polynomial because v<sub>n</sub> ≠ 0. A right inverse g of 1 − f would satisfy g = 1 + fg, and reading that equation entry by entry forces g to be the geometric series Σf<sup>k</sup>, with entry p<sub>n</sub>(t)⋯p<sub>n+k−1</sub>(t) at (n, n+k). A product of nonzero polynomials is nonzero, so g would be nonzero on every superdiagonal: not of finite bandwidth, not in 𝓑[t].</p>
				<div class="koe-eq"><small>Lemma 2.3</small>1 − (a₀ + t a₁ + t² a₂) has no right inverse in 𝓑[t].</div>
				<p>Keep this in mind. It holds for every choice of nonzero vectors, and it is the reason the matrix W below cannot die.</p>
			</section>

			<section id="algebra">
				<h2><small>5</small>A nil algebra on two letters</h2>
				<p>Let A = F⟨a₀, a₁, a₂⟩₊ be the F-linear span of all products of positive length in the three shifts: an algebra without 1, over the small field F, sitting inside 𝓑. The paper assumes a₀<sup>m</sup> = 0 for some m and sets</p>
				<div class="koe-eq">g = 1 + a₀ + a₀² + ⋯ + a₀<sup>m−1</sup>   (so (1 − a₀)g = 1)<br>b = g a₁,   c = g a₂<br>N = F⟨b, c⟩₊ ⊆ A,   R = F·1 + N</div>
				<p>N is spanned by words in b and c, and b, c are themselves elements of A, so N ⊆ A. The whole difficulty is to choose the vectors v<sub>n</sub> so that <b>A is nil</b>: every F-linear combination of words in a₀, a₁, a₂, of any lengths, must be nilpotent. Then N is nil too.</p>
				<p>For a single linear element x = c₀a₀ + c₁a₁ + c₂a₂ this is easy to understand, because x is again a weighted shift, with weight ⟨c, v<sub>n</sub>⟩ at step n. Its power x<sup>k</sup> is zero exactly when every k consecutive weights include a zero: when v<sub>n</sub> lands on the plane orthogonal to c often enough. The next figure is a toy built on that observation. It is ours, not the paper’s choice of vectors, and it only handles linear elements.</p>
				<div id="fig-schedule"></div>
				<p>The toy shows two things. First, why a countable field is natural: when F is countable the algebra A is a countable set, so its elements can be listed and given their zeros one at a time, each further down the staircase. Second, why the list must leave something alive: each value f(t) with t ∈ F gets killed, but f itself, with t a variable, never does. That surviving curve is Lemma 2.3, and it is what the counterexample exploits.</p>
				<p><span class="sketch">sketch</span>The real construction has to make every element of A nilpotent, not just the linear ones. A power of a general element is a combination of long words, and its entries are polynomials in the coordinates of a block of consecutive vectors v<sub>n</sub>, v<sub>n+1</sub>, …, homogeneous in each vector separately. Forcing them to vanish means solving multihomogeneous polynomial systems, and over an algebraically closed k that is a question of counting dimensions. The paper proceeds in three stages:</p>
				<ol class="koe-steps">
					<li><b>Common zeros (Section 3).</b> A common-zero lemma, proved with Veronese and Segre embeddings and the projective dimension theorem, finds nonzero triples solving the multihomogeneous systems that arise.</li>
					<li><b>Prescribing the vectors (Section 4).</b> Rank arguments and the Cauchy–Binet formula control products of consecutive factors, and a periodic prescription of the v<sub>n</sub> is set up. Proposition 4.7 produces a sequence (v<sub>n</sub>) such that every “pencil” has a product of N<sub>P</sub> consecutive factors equal to zero.</li>
					<li><b>Nil (Section 5).</b> From that, Proposition 5.4: A is nil.</li>
				</ol>
				<p>We do not reproduce those arguments; the summary above is at the level of the paper’s section headings and main statements.</p>
			</section>

			<section id="matrix">
				<h2><small>6</small>The matrix that never dies</h2>
				<p>The matrix in the result is a square:</p>
				<div class="koe-eq">H = [[b, c], [1, 0]],   W = H² = [[b² + c, bc], [b, c]] ∈ M₂(N)</div>
				<p>H itself has a 1 in it, so H lies in M₂(R), not M₂(N), but its square has all entries in N. H is the companion matrix of the equation t² = bt + c, with coefficients that do not commute, and its powers have a combinatorial description: each entry of Hⁿ is a sum of words, one for each tiling of a strip by squares and dominoes. These are noncommutative Fibonacci polynomials.</p>
				<div id="fig-tilings"></div>
				<p>Proposition 2.4 of the paper says: if A is nil, then N is nil but W is not nilpotent. The first half is immediate, since N ⊆ A. For the second, here is one way to see how Lemma 2.3 enters, in three identities. Each was checked by symbolic computation with noncommuting letters.</p>
				<div class="koe-eq"><small>(1) factor out a₀</small>1 − a₀ − t a₁ − t² a₂ = (1 − a₀)(1 − t b − t² c)<br><small style="margin-top:8px">(2) the tilings invert the second factor</small>(1 − t b − t² c) · Σₙ tⁿ Pₙ = 1,   Pₙ = (Hⁿ)₁₁ = b Pₙ₋₁ + c Pₙ₋₂<br><small style="margin-top:8px">(3) so</small>(1 − f) · (Σₙ tⁿ Pₙ) · g = (1 − a₀) g = 1</div>
				<p>Identity (1) holds because (1 − a₀)g = 1. Identity (2) is the recurrence of the tilings: the first tile is a square or a domino. Now suppose W<sup>k</sup> = 0. Then H<sup>2k</sup> = 0, every P<sub>n</sub> with n ≥ 2k vanishes, and Σ tⁿPₙ is a polynomial in t with coefficients in 𝓑. By (3) it gives a right inverse of 1 − f in 𝓑[t], which Lemma 2.3 forbids. So no power of W is zero.</p>
				<div class="aside note">Read in the other direction: W packages the series Σ tⁿPₙ. Every P<sub>n</sub> is an element of the nil algebra N, and for each fixed n it is nilpotent. But the P<sub>n</sub> never stop, because the inverse of 1 − f cannot be a polynomial, and the 2 × 2 matrix W is a finite object that remembers all of them.</div>
			</section>

			<section id="columns">
				<h2><small>7</small>Two nil columns, one living sum</h2>
				<p>It remains to turn W into two nil left ideals, as in Köthe’s original question. In M₂(R) take the matrices supported on one column:</p>
				<div class="koe-eq">L₀ = { [[x, 0], [y, 0]] : x, y ∈ N },   L₁ = { [[0, x], [0, y]] : x, y ∈ N }</div>
				<p>Each is a left ideal: multiplying a matrix supported on one column by any matrix on the left keeps it supported on that column, and its entries stay in N because N is an ideal of R. Each is nil, because powers do not mix the entries much:</p>
				<div class="koe-eq">[[x, 0], [y, 0]]<sup>k</sup> = [[x<sup>k</sup>, 0], [y x<sup>k−1</sup>, 0]]<br>[[0, x], [0, y]]<sup>k</sup> = [[0, x y<sup>k−1</sup>], [0, y<sup>k</sup>]]</div>
				<p>If x<sup>m</sup> = 0, the first power is zero once k ≥ m + 1; likewise for the second with y. But L₀ + L₁ is all of M₂(N), and W = [[b² + c, 0], [b, 0]] + [[0, bc], [0, c]] is in it and is not nilpotent. So M₂(R) has two nil left ideals whose sum is not nil.</p>
				<div id="fig-columns"></div>
				<p>Through Krempa’s equivalences the failure spreads: M₂(N) is not nil, so there is a nil ring whose polynomial ring is not Jacobson radical, and there is a ring without nonzero nil two-sided ideals that has a nonzero nil one-sided ideal.</p>
			</section>

			<section id="remains">
				<h2><small>8</small>Countable fields and what remains</h2>
				<p>The construction works over any countable field F, and it has to: for algebras over uncountable fields Köthe’s conjecture is true. The ambient field k is algebraically closed and may be large; only the coefficients of the algebra A must come from F. That is the split visible in the toy of Figure 5: the vectors v<sub>n</sub> may be chosen freely in k³, while the elements to be killed form a countable list.</p>
				<p><b>Rowen’s question.</b> Section 6 of the paper answers a question of Rowen with the same objects. For S̃ = F·I₂ + M₂(N) the authors show that 𝒦(S̃) = M₂(N), that ⋂<sub>d</sub> 𝒦(S̃)<sup>d</sup> = 0, and yet W ∈ 𝒦(S̃) \\ 𝔫(S̃). We do not reproduce the definitions of 𝒦 and 𝔫 or the exact wording of the question here; see the paper.</p>
				<p><b>How it was found.</b> The initial construction was found by an AI model, a pre-release GPT-6 Astra, running in Epoch AI’s LeanOpenProblems harness after a prompt from Tom Adamczewski of Epoch AI, and verified in Lean 4. Böhmler and Marczinzik then formalized and reviewed it; the paper has all three as authors. Later in September, Greenfeld, King and Vendramin posted an independent counterexample built with point modules, a different technique, which makes the disproof much more credible than a single construction would be.</p>
				<div class="aside note">On this site’s ladder: announced, checked (two independent constructions) and Lean-formalized, but not yet published, and there is no published review by ring theorists. The Lean formalization does not cover the equivalence with Köthe’s original formulation in terms of one-sided ideals; that step rests on classical arguments such as the one in Section 7.</div>
				<div class="columns">
					<div class="panel" style="--c: var(--red)">
						<h3>Now known to be false</h3>
						<ul>
							<li>The sum of two nil left ideals is nil</li>
							<li>No nonzero nil ideal ⇒ no nonzero nil one-sided ideal</li>
							<li>M₂(N) and M<sub>n</sub>(N) are nil whenever N is nil</li>
							<li>N[x] is Jacobson radical whenever N is nil</li>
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
				<p style="color:var(--dim);font-size:13px">The figures compute what they show, in exact integer arithmetic: products of weighted shifts, the polynomials p<sub>n</sub>(t), and the words of Hⁿ. The vectors v<sub>n</sub> in Figures 4 and 5 are a toy schedule chosen for this page, which makes the linear elements on its list nilpotent; they are not the paper’s vectors and do not make A nil. Descriptions of Sections 3–5 of the paper are summaries of its stated results, not reconstructions of its proofs.</p>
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
