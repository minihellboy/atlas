import { findDemo, labHref } from '../../demos';
import { mountNav } from '../../nav';
import { kakeya as thumb } from '../../overview/thumbs/analysis';
import { tex, texBlock } from '../../tex';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { boundsFigure } from './figures/bounds';
import { cordobaFigure } from './figures/cordoba';
import { dvirFigure } from './figures/dvir';
import { ffBuilderFigure } from './figures/ffbuilder';
import { heisenbergFigure } from './figures/heisenberg';
import { perronFigure } from './figures/perron';
import { stickyFigure } from './figures/sticky';
import { tubes3Figure } from './figures/tubes3';
import { webFigure } from './figures/web';
import { dkssBound, dkssLimit, dvirBound, dvirConstruction, gf, planeMinimum } from './math';
import '../deep.css';
import './kakeya.css';

// Foundations deep dive: Kakeya sets. The needle problem and Besicovitch's
// sets of measure zero (exact Perron-tree areas); why dimension is the right
// measure of size (Córdoba's L² argument on real configurations); tubes in
// ℝ³ with the bush and hairbrush bounds; the finite field problem, its exact
// minima in the plane and Dvir's proof run in exact arithmetic; the
// Heisenberg set over F_{q²} that the polynomial method cannot rule out over
// ℂ; stickiness as a covering number; and the 2025 Wang–Zahl theorem.

const BASE = import.meta.env.BASE_URL;
mountNav('deep', 'kakeya');
const LAB = labHref(findDemo('kakeya')!);

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const URL = {
	wz25: 'https://arxiv.org/abs/2502.17655v1',
	wz22: 'https://arxiv.org/abs/2210.09581v2',
	wz24: 'https://arxiv.org/abs/2401.12337v2',
	kz: 'https://arxiv.org/abs/1704.07210v3',
	dvir: 'https://arxiv.org/abs/0803.2336v3',
	dkss: 'https://arxiv.org/abs/0901.2529v2',
	bm: 'https://arxiv.org/abs/0911.4370v1',
	tao: 'https://terrytao.wordpress.com/2014/05/07/stickiness-graininess-planiness-and-a-sum-product-approach-to-the-kakeya-problem/',
};

const SECTIONS: Sections = [
	['needle', 'Turning a needle'],
	['measure', 'Measure is the wrong question'],
	['space', 'Tubes in three dimensions'],
	['finite', 'The same question over a finite field'],
	['dvir', 'Dvir’s proof'],
	['heisenberg', 'What the polynomial method cannot see'],
	['sticky', 'Planiness, graininess, stickiness'],
	['wangzahl', 'How Wang and Zahl finished'],
	['bounds', 'Fifty-four years of bounds'],
	['feeds', 'What Kakeya feeds'],
	['sources', 'Sources and checks'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow">Foundations · Analysis · Deep dive</p>
			<h1>Kakeya sets, from finite fields to three dimensions</h1>
			<p class="dek">A set that contains a unit segment pointing in every direction can have zero volume. It cannot, it turns out, be small in any finer sense: in three dimensions its dimension is still 3. Over a finite field the analogous statement has a one-page proof by polynomials. In real three-dimensional space it took until 2025. This page computes the constructions, runs the finite-field proof on actual sets, builds the object that stops the same proof from working over the complex numbers, and follows the multiscale argument by which Hong Wang and Joshua Zahl settled the three-dimensional case.</p>
			<dl class="facts">
				<dt>Kakeya set</dt><dd>a compact ${tex`K \subset \R^n`} containing a unit line segment in every direction; over a finite field, ${tex`K \subset \F_q^n`} containing a whole line in every direction</dd>
				<dt>Measure</dt><dd>can be zero in every dimension ${tex`n \ge 2`} (Besicovitch, 1919 and 1928)</dd>
				<dt>Dimension</dt><dd>${tex`n`} in the plane (Davies, 1971) and in ${tex`\R^3`}, Minkowski and Hausdorff (Wang–Zahl, 2025); open for ${tex`n \ge 4`} apart from the 2026 claims</dd>
				<dt>Finite fields</dt><dd>${tex`|K| \ge \binom{q+n-1}{n} \ge q^n/n!`} (Dvir, 2008, with Alon and Tao); ${tex`|K| \ge q^n/(2-1/q)^n`} (Dvir, Kopparty, Saraf, Sudan, 2009)</dd>
				<dt>Status</dt><dd>${ladderHtml(undefined)} Classical mathematics and the 2025 theorem it leads to; every number below is computed in the page or in <code>npm run test:kakeya</code></dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="needle">
				<h2><small>1</small>Turning a needle</h2>
				<p class="lead">In 1917 Sōichi Kakeya asked for the plane region of least area in which a needle of length 1 can be turned round, end for end.</p>
				<p>A disc of diameter 1 works, with area ${tex`\pi/4`}. Among convex regions the best is the equilateral triangle of height 1, with area ${tex`1/\sqrt3 \approx 0.577`} (Pál, 1921). Without convexity Kakeya suggested the deltoid, area ${tex`\pi/8 \approx 0.393`}, inside which the needle slides with both ends on the curve. The ${ext(LAB, 'lab’s Kakeya demo')} animates all three. The answer, found by Besicovitch, is that there is no minimum: for every ${tex`\eps > 0`} there is a region of area less than ${tex`\eps`} in which the needle can be turned.</p>
				<p>The construction has two parts. The first is a set of small area containing a unit segment in every direction; this is where the work is. Start from the equilateral triangle of height 1. Every segment from its apex to its base has length at least 1, so it holds a unit segment in every direction within ${tex`60°`} of the vertical. Cut it from the apex into two halves and slide one half over the other. Translation does not change which directions a triangle holds, so the union still has all of them. If the right half moves left by ${tex`(1 - \alpha)`} times the base, the two halves cover a copy of the triangle shrunk by ${tex`\alpha`}, plus two thin slivers sticking out, each of area ${tex`(1-\alpha)^2|T|`}. So the area drops from ${tex`|T|`} to ${tex`(\alpha^2 + 2(1-\alpha)^2)|T|`}. Repeat on each half, and on each quarter, ${tex`k`} times. The result is a <b>Perron tree</b>, the form of Besicovitch's construction that Perron simplified in 1928.</p>
				<div id="fig-perron"></div>
				<p>The figure computes the area of the union exactly rather than estimating it. The bound from the halving lemma, ${tex`\alpha^{2k} + 2(1-\alpha)^2 \sum_{j \le k} \alpha^{2(j-1)} \le \alpha^{2k} + 2(1-\alpha)/(1+\alpha)`}, tends to 0 if ${tex`\alpha \to 1`} slowly as ${tex`k`} grows, and the exact areas fall below it at every depth. They fall slowly: about a fifth of the triangle is left after nine halvings. Section 2 shows that this slowness is forced.</p>
				<p>The second part moves the needle from one thin triangle to the next. Two consecutive triangles hold parallel positions of the needle on different lines. Pál's trick joins them at a cost of any ${tex`\eps > 0`} in area: slide the needle a long way along its line, turn it through a tiny angle ${tex`\eps`} towards the other line (sweeping a sector of area ${tex`\eps/2`}), slide along the new line until it meets the target line, turn back and slide home. Sliding along a line costs no area, only distance, so ${tex`3\cdot 2^k`} joins add at most ${tex`3 \cdot 2^k\eps`}, as small as we like. The region is no longer small in diameter, but its area is tiny.</p>
			</section>

			<section id="measure">
				<h2><small>2</small>Measure is the wrong question</h2>
				<p class="lead">Push the construction to the limit and the area goes to zero: there are compact sets of measure zero containing a unit segment in every direction.</p>
				<p>This is Besicovitch's theorem, found in 1919 while he was working on a question about Riemann integrability and published in its better-known form in 1928. Such sets are now called <b>Kakeya sets</b> or <b>Besicovitch sets</b>. They exist in every dimension ${tex`n \ge 2`}: the product of a planar one with a cube ${tex`[0,1]^{n-2}`} contains a unit segment in every direction and has measure zero. Bishop and Peres give an explicit planar one whose ${tex`\delta`}-neighbourhood has area ${tex`O(1/\log(1/\delta))`} (Lemma 9.1.2 of their book).</p>
				<p>Measure zero says little about size: a line segment has area zero, and so does any set of Hausdorff dimension 1.99. The question that survives is how small a Kakeya set can be at fine scales. Two ways of measuring this:</p>
				<ul>
					<li><b>Minkowski dimension.</b> Thicken ${tex`K`} to its ${tex`\delta`}-neighbourhood ${tex`K_\delta`}. If ${tex`|K_\delta| \approx \delta^{n-d}`} as ${tex`\delta \to 0`}, then ${tex`K`} has dimension ${tex`d`}. A set of positive measure has ${tex`d = n`}, and so does a Kakeya set whose neighbourhoods shrink only like ${tex`1/\log(1/\delta)`}.</li>
					<li><b>Hausdorff dimension.</b> Cover ${tex`K`} by balls of radii ${tex`r_i`}, allowed to differ, and ask for which ${tex`d`} the sums ${tex`\sum r_i^d`} can be made arbitrarily small. It is never larger than the Minkowski dimension, and lower bounds for it are harder.</li>
				</ul>
				<p>The <b>Kakeya conjecture</b> says that every Kakeya set in ${tex`\R^n`} has dimension ${tex`n`} in both senses. At scale ${tex`\delta`} it is a statement about tubes. A Kakeya set contains about ${tex`\delta^{1-n}`} unit segments pointing in ${tex`\delta`}-separated directions; thicken each to a tube ${tex`T`} of radius ${tex`\delta`}, so that ${tex`\sum |T| \approx 1`}. The conjecture says these tubes cannot overlap much more than if they were disjoint: their union has volume at least ${tex`c_\eps\delta^\eps`} for every ${tex`\eps > 0`}.</p>
				<p>In the plane this is a short computation. Two strips of width ${tex`\delta`} crossing at angle ${tex`\theta`} meet in a rhombus of area ${tex`\delta^2/\sin\theta`}. With ${tex`N \approx 1/\delta`} tubes at angles ${tex`\pi/N`} apart, the tubes at angle about ${tex`k\pi/N`} from a given one contribute about ${tex`\delta^2 \cdot N/k`} each, and summing over ${tex`k`} gives a logarithm. By the Cauchy–Schwarz inequality,</p>
				${texBlock`\Big|\bigcup T\Big| \;\ge\; \frac{\big(\sum |T|\big)^2}{\int \big(\sum 1_T\big)^2} \;=\; \frac{\big(\sum|T|\big)^2}{\sum |T| + \sum_{T \ne T'} |T \cap T'|} \;\gtrsim\; \frac{1}{\log(1/\delta)}.`}
				<p>This is Córdoba's argument (1977), in the form of Theorem 9.1.3 of Bishop and Peres. It gives Minkowski dimension 2 for every planar Kakeya set; Davies had proved Hausdorff dimension 2 in 1971 by a different argument. The figure runs it on actual tubes: it clips every pair of rectangles exactly, sums the overlaps and compares the bound with the area of the union.</p>
				<div id="fig-cordoba"></div>
				<p>The figure shows the two ingredients and their limits. Every overlap lies under the curve ${tex`1/\sin\theta`}, whatever the arrangement; that is geometry. The bound is within a factor of about 2 of the truth for the Perron arrangement and far from it for the bush, whose union is a disc of fixed area: Cauchy–Schwarz loses when the multiplicity is concentrated at one point. The logarithm is real. Besicovitch's sets show that the area of a planar Kakeya set's ${tex`\delta`}-neighbourhood can tend to zero at rate ${tex`1/\log(1/\delta)`}, so no bound of the form ${tex`|\bigcup T| \ge c`} holds; only bounds that lose ${tex`\delta^\eps`} or a logarithm can be true.</p>
			</section>

			<section id="space">
				<h2><small>3</small>Tubes in three dimensions</h2>
				<p class="lead">In ${tex`\R^3`} the same counting gives only dimension 2, and every step beyond it has needed geometry rather than counting.</p>
				<p>Repeat the count in ${tex`\R^3`}: ${tex`N \approx \delta^{-2}`} tubes, each of volume ${tex`\delta^2`}. Two tubes at angle ${tex`\theta`} that meet share about ${tex`\delta^3/\theta`}. If every pair met, the ${tex`\approx (\theta/\delta)^2`} tubes at angle about ${tex`\theta`} from a given one would contribute ${tex`\delta\theta`} in total, so ${tex`\int(\sum 1_T)^2 \lesssim \delta^{-1}`} and Cauchy–Schwarz gives only ${tex`|\bigcup T| \gtrsim \delta`}: dimension 2. The same number comes from the <b>bush argument</b>. Suppose a typical point of the union lies in ${tex`\mu`} tubes, so that ${tex`|\bigcup T| \approx \sum|T|/\mu = 1/\mu`}. The ${tex`\mu`} tubes through one such point point in different directions, so away from the point they are nearly disjoint, and their union alone has volume about ${tex`\mu\delta^2`}. One of ${tex`1/\mu`} and ${tex`\mu\delta^2`} is at least ${tex`\delta`}. In ${tex`\R^n`} the bush gives dimension ${tex`(n+1)/2`}.</p>
				<p>Bourgain raised the bound in ${tex`\R^3`} to ${tex`7/3`} in 1991. Wolff's <b>hairbrush</b> (1995) reached ${tex`(n+2)/2`}, so ${tex`5/2`} in ${tex`\R^3`}. Instead of the tubes through a point, take the tubes that meet one fixed tube, the stem. Each of them lies in one of the planes containing the stem, like the bristles of a brush, and inside each plane the planar argument applies. The bristles in different planes overlap little away from the stem. The cost is that Wolff needs a non-concentration hypothesis: not too many tubes may lie in a thin slab around one plane. Tubes in ${tex`\delta`}-separated directions satisfy it automatically. In the form Wang and Zahl use, at most ${tex`100ab\delta^{-2}`} tubes inside any ${tex`a \times b \times 2`} prism, a close variant of Wolff's condition, it is called the <b>Wolff axioms</b>. In Wang and Zahl's normalisation the hairbrush gives ${tex`|\bigcup T| \gtrsim \delta^{1/2+\eps}`} for ${tex`\delta^{-2}`} such tubes.</p>
				<div id="fig-tubes3"></div>
				<p>None of these configurations comes close to the bounds. The bush is a solid double cone, of fixed volume however many tubes it has; its multiplicity at the centre is the number of tubes, and it does not matter. The product of two Perron trees is a genuine Kakeya set for its patch of directions, and its volume shrinks as ${tex`\delta`} does, but slowly: on the log–log plot its slope stays far below that of any guide (in theory it decays like a power of ${tex`1/\log(1/\delta)`}). Small examples do not reveal whether a better construction exists. The question was whether a counterexample could be built at all, from tubes arranged in some way nobody had yet thought of. Sections 6 and 7 describe the candidates, and Section 8 how Wang and Zahl ruled them out.</p>
			</section>

			<section id="finite">
				<h2><small>4</small>The same question over a finite field</h2>
				<p class="lead">In 1999 Thomas Wolff proposed a model problem without any analysis in it: replace ${tex`\R^n`} by ${tex`\F_q^n`}, the vector space over a field with ${tex`q`} elements.</p>
				<p>A line in ${tex`\F_q^n`} is a set ${tex`\{a + tb : t \in \F_q\}`} with ${tex`b \ne 0`}; it has exactly ${tex`q`} points, and its direction is ${tex`b`} up to a nonzero multiple, so there are ${tex`(q^n - 1)/(q-1)`} directions. A <b>Kakeya set</b> contains a whole line in every direction. Points replace balls of radius ${tex`\delta`}, ${tex`1/q`} plays the role of ${tex`\delta`}, and the analogue of the conjecture asks whether ${tex`|K| \ge c_n q^n`} with ${tex`c_n`} independent of ${tex`q`}. There is no scale between the point and the whole space, and nothing like a logarithm can appear.</p>
				<p>In the plane there are ${tex`q + 1`} directions and two lines meet in at most one point, so the first ${tex`j`} lines chosen cover at least ${tex`q + (q - 1) + \dots + (q - j + 1)`} points, and ${tex`|K| \ge q(q+1)/2`}. Faber made this exact (2006): if ${tex`m_A`} of the chosen lines pass through the point ${tex`A`}, then</p>
				${texBlock`|K| \;=\; \frac{q(q+1)}{2} + \sigma(K), \qquad \sigma(K) = \sum_{A \in K} \binom{m_A - 1}{2},`}
				<p>so the excess comes only from points on three or more lines. For even ${tex`q`} the excess can be zero: the ${tex`q + 1`} lines ${tex`y = mx + m^2`} and ${tex`x = 0`} have no three through a point (a dual hyperoval). For odd ${tex`q`} it cannot, and Faber conjectured the smallest excess ${tex`(q-1)/2`}, attained by the tangent lines ${tex`y = 2ax - a^2`} to the parabola ${tex`y = x^2`} together with one vertical line. Blokhuis and Mazzocca proved it, and showed that every set attaining the minimum arises from a conic in this way:</p>
				${texBlock`\min |K| = \frac{q(q+1)}{2} + \frac{q-1}{2} \quad (q \text{ odd}), \qquad \min |K| = \frac{q(q+1)}{2} \quad (q \text{ even}).`}
				<div id="fig-builder"></div>
				<p>The search confirms the minimum for every ${tex`q \le 9`} by brute force, which is an independent check of a small part of the theorem. In higher dimensions nothing so precise is known. Wolff proved ${tex`|K| \gtrsim q^{(n+2)/2}`}, the exponent of his hairbrush bound. By 2008 the best exponent for large ${tex`n`} was about ${tex`4n/7`}, obtained with additive combinatorics (Rogers; Mockenhaupt and Tao, building on Katz and Tao).</p>
			</section>

			<section id="dvir">
				<h2><small>5</small>Dvir’s proof</h2>
				<p class="lead">In March 2008 Zeev Dvir posted a proof that ${tex`|K| \ge c_n q^n`}. With an improvement by Alon and Tao it is a few lines long.</p>
				<p>There are ${tex`\binom{q+n-1}{n}`} monomials of degree at most ${tex`q - 1`} in ${tex`n`} variables. Suppose ${tex`K`} is a Kakeya set with fewer points than that.</p>
				<ol>
					<li><b>Interpolate.</b> Asking a polynomial ${tex`P`} of degree at most ${tex`q - 1`} to vanish at each point of ${tex`K`} is one linear equation per point in the coefficients of ${tex`P`}. There are more unknowns than equations, so a nonzero ${tex`P`} exists. Let ${tex`d`} be its degree and ${tex`P_d`} its top-degree part, a nonzero homogeneous polynomial of degree ${tex`d \le q - 1`}.</li>
					<li><b>Restrict to lines.</b> For a direction ${tex`b`}, ${tex`K`} contains a line ${tex`a + tb`}. Then ${tex`t \mapsto P(a + tb)`} is a polynomial in one variable of degree at most ${tex`q - 1`} that vanishes at all ${tex`q`} elements of ${tex`\F_q`}, so it is identically zero. Its coefficient of ${tex`t^d`} is ${tex`P_d(b)`}. So ${tex`P_d(b) = 0`} for every ${tex`b`}.</li>
					<li><b>Count zeros.</b> A nonzero polynomial of degree less than ${tex`q`} in each variable cannot vanish on all of ${tex`\F_q^n`}. Contradiction.</li>
				</ol>
				${texBlock`|K| \;\ge\; \binom{q+n-1}{n} \;\ge\; \frac{q^n}{n!}.`}
				<p>(The arXiv text states the bound as ${tex`\binom{q+n-2}{n}`}; the same argument run with all polynomials of degree at most ${tex`q - 1`} gives the slightly larger binomial used here.) The figure runs the argument on a set you can edit. For a Kakeya set the evaluation matrix always has full column rank: no polynomial of degree below ${tex`q`} vanishes on it. Remove points until there are fewer than ${tex`\binom{q+1}{2}`}, and the kernel becomes nonzero; then the top-degree part of the polynomial it produces vanishes on every direction that still has a whole line, and the directions it does not vanish on are exactly the ones whose lines were broken.</p>
				<div id="fig-dvir"></div>
				<p>In the plane Dvir's bound ${tex`q(q+1)/2`} is exactly the true minimum for even ${tex`q`}, and off by ${tex`(q-1)/2`} for odd ${tex`q`}. In high dimensions its constant ${tex`1/n!`} is far from the truth. Dvir, Kopparty, Saraf and Sudan (2009) asked ${tex`P`} to vanish to high order ${tex`m`} at each point of ${tex`K`}. Each point then costs ${tex`\binom{m+n-1}{n}`} equations, so ${tex`P`} needs higher degree, but step 2 now shows that ${tex`P_d`} vanishes to order ${tex`\ell`} at every point of ${tex`\F_q^n`}, and a polynomial of degree ${tex`d < \ell q`} cannot do that. With ${tex`m = 2\ell - \ell/q`} and ${tex`d = \ell q - 1`}, letting ${tex`\ell \to \infty`},</p>
				${texBlock`|K| \;\ge\; \frac{\binom{d+n}{n}}{\binom{m+n-1}{n}} \;\longrightarrow\; \frac{q^n}{(2 - 1/q)^n}.`}
				<p>Dvir's own construction, the tangent-line idea run in every coordinate, has ${tex`q^n/2^{n-1} + O(q^{n-1})`} points, so the multiplicity bound is within a factor of about 2 of the truth for every ${tex`n`}.</p>
				<div class="kk-table" id="tbl-bounds"></div>
				<p>Dvir's argument started what is now called the polynomial method in combinatorics; Guth and Katz's solution of the Erdős distinct distances problem, which introduced polynomial partitioning, belongs to the same line. It does not, however, prove the Kakeya conjecture in ${tex`\R^n`}.</p>
			</section>

			<section id="heisenberg">
				<h2><small>6</small>What the polynomial method cannot see</h2>
				<p class="lead">Two steps of Dvir's proof have no counterpart for tubes in ${tex`\R^n`}, and a third difficulty is an actual object.</p>
				<p>First, the zero set of a nonzero real polynomial has measure zero, so no polynomial vanishes on a union of tubes; one can only ask it to vanish on sample points near the lines. Second, step 2 needs a polynomial that vanishes at ${tex`q`} points of a line, more than its degree, so that it vanishes on the whole line; near a tube one only has points close to the line, and vanishing there forces nothing on the line itself. Polynomial techniques in ${tex`\R^3`} have instead produced structural information about hypothetical small Kakeya sets, such as Guth's graininess (Section 7), rather than the bound itself.</p>
				<p>The third difficulty is the <b>Heisenberg group</b>. In ${tex`\C^3`},</p>
				${texBlock`\mathbb{H} = \{(x, y, z) \in \C^3 : \operatorname{Im} z = \operatorname{Im}(x\bar y)\}`}
				<p>is a real hypersurface, of real dimension 5, and it contains the complex lines ${tex`L_{a,b,w} = \{(s,\, w + as,\, s\bar w + b) : s \in \C\}`} for all real ${tex`a, b`} and complex ${tex`w`}. Katz and Zahl describe it as an "almost counter-example" to the Kakeya conjecture. Its ${tex`\delta`}-neighbourhood in the unit ball contains about ${tex`\delta^{-4}`} complex unit segments, which is as many as a complex Kakeya set needs, and at most ${tex`\delta^{-2}`} of them lie near any one complex plane, which is the natural analogue of the Wolff axioms. Measured in complex dimensions it has dimension ${tex`5/2`}, exactly Wolff's bound. Two things separate it from a real Kakeya set, and an argument that goes beyond ${tex`5/2`} has to use one of them:</p>
				<ul>
					<li><b>Directions.</b> Its lines point in a ${tex`3/2`}-dimensional family of directions, with a ${tex`1/2`}-dimensional family of parallel lines in each, rather than one line in each of a 2-dimensional family. Katz, Łaba and Tao used distinct directions to pass ${tex`5/2`} for Minkowski dimension in 2000.</li>
					<li><b>The field.</b> The definition uses complex conjugation, which exists because ${tex`\C`} contains the half-dimensional subfield ${tex`\R`}. The real numbers have no subfield of half their dimension. Quantitative forms of this fact, Bourgain's discretized sum-product theorem and the projection theorems descended from it, are how Katz–Zahl (2019) and Wang–Zahl distinguish ${tex`\R^3`} from ${tex`\C^3`}.</li>
				</ul>
				<p>The finite-field version is exact and small enough to enumerate. Over ${tex`\F_{q^2}`} the map ${tex`u \mapsto \bar u = u^q`} plays the part of complex conjugation and fixes the subfield ${tex`\F_q`}, which has half the dimension. Put ${tex`Q = q^2`}.</p>
				<div id="fig-heisenberg"></div>
				<p>The figure finds ${tex`q^5 = Q^{5/2}`} points, ${tex`q^4 + q^3`} lines (more than the ${tex`Q^2 + Q + 1`} directions of ${tex`\F_Q^3`}), exactly ${tex`q + 1`} lines through each point, all in one plane, and no plane containing more than ${tex`q + 1`} of the lines. It is a set of size ${tex`Q^{5/2}`} with as many lines as a Kakeya set, spread out as the Wolff axioms require. What it lacks is directions: only ${tex`q^3 + q^2`} of them are used, and they all lie on the zero set of the form ${tex`d_1 d_2^q - d_1^q d_2`} of degree ${tex`q + 1 = \sqrt Q + 1`}. That is why Dvir's argument has no quarrel with it. Step 2 would only show that ${tex`P_d`} vanishes on the directions used, and a polynomial of degree ${tex`\sqrt Q + 1`} already does. Any proof of a statement like Wang and Zahl's Theorem 1.2, which assumes only the Wolff axioms and not distinct directions, must therefore use something about ${tex`\R`} that fails for ${tex`\F_{q^2}`} and ${tex`\C`}.</p>
			</section>

			<section id="sticky">
				<h2><small>7</small>Planiness, graininess, stickiness</h2>
				<p class="lead">Katz, Łaba and Tao studied what a Kakeya set in ${tex`\R^3`} of dimension near ${tex`5/2`} would have to look like, and found three structural properties.</p>
				<ul>
					<li><b>Planiness:</b> the tubes through a typical point lie close to a single plane. The Bennett–Carbery–Tao multilinear Kakeya theorem (2006) implies that every hypothetical counterexample in ${tex`\R^3`} is plany.</li>
					<li><b>Graininess:</b> near a point, the union looks like a stack of thin flat slabs, "grains" of dimensions ${tex`\delta \times c \times c`}, and the plane changes in a controlled way as the point moves. Guth proved in 2014, by polynomial degree reduction, that every hypothetical counterexample in ${tex`\R^3`} is grainy.</li>
					<li><b>Stickiness:</b> tubes with nearby directions are nearby. At each scale ${tex`\rho`} between ${tex`\delta`} and 1, the ${tex`\delta^{-2}`} tubes are organised into about ${tex`\rho^{-2}`} tubes of radius ${tex`\rho`}, each containing about ${tex`(\rho/\delta)^2`} of them.</li>
				</ul>
				<p>The Heisenberg set has all three properties: Figure 6 found its lines through each point coplanar. Wang and Zahl's 2022 definition of a sticky Kakeya set is clean. Measure the distance between two lines by the distance between their directions plus the distance between their positions. The directions alone form a 2-dimensional family, so the set of lines used by a Kakeya set in ${tex`\R^3`} has packing dimension at least 2; the set is <b>sticky</b> when it is exactly 2. At scale ${tex`\rho`} this is a covering number, which the figure computes.</p>
				<div id="fig-sticky"></div>
				<p>The bush and both Perron arrangements are sticky: their counts grow like ${tex`\rho^{-1}`} in the plane and ${tex`\rho^{-2}`} in space, so at every scale the thin tubes fill the fat ones. Random positions are not, and neither is the hairbrush, whose positions along the stem are free; their ${tex`\rho`}-tubes are many and sparsely filled. Figure 1 of the 2025 paper draws the two cases. Katz, Łaba and Tao had shown that a Kakeya set of upper Minkowski dimension exactly ${tex`5/2`} must be sticky at every scale. In 2014 Tao described a programme, developed with Katz: show that a counterexample must be plany, grainy and sticky; turn those properties into multiscale structure; and rule that structure out with discretized sum-product theory. Planiness and graininess were proved. Stickiness was the problem. Katz and Zahl's 2019 paper had to deal with a non-sticky "almost counterexample" built from lines in ${tex`\mathrm{SL}_2`}, which looks like a Kakeya set of Hausdorff dimension ${tex`5/2`} but Minkowski dimension 3.</p>
				<p>In 2022 Wang and Zahl proved that every sticky Kakeya set in ${tex`\R^3`} has Hausdorff dimension 3. Their outline: a hypothetical extremal sticky set is roughly self-similar across scales; it is plany, and after rescaling each horizontal slice is a union of parallel rectangles whose slope ${tex`f(z)`} depends on the height. A projection theorem that generalises Bourgain's discretized sum-product theorem, the step where ${tex`\R^3`} is told apart from the Heisenberg group, forces ${tex`f`} to be ${tex`C^2`}. A curved maximal estimate, a variant of Wolff's circular maximal bound proved by Pramanik, Yang and Zahl, then rules the set out. In 2024 they showed that a Kakeya set of Assouad dimension below 3 would produce another one with a sticky-like multiscale self-similarity, which a generalised sticky theorem rules out; so every Kakeya set in ${tex`\R^3`} has Assouad dimension 3. That still left Minkowski and Hausdorff dimension, which can be smaller.</p>
			</section>

			<section id="wangzahl">
				<h2><small>8</small>How Wang and Zahl finished</h2>
				<p class="lead">The 2025 paper, 127 pages, proves a volume bound for unions of tubes under non-clustering hypotheses alone, by an induction on scales that pushes every arrangement towards the sticky case.</p>
				<div class="aside"><b>Theorem 1.2 (Wang–Zahl).</b> For all ${tex`\eps > 0`} there is ${tex`K`} such that for all small ${tex`\delta > 0`}: if ${tex`\mathbb T`} is a set of ${tex`\delta`}-tubes in the unit ball of ${tex`\R^3`} and every ${tex`a \times b \times 2`} prism contains at most ${tex`100ab\delta^{-2}`} of them, and ${tex`Y(T) \subset T`} with ${tex`|Y(T)| \ge \lambda|T|`}, then ${tex`\big|\bigcup_T Y(T)\big| \ge \delta^\eps\lambda^K\sum_T|T|`}. Consequently every Kakeya set in ${tex`\R^3`} has Minkowski and Hausdorff dimension 3 (Theorem 1.1).</div>
				<p>The hypothesis holds when the tubes point in ${tex`\delta`}-separated directions, but it is much weaker: it allows parallel tubes, as long as they do not cluster. The Kakeya maximal conjecture would be the same statement with ${tex`K = 3`}. Wang and Zahl say plainly that they do not prove it; the shading ${tex`Y(T)`} and the power of ${tex`\lambda`} are what the Hausdorff dimension needs. The outline below follows the paper's Sections 1 and 2. The authors call their own sketch informal, and so is this one.</p>
				<p><b>Two kinds of non-clustering.</b> The <i>Katz–Tao convex Wolff axioms</i> bound how many tubes fit in any convex set ${tex`W`}: at most ${tex`C|W|/|T|`}. The <i>Frostman slab Wolff axioms</i> bound the fraction of tubes inside any slab around a plane: at most ${tex`C|W|`} times the total. A Kakeya arrangement satisfies both with ${tex`C \approx 1`}. The two constants, ${tex`m`} and ${tex`\ell`}, enter two families of statements: ${tex`D(\sigma, \omega)`}, a volume bound for tubes satisfying both axioms with small error, and ${tex`E(\sigma, \omega)`}, the same with explicit factors of ${tex`m`} and ${tex`\ell`}. Roughly, ${tex`D(\sigma,\omega)`} says the union has "dimension at least ${tex`3 - \sigma - \omega`}", and ${tex`D(0, 0)`} is the theorem.</p>
				${texBlock`D(\sigma, \omega):\qquad \Big|\bigcup_{T} Y(T)\Big| \;\ge\; \kappa\,\delta^{\omega+\eps}\,\big(\#\mathbb T\,|T|\big)\,\big(\#\mathbb T\,|T|^{1/2}\big)^{-\sigma}.`}
				<p><b>The induction.</b> Wolff's hairbrush argument gives ${tex`D(1/2, 0)`} (Proposition 1.8, Appendix B). Proposition 1.6 shows ${tex`E(\sigma,\omega)`} and ${tex`D(\sigma,\omega)`} are equivalent for ${tex`\sigma \le 2/3`}. Proposition 1.7 is the heart: ${tex`E(\sigma, \omega)`} implies ${tex`D(\sigma, \omega - g(\sigma,\omega))`} for a positive function ${tex`g`}. So any bound that holds can be improved a little; and since there are at most about ${tex`\delta^{-4}`} essentially distinct tubes, a gain in ${tex`\omega`} can be traded for a gain in ${tex`\sigma`}. For fixed ${tex`\omega > 0`}, the set of ${tex`\sigma \in [0, 2/3]`} for which ${tex`D(\sigma, \omega)`} holds is therefore open; it is also closed, and it contains ${tex`1/2`}, so it is all of ${tex`[0, 2/3]`}. Since ${tex`D(0, \omega)`} then holds for every ${tex`\omega > 0`}, closedness in ${tex`\omega`} gives ${tex`D(0,0)`} (Theorem 1.9).</p>
				<p><b>Why the improvement is possible.</b> Take an arrangement for which ${tex`D(\sigma,\omega)`} is nearly sharp, and suppose it is not sticky: at some scale ${tex`\rho`} the tubes sit inside many ${tex`\rho`}-tubes, each sparsely filled (Figure 7, right). The typical multiplicity factors as ${tex`\mu \sim \mu_{\text{fine}}\,\mu_{\text{coarse}}`}: tubes through a point inside one ${tex`\rho`}-tube, times ${tex`\rho`}-tubes through the point that actually carry thin tubes there. Earlier work used the cruder bound with the full multiplicity of the ${tex`\rho`}-tubes in the second factor; the paper calls the refined factorisation a key new ingredient. The induction hypothesis, applied inside each rescaled ${tex`\rho`}-tube, bounds ${tex`\mu_{\text{fine}}`}. For ${tex`\mu_{\text{coarse}}`} they use a variant of Guth's grains decomposition: inside each ${tex`\rho`}-tube the thin tubes fill flat prisms, which after undoing the rescaling have dimensions ${tex`\delta \times \rho c \times c`}. In the vignette the prisms are assumed to meet tangentially, so that the ones meeting at a point lie in a common box of dimensions about ${tex`\delta/\rho \times c \times c`}; rescaling that box to the unit cube turns each prism into something comparable to a ${tex`\rho`}-tube, and bounding ${tex`\mu_{\text{coarse}}`} becomes a tube problem again. A new structure theorem for "factoring" families of convex sets then splits the argument into three cases: in the first the induction hypothesis gives the needed bound directly; in the second the tubes cluster in fat convex sets, and Assertion E, a generalisation of Wolff's X-ray estimate, gives extra volume at an intermediate scale; in the third the grains are replaced by larger prisms and the argument is repeated. In the full proof three "moves" adjust the grains until they have all the properties needed; each move either makes the grains substantially longer or, keeping the length, substantially wider, and both are bounded by 1, so the process halts after boundedly many steps.</p>
				<p><b>The sticky endgame.</b> If no improvement is available at any scale, the arrangement must be sticky-like at every scale: there are closely spaced scales ${tex`\delta = \rho_N < \dots < \rho_0 = 1`} with covers by ${tex`\rho_i`}-tubes satisfying the Katz–Tao axioms. This is the setting of the generalised Sticky Kakeya Theorem from the 2024 paper, except that there may be fewer than ${tex`\delta^{-2}`} tubes. A Nikishin–Stein–Pisier factorisation fixes that: take about ${tex`\delta^{-2}/\#\mathbb T`} randomly rotated and translated copies of the arrangement. Volume is invariant under rigid motions, the sticky theorem applies to the enlarged family, and the conclusion ${tex`|\bigcup T| \gtrapprox \#\mathbb T|T|`} contradicts the sharpness of ${tex`D(\sigma, \omega)`} when ${tex`\sigma`} and ${tex`\omega`} are positive.</p>
				<table class="history kk-objects">
					<thead><tr><th>object (Wang–Zahl §1.5)</th><th>how many</th><th>dimensions</th><th>multiplicity to be shown</th></tr></thead>
					<tbody>
						<tr><td>the tubes ${tex`\mathbb T`}</td><td>${tex`\delta^{-2}`}</td><td>${tex`\delta \times \delta \times 1`}</td><td>${tex`\lessapprox \delta^{-\sigma-\omega+\alpha}`}</td></tr>
						<tr><td>tubes inside one ${tex`\rho`}-tube</td><td>${tex`\delta^{\nu}(\rho/\delta)^2`}</td><td>in a ${tex`\rho \times \rho \times 1`} box</td><td>${tex`\mu_{\text{fine}} \lessapprox \delta^{\nu\sigma}(\rho/\delta)^{\sigma+\omega}`}</td></tr>
						<tr><td>grains ${tex`\mathcal P`}</td><td></td><td>${tex`\delta \times c\rho \times c`}</td><td>${tex`\mu_{\text{coarse}} \lessapprox \rho^{-\sigma-\omega}`}</td></tr>
						<tr><td>rescaled grains ${tex`\tilde{\mathbb T}`}</td><td></td><td>${tex`\rho \times \rho \times 1`}</td><td>${tex`\mu_{\text{coarse}}`}</td></tr>
					</tbody>
				</table>
				<p>Two further consequences are proved in the paper. The <b>tube doubling conjecture</b> holds in ${tex`\R^3`}: doubling the width of every tube in any family multiplies the volume of the union by at most ${tex`\delta^{-\eps}`} (Theorem 1.12), whereas in the plane Besicovitch's construction gives a family where it grows by ${tex`\log(1/\delta)/\log\log(1/\delta)`}. And, through a theorem of Keleti and Máthé, extending line segments to full lines never raises the Hausdorff dimension of their union in ${tex`\R^3`} (Theorem 1.14). The paper was posted on 24 February 2025. Hong Wang's Fields Medal citation in July 2026 names the Kakeya problem in three dimensions, together with local smoothing for the planar wave equation; the <a href="${BASE}timeline/#fields">timeline entry</a> records the award.</p>
			</section>

			<section id="bounds">
				<h2><small>9</small>Fifty-four years of bounds</h2>
				<p class="lead">Every improvement after Wolff's ${tex`5/2`} was by a tiny absolute constant, until the last.</p>
				<div id="fig-bounds"></div>
				<p>The pattern is typical of a problem with an almost-counterexample. Wolff's ${tex`5/2`} argument works over ${tex`\C`} as well, where the Heisenberg group shows that nothing better follows from the Wolff axioms alone, so the next step required an idea that sees the difference. Each idea that worked bought a small constant: distinct directions for Katz, Łaba and Tao, the absence of a half-dimensional subfield for Katz and Zahl. The final proof does not add a constant. It shows that the set of exponents for which a bound holds is open, which is how it gets all the way to 3.</p>
			</section>

			<section id="feeds">
				<h2><small>10</small>What Kakeya feeds</h2>
				<p class="lead">Kakeya sets entered Fourier analysis in 1971, when Fefferman used Besicovitch's construction to show that cutting off the Fourier transform at a ball is unbounded on ${tex`L^p(\R^2)`} for every ${tex`p \ne 2`}.</p>
				<p>The connection is that a wave whose frequencies lie in a small cap of a sphere is concentrated on a tube in the direction normal to the cap. Questions about how waves with curved frequency support can pile up become questions about how tubes in different directions can overlap. Bourgain (1991) proved Kakeya estimates in ${tex`\R^3`} to make progress on Stein's restriction problem, and the implications run downwards: local smoothing for the wave equation implies the Bochner–Riesz conjecture, which implies restriction, which implies the Kakeya maximal conjecture, which implies the Kakeya set conjecture. The <a href="${BASE}deep/localsmoothing/#chain">local smoothing deep dive</a> works through these steps, including the random-sign argument from restriction to Kakeya.</p>
				<div id="fig-web"></div>
				<p>Wang and Zahl's theorem sits at the bottom of the ladder, and it does not climb back up: nothing above the Kakeya set conjecture follows from it. The rungs above were open in ${tex`\R^3`} at the end of 2025. In September 2026 OpenAI posted preprints claiming the Kakeya maximal conjecture in ${tex`\R^3`}, local smoothing in three dimensions and full dimension for Kakeya sets in ${tex`\R^4`}, and in October a single paper claiming local smoothing in every dimension, and with it the whole ladder (timeline: <a href="${BASE}timeline/#harmonic3d">September</a>, <a href="${BASE}timeline/#localsmoothing">October</a>). Those claims had not been independently reviewed when this page was written. This page treats them only as claims and does not rely on them.</p>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources and checks</h2>
				<ol class="sources">
					<li>H. Wang, J. Zahl, ${ext(URL.wz25, 'Volume estimates for unions of convex sets, and the Kakeya set conjecture in three dimensions')}, arXiv:2502.17655v1 (24 February 2025), 127 pp. Theorems 1.1, 1.2, 1.9, 1.12, 1.14, Definitions 1.3 and 1.5, Propositions 1.6–1.8, §1.4 (history), §1.5 (vignette and the table of objects), §2 (sketch: two-scale grains, three moves, refined induction, Nikishin–Stein–Pisier factorisation).</li>
					<li>H. Wang, J. Zahl, ${ext(URL.wz22, 'Sticky Kakeya sets and the sticky Kakeya conjecture')}, arXiv:2210.09581v2 (2022, revised 2025): Definition 1.1, Theorem 1.1, the Heisenberg group (1.2) and its δ⁻⁴ segments, §1.1 (outline), §1.2 (the SL₂ example, Fässler–Orponen).</li>
					<li>H. Wang, J. Zahl, ${ext(URL.wz24, 'The Assouad dimension of Kakeya sets in ℝ³')}, arXiv:2401.12337v2 (2024, revised 2025), as summarised in the 2025 paper, §1.4.</li>
					<li>N. H. Katz, J. Zahl, ${ext(URL.kz, 'An improved bound on the Hausdorff dimension of Besicovitch sets in ℝ³')}, J. Amer. Math. Soc. 32 (2019), arXiv:1704.07210v3: the history of bounds in ℝ³ (§1.1), the Heisenberg group, its lines L<sub>a,b,w</sub>, its directions and the half-dimensional subfield (§1.2.1), the SL₂ example (§1.2.2).</li>
					<li>Z. Dvir, ${ext(URL.dvir, 'On the size of Kakeya sets in finite fields')}, J. Amer. Math. Soc. 22 (2009), arXiv:0803.2336v3: Wolff's question and earlier bounds, Theorems 1–3 and the Alon–Tao improvement (§1.1).</li>
					<li>Z. Dvir, S. Kopparty, S. Saraf, M. Sudan, ${ext(URL.dkss, 'Extensions to the method of multiplicities, with applications to Kakeya sets and mergers')}, arXiv:0901.2529v2: Theorem 1, Theorem 11 and its parameters, the 2<sup>1−n</sup>qⁿ construction credited to Dvir, the Saraf–Sudan constant 2.6.</li>
					<li>A. Blokhuis, F. Mazzocca, ${ext(URL.bm, 'The finite field Kakeya problem')}, arXiv:0911.4370v1: Faber's incidence formula (Proposition 3), Examples 1 and 2, Proposition 7 (the minimum for odd q, with the characterisation of equality), Wolff's q²/2.</li>
					<li>C. J. Bishop, Y. Peres, <i>Fractals in Probability and Analysis</i>, Cambridge (2017), Chapter 9: Theorem 9.1.1 (Besicovitch 1919, 1928), Lemma 9.1.2 (an explicit set with δ-neighbourhood of area O(1/log(1/δ))), Theorem 9.1.3 (Córdoba's L² argument, followed in Section 2), §9.2 (splitting triangles).</li>
					<li>K. Falconer, <i>Fractal Geometry</i>, 3rd ed., Wiley (2014), §12.1, for the duality view and the product construction in ℝⁿ.</li>
					<li>T. Tao, ${ext(URL.tao, 'Stickiness, graininess, planiness, and a sum-product approach to the Kakeya problem')}, blog post (7 May 2014), cited as [24] by Wang–Zahl; not separately quoted here.</li>
					<li>Classical references as cited by the papers above: Kakeya (1917), Pál (1921), Perron (1928), Davies (1971), Fefferman (1971), Córdoba (1977), Bourgain (1991), Wolff (1995, 1999), Katz–Łaba–Tao (2000), Bennett–Carbery–Tao (2006), Guth (2014), Faber (2006). The dates of Kakeya's question, Pál's triangle and Perron's simplification are stated from standard accounts and were not checked against the original papers.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Computed in the page and checked in <code>npm run test:kakeya</code>: exact Perron-tree areas for depths 0 to 9, agreeing with a 20,000-section midpoint rule to 10⁻⁶, decreasing with depth, below the lemma bound, and equal to α² + 2(1−α)² at depth 1; pairwise tube overlaps never above δ²/sin θ and Córdoba's bound never above the union; voxel volumes and line covering numbers for the four arrangements in ℝ³, with the bush and product sticky and random positions not; the field axioms of GF(q) for q ≤ 49; Faber's formula on random choices and the minimal planar Kakeya sets for q ≤ 9 by exhaustive search, against q(q+1)/2 + (q−1)/2 for odd q and q(q+1)/2 for even q; the evaluation matrix of every Kakeya set tested having rank C(q+n−1, n), and the kernel of a set smaller than that having dimension at least C(q+n−1, n) − |K| with its top-degree part vanishing on every intact direction; Dvir's construction being a Kakeya set; the DKSS ratio increasing to qⁿ/(2 − 1/q)ⁿ; and for the Heisenberg set q⁵ points, q⁴ + q³ lines (all of them, by brute force for q ≤ 3), q + 1 coplanar lines through each point, q³ + q² directions with q lines each, at most q + 1 lines in a plane, and the degree-(q+1) form vanishing on every direction used.</p>
			</section>
		</article>
	</div>
	${footHtml('kakeya')}`;

mountFigure('fig-perron', perronFigure);
mountFigure('fig-cordoba', cordobaFigure);
mountFigure('fig-tubes3', tubes3Figure);
mountFigure('fig-builder', ffBuilderFigure);
mountFigure('fig-dvir', dvirFigure);
mountFigure('fig-heisenberg', heisenbergFigure);
mountFigure('fig-sticky', stickyFigure);
mountFigure('fig-bounds', boundsFigure);
mountFigure('fig-web', webFigure);
mountFigure('tbl-bounds', boundsTable);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);

// The finite-field bounds side by side: Dvir, DKSS at ℓ = q and in the limit,
// Dvir's construction, and the true minimum where it is known
function sci(v: number): string {
	const [m, e] = v.toExponential(2).split('e+');
	return `${m}·10${e.replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])}`;
}
function boundsTable(host: HTMLElement): void {
	const rows: string[] = [];
	for (const [q, n] of [[5, 2], [7, 2], [11, 2], [5, 3], [7, 3], [11, 3], [11, 4], [101, 6], [1009, 10]] as [number, number][]) {
		const size = n <= 3 && q <= 11 ? (() => { let s = 0; dvirConstruction(gf(q), n).forEach((v) => (s += v)); return String(s); })() : '≈ ' + sci(q ** n / 2 ** (n - 1));
		const fmt = (v: number): string => (v < 1e6 ? Math.round(v).toLocaleString('en') : sci(v));
		rows.push(`<tr><td>${q}</td><td>${n}</td><td>${fmt(q ** n)}</td><td>${fmt(dvirBound(q, n))}</td><td>${fmt(dkssBound(q, n, q))}</td><td>${fmt(dkssLimit(q, n))}</td><td>${size}</td><td>${n === 2 ? planeMinimum(q) : '—'}</td></tr>`);
	}
	host.innerHTML = `<table class="history"><thead><tr><th>q</th><th>n</th><th>qⁿ</th><th>Dvir C(q+n−1, n)</th><th>DKSS, ℓ = q</th><th>DKSS limit qⁿ/(2−1/q)ⁿ</th><th>Dvir’s construction</th><th>true minimum</th></tr></thead><tbody>${rows.join('')}</tbody></table><p class="kk-note">Lower bounds (columns 4–6) against the size of an actual Kakeya set (column 7, built and counted in the page for q ≤ 11, n ≤ 3; estimated as qⁿ/2ⁿ⁻¹ beyond). In the plane Dvir’s bound beats the multiplicity bound; from about n = 4 on the multiplicity bound wins.</p>`;
}
