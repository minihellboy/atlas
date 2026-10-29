import { mountNav } from '../../nav';
import { unitdistance as thumb } from '../../overview/thumbs/analysis';
import { entries } from '../../timeline/entries';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { exponentFigure } from './figures/exponent';
import { fourDFigure } from './figures/fourd';
import { gaussianFigure } from './figures/gaussian';
import { gridFigure } from './figures/grid';
import { pigeonFigure } from './figures/pigeon';
import { shadowFigure } from './figures/shadow';
import '../deep.css';
import './unitdistance.css';

// Deep dive: the disproof of Erdős's unit distance conjecture (May 2026), an
// argument produced by an OpenAI reasoning model and digested by humans in
// arXiv:2605.20695. Every count on the page is exact integer arithmetic.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'unitdistance')!;
mountNav('deep', 'unitdistance');

const OPENAI = 'https://openai.com/index/model-disproves-discrete-geometry-conjecture/';
const ARXIV = 'https://arxiv.org/abs/2605.20695';
const WIKI_UD = 'https://en.wikipedia.org/wiki/Unit_distance_graph';
const WIKI_AI = 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_by_artificial_intelligence';
const a = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

const SECTIONS: Sections = [
	['problem', 'Points at distance one'],
	['grid', 'Erdős\'s grid and sums of two squares'],
	['bounds', 'The bounds, 1946–2026'],
	['modulus', 'Unit-modulus numbers'],
	['embeddings', 'One number, every embedding'],
	['shadow', 'The shadow of a lattice'],
	['classes', 'Pigeonholing ideal classes'],
	['counting', 'Counting: why 1 + ε, and why ε is tiny'],
	['found', 'How it was found, what remains'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#unitdistance">Timeline 2026</a> · Deep dive · Combinatorics · May 2026</p>
			<h1>The unit distance conjecture falls</h1>
			<p class="dek">How many pairs among n points in the plane can be exactly one apart? For eighty years the square grid, rescaled by a number with many representations as a sum of two squares, was believed to be essentially the best. In May 2026 a reasoning model at OpenAI found point sets that beat every grid by a fixed power of n. They are shadows of lattices in number fields of ever larger degree.</p>
			<dl class="facts">
				<dt>Problem</dt><dd>Erdős (1946): u(n), the largest number of unit distances among n points in the plane. Conjecture: <span class="m">u(n) = n^(1+O(1/log log n))</span>, in particular n<sup>1+o(1)</sup></dd>
				<dt>Result</dt><dd>Arbitrarily large sets of n points with at least <span class="m">n^(1+ε)</span> unit distances, for a fixed ε &gt; 0 (ε ≈ 6.24·10⁻³⁸ in the human digest)</dd>
				<dt>Papers</dt><dd>${a(OPENAI, 'OpenAI announcement')} · ${a(ARXIV, 'Remarks on the disproof of the unit distance conjecture')}, arXiv:2605.20695</dd>
				<dt>AI</dt><dd>An internal general-purpose reasoning model at OpenAI; reportedly Lijie Chen posed the problem and the model returned an argument of several pages. Checked by external mathematicians including Noga Alon, Tim Gowers and Melanie Matchett Wood</dd>
				<dt>Upper bound</dt><dd><span class="m">O(n^(4/3))</span>, Spencer–Szemerédi–Trotter 1984, unchanged</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="problem">
				<h2><small>1</small>Points at distance one</h2>
				<p class="lead">Place n points in the plane. Draw a segment between every two of them that are exactly one unit apart. How many segments can there be?</p>
				<p>Call the maximum u(n). Points spaced along a line give n − 1. A strip of equilateral triangles gives about 2n, a patch of the triangular lattice about 3n. Paul Erdős asked in 1946 how fast u(n) grows, and the question became one of the best-known in combinatorial geometry. The segments form the <b>unit distance graph</b> of the point set.</p>
				<p>There is an easy ceiling. Two unit circles meet in at most two points, so two points of the set have at most two common neighbours: the graph contains no K<sub>2,3</sub>. Graphs without K<sub>2,3</sub> have O(n<sup>3/2</sup>) edges, which was Erdős's upper bound. His lower bound came from a grid and a little number theory (Section 2), and gives slightly more than linear: <span class="m">n^(1 + c/log log n)</span>. He conjectured that this is the truth, up to the value of c. The weak form of the conjecture says <b>u(n) = n<sup>1+o(1)</sup></b>: no exponent above 1 is achievable.</p>
				<p>The upper bound came down in steps and reached O(n<sup>4/3</sup>) in 1984, in a paper of Spencer, Szemerédi and Trotter. It has not moved since. The gap between n<sup>1+o(1)</sup> and n<sup>4/3</sup> remained open for over forty years, and most people believed the lower end. In May 2026 the weak conjecture was shown to be false: there is a fixed ε &gt; 0 and arbitrarily large sets of n points with at least n<sup>1+ε</sup> unit distances.</p>
				<div class="aside note">The sister problem, the minimum number of <i>distinct</i> distances among n points, was settled up to a log factor by Guth and Katz in 2015 (at least c·n/log n, and the grid shows this is nearly sharp). The unit distance problem is the other end of the same question: how often can a single distance repeat?</div>
			</section>

			<section id="grid">
				<h2><small>2</small>Erdős's grid and sums of two squares</h2>
				<p>Take the k × k grid of integer points, n = k². The squared distance between two grid points is an integer m = a² + b². Pick one value of m and rescale the plane by 1/√m: every pair at squared distance m becomes a unit pair. How many pairs that gives depends on how many ways m can be written as a sum of two squares, counted by Jacobi's formula</p>
				<div class="ud-eq"><small>Jacobi's two-square theorem</small>r₂(m) = #{(a, b) ∈ ℤ² : a² + b² = m} = 4·(d₁(m) − d₃(m))<br><small style="margin-top:6px">d₁, d₃ = number of divisors of m that are 1, respectively 3, mod 4</small></div>
				<p>A point well inside the grid has r₂(m) partners at distance √m. For m = 5·13·17 = 1105, a product of three primes that are 1 mod 4, all eight divisors are 1 mod 4 and r₂(1105) = 32. In general a product of t such primes has r₂ = 4·2<sup>t</sup>. Erdős chose m as the product of about c·log n / log log n primes that are 1 mod 4, small enough that most points keep most of their partners inside the grid. The number of pairs is then about n·2<sup>t</sup>, which is <span class="m">n^(1 + c/log log n)</span>.</p>
				<div id="fig-grid"></div>
				<p>The reason r₂(m) is large is worth seeing in the Gaussian integers ℤ[i]. A prime p ≡ 1 mod 4 splits as p = π·π̄, for instance 5 = (2 + i)(2 − i). If m = ∏p<sub>j</sub><sup>k<sub>j</sub></sup>, every Gaussian integer of norm m is, up to the four units ±1, ±i, a product <span class="m">∏ π_j^(a_j) π̄_j^(k_j − a_j)</span> with 0 ≤ a<sub>j</sub> ≤ k<sub>j</sub>. That is <b>∏(k<sub>j</sub> + 1)</b> choices, and r₂(m) = 4·∏(k<sub>j</sub> + 1). The 2026 construction counts exactly these choices, in number fields where the factorisation is no longer unique, and pays for that with a division by the class number (Section 7).</p>
				<p>The grid's weakness is that the gain comes only from the divisor function, and the divisor function of m is at most m<sup>O(1/log log m)</sup>. In a grid the distance √m cannot exceed the side of the grid, so m ≤ 2n, and the exponent cannot beat 1 + O(1/log log n). Any lattice in the plane runs into the same divisor bound. A different idea was needed.</p>
			</section>

			<section id="bounds">
				<h2><small>3</small>The bounds, 1946–2026</h2>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Bound on u(n)</th></tr>
					<tr><td>1946</td><td>Erdős: the scaled grid (lower bound) and the K<sub>2,3</sub> argument (upper bound); the conjecture</td><td class="bound">n^(1+c/log log n) ≤ u(n) ≤ O(n^(3/2))</td></tr>
					<tr><td>1984</td><td>Spencer–Szemerédi–Trotter: incidences between points and circles</td><td class="bound">u(n) = O(n^(4/3))</td></tr>
					<tr><td>1997</td><td>Székely: the same bound in a few lines from the crossing lemma</td><td class="bound">O(n^(4/3))</td></tr>
					<tr class="now"><td>2026</td><td>May: OpenAI model; human digest arXiv:2605.20695. Lower bound by a fixed power, the conjecture disproved</td><td class="bound">u(n) ≥ n^(1+ε), ε ≈ 6.24·10⁻³⁸</td></tr>
					<tr><td>2026</td><td>Will Sawin, follow-up (reported in secondary sources)</td><td class="bound">exponent ≈ 1.014, reportedly</td></tr>
				</table>
				<p>The upper bound O(n<sup>4/3</sup>) is still the best known; the new work does not touch it. The new lower bound beats n<sup>1+c/log log n</sup> for every c, but only for enormous n, as Figure 6 makes concrete. What died is the belief that the grid is essentially optimal. The answer now lies somewhere between n<sup>1+ε</sup> and n<sup>4/3</sup>, and nobody knows where.</p>
			</section>

			<section id="modulus">
				<h2><small>4</small>Unit-modulus numbers: Gaussian integers, then CM fields</h2>
				<p>A different way to see the grid: a unit vector in the plane is a complex number of modulus 1, and a set has many unit distances when many differences x − y have modulus 1. Complex numbers of modulus 1 that are algebraic and have small denominators are easy to make: take a Gaussian integer α and divide by its conjugate.</p>
				<div class="ud-eq">u = α/ᾱ,   |u| = |α|/|ᾱ| = 1<br>α = 2 + i:  u = (2 + i)/(2 − i) = (3 + 4i)/5,   3² + 4² = 5²</div>
				<div id="fig-gaussian"></div>
				<p>The denominators cannot be avoided. By a theorem of Kronecker, an algebraic integer all of whose conjugates have modulus 1 is a root of unity; in ℤ[i] these are just ±1, ±i. Unit-modulus numbers worth having live in a fractional ideal with denominators, and the plan will be to work in a lattice like p<sup>−2k</sup>O<sub>K</sub> that is fine enough to contain many of them.</p>
				<p>Now go up in degree. A number field K of degree 2f that is a totally imaginary quadratic extension of a totally real field L is a <b>CM field</b>; the standard example is K = L(i). Such a field has f pairs of complex embeddings σ<sub>1</sub>, …, σ<sub>f</sub> (and their conjugates), and complex conjugation on K commutes with every one of them: σ(x̄) = <span style="text-decoration:overline">σ(x)</span>. Two consequences make the whole construction work.</p>
				<ol class="ud-steps">
					<li><b>α/ᾱ is unit-modulus everywhere.</b> For every α ∈ K and every embedding σ, |σ(α/ᾱ)| = |σ(α)| / |<span style="text-decoration:overline">σ(α)</span>| = 1. One division gives a number of modulus 1 in all f complex coordinates at once.</li>
					<li><b>Modulus 1 once means modulus 1 always.</b> If |σ(w)| = 1 for a single embedding, then w·w̄ is an element of the totally real field L with σ(ww̄) = 1; since σ is injective, ww̄ = 1, and then |τ(w)| = 1 for every embedding τ. In a field that is not CM, a number can have modulus 1 in one coordinate and any size in the others.</li>
				</ol>
			</section>

			<section id="embeddings">
				<h2><small>5</small>One number, every embedding</h2>
				<p>The smallest interesting example is K = ℚ(ζ₈) = ℚ(i, √2), with ζ₈ = e<sup>iπ/4</sup>. It is a CM field of degree 4 over the totally real field L = ℚ(√2), and its ring of integers is ℤ[ζ₈] (true for every cyclotomic field), with discriminant 256. It has two complex places:</p>
				<div class="ud-eq">σ₁: ζ₈ ↦ e^(iπ/4),   σ₂: ζ₈ ↦ e^(3iπ/4)<br>x ↦ (σ₁(x), σ₂(x)) ∈ ℂ² = ℝ⁴,   O_K = ℤ[ζ₈] becomes a lattice of covolume 4<br><small style="margin-top:6px">For x = a + bζ + cζ² + dζ³:</small>|σ₁(x)|² = A + B√2,  |σ₂(x)|² = A − B√2,  A = a² + b² + c² + d²,  B = ab + bc + cd − ad</div>
				<p>So x/D has modulus 1 in both coordinates exactly when A = D² and B = 0, an integer condition the figures below test directly. Multiplying by such a u turns the plane of the first coordinate by an angle θ₁ and the plane of the second by θ₂: a <b>double rotation</b> of ℝ⁴. Here the quaternions enter. Identify ℂ² with ℍ by (z₁, z₂) ↦ z₁ + z₂j. Left multiplication by e<sup>iα</sup> turns both planes by α; right multiplication by e<sup>iβ</sup> turns them by β and −β, because j·e<sup>iβ</sup> = e<sup>−iβ</sup>·j. So</p>
				<div class="ud-eq"><small>Multiplication by u as a pair of unit quaternions</small>u·(z₁ + z₂j) = q_L (z₁ + z₂j) q_R,   q_L = e^(i(θ₁+θ₂)/2),  q_R = e^(i(θ₁−θ₂)/2)</div>
				<p>The three quadratic subfields of ℚ(ζ₈) split this neatly. A unit-modulus number from ℚ(i), like (3 + 4i)/5, has θ₂ = −θ₁ and q<sub>L</sub> = 1: a pure right-isoclinic rotation. One from ℚ(√−2), like (−1 + 2√−2)/3, has θ₂ = θ₁ and q<sub>R</sub> = 1: left-isoclinic. Their product is a general double rotation. In every case σ(u) lies on the Clifford torus |z₁| = |z₂| = 1.</p>
				<div id="fig-fourd"></div>
				<p>In the real construction the field has f complex places, the lattice lives in ℂ<sup>f</sup>, and a unit-modulus element turns f planes at once. The picture with f = 2 is the most that fits into quaternions; the counting below needs f to go to infinity.</p>
			</section>

			<section id="shadow">
				<h2><small>6</small>The shadow of a lattice</h2>
				<p>Here is the idea that the grid could not have. Put the ring of integers O<sub>K</sub> into ℂ<sup>f</sup> by its f complex embeddings (the Minkowski embedding), take a fine lattice Λ = p<sup>−2k</sup>O<sub>K</sub>, cut out a window, and project to a single coordinate.</p>
				<ol class="ud-steps">
					<li><b>The window.</b> W = (a + Λ) ∩ B<sub>R</sub>, the points of a translate of Λ in the polydisc B<sub>R</sub> = {|z<sub>1</sub>|, …, |z<sub>f</sub>| ≤ R}. Bounding every coordinate is what makes W finite; Λ is a lattice of full rank in ℂ<sup>f</sup>.</li>
					<li><b>The shadow.</b> 𝒫 = the first coordinates of W, a finite set in ℂ = ℝ². The first embedding is injective on K, so distinct points of W have distinct shadows.</li>
					<li><b>The unit pairs.</b> If u ∈ Λ has modulus 1 in every embedding, then x and x + u differ by a vector of length 1 in every coordinate, in particular in the first. Whenever both lie in W, their shadows are at distance 1. And by the CM property, every unit pair in the shadow arises this way.</li>
				</ol>
				<div id="fig-shadow"></div>
				<p>The window polydisc has volume (πR²)<sup>f</sup>; the lattice is fine, with covolume governed by δ (the minimum separation of its points in the sup norm) and a parameter v bounding how skewed it is. For each unit-modulus u, the points x ∈ W with x + u ∈ W fill the overlap of the polydisc with its translate by u, which in every coordinate is a fixed fraction of a disc of radius R; different u give different pairs. Lemma 2.1 of the digest makes this precise:</p>
				<div class="ud-eq"><small>Lemma 2.1 (arXiv:2605.20695), shape of the bounds</small>2ν(𝒫) ≥ (u·πR² / (4vδ²))^f,     |𝒫| ≤ (9R² / δ²)^f<br><small style="margin-top:6px">ν = unit-distance pairs; u plays the role of a per-place count of unit-modulus elements</small></div>
				<p>Both sides are exponential in the number of places f. If the base on the left beats the base on the right, that is u·π/(36v) &gt; 1 with R = 2, then ν grows like a fixed power |𝒫|<sup>1+ε</sup> as f → ∞. With f and the lattice fixed, as in the figure, it does not: pairs/n stays below |U|/2 however large the window, so the exponent drifts back to 1. One could also refine the lattice, but according to the digest, Sawin remarked that over a fixed field the exponent cannot be improved; the growing degree is essential.</p>
			</section>

			<section id="classes">
				<h2><small>7</small>Pigeonholing ideal classes</h2>
				<p>Where do many unit-modulus elements of Λ come from? Take a prime p that splits completely in L. In K it splits further into primes P<sub>j</sub>, P̄<sub>j</sub>, one conjugate pair for each of the f places. Set Q = ∏<sub>j</sub>(P<sub>j</sub>P̄<sub>j</sub>)<sup>k</sup>; since the P<sub>j</sub>P̄<sub>j</sub> multiply to (p), Q = p<sup>k</sup>O<sub>K</sub> and Q<sup>−2</sup> = p<sup>−2k</sup>O<sub>K</sub> = Λ. Now count as in ℤ[i]:</p>
				<ol class="ud-steps">
					<li>The ideals <span class="m">I_a = ∏ P_j^(a_j) P̄_j^(k − a_j)</span>, 0 ≤ a<sub>j</sub> ≤ k, are (k + 1)<sup>f</sup> distinct ideals of the same norm.</li>
					<li>In ℤ[i] each would be principal. In K they need not be: they fall into h(K) ideal classes. Some class contains at least (k + 1)<sup>f</sup>/h(K) of them.</li>
					<li>Fix I<sub>b</sub> in that class. For each I<sub>a</sub> in the same class, I<sub>a</sub>I<sub>b</sub><sup>−1</sup> = ∏(P<sub>j</sub>/P̄<sub>j</sub>)<sup>a<sub>j</sub> − b<sub>j</sub></sup> is principal, = (α). Its conjugate ideal is its inverse, so αᾱ is a unit.</li>
					<li>u = α/ᾱ has |u| = 1 in every embedding (Section 4), lies in Q<sup>−2</sup> = Λ, and different a give different u.</li>
				</ol>
				<div class="ud-eq"><small>Lemma 2.2 (arXiv:2605.20695)</small>U = {u ∈ Q^(−2) : |u| = 1},   |U| ≥ ∏_j (k_j + 1) / h(K)</div>
				<div id="fig-pigeon"></div>
				<p>The toy field of Figures 3 and 4 has class number 1, and the lemma is an equality up to roots of unity: in D<sup>−1</sup>ℤ[ζ₈] the unit-modulus elements number 8·∏(k<sub>j</sub> + 1). For D = 5, 3·8 = 24; for D = 17, where 17 splits into four primes, 3·3·8 = 72; both checked by exhaustive search. In a field of large degree the class number is large too, and the whole difficulty is to keep it from eating the (k + 1)<sup>f</sup>.</p>
				<p>That is the job of the <b>class field tower</b>. Golod and Shafarevich showed in 1964 that some number fields have an infinite tower of unramified extensions: fields of degree going to infinity whose <b>root discriminant</b> |d<sub>K</sub>|<sup>1/[K:ℚ]</sup> stays bounded. Their criterion for a pro-p group G with d(G) generators and r(G) relations: the tower is infinite when r(G) ≤ d(G)²/4. The digest takes a totally real L in such a tower, unramified outside a finite set T of odd primes, and K = L(i). Its example is T = {3, 5, 7, 11, 13, 17} and S = {101, ∞}, with d = 5 and r ≤ 6 ≤ 25/4. Then the root discriminant of K stays below</p>
				<div class="ud-eq">r = ∏_(q ∈ T ∪ {2}) q = 2·3·5·7·11·13·17 = 510510<br><small style="margin-top:6px">while [K : ℚ] → ∞ up the tower</small></div>
				<p>Bounded root discriminant keeps the class number, and the shape of the lattice O<sub>K</sub>, under control per place. In the parameters of the next section, as we read them, this cost appears as a factor r² per place: u = (k + 1)·r<sup>−2</sup>. This is a sketch; the digest credits the key inputs to ideas that, at least in retrospect, may be attributed to Ellenberg–Venkatesh, Golod–Shafarevich and Hajir–Maire–Ramakrishna, and the group-theoretic verification of the example is in the paper, not here.</p>
			</section>

			<section id="counting">
				<h2><small>8</small>Counting: why 1 + ε, and why ε is tiny</h2>
				<p>Put the pieces together. The digest fixes R = 2 (so 9R² = 36) and the following parameters, where r = 510510 is the root discriminant bound:</p>
				<table class="ud-params">
					<tr><td>v = r/2</td><td>skewness bound</td><td class="num">255255</td></tr>
					<tr><td>k = ⌈18r³/π⌉ − 1</td><td>exponent of each prime</td><td class="num">762316628416213961</td></tr>
					<tr><td>u = (k + 1)·r⁻²</td><td>unit-modulus elements per place</td><td class="num">≈ 2.925·10⁶</td></tr>
					<tr><td>δ = p^(−2k)</td><td>separation of Λ = p^(−2k)O_K</td><td class="num">101^(−1.5·10¹⁸) at p = 101</td></tr>
					<tr><td>uπ/(36v)</td><td>ratio of the two bases</td><td class="num">1 + 8.78·10⁻¹⁹</td></tr>
				</table>
				<p>Here 18r³/π = 762316628416213961.33…, so k is the smallest integer with u &gt; 36v/π; it is chosen to make the ratio of the bases exceed 1, and it does so by a margin of less than 10⁻¹⁸. The exponent is then</p>
				<div class="ud-eq"><small>The exponent, fixed as f → ∞</small>log ν / log |𝒫|  →  1 + log(uπ/(36v)) / log(36/δ²)<br>                 = 1 + log(⌈x⌉/x) / (log 36 + 4k·log p),   x = 18r³/π<br>                 ≈ 1 + 8.78·10⁻¹⁹ / 1.41·10¹⁹  ≈  1 + 6.24·10⁻³⁸</div>
				<p>We recomputed this with exact integers (BigInt, and 80 digits of π for the fractional part of x): r³ = 133049351085651000, and with p = 101, the finite prime in the example's set S, the formula gives ε = 6.239·10⁻³⁸, matching the value quoted in the digest. Two things make ε tiny: the margin uπ/(36v) − 1 ≈ 10⁻¹⁸ in the numerator, and the logarithm of a lattice spacing p<sup>−2k</sup> with k ≈ 7.6·10¹⁷ in the denominator. Neither seems intrinsic to the idea: Sawin's follow-up reportedly reaches an exponent of about 1.014.</p>
				<div id="fig-exponent"></div>
				<p>The point is that ε does not depend on f. The number of points |𝒫| grows like (36/δ²)<sup>f</sup> and the number of unit pairs like a slightly larger base to the same power, so the exponent stays above 1 + ε all the way up the class field tower, while |𝒫| → ∞. A fixed field gives nothing of the kind: the growing degree, made affordable by the bounded root discriminant, is the whole trick.</p>
				<div class="aside">The construction is completely explicit in principle, and completely out of reach in practice. With the digest's numbers, it overtakes Erdős's grid (with c = 1) only when ln ln n exceeds about 1.6·10³⁷. No picture of a set that beats the grid will ever be drawn.</div>
			</section>

			<section id="found">
				<h2><small>9</small>How it was found, what remains</h2>
				<p>${a(OPENAI, 'OpenAI announced')} in May 2026 that an internal general-purpose reasoning model had disproved the conjecture. According to reports, Lijie Chen gave the model the problem, and it produced an argument of several pages. External mathematicians, among them Noga Alon, Tim Gowers and Melanie Matchett Wood, checked it. OpenAI describes the model as general-purpose, not one built for mathematics.</p>
				<p>A human write-up followed on arXiv, describing itself as</p>
				<blockquote class="ud-quote">a short, digested, human-verified version of the recent OpenAI-generated counterexample<cite>arXiv:2605.20695, abstract</cite></blockquote>
				<blockquote class="ud-quote">[it] relies crucially on ideas that may, at least in retrospect, be attributed to Ellenberg–Venkatesh, Golod–Shafarevich, and Hajir–Maire–Ramakrishna.<cite>arXiv:2605.20695</cite></blockquote>
				<p>None of the ingredients is new: Minkowski embeddings, CM fields, the pigeonhole over ideal classes and Golod–Shafarevich towers are decades old and standard in algebraic number theory. What was new was pointing them at a question about points in the plane, where the prevailing belief was that the grid could not be beaten.</p>
				<div class="columns">
					<div class="panel" style="--c: var(--green)">
						<h3>Now known</h3>
						<ul>
							<li>u(n) ≥ n<sup>1+ε</sup> for a fixed ε &gt; 0: the conjecture u(n) = n<sup>1+o(1)</sup> is false</li>
							<li>Lattices in a fixed number field cannot do this; growing degree with bounded root discriminant can</li>
							<li>The digest's ε ≈ 6.24·10⁻³⁸; reportedly about 0.014 after Sawin</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--accent)">
						<h3>Still open</h3>
						<ul>
							<li>The true exponent: anywhere between 1 + ε and 4/3</li>
							<li>Whether Spencer–Szemerédi–Trotter's n<sup>4/3</sup> can be improved at all</li>
							<li>Refereed publication and a formal proof (on this site's ladder: announced and checked)</li>
							<li>Consequences for related problems, such as unit distances in higher dimensions or other norms, which this page does not cover</li>
						</ul>
					</div>
				</div>
				<p>The lab has a ${a(`${BASE}lab/#unitdistance`, 'live version of the grid count')} with square, triangular and random point sets.</p>
			</section>

			<section id="sources">
				<h2><small>10</small>Sources</h2>
				<ol class="sources">
					<li>OpenAI, ${a(OPENAI, 'announcement of the disproof')} (openai.com/index/model-disproves-discrete-geometry-conjecture), May 2026.</li>
					<li>${a(ARXIV, 'Remarks on the disproof of the unit distance conjecture')}, arXiv:2605.20695, 2026.</li>
					<li>Wikipedia, ${a(WIKI_UD, 'Unit distance graph')} (the Erdős unit distance problem).</li>
					<li>Wikipedia, ${a(WIKI_AI, 'List of mathematical discoveries by artificial intelligence')}.</li>
					<li>P. Erdős, On sets of distances of n points, American Mathematical Monthly 53 (1946).</li>
					<li>J. Spencer, E. Szemerédi, W. Trotter, Unit distances in the Euclidean plane, in Graph Theory and Combinatorics (1984).</li>
					<li>L. Székely, Crossing numbers and hard Erdős problems in discrete geometry, Combinatorics, Probability and Computing 6 (1997).</li>
					<li>E. S. Golod, I. R. Shafarevich, On the class field tower, Izv. Akad. Nauk SSSR 28 (1964).</li>
					<li>L. Guth, N. H. Katz, On the Erdős distinct distances problem in the plane, Annals of Math. 181 (2015).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">The figures compute what they show. Grid pair counts, the points of ℤ[ζ₈] in each window and the unit pairs of each shadow are exact integer computations; the claim that the shadow has no other unit pairs was also checked against a floating-point search over all pairs. The class-group figure uses a stylized cyclic group, and the exponent figure sets unknown constants to 1. The paper's parameters were recomputed with BigInt arithmetic. Statements about how the result was found follow the announcement and the digest; Sawin's exponent is from secondary reports.</p>
			</section>
		</article>
	</div>
	${footHtml('unitdistance')}`;

mountFigure('fig-grid', gridFigure);
mountFigure('fig-gaussian', gaussianFigure);
mountFigure('fig-fourd', fourDFigure);
mountFigure('fig-shadow', shadowFigure);
mountFigure('fig-pigeon', pigeonFigure);
mountFigure('fig-exponent', exponentFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
