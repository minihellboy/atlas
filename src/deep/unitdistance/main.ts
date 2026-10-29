import { mountNav } from '../../nav';
import { unitdistance as thumb } from '../../overview/thumbs/analysis';
import { tex, texBlock } from '../../tex';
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

// Recurring symbols
const n = tex`n`;
const eps = tex`\eps`;
const OK = tex`\mathcal{O}_K`;
const P = tex`\mathcal{P}`;
const Zi = tex`\Z[i]`;
const Zz = tex`\Z[\zeta_8]`;
const Qz = tex`\Q(\zeta_8)`;

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#unitdistance">Timeline 2026</a> · Deep dive · Combinatorics · May 2026</p>
			<h1>The unit distance conjecture falls</h1>
			<p class="dek">How many pairs among ${n} points in the plane can be exactly one apart? For eighty years the square grid, rescaled by a number with many representations as a sum of two squares, was believed to be essentially the best. In May 2026 a reasoning model at OpenAI found point sets that beat every grid by a fixed power of ${n}. They are shadows of lattices in number fields of ever larger degree.</p>
			<dl class="facts">
				<dt>Problem</dt><dd>Erdős (1946): ${tex`u(n)`}, the largest number of unit distances among ${n} points in the plane. Conjecture: ${tex`u(n) = n^{1+O(1/\log\log n)}`}, in particular ${tex`n^{1+o(1)}`}</dd>
				<dt>Result</dt><dd>Arbitrarily large sets of ${n} points with at least ${tex`n^{1+\eps}`} unit distances, for a fixed ${tex`\eps > 0`} (${tex`\eps \approx 6.24\cdot 10^{-38}`} in the human digest)</dd>
				<dt>Papers</dt><dd>${a(OPENAI, 'OpenAI announcement')} · ${a(ARXIV, 'Remarks on the disproof of the unit distance conjecture')}, arXiv:2605.20695</dd>
				<dt>AI</dt><dd>An internal general-purpose reasoning model at OpenAI; reportedly Lijie Chen posed the problem and the model returned an argument of several pages. Checked by external mathematicians including Noga Alon, Tim Gowers and Melanie Matchett Wood</dd>
				<dt>Upper bound</dt><dd>${tex`O(n^{4/3})`}, Spencer–Szemerédi–Trotter 1984, unchanged</dd>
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
				<p class="lead">Place ${n} points in the plane. Draw a segment between every two of them that are exactly one unit apart. How many segments can there be?</p>
				<p>Call the maximum ${tex`u(n)`}. Points spaced along a line give ${tex`n - 1`}. A strip of equilateral triangles gives about ${tex`2n`}, a patch of the triangular lattice about ${tex`3n`}. Paul Erdős asked in 1946 how fast ${tex`u(n)`} grows, and the question became one of the best-known in combinatorial geometry. The segments form the <b>unit distance graph</b> of the point set.</p>
				<p>There is an easy ceiling. Two unit circles meet in at most two points, so two points of the set have at most two common neighbours: the graph contains no ${tex`K_{2,3}`}. Graphs without ${tex`K_{2,3}`} have ${tex`O(n^{3/2})`} edges, which was Erdős's upper bound. His lower bound came from a grid and a little number theory (Section 2), and gives slightly more than linear: ${tex`n^{1 + c/\log\log n}`}. He conjectured that this is the truth, up to the value of ${tex`c`}. The weak form of the conjecture says <b>${tex`u(n) = n^{1+o(1)}`}</b>: no exponent above 1 is achievable.</p>
				<p>The upper bound came down in steps and reached ${tex`O(n^{4/3})`} in 1984, in a paper of Spencer, Szemerédi and Trotter. It has not moved since. The gap between ${tex`n^{1+o(1)}`} and ${tex`n^{4/3}`} remained open for over forty years, and most people believed the lower end. In May 2026 the weak conjecture was shown to be false: there is a fixed ${tex`\eps > 0`} and arbitrarily large sets of ${n} points with at least ${tex`n^{1+\eps}`} unit distances.</p>
				<div class="aside note">The sister problem, the minimum number of <i>distinct</i> distances among ${n} points, was settled up to a log factor by Guth and Katz in 2015 (at least ${tex`c\cdot n/\log n`}, and the grid shows this is nearly sharp). The unit distance problem is the other end of the same question: how often can a single distance repeat?</div>
			</section>

			<section id="grid">
				<h2><small>2</small>Erdős's grid and sums of two squares</h2>
				<p>Take the ${tex`k \times k`} grid of integer points, ${tex`n = k^2`}. The squared distance between two grid points is an integer ${tex`m = a^2 + b^2`}. Pick one value of ${tex`m`} and rescale the plane by ${tex`1/\sqrt{m}`}: every pair at squared distance ${tex`m`} becomes a unit pair. How many pairs that gives depends on how many ways ${tex`m`} can be written as a sum of two squares, counted by Jacobi's formula</p>
				<div class="ud-eq">
					<small>Jacobi's two-square theorem</small>
					${texBlock`r_2(m) = \#\{(a, b) \in \Z^2 : a^2 + b^2 = m\} = 4\,\bigl(d_1(m) - d_3(m)\bigr)`}
					<small>${tex`d_1, d_3`} = number of divisors of ${tex`m`} that are 1, respectively 3, mod 4</small>
				</div>
				<p>A point well inside the grid has ${tex`r_2(m)`} partners at distance ${tex`\sqrt{m}`}. For ${tex`m = 5\cdot 13\cdot 17 = 1105`}, a product of three primes that are 1 mod 4, all eight divisors are 1 mod 4 and ${tex`r_2(1105) = 32`}. In general a product of ${tex`t`} such primes has ${tex`r_2 = 4\cdot 2^t`}. Erdős chose ${tex`m`} as the product of about ${tex`c\log n/\log\log n`} primes that are 1 mod 4, small enough that most points keep most of their partners inside the grid. The number of pairs is then about ${tex`n\cdot 2^t`}, which is ${tex`n^{1 + c/\log\log n}`}.</p>
				<div id="fig-grid"></div>
				<p>The reason ${tex`r_2(m)`} is large is worth seeing in the Gaussian integers ${Zi}. A prime ${tex`p \equiv 1 \bmod 4`} splits as ${tex`p = \pi\bar\pi`}, for instance ${tex`5 = (2 + i)(2 - i)`}. If ${tex`m = \prod p_j^{k_j}`}, every Gaussian integer of norm ${tex`m`} is, up to the four units ${tex`\pm 1, \pm i`}, a product ${tex`\prod \pi_j^{a_j}\, \bar\pi_j^{k_j - a_j}`} with ${tex`0 \le a_j \le k_j`}. That is <b>${tex`\prod (k_j + 1)`}</b> choices, and ${tex`r_2(m) = 4\prod (k_j + 1)`}. The 2026 construction counts exactly these choices, in number fields where the factorisation is no longer unique, and pays for that with a division by the class number (Section 7).</p>
				<p>The grid's weakness is that the gain comes only from the divisor function, and the divisor function of ${tex`m`} is at most ${tex`m^{O(1/\log\log m)}`}. In a grid the distance ${tex`\sqrt{m}`} cannot exceed the side of the grid, so ${tex`m \le 2n`}, and the exponent cannot beat ${tex`1 + O(1/\log\log n)`}. Any lattice in the plane runs into the same divisor bound. A different idea was needed.</p>
			</section>

			<section id="bounds">
				<h2><small>3</small>The bounds, 1946–2026</h2>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Bound on ${tex`u(n)`}</th></tr>
					<tr><td>1946</td><td>Erdős: the scaled grid (lower bound) and the ${tex`K_{2,3}`} argument (upper bound); the conjecture</td><td class="bound">${tex`n^{1+c/\log\log n} \le u(n) \le O(n^{3/2})`}</td></tr>
					<tr><td>1984</td><td>Spencer–Szemerédi–Trotter: incidences between points and circles</td><td class="bound">${tex`u(n) = O(n^{4/3})`}</td></tr>
					<tr><td>1997</td><td>Székely: the same bound in a few lines from the crossing lemma</td><td class="bound">${tex`O(n^{4/3})`}</td></tr>
					<tr class="now"><td>2026</td><td>May: OpenAI model; human digest arXiv:2605.20695. Lower bound by a fixed power, the conjecture disproved</td><td class="bound">${tex`u(n) \ge n^{1+\eps},\ \eps \approx 6.24\cdot 10^{-38}`}</td></tr>
					<tr><td>2026</td><td>Will Sawin, follow-up (reported in secondary sources)</td><td class="bound">exponent ${tex`\approx 1.014`}, reportedly</td></tr>
				</table>
				<p>The upper bound ${tex`O(n^{4/3})`} is still the best known; the new work does not touch it. The new lower bound beats ${tex`n^{1+c/\log\log n}`} for every ${tex`c`}, but only for enormous ${n}, as Figure 6 makes concrete. What died is the belief that the grid is essentially optimal. The answer now lies somewhere between ${tex`n^{1+\eps}`} and ${tex`n^{4/3}`}, and nobody knows where.</p>
			</section>

			<section id="modulus">
				<h2><small>4</small>Unit-modulus numbers: Gaussian integers, then CM fields</h2>
				<p>A different way to see the grid: a unit vector in the plane is a complex number of modulus 1, and a set has many unit distances when many differences ${tex`x - y`} have modulus 1. Complex numbers of modulus 1 that are algebraic and have small denominators are easy to make: take a Gaussian integer ${tex`\alpha`} and divide by its conjugate.</p>
				<div class="ud-eq">
					${texBlock`\begin{gathered} u = \alpha/\bar\alpha, \qquad |u| = |\alpha|/|\bar\alpha| = 1 \\ \alpha = 2 + i: \quad u = \frac{2 + i}{2 - i} = \frac{3 + 4i}{5}, \qquad 3^2 + 4^2 = 5^2 \end{gathered}`}
				</div>
				<div id="fig-gaussian"></div>
				<p>The denominators cannot be avoided. By a theorem of Kronecker, an algebraic integer all of whose conjugates have modulus 1 is a root of unity; in ${Zi} these are just ${tex`\pm 1, \pm i`}. Unit-modulus numbers worth having live in a fractional ideal with denominators, and the plan will be to work in a lattice like ${tex`p^{-2k}\mathcal{O}_K`} that is fine enough to contain many of them.</p>
				<p>Now go up in degree. A number field ${tex`K`} of degree ${tex`2f`} that is a totally imaginary quadratic extension of a totally real field ${tex`L`} is a <b>CM field</b>; the standard example is ${tex`K = L(i)`}. Such a field has ${tex`f`} pairs of complex embeddings ${tex`\sigma_1, \dots, \sigma_f`} (and their conjugates), and complex conjugation on ${tex`K`} commutes with every one of them: ${tex`\sigma(\bar x) = \overline{\sigma(x)}`}. Two consequences make the whole construction work.</p>
				<ol class="ud-steps">
					<li><b>${tex`\alpha/\bar\alpha`} is unit-modulus everywhere.</b> For every ${tex`\alpha \in K`} and every embedding ${tex`\sigma`}, ${tex`|\sigma(\alpha/\bar\alpha)| = |\sigma(\alpha)| / |\overline{\sigma(\alpha)}| = 1`}. One division gives a number of modulus 1 in all ${tex`f`} complex coordinates at once.</li>
					<li><b>Modulus 1 once means modulus 1 always.</b> If ${tex`|\sigma(w)| = 1`} for a single embedding, then ${tex`w\bar w`} is an element of the totally real field ${tex`L`} with ${tex`\sigma(w\bar w) = 1`}; since ${tex`\sigma`} is injective, ${tex`w\bar w = 1`}, and then ${tex`|\tau(w)| = 1`} for every embedding ${tex`\tau`}. In a field that is not CM, a number can have modulus 1 in one coordinate and any size in the others.</li>
				</ol>
			</section>

			<section id="embeddings">
				<h2><small>5</small>One number, every embedding</h2>
				<p>The smallest interesting example is ${tex`K = \Q(\zeta_8) = \Q(i, \sqrt{2})`}, with ${tex`\zeta_8 = e^{i\pi/4}`}. It is a CM field of degree 4 over the totally real field ${tex`L = \Q(\sqrt{2})`}, and its ring of integers is ${Zz} (true for every cyclotomic field), with discriminant 256. It has two complex places:</p>
				<div class="ud-eq">
					${texBlock`\begin{gathered} \sigma_1: \zeta_8 \mapsto e^{i\pi/4}, \qquad \sigma_2: \zeta_8 \mapsto e^{3i\pi/4} \\ x \mapsto \bigl(\sigma_1(x), \sigma_2(x)\bigr) \in \C^2 = \R^4, \qquad \mathcal{O}_K = \Z[\zeta_8] \text{ becomes a lattice of covolume } 4 \end{gathered}`}
					<small>For ${tex`x = a + b\zeta + c\zeta^2 + d\zeta^3`}:</small>
					${texBlock`\begin{gathered} |\sigma_1(x)|^2 = A + B\sqrt{2}, \qquad |\sigma_2(x)|^2 = A - B\sqrt{2} \\ A = a^2 + b^2 + c^2 + d^2, \qquad B = ab + bc + cd - ad \end{gathered}`}
				</div>
				<p>So ${tex`x/D`} has modulus 1 in both coordinates exactly when ${tex`A = D^2`} and ${tex`B = 0`}, an integer condition the figures below test directly. Multiplying by such a ${tex`u`} turns the plane of the first coordinate by an angle ${tex`\theta_1`} and the plane of the second by ${tex`\theta_2`}: a <b>double rotation</b> of ${tex`\R^4`}. Here the quaternions enter. Identify ${tex`\C^2`} with ${tex`\H`} by ${tex`(z_1, z_2) \mapsto z_1 + z_2 j`}. Left multiplication by ${tex`e^{i\alpha}`} turns both planes by ${tex`\alpha`}; right multiplication by ${tex`e^{i\beta}`} turns them by ${tex`\beta`} and ${tex`-\beta`}, because ${tex`j\cdot e^{i\beta} = e^{-i\beta}\cdot j`}. So</p>
				<div class="ud-eq">
					<small>Multiplication by ${tex`u`} as a pair of unit quaternions</small>
					${texBlock`u\cdot(z_1 + z_2 j) = q_L\,(z_1 + z_2 j)\,q_R, \qquad q_L = e^{i(\theta_1+\theta_2)/2}, \quad q_R = e^{i(\theta_1-\theta_2)/2}`}
				</div>
				<p>The three quadratic subfields of ${Qz} split this neatly. A unit-modulus number from ${tex`\Q(i)`}, like ${tex`(3 + 4i)/5`}, has ${tex`\theta_2 = -\theta_1`} and ${tex`q_L = 1`}: a pure right-isoclinic rotation. One from ${tex`\Q(\sqrt{-2})`}, like ${tex`(-1 + 2\sqrt{-2})/3`}, has ${tex`\theta_2 = \theta_1`} and ${tex`q_R = 1`}: left-isoclinic. Their product is a general double rotation. In every case ${tex`\sigma(u)`} lies on the Clifford torus ${tex`|z_1| = |z_2| = 1`}.</p>
				<div id="fig-fourd"></div>
				<p>In the real construction the field has ${tex`f`} complex places, the lattice lives in ${tex`\C^f`}, and a unit-modulus element turns ${tex`f`} planes at once. The picture with ${tex`f = 2`} is the most that fits into quaternions; the counting below needs ${tex`f`} to go to infinity.</p>
			</section>

			<section id="shadow">
				<h2><small>6</small>The shadow of a lattice</h2>
				<p>Here is the idea that the grid could not have. Put the ring of integers ${OK} into ${tex`\C^f`} by its ${tex`f`} complex embeddings (the Minkowski embedding), take a fine lattice ${tex`\Lambda = p^{-2k}\mathcal{O}_K`}, cut out a window, and project to a single coordinate.</p>
				<ol class="ud-steps">
					<li><b>The window.</b> ${tex`W = (a + \Lambda) \cap B_R`}, the points of a translate of ${tex`\Lambda`} in the polydisc ${tex`B_R = \{|z_1|, \dots, |z_f| \le R\}`}. Bounding every coordinate is what makes ${tex`W`} finite; ${tex`\Lambda`} is a lattice of full rank in ${tex`\C^f`}.</li>
					<li><b>The shadow.</b> ${P} = the first coordinates of ${tex`W`}, a finite set in ${tex`\C = \R^2`}. The first embedding is injective on ${tex`K`}, so distinct points of ${tex`W`} have distinct shadows.</li>
					<li><b>The unit pairs.</b> If ${tex`u \in \Lambda`} has modulus 1 in every embedding, then ${tex`x`} and ${tex`x + u`} differ by a vector of length 1 in every coordinate, in particular in the first. Whenever both lie in ${tex`W`}, their shadows are at distance 1. And by the CM property, every unit pair in the shadow arises this way.</li>
				</ol>
				<div id="fig-shadow"></div>
				<p>The window polydisc has volume ${tex`(\pi R^2)^f`}; the lattice is fine, with covolume governed by ${tex`\delta`} (the minimum separation of its points in the sup norm) and a parameter ${tex`v`} bounding how skewed it is. For each unit-modulus ${tex`u`}, the points ${tex`x \in W`} with ${tex`x + u \in W`} fill the overlap of the polydisc with its translate by ${tex`u`}, which in every coordinate is a fixed fraction of a disc of radius ${tex`R`}; different ${tex`u`} give different pairs. Lemma 2.1 of the digest makes this precise:</p>
				<div class="ud-eq">
					<small>Lemma 2.1 (arXiv:2605.20695), shape of the bounds</small>
					${texBlock`2\nu(\mathcal{P}) \ge \left(\frac{u\cdot \pi R^2}{4v\delta^2}\right)^{f}, \qquad |\mathcal{P}| \le \left(\frac{9R^2}{\delta^2}\right)^{f}`}
					<small>${tex`\nu`} = unit-distance pairs; ${tex`u`} plays the role of a per-place count of unit-modulus elements</small>
				</div>
				<p>Both sides are exponential in the number of places ${tex`f`}. If the base on the left beats the base on the right, that is ${tex`u\cdot\pi/(36v) > 1`} with ${tex`R = 2`}, then ${tex`\nu`} grows like a fixed power ${tex`|\mathcal{P}|^{1+\eps}`} as ${tex`f \to \infty`}. With ${tex`f`} and the lattice fixed, as in the figure, it does not: ${tex`\text{pairs}/n`} stays below ${tex`|U|/2`} however large the window, so the exponent drifts back to 1. One could also refine the lattice, but according to the digest, Sawin remarked that over a fixed field the exponent cannot be improved; the growing degree is essential.</p>
			</section>

			<section id="classes">
				<h2><small>7</small>Pigeonholing ideal classes</h2>
				<p>Where do many unit-modulus elements of ${tex`\Lambda`} come from? Take a prime ${tex`p`} that splits completely in ${tex`L`}. In ${tex`K`} it splits further into primes ${tex`P_j, \bar P_j`}, one conjugate pair for each of the ${tex`f`} places. Set ${tex`Q = \prod_j (P_j \bar P_j)^k`}; since the ${tex`P_j \bar P_j`} multiply to ${tex`(p)`}, ${tex`Q = p^k\mathcal{O}_K`} and ${tex`Q^{-2} = p^{-2k}\mathcal{O}_K = \Lambda`}. Now count as in ${Zi}:</p>
				<ol class="ud-steps">
					<li>The ideals ${tex`I_a = \prod P_j^{a_j}\, \bar P_j^{k - a_j}`}, ${tex`0 \le a_j \le k`}, are ${tex`(k + 1)^f`} distinct ideals of the same norm.</li>
					<li>In ${Zi} each would be principal. In ${tex`K`} they need not be: they fall into ${tex`h(K)`} ideal classes. Some class contains at least ${tex`(k + 1)^f/h(K)`} of them.</li>
					<li>Fix ${tex`I_b`} in that class. For each ${tex`I_a`} in the same class, ${tex`I_a I_b^{-1} = \prod (P_j/\bar P_j)^{a_j - b_j}`} is principal, ${tex`= (\alpha)`}. Its conjugate ideal is its inverse, so ${tex`\alpha\bar\alpha`} is a unit.</li>
					<li>${tex`u = \alpha/\bar\alpha`} has ${tex`|u| = 1`} in every embedding (Section 4), lies in ${tex`Q^{-2} = \Lambda`}, and different ${tex`a`} give different ${tex`u`}.</li>
				</ol>
				<div class="ud-eq">
					<small>Lemma 2.2 (arXiv:2605.20695)</small>
					${texBlock`U = \{u \in Q^{-2} : |u| = 1\}, \qquad |U| \ge \prod_j (k_j + 1) \,/\, h(K)`}
				</div>
				<div id="fig-pigeon"></div>
				<p>The toy field of Figures 3 and 4 has class number 1, and the lemma is an equality up to roots of unity: in ${tex`D^{-1}\Z[\zeta_8]`} the unit-modulus elements number ${tex`8\cdot\prod (k_j + 1)`}. For ${tex`D = 5`}, ${tex`3\cdot 8 = 24`}; for ${tex`D = 17`}, where 17 splits into four primes, ${tex`3\cdot 3\cdot 8 = 72`}; both checked by exhaustive search. In a field of large degree the class number is large too, and the whole difficulty is to keep it from eating the ${tex`(k + 1)^f`}.</p>
				<p>That is the job of the <b>class field tower</b>. Golod and Shafarevich showed in 1964 that some number fields have an infinite tower of unramified extensions: fields of degree going to infinity whose <b>root discriminant</b> ${tex`|d_K|^{1/[K:\Q]}`} stays bounded. Their criterion for a pro-${tex`p`} group ${tex`G`} with ${tex`d(G)`} generators and ${tex`r(G)`} relations: the tower is infinite when ${tex`r(G) \le d(G)^2/4`}. The digest takes a totally real ${tex`L`} in such a tower, unramified outside a finite set ${tex`T`} of odd primes, and ${tex`K = L(i)`}. Its example is ${tex`T = \{3, 5, 7, 11, 13, 17\}`} and ${tex`S = \{101, \infty\}`}, with ${tex`d = 5`} and ${tex`r \le 6 \le 25/4`}. Then the root discriminant of ${tex`K`} stays below</p>
				<div class="ud-eq">
					${texBlock`r = \prod_{q \in T \cup \{2\}} q = 2\cdot 3\cdot 5\cdot 7\cdot 11\cdot 13\cdot 17 = 510510`}
					<small>while ${tex`[K : \Q] \to \infty`} up the tower</small>
				</div>
				<p>Bounded root discriminant keeps the class number, and the shape of the lattice ${OK}, under control per place. In the parameters of the next section, as we read them, this cost appears as a factor ${tex`r^2`} per place: ${tex`u = (k + 1)\cdot r^{-2}`}. This is a sketch; the digest credits the key inputs to ideas that, at least in retrospect, may be attributed to Ellenberg–Venkatesh, Golod–Shafarevich and Hajir–Maire–Ramakrishna, and the group-theoretic verification of the example is in the paper, not here.</p>
			</section>

			<section id="counting">
				<h2><small>8</small>Counting: why ${tex`1 + \eps`}, and why ${eps} is tiny</h2>
				<p>Put the pieces together. The digest fixes ${tex`R = 2`} (so ${tex`9R^2 = 36`}) and the following parameters, where ${tex`r = 510510`} is the root discriminant bound:</p>
				<table class="ud-params">
					<tr><td>${tex`v = r/2`}</td><td>skewness bound</td><td class="num">255255</td></tr>
					<tr><td>${tex`k = \lceil 18r^3/\pi \rceil - 1`}</td><td>exponent of each prime</td><td class="num">762316628416213961</td></tr>
					<tr><td>${tex`u = (k + 1)\cdot r^{-2}`}</td><td>unit-modulus elements per place</td><td class="num">${tex`\approx 2.925\cdot 10^6`}</td></tr>
					<tr><td>${tex`\delta = p^{-2k}`}</td><td>separation of ${tex`\Lambda = p^{-2k}\mathcal{O}_K`}</td><td class="num">${tex`101^{-1.5\cdot 10^{18}}`} at ${tex`p = 101`}</td></tr>
					<tr><td>${tex`u\pi/(36v)`}</td><td>ratio of the two bases</td><td class="num">${tex`1 + 8.78\cdot 10^{-19}`}</td></tr>
				</table>
				<p>Here ${tex`18r^3/\pi = 762316628416213961.33\ldots`}, so ${tex`k`} is the smallest integer with ${tex`u > 36v/\pi`}; it is chosen to make the ratio of the bases exceed 1, and it does so by a margin of less than ${tex`10^{-18}`}. The exponent is then</p>
				<div class="ud-eq">
					<small>The exponent, fixed as ${tex`f \to \infty`}</small>
					${texBlock`\begin{aligned} \frac{\log \nu}{\log |\mathcal{P}|} &\to 1 + \frac{\log\bigl(u\pi/(36v)\bigr)}{\log(36/\delta^2)} \\ &= 1 + \frac{\log(\lceil x \rceil / x)}{\log 36 + 4k\log p}, \qquad x = 18r^3/\pi \\ &\approx 1 + \frac{8.78\cdot 10^{-19}}{1.41\cdot 10^{19}} \approx 1 + 6.24\cdot 10^{-38} \end{aligned}`}
				</div>
				<p>We recomputed this with exact integers (BigInt, and 80 digits of ${tex`\pi`} for the fractional part of ${tex`x`}): ${tex`r^3 = 133049351085651000`}, and with ${tex`p = 101`}, the finite prime in the example's set ${tex`S`}, the formula gives ${tex`\eps = 6.239\cdot 10^{-38}`}, matching the value quoted in the digest. Two things make ${eps} tiny: the margin ${tex`u\pi/(36v) - 1 \approx 10^{-18}`} in the numerator, and the logarithm of a lattice spacing ${tex`p^{-2k}`} with ${tex`k \approx 7.6\cdot 10^{17}`} in the denominator. Neither seems intrinsic to the idea: Sawin's follow-up reportedly reaches an exponent of about 1.014.</p>
				<div id="fig-exponent"></div>
				<p>The point is that ${eps} does not depend on ${tex`f`}. The number of points ${tex`|\mathcal{P}|`} grows like ${tex`(36/\delta^2)^f`} and the number of unit pairs like a slightly larger base to the same power, so the exponent stays above ${tex`1 + \eps`} all the way up the class field tower, while ${tex`|\mathcal{P}| \to \infty`}. A fixed field gives nothing of the kind: the growing degree, made affordable by the bounded root discriminant, is the whole trick.</p>
				<div class="aside">The construction is completely explicit in principle, and completely out of reach in practice. With the digest's numbers, it overtakes Erdős's grid (with ${tex`c = 1`}) only when ${tex`\ln\ln n`} exceeds about ${tex`1.6\cdot 10^{37}`}. No picture of a set that beats the grid will ever be drawn.</div>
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
							<li>${tex`u(n) \ge n^{1+\eps}`} for a fixed ${tex`\eps > 0`}: the conjecture ${tex`u(n) = n^{1+o(1)}`} is false</li>
							<li>Lattices in a fixed number field cannot do this; growing degree with bounded root discriminant can</li>
							<li>The digest's ${tex`\eps \approx 6.24\cdot 10^{-38}`}; reportedly about 0.014 after Sawin</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--accent)">
						<h3>Still open</h3>
						<ul>
							<li>The true exponent: anywhere between ${tex`1 + \eps`} and ${tex`4/3`}</li>
							<li>Whether Spencer–Szemerédi–Trotter's ${tex`n^{4/3}`} can be improved at all</li>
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
				<p style="color:var(--dim);font-size:13px">The figures compute what they show. Grid pair counts, the points of ${Zz} in each window and the unit pairs of each shadow are exact integer computations; the claim that the shadow has no other unit pairs was also checked against a floating-point search over all pairs. The class-group figure uses a stylized cyclic group, and the exponent figure sets unknown constants to 1. The paper's parameters were recomputed with BigInt arithmetic. Statements about how the result was found follow the announcement and the digest; Sawin's exponent is from secondary reports.</p>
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
