import { mountNav } from '../../nav';
import { entries } from '../../timeline/entries';
import { thumb } from '../../timeline/thumbs/threesum';
import { footHtml, heroThumb, ladderHtml, mountFigure, tocHtml, trackReading, type Sections } from '../page';
import { identityFigure, pruningFigure } from './figures/strassen';
import { lopsidedFigure } from './figures/lopsided';
import { mapFigure } from './figures/map';
import { scanFigure } from './figures/scan';
import { speedupFigure } from './figures/speedup';
import { tex } from '../../tex';
import '../deep.css';

// Deep dive: Alman & Vassilevska Williams, "Truly Subquadratic 3SUM and Truly
// Subcubic APSP via Triangles in Sparse Lopsided Graphs" (arXiv:2610.06783)

const BASE = import.meta.env.BASE_URL;
const entry = entries.find((e) => e.id === 'threesum')!;
mountNav('deep', 'threesum');

const ARXIV = 'https://arxiv.org/abs/2610.06783';
const SECTIONS: Sections = [
	['problem', 'Three numbers, zero'],
	['hypothesis', 'A hypothesis that held up a field'],
	['small', `How small is ${tex`n^{0.0008}`}?`],
	['triangles', 'From numbers to triangles'],
	['strassen', 'Fewer multiplications'],
	['wanted', 'Only the entries you want'],
	['falls', 'What falls, what stands'],
	['found', 'How it was found'],
	['sources', 'Sources'],
];

const app = document.getElementById('app')!;
app.innerHTML = `
	<div class="progress"></div>
	<header class="deep-hero">
		<div>
			<p class="eyebrow"><a href="${BASE}timeline/#threesum">Timeline 2026</a> · Deep dive · Complexity · 5 October 2026</p>
			<h1>Truly subquadratic 3SUM</h1>
			<p class="dek">Two of the load-bearing conjectures of fine-grained complexity, that 3SUM needs ${tex`n^2`} time and shortest paths need ${tex`n^3`}, are false. The savings are tiny, about ${tex`n^{0.0008}`}, and enough to change what the field can assume.</p>
			<dl class="facts">
				<dt>Paper</dt><dd><a href="${ARXIV}" target="_blank" rel="noopener">Truly Subquadratic 3SUM and Truly Subcubic APSP via Triangles in Sparse Lopsided Graphs</a> · 76 pages</dd>
				<dt>Authors</dt><dd>Josh Alman, Virginia Vassilevska Williams</dd>
				<dt>Found by</dt><dd>Claude (Anthropic); the authors understood, simplified, strengthened and extended it</dd>
				<dt>Results</dt><dd>3SUM ${tex`O(n^{1.9992})`} · APSP ${tex`O(n^{2.9995})`} · Exact Triangle ${tex`O(n^{2.9983})`}, deterministic, integers bounded by a polynomial in ${tex`n`}</dd>
				<dt>Status</dt><dd>${ladderHtml(entry)}</dd>
			</dl>
		</div>
		<div class="hero-thumb"></div>
	</header>
	<div class="doc">
		${tocHtml(SECTIONS)}
		<article>
			<section id="problem">
				<h2><small>1</small>Three numbers, zero</h2>
				<p class="lead">You get ${tex`n`} integers. Do three of them add up to zero?</p>
				<p>Trying all triples takes about ${tex`n^3/6`} steps. Sorting first brings it down to ${tex`n^2`}: fix the smallest number, then sweep two pointers towards each other over the rest. A sum that is too small moves the left pointer right, one that is too large moves the right pointer left, and every step rules out a whole row of candidates. It is a first-year exercise, and the figure runs it on real numbers.</p>
				<div id="fig-scan"></div>
				<p>For thirty years nobody could do essentially better. Clever bit tricks shaved off logarithmic factors, from ${tex`n^2/(\log n / \log\log n)^2`} (Baran, Demaine and Pătraşcu, 2005) to about ${tex`n^2/\log^2 n`} (Chan, 2018), but never a power of ${tex`n`}. That stubbornness became a hypothesis.</p>
			</section>

			<section id="hypothesis">
				<h2><small>2</small>A hypothesis that held up a field</h2>
				<p><b>The 3SUM hypothesis</b> says that no algorithm solves 3SUM in time ${tex`n^{2-\eps}`} for any ${tex`\eps > 0`}. <b>The APSP hypothesis</b> says the same for shortest paths between all pairs of vertices in a weighted graph with exponent 3. Neither could be proved; both were believed, because decades of effort had failed and because so many problems turned out to be secretly the same problem.</p>
				<p>That second part is the business of <b>fine-grained complexity</b>. Where NP-hardness separates polynomial from exponential, fine-grained reductions separate ${tex`n^2`} from ${tex`n^{1.99}`}: if problem ${tex`X`} could be solved in ${tex`n^{2-\eps}`}, then so could 3SUM. Gajentaan and Overmars started this in 1995 for geometry, showing that "are three of these points on a line?" is as hard as 3SUM. Hundreds of conditional lower bounds followed.</p>
				<table class="history">
					<tr><th>Year</th><th>Result</th><th>Bound</th></tr>
					<tr><td>1962</td><td>Floyd–Warshall: APSP by dynamic programming</td><td class="bound">${tex`n^3`}</td></tr>
					<tr><td>1976</td><td>Fredman: first sub-${tex`n^3`} APSP, and the comparison trick still used today</td><td class="bound">${tex`n^3 (\log\log n / \log n)^{1/3}`}</td></tr>
					<tr><td>1995</td><td>Gajentaan–Overmars: 3SUM-hardness for geometric problems</td><td class="bound">${tex`n^2`} believed optimal</td></tr>
					<tr><td>2005</td><td>Baran–Demaine–Pătraşcu: word tricks beat ${tex`n^2`} by log factors</td><td class="bound">${tex`n^2 / (\log n / \log\log n)^2`}</td></tr>
					<tr><td>2010</td><td>Pătraşcu: 3SUM reduces to listing triangles; lower bounds for dynamic problems. Vassilevska Williams–Williams: subcubic equivalences around APSP</td><td class="bound">—</td></tr>
					<tr><td>2014</td><td>Williams: APSP beats every polylog factor. Grønlund–Pettie: decision trees of depth ${tex`n^{1.5}`} for 3SUM</td><td class="bound">${tex`n^3 / 2^{\Omega(\sqrt{\log n})}`}</td></tr>
					<tr><td>2018</td><td>Chan: more log factors for 3SUM. Kane–Lovett–Moran: decision trees of depth ${tex`O(n \log^2 n)`}</td><td class="bound">${tex`n^2 (\log\log n)^{O(1)} / \log^2 n`}</td></tr>
					<tr class="now"><td>2026</td><td>Alman–Vassilevska Williams: polynomial savings for both</td><td class="bound">${tex`n^{1.9992} \cdot n^{2.9995}`}</td></tr>
				</table>
				<p>The decision-tree results were a warning: in a model that only counts comparisons of linear combinations, 3SUM can be decided with about ${tex`n \log^2 n`} of them, nowhere near ${tex`n^2`}. What kept the hypothesis alive was the belief that no real algorithm could exploit that. It turns out one can, through matrix multiplication. The map shows what the new algorithm reaches.</p>
				<div id="fig-map"></div>
			</section>

			<section id="small">
				<h2><small>3</small>How small is ${tex`n^{0.0008}`}?</h2>
				<p>Very. At a billion inputs, ${tex`n^{0.0008}`} is a factor of about 1.017, and the algorithm carries large hidden constants, so nobody will run it. Against the best earlier log-factor savings it only pulls ahead once ${tex`n`} has more than ten thousand digits.</p>
				<div id="fig-speedup"></div>
				<div class="aside">The importance is qualitative. "${tex`n^2`} is optimal" was a precise mathematical statement, and it is false. Every lower bound that was conditioned on it has lost its footing, and the race to push the exponents down has started. The paper notes that faster but more complicated variants were deliberately left out.</div>
			</section>

			<section id="triangles">
				<h2><small>4</small>From numbers to triangles</h2>
				<p>The algorithm never looks like 3SUM. A chain of known reductions does the translating. 3SUM, and separately APSP through the ${tex`(\min,+)`}-product, reduce to <b>Exact Triangle</b>: in an edge-weighted graph, find a triangle whose weights sum to zero. A further reduction turns Exact Triangle into instances of a strange-looking unweighted problem. Earlier versions of this step were randomized; the paper derandomizes it by hashing modulo a prime chosen with fast matrix multiplication, following Chan and Xu.</p>
				<p>The strange problem is <b>lopsided all-edges sparse triangle</b>: a three-part graph with two big parts of ${tex`n`} vertices, a tiny middle part of ${tex`n^{\eps}`} vertices (${tex`\eps < 0.12`}), few edges, and the question "which edges between the big parts lie in a triangle?". In matrix language it is a product ${tex`XY`} of a thin ${tex`n \times n^{\eps}`} matrix with a wide one, where you only need the entries at the edges.</p>
				<div id="fig-lopsided"></div>
				<p>Computing all ${tex`n^2`} entries of ${tex`XY`} would already cost ${tex`n^2`}, too much. Computing each wanted entry as a dot product costs ${tex`n^{\eps}`} each, also too much when there are many edges. The paper's core result, its Theorem 1, assumes ${tex`D \le N^{1/18}`} and polynomially bounded integer entries. It computes up to ${tex`N^2/\sqrt D`} wanted entries of an ${tex`N \times D`} by ${tex`D \times N`} product in ${tex`O(N^2/D^{0.063})`} operations: polynomially less than the size of the output grid.</p>
			</section>

			<section id="strassen">
				<h2><small>5</small>Fewer multiplications</h2>
				<p>The engine is fast matrix multiplication, the line of work started by Strassen in 1969. His observation: two ${tex`2 \times 2`} matrices can be multiplied with seven multiplications instead of eight, at the price of extra additions. Applied recursively to blocks, the seven-for-eight trade compounds into ${tex`N^{2.807}`}.</p>
				<div id="fig-identity"></div>
				<p>Later identities do better. The paper uses one of Schönhage's (1981), which combines an inner product and an outer product using ten bilinear products together with structured error terms, inside Coppersmith's algorithm for rectangular products. Removing those error terms during the recursion is an essential part of the construction. The authors report that their first attempts with the more famous Coppersmith–Winograd identities did not work; what made Schönhage's identity usable was its sparsity.</p>
			</section>

			<section id="wanted">
				<h2><small>6</small>Only the entries you want</h2>
				<p>Fast matrix multiplication saves work by sharing: each of the seven products feeds several outputs. That is exactly what hurts when only some outputs are wanted. Pruning the recursion, entering a subtree only if a wanted entry depends on it, gives back little with Strassen's identity. Try it:</p>
				<div id="fig-pruning"></div>
				<p>The paper makes pruning pay with three ingredients:</p>
				<ul>
					<li><b>A sparse identity.</b> In Schönhage's identity each outer output receives exactly one product, so a wanted entry pulls in far fewer leaves.</li>
					<li><b>A tunable trade-off.</b> Choosing which product of the identity to recurse into trades the number of leaves against how many wanted entries share each leaf. Balancing them, ${tex`N^2/\sqrt D`} wanted entries need only about ${tex`N^2/D^{1/18}`} leaves.</li>
					<li><b>Shared encodings.</b> The additions on ${tex`X`} depend only on ${tex`X`} and those on ${tex`Y`} only on ${tex`Y`}, so each block's encoding is computed once and reused by every call. When ${tex`N \ge D^{18}`} this preprocessing is negligible.</li>
				</ul>
				<p>The price is the exponent: Coppersmith's full algorithm handles thin matrices up to ${tex`D = N^{0.321}`}, the pruned one only up to ${tex`N^{0.12}`}. That is still enough for the lopsided instances that 3SUM and APSP produce, and that is the whole proof strategy.</p>
			</section>

			<section id="falls">
				<h2><small>7</small>What falls, what stands</h2>
				<div class="columns">
					<div class="panel" style="--c: var(--accent)">
						<h3>Refuted or sped up</h3>
						<ul>
							<li>3SUM hypothesis (integers): ${tex`O(n^{1.9992})`}</li>
							<li>APSP hypothesis and ${tex`(\min,+)`}-product: ${tex`O(n^{2.9995})`}</li>
							<li>Exact Triangle hypothesis: ${tex`O(n^{2.9983})`}</li>
							<li>Real-valued 3SUM and APSP, using only additions, subtractions and comparisons: ${tex`n^{1.998}`}, ${tex`n^{2.998}`} expected</li>
							<li>Directed unweighted APSP: a polynomial improvement on Zwick's ${tex`n^{2+\mu}`} (${tex`\mu < 0.5275`}), previously improved only through faster rectangular multiplication</li>
							<li>MonoConvolution: ${tex`O(n^{1.4999})`}, below ${tex`n^{1.5}`}</li>
							<li>A data structure version: after ${tex`O(N^2/D^{0.063})`} preprocessing, any single entry of ${tex`XY`} in ${tex`O(D^{0.437})`} time</li>
						</ul>
					</div>
					<div class="panel" style="--c: var(--green)">
						<h3>Still standing</h3>
						<ul>
							<li>SETH is untouched by this paper; the separate <a href="${BASE}deep/eth/">26 October ETH claims</a> would refute it if correct</li>
							<li>The Orthogonal Vectors hypothesis</li>
							<li>OMv (online matrix–vector multiplication) without hints</li>
							<li>${tex`k`}-SUM for ${tex`k \ge 4`}</li>
							<li>Combinatorial Boolean matrix multiplication: still no truly subcubic algorithm without algebraic tricks</li>
						</ul>
					</div>
				</div>
				<p>The 3SUM technique gives no refutation of these other hypotheses. Its guarantees require particular matrix shapes and sparse outputs; applying them outside those conditions needs a new argument. This list reflects the research snapshot of 29 October 2026, including the later ETH claims.</p>
			</section>

			<section id="found">
				<h2><small>8</small>How it was found</h2>
				<p>The paper states that Claude, an AI model developed by Anthropic, discovered the algorithm refuting the 3SUM, APSP and Exact Triangle hypotheses. The authors then worked to understand, simplify, strengthen and extend it, and take full responsibility for the paper. Claude also verified the main results in the Lean 4 proof assistant with Mathlib.</p>
				<div class="aside note">Status on this site's ladder: announced (preprint, 5 October 2026) and machine-checked in Lean. It has not yet been independently re-proved in public or published in a journal; with 76 pages, that will take time.</div>
				<p>It is one of several 2026 results where a model produced the key idea and human experts did the digesting. Unlike most of them, this one comes with a human-written, extended exposition by two of the field's central researchers, Vassilevska Williams having built much of the fine-grained framework that the result now dismantles.</p>
			</section>

			<section id="sources">
				<h2><small>9</small>Sources</h2>
				<ol class="sources">
					<li>J. Alman, V. Vassilevska Williams, <a href="${ARXIV}" target="_blank" rel="noopener">Truly Subquadratic 3SUM and Truly Subcubic APSP via Triangles in Sparse Lopsided Graphs</a>, arXiv:2610.06783, 5 October 2026.</li>
					<li><a href="https://en.wikipedia.org/wiki/List_of_mathematical_discoveries_by_artificial_intelligence" target="_blank" rel="noopener">Wikipedia: List of mathematical discoveries by artificial intelligence</a>.</li>
					<li>V. Strassen, Gaussian elimination is not optimal, Numerische Mathematik 13 (1969).</li>
					<li>A. Gajentaan, M. Overmars, On a class of O(n²) problems in computational geometry, Computational Geometry 5 (1995).</li>
				</ol>
				<p style="color:var(--dim);font-size:13px">Figures compute what they show (the scan, the triangle counts, Strassen's products and the pruned recursion are checked against brute force in the page). The reduction map and history are summaries; consult the paper for exact statements.</p>
			</section>
		</article>
	</div>
	${footHtml('threesum')}`;

mountFigure('fig-scan', scanFigure);
mountFigure('fig-map', mapFigure);
mountFigure('fig-speedup', speedupFigure);
mountFigure('fig-lopsided', lopsidedFigure);
mountFigure('fig-identity', identityFigure);
mountFigure('fig-pruning', pruningFigure);

// Hero: the timeline thumbnail, full size
heroThumb(app.querySelector<HTMLElement>('.hero-thumb')!, thumb);
trackReading(app, SECTIONS);
