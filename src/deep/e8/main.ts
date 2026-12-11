import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/e8';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { golayFigure } from './figures/golay';
import { mckayFigure } from './figures/mckay';
import { packingFigure } from './figures/packing';
import { polytopeFigure } from './figures/polytopes';
import { rootsFigure } from './figures/roots';
import { sporadicFigure } from './figures/sporadic';
import { thetaFigure } from './figures/theta';
import '../deep.css';
import './e8.css';

// Deep dive: E8 and the Leech lattice, reached from the quaternions. The
// timeline entry is the 2026 formalization of the sphere-packing proofs in
// dimensions 8 and 24; the page builds E8 from the 120 unit icosians, finds
// it again in the McKay graph of the same group, counts its vectors to get a
// modular form, and follows the Golay code and the Leech lattice to the
// sporadic groups and moonshine. Every figure computes what it shows.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'e8')!;
mountNav('deep', 'e8');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const VIAZOVSKA = 'https://arxiv.org/abs/1603.04246v2';
const CKMRV = 'https://arxiv.org/abs/1603.06518v4';
const COHN_ELKIES = 'https://arxiv.org/abs/math/0110009v3';
const COHN_NOTICES = 'https://www.ams.org/journals/notices/201702/rnoti-p102.pdf';
const WIKI_AI = 'https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_made_with_artificial_intelligence';

const SECTIONS: Sections = [
	['result', 'Eight and twenty-four'],
	['hurwitz', 'Integer quaternions'],
	['mckay', 'The same group, a different picture'],
	['e8', 'E₈ from 240 icosians'],
	['modular', 'Theta series and the magic function'],
	['leech', 'The Golay code and the Leech lattice'],
	['sporadic', 'Sporadic groups and moonshine'],
	['lean', 'What the formalization checks'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#e8">Timeline</a> · Deep dive · Geometry &amp; algebra · March 2026</p>
			<h1>Why E₈?</h1>
			<p class="dek">In 2016 Maryna Viazovska proved that the ${tex`E_8`} lattice packs spheres in eight dimensions as densely as anything can, and with Cohn, Kumar, Miller and Radchenko did the same for the Leech lattice in twenty-four. In 2026 both proofs were checked by machine. This page builds ${tex`E_8`} out of quaternions, finds it again in a group of 120 rotations, counts its points to get a modular form, and follows the Leech lattice to the Monster.</p>
			<dl class="facts">
				<dt>Theorem</dt><dd>The ${tex`E_8`} lattice and the Leech lattice give the densest sphere packings in ${tex`\R^8`} and ${tex`\R^{24}`}: densities ${tex`\pi^4/384`} and ${tex`\pi^{12}/12!`}</dd>
				<dt>Proofs</dt><dd>${ext(VIAZOVSKA, 'Viazovska 2016')} (dimension 8); ${ext(CKMRV, 'Cohn, Kumar, Miller, Radchenko, Viazovska 2016')} (dimension 24); Fields Medal 2022</dd>
				<dt>2026</dt><dd>${entry.story}</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="result">
				<h2><small>1</small>Eight and twenty-four</h2>
				<p class="lead">How much of space can you fill with equal balls that do not overlap?</p>
				<p>On a line the answer is all of it. In the plane, the hexagonal arrangement fills ${tex`\pi/\sqrt{12} \approx 90.7\%`}, and Thue (1890) and Fejes Tóth (1940) proved nothing does better. In space, Kepler's 1611 guess, the greengrocer's stack of oranges with density ${tex`\pi/\sqrt{18} \approx 74.0\%`}, took until Hales's computer proof of 1998 and its formal verification, the Flyspeck project, in 2014. Beyond three dimensions nothing at all was known for certain until 2016, when two dimensions were settled at once, 8 and 24, and no others have been since.</p>
				<div id="fig-packing"></div>
				<p>Dimensions 8 and 24 are special because each has one lattice that is far better than its neighbours: ${tex`E_8`} and the Leech lattice ${tex`\Lambda_{24}`}. Both are <b>even unimodular</b>: every vector has even squared length, and the lattice has one point per unit of volume, so it is its own dual. Each is the unique such lattice in its dimension (for Leech, the unique one with no vectors of norm 2). These two properties are what the proof uses, through Poisson summation. Both lattices also carry a lot of symmetry, and following that symmetry leads from 2×2 quaternion arithmetic to the largest sporadic simple group.</p>
				<div class="aside note">Every figure on this page computes what it shows, in exact arithmetic where it matters: quaternions over ${tex`\mathbb{Z}[\varphi]`}, BigInt power series, bit masks for codes. The formal proof itself is not reproduced; see <a href="#lean">section 8</a>.</div>
			</section>

			<section id="hurwitz">
				<h2><small>2</small>Integer quaternions</h2>
				<p>The obvious integer quaternions are ${tex`a + b\mathbf{i} + c\mathbf{j} + d\mathbf{k}`} with ${tex`a, b, c, d \in \mathbb{Z}`}, the <b>Lipschitz</b> integers. They are a poor ring: factorisation is not unique, and division with remainder fails. Hurwitz (1896) fixed this by also allowing all four coordinates to be half-odd integers, adding ${tex`\omega = \tfrac12(1 + \mathbf{i} + \mathbf{j} + \mathbf{k})`}. The <b>Hurwitz integers</b> have a Euclidean algorithm, and with it the shortest proof of Lagrange's four-square theorem. As a lattice in ${tex`\R^4`} they are ${tex`D_4`}, the densest lattice packing in four dimensions. Their 24 units,</p>
				${texBlock`\pm 1,\ \pm\mathbf{i},\ \pm\mathbf{j},\ \pm\mathbf{k},\ \tfrac12(\pm 1 \pm \mathbf{i} \pm \mathbf{j} \pm \mathbf{k}),`}
				<p>form a group under multiplication, the <b>binary tetrahedral group</b> ${tex`2T`}: every element is one of the two quaternions ${tex`\pm q`} that rotate a tetrahedron onto itself (the double cover the <a href="${BASE}lab/#belt">belt trick</a> is about). As points of ${tex`S^3`} they are the vertices of the <b>24-cell</b>, a regular polytope with no analogue in any other dimension.</p>
				<p>Go one step further and allow coordinates in ${tex`\tfrac12\mathbb{Z}[\varphi]`}, with ${tex`\varphi = (1 + \sqrt5)/2`} the golden ratio. Adding the 96 quaternions ${tex`\tfrac12(\pm\varphi \pm \mathbf{i} \pm \varphi^{-1}\mathbf{j})`} and their images under even permutations of the four coordinates gives 120 unit quaternions, again a group: the <b>binary icosahedral group</b> ${tex`2I \cong \mathrm{SL}(2, 5)`}, the double cover of the rotations of an icosahedron. As points of ${tex`S^3`} they are the vertices of the <b>600-cell</b>. Their integer combinations form a ring that Conway and Sloane call the <b>icosians</b>. (The quotient ${tex`S^3/2I`} is Poincaré's homology sphere.)</p>
				<div id="fig-polytopes"></div>
				<p>The Hopf fibres in the figure are the same circles as in the <a href="${BASE}lab/hopf/">Hopf fibration</a> demo: the cosets ${tex`\{e^{t\mathbf{n}} u\}`} of a one-parameter subgroup. A finite subgroup of order 10 cuts each into a decagon of edges, and the 600-cell turns out to be twelve linked decagons, a discrete Hopf fibration.</p>
			</section>

			<section id="mckay">
				<h2><small>3</small>The same group, a different picture</h2>
				<p>Every finite group of unit quaternions is cyclic, binary dihedral, or one of three exceptional ones: ${tex`2T`} (order 24), the binary octahedral group ${tex`2O`} (48), and ${tex`2I`} (120). In 1980 John McKay noticed something strange. Take such a group ${tex`G`}, its irreducible representations ${tex`\rho_0, \dots, \rho_r`}, and its defining representation ${tex`V`} on ${tex`\mathbb{C}^2 = \mathbb{H}`}. Draw a node for each ${tex`\rho_i`}, and join ${tex`\rho_i`} to ${tex`\rho_j`} when ${tex`\rho_j`} occurs in ${tex`V \otimes \rho_i`}. The graph you get is always an extended Dynkin diagram of type A, D or E, the same diagrams that classify simply-laced Lie algebras: the cyclic group of order ${tex`n`} gives the cycle ${tex`\tilde A_{n-1}`}, the binary dihedral group of order ${tex`4n`} gives ${tex`\tilde D_{n+2}`}, and the three exceptional groups give ${tex`\tilde E_6`}, ${tex`\tilde E_7`} and ${tex`\tilde E_8`}. The figure builds each group, computes its character table and draws the graph.</p>
				<div id="fig-mckay"></div>
				<p><b>Why the answer is ADE.</b> Write ${tex`V \otimes \rho_i = \bigoplus_j A_{ij}\, \rho_j`} and take characters: ${tex`\chi_V \chi_i = \sum_j A_{ij} \chi_j`}. Evaluated at one element ${tex`g`}, this says that the column ${tex`(\chi_i(g))_i`} of the character table is an eigenvector of the matrix ${tex`A`} with eigenvalue ${tex`\chi_V(g) = \operatorname{tr} g = 2\cos\theta`}. The columns are independent (column orthogonality), so they are all the eigenvectors, and the spectrum of the graph is the set of traces, inside ${tex`[-2, 2]`}. Click a class in the figure to see one. The column at ${tex`g = 1`} is the vector of dimensions, with eigenvalue 2:</p>
				${texBlock`2\, d_i = \sum_j A_{ij}\, d_j, \qquad\text{that is,}\qquad (2I - A)\, d = 0 ,`}
				<p>so the dimensions are a positive null vector of the affine Cartan matrix ${tex`2I - A`}. The graph is connected (every irreducible representation occurs in some tensor power of a faithful one, a classical theorem of Burnside and Brauer), and ${tex`A`} is symmetric with zero diagonal and entries 0 or 1, apart from the double edge of ${tex`\{\pm 1\}`}; the figure checks this for every group it builds. By Perron–Frobenius, a positive eigenvector means 2 is the largest eigenvalue, and J. H. Smith (1970) showed that the connected graphs with largest eigenvalue exactly 2 are precisely the extended Dynkin diagrams. That is the whole mechanism: one eigenvector, forced by the trivial column, and a classification of graphs.</p>
				<p>Which diagram you get is a matter of counting. For ${tex`2I`} the dimensions 1, 2, 3, 4, 5, 6, 4, 2, 3 are the coefficients of the highest root of ${tex`E_8`}, and their sum is 30, the Coxeter number (the order of the Coxeter element in <a href="#e8">section 4</a>); in every case ${tex`\sum d_i = h`} and ${tex`\sum d_i^2 = |G|`}. Delete the trivial node of a D or E diagram and a tree ${tex`T_{p,q,r}`} with three arms remains. The figure computes ${tex`(p,q,r) = (2,2,n), (2,3,3), (2,3,4), (2,3,5)`}, the orders of the rotation axes of a dihedron, tetrahedron, octahedron and icosahedron, and checks</p>
				${texBlock`|G| = \frac{4}{\frac1p + \frac1q + \frac1r - 1}.`}
				<p>The denominator is positive only when ${tex`\tfrac1p + \tfrac1q + \tfrac1r > 1`}, and this is the same inequality that picks out the trees ${tex`T_{p,q,r}`} that are Dynkin diagrams. That is no accident: ${tex`pqr\,(\tfrac1p + \tfrac1q + \tfrac1r - 1) = qr + pr + pq - pqr`} is the determinant of the Cartan matrix ${tex`2I - A`} of ${tex`T_{p,q,r}`}, which is 1 for ${tex`E_8`} (the unimodularity of section 1), 2 for ${tex`E_7`}, 3 for ${tex`E_6`} and 4 for every ${tex`D_{n+2}`}. Removing a node from a connected graph lowers its largest eigenvalue, so the tree left over has largest eigenvalue below 2, its Cartan matrix is positive definite, and for a three-armed tree that happens exactly when the inequality holds. A tree with longer arms, such as ${tex`T_{2,3,7}`} or ${tex`T_{3,3,4}`}, has a Cartan matrix of negative determinant (−1 and −3), so its largest eigenvalue is above 2 and it cannot come from any group.</p>
				<p><b>Computing it exactly.</b> McKay found the representations by restricting the representations ${tex`\mathrm{Sym}^k V`} of ${tex`\mathrm{SU}(2)`} to ${tex`G`} and removing what was already known. That works for ${tex`2I`}, whose characters are real, but it cannot finish the job for ${tex`2T`}: the character of ${tex`\mathrm{Sym}^k V`} is real, so a complex representation and its conjugate (the two 1-dimensional representations of ${tex`2T`} with values ${tex`\omega, \omega^2`}) always arrive in it together, with the same multiplicity, and never separate. The figure instead uses the Burnside–Dixon method (J. D. Dixon, <i>Numer. Math.</i> 10, 1967). The group is closed from its generators exactly, as ${tex`2 \times 2`} matrices over the cyclotomic field ${tex`\mathbb{Q}(\zeta_M)`}, with ${tex`M`} = 12, 24, 60 for ${tex`2T, 2O, 2I`}. Integer class-multiplication coefficients define commuting matrices whose common eigenvectors, the central characters, are found over the finite field ${tex`\mathbb{F}_p`} with ${tex`p \equiv 1 \pmod M`} and ${tex`p > 2|G|`}. The eigenvalue multiplicities of each ${tex`\rho(g)`} are integers between 0 and ${tex`\dim\rho`}, so they can be read off from residues, and they give every character value exactly as a sum of roots of unity. Both orthogonality relations are then verified in ${tex`\mathbb{Z}[\zeta_M]`}, and every multiplicity ${tex`A_{ij}`} must come out a rational integer. No floating-point number enters any of these decisions.</p>
				<p><b>Invariants and singularities.</b> In the Sym mode, a lit trivial node at step ${tex`k`} is a polynomial on ${tex`\mathbb{C}^2`} of degree ${tex`k`} that ${tex`G`} leaves invariant. For ${tex`2I`} they first appear in degrees 12, 20 and 30, Klein's invariants of the icosahedron. Up to degree 89 the counts agree with ${tex`(1 - t^{60})/((1 - t^{12})(1 - t^{20})(1 - t^{30}))`}, the series of a ring generated by three invariants ${tex`x, y, z`} of those degrees with one relation in degree 60. The only monomials of weighted degree 60 are ${tex`x^5`}, ${tex`y^3`} and ${tex`z^2`}, and Klein's relation, suitably scaled, is ${tex`x^5 + y^3 + z^2 = 0`}: the quotient ${tex`\mathbb{C}^2/2I`} is this surface in ${tex`\mathbb{C}^3`}, with one singular point at the origin. The same count gives degrees ${tex`(6, 8, 12)`} for ${tex`2T`}, ${tex`(8, 12, 18)`} for ${tex`2O`}, ${tex`(4, 2n, 2n+2)`} for the binary dihedral groups and ${tex`(2, n, n)`} for the cyclic ones, each with one relation in twice the top degree; the page checks all of these through degree 89. The minimal resolution of the singular point replaces it by a configuration of projective lines, each of self-intersection ${tex`-2`}, meeting according to the finite Dynkin diagram, which is the McKay graph with the trivial node removed. Gonzalez-Sprinberg and Verdier (${ext('https://www.numdam.org/item/ASENS_1983_4_16_3_409_0', '1983')}) explained the match: they built a sheaf on the resolution for each irreducible representation, and the first Chern classes of these sheaves span its second cohomology (see Reid's ${ext('https://arxiv.org/abs/math/9911165v1', 'Bourbaki survey')}, §1).</p>
			</section>

			<section id="e8">
				<h2><small>4</small>E₈ from 240 icosians</h2>
				<p>The usual definition of ${tex`E_8`} is coordinate-based: all ${tex`x \in \R^8`} whose coordinates are either all integers or all half-odd integers, with an even coordinate sum. Its shortest vectors, of norm 2, are the 112 vectors ${tex`\pm e_i \pm e_j`} and the 128 vectors ${tex`\tfrac12(\pm1, \dots, \pm1)`} with an even number of minus signs: 240 in all, each ball touching 240 others. That is the most possible in eight dimensions (Levenshtein; Odlyzko and Sloane, 1979).</p>
				<p>The icosians give another construction. They form a ring that is a free module of rank 4 over ${tex`\mathbb{Z}[\varphi]`}, so a lattice of rank 8 over ${tex`\mathbb{Z}`}, and the quaternion norm takes values ${tex`a + b\varphi`}. Turning that into an ordinary positive number needs a choice, and the right one is simply to <b>replace ${tex`\varphi`} by 1</b>:</p>
				${texBlock`\langle x, y\rangle = \operatorname{tr}\bigl(\operatorname{Re}(x\bar y)\bigr), \qquad \operatorname{tr}(a + b\varphi) = a + b.`}
				<p>This is positive definite because ${tex`a + b = \tfrac{\varphi}{\sqrt5}(a + b\varphi) + \tfrac{1}{\varphi\sqrt5}(a + b\varphi')`}, a positive combination of the two real embeddings of ${tex`\mathbb{Q}(\sqrt5)`}. In this metric a unit icosian has norm ${tex`\operatorname{tr}(1) = 1`}, and so does ${tex`\varphi^{-1}u`}, whose quaternion norm is ${tex`\varphi^{-2} = 2 - \varphi`}. That gives 240 vectors of norm 1, and with the inner product scaled by 2 the icosians become exactly ${tex`E_8`}.</p>
				<div id="fig-roots"></div>
				<p>The H₄ view shows what is special about this model. The four-dimensional half of each root is just the icosian, so the 240 roots of ${tex`E_8`} fold onto two copies of the 600-cell in ${tex`\R^4`}, one ${tex`\varphi`} times the size of the other. The symmetry group of the 600-cell, the non-crystallographic Coxeter group ${tex`H_4`} of order 14,400, sits inside the Weyl group of ${tex`E_8`}, of order 696,729,600, and the golden ratio is what lets a lattice in eight dimensions carry a symmetry that no lattice in four can.</p>
			</section>

			<section id="modular">
				<h2><small>5</small>Theta series and the magic function</h2>
				<p>Count the lattice vectors of each length and package the counts as a power series, the <b>theta series</b> ${tex`\theta_\Lambda(\tau) = \sum_{v \in \Lambda} q^{|v|^2/2}`} with ${tex`q = e^{2\pi i \tau}`}. For an even unimodular lattice in dimension ${tex`n`}, Poisson summation gives ${tex`\theta(-1/\tau) = (\tau/i)^{n/2}\,\theta(\tau)`}, and evenness gives ${tex`\theta(\tau + 1) = \theta(\tau)`}, so ${tex`\theta_\Lambda`} is a modular form of weight ${tex`n/2`}. Modular forms of weight 4 form a one-dimensional space, so ${tex`\theta_{E_8}`} must be the Eisenstein series ${tex`E_4 = 1 + 240\sum \sigma_3(n) q^n`}: the number of ${tex`E_8`} vectors of norm ${tex`2n`} is 240 times the sum of the cubes of the divisors of ${tex`n`}.</p>
				<div id="fig-theta"></div>
				<p>Cohn and Elkies (2003) turned Poisson summation into an upper bound for any packing, lattice or not:</p>
				<div class="study-eq">
					<p><b>Theorem (Cohn–Elkies).</b> Let ${tex`f : \R^n \to \R`} be a Schwartz function with ${tex`f(0) = \hat f(0) > 0`}, ${tex`f(x) \le 0`} for ${tex`|x| \ge r`}, and ${tex`\hat f \ge 0`} everywhere. Then every sphere packing in ${tex`\R^n`} has density at most ${tex`\operatorname{vol} B^n(r/2)`}.</p>
				</div>
				<p>For a lattice the proof is one line: ${tex`\sum_{v \in \Lambda} f(v) = \frac{1}{\operatorname{covol}} \sum_{w \in \Lambda^*} \hat f(w)`}, the left side is at most ${tex`f(0)`} and the right side at least ${tex`\hat f(0)/\operatorname{covol}`}. Numerically, the best such ${tex`f`} in dimensions 8 and 24 seemed to give the ${tex`E_8`} and Leech densities exactly. If it does, Poisson summation over ${tex`E_8`} must hold with no slack, so ${tex`f`} and ${tex`\hat f`} must vanish at every nonzero lattice vector, that is at every radius ${tex`\sqrt{2n}`}, ${tex`n \ge 1`} (with ${tex`r = \sqrt2`}, the bound ${tex`\operatorname{vol} B^8(\sqrt2/2) = \pi^4/384`} is the density of ${tex`E_8`}). Constructing a function with all those roots, the right signs, and its Fourier transform under control was the open problem. Viazovska built it as ${tex`\sin^2(\pi|x|^2/2)`}, which supplies the double roots, times Laplace transforms of weakly holomorphic quasimodular forms, chosen so that the Fourier transform acts on them through ${tex`\tau \mapsto -1/\tau`}. The sign conditions come down to inequalities between explicit modular forms on the imaginary axis, checked partly with computer-assisted estimates of truncated ${tex`q`}-expansions. Within a week the five authors did the same for 24 dimensions.</p>
			</section>

			<section id="leech">
				<h2><small>6</small>The Golay code and the Leech lattice</h2>
				<p>The Leech lattice can also be built from the icosians (as a rank-3 lattice over them, a construction due to Tits, 1980), but the classical route goes through a code. In 1949 Marcel Golay published a binary code of length 23 with 4,096 codewords, any two differing in at least 7 places; adding a parity bit gives the extended code of length 24, in which any two codewords differ in at least 8. One of its many constructions uses an icosahedron again, and the figure builds it that way.</p>
				<div id="fig-golay"></div>
				<p>Leech's 1965 lattice, scaled by ${tex`\sqrt8`}, consists of the integer vectors ${tex`x \in \mathbb{Z}^{24}`} of two kinds: all coordinates even, with the positions where ${tex`x_i \equiv 2 \pmod 4`} forming a Golay codeword and ${tex`\sum x_i \equiv 0 \pmod 8`}; or all odd, with the positions where ${tex`x_i \equiv 3 \pmod 4`} forming a codeword and ${tex`\sum x_i \equiv 4 \pmod 8`}. There are no vectors of norm 16 (norm 2 after rescaling), and the 196,560 of norm 32 come in three shapes: an octad with signs, a ${tex`\mp3`} with 23 ones, and a pair of fours. The figure counts each by testing the membership rules on every candidate. Each Leech ball touches 196,560 others, again the maximum possible.</p>
			</section>

			<section id="sporadic">
				<h2><small>7</small>Sporadic groups and moonshine</h2>
				<p>The symmetry groups of these objects are among the strangest in mathematics. The automorphisms of the Golay code form the Mathieu group ${tex`M_{24}`}, of order 244,823,040, a 5-transitive permutation group that Émile Mathieu announced in 1861 and wrote down explicitly in 1873. The automorphisms of the Leech lattice form Conway's group ${tex`\mathrm{Co}_0`}, of order 8,315,553,613,086,720,000, and ${tex`\mathrm{Co}_0/\{\pm1\} = \mathrm{Co}_1`} is simple. Stabilisers of vectors and triangles in the Leech lattice give Conway's ${tex`\mathrm{Co}_2`}, ${tex`\mathrm{Co}_3`} and the Higman–Sims and McLaughlin groups. None of these belongs to an infinite family: they are <b>sporadic</b> simple groups, and the classification of finite simple groups, completed in 2004, says there are exactly 26.</p>
				<div id="fig-sporadic"></div>
				<p>The largest is the <b>Monster</b> ${tex`\mathbb{M}`}, of order about ${tex`8 \times 10^{53}`}, predicted by Fischer and Griess in 1973 and built by Griess in 1982 as the symmetries of a commutative, non-associative algebra of dimension 196,884. Its smallest nontrivial representation has dimension 196,883. In 1978 McKay noticed that ${tex`196{,}884 = 196{,}883 + 1`} is also the coefficient of ${tex`q`} in Klein's ${tex`j`}-function, the basic modular function, and Thompson found that the next coefficients, ${tex`21{,}493{,}760 = 1 + 196{,}883 + 21{,}296{,}876`} and so on, decompose the same way. (Figure 7 carries this to ${tex`q^4`}, where the coefficient alone no longer pins down the representation: the actual decomposition comes from the characters.) Conway and Norton (1979) named the conjecture <b>monstrous moonshine</b>: there should be a graded representation ${tex`V = \bigoplus V_n`} of the Monster whose dimensions are the coefficients of ${tex`j - 744`}, with every element of the Monster giving a modular function in the same way. Frenkel, Lepowsky and Meurman (1988) built ${tex`V`}, the moonshine module, as a vertex operator algebra out of the Leech lattice. Borcherds proved the full conjecture in 1992 and received the Fields Medal in 1998.</p>
				<p>So the chain runs: quaternions with golden-ratio coordinates → the 600-cell → ${tex`E_8`}; an icosahedron → the Golay code → the Leech lattice → the Conway groups → the moonshine module → the Monster. At both ends are the modular forms of section 5, which is how Viazovska's proof and Borcherds's are related.</p>
			</section>

			<section id="lean">
				<h2><small>8</small>What the formalization checks</h2>
				<p>The 2026 entry on the timeline is a formalization, not a new theorem: ${entry.story} (${entry.who}). This page has not rebuilt or audited the Lean development. A complete formal proof has to contain at least:</p>
				<ul>
					<li>the lattices themselves and their densities, which means the volume of balls in ${tex`\R^n`} and the covolume of ${tex`E_8`} and ${tex`\Lambda_{24}`};</li>
					<li>the Cohn–Elkies bound for <i>all</i> packings, not just lattices: Schwartz functions, the Fourier transform, Poisson summation for periodic packings, and the reduction from arbitrary packings to periodic ones;</li>
					<li>enough of the theory of modular forms (Eisenstein series, theta functions, ${tex`\Delta`}, the action of ${tex`\mathrm{SL}_2(\mathbb{Z})`} and of ${tex`\Gamma(2)`}) to define the magic functions and compute their Fourier transforms;</li>
					<li>the sign inequalities on the imaginary axis, whose human proofs lean on numerical estimates that must become rigorous bounds.</li>
				</ul>
				<p>The theta-series figure above checks the identity at the centre of all this, ${tex`\theta(i/t) = t^4\theta(it)`}, numerically to 14 digits. A formal proof needs it for every ${tex`t`}, with every error term bounded.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Status</th></tr>
					<tr><td>1611</td><td>Kepler: the face-centred cubic packing is densest in 3D</td><td class="bound">conjecture</td></tr>
					<tr><td>1861–73</td><td>Mathieu: five multiply transitive groups, the first sporadic groups</td><td class="bound">groups</td></tr>
					<tr><td>1884</td><td>Klein, <i>Lectures on the icosahedron</i>: the binary icosahedral group and ${tex`x^2 + y^3 + z^5`}</td><td class="bound">classical</td></tr>
					<tr><td>1890–1940</td><td>Thue, Fejes Tóth: the hexagonal packing is densest in the plane</td><td class="bound">proved, n = 2</td></tr>
					<tr><td>1896</td><td>Hurwitz: the Hurwitz integers have a Euclidean algorithm</td><td class="bound">classical</td></tr>
					<tr><td>1949</td><td>Golay: the binary Golay code</td><td class="bound">codes</td></tr>
					<tr><td>1965–68</td><td>Leech: the Leech lattice. Conway: its automorphism group and three new sporadic groups</td><td class="bound">lattices, groups</td></tr>
					<tr><td>1978–79</td><td>McKay, Thompson: 196884 = 196883 + 1. Conway–Norton: monstrous moonshine</td><td class="bound">conjecture</td></tr>
					<tr><td>1979</td><td>Levenshtein; Odlyzko–Sloane: kissing numbers 240 and 196,560 are optimal</td><td class="bound">proved</td></tr>
					<tr><td>1980</td><td>McKay: finite subgroups of SU(2) and the ADE diagrams</td><td class="bound">correspondence</td></tr>
					<tr><td>1982</td><td>Griess: construction of the Monster</td><td class="bound">constructed</td></tr>
					<tr><td>1992</td><td>Borcherds: proof of the moonshine conjectures</td><td class="bound">proved</td></tr>
					<tr><td>1998–2014</td><td>Hales: the Kepler conjecture; Flyspeck: its formal proof</td><td class="bound">proved, n = 3</td></tr>
					<tr><td>2003</td><td>Cohn–Elkies: linear programming bounds for sphere packing</td><td class="bound">method</td></tr>
					<tr><td>2016</td><td>Viazovska (n = 8); Cohn–Kumar–Miller–Radchenko–Viazovska (n = 24)</td><td class="bound">proved</td></tr>
					<tr class="now"><td>2026</td><td>Both proofs formalized in Lean (${entry.who.split(',')[0]})</td><td class="bound">formalized</td></tr>
				</table>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources</h2>
				<ol class="sources">
					<li>M. Viazovska, ${ext(VIAZOVSKA, 'The sphere packing problem in dimension 8')}, Ann. of Math. 185 (2017); pinned at arXiv:1603.04246v2.</li>
					<li>H. Cohn, A. Kumar, S. D. Miller, D. Radchenko, M. Viazovska, ${ext(CKMRV, 'The sphere packing problem in dimension 24')}, Ann. of Math. 185 (2017); pinned at arXiv:1603.06518v4 (September 2026), whose comments say the auxiliary computer file has been updated since publication to correct some details, with the original kept for comparison.</li>
					<li>H. Cohn, N. Elkies, ${ext(COHN_ELKIES, 'New upper bounds on sphere packings I')}, Ann. of Math. 157 (2003); pinned at arXiv:math/0110009v3. H. Cohn, ${ext(COHN_NOTICES, 'A conceptual breakthrough in sphere packing')}, Notices AMS 64 (2017).</li>
					<li>J. H. Conway, N. J. A. Sloane, <i>Sphere Packings, Lattices and Groups</i>, 3rd ed., Springer (1999): Hurwitz integers, icosians and ${tex`E_8`} (ch. 8), the Golay code and the Leech lattice (chs. 3–4, 10).</li>
					<li>J. H. Conway, D. A. Smith, <i>On Quaternions and Octonions</i>, A K Peters (2003).</li>
					<li>J. McKay, Graphs, singularities, and finite groups, Proc. Sympos. Pure Math. 37 (1980).</li>
					<li>J. H. Conway, S. P. Norton, Monstrous moonshine, Bull. London Math. Soc. 11 (1979). R. E. Borcherds, Monstrous moonshine and monstrous Lie superalgebras, Invent. Math. 109 (1992). R. L. Griess, The friendly giant, Invent. Math. 69 (1982). J. McKay, H. Strauss, The q-series of monstrous moonshine and the decomposition of the head characters, Comm. Algebra 18 (1990), tabulated in ${ext('https://oeis.org/A055791', 'OEIS A055791')}: the decomposition of ${tex`V_4`} in figure 7.</li>
					<li>J. H. Conway, R. T. Curtis, S. P. Norton, R. A. Parker, R. A. Wilson, <i>ATLAS of Finite Groups</i>, Oxford (1985): the orders and representation dimensions used in figure 7. R. A. Wilson, <i>The Finite Simple Groups</i>, Springer (2009). The online ${ext('https://brauer.maths.qmul.ac.uk/Atlas/v3/', 'ATLAS of Finite Group Representations')} (v3): maximal subgroups used in the figure's notes.</li>
					<li>J. Tits, Quaternions over ${tex`\mathbb{Q}(\sqrt5)`}, Leech's lattice and the sporadic group of Hall–Janko, J. Algebra 63 (1980): the icosian Leech lattice. M. J. E. Golay, Notes on digital coding, Proc. IRE 37 (1949).</li>
					<li>T. C. Hales et al., A formal proof of the Kepler conjecture, Forum Math. Pi 5 (2017).</li>
					<li>The 2026 formalization: ${ext(WIKI_AI, 'list of mathematical results obtained with AI assistance')}, as recorded in this site's timeline.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Exact checks run in the page and in <code>npm run test:e8</code>: the Hurwitz and icosian unit groups are closed (all products in ${tex`\mathbb{Z}[\varphi]`}); the 240 icosian roots have the ${tex`E_8`} inner-product profile 1 · 56 · 126 · 56 · 1; the McKay graph of ${tex`2I`} is a tree with dimensions ${tex`2d_i = \sum_{j\sim i} d_j`} and ${tex`\sum d_i^2 = 120`}; ${tex`\theta_{E_8} = E_4`} to 12 terms, ${tex`E_4^3 - E_6^2 = 1728\Delta`}, ${tex`j`} to ${tex`q^4`} and its moonshine decompositions against OEIS A055791; the Golay weight distribution, ${tex`S(5,8,24)`} and the 196,560 Leech vectors; all 26 sporadic orders, factorisation against decimal.</p>
			</section>
		</article>
	</div>
	${footHtml('e8')}`;

mountFigure('fig-packing', packingFigure);
mountFigure('fig-polytopes', polytopeFigure);
mountFigure('fig-mckay', mckayFigure);
mountFigure('fig-roots', rootsFigure);
mountFigure('fig-theta', thetaFigure);
mountFigure('fig-golay', golayFigure);
mountFigure('fig-sporadic', sporadicFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
