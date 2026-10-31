import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/s6';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { arrowsFigure } from './figures/arrows';
import { dolbeaultFigure } from './figures/dolbeault';
import { fanoFigure } from './figures/fano';
import { holomorphicFigure } from './figures/holomorphic';
import { ladderFigure } from './figures/ladder';
import { nijenhuisFigure } from './figures/nijenhuis';
import { sieveFigure } from './figures/sieve';
import { zeroTwoFigure } from './figures/zerotwo';
import '../deep.css';
import './s6.css';

// Deep dive: Hopf's problem, whether the 6-sphere is a complex manifold. The
// timeline entry is an unverified August 2026 claim; the page explains the
// question from the quaternions and octonions up, computing the octonion
// table, G₂, the standard almost complex structure and its Nijenhuis tensor.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 's6')!;
mountNav('deep', 's6');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const WIKI_AI = 'https://en.wikipedia.org/wiki/List_of_mathematical_results_obtained_with_AI_assistance';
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
	['claim', 'The August 2026 claim'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#s6">Timeline 2026</a> · Deep dive · Geometry · 24 August 2026</p>
			<h1>Is the 6-sphere complex?</h1>
			<p class="dek">Only two spheres can turn every tangent vector by a right angle in a consistent way: ${tex`S^2`}, using quaternions, and ${tex`S^6`}, using octonions. On ${tex`S^2`} that rotation comes from complex coordinates. Whether ${tex`S^6`} has complex coordinates at all is a question Heinz Hopf asked in the 1940s, and in August 2026 someone claimed to have answered it. This page builds the octonions and their structure on ${tex`S^6`}, and computes the tensor that measures how far that structure is from being complex.</p>
			<dl class="facts">
				<dt>Question</dt><dd>Does ${tex`S^6`} admit an integrable almost complex structure, that is, the structure of a complex manifold?</dd>
				<dt>Known</dt><dd>${tex`S^6`} is almost complex (octonions); that structure is not integrable; no complex structure is compatible with the round metric (Blanchard 1953, rediscovered by LeBrun 1987)</dd>
				<dt>Claim</dt><dd>${entry.statement.replace(/\$S\^6\$/g, tex`S^6`)} ${entry.who}. ${entry.caveat}</dd>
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
				<p>The sphere ${tex`S^2`} is the Riemann sphere ${tex`\mathbb{C} \cup \{\infty\}`}. In higher dimensions, the spheres that can even be almost complex are found by topology, and there turns out to be exactly one more: ${tex`S^6`}. It has an almost complex structure, built from the octonions, which is <i>not</i> integrable. Whether some other ${tex`J`} on ${tex`S^6`} is integrable is Hopf's question, and it is open. Hirzebruch put it on his 1954 list of problems in differentiable and complex manifolds.</p>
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
				<p>Since ${tex`\bar\partial^2 = 0`}, the image of ${tex`\bar\partial`} lies in its kernel, and every complex manifold has <b>Dolbeault cohomology</b> ${tex`H^{p,q} = \ker \bar\partial / \operatorname{im} \bar\partial`} on ${tex`\Lambda^{p,q}`}. For the Riemann sphere ${tex`\mathbb{CP}^1`} the Hodge numbers ${tex`h^{p,q} = \dim H^{p,q}`} are ${tex`h^{0,0} = h^{1,1} = 1`} and ${tex`h^{1,0} = h^{0,1} = 0`}: the 2-sphere's Betti numbers ${tex`1, 0, 1`}, split by type. These are the invariants one would compute for a complex ${tex`S^6`} if one existed. (The lab's <a href="${BASE}lab/#forms">forms demo</a> shows real forms on triangulated surfaces, where there is only ${tex`d`}.)</p>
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
					<tr class="now"><td>2026</td><td>${entry.who}: claimed existence</td><td class="bound">announced, unverified</td></tr>
				</table>
				<p>What makes the problem hard is that the usual tools do not reach it. Characteristic classes are satisfied: ${tex`S^6`} <i>is</i> almost complex. There is no Kähler metric to give Hodge theory. Symmetric constructions are ruled out by LeBrun's theorem and the transitivity of ${tex`G_2`}. A complex structure, if it exists, would be a solution to a nonlinear first-order system on a 6-dimensional space with no evident symmetry to reduce it.</p>
			</section>

			<section id="claim">
				<h2><small>9</small>The August 2026 claim</h2>
				<p>The timeline records the claim as: <i>${entry.statement.replace(/\$S\^6\$/g, 'S⁶')}</i>, by ${entry.who}, with the caveat "${entry.caveat}" Nothing beyond that announcement is available to this page, and nothing on it should be read as supporting or refuting the claim. The figures show the standard octonionic structure, which is <i>not</i> what the claim is about.</p>
				<div class="columns">
					<div class="panel" style="--c: var(--green)">
						<h3>An existence proof must</h3>
						<ul>
							<li>produce an almost complex ${tex`J`} on ${tex`S^6`} with ${tex`N_J \equiv 0`} everywhere, or an atlas of ${tex`\mathbb{C}^3`} charts with holomorphic transitions</li>
							<li>avoid every orthogonal ${tex`J`} for the round metric (LeBrun) and every ${tex`G_2`}-invariant one</li>
							<li>give a compact complex threefold with ${tex`b_2 = 0`}, hence non-Kähler</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--blue)">
						<h3>What checking it would involve</h3>
						<ul>
							<li>verifying integrability globally, not on a chart or a dense open set</li>
							<li>checking that the manifold built is ${tex`S^6`} itself (in dimension 6 every homotopy sphere is standard, so homotopy type suffices), and not another manifold with similar invariants</li>
							<li>a formal statement whose definitions match the classical ones, a recurring issue on this site's <a href="${BASE}timeline/">timeline</a></li>
						</ul>
					</div>
				</div>
			</section>

			<section id="sources">
				<h2><small>10</small>Sources</h2>
				<ol class="sources">
					<li>The 2026 claim: ${ext(WIKI_AI, 'list of mathematical results obtained with AI assistance')}, as recorded in this site's timeline.</li>
					<li>A. Newlander, L. Nirenberg, Complex analytic coordinates in almost complex manifolds, Ann. of Math. 65 (1957).</li>
					<li>A. Borel, J.-P. Serre, Groupes de Lie et puissances réduites de Steenrod, Amer. J. Math. 75 (1953). A. Kirchhoff, C. R. Acad. Sci. Paris 225 (1947).</li>
					<li>C. LeBrun, ${ext(LEBRUN, `Orthogonal complex structures on ${tex`S^6`}`)}, Proc. AMS 101 (1987), free at the AMS and pinned by checksum. A. Blanchard, Recherche de structures analytiques complexes sur certaines variétés, C. R. Acad. Sci. Paris 236 (1953).</li>
					<li>R. L. Bryant, Submanifolds and special structures on the octonians, J. Differential Geom. 17 (1982). R. L. Bryant, ${ext(BRYANT, 'S.-S. Chern’s study of almost-complex structures on the six-sphere')} (2014; pinned at arXiv:1405.3405v2, 2021).</li>
					<li>I. Agricola, G. Bazzoni, O. Goertsches, P. Konstantis, S. Rollenske, ${ext(HISTORY, 'On the history of the Hopf problem')}, Differential Geom. Appl. 57 (2018), pinned at arXiv:1708.01068v1: the source for the dates in the history section, including Hopf's 1948 paper, Kirchhoff, the 1951 non-integrability proofs and Blanchard's priority over LeBrun.</li>
					<li>J. C. Baez, The octonions, Bull. AMS 39 (2002). J. H. Conway, D. A. Smith, <i>On Quaternions and Octonions</i> (2003).</li>
					<li>M. Atiyah, ${ext(ATIYAH, 'The non-existent complex 6-sphere')}, arXiv:1610.09366v2. G. Etesi, Complex structure on the six dimensional sphere from a spontaneous symmetry breaking, J. Math. Phys. 56 (2015).</li>
					<li>R. Bott, J. Milnor, On the parallelizability of the spheres, Bull. AMS 64 (1958). M. Kervaire, Non-parallelizability of the n-sphere for n > 7, PNAS 44 (1958).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Checks run in the page and in <code>npm run test:s6</code>: the Cayley–Dickson laws on random integer vectors; the Fano table is antisymmetric, alternative and normed; derivations of ${tex`\mathbb{H}`} and ${tex`\mathbb{O}`} have dimensions 3 and 14 (Bareiss rank); ${tex`J^2 = -1`} on both spheres; the closed formula for ${tex`N_J`} agrees with the bracket definition by finite differences, vanishes on ${tex`S^2`}, and has ${tex`|N(e, f)| = 4`} at every sampled point of ${tex`S^6`}.</p>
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

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
