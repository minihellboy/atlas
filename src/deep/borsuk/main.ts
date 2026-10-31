import { mountNav } from '../../nav';
import { tex, texBlock } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/borsuk';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { countingFigure } from './figures/counting';
import { dropFigure } from './figures/drop';
import { extraFigure } from './figures/extra';
import { g24Figure } from './figures/g24';
import { planeFigure } from './figures/plane';
import { polynomialFigure } from './figures/polynomial';
import { recordsFigure } from './figures/records';
import { sphereFigure } from './figures/sphere';
import { tensorFigure } from './figures/tensor';
import '../deep.css';
import './borsuk.css';

// Deep dive: Borsuk's partition problem, from the plane to dimension 63. The
// timeline entry is Grinsztajn's May 2026 counterexample; the page builds the
// mechanism (diameter graphs, x ⊗ x, Frankl–Wilson), counts the classical
// records exactly, then constructs the G₂(4) graph from PG(2, 16) and checks
// every finite fact the 63-dimensional proof uses, in the browser.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'borsuk')!;
mountNav('deep', 'borsuk');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const REPO = 'https://github.com/maaxgrin/borsuk-63-counterexample';
const KK = 'https://arxiv.org/abs/math/9307229v1';
const BOND = 'https://arxiv.org/abs/1305.2584v3';
const JEN = 'https://arxiv.org/abs/1308.0206v6';
const JB = 'https://www.combinatorics.org/ojs/index.php/eljc/article/view/v21i4p29/pdf';
const JEN18 = 'https://arxiv.org/abs/1809.09612v4';
const JI = 'https://arxiv.org/abs/2608.12561v1';
const TAO = 'https://teorth.github.io/optimizationproblems/constants/28a.html';
const OAI = 'https://github.com/openai/math/blob/main/preprints/A-nine-dimensional-counterexample-to-Borsuks-covering-assertion-September-23-2026/paper.pdf';
const BROUWER = 'https://aeb.win.tue.nl/graphs/G24.html';
const FW = 'https://doi.org/10.1007/BF02579457';
const PIK = 'https://arxiv.org/abs/math/0202112v1';
const WIKI = 'https://en.wikipedia.org/wiki/Borsuk%27s_conjecture';

const SECTIONS: Sections = [
	['question', 'Borsuk’s question'],
	['finite', 'Finite sets: a colouring problem'],
	['tensor', 'Squaring the inner product'],
	['polynomial', 'Forbidding one intersection'],
	['counting', 'Exponential beats linear'],
	['records', 'The record descent'],
	['graph', 'A graph on 416 vertices'],
	['drop', 'Dropping dimensions'],
	['point', 'The 2026 point'],
	['status', 'What is proved, and who checked it'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#borsuk">Timeline 2026</a> · Deep dive · Geometry &amp; combinatorics · May 2026</p>
			<h1>Sixty-four pieces are not enough</h1>
			<p class="dek">In 1933 Karol Borsuk asked whether every bounded set in ${tex`\R^n`} can be cut into ${tex`n+1`} pieces of smaller diameter. It is true in the plane and in space, and false in high dimensions. In May 2026 Max Grinsztajn, working with GPT-5.5 Pro, lowered the smallest dimension with a known finite counterexample from 64 to 63 by adding one point to a configuration that had been sitting there since 2014. This page builds the whole chain, from the hexagon in the plane to the 416-vertex graph behind the record, and recomputes every finite fact the proof uses.</p>
			<dl class="facts">
				<dt>Result</dt><dd>A set of 321 points in ${tex`\R^{63}`} in which every subset of smaller diameter has at most 5 points, so at least ${tex`\lceil 321/5 \rceil = 65 > 64`} pieces are needed</dd>
				<dt>Posted</dt><dd>${ext(REPO, 'github.com/maaxgrin/borsuk-63-counterexample')}, first commit 26 May 2026: a six-page proof, a Python verification script, DIMACS graph certificates</dd>
				<dt>Builds on</dt><dd>${ext(BOND, 'Bondarenko 2013')} (dimension 65), ${ext(JB, 'Jenrich–Brouwer 2014')} (dimension 64)</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="question">
				<h2><small>1</small>Borsuk’s question</h2>
				<p class="lead">The diameter of a set is the largest distance between two of its points. Can you always cut a set in ${tex`\R^n`} into ${tex`n+1`} pieces, each of strictly smaller diameter?</p>
				<p>Fewer than ${tex`n+1`} pieces can fail. The ${tex`n+1`} vertices of a regular simplex are all at the same distance ${tex`D`}, so any piece holding two of them still has diameter ${tex`D`}; each vertex needs its own piece. A ball needs ${tex`n+1`} as well, for a subtler reason: Borsuk proved in the same 1933 paper, now remembered for the Borsuk–Ulam theorem, that if the sphere ${tex`S^{n-1}`} is covered by ${tex`n`} closed sets then one of them contains a pair of antipodal points, which are a full diameter apart. Borsuk's question is whether ${tex`n+1`} always suffices.</p>
				<p>In the plane it does, and the cleanest reason is a 1920 theorem of Pál: every planar set of diameter ${tex`D`} fits inside a regular hexagon whose opposite sides are ${tex`D`} apart. Three cuts from the centre of the hexagon to the midpoints of alternate sides leave three pentagons, and the longest distance inside each is between the two midpoints, ${tex`\tfrac{\sqrt3}{2}D`}.</p>
				<div id="fig-plane"></div>
				<p>In three dimensions the answer is also yes, proved by Perkal (1947) and independently by Eggleston (1955), with later simpler proofs by Grünbaum and Heppes. It is also known in every dimension for special shapes: smooth convex bodies (Hadwiger, 1946) and centrally symmetric convex bodies (Riesling, 1971). For the ball, the figure shows both halves of the story at once.</p>
				<div id="fig-sphere"></div>
				<p>For sixty years after 1933 the conjecture was widely believed. The best general upper bounds stayed exponential, ${tex`2^{n-1} + 1`} pieces (Lassak) and ${tex`(\sqrt{3/2} + \varepsilon)^n`} for large ${tex`n`} (Schramm, 1988), but nobody had a set that needed even ${tex`n+2`}.</p>
			</section>

			<section id="finite">
				<h2><small>2</small>Finite sets: a colouring problem</h2>
				<p>For a finite set ${tex`X`} the question becomes combinatorial. Join two points when their distance equals the diameter: this is the <b>diameter graph</b>. A piece has smaller diameter exactly when it contains no edge of this graph, so a partition into pieces of smaller diameter is a proper colouring, and the least number of pieces is the chromatic number. Every colour class is an independent set, which gives the inequality behind every counterexample on this page:</p>
				${texBlock`\#\text{pieces} \;\ge\; \frac{|X|}{\alpha}, \qquad \alpha = \text{the largest subset of } X \text{ with no two points at distance } D.`}
				<p>So a counterexample in ${tex`\R^n`} needs many points, about ${tex`n`} times more than the largest subset that avoids the diameter. Points that realise the diameter often are what you want, and the extreme case is a <b>two-distance set</b>, where every pair is at one of only two distances: then the diameter graph is everything that is not the short distance. Larman asked in the 1970s whether two-distance sets obey Borsuk's conjecture; Bondarenko's 2013 example says no, and it is the ancestor of the current record.</p>
			</section>

			<section id="tensor">
				<h2><small>3</small>Squaring the inner product</h2>
				<p>Kahn and Kalai (1993) found the first counterexamples with a trick that turns a hard geometric condition into an easy combinatorial one. Take vectors ${tex`x \in \{\pm 1\}^n`} and map each to its tensor square ${tex`x \otimes x = xx^{\mathsf T}`}, an ${tex`n \times n`} sign matrix. Inner products of tensor squares are squares of inner products,</p>
				${texBlock`\langle x\otimes x,\; y \otimes y\rangle = \sum_{i,j} x_ix_jy_iy_j = \langle x, y\rangle^2,`}
				<p>and every ${tex`x \otimes x`} has the same length ${tex`n`}, so ${tex`\|x\otimes x - y\otimes y\|^2 = 2n^2 - 2\langle x, y\rangle^2`}. The distance is largest exactly when ${tex`\langle x, y\rangle = 0`}. A piece of smaller diameter is therefore a family of sign vectors with <i>no orthogonal pair</i>. The diagonal of ${tex`xx^{\mathsf T}`} is constant and the matrix is symmetric, so the points live in dimension ${tex`\binom n2`}.</p>
				<div id="fig-tensor"></div>
				<p>Kahn and Kalai phrased this with sets: ${tex`x`} splits ${tex`\{1, \dots, n\}`} into its ${tex`+`} and ${tex`-`} positions, ${tex`xx^{\mathsf T}`} records which pairs the split separates (the edges of a cut in the complete graph), and two balanced cuts are farthest apart when the two splits meet in exactly ${tex`n/4`} elements. The figure uses the slightly simpler family ${tex`Q_n`}: first coordinate ${tex`+1`}, an even number of ${tex`-1`}s, ${tex`|Q_n| = 2^{n-2}`}.</p>
			</section>

			<section id="polynomial">
				<h2><small>4</small>Forbidding one intersection</h2>
				<p>How large can a family in ${tex`Q_n`} be if no two members are orthogonal? A random family of that kind is small, but the question is about the largest one, and the answer is the <b>Frankl–Wilson theorem</b> (1981), proved with polynomials. Here is the version for ${tex`n = 4p`}, ${tex`p`} an odd prime, complete in five steps.</p>
				<ol>
					<li>For ${tex`x, y \in Q_n`}, ${tex`\langle x, y\rangle = n - 2\,|\{i : x_i \ne y_i\}|`}, and the number of disagreements is even, so ${tex`\langle x, y\rangle`} is a multiple of 4 between ${tex`-4p`} and ${tex`4p`}.</li>
					<li>A multiple of 4 in that range is divisible by ${tex`p`} only if it is ${tex`0`} or ${tex`\pm 4p`}. The value ${tex`4p`} means ${tex`y = x`}, and ${tex`-4p`} is impossible because ${tex`x_1 = y_1 = 1`}. So for distinct members of a family with no orthogonal pair, ${tex`\langle x, y\rangle \not\equiv 0 \pmod p`}.</li>
					<li>For each ${tex`x`} in the family ${tex`F`} let ${tex`F_x(y) = \prod_{i=1}^{p-1} (\langle x, y\rangle - i)`} over ${tex`\F_p`}. Then ${tex`F_x(y) = 0`} for every other member ${tex`y`} (some factor vanishes) while ${tex`F_x(x) = \prod (4p - i) \equiv (-1)^{p-1}(p-1)! \ne 0`}.</li>
					<li>A diagonal evaluation matrix means the ${tex`F_x`} are linearly independent as functions on ${tex`Q_n`}.</li>
					<li>On ${tex`Q_n`}, ${tex`y_i^2 = 1`} and ${tex`y_1 = 1`}, so each ${tex`F_x`}, of degree ${tex`p - 1`}, is a combination of the square-free monomials of degree below ${tex`p`} in ${tex`y_2, \dots, y_n`}. There are ${tex`\sum_{i<p}\binom{n-1}{i}`} of them, and independent vectors cannot outnumber the dimension.</li>
				</ol>
				${texBlock`|F| \;\le\; \sum_{i=0}^{p-1} \binom{n-1}{i} \qquad (n = 4p,\ F \subset Q_n \text{ with no orthogonal pair}).`}
				<p>The bound is sharp: take all vectors with fewer than ${tex`p`} entries ${tex`-1`} among coordinates ${tex`2, \dots, n`}, together with all vectors with fewer than ${tex`p - 1`} entries ${tex`+1`} there. Two vectors in the same half disagree in fewer than ${tex`2p`} places, two in different halves in more than ${tex`2p`}, and the two halves together count exactly ${tex`\sum_{i<p}\binom{n-1}{i}`} vectors. The figure lets you try to beat it for ${tex`p = 3`}. For ${tex`p = 2`} the method fails outright, since every inner product in ${tex`Q_8`} is even.</p>
				<div id="fig-polynomial"></div>
			</section>

			<section id="counting">
				<h2><small>5</small>Exponential beats linear</h2>
				<p>Put the two sections together. The points ${tex`x \otimes x`}, ${tex`x \in Q_{4p}`}, sit in dimension ${tex`d = \binom{4p}{2}`}; there are ${tex`2^{4p-2}`} of them; a piece of smaller diameter holds at most ${tex`\sum_{i<p}\binom{4p-1}{i}`}. The ratio grows exponentially in ${tex`p`}, roughly like ${tex`(27/16)^p`}, while ${tex`d + 1`} grows like ${tex`8p^2`}. Exponential wins, and the exact counts say when: at ${tex`p = 7`} (dimension 378) the bound forces 169 pieces, far below 379; at ${tex`p = 11`} (dimension 946) it forces 1,650, above 947. Since ${tex`p \approx \sqrt{d/8}`}, the number of pieces grows like ${tex`c^{\sqrt d}`} with ${tex`c = (27/16)^{1/\sqrt 8} \approx 1.203`}: this is Kahn and Kalai's ${tex`(1.2)^{\sqrt d}`} lower bound, which holds in every large dimension once primes are spread out by the prime number theorem.</p>
				<div id="fig-counting"></div>
				<p>Kahn and Kalai themselves used balanced cuts of ${tex`K_{4k}`} and Frankl and Wilson's theorem for ${tex`2k`}-sets with no intersection of size ${tex`k`}, which allows ${tex`k`} to be any prime power, and they wrote that their construction works for ${tex`d = 1325`} (${tex`k = 13`}) and for every ${tex`d > 2014`}. The count printed in their note divides by 2 once too often: with it, ${tex`k = 13`} forces only 781 pieces, fewer than 1,326. Weißbach noticed the shortfall in 2000; Kretschmer later pointed out that the extra halving was not needed, and Jenrich's ${ext(JEN18, '2018 re-derivation')} gives 1,562 pieces, so the set is a counterexample in every dimension from 1,325 to 1,560. The ${tex`\pm 1`} version above already reaches 946, the dimension of Nilli's 1994 improvement.</p>
			</section>

			<section id="records">
				<h2><small>6</small>The record descent</h2>
				<p>After 1993 the smallest known dimension fell in three waves. Refinements of the vector families brought it to 561 (Raigorodskii, 1997) and 560 (Weißbach, 2000). Spherical codes, starting from minimal vectors of the Leech lattice, brought it to 323 (Hinrichs, 2002), 321 (Pikhurko, 2002) and 298 (Hinrichs and Richter, 2003, for every dimension from 298 on). Then in 2013 a single strongly regular graph took it to 65, and the rest of the story is about that graph.</p>
				<div id="fig-records"></div>
			</section>

			<section id="graph">
				<h2><small>7</small>A graph on 416 vertices</h2>
				<p>A <b>strongly regular graph</b> ${tex`\mathrm{srg}(v, k, \lambda, \mu)`} has ${tex`v`} vertices, each of degree ${tex`k`}; adjacent vertices have ${tex`\lambda`} common neighbours and non-adjacent ones ${tex`\mu`}. Its adjacency matrix ${tex`A`} then satisfies ${tex`A^2 = kI + \lambda A + \mu(J - I - A)`}, so it has only three eigenvalues. A suitable combination of ${tex`I`}, ${tex`A`} and ${tex`J`} is positive semidefinite with rank equal to the multiplicity of one eigenvalue, and is therefore the Gram matrix of vectors in that dimension, one per vertex, whose inner products depend only on adjacency. The vertices become a two-distance set.</p>
				<p>Bondarenko took the ${tex`G_2(4)`} graph, an ${tex`\mathrm{srg}(416, 100, 36, 20)`} whose automorphism group contains the exceptional group ${tex`G_2(4)`}. Its eigenvalues are ${tex`100, 20, -4`} with multiplicities ${tex`1, 65, 350`}, and in the normalisation of the 2026 note</p>
				${texBlock`G = 96I + 24A - 6J, \qquad x_u\cdot x_v = \begin{cases} 90 & u = v \\ 18 & u \sim v \\ -6 & u \not\sim v \end{cases} \qquad \|x_u - x_v\|^2 = \begin{cases} 144 & u \sim v \\ 192 & u \not\sim v. \end{cases}`}
				<p>${tex`G`} vanishes on the eigenvalues 100 and ${tex`-4`} and equals ${tex`576`} on the 65-dimensional eigenspace, so ${tex`G^2 = 576\,G`} and the 416 vectors span exactly ${tex`\R^{65}`}. Non-adjacent vertices are at the diameter, so a piece of smaller diameter is a set of pairwise adjacent vertices: a <b>clique</b>. Bondarenko showed the largest clique has 5 vertices, using a tower of local graphs: the neighbours of a vertex form the Hall–Janko graph ${tex`\mathrm{srg}(100, 36, 14, 12)`}, the neighbours of an edge the ${tex`U_3(3)`} graph ${tex`\mathrm{srg}(36, 14, 4, 6)`}, and the neighbours of a triangle the co-Heawood graph on 14 vertices, which has no triangles. Hence at least ${tex`\lceil 416/5\rceil = 84`} pieces in dimension 65, where Borsuk allows 66.</p>
				<div id="fig-g24"></div>
				<p>The figure does not take the tower on trust. It builds the graph from the projective plane over ${tex`\mathrm{GF}(16)`}, following ${ext(BROUWER, 'Brouwer')} and the 2026 verification script, checks the parameters on all ${tex`\binom{416}{2} = 86{,}320`} pairs, and then checks the clique bound on every triangle. In the tests the same bound is confirmed a second way, by a branch-and-bound search that finds a 5-clique and no 6-clique.</p>
			</section>

			<section id="drop">
				<h2><small>8</small>Dropping dimensions</h2>
				<p>A counterexample in dimension 65 gives nothing in dimension 64 unless part of it lies in a hyperplane. Jenrich and Brouwer found such a part through more structure. ${tex`G_2(4)`} is the neighbourhood of a vertex in the Suzuki graph, an ${tex`\mathrm{srg}(1782, 416, 100, 96)`}; a second vertex not adjacent to the first picks out 96 of the 416 vertices, a set ${tex`B`} that splits into three groups ${tex`B_1, B_2, B_3`} of 32 with no edges between groups. With ${tex`C`} the other 320 vertices, the partition is equitable: how many neighbours a vertex has in each part depends only on its own part. In the 2026 script and on this page, ${tex`B`} is found directly in ${tex`\mathrm{PG}(2,16)`}: fix an isotropic point ${tex`q_0`} and take the triples containing a point orthogonal to ${tex`q_0`}.</p>
				<p>Write ${tex`S_i = \sum_{y\in B_i} x_y`}. Every vertex of ${tex`C`} has 8 neighbours and 24 non-neighbours in each ${tex`B_i`}, so ${tex`x_c \cdot S_i = 8\cdot 18 - 24 \cdot 6 = 0`}. A vertex of ${tex`B_1`} has no neighbours in ${tex`B_2`} or ${tex`B_3`}, so it has the same inner product, ${tex`32 \cdot (-6)`}, with ${tex`S_2`} and ${tex`S_3`}. Hence all of ${tex`B_1 \cup C`} is orthogonal to ${tex`S_2 - S_3`}: 352 points in ${tex`\R^{64}`}, and ${tex`\lceil 352/5\rceil = 71 > 65`}. That was the 2014 record.</p>
				<div id="fig-drop"></div>
				<p>The same computation shows that ${tex`C`} alone is orthogonal to all three ${tex`S_i`}. They satisfy ${tex`S_1 + S_2 + S_3 = 0`} (their Gram matrix has rows summing to zero) and span a plane, so ${tex`C`} lies in dimension 63. Jenrich noticed this in the final (2014) version of his arXiv paper and called it an <i>almost-counterexample</i>: 320 points, at most 5 per piece, but ${tex`320/5 = 64 = 63 + 1`} exactly, and ${tex`C`} really does split into 64 five-cliques, so 64 pieces suffice. The figure finds that partition: grouping the vertices of ${tex`C`} by the three unital points shared along their edges gives 64 disjoint 5-cliques.</p>
			</section>

			<section id="point">
				<h2><small>9</small>The 2026 point</h2>
				<p>Grinsztajn's step is to add one more point to ${tex`C`} without leaving the 63-dimensional space and without creating a larger piece. Take ${tex`b \in B_1`} and remove its component along ${tex`S_1`}: ${tex`z_b = x_b - \tfrac1{32}S_1`}. The equitable partition gives ${tex`x_b \cdot S_1 = 90 + 20\cdot 18 - 11 \cdot 6 = 384 = \tfrac1{32}\,S_1\cdot S_1`} and ${tex`x_b \cdot S_j = -192 = \tfrac1{32}\,S_1 \cdot S_j`} for ${tex`j = 2, 3`}, so ${tex`z_b`} is orthogonal to all three ${tex`S_i`} and lies in the same ${tex`\R^{63}`} as ${tex`C`}. Since ${tex`S_1 \perp x_c`}, it keeps the inner products of ${tex`x_b`} with ${tex`C`}: 18 with the 80 neighbours of ${tex`b`}, ${tex`-6`} with the other 240. Only its length changes, to ${tex`\|z_b\|^2 = 78`}.</p>
				<p>Now scale: ${tex`p = t\,z_b`}. For ${tex`p`} to stand in for ${tex`b`} it must be at the diameter 192 from exactly the non-neighbours of ${tex`b`}, which means ${tex`78t^2 + 90 + 12t = 192`}, and then its distance to the neighbours, ${tex`192 - 48t`}, is automatically smaller.</p>
				<div id="fig-extra"></div>
				<p>With ${tex`X = \{x_c : c \in C\} \cup \{p\}`} the proof is two lines. A subset of smaller diameter without ${tex`p`} is a clique in ${tex`C`}, so it has at most 5 points. A subset with ${tex`p`} has its other points adjacent to ${tex`b`} and to each other, so together with ${tex`b`} they form a clique of ${tex`G_2(4)`}, again at most 5 vertices. Every piece has at most 5 of the 321 points, and</p>
				${texBlock`\#\text{pieces} \ \ge\ \Bigl\lceil \frac{321}{5} \Bigr\rceil = 65 \ >\ 64 = 63 + 1.`}
				<p>Jenrich's 64 cliques plus the singleton ${tex`\{p\}`} show that 65 is also enough, so this set needs exactly 65 pieces. Two features are worth noticing. The final set is not a two-distance set: ${tex`p`} introduces the distance ${tex`192 - 48t^*`}. And the margin is the smallest possible: one point more than ${tex`5 \cdot 64`}.</p>
			</section>

			<section id="status">
				<h2><small>10</small>What is proved, and who checked it</h2>
				<p>The argument has two parts. The geometry (Lemmas 2–6 of the note: the Gram matrix, the codimension-two subspace, the extra point, the clique bound) is short, explicit and uses only the inner products above; this page re-derives each step in exact arithmetic, including ${tex`t^*`} in ${tex`\mathbb{Q}(\sqrt{222})`}. The finite input (Lemma 1: the strongly regular parameters, ${tex`\omega = 5`}, the partition and its degrees) is checked by the ${ext(REPO, 'repository')}'s pure-Python script, which runs in continuous integration, and by an optional Sage script on exported DIMACS graph files. The parameters and the clique number were also known before: Bondarenko and Jenrich–Brouwer state them, the first via the local-graph tower, and Jenrich's 2014 program checks the partition.</p>
				<p>On the human side: the note is posted on GitHub and, as far as we could find, has not appeared on arXiv or in a journal, so it has not been refereed. Terence Tao's ${ext(TAO, 'optimization-constants table')} and the ${ext(WIKI, 'Wikipedia article')} list it as the current upper bound for finite sets. In August 2026 Yibo Ji posted a ${ext(JI, 'paper')} with the same construction, saying it was generated by ChatGPT and that he had verified it, and withdrew it two days later on finding that it had been posted before. This page's checks are an independent reimplementation in TypeScript of every finite fact the proof uses, written from the note's statements; they all pass, in your browser and in <code>npm run test:borsuk</code>. That is evidence that the finite facts are right, not a referee report.</p>
				<div class="aside note">In September 2026 OpenAI posted a ${ext(OAI, 'preprint')} claiming much more: the compact set of all rank-one projectors ${tex`uu^{\mathsf T}`}, ${tex`u \in S^3`}, which lies in the 9-dimensional space of trace-one symmetric ${tex`4\times4`} matrices and has diameter ${tex`\sqrt2`}, cannot be covered by 10 sets of smaller diameter. That is the full ${tex`x \otimes x`} picture of section 3 with every unit vector instead of sign vectors, and it would make Borsuk's conjecture fail in every dimension from 9 on. The proof is topological (a mod-2 degree argument and a finite combinatorial obstruction), the set is infinite, so it says nothing about finite sets below 63, and at the time of writing Tao's table marks it as pending independent confirmation.</div>
				<p>What remains open: whether a finite counterexample exists in any dimension from 4 to 62 (or, without the finiteness condition, from 4 to 8 if the September claim holds), and how fast the number of pieces really grows, somewhere between ${tex`1.2^{\sqrt n}`} and ${tex`1.225^n`}.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Status</th></tr>
					<tr><td>1920</td><td>Pál: every planar set of diameter 1 lies in a regular hexagon of width 1</td><td class="bound">proved</td></tr>
					<tr><td>1933</td><td>Borsuk: ${tex`n + 1`} pieces for the ball; the question; ${tex`n = 2`}</td><td class="bound">question</td></tr>
					<tr><td>1947, 1955</td><td>Perkal, Eggleston: ${tex`n = 3`}</td><td class="bound">proved</td></tr>
					<tr><td>1981</td><td>Frankl–Wilson: forbidden intersections modulo a prime power</td><td class="bound">method</td></tr>
					<tr><td>1993</td><td>Kahn–Kalai: ${tex`(1.2)^{\sqrt n}`} pieces; counterexample for ${tex`n = 1325`} (count corrected in 2018)</td><td class="bound">disproved</td></tr>
					<tr><td>1994–2003</td><td>Nilli 946; Raigorodskii 561; Weißbach 560; Hinrichs 323; Pikhurko 321; Hinrichs–Richter 298</td><td class="bound">records</td></tr>
					<tr><td>2013</td><td>Bondarenko: ${tex`G_2(4)`}, 416 points, ${tex`n = 65`}</td><td class="bound">published</td></tr>
					<tr><td>2013–14</td><td>Jenrich–Brouwer: 352 points, ${tex`n = 64`}; Jenrich: 320 points in ${tex`\R^{63}`}, 64 pieces suffice</td><td class="bound">published</td></tr>
					<tr class="now"><td>May 2026</td><td>Grinsztajn (with GPT-5.5 Pro): 321 points, ${tex`n = 63`}</td><td class="bound">posted, scripts public</td></tr>
					<tr><td>Sep 2026</td><td>OpenAI: a compact infinite set in ${tex`\R^9`}</td><td class="bound">claimed</td></tr>
				</table>
			</section>

			<section id="sources">
				<h2><small>11</small>Sources</h2>
				<ol class="sources">
					<li>M. Grinsztajn, ${ext(REPO, 'A 63-dimensional counterexample to Borsuk’s conjecture')}, proof note, verification script and certificates (May 2026).</li>
					<li>K. Borsuk, Drei Sätze über die n-dimensionale euklidische Sphäre, Fund. Math. 20 (1933), 177–190.</li>
					<li>J. Kahn, G. Kalai, ${ext(KK, 'A counterexample to Borsuk’s conjecture')}, Bull. AMS 29 (1993), 60–62. T. Jenrich, ${ext(JEN18, 'On the counterexamples to Borsuk’s conjecture by Kahn and Kalai')} (2018).</li>
					<li>P. Frankl, R. M. Wilson, ${ext(FW, 'Intersection theorems with geometric consequences')}, Combinatorica 1 (1981), 357–368.</li>
					<li>O. Pikhurko, ${ext(PIK, 'Borsuk’s conjecture fails in dimensions 321 and 322')} (2002), with the earlier records in its introduction.</li>
					<li>A. V. Bondarenko, ${ext(BOND, 'On Borsuk’s conjecture for two-distance sets')}, Discrete Comput. Geom. 51 (2014), 509–515.</li>
					<li>T. Jenrich, A. E. Brouwer, ${ext(JB, 'A 64-dimensional counterexample to Borsuk’s conjecture')}, Electron. J. Combin. 21(4) (2014), P4.29. T. Jenrich, ${ext(JEN, 'A 64-dimensional two-distance counterexample to Borsuk’s conjecture')}, arXiv v6 (2014), §8 for the 63-dimensional set.</li>
					<li>A. E. Brouwer, ${ext(BROUWER, 'The G₂(4) graph')}.</li>
					<li>Y. Ji, ${ext(JI, 'An AI generated counterexample to Borsuk problem in dimension 63')}, arXiv v1 (August 2026), withdrawn in v2.</li>
					<li>OpenAI, ${ext(OAI, 'A nine-dimensional counterexample to Borsuk’s covering assertion')} (23 September 2026).</li>
					<li>T. Tao et al., ${ext(TAO, 'Constant 28a: Borsuk’s conjecture')}, optimization constants table; ${ext(WIKI, 'Borsuk’s conjecture')}, Wikipedia.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Exact checks run in the page and in <code>npm run test:borsuk</code>: diameter graphs and chromatic numbers on the triangular lattice; Pál pieces smaller exactly; ${tex`\langle x\otimes x, y\otimes y\rangle = \langle x,y\rangle^2`}; the Frankl–Wilson polynomials for ${tex`p = 3`} (diagonal evaluation, rank 67 mod 3) and the sharp families for ${tex`p = 3, 5`}; BigInt counts (1,650 at ${tex`d = 946`}; 781 and 1,562 at ${tex`d = 1325`}); ${tex`\mathrm{PG}(2,16)`}, the unital, ${tex`\mathrm{srg}(416,100,36,20)`}, ${tex`\omega = 5`} on all 249,600 triangles and by clique search; ${tex`G^2 = 576G`}; the equitable partition; Gram ranks 65, 64, 63 modulo 1,000,003; ${tex`z_b`}; ${tex`78t^2 + 12t = 102`} in ${tex`\mathbb{Q}(\sqrt{222})`}; the 64 five-cliques of ${tex`C`}.</p>
			</section>
		</article>
	</div>
	${footHtml('borsuk')}`;

mountFigure('fig-plane', planeFigure);
mountFigure('fig-sphere', sphereFigure);
mountFigure('fig-tensor', tensorFigure);
mountFigure('fig-polynomial', polynomialFigure);
mountFigure('fig-counting', countingFigure);
mountFigure('fig-records', recordsFigure);
mountFigure('fig-g24', g24Figure);
mountFigure('fig-drop', dropFigure);
mountFigure('fig-extra', extraFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
