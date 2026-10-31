import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { thumb } from '../../timeline/thumbs/spin';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { coverFigure } from './figures/cover';
import { d4Figure } from './figures/d4';
import { factorFigure } from './figures/factor';
import { trialityFigure } from './figures/triality';
import { twoFormsFigure } from './figures/twoforms';
import { viewerFigure } from './figures/viewer4d';
import '../deep.css';
import './spin.css';

// Foundations deep dive: the quaternion picture of rotations in dimensions 3,
// 4 and 8. Spin(3) = S³ acting by v ↦ q v q̄; Spin(4) = S³ × S³ acting by
// v ↦ q_L v q̄_R, derived and run on a random matrix; Λ² = Λ²₊ ⊕ Λ²₋ and
// instantons; the D₄ diagram and its order-3 symmetry; and triality from the
// octonions, g(xy) = g₁(x) g₂(y), with G₂ as the part where all three agree.

const BASE = import.meta.env.BASE_URL;
mountNav('deep', 'spin');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const BAEZ = 'https://arxiv.org/abs/math/0105155v4';
const BAEZ_24 = 'https://math.ucr.edu/home/baez/octonions/node7.html';
const VALETTE = 'https://arxiv.org/abs/2211.13480v1';
const DONALDSON = 'https://projecteuclid.org/journals/journal-of-differential-geometry/volume-18/issue-2/An-application-of-gauge-theory-to-four-dimensional-topology/10.4310/jdg/1214437665.full';

const SECTIONS: Sections = [
	['three', 'Rotations of space are unit quaternions'],
	['four', 'Rotations of four-space are pairs'],
	['angles', 'Two angles and Clifford translations'],
	['forms', 'Self-dual and anti-self-dual'],
	['special', 'Why four dimensions are special'],
	['d4', 'The diagram with three arms'],
	['octonions', 'Triality from the octonions'],
	['sources', 'Sources and checks'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow">Foundations · Geometry · Deep dive</p>
			<h1>Spin(4) = S³ × S³ and triality</h1>
			<p class="dek">A rotation of space is a unit quaternion, up to sign. A rotation of four-space is a <i>pair</i> of unit quaternions, one acting on each side, and that splitting of four-dimensional rotations into two independent halves is the reason four dimensions behave unlike any other. Eight dimensions have a different peculiarity: three different 8-dimensional spaces on which ${tex`\mathrm{Spin}(8)`} acts, which a symmetry called triality permutes and the octonions tie together. This page derives each step and computes it in the figures.</p>
			<dl class="facts">
				<dt>Spin(3)</dt><dd>${tex`S^3`}, the unit quaternions, acting on ${tex`\R^3 = \operatorname{Im}\H`} by ${tex`v \mapsto q v \bar q`}; two-to-one onto ${tex`\mathrm{SO}(3)`}</dd>
				<dt>Spin(4)</dt><dd>${tex`S^3 \times S^3`}, acting on ${tex`\R^4 = \H`} by ${tex`v \mapsto q_L v \bar q_R`}; so ${tex`\mathfrak{so}(4) = \mathfrak{su}(2) \oplus \mathfrak{su}(2)`}, the self-dual and anti-self-dual 2-forms</dd>
				<dt>Spin(8)</dt><dd>for every rotation ${tex`g`} of ${tex`\R^8 = \mathbb{O}`} there are rotations ${tex`g_1, g_2`} with ${tex`g(xy) = g_1(x)\,g_2(y)`}, unique up to a common sign; ${tex`g = g_1 = g_2`} cuts out ${tex`G_2`}</dd>
				<dt>Status</dt><dd>${ladderHtml(undefined)} Classical mathematics, 1850s–1980s; every number below is computed in the page or in <code>npm run test:spin</code></dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="three">
				<h2><small>1</small>Rotations of space are unit quaternions</h2>
				<p class="lead">Hamilton's quaternions ${tex`q = w + x\mathbf{i} + y\mathbf{j} + z\mathbf{k}`} multiply by ${tex`\mathbf{i}^2 = \mathbf{j}^2 = \mathbf{k}^2 = \mathbf{ijk} = -1`}. The conjugate is ${tex`\bar q = w - x\mathbf{i} - y\mathbf{j} - z\mathbf{k}`}, the norm satisfies ${tex`|q|^2 = q\bar q`}, and it is multiplicative: ${tex`|pq| = |p||q|`}.</p>
				<p>Identify space with the imaginary quaternions, ${tex`\R^3 = \operatorname{Im}\H`}. For a unit quaternion ${tex`q`} the map ${tex`R_q(v) = q v \bar q`} sends imaginary quaternions to imaginary quaternions, because ${tex`\overline{q v \bar q} = q \bar v \bar q = -q v \bar q`}, and it preserves length, because the norm is multiplicative. So ${tex`R_q`} is an orthogonal map of ${tex`\R^3`}. The unit quaternions form the 3-sphere ${tex`S^3`}, which is connected, and ${tex`R_1`} is the identity, so ${tex`\det R_q = +1`} for every ${tex`q`}: each ${tex`R_q`} is a rotation. Writing ${tex`q = \cos\theta + \sin\theta\,\mathbf{n}`} with ${tex`\mathbf n`} a unit imaginary quaternion, ${tex`R_q`} fixes ${tex`\mathbf{n}`} and turns the plane orthogonal to it by ${tex`2\theta`}. Every rotation has an axis and an angle, so every rotation arises. And ${tex`R_q`} is the identity exactly when ${tex`q`} commutes with every imaginary quaternion, that is, when ${tex`q`} is real: ${tex`q = \pm 1`}. Since ${tex`R_{pq} = R_p R_q`}, this gives</p>
				${texBlock`S^3 \big/ \{\pm 1\} \;\cong\; \mathrm{SO}(3), \qquad q \text{ and } -q \text{ give the same rotation.}`}
				<p>The sphere ${tex`S^3`} is simply connected and ${tex`\mathrm{SO}(3)`} is not, so ${tex`S^3`} is the universal cover of ${tex`\mathrm{SO}(3)`}. This double cover is called ${tex`\mathrm{Spin}(3)`}. As a matrix group it is ${tex`\mathrm{SU}(2)`}, which is how it enters physics: spin-½ particles, and the link variables of the <a href="${BASE}deep/yangmills/">Yang–Mills deep dive</a>, which are unit quaternions.</p>
				<div id="fig-cover"></div>
				<p>The figure shows what "double" means. A path of rotations starting at the identity lifts to a path in ${tex`S^3`} starting at ${tex`1`}. For a full turn about an axis the lift ends at ${tex`-1`}, not at ${tex`1`}, so the loop of rotations cannot be shrunk to a point inside ${tex`\mathrm{SO}(3)`}. Going round twice lifts to a closed loop on the simply connected ${tex`S^3`}, which can be shrunk. That is ${tex`\pi_1(\mathrm{SO}(3)) = \Z/2`}, the content of Dirac's belt trick, which the lab's <a href="${BASE}lab/#belt">belt demo</a> animates. For interpolating between orientations, the lab's <a href="${BASE}lab/#slerp">slerp demo</a> moves along great circles of ${tex`S^3`} and has to choose between ${tex`q`} and ${tex`-q`}, the short path and the long one.</p>
			</section>

			<section id="four">
				<h2><small>2</small>Rotations of four-space are pairs</h2>
				<p class="lead">Now use all of ${tex`\H = \R^4`}. Left multiplication ${tex`v \mapsto q_L v`} by a unit quaternion preserves length, and so does right multiplication. So for any two unit quaternions</p>
				${texBlock`v \;\longmapsto\; q_L\, v\, \bar q_R`}
				<p>is an orthogonal map of ${tex`\R^4`}, a rotation by the same connectedness argument as before. Two facts make this the whole story.</p>
				<p><b>Every rotation of ${tex`\R^4`} has this form.</b> Let ${tex`A \in \mathrm{SO}(4)`} and put ${tex`p = A(1)`}, a unit quaternion. The map ${tex`v \mapsto \bar p\, A(v)`} is again a rotation, and it fixes ${tex`1`}. It therefore preserves the orthogonal complement of ${tex`1`}, which is ${tex`\operatorname{Im}\H`}, and restricted there it is a rotation of ${tex`\R^3`}. By Section 1 it is ${tex`v \mapsto r v \bar r`} for a unit quaternion ${tex`r`}. Multiplying back by ${tex`p`},</p>
				${texBlock`A(v) = p\, r\, v\, \bar r, \qquad\text{so}\qquad q_L = pr,\quad q_R = r.`}
				<p><b>The pair is unique up to one common sign.</b> If ${tex`q_L v \bar q_R = v`} for all ${tex`v`}, then ${tex`v = 1`} gives ${tex`q_L = q_R = q`}, and ${tex`q v \bar q = v`} for all ${tex`v`} forces ${tex`q = \pm 1`}. Composition of rotations is multiplication of pairs, ${tex`(q_L, q_R)(q_L', q_R') = (q_L q_L', q_R q_R')`}, so</p>
				${texBlock`\big(S^3 \times S^3\big) \big/ \{\pm(1, 1)\} \;\cong\; \mathrm{SO}(4), \qquad \mathrm{Spin}(4) = S^3 \times S^3 = \mathrm{SU}(2) \times \mathrm{SU}(2).`}
				<p>The left–right description is classical; it is usually traced to Cayley in the 1850s. The figure applies it to three polytopes whose vertices are unit quaternions. The 24-cell's 24 vertices are the units of the Hurwitz integers, which the <a href="${BASE}deep/e8/">E₈ deep dive</a> uses as its starting point.</p>
				<div id="fig-viewer"></div>
				<p>The derivation is an algorithm, and Figure 3 runs it on a random matrix. It also shows where it stops. Reflections of ${tex`\R^4`} (determinant ${tex`-1`}) are not of the form ${tex`q_L v \bar q_R`}, but composing with conjugation ${tex`v \mapsto \bar v`}, itself a reflection, fixes that: every reflection is ${tex`v \mapsto q_L \bar v \bar q_R`}.</p>
				<div id="fig-factor"></div>
				<p>Nothing like this happens in three dimensions. ${tex`\mathrm{Spin}(3) = S^3`} is a single sphere and cannot be split, while ${tex`\mathrm{Spin}(4)`} is a product of two groups, each acting on ${tex`\R^4`} on its own side, commuting with the other. For every ${tex`n \ge 3`} other than 4, the Lie algebra ${tex`\mathfrak{so}(n)`} is simple and no such splitting exists.</p>
			</section>

			<section id="angles">
				<h2><small>3</small>Two angles and Clifford translations</h2>
				<p>A rotation of ${tex`\R^3`} has one angle. A rotation of ${tex`\R^4`} has two: there are two orthogonal planes, each turned by its own angle. The quaternion pair gives both. Write ${tex`q_L = e^{\theta_L \mathbf n} = \cos\theta_L + \sin\theta_L\,\mathbf n`} and ${tex`q_R = e^{\theta_R \mathbf m}`}. Take first ${tex`\mathbf n = \mathbf m = \mathbf i`}. On the plane spanned by ${tex`1`} and ${tex`\mathbf{i}`} everything commutes, so ${tex`z \mapsto e^{\mathbf{i}\theta_L} z\, e^{-\mathbf{i}\theta_R} = e^{\mathbf{i}(\theta_L - \theta_R)} z`}. On the plane of ${tex`\mathbf j`} and ${tex`\mathbf k`}, write a point as ${tex`z\mathbf{j}`} and use ${tex`\mathbf{j}\, e^{-\mathbf{i}\theta} = e^{\mathbf{i}\theta}\, \mathbf{j}`}:</p>
				${texBlock`e^{\mathbf{i}\theta_L}\, z\mathbf{j}\, e^{-\mathbf{i}\theta_R} = e^{\mathbf{i}\theta_L}\, z\, e^{\mathbf{i}\theta_R}\, \mathbf{j} = e^{\mathbf{i}(\theta_L + \theta_R)}\, z\mathbf{j}.`}
				<p>For other axes choose unit quaternions ${tex`a, b`} with ${tex`a\mathbf{i}\bar a = \mathbf{n}`} and ${tex`b\mathbf{i}\bar b = \mathbf{m}`}. In the coordinates ${tex`u = \bar a v b`} the map becomes the one just computed. So every rotation of ${tex`\R^4`} has invariant planes turned by</p>
				${texBlock`\alpha = \theta_L + \theta_R, \qquad \beta = \theta_L - \theta_R, \qquad \cos\theta_L = \operatorname{Re} q_L,\ \cos\theta_R = \operatorname{Re} q_R,`}
				<p>and the trace confirms it: ${tex`\operatorname{tr} = 4\cos\theta_L\cos\theta_R = 2\cos\alpha + 2\cos\beta`}. The figures check this on every frame. Replacing the pair by ${tex`(-q_L, -q_R)`} changes ${tex`\theta`} to ${tex`\pi - \theta`} on both sides, which sends ${tex`\alpha`} to ${tex`2\pi - \alpha`} and ${tex`\beta`} to ${tex`-\beta`}: the same rotation, as it must be. Two special cases stand out.</p>
				<ul>
					<li><b>Simple rotations</b>, ${tex`\operatorname{Re} q_L = \operatorname{Re} q_R`}: then ${tex`\beta = 0`} and a whole plane is fixed. With the same axis on both sides this is ${tex`v \mapsto q v \bar q`}, the rotation of Section 1, which fixes the plane through ${tex`1`} and ${tex`\mathbf{n}`}.</li>
					<li><b>Isoclinic rotations</b>, ${tex`q_R = 1`} (or ${tex`q_L = 1`}): then ${tex`\alpha = \beta`}, and every unit vector moves by the same angle, since ${tex`\langle v, q_L v\rangle = \operatorname{Re}(q_L v \bar v) = \operatorname{Re} q_L`}. An isometry of ${tex`S^3`} that moves every point the same distance is called a Clifford translation. The orbits ${tex`t \mapsto e^{t\mathbf n} v`} are great circles, pairwise equidistant: Clifford parallels, which W. K. Clifford described in 1873. For a fixed ${tex`\mathbf n`} they fill ${tex`S^3`}, one through each point, and they are the fibres of a Hopf fibration. Right multiplication by ${tex`e^{t\mathbf k}`} moves each unit quaternion ${tex`q`} without changing ${tex`q\mathbf{k}\bar q`}, so it slides along the circles drawn in the lab's <a href="${BASE}lab/#hopf">Hopf demo</a>. Left multiplication moves along a second family of circles.</li>
				</ul>
				<p>So a general rotation of ${tex`\R^4`} is a left Clifford translation followed by a right one, and these two commute. Hopf used Clifford parallels in 1931 to build his map ${tex`S^3 \to S^2`}. The octonions give the same construction one level up, ${tex`S^{15} \to S^8`}, which the lab's <a href="${BASE}lab/#hopf8">octonionic Hopf demo</a> develops.</p>
			</section>

			<section id="forms">
				<h2><small>4</small>Self-dual and anti-self-dual</h2>
				<p>Differentiate the pair picture at the identity. A curve ${tex`q_L(t)`} through ${tex`1`} on ${tex`S^3`} has velocity in ${tex`\operatorname{Im}\H`}, so an infinitesimal rotation of ${tex`\R^4`} is</p>
				${texBlock`v \;\longmapsto\; a v - v b, \qquad a, b \in \operatorname{Im}\H, \qquad \mathfrak{so}(4) = \operatorname{Im}\H \oplus \operatorname{Im}\H,`}
				<p>with ${tex`3 + 3 = 6 = \dim\mathfrak{so}(4)`}. Each summand, with bracket ${tex`[a, b] = ab - ba = 2\, a \times b`}, is ${tex`\mathfrak{so}(3) = \mathfrak{su}(2)`}, and the two summands commute. There is a second, coordinate-free description of the same splitting. Infinitesimal rotations are antisymmetric matrices, which are the same thing as 2-forms ${tex`\omega = \sum_{i<j} \Omega_{ij}\, e_i \wedge e_j`}. On an oriented ${tex`\R^4`} the Hodge star sends 2-forms to 2-forms,</p>
				${texBlock`\star(e_0 \wedge e_1) = e_2 \wedge e_3, \quad \star(e_0 \wedge e_2) = e_3 \wedge e_1, \quad \star(e_0 \wedge e_3) = e_1 \wedge e_2,`}
				<p>and ${tex`\star^2 = 1`}. Its eigenvalues ${tex`\pm 1`} split ${tex`\Lambda^2\R^4 = \Lambda^2_+ \oplus \Lambda^2_-`} into self-dual and anti-self-dual forms, three dimensions each. These are the same two summands. With the orientation ${tex`1, \mathbf i, \mathbf j, \mathbf k`}, left multiplication by ${tex`\mathbf{i}`} is the 2-form ${tex`-(e_0 \wedge e_1 + e_2 \wedge e_3)`}, which is self-dual, and right multiplication by ${tex`\mathbf{i}`} is ${tex`-(e_0 \wedge e_1 - e_2 \wedge e_3)`}, which is anti-self-dual. The test suite checks all three units each way, and Figure 4 does the split for any form you choose.</p>
				<div id="fig-forms"></div>
				<p>Two consequences can be read off the figure. First, ${tex`\omega \wedge \omega = \langle \omega, \star\omega\rangle\, \mathrm{vol} = (|\omega_+|^2 - |\omega_-|^2)\,\mathrm{vol} = 2(|a|^2 - |b|^2)\,\mathrm{vol}`}. A 2-form is a single plane exactly when ${tex`\omega\wedge\omega = 0`}, so a plane has self-dual and anti-self-dual parts of equal size. That is why the generator of a simple rotation has ${tex`|a| = |b|`}. Second, ${tex`e^{\Omega}`} is ${tex`v \mapsto e^{a} v e^{-b}`}, so its angles are ${tex`|a| \pm |b|`}. A purely self-dual generator gives a left isoclinic rotation, and a purely anti-self-dual one a right isoclinic rotation.</p>
			</section>

			<section id="special">
				<h2><small>5</small>Why four dimensions are special</h2>
				<p>In dimension ${tex`n`} the Hodge star sends 2-forms to ${tex`(n-2)`}-forms, so only for ${tex`n = 4`} does it act on 2-forms, and only then can a 2-form be asked to equal its own dual. This is the same coincidence as the splitting of ${tex`\mathfrak{so}(4)`}, seen from the side of differential forms. It reaches well beyond linear algebra.</p>
				<p>A gauge field with group ${tex`\mathrm{SU}(2)`} on a four-manifold has a curvature ${tex`F`}, a 2-form with values in ${tex`\mathfrak{su}(2) = \operatorname{Im}\H`}, and in four dimensions it splits as ${tex`F = F_+ + F_-`}. The Yang–Mills energy is ${tex`\int |F|^2 = \int |F_+|^2 + \int |F_-|^2`}. The integral of ${tex`\operatorname{tr}(F \wedge F)`}, which is proportional to ${tex`\int |F_+|^2 - \int |F_-|^2`}, depends only on the bundle, through its second Chern number. So the energy is at least the absolute value of a topological number, with equality exactly when ${tex`F_+ = 0`} or ${tex`F_- = 0`}. Connections with ${tex`F = \pm\star F`} are called <b>instantons</b>. They minimise the energy in their topological class and solve the Yang–Mills equations automatically.</p>
				<p>The first one, found by Belavin, Polyakov, Schwartz and Tyupkin in 1975, takes one line in quaternions. With ${tex`x = x_0 + x_1\mathbf i + x_2\mathbf j + x_3\mathbf k`},</p>
				${texBlock`A = \operatorname{Im}\frac{\bar x\, dx}{1 + |x|^2}, \qquad F = dA + A \wedge A = \frac{d\bar x \wedge dx}{(1 + |x|^2)^2}.`}
				<p>The quaternion-valued forms ${tex`dx \wedge d\bar x`} and ${tex`d\bar x \wedge dx`} each have three imaginary components. The page computes that those of ${tex`dx \wedge d\bar x`} span ${tex`\Lambda^2_+`} and those of ${tex`d\bar x \wedge dx`} span ${tex`\Lambda^2_-`} (they are presets in Figure 4). The test suite also differentiates ${tex`A`} numerically at several points, confirms the formula for ${tex`F`}, and checks that each component is anti-self-dual for the orientation used here. Which sign is called "self-dual" is a choice of orientation; the computed fact is that ${tex`F`} lies entirely in one half.</p>
				<p>Atiyah, Hitchin and Singer (1978) placed self-duality in four-dimensional Riemannian geometry generally. Donaldson (1983) used the space of anti-self-dual ${tex`\mathrm{SU}(2)`} connections on a smooth, closed, simply connected four-manifold to prove that if its intersection form is definite, then that form is diagonalisable over ${tex`\Z`}. This is a constraint on smooth four-manifolds that has no counterpart in other dimensions. The <a href="${BASE}deep/yangmills/">Yang–Mills deep dive</a> treats the quantum theory on a lattice, with unit quaternions on the links. It does not discuss instantons, which are classical solutions of the Euclidean field equations.</p>
			</section>

			<section id="d4">
				<h2><small>6</small>The diagram with three arms</h2>
				<p>Simple Lie algebras are classified by Dynkin diagrams: the families ${tex`A_n, B_n, C_n, D_n`} and the exceptions ${tex`E_6, E_7, E_8, F_4, G_2`}. A symmetry of the diagram gives an automorphism of the algebra that is not conjugation by a group element. ${tex`A_n`} (for ${tex`n \ge 2`}), ${tex`D_n`} (for ${tex`n \ge 5`}) and ${tex`E_6`} have one non-trivial symmetry, a flip. ${tex`D_4`}, the diagram of ${tex`\mathfrak{so}(8)`}, is the only one with a symmetry of order three: a centre node with three equal arms, and the full permutation group ${tex`S_3`} of the arms. Baez (§2.4) states the consequence: the outer automorphism group of ${tex`\mathrm{Spin}(8)`} is ${tex`S_3`}, and it permutes the three representations attached to the outer nodes, the vector representation ${tex`V = \R^8`} and the two half-spinor representations ${tex`S_+`} and ${tex`S_-`}.</p>
				<p>For that to be possible the three representations must have the same dimension. In ${tex`D_n = \mathfrak{so}(2n)`} the vector representation has dimension ${tex`2n`} and each half-spinor ${tex`2^{n-1}`}, and these agree only at ${tex`n = 4`}. The table in the figure computes both and counts the diagram symmetries.</p>
				<div id="fig-d4"></div>
				<p>The weights are where the quaternions return. The 24 weights of ${tex`V \oplus S_+ \oplus S_-`} are the 24 vertices of the 24-cell from Figure 2, which are the 24 Hurwitz units, split into three 16-cells. The symmetry ${tex`T`} of the weight diagram is a rotation of ${tex`\R^4`}, so it is a quaternion pair. Figure 3's algorithm returns ${tex`T(v) = q_L v \bar q_R`} with ${tex`q_L`} and ${tex`q_R`} both of the form ${tex`(1 \pm \mathbf i \pm \mathbf j \pm \mathbf k)/2`}, Hurwitz units of order 6. Triality on weights is quaternion multiplication by Hurwitz units.</p>
				<p>The map ${tex`T`} acts on weights, not on ${tex`\R^8`}. On the group, triality is an automorphism of ${tex`\mathrm{Spin}(8)`} that is not conjugation by anything, and it cannot come from any linear map of ${tex`V`}, since it carries ${tex`V`} to a different representation. The centre shows it most simply. The centre of ${tex`\mathrm{Spin}(8)`} is ${tex`\Z/2 \times \Z/2`}, and each of its three non-trivial elements acts trivially on exactly one of ${tex`V, S_+, S_-`}. Triality permutes the three.</p>
			</section>

			<section id="octonions">
				<h2><small>7</small>Triality from the octonions</h2>
				<p>The octonions ${tex`\mathbb O`} (see the <a href="${BASE}deep/s6/">S⁶ deep dive</a> for their multiplication table) are an 8-dimensional normed division algebra: ${tex`|xy| = |x||y|`}. They are not associative but they are alternative, which gives Moufang's identities, among them</p>
				${texBlock`w(xy)w = (wx)(yw) \qquad \text{for all } w, x, y \in \mathbb{O}.`}
				<p>Read it as a statement about three linear maps: ${tex`B_w(x) = wxw`}, ${tex`L_w(x) = wx`} and ${tex`R_w(y) = yw`} satisfy ${tex`B_w(xy) = L_w(x)\, R_w(y)`}. For a unit ${tex`w`} all three are rotations of ${tex`\R^8`}. Reflections are built the same way: for a unit ${tex`u`}, the reflection in the hyperplane orthogonal to ${tex`u`} is ${tex`r_u(x) = -u\bar x u`}, and two of them compose to ${tex`r_u r_v = B_u B_{\bar v}`}. Every rotation of ${tex`\R^8`} is a product of an even number of reflections, so every rotation is a product of maps ${tex`B_w`}, and applying Moufang to each factor gives the</p>
				<div class="aside"><b>Principle of triality.</b> For every ${tex`g \in \mathrm{SO}(8)`} there exist ${tex`g_1, g_2 \in \mathrm{SO}(8)`} with ${tex`g(xy) = g_1(x)\,g_2(y)`} for all octonions ${tex`x, y`}, and ${tex`g_1, g_2`} are determined up to a common sign. (Springer and Veldkamp, Theorem 3.2.1, as quoted in ${ext(VALETTE, 'Valette 2023, Theorem 2.1')}.)</div>
				<p>Uniqueness is a short argument. Two solutions for the same ${tex`g`} differ by a pair ${tex`(h_1, h_2)`} with ${tex`xy = h_1(x)\,h_2(y)`} for all ${tex`x, y`}. Setting ${tex`y = 1`} and then ${tex`x = 1`} gives ${tex`h_1(x) = x c^{-1}`} and ${tex`h_2(y) = c y`} for the unit ${tex`c = h_2(1)`}, so ${tex`(xc^{-1})(cy) = xy`} for all ${tex`x, y`}. In an associative algebra every ${tex`c`} would do. In the octonions only ${tex`c = \pm 1`} does: the test suite checks this on a grid of unit ${tex`c = \cos\theta + \sin\theta\, e_1`}, and since ${tex`G_2`} moves ${tex`e_1`} to any unit imaginary octonion, one axis covers every unit ${tex`c`}. Non-associativity is what makes the pair unique.</p>
				<div id="fig-triality"></div>
				<p>The triples ${tex`(g, g_1, g_2)`} form a group, and that group is ${tex`\mathrm{Spin}(8)`}: each of the three projections to ${tex`\mathrm{SO}(8)`} is two-to-one, and the three projections are the three 8-dimensional representations. The four triples over ${tex`\pm 1`} are ${tex`(1, 1, 1)`}, ${tex`(1, -1, -1)`}, ${tex`(-1, -1, 1)`} and ${tex`(-1, 1, -1)`}: the centre ${tex`\Z/2 \times \Z/2`} of Section 6, each non-trivial element trivial in exactly one slot. Infinitesimally, the triples are the solutions ${tex`(A, B, C) \in \mathfrak{so}(8)^3`} of ${tex`A(xy) = B(x)\,y + x\,C(y)`}. The figure solves this integer linear system exactly and finds a 28-dimensional space of solutions, ${tex`\dim\mathfrak{so}(8)`}, with ${tex`A = 0`} forcing ${tex`B = C = 0`}. So each infinitesimal rotation ${tex`A`} has exactly one partner pair.</p>
				<p>Where all three maps agree, ${tex`g(xy) = g(x)\,g(y)`}: ${tex`g`} is an automorphism of the octonions. Their group is the exceptional Lie group ${tex`G_2`}, which Baez calls "just another name for the automorphism group of the octonions". Its Lie algebra is the diagonal ${tex`A = B = C`}, and the same exact rank computation gives dimension 14. The S⁶ page reaches 14 from a different linear system, and Schafer's formula ${tex`D_{x,y} = [L_x, L_y] + [L_x, R_y] + [R_x, R_y]`} for derivations of an alternative algebra spans the same 14 dimensions. Baez (§2.4) also runs the logic in reverse. ${tex`\mathrm{Spin}(8)`} has an invariant trilinear form on ${tex`V \times S_+ \times S_-`}, and choosing unit vectors in two of the three spaces identifies all three and turns that form into octonion multiplication. Triality comes first, and the octonions follow from it.</p>
			</section>

			<section id="sources">
				<h2><small>8</small>Sources and checks</h2>
				<ol class="sources">
					<li>J. C. Baez, ${ext(BAEZ, 'The octonions')}, Bull. AMS 39 (2002) 145–205, arXiv:math/0105155v4; ${ext(BAEZ_24, '§2.4, Spinors and trialities')}: Spin(8) and its most symmetrical Dynkin diagram, Out(Spin(8)) = S₃, the outer nodes as V₈, S₈⁺, S₈⁻, the octonions from the triality, G₂ = Aut(𝕆).</li>
					<li>T. A. Springer, F. D. Veldkamp, <i>Octonions, Jordan Algebras and Exceptional Groups</i>, Springer (2000), Theorem 3.2.1 (principle of triality), as stated in A. Valette, ${ext(VALETTE, 'The exceptional simple Lie group F₄₍₋₂₀₎, after J. Tits')}, arXiv:2211.13480v1, Theorem 2.1.</li>
					<li>R. Moufang, Zur Struktur von Alternativkörpern, Math. Ann. 110 (1935). R. D. Schafer, <i>An Introduction to Nonassociative Algebras</i> (1966), for the derivations D<sub>x,y</sub>; the page verifies both identities numerically rather than relying on the citation.</li>
					<li>W. K. Clifford, talk to the British Association, Bradford (1873), published by title only; F. Klein recorded its content, and the history is in H. Samelson, π₃(S²), H. Hopf, W. K. Clifford, F. Klein, in <i>History of Topology</i> (1999). H. Hopf, Über die Abbildungen der dreidimensionalen Sphäre auf die Kugelfläche, Math. Ann. 104 (1931), which calls the fibres a Clifford parallel congruence (p. 655).</li>
					<li>A. A. Belavin, A. M. Polyakov, A. S. Schwartz, Yu. S. Tyupkin, Pseudoparticle solutions of the Yang–Mills equations, Phys. Lett. B 59 (1975). M. F. Atiyah, N. J. Hitchin, I. M. Singer, Self-duality in four-dimensional Riemannian geometry, Proc. R. Soc. Lond. A 362 (1978).</li>
					<li>S. K. Donaldson, ${ext(DONALDSON, 'An application of gauge theory to four-dimensional topology')}, J. Differential Geom. 18 (1983) 279–315.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Checks run in the page and in <code>npm run test:spin</code>: ${tex`R_q = R_{-q}`} and the recovered quaternion is ${tex`\pm q`} for 200 random ${tex`q`}; ${tex`(q_L, q_R)`} recovered from 50 Haar-random ${tex`\mathrm{SO}(4)`} matrices with residual below ${tex`10^{-12}`}, and reflections as ${tex`q_L \bar v \bar q_R`}; the angles ${tex`\theta_L \pm \theta_R`} against ${tex`\operatorname{tr} M`} and ${tex`\operatorname{tr} M^2`} and on the invariant planes; Clifford translations move every point by ${tex`\theta_L`}; ${tex`\star^2 = 1`} with eigenspaces of dimension 3 and 3 by exact rank; ${tex`e^{\Omega} = (e^a, e^b)`} and ${tex`\omega\wedge\omega = 2(|a|^2 - |b|^2)`} for random forms; ${tex`dx\wedge d\bar x \in \Lambda^2_+`}, ${tex`d\bar x\wedge dx \in \Lambda^2_-`}, and the instanton curvature by finite differences; the D₄ map ${tex`T`} exactly (orthogonal, order 3, roots preserved, ${tex`V \to S_+ \to S_- \to V`}) and as a pair of Hurwitz units; diagram symmetries of ${tex`D_3, \dots, D_7`}; triality residuals below ${tex`10^{-10}`} for 30 Haar-random ${tex`g`}, agreement with the exponentiated infinitesimal solution, and ${tex`g_1 = g_2 = \pm g`} on ${tex`G_2`}; the triple algebra of dimension 28, the diagonal of dimension 14, Schafer's derivations spanning 14 and the bimultiplications generating all 28.</p>
			</section>
		</article>
	</div>
	${footHtml('spin')}`;

mountFigure('fig-cover', coverFigure);
mountFigure('fig-viewer', viewerFigure);
mountFigure('fig-factor', factorFigure);
mountFigure('fig-forms', twoFormsFigure);
mountFigure('fig-d4', d4Figure);
mountFigure('fig-triality', trialityFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
