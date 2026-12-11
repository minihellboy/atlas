import { findDemo, labHref } from '../../demos';
import { mountNav } from '../../nav';
import { tex, texBlock, texify } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/s6';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { arrowsFigure } from './figures/arrows';
import { dolbeaultFigure } from './figures/dolbeault';
import { fanoFigure } from './figures/fano';
import { fibrationFigure } from './figures/fibration';
import { hodgeFigure } from './figures/hodge';
import { holomorphicFigure } from './figures/holomorphic';
import { jlineFigure } from './figures/jline';
import { ladderFigure } from './figures/ladder';
import { lerayFigure } from './figures/leray';
import { monodromyFigure } from './figures/monodromy';
import { mumfordFigure } from './figures/mumford';
import { nijenhuisFigure } from './figures/nijenhuis';
import { sectionsFigure } from './figures/sections';
import { seifertFigure } from './figures/seifert';
import { sieveFigure } from './figures/sieve';
import { twistsFigure } from './figures/twists';
import { zeroTwoFigure } from './figures/zerotwo';
import '../deep.css';
import './s6.css';

// Deep dive: Hopf's problem, whether the 6-sphere is a complex manifold.
// Part I explains the question from the quaternions and octonions up,
// computing the octonion table, G₂, the standard almost complex structure and
// its Nijenhuis tensor. Part II follows the August 2026 construction (the
// Alpöge–Claude manuscript, in the form of Engel's arXiv:2609.38442): an
// elliptic surface, a ℂ*-bundle, a Mumford degeneration and two logarithmic
// transforms, with the integer monodromy computations redone on the page.

const BASE = import.meta.env.BASE_URL;
const HOPF_LAB = labHref(findDemo('hopf')!);
const entry = entries.find((e) => e.id === 's6')!;
mountNav('deep', 's6');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const MANUSCRIPT = 'https://alpo.ge/s6.pdf';
const ENGEL = 'https://arxiv.org/abs/2609.38442v1';
const LEAN = 'https://github.com/plby/HopfProblem/tree/9ac8a456b526527837d7082ff775213ca8bc9809';
const WANG = 'https://arxiv.org/abs/2609.11541v2';
const CHEN = 'https://arxiv.org/abs/2609.26706v2';
const DGKX = 'https://xiesongyan.github.io/papers/du_guo_kusakabe_xie_oka_six_spheres_2026.pdf';
const EXPLORER = 'https://philip-engel.github.io/threefold-explorer/';
const QUANTA = 'https://www.quantamagazine.org/update/166812/';
const SCIAM = 'https://www.scientificamerican.com/article/ai-solves-79-year-old-math-mystery-of-six-dimensional-spheres/';
const NLAB = 'https://ncatlab.org/nlab/show/Hopf+problem';
const BRYANT = 'https://arxiv.org/abs/1405.3405v2';
const ATIYAH = 'https://arxiv.org/abs/1610.09366v2';
const LEBRUN = 'https://www.ams.org/journals/proc/1987-101-01/S0002-9939-1987-0897084-7/';
const HISTORY = 'https://arxiv.org/abs/1708.01068v1';
const CIRICI_WILSON = 'https://arxiv.org/abs/1809.01416v3';

const SECTIONS: Sections = [
	['question', 'Hopf’s question'],
	['ladder', 'Four number systems'],
	['octonions', 'Seven imaginary units'],
	['spheres', 'Turning tangent vectors by 90°'],
	['curves', 'Holomorphic spheres inside S⁶'],
	['nijenhuis', 'Integrability'],
	['forms', 'Complex forms and ∂̄²'],
	['history', 'Seventy years of attempts'],
	['strategy', '2026: build the manifold first'],
	['surface', 'An elliptic surface'],
	['torus', 'From elliptic curves to 2-tori'],
	['cusp', 'The fibre at infinity'],
	['log', 'Logarithmic transforms'],
	['monodromy', 'Monodromy on ℤ⁴'],
	['pi1', 'Killing the fundamental group'],
	['homology', 'A homology sphere'],
	['invariants', 'The complex geometry of the result'],
	['status', 'What has been checked'],
	['open', 'Open questions'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#s6">Timeline 2026</a> · Deep dive · Geometry · 24 August 2026</p>
			<h1>Is the 6-sphere complex?</h1>
			<p class="dek">Only two spheres can turn every tangent vector by a right angle in a consistent way: ${tex`S^2`}, using quaternions, and ${tex`S^6`}, using octonions. On ${tex`S^2`} that rotation comes from complex coordinates. Whether ${tex`S^6`} has complex coordinates at all is a question Heinz Hopf asked in the 1940s. In August 2026 a construction answered yes, by a route that never touches the octonions. The first half of this page builds the octonionic structure and computes the tensor that keeps it from being complex. The second half follows the new construction step by step, an elliptic surface turned into a threefold fibred by tori, and redoes its integer computations.</p>
			<dl class="facts">
				<dt>Question</dt><dd>Does ${tex`S^6`} admit an integrable almost complex structure, that is, the structure of a complex manifold?</dd>
				<dt>Known</dt><dd>${tex`S^6`} is almost complex (octonions); that structure is not integrable; no complex structure is compatible with the round metric (Blanchard 1953, rediscovered by LeBrun 1987)</dd>
				<dt>2026</dt><dd>${texify(entry.statement)} ${entry.who}. ${texify(entry.caveat ?? '')}</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="question">
				<h2><small>1</small>Hopf’s question</h2>
				<p class="lead">A complex manifold is a space that looks, near every point, like a piece of ${tex`\mathbb{C}^n`}, with holomorphic changes of coordinates.</p>
				<p>Multiplication by ${tex`i`} on ${tex`\mathbb{C}^n`} is a real linear map ${tex`J`} with ${tex`J^2 = -1`}, and holomorphic coordinate changes preserve it. So every complex manifold carries, on each tangent space, a rotation by a right angle that, applied twice, gives ${tex`-1`}. A smooth field of such maps is an <b>almost complex structure</b>. The question is whether the converse holds. Given ${tex`J`}, are there coordinates in which it is multiplication by ${tex`i`}? Usually not, and the obstruction is a tensor computed from ${tex`J`} and its first derivatives, the Nijenhuis tensor ${tex`N_J`}. Newlander and Nirenberg (1957) proved it is the only obstruction:</p>
				${texBlock`J \text{ comes from complex coordinates} \iff N_J(X, Y) = [JX, JY] - J[JX, Y] - J[X, JY] - [X, Y] = 0.`}
				<p>The sphere ${tex`S^2`} is the Riemann sphere ${tex`\mathbb{C} \cup \{\infty\}`}. In higher dimensions, the spheres that can even be almost complex are found by topology, and there turns out to be exactly one more: ${tex`S^6`}. It has an almost complex structure, built from the octonions, which is <i>not</i> integrable. Whether some other ${tex`J`} on ${tex`S^6`} is integrable is Hopf's question. Hirzebruch put it on his 1954 list of problems in differentiable and complex manifolds, and it stayed open until 2026. Sections 2 to 8 explain the problem and why the natural candidate fails; sections 9 to 19 explain the construction that, on present evidence, settles it.</p>
			</section>

			<section id="ladder">
				<h2><small>2</small>Four number systems</h2>
				<p>The construction starts with the quaternions, then goes one step further. Cayley and Dickson's doubling turns ${tex`\mathbb{R}`} into ${tex`\mathbb{C}`}, ${tex`\mathbb{C}`} into Hamilton's ${tex`\mathbb{H}`}, ${tex`\mathbb{H}`} into the octonions ${tex`\mathbb{O}`} (Graves and Cayley, 1843–45), and ${tex`\mathbb{O}`} into the 16-dimensional sedenions. Each doubling loses something.</p>
				<div id="fig-ladder"></div>
				<p>The octonions are the last algebra in the sequence where the norm is multiplicative, ${tex`|xy| = |x||y|`}, so there are no zero divisors and every nonzero element has an inverse. They are not associative, but they are <b>alternative</b>: any two elements generate an associative subalgebra (Artin), so ${tex`x(xy) = (xx)y`}, and that is enough to make most computations work. A second way past ${tex`\mathbb{H}`} keeps associativity and gives up division instead: Clifford algebras, in which ${tex`\mathbb{H}`} is the even part of the algebra of ${tex`\R^3`} and planes act as rotations. The lab's <a href="${BASE}lab/#clifford">rotor demo</a> shows that side, including the period-8 pattern of the whole family.</p>
				<p>Alternativity is also what makes the octonionic Hopf fibration work: the lab's <a href="${BASE}lab/#hopf8">Hopf fibrations demo</a> shows S¹⁵ splitting into octonionic lines {(α, α s)}, 7-spheres over the points of S⁸, while the naive orbits {(u a, u b)} drift across them.</p>
			</section>

			<section id="octonions">
				<h2><small>3</small>Seven imaginary units</h2>
				<p>An octonion is ${tex`x_0 + x_1 e_1 + \dots + x_7 e_7`} with ${tex`e_a^2 = -1`}, and the whole multiplication table fits on the Fano plane. Any two units lie on exactly one line, and the line's third unit is their product.</p>
				<div id="fig-fano"></div>
				<p>For imaginary octonions ${tex`x, y`} the product splits as ${tex`xy = -\langle x, y\rangle + x \times y`}, defining a <b>cross product</b> on ${tex`\R^7 = \operatorname{Im}\mathbb{O}`}. It has the familiar properties: bilinear, ${tex`x \times y \perp x, y`}, and ${tex`|x \times y|^2 = |x|^2|y|^2 - \langle x, y\rangle^2`}. Such a product exists only in dimensions 3 and 7, because it comes from a normed division algebra. Its symmetry group, the octonion automorphisms, is ${tex`G_2`}, the smallest exceptional Lie group: 14-dimensional, against 21 for all rotations of ${tex`\R^7`}. The figure finds the 14 by solving the derivation equations exactly. ${tex`G_2`} acts transitively on the unit sphere ${tex`S^6 \subset \operatorname{Im}\mathbb{O}`}, so the sphere looks the same at every point from the octonions' point of view.</p>
			</section>

			<section id="spheres">
				<h2><small>4</small>Turning tangent vectors by 90°</h2>
				<p>Here is the almost complex structure on ${tex`S^2`}. A point ${tex`x`} of the unit sphere in ${tex`\R^3 = \operatorname{Im}\mathbb{H}`} is a unit imaginary quaternion, so ${tex`x^2 = -1`}, and a tangent vector ${tex`v`} is an imaginary quaternion orthogonal to ${tex`x`}. Set</p>
				${texBlock`J_x(v) = x \times v = xv.`}
				<p>Since ${tex`x \perp v`}, the product ${tex`xv`} is imaginary and orthogonal to both, so it is again tangent at ${tex`x`}, and ${tex`J_x(J_x v) = x(xv) = x^2 v = -v`}. This is the complex structure of the Riemann sphere, and the <a href="${BASE}timeline/#s6">timeline thumbnail</a> animates it. Replace ${tex`\mathbb{H}`} by ${tex`\mathbb{O}`} and the same formula works on ${tex`S^6 \subset \R^7`}; ${tex`x(xv) = x^2 v`} still holds because the octonions are alternative. That gives ${tex`S^6`} an almost complex structure, invariant under ${tex`G_2`}.</p>
				<p>No other sphere has one. Kirchhoff (1947) showed that an almost complex structure on ${tex`S^n`} would make ${tex`S^{n+1}`} parallelizable, which by Bott–Milnor and Kervaire (1958) leaves only ${tex`n + 1 \in \{1, 3, 7\}`}. Borel and Serre (announced 1951, published 1953) had already reached the conclusion with Steenrod's reduced powers; here is a version of their argument with Bott's later integrality theorem:</p>
				<div id="fig-sieve"></div>
			</section>

			<section id="curves">
				<h2><small>5</small>Holomorphic spheres inside S⁶</h2>
				<p>The octonionic ${tex`J`} contains the quaternionic one. Each line of the Fano plane spans a copy of ${tex`\operatorname{Im}\mathbb{H}`} in ${tex`\operatorname{Im}\mathbb{O}`}, and on the 2-sphere it cuts out of ${tex`S^6`} the octonionic ${tex`J`} is the quaternionic one: these spheres are <b>holomorphic curves</b> in ${tex`S^6`}. A generic 3-space does not work that way.</p>
				<div id="fig-curves"></div>
				<p>The 3-spaces closed under the cross product are called <b>associative</b>, and ${tex`G_2`} moves them around transitively: they are the images of ${tex`\operatorname{Im}\mathbb{H}`} under octonion automorphisms. The space of them is the 8-dimensional homogeneous space ${tex`G_2/\mathrm{SO}(4)`}. Bryant (1982) showed that ${tex`S^6`} also contains holomorphic curves of every genus: every compact Riemann surface admits a nonconstant holomorphic map into ${tex`S^6`}, possibly with branch points, far from these round ones.</p>
			</section>

			<section id="nijenhuis">
				<h2><small>6</small>Integrability</h2>
				<p>For a ${tex`J`} induced by a cross product on the unit sphere, the derivative of ${tex`J`} along the round metric's Levi-Civita connection ${tex`\nabla`} has a simple form. Differentiate ${tex`x \mapsto x \times Y`} in a tangent direction ${tex`X`}, project back to the sphere, and the normal parts cancel:</p>
				${texBlock`(\nabla_X J)\,Y = P_x(X \times Y), \qquad P_x(w) = w - \langle w, x\rangle x.`}
				<p>On ${tex`S^2`} the cross product of two tangent vectors is normal, so ${tex`\nabla J = 0`}: the round metric is Kähler. On ${tex`S^6`} the tangential part is generally not zero. It is <b>skew</b>, though, since ${tex`(\nabla_X J)X = P(X \times X) = 0`}: ${tex`S^6`} is the basic example of a <b>nearly Kähler</b> manifold. Substituting into the torsion-free formula for ${tex`N_J`} gives</p>
				${texBlock`N_J(X, Y) = P(JX \times Y + X \times JY) - 2J\,P(X \times Y),`}
				<p>and the figure evaluates it.</p>
				<div id="fig-nijenhuis"></div>
				<p>${tex`|N_J(e, f)| = 4`} for every orthonormal pair with ${tex`f \perp e, Je`}, at every point: ${tex`N_J`} is nowhere zero. The standard structure is therefore as far from integrable as it could be, and uniformly so. Blanchard (1953), and independently LeBrun (1987), proved more: <i>no</i> almost complex structure on ${tex`S^6`} that is orthogonal for the round metric is integrable. In LeBrun's argument an orthogonal ${tex`J`} is a map from ${tex`S^6`} into the space of orthogonal complex structures on the tangent spaces, a Kähler manifold. If ${tex`J`} were integrable this map would be holomorphic and an embedding, so ${tex`S^6`} would inherit a Kähler metric, and that is impossible because ${tex`H^2(S^6) = 0`} leaves no class for the Kähler form. A complex ${tex`S^6`}, if there is one, must therefore have nothing to do with the round geometry or the octonions. It would also be a compact complex threefold that is not Kähler, since a Kähler form would be a nonzero class in ${tex`H^2(S^6) = 0`}.</p>
			</section>

			<section id="forms">
				<h2><small>7</small>Complex forms and ∂̄²</h2>
				<p class="lead">The Nijenhuis tensor has a second description: it is the part of the exterior derivative that a complex manifold does not have.</p>
				<p>Complexify the cotangent space at a point. The map ${tex`J^*\alpha = \alpha \circ J`} squares to ${tex`-1`}, so it has eigenvalues ${tex`\pm i`}, and</p>
				${texBlock`T^*M \otimes \mathbb{C} = \Lambda^{1,0} \oplus \Lambda^{0,1}, \qquad \Lambda^{1,0} = \{\alpha : \alpha(JX) = i\,\alpha(X)\}, \quad \Lambda^{0,1} = \overline{\Lambda^{1,0}}.`}
				<p>On ${tex`\mathbb{C}^n`}, ${tex`\Lambda^{1,0}`} is spanned by ${tex`dz_k = dx_k + i\,dy_k`} and ${tex`\Lambda^{0,1}`} by ${tex`d\bar z_k`}. A complex ${tex`k`}-form splits by how many factors of each kind it has, ${tex`\Lambda^k = \bigoplus_{p+q=k} \Lambda^{p,q}`}, with ${tex`\dim_{\mathbb{C}} \Lambda^{p,q} = \binom{n}{p}\binom{n}{q}`}. On ${tex`\mathbb{C}^n`} the exterior derivative has just two pieces, ${tex`d = \partial + \bar\partial`} with ${tex`\bar\partial f = \sum_k \frac{\partial f}{\partial \bar z_k}\, d\bar z_k`}, and ${tex`\bar\partial f = 0`} is the Cauchy–Riemann system: ${tex`f`} is holomorphic. Sorting ${tex`d^2 = 0`} by type gives three identities, ${tex`\partial^2 = 0`}, ${tex`\partial\bar\partial + \bar\partial\partial = 0`} and ${tex`\bar\partial^2 = 0`}. The same holds on any complex manifold, because holomorphic coordinate changes preserve the types.</p>
				<div id="fig-dolbeault"></div>
				<p>Since ${tex`\bar\partial^2 = 0`}, the image of ${tex`\bar\partial`} lies in its kernel, and every complex manifold has <b>Dolbeault cohomology</b> ${tex`H^{p,q} = \ker \bar\partial / \operatorname{im} \bar\partial`} on ${tex`\Lambda^{p,q}`}. For the Riemann sphere ${tex`\mathbb{CP}^1`} the Hodge numbers ${tex`h^{p,q} = \dim H^{p,q}`} are ${tex`h^{0,0} = h^{1,1} = 1`} and ${tex`h^{1,0} = h^{0,1} = 0`}: the 2-sphere's Betti numbers ${tex`1, 0, 1`}, split by type. These are the invariants one would compute for a complex ${tex`S^6`} if one existed. (The lab's <a href="${BASE}lab/forms/">forms demo</a> shows real forms on triangulated surfaces, where there is only ${tex`d`}.)</p>
				<p>The splitting of forms needs only ${tex`J`} at each point, so it exists on ${tex`S^6`} with the octonionic structure. What fails is the splitting of ${tex`d`}. Write ${tex`\bar Z = X + iJX`} and ${tex`\bar W = Y + iJY`} for two vectors of type (0,1), and use ${tex`d\alpha(X, Y) = X\alpha(Y) - Y\alpha(X) - \alpha([X, Y])`} and ${tex`N`} as in section 1. A (1,0)-form ${tex`\alpha`} vanishes on (0,1)-vectors, so</p>
				${texBlock`d\alpha(\bar Z, \bar W) = -\alpha\big([\bar Z, \bar W]\big), \qquad [\bar Z, \bar W]^{1,0} = -\tfrac12\big(N(X,Y) - iJN(X,Y)\big),`}
				<p>where the second formula comes from expanding the bracket and comparing with the definition of ${tex`N`}. Since ${tex`\alpha(JV) = i\alpha(V)`}, the factor ${tex`\tfrac12`} cancels:</p>
				${texBlock`(d\alpha)^{0,2}(X + iJX,\, Y + iJY) = \alpha\big(N(X, Y)\big).`}
				<p>So ${tex`d\alpha`} has a (0,2) part exactly when brackets of (0,1)-vector fields leave ${tex`T^{0,1}`}, which is what ${tex`N`} measures. The next figure computes both sides on ${tex`S^6`}: the left by finite differences of an explicit 1-form field, the right from the formula for ${tex`N`} in Figure 5.</p>
				<div id="fig-zerotwo"></div>
				<p>The right-hand side involves ${tex`\alpha`} only at the point, not its derivatives, and the figure's readout confirms it: replacing ${tex`\alpha`} by ${tex`g\alpha`} multiplies the (0,2) part by ${tex`g(x)`}, while the (1,1) part picks up ${tex`dg \wedge \alpha`}. In general ${tex`d`} sends ${tex`\Lambda^{p,q}`} into four cells,</p>
				${texBlock`d = \mu + \partial + \bar\partial + \bar\mu, \qquad \text{of bidegrees } (2,-1),\ (1,0),\ (0,1),\ (-1,2),`}
				<p>and the outer pieces are tensors. ${tex`\bar\mu`} kills functions and (0,1)-forms, equals ${tex`\alpha \mapsto (d\alpha)^{0,2}`} on (1,0)-forms, and acts on wedge products as a derivation; ${tex`\mu`} is its complex conjugate. Cirici and Wilson express ${tex`\mu + \bar\mu`} as ${tex`-\tfrac14`} times the dual of ${tex`N`}, extended as a derivation, in their normalisation (${ext(CIRICI_WILSON, 'arXiv:1809.01416v3')}, Lemma 2.1). At each point ${tex`\bar\mu : \Lambda^{1,0} \to \Lambda^{0,2}`} is a ${tex`3 \times 3`} matrix, and on ${tex`S^6`} the figure finds rank 3. Cirici and Wilson call an almost complex 6-manifold with this property <b>maximally non-integrable</b> (their Definition 6.1 and Lemma 6.5) and prove that every nearly Kähler 6-manifold is one (Lemma 6.10).</p>
				<p>With four pieces, ${tex`d^2 = 0`} splits into seven identities, one for each bidegree shift. The one of shift (0,2) is</p>
				${texBlock`\bar\partial^2 = -(\partial\bar\mu + \bar\mu\partial), \qquad\text{so on functions}\qquad \bar\partial\bar\partial f\,(X + iJX, Y + iJY) = -(\partial f)\big(N(X, Y)\big),`}
				<p>which is the second mode of Figure 7. The diamond shows where each piece goes, and the three routes that ${tex`d^2 = 0`} forces to cancel.</p>
				<div id="fig-arrows"></div>
				<p>This separates what is algebra from what is analysis. That ${tex`N = 0 \iff \bar\mu = 0 \iff \bar\partial^2 = 0`} is linear algebra at each point plus ${tex`d^2 = 0`}. If ${tex`N = 0`} then ${tex`\bar\mu = 0`}, and the identity gives ${tex`\bar\partial^2 = 0`}. Conversely, if ${tex`\bar\partial^2 f = 0`} for every function, then ${tex`(\partial f)(N) = 0`} for every ${tex`f`}; the values ${tex`(\partial f)_x`} fill ${tex`\Lambda^{1,0}_x`}, so the (1,0) part of ${tex`N`} vanishes, and ${tex`N`} is real, so ${tex`N = 0`}. That holomorphic coordinates force ${tex`N = 0`} is also elementary: in such coordinates ${tex`J`} is constant and coordinate vector fields commute. The hard direction is the converse, that ${tex`N = 0`} produces holomorphic coordinates, which means solving ${tex`\bar\partial z_k = 0`} for ${tex`n`} independent functions. For real-analytic ${tex`J`} this follows from the holomorphic Frobenius theorem after complexifying. For smooth ${tex`J`} it is the theorem of Newlander and Nirenberg (1957), an existence result for an overdetermined nonlinear system of partial differential equations.</p>
				<p>Without ${tex`\bar\partial^2 = 0`}, classical Dolbeault cohomology is not defined for the octonionic ${tex`J`}. Cirici and Wilson (${ext(CIRICI_WILSON, 'Dolbeault cohomology for almost complex manifolds')}, Adv. Math.; arXiv versions 2018–21) build a replacement for every almost complex manifold. Since ${tex`\bar\mu^2 = 0`}, first take the cohomology of ${tex`\bar\mu`}; the identities above make ${tex`\bar\partial`} square to zero on it, and ${tex`H_{\mathrm{Dol}}^{p,q}`} is the ${tex`\bar\partial`}-cohomology of that. When ${tex`\bar\mu = 0`} the first step changes nothing and the classical groups come back. They apply the theory to nearly Kähler 6-manifolds, of which ${tex`S^6`} is the basic example. This page does not compute those groups for ${tex`S^6`}.</p>
			</section>

			<section id="history">
				<h2><small>8</small>Seventy years of attempts</h2>
				<p>The problem has drawn several announced solutions, in both directions, none of which survived scrutiny:</p>
				<table class="history">
					<tr><th>Year</th><th>Event</th><th>Status</th></tr>
					<tr><td>1843–45</td><td>Graves, Cayley: the octonions</td><td class="bound">classical</td></tr>
					<tr><td>1898</td><td>Hurwitz: normed division algebras exist only in dimensions 1, 2, 4, 8</td><td class="bound">proved</td></tr>
					<tr><td>1947–48</td><td>Kirchhoff: ${tex`S^n`} almost complex ⇒ ${tex`S^{n+1}`} parallelizable. Ehresmann, Hopf: ${tex`S^4`} is not almost complex</td><td class="bound">proved</td></tr>
					<tr><td>1951</td><td>Eckmann–Frölicher; Ehresmann–Libermann: the octonionic ${tex`J`} on ${tex`S^6`} is not integrable</td><td class="bound">proved</td></tr>
					<tr><td>1953</td><td>Borel–Serre: only ${tex`S^2`} and ${tex`S^6`} are almost complex</td><td class="bound">proved</td></tr>
					<tr><td>1953</td><td>Blanchard: no complex structure on ${tex`S^6`} compatible with the round metric</td><td class="bound">proved</td></tr>
					<tr><td>1957</td><td>Newlander–Nirenberg: ${tex`N_J = 0`} ⇔ integrable</td><td class="bound">proved</td></tr>
					<tr><td>1958</td><td>Bott–Milnor, Kervaire: only ${tex`S^1, S^3, S^7`} are parallelizable</td><td class="bound">proved</td></tr>
					<tr><td>1987</td><td>LeBrun: no orthogonal complex structure on round ${tex`S^6`}, rediscovering Blanchard's theorem by a different argument (the Gauss map to a Kähler Grassmannian)</td><td class="bound">proved</td></tr>
					<tr><td>2003</td><td>Chern: an unfinished argument for non-existence, analysed by Bryant (2014)</td><td class="bound">incomplete</td></tr>
					<tr><td>2005–15</td><td>Etesi: claimed existence, in a series of papers</td><td class="bound">not accepted</td></tr>
					<tr><td>2016</td><td>Atiyah: ${ext(ATIYAH, 'claimed non-existence')}</td><td class="bound">not accepted</td></tr>
					<tr><td>1998</td><td>Campana–Demailly–Peternell: a complex ${tex`S^6`} would have no nonconstant meromorphic functions (corrected and re-proved in a 2020 corrigendum)</td><td class="bound">contradicted in 2026</td></tr>
					<tr><td>2000</td><td>Huckleberry–Kebekus–Peternell: a complex ${tex`S^6`} is not almost homogeneous; ${tex`h^{0,1} = h^{0,2} + 1`}</td><td class="bound">proved</td></tr>
					<tr class="now"><td>2026</td><td>Alpöge with Claude: a compact complex threefold fibred by 2-tori over ${tex`\mathbb{P}^1`} that is diffeomorphic to ${tex`S^6`}. Re-proved by Engel; existence formalized in Lean by Alexeev</td><td class="bound">preprints + Lean</td></tr>
				</table>
				<p>What made the problem hard is that the usual tools do not reach it. Characteristic classes are satisfied: ${tex`S^6`} <i>is</i> almost complex. There is no Kähler metric to give Hodge theory. Symmetric constructions are ruled out by LeBrun's theorem and the transitivity of ${tex`G_2`}. Looked for directly, a complex structure is a solution of a nonlinear first-order system on a 6-dimensional space with no evident symmetry to reduce it. The construction of 2026 does not look for it directly.</p>
			</section>

			<p class="s6-part">Part II · The construction of August 2026</p>

			<section id="strategy">
				<h2><small>9</small>2026: build the manifold first</h2>
				<p class="lead">The construction does not put a new ${tex`J`} on the round sphere. It builds a compact complex threefold out of algebraic curves and surfaces, and then proves by topology that the manifold underneath is ${tex`S^6`}.</p>
				<p>On 23–24 August 2026 Levent Alpöge posted a 108-page manuscript, credited to “Claude and L. Alpöge”: ${ext(MANUSCRIPT, '<i>A compact complex threefold fibred by tori over the projective line, and the six-sphere</i>')}. Its family of tori is given by explicit period matrices on the upper half-plane. A month later Philip Engel gave a 25-page self-contained account (${ext(ENGEL, 'arXiv:2609.38442')}) in which the same threefold is assembled from standard objects of algebraic geometry: an elliptic surface, a line bundle on it, and a group action. Part II follows Engel's version and his notation, and quotes the manuscript for the complex-analytic invariants in section 17.</p>
				<p>The logic rests on a recognition theorem that involves no complex geometry at all:</p>
				${texBlock`M \text{ closed, smooth, simply connected, of dimension 6, with } H_k(M; \Z) = 0 \text{ for } 0 < k < 6 \;\Longrightarrow\; M \text{ is diffeomorphic to } S^6.`}
				<p>By the theorems of Hurewicz and Whitehead such an ${tex`M`} is homotopy equivalent to ${tex`S^6`}. Smale's proof of the generalized Poincaré conjecture (1961) makes it homeomorphic to ${tex`S^6`}. Kervaire and Milnor (1963) computed that the group ${tex`\Theta_6`} of smooth structures on the 6-sphere is trivial, so it is diffeomorphic. One dimension up this last step would fail: ${tex`\Theta_7`} has 28 elements, Milnor's exotic spheres. So a proof needs three things: a compact complex threefold ${tex`Y`}, the computation ${tex`\pi_1(Y) = 1`}, and the computation ${tex`H_1 = \dots = H_5 = 0`}. The complex structure on ${tex`S^6`} is then the one carried over from ${tex`Y`} by a diffeomorphism that is known to exist but that nobody writes down. There is no formula for ${tex`J`} on the unit sphere of ${tex`\R^7`}, and no conflict with Blanchard and LeBrun: nothing makes this ${tex`J`} orthogonal for the round metric.</p>
				<p>Two numbers constrain where to look. ${tex`S^6`} has ${tex`b_2 = 0`}, so ${tex`Y`} cannot be Kähler or projective, and its Euler number is 2. Compact complex threefolds with ${tex`b_2 = 0`} were known, such as the Calabi–Eckmann structures on ${tex`S^3 \times S^3`} and the Hopf manifolds ${tex`S^1 \times S^5`}, but they all have Euler number 0. A family of tori has Euler number 0 as well, unless some of its fibres degenerate. The plan is a family of complex 2-tori over the Riemann sphere in which exactly one fibre degenerates into something of Euler number 2, and in which two further special fibres remove the fundamental group.</p>
				<div id="fig-fibration"></div>
			</section>

			<section id="surface">
				<h2><small>10</small>An elliptic surface</h2>
				<p>The starting point is one equation,</p>
				${texBlock`S:\qquad y^2 = x^3 - 3t^3(t-1)\,x + 2t^4(t-1)^2 .`}
				<p>For each value of ${tex`t`} it is a cubic curve in the ${tex`(x, y)`}-plane, an elliptic curve; letting ${tex`t`} run over the Riemann sphere ${tex`\mathbb{P}^1`} and resolving singularities gives a compact complex surface ${tex`S`} with a map ${tex`\pi : S \to \mathbb{P}^1`}. It is a <b>rational elliptic surface</b>, the plane blown up at nine points, with Euler number 12. The discriminant and the ${tex`j`}-invariant are</p>
				${texBlock`\Delta = -16\,(4a^3 + 27b^2) = 1728\,t^8 (t-1)^3, \qquad j = 1728\cdot\frac{4a^3}{4a^3 + 27b^2} = 1728\,t .`}
				<p>So ${tex`t`} is the ${tex`j`}-invariant up to scale: every isomorphism class of elliptic curve appears exactly once as a fibre. The fibre is singular where ${tex`\Delta`} vanishes, at ${tex`t = 0`} and ${tex`t = 1`}, and at ${tex`t = \infty`}.</p>
				<div id="fig-jline"></div>
				<p>The three singular fibres have Kodaira types ${tex`\mathrm{IV}^*`} (seven rational curves in the pattern of the extended ${tex`E_6`} diagram), ${tex`\mathrm{III}`} (two rational curves tangent at a point) and ${tex`\mathrm{I}_1`} (a rational curve with a node). Carrying the period lattice of the fibre once around ${tex`t = 0`} rotates it by a third of a turn, and around ${tex`t = 1`} by a quarter turn: the monodromy has orders 3 and 4. That has a useful consequence, called potential good reduction. Substitute ${tex`t = s^3`} near ${tex`t = 0`}: in the new parameter ${tex`s`} the monodromy is trivial, and the family extends over ${tex`s = 0`} with a smooth fibre, the hexagonal curve ${tex`E_\triangle`}. Near ${tex`t = 1`} the substitution ${tex`t - 1 = s^4`} does the same with the square curve ${tex`E_\square`}. At ${tex`t = \infty`} no substitution helps: the monodromy has infinite order and the curve really degenerates.</p>
				<p>The second ingredient is a <b>section</b>, a choice of point on every fibre that depends algebraically on ${tex`t`}. Sections form a group under the addition law of the fibres, the Mordell–Weil group, with the points at infinity as the zero section ${tex`O`}. For this surface it is infinite cyclic (Oguiso–Shioda), generated by a section ${tex`P`} of height ${tex`\langle P, P\rangle = \tfrac16`}. One such section is visible in the equation: at ${tex`x = 0`} the right-hand side is the square of ${tex`\sqrt2\,t^2(t-1)`}. The figure computes its height and its multiples.</p>
				<div id="fig-sections"></div>
				<p>Two objects are built from ${tex`P`}. The first is the line bundle ${tex`M = \mathcal{O}_S(P - O)`}, which has degree 0 on every fibre. The second is the translation ${tex`t_{6P} : S \to S`}, adding ${tex`6P`} in every fibre. The factor 6 is the least common multiple of 3 and 2, the orders of the component groups of the ${tex`\mathrm{IV}^*`} and ${tex`\mathrm{III}`} fibres, so that ${tex`6P`} stays on the component of ${tex`O`} everywhere and the translation does not permute components.</p>
				<p>On a single elliptic curve a line bundle of degree 0 is unchanged by translations, so on each smooth fibre there is an isomorphism ${tex`\varphi_t : t_{6P}^*M \to M`}, unique up to a scalar. These cannot be chosen consistently over the whole base. Engel's Lemma 2.1 computes the obstruction with Shioda's height pairing:</p>
				${texBlock`\operatorname{Hom}(t_{6P}^*M,\, M) \;\cong\; \pi^*\mathcal{O}_{\mathbb{P}^1}(1).`}
				<p>The sections of ${tex`\mathcal{O}(1)`} are the linear functions on ${tex`\mathbb{P}^1`}: each has exactly one zero. So a global ${tex`\varphi`} exists, it is an isomorphism away from one fibre, and it vanishes to first order along that fibre. The construction puts the zero over ${tex`t = \infty`}. The degree 1 is the last line of Figure 11, ${tex`(O - P)\cdot(6P) + (P - O)\cdot O = (2 - 2) + (0 + 1)`}.</p>
			</section>

			<section id="torus">
				<h2><small>11</small>From elliptic curves to 2-tori</h2>
				<p>Remove the zero section from the line bundle ${tex`M`}. What remains, ${tex`M^\times`}, is a bundle of punctured lines ${tex`\mathbb{C}^*`} over ${tex`S`}: a complex threefold, not compact. Over a general ${tex`t`} its fibre sits in a sequence</p>
				${texBlock`1 \to \mathbb{C}^* \to M_t^\times \to E_t \to 0,`}
				<p>a ${tex`\mathbb{C}^*`}-bundle over the elliptic curve ${tex`E_t`}. It is a commutative complex Lie group with universal cover ${tex`\mathbb{C}^2`} and fundamental group ${tex`\Z^3`}: two loops from ${tex`E_t`} and the circle around the puncture. To make it compact one more period is needed. Let ${tex`\Z`} act on ${tex`M^\times`} over ${tex`\mathbb{P}^1 \setminus \{\infty\}`}: the generator translates the base point by ${tex`-6P`} and moves the fibre of ${tex`M`} by ${tex`u\varphi`}, where ${tex`u`} is a nonzero complex number,</p>
				${texBlock`g\cdot(x, v) = \big(x - 6P,\ u\,\varphi(v)\big), \qquad X^\circ(u) = M^\times\big|_{t \ne \infty} \,/\, \Z .`}
				<p>If ${tex`|u|`} is small, ${tex`u\varphi`} shrinks every vector, because ${tex`\varphi`} is bounded on the compact surface ${tex`S`}. Every orbit then runs off towards the removed zero section in one direction and to infinity in the other, so the action is free and properly discontinuous and the quotient is a complex manifold. The fibre over ${tex`t`} is ${tex`\mathbb{C}^2`} modulo a lattice of rank ${tex`3 + 1 = 4`}: a compact complex 2-torus. This is the mechanism of the Hopf surface ${tex`(\mathbb{C}^2 \setminus 0)/\langle z \mapsto 2z\rangle \cong S^1 \times S^3`}, a compact non-Kähler manifold obtained by dividing a non-compact one by a contraction, applied here fibre by fibre. The <a href="${BASE}deep/hopfsurface/">Hopf surface page</a> goes through that case, and the logarithmic transforms of section 13, one dimension down.</p>
				<p>In the manuscript the same tori appear through their periods. The lattice of the fibre is spanned by the columns of</p>
				${texBlock`\Pi(z) = \begin{pmatrix} 6\mu(z) & \tau(z) & 1 & 0 \\ \beta(z) & \mu(z) & 0 & 1 \end{pmatrix},`}
				<p>where ${tex`z`} is a coordinate on the universal cover of ${tex`\mathbb{P}^1 \setminus \{0, 1, \infty\}`}. In Engel's words, ${tex`\tau`} is the period of the elliptic fibration, ${tex`\mu`} encodes the third period, from the circle of the ${tex`\mathbb{C}^*`}-bundle, and ${tex`\beta`} the fourth, from the quotient by ${tex`\Z`}. The manuscript proves that such functions exist with the right transformation laws (its Theorem 3.4).</p>
				<p>These tori are not abelian varieties. A complex torus is algebraic when it carries a line bundle whose Chern class is a positive definite Hermitian form (the Riemann relations). The manuscript shows (§9) that the Néron–Severi group of a very general fibre is generated by a single class whose Hermitian form has signature ${tex`(1, 1)`}, so no line bundle on it is positive and it has no nonconstant meromorphic functions. The threefold is non-algebraic already in its fibres.</p>
				<p>The scalar ${tex`u`} is a genuine parameter: different ${tex`u`} give different complex manifolds. It ranges over a small punctured disc, and it is the one continuous modulus of the construction.</p>
			</section>

			<section id="cusp">
				<h2><small>12</small>The fibre at infinity</h2>
				<p>${tex`X^\circ(u)`} lives over ${tex`\mathbb{P}^1 \setminus \{\infty\}`}, because ${tex`\varphi`} vanishes over ${tex`\infty`}. Let ${tex`q`} be a coordinate on the base with ${tex`q = 0`} at ${tex`t = \infty`}. Near the node the elliptic curve is a Tate curve, ${tex`E_q = \mathbb{C}^*/q^{\Z}`}: an annulus with its boundary circles glued, growing longer as ${tex`q \to 0`}. Pulling ${tex`M^\times`} back to ${tex`\mathbb{C}^*`} makes it ${tex`(\mathbb{C}^*)^2`} with coordinates ${tex`(z, w)`}, and the torus over ${tex`q`} is the quotient by two commuting maps (Engel's Proposition 2.7):</p>
				${texBlock`(z, w) \mapsto (c_1 q\,z,\ c_2\,w) \quad\text{(the Tate period)}, \qquad (z, w) \mapsto (c_3\,z,\ c_4 q\,w) \quad\text{(the action of } \Z\text{)},`}
				<p>with ${tex`c_i`} holomorphic and nonzero at ${tex`q = 0`}. The ${tex`q`} in the second map is the simple zero of ${tex`\varphi`}. Each generator stretches one coordinate direction by ${tex`q`}, and the matrix of exponents ${tex`\left(\begin{smallmatrix}1 & 0\\ 0 & 1\end{smallmatrix}\right)`} is unimodular. This is the setting of <b>Mumford's construction</b> (1972) of degenerating abelian varieties. Take the plane ${tex`\R^2`} with a ${tex`\Z^2`}-periodic tiling by lattice triangles, place it at height 1 in ${tex`\R^3`}, and take the cone over it: a fan with infinitely many cones, defining an infinite toric threefold with a map to the ${tex`q`}-line. Over ${tex`q \ne 0`} its fibre is ${tex`(\mathbb{C}^*)^2`}. The group ${tex`\Z^2`} acts on everything, and the quotient is a family whose fibres over ${tex`q \ne 0`} are the tori above and whose fibre over ${tex`q = 0`} is compact.</p>
				<div id="fig-mumford"></div>
				<p>The new fibre ${tex`W`} is a reduced, irreducible surface with normal crossings: locally ${tex`q`} is ${tex`z_1`}, ${tex`z_1z_2`} or ${tex`z_1z_2z_3`}. It is not normal, since it meets itself along the three glued curves, a point that matters in section 17. The result of the filling is a compact complex threefold ${tex`X(u) \to \mathbb{P}^1`}, a family of 2-tori with a holomorphic section and three singular fibres (Engel's Propositions 2.8 and 2.9). It is far from a sphere. The covering ${tex`M^\times \to X^\circ(u)`} extends over ${tex`W`}, so ${tex`\pi_1(X(u))`} maps onto ${tex`\Z`}.</p>
			</section>

			<section id="log">
				<h2><small>13</small>Logarithmic transforms</h2>
				<p>The remaining topology is removed by an operation Kodaira introduced for elliptic surfaces in the 1960s. Its simplest form: take a disc times an elliptic curve, ${tex`\Delta \times E`}, and divide by the cyclic group generated by</p>
				${texBlock`(s, x) \mapsto (\zeta_m s,\ x + a), \qquad \zeta_m = e^{2\pi i/m}, \quad a \in E \text{ of order } m.`}
				<p>The action is free, because a translation has no fixed points, so the quotient is smooth. It maps to a disc by ${tex`t = s^m`}. Over ${tex`t \ne 0`} the fibre is ${tex`E`} again, but the central fibre is ${tex`E/\langle a\rangle`} covered ${tex`m`} times by its neighbours: a <b>multiple fibre</b>. Away from the centre the quotient is isomorphic to the product family, by translating with the multivalued section ${tex`\sigma(s) = \tfrac{\log s}{2\pi i}\, m a`}, whose branches differ by lattice vectors. So one can cut a fibre out of any elliptic fibration and glue this model in its place. The complex structure is unchanged elsewhere, but the topology changes: Dolgachev's simply connected surfaces are rational elliptic surfaces with two such fibres of coprime multiplicities. The 2026 construction is the same idea one dimension up, with multiplicities 3 and 4.</p>
				<p>Near ${tex`t = 0`}, substitute ${tex`t = s^3`}. By the potential good reduction of section 10, the family of 2-tori over the ${tex`s`}-disc has a smooth model ${tex`X'`} whose central fibre is an abelian surface ${tex`F_0 = (\tilde E_\triangle \times E_0')/\mu_3`}, where ${tex`E_0'`} is the elliptic curve ${tex`\mathbb{C}^*/\langle u\varphi\rangle`} made from the fibre direction of ${tex`M`} (Engel's Corollaries 3.2 and 3.3). The cube roots of unity act on ${tex`X'`} by a map ${tex`\rho`} covering ${tex`s \mapsto \zeta_3 s`}, and ${tex`X'/\rho`} is the original family away from the centre. Now choose a translation ${tex`a_0`} of order 3 that is fixed by the monodromy, ${tex`a_0 \in \tfrac13\Lambda^{T_0}/\Lambda^{T_0}`}, and twist:</p>
				${texBlock`\tilde\rho(x) = \rho(x) + a_0, \qquad \sigma_{a_0}(s) = \frac{\log s}{2\pi i}\, 3a_0 .`}
				<p>Translation by ${tex`\sigma_{a_0}`} carries ${tex`\rho`} to ${tex`\tilde\rho`} (Engel's Lemma 3.6), so the two quotients agree over the punctured disc and ${tex`X'/\tilde\rho`} can be glued in. If ${tex`a_0`} moves the circle coordinate ${tex`\psi`} by a third of a turn, ${tex`\tilde\rho`} has no fixed points and the new threefold is smooth. Its fibre over ${tex`t = 0`} is ${tex`F_0/\tilde\rho`} with multiplicity 3: a <b>bielliptic surface</b>, a free quotient of a product of two elliptic curves, of Bagnera–de Franchis type ${tex`\mu_3 \times \mu_3`}. The same is done at ${tex`t = 1`} with ${tex`t - 1 = s^4`}, a translation ${tex`a_1`} of order 4 and a bielliptic fibre of type ${tex`\mu_2 \times \mu_4`} with multiplicity 4. The result is</p>
				${texBlock`Y = X(u, a_0, a_1) \;\longrightarrow\; \mathbb{P}^1 ,`}
				<p>a compact complex threefold with general fibre a 2-torus, a triple fibre, a quadruple fibre and the glued hexagon. The two translations are discrete parameters, and everything now depends on choosing them well.</p>
			</section>

			<section id="monodromy">
				<h2><small>14</small>Monodromy on ℤ⁴</h2>
				<p>The topology of a torus fibration is carried by one lattice and the way it is transported around the special points. Let ${tex`\Lambda = H_1(\text{fibre}, \Z) \cong \Z^4`}. It inherits a filtration from the construction,</p>
				${texBlock`\Z\,\delta_0 \;\subset\; \Lambda^\times = \pi_1(M_t^\times) \;\subset\; \Lambda, \qquad \psi : \Lambda \to \Lambda/\Lambda^\times = \Z,`}
				<p>where ${tex`\delta_0`} is the circle of the ${tex`\mathbb{C}^*`}-bundle, ${tex`\Lambda^\times/\Z\delta_0`} is the lattice of the elliptic curve, and ${tex`\psi`} records the last period, the one created by the ${tex`\Z`}-action. Near ${tex`t = 0`} the smooth fibre ${tex`F_0`} gives an explicit basis: ${tex`e_1 = (1, 0)`} and ${tex`e_2 = (\rho, 0)`} span the hexagonal lattice with ${tex`\rho = e^{2\pi i/3}`}, ${tex`\delta_0 = (0, 1)`}, ${tex`e_4 = (0, \tau(E_0'))`}, and the quotient by ${tex`\mu_3`} adjoins ${tex`e_3 = \tfrac13(2 + \rho,\, 1)`}, so that ${tex`\delta_0 = -2e_1 - e_2 + 3e_3`}. The monodromy ${tex`T_0`} is multiplication by ${tex`\rho`} on the first factor. Near ${tex`t = 1`} there is a similar basis ${tex`(f_1, \dots, f_4)`} with ${tex`T_1`} acting as ${tex`-i`}. The two bases are related by an integer matrix ${tex`C`}, and ${tex`T_\infty = (T_0T_1)^{-1}`} because a loop around all three points is contractible. Engel's Theorem 5.1 determines ${tex`C`} by requiring that ${tex`T_\infty`} be the monodromy of the Mumford degeneration of section 12.</p>
				<div id="fig-monodromy"></div>
				<p>Three facts from the list carry the rest of the proof. First, ${tex`\psi`} is the only homomorphism ${tex`\Lambda \to \Z`} invariant under the monodromy. Second, ${tex`N = T_\infty - 1`} has image ${tex`\langle e_1 - e_3,\ e_3 - e_2\rangle`}, the two <b>vanishing cycles</b>: the loops in a nearby torus that shrink to points on ${tex`W`}. Third, the vanishing cycles together with their images under ${tex`T_0`} span all of ${tex`\ker\psi = \langle e_1, e_2, e_3\rangle`}.</p>
			</section>

			<section id="pi1">
				<h2><small>15</small>Killing the fundamental group</h2>
				<p>Let ${tex`U = \mathbb{P}^1 \setminus \{0, 1, \infty\}`} and let ${tex`J`} be the part of ${tex`Y`} over ${tex`U`}. Since the torus bundle ${tex`J \to U`} has a section, ${tex`\pi_1(J) = \Lambda \rtimes \pi_1(U)`}, with the free group ${tex`\pi_1(U) = \langle x_0, x_1\rangle`} acting on ${tex`\Lambda`} by ${tex`T_0, T_1`}. Gluing in the three special fibres adds relations (van Kampen), in three steps.</p>
				<p><b>The fibre at ${tex`\infty`}.</b> The vanishing cycles become trivial, and so does everything conjugate to them. By the third fact above that is all of ${tex`\ker\psi`}. What remains of ${tex`\Lambda`} is an infinite cyclic group generated by the image ${tex`c`} of ${tex`e_4`}, and ${tex`c`} is central because ${tex`\psi`} is invariant. The section extends across ${tex`W`}, so the loop around ${tex`\infty`} dies as well: ${tex`x_0x_1 = 1`}.</p>
				<p><b>The multiple fibres.</b> A loop that runs three times around ${tex`t = 0`} lifts to a closed loop in ${tex`X'`}, where it can be contracted, except that the twist has moved its endpoint by ${tex`3a_0`}. So ${tex`x_0^3 = c^m`} with ${tex`m = 3\psi(a_0)`}, and likewise ${tex`x_1^4 = c^n`} with ${tex`n = 4\psi(a_1)`}. Altogether (Engel's Proposition 6.1)</p>
				${texBlock`\pi_1(Y) = \big\langle\, c, x_0, x_1 \;\big|\; c \text{ central},\ x_0x_1 = 1,\ x_0^3 = c^m,\ x_1^4 = c^n \,\big\rangle \;\cong\; \Z/|4m + 3n| .`}
				<p>The group is abelian, generated by ${tex`x_0`} and ${tex`c`} with relation matrix ${tex`\left(\begin{smallmatrix}3 & -m\\ -4 & -n\end{smallmatrix}\right)`} of determinant ${tex`-(4m + 3n)`}. For ${tex`m = 1`}, ${tex`n = -1`} the relations read ${tex`x_0^3 = c = x_0^4`}, so ${tex`x_0 = 1`} and then ${tex`c = 1`}: the threefold is simply connected. Without the twists, ${tex`m = n = 0`}, the class ${tex`c`} would have infinite order.</p>
				<div id="fig-twists"></div>
				<p>The number ${tex`4m + 3n`} has a classical meaning, which the manuscript points out and Engel develops in his Remark 8.3. In each fibre, collapse the three-dimensional subtorus spanned by ${tex`\ker\psi`}. What is left of a general fibre is a circle, and ${tex`Y \to \mathbb{P}^1`} becomes a circle fibration over the sphere with two exceptional fibres of multiplicities 3 and 4: a Seifert fibred 3-manifold ${tex`Q`}. Its first homology has order ${tex`|4m + 3n|`} by the classical formula for Seifert invariants, and it is the 3-sphere exactly when that order is 1. So the six-sphere comes with a map</p>
				${texBlock`S^6 \cong Y \;\longrightarrow\; S^3 \;\longrightarrow\; S^2 = \mathbb{P}^1,`}
				<p>and the second arrow is the fibration drawn below. It is a cousin of the Hopf fibration ${tex`\lambda\cdot(z, w) = (\lambda z, \lambda w)`} in the lab's <a href="${HOPF_LAB}">Hopf demo</a>, with weights 3 and 4 in place of 1 and 1.</p>
				<div id="fig-seifert"></div>
			</section>

			<section id="homology">
				<h2><small>16</small>A homology sphere</h2>
				<p>The Euler number is immediate. It is additive over the fibres; a 2-torus has Euler number 0, and so do the two bielliptic surfaces, which are free quotients of tori. Only ${tex`W`} contributes, and ${tex`e(Y) = e(W) = 2`}, the Euler number of ${tex`S^6`}.</p>
				<p>For the homology groups themselves Engel uses the Leray spectral sequence of ${tex`f : Y \to \mathbb{P}^1`}. Write ${tex`V = \operatorname{Hom}(\Lambda, \Z)`}, so that the degree-${tex`k`} cohomology of a torus fibre is ${tex`\wedge^k V`}. A class on one fibre spreads to a section of ${tex`R^kf_*\Z`} over the whole base when it is invariant under the monodromy and extends across each special fibre. The invariants are small: one class in each degree,</p>
				${texBlock`(V)^{\pi_1} = \Z\,\psi, \qquad (\wedge^2 V)^{\pi_1} = \Z\,\xi, \qquad (\wedge^3 V)^{\pi_1} = \Z\,\theta, \qquad \xi = 3e_1^*{\wedge}e_2^* + e_1^*{\wedge}e_3^* - 2e_2^*{\wedge}e_3^* - 2e_3^*{\wedge}e_4^*, \quad \theta = \xi\wedge\psi .`}
				<p>Across a multiple fibre only some multiples extend. A class on ${tex`F_0`} comes from the bielliptic surface ${tex`F_0/\tilde\rho`} only if it is compatible with the twist, and Engel's Lemma 7.4 finds the indices by comparing intersection forms: 3, 1, 1 at ${tex`t = 0`} and 4, 2, 2 at ${tex`t = 1`} for ${tex`\psi, \xi, \theta`}, and no condition at ${tex`\infty`}.</p>
				<div id="fig-leray"></div>
				<p>The first differential is the same number as before. ${tex`12\psi`} extends over each special fibre separately, and ${tex`d_2(12\psi)`} measures the failure of these local extensions to fit together: ${tex`12\psi(3a_0)/3 + 12\psi(4a_1)/4 = 4m + 3n = p`}. The other two differentials follow from this one, because the spectral sequence is multiplicative and ${tex`\xi\wedge\psi = \theta`}. With ${tex`|p| = 1`}:</p>
				${texBlock`H^k(Y; \Z) = \begin{cases} \Z, & k = 0, 6,\\ 0, & 1 \le k \le 5. \end{cases}`}
				<p>Together with ${tex`\pi_1(Y) = 1`} and the recognition theorem of section 9, this is Engel's Theorem 4.1: for every sufficiently small ${tex`u \ne 0`}, ${tex`Y`} is a compact complex manifold diffeomorphic to ${tex`S^6`}. The manuscript reaches the same groups twice, by a Mayer–Vietoris argument with explicit cell structures and by its own Leray computation, and finds ${tex`H_*(Y; \Z) = (\Z, \Z/p, \Z/p, \Z/p, \Z/p, 0, \Z)`} for every admissible choice of twists (its Theorem 7.22).</p>
			</section>

			<section id="invariants">
				<h2><small>17</small>The complex geometry of the result</h2>
				<p class="lead">Section 7 listed the invariants one would compute for a complex ${tex`S^6`} if one existed. For this one, most of them are now computed.</p>
				<p><b>Meromorphic functions.</b> The map ${tex`f : Y \to \mathbb{P}^1`} is holomorphic, so ${tex`t \circ f`} is a nonconstant meromorphic function on a complex six-sphere. The manuscript proves there are essentially no others: every meromorphic function on ${tex`Y`} is a rational function of ${tex`t`}, because the very general fibre has none of its own. The <b>algebraic dimension</b>, the number of algebraically independent meromorphic functions, is ${tex`a(Y) = 1`}. A projective threefold has ${tex`a = 3`}.</p>
				<p><b>Hodge numbers.</b> From the direct images ${tex`f_*\mathcal{O} = \mathcal{O}`}, ${tex`R^1f_*\mathcal{O} = \mathcal{O} \oplus \mathcal{O}(-1)`}, ${tex`R^2f_*\mathcal{O} = \mathcal{O}(-1)`} the manuscript obtains ${tex`h^{0,1} = 1`}, ${tex`h^{0,2} = h^{0,3} = 0`}, and it shows that there are no holomorphic forms, ${tex`h^{1,0} = h^{2,0} = h^{3,0} = 0`}. These agree with the constraints Huckleberry, Kebekus and Peternell had derived in 2000 for any complex ${tex`S^6`}, such as ${tex`h^{0,1} = h^{0,2} + 1`}.</p>
				<div id="fig-hodge"></div>
				<p><b>Line bundles and symmetries.</b> Since ${tex`H^1(Y; \Z) = H^2(Y; \Z) = 0`}, the exponential sequence gives ${tex`\operatorname{Pic}(Y) \cong H^1(Y, \mathcal{O}) \cong \mathbb{C}`}: a one-parameter family of holomorphic line bundles, every one of them topologically trivial. The canonical bundle is ${tex`K_Y = f^*\mathcal{O}(-1) \otimes \mathcal{O}(2S_2)`}, with ${tex`S_2`} the reduced fibre over ${tex`t = 1`}, and it is not a torsion element of this group. The Chern numbers are ${tex`c_1c_2 = 0`} and ${tex`c_3 = 2`}. There is one holomorphic vector field up to scale, generating ${tex`\operatorname{Aut}^0(Y) \cong \mathbb{C}^*`}: the scaling of the fibres of ${tex`M^\times`}, which survives every step of the construction. Its fixed points form one of the three double curves of ${tex`W`}.</p>
				<p><b>An exotic projective space.</b> Blowing up a point of a complex threefold replaces it by a copy of ${tex`\mathbb{P}^2`}, and changes the underlying manifold by a connected sum with ${tex`\mathbb{CP}^3`} (orientation reversed). Blowing up a point of ${tex`Y`} therefore gives a complex structure on the manifold ${tex`S^6 \,\#\, \overline{\mathbb{CP}^3}`}, which is ${tex`\mathbb{CP}^3`}. It is not the usual projective space, since the algebraic dimension is unchanged by blowing up and is 1 here, not 3. This consequence of a complex ${tex`S^6`} was known long before one was found; it is in the title of the paper of Huckleberry, Kebekus and Peternell.</p>
				<p><b>A conflict with the literature.</b> Campana, Demailly and Peternell (1998) had concluded that a compact complex threefold with ${tex`b_2 = 0`} and a nonconstant meromorphic function has ${tex`c_3 = 0`}, so that a complex ${tex`S^6`} would have ${tex`a = 0`}. A lemma in that paper was later found to be incorrect, and their 2020 corrigendum re-proved the conclusion in two cases; its Corollary 2.3 states that a threefold homeomorphic to ${tex`S^6`} has ${tex`a = 0`}. The new threefold has ${tex`b_2 = 0`}, ${tex`a = 1`} and ${tex`c_3 = 2`}. In the manuscript's words, “the two statements cannot both be correct”. Its last section argues that the corrigendum's proof does not apply at the fibre ${tex`W`}: the argument passes to the normalisation of each singular fibre, and needs ${tex`R^2f_*(T_Y \otimes L) = 0`} for some line bundle ${tex`L`}, whereas on ${tex`Y`} this sheaf is nonzero for every ${tex`L`}, because of a section that exists only since ${tex`W`} is not normal. This page records the disagreement and has not examined either argument. The existence of ${tex`f`} alone, which Engel's paper establishes independently, already gives ${tex`a(Y) \ge 1`}.</p>
			</section>

			<section id="status">
				<h2><small>18</small>What has been checked</h2>
				<p>As of mid-November 2026 nothing here has appeared in a refereed journal. The evidence is of four kinds, and they certify different things.</p>
				<table class="history">
					<tr><th>Date</th><th>What</th><th>What it establishes</th></tr>
					<tr><td>23–24 Aug</td><td>${ext(MANUSCRIPT, 'The manuscript')}, 108 pages, by “Claude and L. Alpöge”</td><td class="bound" style="white-space:normal">The full claim: the threefold, its topology, its invariants, the conflict with the 1998 and 2020 papers. Unpublished. Engel notes that the nature of the interaction between Alpöge and Claude is not documented</td></tr>
					<tr><td>27–30 Aug</td><td>${ext(LEAN, 'Lean formalization')} by Boris Alexeev, based on the manuscript</td><td class="bound" style="white-space:normal">One sentence, machine-checked: the unit sphere in ${tex`\R^7`} has an atlas of charts in ${tex`\mathbb{C}^3`} with holomorphic transition maps</td></tr>
					<tr><td>29 Sep</td><td>${ext(ENGEL, 'Engel, <i>Complex structures on S⁶</i>')}, arXiv:2609.38442</td><td class="bound" style="white-space:normal">An independent, self-contained proof that ${tex`Y`} is a compact complex threefold diffeomorphic to ${tex`S^6`}. A preprint; drafted with ChatGPT and verified by the author, who takes responsibility for it</td></tr>
					<tr><td>Sep–Nov</td><td>Follow-up papers by Wang, Chen, and Du–Guo–Kusakabe–Xie</td><td class="bound" style="white-space:normal">The method reproduces and extends (section 19). Wang's variant is proved without relying on the manuscript; the other two use its identification with ${tex`S^6`}</td></tr>
				</table>
				<p>The statement the Lean proof certifies, in the repository's <code>Challenge.lean</code> (adapted from the Formal Conjectures project's version of MathOverflow question 1973), is:</p>
				<pre class="s6-lean">abbrev unitSphere (n : ℕ) :=
  Metric.sphere (0 : EuclideanSpace ℝ (Fin (n + 1))) 1

theorem mathoverflow_1973 :
    ∃ atlas : ChartedSpace (EuclideanSpace ℂ (Fin 3)) (unitSphere 6),
      letI := atlas
      IsManifold 𝓘(ℂ, EuclideanSpace ℂ (Fin 3)) 1 (unitSphere 6)</pre>
				<p>Read literally: the set of unit vectors in ${tex`\R^7`}, with its usual topology, can be covered by charts that are homeomorphisms onto open sets of ${tex`\mathbb{C}^3`}, such that the changes of chart are once complex-differentiable. Over ${tex`\mathbb{C}`} that is the same as holomorphic. The definitions match the classical ones. Two things the statement leaves out are harmless or deliberate. It does not ask the atlas to be compatible with the standard smooth structure, but in dimension 6 a smooth manifold homeomorphic to the sphere is diffeomorphic to it (${tex`\Theta_6 = 0`} again). And it says nothing about the fibration, the algebraic dimension, the Hodge numbers or the family: those rest on the two papers. The repository runs the proof through an independent checker with only Lean's three standard axioms permitted. The solution file is 13 MB; this page has not rebuilt it.</p>
				<p>Press coverage reflects the same picture. ${ext(QUANTA, 'Quanta')} (10 September) reported that experts expected a consensus to take time, that early signs pointed to the result being correct, and that the manuscript was hard to read. ${ext(SCIAM, 'Scientific American')} (24 September) reported an emerging view among geometers that the construction is plausible, and criticism that the announcement did not say how the manuscript was produced. The ${ext(NLAB, 'nLab')} still describes the manuscript as a proof proposal and the Lean check as claimed.</p>
				<div class="columns">
					<div class="panel" style="--c: var(--green)">
						<h3>Recomputed on this page</h3>
						<ul>
							<li>${tex`\Delta`}, ${tex`j = 1728t`} and the fibre types ${tex`\mathrm{IV}^*, \mathrm{III}, \mathrm{I}_1`}</li>
							<li>the multiples ${tex`nP`}, their heights ${tex`n^2/6`}, and ${tex`\deg \operatorname{Hom}(t_{6P}^*M, M) = 1`}</li>
							<li>orders of ${tex`T_0, T_1`}; the vanishing cycles; uniqueness of ${tex`C`} up to the stated freedom</li>
							<li>the invariants ${tex`\psi, \xi, \theta`}, the coinvariants, ${tex`[\xi] = 12`}, and ${tex`H^1(\mathbb{P}^1, j_*\wedge^kV) = 0`}</li>
							<li>${tex`|\pi_1| = |4m + 3n|`} from the Smith normal form</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--blue)">
						<h3>Taken from the papers</h3>
						<ul>
							<li>that the quotient, the toric filling and the twisted quotients are complex manifolds</li>
							<li>the good-reduction fibres and the bases of ${tex`\Lambda`} (Engel's Proposition 3.1, Theorem 5.1)</li>
							<li>the extension indices at the bielliptic fibres and the differentials ${tex`d_2`}</li>
							<li>every complex-analytic invariant of section 17</li>
							<li>the theorems of Smale and Kervaire–Milnor</li>
						</ul>
					</div>
				</div>
				<p>The page's computations are a consistency check on the published integers. They are not an audit of either proof.</p>
			</section>

			<section id="open">
				<h2><small>19</small>Open questions</h2>
				<p>The object is three months old, and most questions about it are open. These are the ones raised in the papers so far.</p>
				<p><b>How many complex structures?</b> The construction has a continuous parameter. Du, Guo, Kusakabe and Xie (${ext(DGKX, 'manuscript, 24 September')}) determine the biholomorphism classes in the manuscript's period family: two admissible parameters ${tex`c_0, c_0'`} give the same complex manifold exactly when ${tex`c_0' - c_0 \in 2\Z`}. Granting the identification with ${tex`S^6`}, that is uncountably many pairwise non-isomorphic complex structures on ${tex`S^6`}, where ${tex`S^2`} has exactly one. Whether there are complex structures on ${tex`S^6`} outside this family is unknown.</p>
				<p><b>Oka properties.</b> The same authors, and independently Zhangchi Chen (${ext(CHEN, 'arXiv:2609.26706')}), prove that every member of the family is an Oka manifold: holomorphic maps into it from Stein manifolds are as flexible as topology allows. Chen states the consequence for ${tex`S^6`} conditionally on the manuscript's identification of the manifold.</p>
				<p><b>The missing Hodge number.</b> ${tex`h^{1,2}`} is not computed; the manuscript expects 1. It requires the sheaves of relative differentials along the three singular fibres.</p>
				<p><b>The limit ${tex`u \to 0`}.</b> The family over the punctured ${tex`u`}-disc is a smooth bundle of six-spheres with varying complex structure. Engel conjectures (8.2) that the untwisted family ${tex`X(u)`} has a flat limit at ${tex`u = 0`}: the ${tex`\mathbb{P}^1`}-bundle ${tex`\mathbb{P}_S(\mathcal{O} \oplus M)`} with its zero and infinity sections glued by ${tex`t_{6P}`}. What the six-spheres themselves degenerate to is less clear.</p>
				<p><b>A period map.</b> The fibres are not abelian varieties, but they carry the invariant class ${tex`\xi`}, of type (1,1), whose Hermitian form has signature (1,1). That gives a period map from the thrice-punctured sphere to a quotient of ${tex`\mathrm{Sp}_4(\R)/\mathrm{U}(1,1)`}, on which the full integral symplectic group does not act properly discontinuously. Engel reports a suggestion of Klingler that the monodromy group, which lies in a parabolic subgroup, might.</p>
				<p><b>Which 6-manifolds arise?</b> The recipe (an elliptic surface with a section, a line bundle of fibre degree 0, a translation, a Mumford filling, logarithmic transforms) is general. Zichang Wang (${ext(WANG, 'arXiv:2609.11541')}) starts from the fibres ${tex`\mathrm{IV}^*, \mathrm{I}_2, \mathrm{I}_1, \mathrm{I}_1`} and obtains a simply connected complex threefold with ${tex`H_2 = H_3 = \Z/2`}: a rational homology sphere that is not a sphere. The other cells of Figure 14 give more. Engel's ${ext(EXPLORER, 'Threefold Explorer')} automates the van Kampen and Mayer–Vietoris computations for the whole class; Quanta reports that he expects a zoo of examples.</p>
				<p><b>The octonions.</b> The space of almost complex structures on ${tex`S^6`} with a given orientation is connected, so the new ${tex`J`}, moved to the round sphere by some diffeomorphism, can be deformed through almost complex structures to the octonionic one of Part I. Nobody has an explicit diffeomorphism, a formula for ${tex`J`}, or a path. The octonionic structure has ${tex`G_2`} as its symmetry group; the new one has ${tex`\mathbb{C}^*`}.</p>
				<p><b>Beyond the sphere.</b> Yau asked whether every compact almost complex manifold of real dimension at least 6 admits a complex structure. ${tex`S^6`} was the best-known candidate for a counterexample. No counterexample is known.</p>
			</section>

			<section id="sources">
				<h2><small>20</small>Sources</h2>
				<ol class="sources">
					<li>Claude and L. Alpöge, ${ext(MANUSCRIPT, '<i>A compact complex threefold fibred by tori over the projective line, and the six-sphere</i>')} (cover title: <i>The (3, 4, ∞) modular family of 2-tori, completed at its three special points, is a complex structure on S⁶</i>), manuscript, 108 pp., August 2026; pinned by checksum.</li>
					<li>P. Engel, ${ext(ENGEL, '<i>Complex structures on S⁶</i>')}, arXiv:2609.38442v1, 29 September 2026: the source for sections 10 to 16; pinned by checksum.</li>
					<li>B. Alexeev, ${ext(LEAN, 'plby/HopfProblem')}, Lean 4 formalization, pinned at commit 9ac8a45 (27 August 2026).</li>
					<li>Z. Wang, ${ext(WANG, 'A complex structure on a rational homology six-sphere with two-torsion')}, arXiv:2609.11541v2. Z. Chen, ${ext(CHEN, 'Conditional Oka complex structures of the six-sphere')}, arXiv:2609.26706v2. Y.-H. Du, B. Guo, Y. Kusakabe, S.-Y. Xie, ${ext(DGKX, 'Oka geometry and deformations of torus-fibred complex six-spheres')}, manuscript, 24 September 2026 (cited here through Chen's paper).</li>
					<li>F. Campana, J.-P. Demailly, T. Peternell, The algebraic dimension of compact complex threefolds with vanishing second Betti number, Compositio Math. 112 (1998), 77–91; Corrigendum, Compositio Math. 156 (2020), 679–696. A. Huckleberry, S. Kebekus, T. Peternell, Group actions on S⁶ and complex structures on ℙ³, Duke Math. J. 102 (2000), 101–124. Cited as described in the manuscript.</li>
					<li>K. Kodaira, On the structure of compact complex analytic surfaces I, Amer. J. Math. 86 (1964). D. Mumford, An analytic construction of degenerating abelian varieties over complete rings, Compositio Math. 24 (1972). T. Shioda, On the Mordell–Weil lattices, Comment. Math. Univ. St. Pauli 39 (1990). K. Oguiso, T. Shioda, The Mordell–Weil lattice of a rational elliptic surface, ibid. 40 (1991). P. Orlik, <i>Seifert Manifolds</i>, Lecture Notes in Math. 291 (1972).</li>
					<li>S. Smale, Generalized Poincaré's conjecture in dimensions greater than four, Ann. of Math. 74 (1961). M. Kervaire, J. Milnor, Groups of homotopy spheres I, Ann. of Math. 77 (1963).</li>
					<li>Reporting: ${ext(QUANTA, 'Quanta Magazine')}, 10 September 2026; ${ext(SCIAM, 'Scientific American')}, 24 September 2026; ${ext(NLAB, 'nLab, Hopf problem')}.</li>
					<li>A. Newlander, L. Nirenberg, Complex analytic coordinates in almost complex manifolds, Ann. of Math. 65 (1957).</li>
					<li>A. Borel, J.-P. Serre, Groupes de Lie et puissances réduites de Steenrod, Amer. J. Math. 75 (1953). A. Kirchhoff, C. R. Acad. Sci. Paris 225 (1947).</li>
					<li>C. LeBrun, ${ext(LEBRUN, `Orthogonal complex structures on ${tex`S^6`}`)}, Proc. AMS 101 (1987), free at the AMS and pinned by checksum. A. Blanchard, Recherche de structures analytiques complexes sur certaines variétés, C. R. Acad. Sci. Paris 236 (1953).</li>
					<li>R. L. Bryant, Submanifolds and special structures on the octonians, J. Differential Geom. 17 (1982). R. L. Bryant, ${ext(BRYANT, 'S.-S. Chern’s study of almost-complex structures on the six-sphere')} (2014; pinned at arXiv:1405.3405v2, 2021).</li>
					<li>I. Agricola, G. Bazzoni, O. Goertsches, P. Konstantis, S. Rollenske, ${ext(HISTORY, 'On the history of the Hopf problem')}, Differential Geom. Appl. 57 (2018), pinned at arXiv:1708.01068v1: the source for the dates in the history section, including Hopf's 1948 paper, Kirchhoff, the 1951 non-integrability proofs and Blanchard's priority over LeBrun.</li>
					<li>J. C. Baez, The octonions, Bull. AMS 39 (2002). J. H. Conway, D. A. Smith, <i>On Quaternions and Octonions</i> (2003).</li>
					<li>M. Atiyah, ${ext(ATIYAH, 'The non-existent complex 6-sphere')}, arXiv:1610.09366v2. G. Etesi, Complex structure on the six dimensional sphere from a spontaneous symmetry breaking, J. Math. Phys. 56 (2015).</li>
					<li>R. Bott, J. Milnor, On the parallelizability of the spheres, Bull. AMS 64 (1958). M. Kervaire, Non-parallelizability of the n-sphere for n > 7, PNAS 44 (1958).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Checks run in the page and in <code>npm run test:s6</code>. Part I: the Cayley–Dickson laws on random integer vectors; the Fano table is antisymmetric, alternative and normed; derivations of ${tex`\mathbb{H}`} and ${tex`\mathbb{O}`} have dimensions 3 and 14 (Bareiss rank); ${tex`J^2 = -1`} on both spheres; the closed formula for ${tex`N_J`} agrees with the bracket definition by finite differences, vanishes on ${tex`S^2`}, and has ${tex`|N(e, f)| = 4`} at every sampled point of ${tex`S^6`}. Part II: the discriminant, ${tex`j`}-invariant and Kodaira types of ${tex`S`}; ${tex`6\langle nP, nP\rangle = n^2`} for ${tex`n \le 9`} in exact arithmetic over ${tex`\mathbb{Q}(t)`}; every matrix identity listed in Figure 13; the five-parameter family of gluings against the cusp condition; the Smith normal forms of Figure 14.</p>
			</section>
		</article>
	</div>
	${footHtml('s6')}`;

mountFigure('fig-ladder', ladderFigure);
mountFigure('fig-fano', fanoFigure);
mountFigure('fig-sieve', sieveFigure);
mountFigure('fig-curves', holomorphicFigure);
mountFigure('fig-nijenhuis', nijenhuisFigure);
mountFigure('fig-dolbeault', dolbeaultFigure);
mountFigure('fig-zerotwo', zeroTwoFigure);
mountFigure('fig-arrows', arrowsFigure);
mountFigure('fig-fibration', fibrationFigure);
mountFigure('fig-jline', jlineFigure);
mountFigure('fig-sections', sectionsFigure);
mountFigure('fig-mumford', mumfordFigure);
mountFigure('fig-monodromy', monodromyFigure);
mountFigure('fig-twists', twistsFigure);
mountFigure('fig-seifert', seifertFigure);
mountFigure('fig-leray', lerayFigure);
mountFigure('fig-hodge', hodgeFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
