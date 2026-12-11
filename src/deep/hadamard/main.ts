import { mountNav } from '../../nav';
import { tex, texBlock, texify } from '../../tex';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/hadamard';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { autocorrFigure } from './figures/autocorr';
import { matrixFigure } from './figures/matrix';
import { sieveFigure } from './figures/sieve';
import { smallFigure } from './figures/small';
import { twelveFigure } from './figures/twelve';
import { williamsonFigure } from './figures/williamson';
import '../deep.css';
import './hadamard.css';

// Deep dive: the Hadamard matrices of order 668 and eleven further orders
// announced in August 2026. The page explains the classical constructions,
// Williamson's quaternion array and the Goethals–Seidel array, then rebuilds
// nine of the twelve matrices from the published sign string and checks
// H·Hᵀ = n·I in the browser. Structure and status follow Egan, Kotsireas,
// London and Ó Catháin, arXiv:2610.27175v2.

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'hadamard')!;
mountNav('deep', 'hadamard');

const ext = (href: string, label: string): string => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
const POST = 'https://x.com/__alpoge__/status/2087504785952182273';
const EGAN = 'https://arxiv.org/abs/2610.27175v2';
const EPOCH = 'https://epoch.ai/frontiermath/open-problems/hadamard';
const MATHWORLD = 'https://mathworld.wolfram.com/HadamardMatrix.html';
const SLOANE = 'http://neilsloane.com/hadamard/';
const MATH74 = 'https://www.math74.com/Hadamard/';

const SECTIONS: Sections = [
	['question', 'Rows at right angles'],
	['classical', 'Sylvester, Paley and the gaps'],
	['quaternions', 'Williamson’s quaternion array'],
	['goethals', 'Four sequences and a border'],
	['matrix', 'Order 668'],
	['twelve', 'The twelve orders'],
	['status', 'How they were found, and who checked'],
	['open', 'What remains open'],
	['sources', 'Sources and checks'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#hadamard">Timeline 2026</a> · Deep dive · Combinatorics · 12 August 2026</p>
			<h1>Hadamard matrices of order 668 and eleven more</h1>
			<p class="dek">A Hadamard matrix is a square array of ${tex`+1`}s and ${tex`-1`}s in which any two rows agree in exactly half their places. One is conjectured to exist whenever the size is a multiple of 4, and for twenty years the smallest size with no known example was 668. In August 2026 a string of 23,828 plus and minus signs was posted that encodes examples of that size and of the eleven other missing sizes below 2000. A claim like this needs no trust: this page rebuilds the matrix of order 668 from the signs and checks all 222,778 pairs of rows while you read.</p>
			<dl class="facts">
				<dt>Conjecture</dt><dd>A Hadamard matrix of order ${tex`n`} exists for every ${tex`n`} divisible by 4 (Paley, 1933). Open.</dd>
				<dt>Before</dt><dd>Known for every multiple of 4 below 668, and for all but twelve below 2000</dd>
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
				<h2><small>1</small>Rows at right angles</h2>
				<p class="lead">How large can the determinant of a matrix be if its entries are at most 1 in size?</p>
				<p>The determinant is the volume of the box spanned by the rows. Each row of an ${tex`n \times n`} matrix with entries in ${tex`[-1, 1]`} has length at most ${tex`\sqrt n`}, and a box is largest when its edges are perpendicular, so</p>
				${texBlock`|\det M| \;\le\; n^{n/2},`}
				<p>with equality exactly when every entry is ${tex`\pm1`} and the rows are mutually orthogonal. This is Hadamard's inequality (1893), and a matrix attaining it is a <b>Hadamard matrix</b>: a ${tex`\pm1`} matrix ${tex`H`} with ${tex`HH^T = nI`}.</p>
				<div id="fig-small"></div>
				<p>Orthogonality is restrictive. Negate columns so that the first row is all ${tex`+1`}. A second row orthogonal to it has as many ${tex`+1`}s as ${tex`-1`}s, so ${tex`n`} is even. A third row must split each of those halves evenly again, so ${tex`n`} is divisible by 4. Apart from the sizes 1 and 2, a Hadamard matrix can exist only when ${tex`4 \mid n`}. Nothing further is known to stand in the way, and Paley conjectured in 1933 that nothing does:</p>
				${texBlock`\text{a Hadamard matrix of order } n \text{ exists for every } n \text{ divisible by } 4.`}
				<p>The conjecture carries Hadamard's name. These matrices are used wherever signals have to be as distinguishable as possible. The rows of a Hadamard matrix of order 32 and their negatives were the code that returned the Mariner 9 pictures of Mars in 1971, and any Hadamard matrix of order ${tex`4t`} yields a symmetric block design on ${tex`4t - 1`} points.</p>
			</section>

			<section id="classical">
				<h2><small>2</small>Sylvester, Paley and the gaps</h2>
				<p>Three constructions from before 1940 produce most small orders.</p>
				<p><b>Sylvester (1867).</b> If ${tex`H`} is a Hadamard matrix, so is ${tex`\left(\begin{smallmatrix} H & H\\ H & -H\end{smallmatrix}\right)`}. More generally the Kronecker product of Hadamard matrices of orders ${tex`a`} and ${tex`b`} is one of order ${tex`ab`}. Starting from the ${tex`1 \times 1`} matrix this gives every power of 2.</p>
				<p><b>Paley (1933).</b> Let ${tex`q`} be a prime power and ${tex`\chi(x)`} be ${tex`+1`} when ${tex`x`} is a nonzero square in the field with ${tex`q`} elements, ${tex`-1`} when it is not a square, and 0 for ${tex`x = 0`}. The matrix ${tex`Q_{xy} = \chi(y - x)`} satisfies ${tex`QQ^T = qI - J`}, where ${tex`J`} is the all-ones matrix, because ${tex`\sum_z \chi(z)\chi(z + s) = -1`} for every ${tex`s \ne 0`}. Bordering ${tex`Q`} with a row and column of ones turns the ${tex`-1`} into 0. This gives a Hadamard matrix of order ${tex`q + 1`} when ${tex`q \equiv 3 \bmod 4`}, and one of order ${tex`2(q + 1)`} when ${tex`q \equiv 1 \bmod 4`}.</p>
				<div id="fig-sieve"></div>
				<p>The pattern of autocorrelation ${tex`-1`} at every shift, repaired by a border, will return. The first order these methods miss is 92. It was found in 1962 by Baumert, Golomb and Hall, with a computer search at the Jet Propulsion Laboratory. After that the smallest unknown order moved up slowly: 116 was settled in 1966, by 1977 the smallest open order was 268, Sawade found it in 1985, and Kharaghani and Tayfeh-Rezaie found 428 in 2004. From then until 12 August 2026 the smallest open order was 668.</p>
			</section>

			<section id="quaternions">
				<h2><small>3</small>Williamson’s quaternion array</h2>
				<p>The construction behind order 92, and behind every matrix on the rest of this page, starts from the quaternions. Multiplying on the left by ${tex`q = a + bi + cj + dk`} is a linear map of ${tex`\H = \R^4`}, and since ${tex`|qx| = |q|\,|x|`}, its matrix has orthogonal rows of squared length ${tex`a^2 + b^2 + c^2 + d^2`}:</p>
				${texBlock`L_q = \begin{pmatrix} a & b & c & d\\ -b & a & -d & c\\ -c & d & a & -b\\ -d & -c & b & a \end{pmatrix}, \qquad L_q L_q^T = (a^2 + b^2 + c^2 + d^2)\, I_4 .`}
				<p>With ${tex`a = b = c = d = 1`} this is a Hadamard matrix of order 4. Williamson's observation (1944) was that the identity ${tex`L_qL_q^T = |q|^2 I`} uses only that ${tex`a, b, c, d`} commute with each other. So they may be replaced by matrices. If ${tex`A, B, C, D`} are symmetric ${tex`\pm1`} matrices of order ${tex`m`} that commute, then the same array, now of order ${tex`4m`}, satisfies</p>
				${texBlock`HH^T = I_4 \otimes (A^2 + B^2 + C^2 + D^2),`}
				<p>and it is a Hadamard matrix as soon as ${tex`A^2 + B^2 + C^2 + D^2 = 4m\,I`}. Circulant matrices, in which each row is the previous one shifted cyclically, always commute, so the search is for four symmetric sequences of signs.</p>
				<div id="fig-williamson"></div>
				<p>Summing the equation over a row shows that the four row sums ${tex`a, b, c, d`} satisfy ${tex`a^2 + b^2 + c^2 + d^2 = 4m`}, a representation as a sum of four squares, which exists by Lagrange's theorem and which is itself the norm identity of the quaternions. Williamson matrices do not exist for every ${tex`m`}: there are none of order 35 (Ðoković), nor of orders 47, 53 or 59 (Holzmann, Kharaghani and Tayfeh-Rezaie). The array is too rigid.</p>
			</section>

			<section id="goethals">
				<h2><small>4</small>Four sequences and a border</h2>
				<p>Goethals and Seidel (1970) removed the symmetry requirement by changing the array. Let ${tex`R`} be the matrix with ones on the anti-diagonal. For any circulants, ${tex`BR`} is symmetric and ${tex`A\,(BR) = (BR)\,A^T`}, and that is enough for the cross terms to cancel in</p>
				${texBlock`H = \begin{pmatrix} A & BR & CR & DR\\ -BR & A & D^TR & -C^TR\\ -CR & -D^TR & A & B^TR\\ -DR & C^TR & -B^TR & A \end{pmatrix}, \qquad HH^T = I_4 \otimes (AA^T + BB^T + CC^T + DD^T).`}
				<p>The sign pattern is still that of ${tex`L_q`}. The condition on the four first rows ${tex`a, b, c, d`} is now only about their <b>periodic autocorrelations</b> ${tex`P_a(s) = \sum_i a_i a_{i+s}`}, with indices taken around a circle of length ${tex`m`}: the off-diagonal entries of ${tex`AA^T`} are the numbers ${tex`P_a(s)`}, so one needs</p>
				${texBlock`P_a(s) + P_b(s) + P_c(s) + P_d(s) = 0 \qquad \text{for every shift } s \ne 0 .`}
				<p>Each ${tex`P(s)`} on its own behaves like a sum of ${tex`m`} random signs, of size about ${tex`\sqrt m`}. The four have to cancel exactly at every one of ${tex`m - 1`} shifts.</p>
				<p>A variant relaxes the target, as Paley's construction did. Suppose instead that the four autocorrelations add up to ${tex`-4`} at every nonzero shift. Then the array above, of order ${tex`4m`}, has rows of squared length ${tex`4m`} and inner product ${tex`-4`} between any two rows in the same block of ${tex`m`}. Add four columns on the left that are constant on each block, with the four patterns ${tex`{+}{+}{+}{-}`}, ${tex`{-}{-}{+}{-}`}, ${tex`{-}{+}{-}{-}`}, ${tex`{+}{-}{-}{-}`}. These are mutually orthogonal, so they add ${tex`+4`} to inner products within a block and nothing between blocks. Four further rows complete a Hadamard matrix of order ${tex`4m + 4`}. Egan, Kotsireas, London and Ó Catháin state this as their Theorem 5 and call the four sequences a <b>Legendre quadruple</b>, after the Legendre pairs of the two-circulant version. Their row sums must be ${tex`\pm 2, 0, 0, 0`}.</p>
			</section>

			<section id="matrix">
				<h2><small>5</small>Order 668</h2>
				<p>${tex`668 = 4\cdot 167`}, and neither ${tex`667 = 23\cdot 29`} nor ${tex`333 = 3^2\cdot 37`} is a prime power, so Paley's constructions do not apply. The matrix announced in 2026 has the bordered form of the last section with ${tex`m = 166`}: ${tex`4\cdot166 + 4 = 668`}. Its data is four sequences of 166 signs, the first 664 characters of the published string.</p>
				<div id="fig-matrix"></div>
				<div id="fig-autocorr"></div>
				<p>In the language of design theory the positions of the ${tex`-1`}s in the four sequences are subsets of the integers modulo 166 with 82, 83, 83 and 83 elements, and every nonzero residue occurs exactly 164 times as a difference of two elements of the same subset: supplementary difference sets with parameters ${tex`4\text{-}\{166;\ 82, 83, 83, 83;\ 164\}`}. The two statements are equivalent, since ${tex`\sum P(s) = 4\cdot166 - 4\,(82 + 83 + 83 + 83) + 4\cdot 164 = -4`}.</p>
			</section>

			<section id="twelve">
				<h2><small>6</small>The twelve orders</h2>
				<p>All twelve orders are 4 times a prime ${tex`p \equiv 3 \bmod 4`}: the primes 167, 179, 223, 283, 311, 347, 359, 419, 443, 479, 487, 491. The published data falls into three kinds. Five matrices are plain Goethals–Seidel arrays of four circulants of prime order ${tex`p`}. Four, including 668, are bordered arrays from Legendre quadruples of length ${tex`p - 1`}. Three use four generators on a group that is not cyclic, with a wider border, by a theorem (Theorem 7) that Egan and his coauthors formulated from analysing these three matrices.</p>
				<div id="fig-twelve"></div>
			</section>

			<section id="status">
				<h2><small>7</small>How they were found, and who checked</h2>
				<p><b>The announcement.</b> On 12 August 2026 Levent Alpöge posted ${ext(POST, 'a thread of three messages')}. The first is the string of signs. The second is a short, deliberately cryptic shell program that assembles the twelve matrices from it. The third reads, in full, “[weekend fun w @tehwalris, Saul Reynolds-Haertle, and of course claude:)) i only claim bad suggestions!!]”. There is no paper, and no description of the search. ${ext(EPOCH, 'Epoch AI')}, which had listed order 668 among its open problems, describes the solution as “posted in the form of a puzzle” and has “provisionally marked the problem as being solved by AI”, subject to revision if the humans turn out to have contributed the core ideas.</p>
				<p><b>What the matrices reveal.</b> Egan, Kotsireas, London and Ó Catháin (${ext(EGAN, 'arXiv:2610.27175')}, October 2026) verified the twelve matrices and worked out their structure, which is the source of Figure 6. Some of it points to how the search was organised. In ten of the twelve the generators are invariant under a group of multipliers, which cuts the number of free signs from several hundred to between 42 and 128. The five unbordered matrices also have unusually flat Fourier spectra, far flatter than a typical solution with the same symmetry, which the authors take to suggest “that the search at ${tex`b = 0`} was restricted to sequences with nearly flat spectra”. For 668 and 716 they find neither feature: no multiplier group, all 664 or 712 signs free, spectra not unusually flat, “so there is no evidence that either restriction was used at these orders”. How those two were found is not known from the outside.</p>
				<p><b>Verification.</b> Checking a Hadamard matrix is a matrix multiplication, and several parties have done it.</p>
				<table class="history">
					<tr><th>Who</th><th>What</th><th>Status</th></tr>
					<tr><td style="width:170px">Egan et al.</td><td>“In this paper we verify and analyse the claimed matrices”: all twelve, with programs written by Claude Opus 5.5 under their direction, per the paper's statement of AI use</td><td class="bound">preprint</td></tr>
					<tr><td>${ext(MATHWORLD, 'MathWorld')}</td><td>records that Egan et al. “independently verified the twelve August constructions”</td><td class="bound">reference work</td></tr>
					<tr><td>this page</td><td>rebuilds nine of the twelve from the sign string with its own code and checks every pair of rows; the three over non-cyclic groups are not reconstructed</td><td class="bound">Figures 4 and 6</td></tr>
					<tr><td>${ext(SLOANE, 'Sloane’s library')}</td><td>the standard online collection of Hadamard matrices did not yet include these orders on 15 November 2026</td><td class="bound">not listed</td></tr>
				</table>
				<p>There is no Lean formalization and none is needed for the existence statement, which is a finite computation anyone can repeat. This page obtained the sign string through two public mirrors of the post, which agree byte for byte, and did not run the posted program: the layout of the string was read from it, and Figure 4 uses this site's own implementation of the Goethals–Seidel array.</p>
			</section>

			<section id="open">
				<h2><small>8</small>What remains open</h2>
				<p><b>The conjecture.</b> Twelve examples do not prove a statement about every multiple of 4. With the 2026 matrices, and some thirty further orders settled in the weeks after by Egan and his coauthors and by others, a Hadamard matrix is known at every admissible order below 2396. The paper lists 95 orders up to 10,000 that are still open, the smallest being ${tex`2396 = 4\cdot 599`}; every prime in that list is ${tex`\equiv 3 \bmod 4`}.</p>
				<p><b>Infinite families.</b> Every one of the new matrices was found by computer, one order at a time. Whether Legendre pairs exist at every odd length, and whether there is any infinite family of the sequences used here, are open (Problems 1 and 3 of the paper). The best general theorems are asymptotic: for every odd ${tex`q`} there is a Hadamard matrix of order ${tex`2^t q`} once ${tex`t \ge a + b\log_2 q`}, where Seberry proved ${tex`b = 2`} and later work reduced it below ${tex`3/8`}. The conjecture is the case ${tex`a = 2`}, ${tex`b = 0`}.</p>
				<p><b>The method.</b> What search found four sequences of 166 free signs with exactly cancelling autocorrelations has not been published. Until it is, the result is a list of certificates: easy to check, and not yet an explanation.</p>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources and checks</h2>
				<ol class="sources">
					<li>L. Alpöge, with P. Voinov and S. Reynolds-Haertle, ${ext(POST, 'announcement of 12 August 2026')}: the sign string (embedded in this site's source with its SHA-256) and the assembling program (not reproduced or run).</li>
					<li>R. Egan, I. S. Kotsireas, S. London, P. Ó Catháin, ${ext(EGAN, '<i>Recent progress in the construction of Hadamard matrices</i>')}, arXiv:2610.27175v2, 3 November 2026; pinned by checksum. Source for the history in section 2, Theorems 3, 5 and 7, Tables 1 and 2, and section 8. Their own matrices are at ${ext(MATH74, 'math74.com/Hadamard')}.</li>
					<li>${ext(EPOCH, 'Epoch AI, <i>Hadamard Matrix of Order 668</i>')} and ${ext(MATHWORLD, 'MathWorld, <i>Hadamard Matrix</i>')}, as read on 15 November 2026.</li>
					<li>J. Hadamard, Résolution d'une question relative aux déterminants, Bull. Sci. Math. 17 (1893). J. J. Sylvester, Phil. Mag. 34 (1867). R. E. A. C. Paley, On orthogonal matrices, J. Math. Phys. 12 (1933).</li>
					<li>J. Williamson, Hadamard's determinant theorem and the sum of four squares, Duke Math. J. 11 (1944). L. D. Baumert, S. W. Golomb, M. Hall Jr., Discovery of an Hadamard matrix of order 92, Bull. AMS 68 (1962). J.-M. Goethals, J. J. Seidel, A skew Hadamard matrix of order 36, J. Austral. Math. Soc. 11 (1970).</li>
					<li>H. Kharaghani, B. Tayfeh-Rezaie, A Hadamard matrix of order 428, J. Combin. Des. 13 (2005), 435–440.</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Checks run in the page and in <code>npm run test:hadamard</code>: the published string has the pinned SHA-256 and the slots tile it exactly; Sylvester, Paley I and Paley II matrices are Hadamard; the classical constructions reach every order below 92 and miss 136 orders up to 2000, the twelve among them; Williamson matrices found by search for ${tex`m \le 19`} give Hadamard matrices, with row sums squaring to ${tex`4m`}; for each of the nine cyclic orders the four generators have the row sums and set sizes of the paper's Table 2, their autocorrelations sum to 0 or ${tex`-4`} at every shift, and the assembled matrix satisfies ${tex`HH^T = nI`}; for 668 the difference count is 164 at every nonzero residue; flipping any single entry is detected in exactly ${tex`n - 1`} row pairs.</p>
			</section>
		</article>
	</div>
	${footHtml('hadamard')}`;

mountFigure('fig-small', smallFigure);
mountFigure('fig-sieve', sieveFigure);
mountFigure('fig-williamson', williamsonFigure);
mountFigure('fig-matrix', matrixFigure);
mountFigure('fig-autocorr', autocorrFigure);
mountFigure('fig-twelve', twelveFigure);

heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
