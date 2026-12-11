import { findDemo, labHref } from '../../demos';
import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { thumb } from '../../timeline/thumbs/hopfsurface';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { annulusFigure } from './figures/annulus';
import { diamondsFigure } from './figures/diamonds';
import { metricFigure } from './figures/metric';
import { orbitsFigure } from './figures/orbits';
import { reglueFigure } from './figures/reglue';
import '../deep.css';
import './hopfsurface.css';

// Foundations deep dive: the Hopf surface (ℍ ∖ 0)/λ^ℤ ≅ S¹ × S³, the simplest
// compact complex manifold with no Kähler metric. Its elliptic fibration over
// ℙ¹ is the Hopf fibration; regluing ℙ¹ × E by a logarithm produces it; and
// weighted versions have multiple fibres. Each step is the surface-sized
// version of a step in the 2026 construction of a complex structure on S⁶.

const BASE = import.meta.env.BASE_URL;
const HOPF_LAB = labHref(findDemo('hopf')!);
mountNav('deep', 'hopfsurface');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const ENGEL = 'https://arxiv.org/abs/2609.38442v1';

const SECTIONS: Sections = [
	['curve', 'One dimension down'],
	['surface', 'The quaternions divided by 2'],
	['kahler', 'No Kähler metric'],
	['fibration', 'The Hopf fibration, made holomorphic'],
	['reglue', 'Regluing a product'],
	['multiple', 'Multiple fibres'],
	['relatives', 'Relatives'],
	['s6', 'The same recipe on S⁶'],
	['sources', 'Sources and checks'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow">Foundations · Geometry · Deep dive</p>
			<h1>Hopf surfaces and logarithmic transforms</h1>
			<p class="dek">Take the nonzero quaternions and declare ${tex`q`} and ${tex`2q`} to be the same point. The result is compact, it is a complex manifold of dimension two, and it is the product of a circle and a 3-sphere. It cannot carry a Kähler metric, so it is not a subset of any projective space, and its map to the Riemann sphere is the Hopf fibration with a torus in place of each circle. Heinz Hopf described it in 1948, in the paper that asked whether ${tex`S^6`} is complex. The 2026 answer to that question uses the same three moves one dimension up, and this page goes through them where they can still be drawn.</p>
			<dl class="facts">
				<dt>Definition</dt><dd>${tex`X = (\mathbb{C}^2 \setminus 0)/\langle z \mapsto \alpha z\rangle`} with ${tex`|\alpha| > 1`}; with quaternions, ${tex`(\H \setminus 0)/\alpha^{\Z}`}</dd>
				<dt>Topology</dt><dd>${tex`S^1 \times S^3`}: Betti numbers 1, 1, 0, 1, 1 and Euler number 0</dd>
				<dt>Geometry</dt><dd>not Kähler; ${tex`h^{0,1} = 1`} but ${tex`h^{1,0} = 0`}; an elliptic fibre bundle over ${tex`\mathbb{P}^1`}; algebraic dimension 1</dd>
				<dt>Status</dt><dd>${ladderHtml(undefined)} Classical mathematics, 1948–1966; the numbers below are computed in the page or in <code>npm run test:hopfsurface</code></dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="curve">
				<h2><small>1</small>One dimension down</h2>
				<p class="lead">The construction is easiest to see for curves, where it produces nothing exotic: every elliptic curve is a punctured plane divided by a dilation.</p>
				<p>Fix a complex number ${tex`\alpha`} with ${tex`|\alpha| > 1`} and let the integers act on ${tex`\mathbb{C}^* = \mathbb{C} \setminus 0`} by ${tex`n\cdot z = \alpha^n z`}. No point is fixed, and the images of a small disc are disjoint, moving off to infinity in one direction and towards the missing origin in the other. So the quotient ${tex`\mathbb{C}^*/\alpha^{\Z}`} is a Riemann surface, and it is compact because every orbit meets the closed annulus ${tex`1 \le |z| \le |\alpha|`}.</p>
				<div id="fig-annulus"></div>
				<p>This is the Tate form of an elliptic curve, usually written ${tex`\mathbb{C}^*/q^{\Z}`} with ${tex`q = 1/\alpha`}. Two features carry over to higher dimension. The space being divided is not compact, and it is the missing origin that makes the action properly discontinuous. And the quotient has a loop that the space upstairs did not have: the path from ${tex`z`} to ${tex`\alpha z`}.</p>
			</section>

			<section id="surface">
				<h2><small>2</small>The quaternions divided by 2</h2>
				<p>Now do the same with ${tex`\mathbb{C}^2 \setminus 0`}. Write a quaternion as ${tex`q = z_1 + z_2\,j`} with ${tex`z_1, z_2`} complex, so that ${tex`\H = \mathbb{C}^2`} and multiplying on the left by a complex number multiplies both coordinates. Let ${tex`\alpha`} act by ${tex`q \mapsto \alpha q`}. As before the action of ${tex`\Z`} is free and properly discontinuous away from the origin, and it is holomorphic, so</p>
				${texBlock`X_\alpha = (\H \setminus 0)\,/\,\alpha^{\Z}`}
				<p>is a complex manifold of dimension 2: a <b>Hopf surface</b>. Its topology is read off from polar coordinates. Every nonzero quaternion is uniquely ${tex`q = r\,u`} with ${tex`r = |q| > 0`} and ${tex`u`} a unit quaternion, so ${tex`\H \setminus 0 = \R_{>0} \times S^3`}. For real ${tex`\alpha = \lambda`} the dilation only moves ${tex`r`}, and ${tex`\R_{>0}/\lambda^{\Z}`} is a circle:</p>
				${texBlock`X_\lambda \;\cong\; S^1 \times S^3 .`}
				<p>The shell ${tex`1 \le |q| \le \lambda`} is a fundamental domain, with its inner 3-sphere glued to its outer one. For complex ${tex`\alpha`} the gluing also rotates the sphere, which changes the complex structure but not the manifold. ${tex`S^3`} here is the group of unit quaternions of the <a href="${BASE}deep/spin/">Spin(4) page</a>, and ${tex`X_\alpha`} is itself a group, ${tex`\H^*/\alpha^{\Z}`}. Right multiplication by any quaternion commutes with the complex structure and with the dilation, so it acts on ${tex`X_\alpha`} by holomorphic maps, and transitively: every point of a Hopf surface looks like every other. More generally every invertible complex matrix acts, since linear maps commute with scalars.</p>
				<p>Hopf introduced these manifolds in <i>Zur Topologie der komplexen Mannigfaltigkeiten</i> (1948) as the first compact complex manifolds that are visibly not algebraic. Kodaira later defined a Hopf surface as any compact complex surface whose universal cover is ${tex`\mathbb{C}^2 \setminus 0`}, and showed that those with fundamental group ${tex`\Z`} are the quotients by a contraction of the form ${tex`(z_1, z_2) \mapsto (\alpha_1 z_1 + \mu z_2^m,\ \alpha_2 z_2)`}. This page stays with the diagonal ones, ${tex`\mu = 0`}.</p>
			</section>

			<section id="kahler">
				<h2><small>3</small>No Kähler metric</h2>
				<p>A Kähler metric is a Hermitian metric whose associated 2-form ${tex`\omega`} is closed. Projective space has one, the Fubini–Study metric, and it restricts to every complex submanifold, so every projective algebraic manifold is Kähler. The Hopf surface is not, for a reason that needs only its Betti numbers.</p>
				<p>On a compact Kähler manifold of complex dimension ${tex`n`} the form ${tex`\omega^n`} is a positive multiple of the volume form, so ${tex`\int \omega^n > 0`}. If ${tex`\omega`} were exact, ${tex`\omega = d\beta`}, then ${tex`\omega^n = d(\beta\wedge\omega^{n-1})`} would integrate to zero by Stokes' theorem. So ${tex`\omega`} is a nonzero class in ${tex`H^2`}, and ${tex`b_2 > 0`}. But ${tex`S^1 \times S^3`} has ${tex`b_2 = 0`}. This is the argument that rules out Kähler metrics on ${tex`S^6`}, and it is what forces any complex ${tex`S^6`} to be found outside algebraic geometry.</p>
				<p>There is a second obstruction, from Hodge theory: on a compact Kähler manifold ${tex`h^{p,q} = h^{q,p}`}, so the odd Betti numbers are even. Here ${tex`b_1 = 1`}. For surfaces this is the whole story: a compact complex surface has a Kähler metric exactly when ${tex`b_1`} is even (Kodaira, Miyaoka and Siu through the classification; Buchdahl and Lamari directly, 1999).</p>
				<div id="fig-diamonds"></div>
				<p>Having no Kähler metric does not mean having no good metric. The flat metric on ${tex`\mathbb{C}^2`} is not invariant under dilations, but dividing it by ${tex`|z|^2`} makes it so.</p>
				<div id="fig-metric"></div>
				<p>Metrics with ${tex`d\omega = \theta\wedge\omega`} for a closed 1-form ${tex`\theta`} are called locally conformally Kähler, and ${tex`\theta`} is the Lee form. The Hopf surface is the basic example, as ${tex`S^6`} with its octonionic structure is the basic nearly Kähler one.</p>
			</section>

			<section id="fibration">
				<h2><small>4</small>The Hopf fibration, made holomorphic</h2>
				<p>The map ${tex`(z_1, z_2) \mapsto [z_1 : z_2]`} from ${tex`\mathbb{C}^2 \setminus 0`} to the Riemann sphere ${tex`\mathbb{P}^1`} does not change under dilation, so it descends to a holomorphic map</p>
				${texBlock`\pi : X_\alpha \longrightarrow \mathbb{P}^1 .`}
				<p>The points over ${tex`[z_1 : z_2]`} are the multiples ${tex`c\,(z_1, z_2)`}, ${tex`c \in \mathbb{C}^*`}, taken modulo ${tex`\alpha`}: a copy of the elliptic curve ${tex`E = \mathbb{C}^*/\alpha^{\Z}`} of Figure 1. Every fibre is the same curve, so ${tex`X_\alpha`} is a holomorphic bundle of elliptic curves over the sphere. It is not the product ${tex`\mathbb{P}^1 \times E`}, which is projective.</p>
				<p>Restricted to the unit sphere ${tex`S^3 \subset \mathbb{C}^2`}, the map ${tex`\pi`} is the Hopf fibration ${tex`S^3 \to S^2`}, the one in the lab's <a href="${HOPF_LAB}">Hopf demo</a>. Under ${tex`X = S^1 \times S^3`} the fibre torus is the product of the circle of dilations and a Hopf circle. So the fibration of 1931 and the surface of 1948 are one object: the Hopf surface is the Hopf fibration with the fibres thickened to tori so that everything becomes holomorphic.</p>
				<div id="fig-orbits"></div>
				<p><b>Meromorphic functions.</b> The ratio ${tex`z_1/z_2`} is a meromorphic function on ${tex`X_\alpha`}. There are essentially no others. A meromorphic function on the quotient is one on ${tex`\mathbb{C}^2 \setminus 0`} that is invariant under ${tex`z \mapsto \alpha z`}; it extends across the origin (Levi's theorem, a relative of Hartogs'), and invariance then forces it to be a quotient of two homogeneous polynomials of the same degree, that is, a rational function of ${tex`z_1/z_2`}. The number of algebraically independent meromorphic functions, the <b>algebraic dimension</b>, is ${tex`a(X_\alpha) = 1`}, where a projective surface has 2. For the same reason the only curves on ${tex`X_\alpha`} are the fibres of ${tex`\pi`}.</p>
				<p><b>Weights.</b> The contraction need not be a scalar. For ${tex`(z_1, z_2) \mapsto (\alpha_1 z_1, \alpha_2 z_2)`} a monomial ${tex`z_1^m/z_2^n`} is invariant exactly when ${tex`\alpha_1^m = \alpha_2^n`}. If ${tex`\alpha_1 = \beta^p`} and ${tex`\alpha_2 = \beta^q`} with ${tex`p, q`} coprime, the function ${tex`z_1^q/z_2^p`} maps the surface to ${tex`\mathbb{P}^1`} with elliptic fibres, and the figure's other settings show these fibres on ${tex`S^3`}. If no such relation holds, there are no nonconstant meromorphic functions at all, ${tex`a = 0`}, and the surface contains exactly two curves, the images of the coordinate axes.</p>
			</section>

			<section id="reglue">
				<h2><small>5</small>Regluing a product</h2>
				<p class="lead">Locally the Hopf surface is the product of a disc and an elliptic curve. Everything unusual about it is in how the pieces are glued, and the gluing is a logarithm.</p>
				<p>Cover ${tex`\mathbb{P}^1`} by the two discs where ${tex`w = z_1/z_2`} and ${tex`1/w = z_2/z_1`} are finite. Over the first, a point of ${tex`X_\alpha`} is determined by ${tex`w`} and by ${tex`z_2`} modulo ${tex`\alpha`}; over the second, by ${tex`1/w`} and ${tex`z_1`} modulo ${tex`\alpha`}. So each half is a disc times ${tex`E`}, and on the overlap the two fibre coordinates are related by ${tex`z_1 = w\,z_2`}. In the additive coordinate ${tex`\zeta = \log z / 2\pi i`} of Figure 1, where ${tex`E = \mathbb{C}/(\Z + \Z\tau)`}:</p>
				${texBlock`\zeta_1 = \zeta_2 + \frac{\log w}{2\pi i} .`}
				<p>The product ${tex`\mathbb{P}^1 \times E`} is glued by ${tex`\zeta_1 = \zeta_2`}. The Hopf surface differs by a translation that depends on the point of the base, and the amount is a multivalued function: going once around ${tex`w = 0`} adds 1 to it. That is harmless, because 1 is a period of ${tex`E`}. It is also the whole point: a single-valued holomorphic translation could be undone by changing the fibre coordinate on one side, and this one cannot.</p>
				<div id="fig-reglue"></div>
				<p>The figure's list is complete. Bundles of this kind (principal ${tex`E`}-bundles) over ${tex`\mathbb{P}^1`} are classified by the lattice ${tex`\Z + \Z\tau`}, by the exact sequence that writes a translation as a function modulo periods and the vanishing of ${tex`H^1`} and ${tex`H^2`} of the structure sheaf of ${tex`\mathbb{P}^1`}. Along the real axis of the lattice they have another description. The space ${tex`\mathbb{C}^2 \setminus 0`} is the tautological line bundle ${tex`\mathcal{O}(-1)`} over ${tex`\mathbb{P}^1`} with its zero section removed: a point is a line through the origin together with a nonzero vector on it. So</p>
				${texBlock`X_\alpha = \mathcal{O}(-1)^\times / \alpha^{\Z}, \qquad\text{and}\qquad X_k = \mathcal{O}(-k)^\times / \alpha^{\Z} \ \text{ for } v = k,`}
				<p>a line bundle with its zero section removed, divided by the integers acting on the fibres. That sentence, with a different base and a different line bundle, is the first step of the construction of the complex six-sphere.</p>
			</section>

			<section id="multiple">
				<h2><small>6</small>Multiple fibres</h2>
				<p>Regluing by ${tex`\tfrac{\log w}{2\pi i}\,v`} needs ${tex`v`} to be a period. Kodaira's <b>logarithmic transform</b> allows a fraction of a period, at the price of changing one fibre. Take a disc with coordinate ${tex`s`}, and divide ${tex`\Delta \times E`} by the cyclic group of order ${tex`m`} generated by</p>
				${texBlock`(s, \zeta) \mapsto \big(e^{2\pi i k/m}\, s,\ \zeta + \tfrac{1}{m}\big), \qquad \gcd(k, m) = 1 .`}
				<p>The action is free, since a translation has no fixed points, so the quotient is a smooth surface, fibred over the disc with coordinate ${tex`w = s^m`}. Over ${tex`w \ne 0`} the fibres are copies of ${tex`E`}. The fibre over ${tex`w = 0`} is ${tex`E`} divided by the translation, an elliptic curve that each nearby fibre covers ${tex`m`} times: a fibre of multiplicity ${tex`m`}. Away from it, the quotient is the product reglued by a translation proportional to ${tex`\tfrac{\log w}{2\pi i}\cdot\tfrac1m`}.</p>
				<p>The weighted Hopf surfaces of section 4 are exactly this. Near the curve ${tex`z_2 = 0`} of ${tex`(z_1, z_2) \sim (\beta^p z_1, \beta^q z_2)`}, choose ${tex`t`} with ${tex`t^p = z_1`} and set ${tex`s = z_2/t^q`}, so that ${tex`(z_1, z_2) = (t^p,\ t^q s)`}. The pair ${tex`(s, t)`} is determined up to replacing ${tex`t`} by ${tex`e^{2\pi i/p}\,t`}, which sends</p>
				${texBlock`(s,\ t) \mapsto \big(e^{-2\pi i q/p}\, s,\ e^{2\pi i/p}\, t\big), \qquad\text{that is}\qquad (s, \zeta) \mapsto \big(e^{-2\pi i q/p}\, s,\ \zeta + \tfrac1p\big)`}
				<p>in the coordinate ${tex`\zeta = \log t/2\pi i`} on ${tex`\mathbb{C}^*/\beta^{\Z}`}. This is Kodaira's model with ${tex`m = p`}. The same computation at ${tex`z_1 = 0`} gives multiplicity ${tex`q`}. On the unit sphere the two multiple fibres are the blue circle and the green axis of Figure 4, and the weights ${tex`(3, 4)`} are the ones that appear on ${tex`S^6`}.</p>
				<p>Logarithmic transforms are how elliptic surfaces with small fundamental group are made. Applied twice to a rational elliptic surface, with coprime multiplicities, they give Dolgachev's simply connected surfaces. Applied to ${tex`\mathbb{P}^1 \times E`} they give Hopf surfaces, and take a projective surface to one with no Kähler metric: the operation is holomorphic but not algebraic, because of the logarithm.</p>
			</section>

			<section id="relatives">
				<h2><small>7</small>Relatives</h2>
				<p>Nothing in section 2 used dimension 2. For any ${tex`n`}, ${tex`(\mathbb{C}^n \setminus 0)/\alpha^{\Z}`} is a compact complex manifold diffeomorphic to ${tex`S^1 \times S^{2n-1}`}, a <b>Hopf manifold</b>, fibred over ${tex`\mathbb{P}^{n-1}`} by elliptic curves; on the unit sphere this is the Hopf fibration ${tex`S^{2n-1} \to \mathbb{CP}^{n-1}`}. Calabi and Eckmann (1953) went further and put complex structures on every product of two odd-dimensional spheres ${tex`S^{2p+1} \times S^{2q+1}`}, as a bundle of elliptic curves over ${tex`\mathbb{P}^p \times \mathbb{P}^q`}: the two Hopf circles together make the torus. Their ${tex`S^3 \times S^3`} is a compact complex threefold with ${tex`b_2 = 0`}, like ${tex`S^6`}.</p>
				<p>All of these are bundles of tori, so their Euler numbers are 0. That is the limit of the method as it stands: ${tex`S^6`} has Euler number 2, so a torus fibration on it must have a fibre that is not a torus. The construction of 2026 adds one such fibre and otherwise follows this page.</p>
			</section>

			<section id="s6">
				<h2><small>8</small>The same recipe on S⁶</h2>
				<p>The <a href="${BASE}deep/s6/">S⁶ page</a> follows Engel's account (${ext(ENGEL, 'arXiv:2609.38442')}) of the 2026 construction. Set side by side with the Hopf surface, its steps are these.</p>
				<table class="hs-dict">
					<thead><tr><th></th><th>Hopf surface</th><th>Complex S⁶ (2026)</th></tr></thead>
					<tbody>
						<tr><td>start from</td><td>the line bundle ${tex`\mathcal{O}(-1)`} on ${tex`\mathbb{P}^1`}</td><td>the line bundle ${tex`M = \mathcal{O}(P - O)`} on a rational elliptic surface ${tex`S \to \mathbb{P}^1`}</td></tr>
						<tr><td>remove the zero section</td><td>${tex`\mathbb{C}^2 \setminus 0`}</td><td>the threefold ${tex`M^\times`}</td></tr>
						<tr><td>divide by ${tex`\Z`}</td><td>the dilation ${tex`\alpha`}, fixing the base</td><td>${tex`u\varphi`}, covering the translation by ${tex`-6P`} on ${tex`S`}</td></tr>
						<tr><td>why the quotient exists</td><td>${tex`|\alpha| > 1`} expands</td><td>${tex`|u|`} small contracts</td></tr>
						<tr><td>general fibre over ${tex`\mathbb{P}^1`}</td><td>elliptic curve ${tex`\mathbb{C}/\Z^2`}</td><td>complex 2-torus ${tex`\mathbb{C}^2/\Z^4`}, not algebraic</td></tr>
						<tr><td>degenerate fibre</td><td>none needed</td><td>one, over ${tex`\infty`}, where ${tex`\varphi`} vanishes: a glued hexagon of Euler number 2</td></tr>
						<tr><td>logarithmic transforms</td><td>optional; multiplicities ${tex`p, q`}</td><td>two, of multiplicities 3 and 4, chosen so that ${tex`\pi_1`} dies</td></tr>
						<tr><td>circles left after collapsing</td><td>${tex`S^3 \to S^2`}, weights ${tex`(p, q)`}</td><td>${tex`S^3 \to S^2`}, weights ${tex`(3, 4)`}</td></tr>
						<tr><td>manifold</td><td>${tex`S^1 \times S^3`}, Euler number 0</td><td>${tex`S^6`}, Euler number 2</td></tr>
						<tr><td>${tex`b_1,\ b_2`}</td><td>1, 0</td><td>0, 0</td></tr>
						<tr><td>${tex`h^{0,1},\ h^{1,0}`}</td><td>1, 0</td><td>1, 0</td></tr>
						<tr><td>algebraic dimension</td><td>1 (or 0 for general weights)</td><td>1</td></tr>
						<tr><td>symmetries</td><td>${tex`\mathrm{GL}_2(\mathbb{C})/\alpha^{\Z}`}, acting transitively</td><td>${tex`\mathbb{C}^*`}, scaling the fibres of ${tex`M`}</td></tr>
						<tr><td>continuous parameter</td><td>${tex`\alpha`}</td><td>${tex`u`}</td></tr>
					</tbody>
				</table>
				<p>Two rows mark the real differences. On the Hopf surface the integers act on the fibres of the line bundle and leave the base alone, and the identification ${tex`\alpha`} is a nonzero constant. On ${tex`S`} the action has to move the base, and the identification ${tex`\varphi`} of ${tex`M`} with its translate is forced to vanish over one point of ${tex`\mathbb{P}^1`}. That zero is why a fibre must be filled in by hand, and the filling is where the Euler number 2 comes from. The second difference is the fundamental group: the Hopf surface keeps the loop from ${tex`z`} to ${tex`\alpha z`}, and no choice of weights removes it, while on the threefold the two multiple fibres do.</p>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources and checks</h2>
				<ol class="sources">
					<li>H. Hopf, Zur Topologie der komplexen Mannigfaltigkeiten, in <i>Studies and Essays Presented to R. Courant</i>, Interscience (1948), 167–185.</li>
					<li>K. Kodaira, On the structure of compact complex analytic surfaces I, II, Amer. J. Math. 86 (1964), 88 (1966): logarithmic transforms; the definition and normal forms of Hopf surfaces.</li>
					<li>W. Barth, K. Hulek, C. Peters, A. Van de Ven, <i>Compact Complex Surfaces</i>, 2nd ed., Springer (2004): Chapter IV for Kähler surfaces and ${tex`b_1`}, Chapter V §13 for logarithmic transformations and §18 for Hopf surfaces.</li>
					<li>N. Buchdahl, On compact Kähler surfaces, and A. Lamari, Courants kählériens et surfaces compactes, both Ann. Inst. Fourier 49 (1999).</li>
					<li>E. Calabi, B. Eckmann, A class of compact, complex manifolds which are not algebraic, Ann. of Math. 58 (1953), 494–500.</li>
					<li>I. Vaisman, On locally conformal almost Kähler manifolds, Israel J. Math. 24 (1976).</li>
					<li>P. Engel, ${ext(ENGEL, '<i>Complex structures on S⁶</i>')}, arXiv:2609.38442v1, for the comparison in section 8.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">These are textbook facts, cited from the standard references and not pinned by checksum. Checks run in the page and in <code>npm run test:hopfsurface</code>: ${tex`\tau = \log(1/\alpha)/2\pi i`} lies in the upper half-plane and its reduction is in the fundamental domain; ${tex`d\omega = \theta\wedge\omega`} by finite differences at random points, with ${tex`d\omega \ne 0`}; ${tex`\omega`} is invariant under dilations; the period of ${tex`\theta`} is ${tex`-2\log\lambda`}; the orbits of the weighted circle actions lie on ${tex`S^3`}, close up after one turn, and have the stated stabilisers; the homology and Betti numbers of the bundles ${tex`X_v`}; every row sum and symmetry of the Hodge diamonds.</p>
			</section>
		</article>
	</div>
	${footHtml('hopfsurface')}`;

mountFigure('fig-annulus', annulusFigure);
mountFigure('fig-diamonds', diamondsFigure);
mountFigure('fig-metric', metricFigure);
mountFigure('fig-orbits', orbitsFigure);
mountFigure('fig-reglue', reglueFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
