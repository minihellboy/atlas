import { tex, texBlock } from '../../tex';
import { ETH_URL, REVIEWED } from './sources';
const a = (url: string, text: string): string => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
const BASE = import.meta.env.BASE_URL;

export const quantifiersChapter = `
<section id="quantifiers">
	<h2><small>Definitions</small>The quantifiers are part of the theorem</h2>
	<p>Fix the machine model, deterministic or randomized computation, the width ${tex`k`}, and the size parameter. With ${tex`L`} input bits, polynomial factors in ${tex`L`} are conventionally suppressed. For fixed width and no duplicate clauses, ${tex`L`} is polynomial in ${tex`n`}; arbitrary repeated input must still be read or normalized.</p>
	<div class="table-scroll"><table class="history"><thead><tr><th>Statement</th><th>Quantifier order</th><th>Meaning</th></tr></thead><tbody>
	<tr><td>ETH</td><td>${tex`\exists\delta>0\ \forall A`}</td><td>No correct 3-SAT algorithm has the specified ${tex`O(2^{\delta n})`} bound.</td></tr>
	<tr><td>${tex`s_3=0`}</td><td>${tex`\forall\delta>0\ \exists A_\delta`}</td><td>A different algorithm is allowed for each positive exponent.</td></tr>
	<tr><td>One subexponential algorithm</td><td>${tex`\exists A\ \forall\delta>0`}</td><td>The same algorithm eventually meets every positive exponential rate.</td></tr>
	<tr><td>SETH</td><td>${tex`\forall\varepsilon>0\ \exists k`}</td><td>Some fixed width resists the rate ${tex`2^{(1-\varepsilon)n}`}.</td></tr>
	</tbody></table></div>
	<p>The third statement implies the second. The converse requires effective uniformity; an infimum alone does not construct an algorithm that selects among an arbitrary family. Both quantitative 2026 theorems supply bounds for a single machine in their stated regimes. Their later formal bridges reach the negation of positive-rate ETH; the distinction between these quantifiers is already accounted for.</p>
	<details class="proof-detail"><summary>Why fixed width does not mean unrestricted CNF</summary><p>${tex`\forall k\ \exists A_k,C_k`} does not control what happens when ${tex`k=k(n)`}. Anthropic’s Main Theorem is uniform in ${tex`k`}, but its exponent contains ${tex`k^2`}. Letting ${tex`k`} grow can consume the saving. Neither observation gives a subexponential algorithm for arbitrary-width CNF in the number of variables.</p></details>
	<p class="study-note">Read the ${a('https://cseweb.ucsd.edu/~paturi/myPapers/pubs/ImpagliazzoPaturi_2001_jcss.pdf', 'original exponent definition')}, the ${a(ETH_URL.scope, 'OpenAI scope statement')} and ${a(ETH_URL.anthropicLean, 'Anthropic’s definitions')} together.</p>
</section>`;

export const atlasChapter = `<section id="proof-atlas"><h2><small>Proof guide</small>Follow the mathematical dependency</h2><p>A useful proof explanation records what each step receives, what it proves, and what it costs. Start with either route below, then inspect its algebra and the exact finite experiments. OpenAI’s sharper Appendix D and its formalized earlier bound are separate endpoints.</p><div id="fig-proofmap"></div></section>`;

export const hermiteChapter = `<section id="hermite">
	<h2><small>Exact recovery</small>Local derivatives determine a global count</h2>
	<p>Interpolation is an information argument before it is an algorithm. If two degree-${tex`d`} polynomials have the same first ${tex`J`} Taylor coefficients at ${tex`Q`} distinct points, their difference is divisible by ${tex`\prod_{t=1}^{Q}(T-t)^J`}. Its degree is at least ${tex`QJ`} unless it is zero. Thus ${tex`QJ>d`} forces uniqueness.</p>
	<div id="fig-hermite"></div>
	<p>The laboratory proves uniqueness only inside the degree bound. In the SAT proof the harder work is obtaining the coefficients cheaply, controlling coefficient bit lengths, and balancing their computation against measurements and group sizes. Linear algebra that reconstructs a count does not itself explain a faster counting algorithm.</p>
</section>`;

export const frontierChapter = `<section id="frontier">
	<h2><small>Research frontier</small>What could replace ETH?</h2>
	<p>The ${a(ETH_URL.sh, 'November 2 preprint by the MIT Hardness Group and coauthors')} studies the Stearns–Hunt hypothesis (SH), equivalent to <b>Weak ETH</b>: for every fixed ${tex`\varepsilon>0`}, 3-SAT has no ${tex`2^{n^{1-\varepsilon}}\operatorname{poly}(L)`}-time algorithm. This leaves a large interval between polynomial time and the new bounds, including the formalized squared-loglog rate.</p>
	<div class="study-eq">${texBlock`\frac{n\log\log n/\sqrt{\log n}}{n^{1-\varepsilon}}=\frac{n^\varepsilon\log\log n}{\sqrt{\log n}}\longrightarrow\infty\qquad(\varepsilon>0\text{ fixed}).`}</div>
	<div id="fig-frontier"></div>
	<p>If a reduction expands size ${tex`s`} to ${tex`N\le s^{b+o(1)}`}, Weak ETH can rule out ${tex`2^{N^{1/b-\varepsilon}}`} time for fixed ${tex`\varepsilon>0`}. The familiar ETH-based barrier ${tex`2^{o(N^{1/b})}`} needs tighter control, such as ${tex`N=O(s^b)`}: an extra logarithmic blowup can spend a slowly growing saving. The weaker hypothesis preserves coarser barriers; it does not restore every old lower bound or become a theorem because ETH’s status changed.</p>
	<details class="proof-detail"><summary>A quadratic reduction makes the difference visible</summary><p>With ${tex`b=2`}, Weak ETH can exclude ${tex`2^{N^{1/2-\varepsilon}}`}. It does not exclude ${tex`2^{\sqrt N/\log N}`}, which would violate an ETH-based ${tex`2^{o(\sqrt N)}`} barrier. The distinction is between a fixed power saving and a slowly growing saving.</p></details>
	<p class="study-note">Other work optimizes constants: ${a('https://arxiv.org/html/2610.41622v1', 'Majdoddin’s October 30 preprint')} lowers crossover estimates in an explicit main-term model for Anthropic’s argument. A better upper-bound model is not a measured solver speed, and a limitation of one rewriting method is not a lower bound for all SAT algorithms.</p>
</section>`;

export const ntimeChapter = `<section id="ntime">
	<h2><small>New reductions</small>From SAT to nondeterministic computation</h2>
	<p>${a(ETH_URL.ntime, 'Strassle and Subercaseaux’s November 9 preprint')} transfers the new SAT savings to nondeterministic time ${tex`t`}. A naive ${tex`O(t\log t)`}-variable Cook–Levin encoding spends the saving. Their generalized construction uses ${tex`2^{O(t/b)}`} subinstances: ${tex`O(t)`} variables for controlled circuit-CSPs, or ${tex`O(t\log b)`} for 3-CNF. These are follow-up paper theorems; the ETH replay records do not by themselves formalize this new reduction.</p>
	<div class="study-eq">${texBlock`\mathrm{NTIME}[t]\subseteq\mathrm{DTIME}\!\left[2^{O(t/\sqrt{\log t})}\right]`}</div>
	<p>This sharper conclusion uses a circuit-CSP consequence of the new proofs. The route using only the stated SAT saving gives an extra ${tex`\log\log t`} in the exponent.</p>
	<div id="fig-segmentation"></div>
	<p>Here ${tex`t=t(n)`} is nondeterministic runtime. For a verifier using ${tex`t=n^3`}, a saving relative to ${tex`2^t`} is not a ${tex`2^{o(n)}`} bound in input length. The new reduction is substantive; it is not a consequence of NP-completeness alone.</p>
</section>`;

export const implicationsChapter = `<section id="implications">
	<h2><small>Technical consequences</small>Check the direction and the parameters</h2>
	<details class="proof-detail" open><summary>Dominating Set: long clauses need another argument</summary><p>A vertex ${tex`v`} must be selected or have a selected neighbor, giving a clause of width ${tex`\deg(v)+1`}. This is not a fixed-width encoding on arbitrary graphs. Anthropic’s Corollary 7 instead branches on a ${tex`w`}-literal part of a long clause: either that part is true, or all its literals are false. The branches are disjoint; the resulting tree has ${tex`2^{O(n\log w/w)}`} leaves with bounded-width formulas.</p><p>Choosing fixed ${tex`w`} as a function of the target rate gives ${tex`\forall\delta>0\ \exists A_\delta`} with ${tex`O(2^{\delta n})`} time. Do not silently replace this conclusion with the paper’s sharper uniform SAT bound. For 3-coloring the direct encoding has ${tex`3|V|`} variables but ${tex`4|V|+3|E|`} clauses, potentially quadratic.</p></details>
	<details class="proof-detail"><summary>Communication: bits and local computation are different resources</summary><p>In three-party number-on-forehead disjointness each party sees two of three sets. ${a('https://people.csail.mit.edu/mip/papers/sat-lbs/paper.pdf', 'Pătraşcu–Williams, Theorem 4.1')} assumes both ${tex`o(m)`} communication and deterministic ${tex`2^{o(m)}`} local computation, even when the protocol allows nondeterminism. Its SAT consequence has rate ${tex`2^{\omega n/3+o(n)}`}, historically summarized by ${tex`1.74^n`}. Removing a SETH premise does not construct a better protocol.</p></details>
	<details class="proof-detail"><summary>Algorithms can imply circuit lower bounds</summary><p>The ${a('https://people.csail.mit.edu/rrw/improved-algs-lbs2.pdf', 'Williams 2010 theorem')} concerns SAT algorithms for appropriately quantified polynomial-size circuits. It cannot be invoked with a fixed-width CNF theorem alone. OpenAI’s own Corollary 1.4 instead derives an ${tex`\mathrm E^{\mathrm{NP}}`} lower bound exceeding ${tex`c n\sqrt{\log n}`} noninput gates infinitely often, for fan-in-two Boolean circuits. This is not a superpolynomial circuit lower bound for NP, and it does not settle P versus NP.</p></details>
	<details class="proof-detail"><summary>Parameterized complexity: FPT versus W[1] remains a separate question</summary><p>ETH implies ${tex`\mathrm{FPT}\ne\mathrm W[1]`} and rules out ${tex`f(k)n^{o(k)}`} algorithms for parameterized Clique. Refuting that premise does not establish ${tex`\mathrm{FPT}=\mathrm W[1]`}. Likewise, treewidth bounds must be checked for alternative foundations such as the unrestricted-width CNF-SAT hypothesis.</p></details>
</section>`;

export const reviewChapter = `<section id="review">
	<h2><small>Evidence</small>Verification and review, ${REVIEWED}</h2>
	<p>Both projects supply actual Lean proofs, and independent replay reports are public. A successful kernel check establishes the precise formal theorem under its axioms and trusted checker. Reading the definitions against ETH and explaining the mechanism are separate tasks; neither means a human must reproduce every checked inference by hand.</p>
	<p>The original ${a(ETH_URL.letter, 'community letter')} declines to certify the claim merely through the organizers’ participation. It is not a report of a discovered error. Later ${a('https://carlostoledo.co/reports/eth-chain.html', 'formal bridge reports')} go beyond replaying the original statements: they describe both proofs reaching a standard multitape-machine ETH definition in a single Lean environment. The bridge author also operates the audit, a disclosed limit on independent replication.</p>
	<div id="fig-verification"></div>
	<details class="proof-detail"><summary>Read the report’s numbers: checkers, declarations, ports and negative controls</summary>
		<div class="table-scroll"><table class="history"><thead><tr><th>Reported figure</th><th>What it measures</th></tr></thead><tbody>
		<tr><td>6 / 4 accepting configurations</td><td>Software checks of the Anthropic / OpenAI chains. These are not numbers of independent human reviewers.</td></tr>
		<tr><td>77,276 / 101,618 declarations</td><td>Definitions and proof dependencies accepted by nanoda, not SAT instances tested or a numerical confidence score.</td></tr>
		<tr><td>47 / 20 modified files</td><td>Changes needed to port the two developments. The statements are pinned; the changed proof implementations must still prove them.</td></tr>
		<tr><td>0 of 12 wrong variants accepted</td><td>Negative controls across both chains and C1/C2. They exercise the verification procedure; the kernel derivations supply the mathematical proof.</td></tr>
		</tbody></table></div>
		<p>OpenAI’s record distinguishes resource stops from rejection. Four named configurations accepted; later source builds of con-leche and con-ron also accepted exports in manual runs outside the original recorded verdict. Consult the ${a(ETH_URL.openaiChain, 'exact record')} for exports, versions and resource settings.</p>
	</details>
	<details class="proof-detail"><summary>Why does the report say “It does not say ETH is false”?</summary><p>The composed theorem literally concludes ${tex`\neg\mathrm{ETH}`} in its specified library. Our reading of the disclaimer is that the author limits endorsement of the broader papers, their informal arguments and their novelty. If the definitions express conventional ETH and the reported checks are accurate, the formal conclusion is a refutation of ETH. Human reconstruction of every inference is not a further premise.</p><p>The ${a(ETH_URL.bridgeReport, 'report also discloses the target’s provenance')}: its definition was co-written by OpenAI, Samuel Schlesinger and Anton Kovsharov, in a library built largely by AI agents. Separately implemented checkers, independent operators, independently written definitions and independent mathematical explanations are different kinds of independence. The bridge author also operates this audit.</p><p>The report includes additional routes: D1 is a native complexitylib re-proof; C1 transfers that proof to a word-RAM model. Our interactive map follows the two supplied lab proofs through C2 to the multitape ETH endpoint. It does not silently attribute every other theorem in the report to those same chains.</p></details>
	<h3 class="eth-subheading">What are people still checking or trying to understand?</h3>
	<p>The technical discussion asks whether the definitions express the intended problem, whether input conversion and machine simulation preserve the bound, and whether reported checks can be reproduced. The later ports and bridges answer specific earlier questions. They should not be presented as though those answers never appeared.</p>
	<div class="eth-review-questions">
		<div><span>Formal correctness</span><h4>Does the derivation prove its target?</h4><p>Kernel replay and axiom inspection address this. Independent original-proof replays and the later chain records report acceptance. The full dependencies matter, not the length of the final theorem declaration.</p></div>
		<div><span>Statement and scope</span><h4>Which result did it establish?</h4><p>The bridge target is a deterministic multitape version of ETH with explicit input overhead. OpenAI’s sharper paper exponent, other corollaries and subsequent research have their own scope. Read the actual theorem for each conclusion.</p></div>
		<div><span>Mathematical understanding</span><h4>Why does this compression work?</h4><p>Expositions extract the useful mechanism, compare the two constructions and seek better parameters. This work can continue after a formal proof succeeds; a separate human re-proof is not required for kernel validity.</p></div>
		<div><span>Practical computation</span><h4>Can it improve a solver we can run?</h4><p>A subexponential asymptotic theorem gives no useful finite-size speedup without controlling constants and implementation costs. This is an algorithm-engineering question, not an objection to the stated asymptotic proof.</p></div>
	</div>
	<p class="study-note">In the ${a(ETH_URL.bridgeDiscussion, 'technical discussion inspected here')}, earlier model and version questions have later formal responses. This review does not identify a demonstrated error in the ETH derivations, and does not survey every public objection. Peer review, independent replication and human explanation describe different activities.</p>
	<div id="fig-evidence"></div>
	<div class="eth-review-log">
		<div><time>26 October</time><p>Announcements and public paper/Lean artifacts initiate the examination.</p></div>
		<div><time>28–30 October</time><p>Independent comparator runs are reported in ${a(ETH_URL.replication, 'Busnello’s receipts')}; kernel configurations and limitations are recorded.</p></div>
		<div><time>29 October onward</time><p>The ${a(ETH_URL.expositions, 'community index')} links expositions, slides and lectures.</p></div>
		<div><time>2 November</time><p>The Weak ETH / Stearns–Hunt preprint investigates a coarser foundation for lower bounds.</p></div>
		<div><time>4–5 November</time><p>${a(ETH_URL.bridgeReport, 'Toledo reports formal bridges and ported proof chains')} from both developments to a shared multitape-machine statement. The records distinguish accepted checks, resource limits and modified files.</p></div>
		<div><time>9 November</time><p>The generalized Cook–Levin preprint transfers the savings to nondeterministic runtime.</p></div>
	</div>
	<p class="study-note">This site inspected source statements, selected arguments and published replay/bridge reports; it did not run the ETH Lean builds. This is a limit of our verification, not a claim that the supplied proofs fail. OpenAI’s sharper paper theorem remains distinct from its pinned comparator endpoint; the weaker formal exponent is already subexponential.</p>
</section>`;

export const sourcesChapter = `<section id="sources">
	<h2><small>Reading room</small>Papers, Lean, and the complete article bibliography</h2>
	<p>Start with the primary artifacts. The local files below preserve the pinned releases and their licenses. Statement files are an audit entry point; their proof dependencies live in the linked full repositories.</p>
	<div class="eth-downloads">
		<a href="${BASE}research/eth/openai-paper.pdf">OpenAI paper <span>PDF · pinned release</span></a>
		<a href="${BASE}research/eth/anthropic-paper.pdf">Anthropic paper <span>PDF · pinned release</span></a>
		<a href="${BASE}research/eth/SubexponentialSAT.lean" download>OpenAI challenge <span>Lean · definitions and target theorem</span></a>
		<a href="${BASE}research/eth/MainResults.lean" download>Anthropic statements <span>Lean · definitions and target propositions</span></a>
		<a href="${ETH_URL.final}" target="_blank" rel="noopener">OpenAI proof <span>Final.lean · original pinned source ↗</span></a>
		<a href="${ETH_URL.anthropicSolution}" target="_blank" rel="noopener">Anthropic proof <span>Solution.lean · original pinned source ↗</span></a>
		<a href="${BASE}research/eth/openai-chain-report.json" download>OpenAI bridge record <span>JSON · report snapshot, not a local replay ↓</span></a>
		<a href="${BASE}research/eth/anthropic-chain-report.json" download>Anthropic bridge record <span>JSON · report snapshot, not a local replay ↓</span></a>
	</div>
	<p class="study-note"><a href="${BASE}research/eth/README.txt">Snapshot provenance and licenses</a> · <a href="${BASE}research/eth/manifest.json">SHA-256 manifest</a> · ${a(ETH_URL.final, 'OpenAI solution')} · ${a(ETH_URL.anthropic, 'Anthropic full development')}. No complete Lean checkout or new kernel replay is bundled here.</p>
	<div id="fig-sources"></div>
	<p class="study-note">Mathematical diagrams compute finite examples or explicitly labeled parameter models. The proof atlas and evidence desk organize source claims. No visualization is a substitute for checking the full argument, its cost model and its formal endpoint.</p>
</section>`;
