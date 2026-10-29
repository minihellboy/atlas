import { mountNav } from '../../nav';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/jacobian';
import { tex, texBlock } from '../../tex';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { ballsFigure } from './figures/balls';
import { countFigure } from './figures/count';
import { exactFigure } from './figures/exact';
import { expFigure } from './figures/exp';
import { fibresFigure } from './figures/fibres';
import { kellerFigure } from './figures/keller';
import { volumeFigure } from './figures/volume';
import '../deep.css';
import './jacobian.css';

// Deep dive: an explicit counterexample to the Jacobian conjecture in
// dimension 3, announced by Levent Alpöge on 20 July 2026

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'jacobian')!;
mountNav('deep', 'jacobian');

const AFP = 'https://isa-afp.org/entries/Jacobian_Counterexample.html';
const WIKI = 'https://en.wikipedia.org/wiki/Jacobian_conjecture';
const WIKI_AI = 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_by_artificial_intelligence';
const a = (href: string, s: string): string => `<a href="${href}" target="_blank" rel="noopener">${s}</a>`;

const SECTIONS: Sections = [
	['question', 'Local versus global'],
	['plane', 'Keller maps in the plane'],
	['map', 'The map'],
	['three', 'Three points, one image'],
	['volume', 'Volume without injectivity'],
	['fibres', 'The fibres: a cubic'],
	['escape', 'Where preimages escape'],
	['history', 'History and what remains'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#jacobian">Timeline 2026</a> · Deep dive · Algebra · 20 July 2026</p>
			<h1>The Jacobian conjecture fails in dimension 3</h1>
			<p class="dek">A polynomial map whose Jacobian determinant is a non-zero constant can be inverted near every point. Since 1939 the question was whether it can be inverted everywhere. In July 2026 an explicit map of three-dimensional space answered it: its Jacobian determinant is ${tex`-2`} at every point, and it sends three different points to the same place.</p>
			<dl class="facts">
				<dt>Map</dt><dd>${tex`F(x, y, z) = \big((1+xy)^3z + y^2(1+xy)(4+3xy),`} ${tex`y + 3x(1+xy)^2z + 3xy^2(4+3xy),`} ${tex`2x - 3x^2y - x^3z\big)`}<br>degrees 7, 6, 4 · ${tex`\det J \equiv -2`} · ${tex`F(0, 0, -\tfrac14) = F(1, -\tfrac32, \tfrac{13}2) = F(-1, \tfrac32, \tfrac{13}2)`}</dd>
				<dt>Announced</dt><dd>Levent Alpöge, 20 July 2026; the question was prompted by Akhil Mathew</dd>
				<dt>Verified</dt><dd>Exact arithmetic (figure 3 repeats it) · Isabelle/HOL: ${a(AFP, 'Archive of Formal Proofs entry')} by Arthur Freitas Ramos, David Barros Hulak and Ruy J. G. B. de Queiroz · independently in Lean 4, within days</dd>
				<dt>AI</dt><dd>Work by the AI model Claude Fable led to the example</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="question">
				<h2><small>1</small>Local versus global</h2>
				<p class="lead">A smooth map can be inverted near a point whenever its derivative there can be inverted. The Jacobian conjecture asked when "near every point" can be upgraded to "everywhere".</p>
				<p>For a map ${tex`F : \C^n \to \C^n`} the derivative at a point is the <b>Jacobian matrix</b> ${tex`J`} of partial derivatives. The inverse function theorem says that if ${tex`\det J \neq 0`} at ${tex`p`}, then ${tex`F`} maps a small neighbourhood of ${tex`p`} one-to-one onto a neighbourhood of ${tex`F(p)`}, with a smooth inverse there. So a map whose Jacobian determinant never vanishes is invertible locally, everywhere. That does not make it invertible globally. The complex exponential has derivative ${tex`e^z`}, which is never zero, and yet ${tex`e^z = e^{z+2\pi i}`}:</p>
				<div id="fig-exp"></div>
				<p>Polynomials are far more rigid than the exponential, and for them the hypothesis takes a simpler form. A polynomial in ${tex`n`} complex variables that has no zeros is a constant: restricted to a line on which it is not constant, it is a non-constant polynomial in one variable, which has a root. So for a polynomial map of ${tex`\C^n`}, "${tex`\det J`} never vanishes" is the same as "${tex`\det J`} is a non-zero constant". Polynomial maps with this property are called <b>Keller maps</b>.</p>
				<div class="jac-eq jac-thm"><small>The Jacobian conjecture (Keller, 1939)</small>If ${tex`F : \C^n \to \C^n`} is a polynomial map and ${tex`\det J_F`} is a non-zero constant,<br>then ${tex`F`} is invertible, and its inverse is a polynomial map.</div>
				<p>In one variable it is true and easy: if ${tex`p'(x)`} is a non-zero constant, ${tex`p`} has degree 1. From two variables on it became one of the best-known open problems in algebra, and Smale put it on his 1998 list of problems for the next century. Two classical theorems pin down where a counterexample has to fail. An injective polynomial map ${tex`\C^n \to \C^n`} is automatically surjective (Ax–Grothendieck), and its inverse is automatically a polynomial map (Białynicki-Birula–Rosenlicht). So the whole conjecture is about <b>injectivity</b>: a counterexample is a Keller map that sends two different points to the same point. That is what was found.</p>
			</section>

			<section id="plane">
				<h2><small>2</small>Keller maps in the plane</h2>
				<p class="lead">Keller maps are easy to write down. Keller maps that cannot be inverted are what nobody could find.</p>
				<p>The simplest are <b>shears</b>, which add a polynomial in one coordinate to another: ${tex`S(x, y) = (x, y + p(x))`}. The Jacobian matrix is triangular with ones on the diagonal, so ${tex`\det J = 1`}, and ${tex`S^{-1}(x, y) = (x, y - p(x))`} is a polynomial map too. Composing shears with invertible linear maps gives Keller maps of any degree, all with polynomial inverses. In the plane these compositions are all the polynomial automorphisms there are, by a theorem of Jung and van der Kulk.</p>
				<div id="fig-keller"></div>
				<p>The figure shows what any Keller map with ${tex`\det J = 1`} does: it preserves area, and in higher dimensions volume, on every region small enough to be mapped one-to-one. A counterexample has to fold space onto itself while keeping every small volume, and without ever creasing it, since a crease is where ${tex`\det J = 0`}. Over the real numbers such behaviour had been known since 1994, but only with a determinant that is positive everywhere and not constant (section 8). With a constant determinant nobody had an example, in any dimension, until July 2026.</p>
				<div class="aside">The 2026 example lives in three dimensions, and adding dummy coordinates extends it to every dimension ${tex`n \geq 3`}. In two dimensions the Jacobian conjecture is still open.</div>
			</section>

			<section id="map">
				<h2><small>3</small>The map</h2>
				<p class="lead">The counterexample fits on one line, and checking it takes nothing but arithmetic.</p>
				<div class="jac-eq"><small>The counterexample</small>${texBlock`F(x, y, z) = \left(\begin{aligned} &(1+xy)^3z + y^2(1+xy)(4+3xy), \\ &y + 3x(1+xy)^2z + 3xy^2(4+3xy), \\ &2x - 3x^2y - x^3z \end{aligned}\right)`}<small>its Jacobian determinant</small>${texBlock`\det J_F(x, y, z) = -2 \qquad \text{for all } x, y, z`}</div>
				<p>The components have degrees 7, 6 and 4 and integer coefficients. They are built from ${tex`u = 1 + xy`} and ${tex`4 + 3xy`}, and each is linear in ${tex`z`}, with coefficients ${tex`u^3`}, ${tex`3xu^2`} and ${tex`-x^3`}. Dividing the first component by ${tex`-2`} gives a map with ${tex`\det J \equiv 1`}, if one prefers Keller's normalisation. ${tex`F`} has one symmetry that is visible at once: if ${tex`F(x, y, z) = (a, b, c)`} then ${tex`F(-x, -y, z) = (a, -b, -c)`}.</p>
				<p>The map was announced by Levent Alpöge on 20 July 2026. Akhil Mathew prompted the question, and work by the AI model Claude Fable led to the example. Checking it is a finite computation, so verification came fast: the claims were formalized in Isabelle/HOL, published in the Archive of Formal Proofs as <i>Formal Verification of an Explicit Counterexample to the Jacobian Conjecture</i> by Arthur Freitas Ramos, David Barros Hulak and Ruy J. G. B. de Queiroz, and independently in Lean 4, within days. Terence Tao discussed the example: a map of degree 7, three distinct inputs, the same output.</p>
				<div id="fig-exact"></div>
				<p>The symbolic check is small. The nine partial derivatives have between one and six terms each; expanding the determinant along the last row forms 184 products of terms, and once like terms are collected everything cancels except the constant ${tex`-2`}. There is no approximation and no case analysis: an identity between polynomials with integer coefficients either holds or it does not.</p>
			</section>

			<section id="three">
				<h2><small>4</small>Three points, one image</h2>
				<div class="jac-eq">${texBlock`F(0, 0, -\tfrac14) = F(1, -\tfrac32, \tfrac{13}2) = F(-1, \tfrac32, \tfrac{13}2) = (-\tfrac14, 0, 0)`}</div>
				<p>The announced triple belongs to a family. Substituting shows that for every ${tex`s \neq 0`}</p>
				<div class="jac-eq">${texBlock`F(0, 0, -s^2) = F\Big(\frac{1}{2s}, -3s, 26s^2\Big) = F\Big({-\frac{1}{2s}}, 3s, 26s^2\Big) = (-s^2, 0, 0)`}</div>
				<p>and ${tex`s = \tfrac12`} gives the announced points. (We found the family for this page by computing the full fibre of ${tex`(a, 0, 0)`}, section 7; the button <b>The family</b> in figure 3 checks it in exact arithmetic for random rational ${tex`s`}.) On the outer two points ${tex`xy = -\tfrac32`}, so ${tex`u = 1 + xy = -\tfrac12`} and ${tex`4 + 3xy = -\tfrac12`}, and the three components collapse to</p>
				<div class="jac-eq">${texBlock`\begin{aligned} F_1 &= (-\tfrac18)\cdot 26s^2 + 9s^2\cdot(-\tfrac12)\cdot(-\tfrac12) = -s^2 \\ F_2 &= -3s + 3\cdot\frac{1}{2s}\cdot\frac14\cdot 26s^2 + 3\cdot\frac{1}{2s}\cdot 9s^2\cdot(-\tfrac12) = \Big({-3} + \frac{39}{4} - \frac{27}{4}\Big)\cdot s = 0 \\ F_3 &= \frac1s + \frac{9}{4s} - \frac{26}{8s} = 0 \end{aligned}`}</div>
				<p>As ${tex`s \to 0`} the common image ${tex`(-s^2, 0, 0)`} slides to the origin, while two of the three points run off to infinity. That already shows the mechanism behind the counterexample, which section 7 makes precise.</p>
				<p>Near each of the three points ${tex`F`} is a diffeomorphism. Take a small ball around each one: the three images are three deformed balls, each of exactly twice the volume of its source, all containing ${tex`(-s^2, 0, 0)`}.</p>
				<div id="fig-balls"></div>
			</section>

			<section id="volume">
				<h2><small>5</small>Volume without injectivity</h2>
				<p class="lead">${tex`F`} doubles every small volume, and it covers part of space three times.</p>
				<p>Because ${tex`|\det J| = 2`} everywhere, ${tex`F`} maps every region on which it is one-to-one onto a region of exactly twice the volume. When ${tex`F`} is not one-to-one, the change of variables formula still holds if preimages are counted: for every region ${tex`S`} of target space,</p>
				<div class="jac-eq">${texBlock`\operatorname{vol} F^{-1}(S) = \frac12 \int_S \#F^{-1}(q)\,dq`}</div>
				<p>Over the real numbers ${tex`\#F^{-1}(q)`} is 3 or 1 for almost every ${tex`q`} (section 6), so the preimage of a small ball has ${tex`3/2`} or ${tex`\tfrac12`} of its volume, depending on the side of a certain quartic surface ${tex`Q = 0`} the ball is on. The figure takes a ball around ${tex`(-\tfrac14, 0, 0)`}, where ${tex`Q = -4`}, and pulls it back.</p>
				<div id="fig-volume"></div>
				<p>The region of source space that ${tex`F`} covers three times is cut out by a single polynomial. Composing the quartic ${tex`Q`} of the next section with ${tex`F`} gives</p>
				<div class="jac-eq"><small>${tex`Q \circ F`}, ten terms, degree 8 (computed in figure 3)</small>${texBlock`\begin{aligned} Q(F(x, y, z)) = {}& -9x^4y^2z^2 - 54x^3y^3z - 18x^3yz^2 - 81x^2y^4 - 72x^2y^2z - 9x^2z^2 \\ & - 54xy^3 + 6xyz + 63y^2 + 16z \end{aligned}`}</div>
				<p>Points of source space where this is negative have two partners with the same image; where it is positive they have none, apart from a lower-dimensional exceptional set. ${tex`F`} stacks the region ${tex`\{Q\circ F < 0\}`} three times over ${tex`\{Q < 0\}`}, and lays the rest once over ${tex`\{Q > 0\}`}, doubling all volumes as it goes.</p>
			</section>

			<section id="fibres">
				<h2><small>6</small>The fibres: a cubic</h2>
				<p class="lead">To find every point that ${tex`F`} sends to ${tex`(a, b, c)`}, solve one cubic equation.</p>
				<p>Eliminating ${tex`y`} and ${tex`z`} from ${tex`F(x, y, z) = (a, b, c)`} leaves an equation for ${tex`x`} alone. We computed it for this page with a Gröbner basis; the button <b>Fibre cubic</b> in figure 3 checks the result by substituting ${tex`F`} into it and getting the zero polynomial:</p>
				<div class="jac-eq"><small>The ${tex`x`}-coordinates of the preimages of ${tex`(a, b, c)`}</small>${texBlock`Q\,x^3 + (4 - 3bc)\,x - 2c = 0, \qquad Q = 27a^2c^2 - 18abc + 16a + b^3c - b^2`}</div>
				<p>Given a root ${tex`x \neq 0`}, the other two coordinates follow by rational formulas, ${tex`z`} from the third component of ${tex`F`}:</p>
				<div class="jac-eq">${texBlock`\begin{aligned} y &= -\frac{81a^2c^2x^2 - 54abcx^2 - 18acx + 48ax^2 + 3b^3cx^2 - 3b^2x^2 - 3bc + 2bx}{2(3bcx + 3c - 4x)} \\[4pt] z &= \frac{2x - 3x^2y - c}{x^3} \end{aligned}`}</div>
				<p>(If ${tex`x = 0`} then ${tex`c = 0`}, and the preimage is ${tex`(0, b, a - 4b^2)`}, since ${tex`F(0, y, z) = (z + 4y^2, y, 0)`}.) A cubic has three complex roots, so a generic point of ${tex`\C^3`} has exactly <b>three preimages</b>. ${tex`F`} is not a bijection with a few bad points; it is three-to-one almost everywhere.</p>
				<p>Over the reals the discriminant decides how many roots, and so how many preimages, are real. For a cubic ${tex`qx^3 + px + r`} it is ${tex`-4qp^3 - 27q^2r^2`}, and here it factors:</p>
				<div class="jac-eq">${texBlock`\text{discriminant} = -4\cdot(27ac^2 - 9bc + 8)^2\cdot Q`}</div>
				<p>The square is never negative, so the sign is that of ${tex`-Q`}: where <b>${tex`Q < 0`}</b> there are three real preimages, where <b>${tex`Q > 0`}</b> only one. The squared factor vanishes on the surface ${tex`27ac^2 - 9bc + 8 = 0`}, and there the cubic has a double root, but nothing happens to the preimages: two of them simply share an ${tex`x`}-coordinate, while their ${tex`y`} and ${tex`z`} differ. They cannot collide. Two preimages merging would be a fold, and folds need ${tex`\det J = 0`}. The only place where the real count changes is ${tex`Q = 0`}.</p>
				<div id="fig-count"></div>
				<p>At ${tex`c = 0`} the picture is simple: ${tex`Q = 16a - b^2`}, so the points with three real preimages are those with ${tex`a < b^2/16`}, and ${tex`(-\tfrac14, 0, 0)`} is well inside.</p>
			</section>

			<section id="escape">
				<h2><small>7</small>Where preimages escape</h2>
				<p class="lead">The count drops from three to one without any preimages meeting. They leave through infinity.</p>
				<p>On ${tex`Q = 0`} the leading coefficient of the cubic vanishes. As a target point approaches the surface (away from the points where ${tex`4 - 3bc`} vanishes as well), one root of the cubic stays near the root ${tex`2c/(4 - 3bc)`} of the linear equation that remains, and the other two grow without bound. Roots are ${tex`x`}-coordinates of preimages, so two preimages run off to infinity, over the real or the complex numbers. This is what a counterexample must do. A Keller map under which preimages of bounded sets stay bounded (a proper map) is a covering map of ${tex`\C^n`}, and ${tex`\C^n`}, being simply connected, has no non-trivial coverings, so such a map is injective.</p>
				<p>Along the ${tex`a`}-axis it is all explicit. The cubic for ${tex`(a, 0, 0)`} is ${tex`16a\cdot x^3 + 4x = 0`}, with roots 0 and ${tex`\pm 1/(2\sqrt{-a})`}, and the preimages are</p>
				<div class="jac-eq">${texBlock`(0, 0, a) \qquad\text{and, for } a < 0, \qquad \Big({\pm\frac{1}{2\sqrt{-a}}}, \mp 3\sqrt{-a}, -26a\Big)`}</div>
				<p>As ${tex`a`} rises to 0 the outer two recede like ${tex`1/(2\sqrt{|a|})`}; for ${tex`a > 0`} only ${tex`(0, 0, a)`} is left. The surface ${tex`Q = 0`} passes through the origin, and nowhere comes closer to ${tex`(-\tfrac14, 0, 0)`} than the origin does.</p>
				<div id="fig-fibres"></div>
				<p>The surface has two sheets. Solving ${tex`Q = 0`} for ${tex`a`}, with ${tex`w = bc`}, gives ${tex`a = \big(18w - 16 \pm 2(4 - 3w)^{3/2}\big)/(54c^2)`}, real for ${tex`w \leq 4/3`}. Where the sheets meet, at ${tex`w = 4/3`}, the linear coefficient ${tex`4 - 3bc`} vanishes too and the cubic collapses to ${tex`-2c = 0`}, which has no solution at all. So ${tex`F`} misses the whole curve</p>
				<div class="jac-eq">${texBlock`\Big(\frac{4}{27c^2}, \frac{4}{3c}, c\Big),\quad c \neq 0 \qquad \text{for example } (\tfrac13, 2, \tfrac23) \text{ and } (\tfrac{4}{27}, \tfrac43, 1)`}</div>
				<p>over the complex numbers as well as the real ones: the cubic must vanish at every preimage, and at these points it reads ${tex`-2c = 0`}. ${tex`F`} is not surjective. A path through such a point sees its last real preimage leave through infinity and come back.</p>
			</section>

			<section id="history">
				<h2><small>8</small>History and what remains</h2>
				<p>Ott-Heinrich Keller asked the question in 1939. It attracted many proofs that turned out to be wrong, published and unpublished, and much partial progress. Some landmarks:</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Scope</th></tr>
					<tr><td>1939</td><td>Keller asks whether polynomial maps with constant non-zero Jacobian determinant are invertible</td><td class="bound">all ${tex`n`}</td></tr>
					<tr><td>1962</td><td>Białynicki-Birula and Rosenlicht: an injective polynomial map ${tex`\C^n \to \C^n`} is bijective with a polynomial inverse, so only injectivity matters</td><td class="bound">all ${tex`n`}</td></tr>
					<tr><td>1980</td><td>Wang: true for maps of degree at most 2</td><td class="bound">all ${tex`n`}</td></tr>
					<tr><td>1982</td><td>Bass, Connell and Wright: a survey, and a reduction: it suffices to treat maps ${tex`x + H(x)`} with ${tex`H`} homogeneous of degree 3, at the price of raising the dimension</td><td class="bound">all ${tex`n`}</td></tr>
					<tr><td>1983</td><td>Moh: true in the plane for degree at most 100</td><td class="bound">${tex`n = 2`}</td></tr>
					<tr><td>1994</td><td>Pinchuk: a polynomial map ${tex`\R^2 \to \R^2`} with ${tex`\det J > 0`} everywhere (not constant) that is not injective; the "strong real Jacobian conjecture" is false</td><td class="bound">${tex`\R^2`}, ${tex`n = 2`}</td></tr>
					<tr><td>1998</td><td>Smale lists the Jacobian conjecture among his problems for the 21st century</td><td class="bound">all ${tex`n`}</td></tr>
					<tr class="now"><td>2026</td><td>Alpöge (20 July): an explicit degree-7 Keller map of ${tex`\C^3`} that is not injective; formalized in Isabelle and Lean within days</td><td class="bound">false for ${tex`n \geq 3`}</td></tr>
				</table>
				<p>Pinchuk's example is the closest older relative, and the contrast is instructive. It showed that over the reals a determinant that is positive everywhere does not force injectivity; but that determinant is not constant, and a real polynomial with no real zeros can still have complex ones, so it said nothing about Keller's question. The 2026 map has real coefficients, a constant determinant and three real points with the same image, so it is a counterexample over ${tex`\R`} and over ${tex`\C`} at once.</p>
				<p>The step from dimension 3 to all higher dimensions is padding: ${tex`G(x, y, z, w_4, \dots, w_n) = (F(x, y, z), w_4, \dots, w_n)`} has ${tex`\det J_G = -2`} and is not injective. The conjecture is therefore false for every ${tex`n \geq 3`}. Through a known implication it reaches noncommutative algebra: the Dixmier conjecture for the Weyl algebra ${tex`A_n`}, that every endomorphism of ${tex`A_n`} is an automorphism, is known to imply the Jacobian conjecture in dimension ${tex`n`}, so by that implication it fails for ${tex`A_n`} with ${tex`n \geq 3`}.</p>
				<div class="columns">
					<div class="panel" style="--c: var(--red)">
						<h3>Settled</h3>
						<ul>
							<li>The Jacobian conjecture is false in every dimension ${tex`n \geq 3`}, over ${tex`\C`} and over ${tex`\R`}</li>
							<li>The failure is non-injectivity, as it had to be: here ${tex`F`} is three-to-one over a region, one-to-one over another, and misses a curve</li>
							<li>The counterexample is a finite, exact computation, machine-checked in Isabelle and Lean</li>
							<li>By the known implication, the Dixmier conjecture fails for ${tex`A_n`}, ${tex`n \geq 3`}</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--green)">
						<h3>Still open</h3>
						<ul>
							<li>Dimension 2: is every Keller map of the plane invertible? Nothing in the 3D example settles it</li>
							<li>How small a counterexample in dimension 3 can be, in degree or in number of terms</li>
							<li>The Dixmier conjecture for ${tex`A_1`} and ${tex`A_2`}: the implication above says nothing there</li>
						</ul>
					</div>
				</div>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources</h2>
				<ol class="sources">
					<li>A. Freitas Ramos, D. Barros Hulak, R. J. G. B. de Queiroz, ${a(AFP, 'Formal Verification of an Explicit Counterexample to the Jacobian Conjecture')}, Archive of Formal Proofs (Isabelle/HOL), 2026.</li>
					<li>${a(WIKI, 'Jacobian conjecture')}, Wikipedia: statement, history and partial results (including Wang 1980 and Moh 1983).</li>
					<li>${a(WIKI_AI, 'List of mathematical discoveries by artificial intelligence')}, Wikipedia.</li>
					<li>O.-H. Keller, Ganze Cremona-Transformationen, Monatsh. Math. Phys. 47 (1939).</li>
					<li>H. Bass, E. Connell, D. Wright, The Jacobian conjecture: reduction of degree and formal expansion of the inverse, Bull. Amer. Math. Soc. 7 (1982).</li>
					<li>A. Białynicki-Birula, M. Rosenlicht, Injective morphisms of real algebraic varieties, Proc. Amer. Math. Soc. 13 (1962).</li>
					<li>S. Pinchuk, A counterexample to the strong real Jacobian conjecture, Math. Z. 217 (1994).</li>
					<li>S. Smale, Mathematical problems for the next century, Math. Intelligencer 20 (1998).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">The figures compute what they show, in the browser. Figure 3 uses exact integer and rational arithmetic; the other figures use floating point, with preimages found by solving the cubic and refining with Newton's method. The family of triples (section 4), the fibre cubic and its discriminant (section 6), the formula for ${tex`Q \circ F`} (section 5) and the missing curve (section 7) were derived for this page and are checked symbolically in figure 3 or by the substitutions shown; they are not taken from the announcement. The nearest point of ${tex`Q = 0`} to ${tex`(-\tfrac14, 0, 0)`} was located numerically.</p>
			</section>
		</article>
	</div>
	${footHtml('jacobian')}`;

mountFigure('fig-exp', expFigure);
mountFigure('fig-keller', kellerFigure);
mountFigure('fig-exact', exactFigure);
mountFigure('fig-balls', ballsFigure);
mountFigure('fig-volume', volumeFigure);
mountFigure('fig-count', countFigure);
mountFigure('fig-fibres', fibresFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
