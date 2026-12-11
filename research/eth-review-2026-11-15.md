# ETH page: implementation and source review

Reviewed 15 November 2026. Local page: http://localhost:43917/deep/eth/

## Result

The existing 16-section, 13-figure page is now a 23-section, 22-figure research exposition. It retains the shared deep-dive design, navigation, SAT bench and finite algebra experiments. Added: quantifier guide; selectable two-route proof atlas; exact Hermite recovery experiment; Weak ETH comparison; generalized Cook–Levin parameter lab; technical implications; evidence desk; searchable 55-entry bibliography; formal verification-chain map; interactive theorem reader; deeper mathematical connections and an interactive simulation-versus-input-growth comparison.

The evidence update is a review of primary statements, selected arguments and public replication reports. It is not a complete independent proof audit, a fresh ETH Lean build, or a final community verification verdict.

## Corrections

- ETH as s₃ > 0 is distinguished from the existence of one uniform subexponential algorithm. The order of the algorithm and epsilon quantifiers is explicit.
- The runtime denominator is √log n. The supplied text lost this radical; the page preserves it. OpenAI's pinned Lean theorem retains an extra log-log factor relative to its sharper paper theorem.
- Dominating Set does not have the direct constant-width encoding previously claimed. Anthropic Corollary 7 uses a separate long-clause branching argument and supplies an algorithm for each fixed positive exponential rate. Dense graph encodings need not have linearly many clauses.
- A numerical 3-SAT threshold near 4.27 is distinguished from a proved exact threshold. Clause density does not by itself promise short refutations. Resolution lower bounds apply to the specified proof system and density regimes.
- Human expositions and independent kernel replay reports now exist. The old October 29 review language was replaced by dated, attributed evidence. A replay does not check that a formal statement faithfully expresses a textbook claim.
- Runtime upper-bound crossovers are not lower bounds on actual runtime. Polynomial input factors, machine models, constant width and suppressed constants remain visible.
- The component model counter now uses BigInt. Previously a count above 2^53 could lose integer precision. The regression 60-variable positive clause has exactly 2^60 − 1 models.
- Both Lean statement snapshots include their input conventions; OpenAI's unary literal codes have polynomial length in the variable count for fixed width. Anthropic's domain conditions are stated explicitly.
- Dense SVG figures now scroll within their frame on phones. The implication map supports keyboard activation and announces its selected explanation.

## Artifacts and provenance

Original paper snapshots and the two formal statement files are in public/research/eth/, with Apache 2.0 licenses, pinned commit IDs and a SHA-256 manifest. The four artifact hashes agree with the recorded releases. These statement files are not full dependency checkouts: OpenAI's comparator challenge contains intentional sorry placeholders; Anthropic MainResults.lean contains definitions of propositions. The page links the actual solutions and full developments separately.

OpenAI commit: 7ef5c0cc5ca4b0e072b7a050fca09ab24bc6fa3a.
Anthropic commit: 16a5ce41304fcdaea4e0be7c132e1c361dc26da5.

Independent replay evidence: Totó Busnello's repository reports acceptance of the pinned OpenAI challenge in Lean on October 28 and of Anthropic's challenge in Lean plus nanoda on October 30. The published receipts state their limits. No claim is made here that every later bridge development or community comment was independently reproduced.

## Validation

- TypeScript check passed.
- 11 ETH tests passed: exact Hermite reconstruction and ambiguity witnesses; counts beyond 2^53; complete-solver agreement and randomized witness validity; sparsification partition; swap support/rank; all 4,096 specialized eight-square cases; parity congruences; logarithmic frontier and reduction budgets; bibliography coverage and exact Lean excerpt matching; simulation powers and the square-root-logarithmic input-growth boundary.
- 11 shared proof-study tests passed, including exact count-to-sampling and the count-preserving 3-coloring reduction.
- Browser checks passed across all 23 sections at 390, 768 and 1440 pixels, with no page overflow, KaTeX errors, broken internal anchors, console errors or failed HTTP requests. Both proof routes, all 12 Hermite settings, new slider endpoints, all five transfer-growth regimes with both exponent shapes, report disclosures, source filters/empty state, keyboard implication selection, SAT-worker agreement and a 3,900-formula phase sweep were exercised. Artifact downloads returned valid files. See eth-browser-review.json and previews/eth-*.png.
- ETH-only production build passed at /tmp/eth-production-review, using Vite's configured toolchain with the ETH HTML entry.
- Final whole-site production build passed (459 modules). Earlier attempts stopped at concurrently unfinished Hopf-surface / Hadamard entry points; those sources subsequently appeared, and the final build was rerun successfully. No placeholder or unrelated rewrite was added by this ETH review.
- PM2's existing quaternions development server remains the live review service on port 43917.

## Source map

W01–W31 correspond to the supplied Wikipedia article's footnotes. Additional entries include its further reading and primary follow-ups. “Inspected” means a relevant statement, abstract or section was read, not that the complete proof was audited. Bibliographic/news pointers are deliberately distinguished. The selected source collection is not an exhaustive survey of all ETH literature.

| Ref | Source | Role | Review depth |
| --- | --- | --- | --- |
| W01 | [The complexity of k-SAT](https://doi.org/10.1109/CCC.1999.766282) — Impagliazzo · Paturi, 1999 / 2001 | Foundations: Original ETH. The 2001 journal version is also linked below. | Relevant statement/section inspected |
| W02 | [Which problems have strongly exponential complexity?](https://cseweb.ucsd.edu/~paturi/myPapers/pubs/ImpagliazzoPaturiZane_2001_jcss.pdf) — Impagliazzo · Paturi · Zane, 2001 | Foundations: Sparsification and subexponential reduction families. | Relevant statement/section inspected |
| W03 | [Lower bounds based on the Exponential Time Hypothesis](https://sites.cs.ucsb.edu/~daniello/papers/surveyETH.pdf) — Lokshtanov · Marx · Saurabh, 2011 | Foundations: Guide to parameterized reductions and their size costs. | Relevant statement/section inspected |
| W04 | [Known algorithms on graphs of bounded treewidth are probably optimal](https://arxiv.org/abs/1007.5450) — Lokshtanov · Marx · Saurabh, 2011 | Foundations: SETH-based bases for treewidth dynamic programming. | Bibliographic pointer |
| W05 | [OpenAI science announcement](https://www.theverge.com/ai-artificial-intelligence/1019143/openai-eth-kaseya-science-math-physics) — The Verge · Richard Lawler, 2026 | News: Reporting reference in the supplied article; not used to certify mathematics. | Bibliographic pointer |
| W06 | [ETH repository: paper, statements and solution](https://github.com/anthropics/formal-math/tree/16a5ce41304fcdaea4e0be7c132e1c361dc26da5/eth) — Anthropic, 2026 | Paper & Lean: Pinned release; README and theorem scope inspected. No local Lean rebuild in this review. | Relevant statement/section inspected |
| W07 | [A probabilistic algorithm for k-SAT and constraint satisfaction problems](https://doi.org/10.1109/SFFCS.1999.814612) — Uwe Schöning, 1999 | Foundations: Random-walk guarantee; do not conflate it with every WalkSAT heuristic. | Bibliographic pointer |
| W08 | [Parameterized Complexity Theory](https://doi.org/10.1007/3-540-29953-X) — Flum · Grohe, 2006 | Foundations: Chapter 16: uniformity and the M-hierarchy. Bibliographic pointer. | Bibliographic pointer |
| W09 | [The parameterized complexity of the clique problem](https://doi.org/10.1007/978-3-642-33293-7_4) — Chen · Eickmeyer · Flum, 2012 | Foundations: Nonuniform and parameterized formulations. Bibliographic pointer. | Bibliographic pointer |
| W10 | [The complexity of satisfiability of small depth circuits](https://doi.org/10.1007/978-3-642-11269-0_6) — Calabro · Impagliazzo · Paturi, 2009 | Foundations: SETH and small-depth satisfiability. Bibliographic pointer. | Bibliographic pointer |
| W11 | [Exponential Time Hypotheses](https://www.ias.edu/video/csdm/russell) — Russell Impagliazzo · IAS, 2012 | Foundations: Historical lecture on the purpose of these hypotheses. | Bibliographic pointer |
| W12 | [Working with academic communities to build scientific understanding](https://openai.com/index/building-scientific-understanding-with-academic-communities/) — OpenAI, 26 Oct 2026 | Review & exposition: Original announcement and review process; publication is not independent certification. | Relevant statement/section inspected |
| W13 | [The Exponential Time Hypothesis is False](https://github.com/openai/math/blob/7ef5c0cc5ca4b0e072b7a050fca09ab24bc6fa3a/preprints/The-Exponential-Time-Hypothesis-is-False-October-25-2026/paper.pdf) — OpenAI, 17 / 25 Oct 2026 | Paper & Lean: Pinned PDF. Theorem 1.1, corollaries and the construction inspected. | Relevant statement/section inspected |
| W14 | [Coverage of the three announced results](https://tech-insider.org/openai-three-science-discoveries-eth-kakeya-qcd-2026/) — Tech Insider, 2026 | News: Bibliography only; primary artifacts take precedence. | Bibliographic pointer |
| W15 | [Coverage of the announcement](https://gizmodo.com/openai-trumpets-3-more-math-and-science-results-along-with-a-new-plan-for-publishing-them-2000830956) — Gizmodo, 2026 | News: Bibliography only. | Bibliographic pointer |
| W16 | [Coverage of the claimed proofs](https://economictimes.indiatimes.com/tech/artificial-intelligence/ai-models-have-produced-proofs-challenging-major-theories-in-maths-computing-physics-openai/articleshow/135225825.cms) — The Economic Times, 2026 | News: Bibliography only. | Bibliographic pointer |
| W17 | [Message to the TCS community](https://docs.google.com/document/d/1adB0IhJgLzsmbfCgoLrtoJTjnlPf74UnyjMo35P5JHo/edit) — Impagliazzo · Paturi · Williams, Oct 2026 | Review & exposition: Organizers explicitly distinguish participation from certification. | Relevant statement/section inspected |
| W18 | [Coverage and Paturi interview](https://www.washingtontimes.com/news/2026/oct/27/openai-says-model-refuted-exponential-time-hypothesis/) — The Washington Times, 27 Oct 2026 | News: Bibliography only; interview quotes are not mathematical evidence. | Bibliographic pointer |
| W19 | [What would the claimed refutation mean?](https://techcrunch.com/2026/10/27/frontier-ai-labs-say-their-models-refuted-the-exponential-time-hypothesis-what-does-that-mean/) — TechCrunch, 27 Oct 2026 | News: Bibliography only. | Bibliographic pointer |
| W20 | [Coverage and researcher reactions](https://www.newscientist.com/article/2596045-ai-refutes-30-year-old-mathematical-assumption-in-computer-science/) — New Scientist, 2026 | News: Bibliography only. | Bibliographic pointer |
| W21 | [Coverage and researcher reactions](https://www.businessinsider.com/smart-people-openai-exponential-time-hypothesis-2026-10) — Business Insider, 2026 | News: Bibliography only. | Bibliographic pointer |
| W22 | [A 2^o(n) Time Algorithm for 3-SAT](https://hexagonmath.org/2610.00577v1) — Claude · Anthropic, 26 Oct 2026 | Paper & Lean: Repository copy inspected; this is the article’s alternate publication link. | Bibliographic pointer |
| W23 | [Family 378: formal theorem scope](https://github.com/openai/math/blob/7ef5c0cc5ca4b0e072b7a050fca09ab24bc6fa3a/lean/docs/378.md) — OpenAI, 2026 | Paper & Lean: Explicitly distinguishes squared-loglog Lean exponent from sharper paper exponent. | Relevant statement/section inspected |
| W24 | [Exact algorithms for NP-hard problems: a survey](https://doi.org/10.1007/3-540-36478-1_17) — Gerhard Woeginger, 2003 | Foundations: Exact exponential algorithms. Bibliographic pointer. | Bibliographic pointer |
| W25 | [On the possibility of faster SAT algorithms](https://people.csail.mit.edu/mip/papers/sat-lbs/paper.pdf) — Pătraşcu · Williams, 2010 | Foundations: Theorem 4.1: communication and local computation both matter. | Relevant statement/section inspected |
| W26 | [On limited versus polynomial nondeterminism](https://doi.org/10.4086/cjtcs.1997.001) — Feige · Kilian, 1997 | Foundations: Small cliques and limited nondeterminism. Bibliographic pointer. | Bibliographic pointer |
| W27 | [Strong computational lower bounds via parameterized complexity](https://doi.org/10.1016/j.jcss.2006.04.007) — Chen · Huang · Kanj · Xia, 2006 | Foundations: ETH-based parameterized clique bounds. Bibliographic pointer. | Bibliographic pointer |
| W28 | [Faster algorithms for feedback arc set tournament, Kemeny rank aggregation and betweenness tournament](https://arxiv.org/abs/1006.4396) — Karpinski · Schudy, 2010 | Foundations: The parameterized exponent contains √OPT, not OPT. | Relevant statement/section inspected |
| W29 | [Parameterized Algorithms](https://doi.org/10.1007/978-3-319-21275-3) — Cygan et al., 2015 | Foundations: Textbook reference for treewidth and conditional lower bounds. | Bibliographic pointer |
| W30 | [Known algorithms for EDGE CLIQUE COVER are probably optimal](https://arxiv.org/abs/1203.1754) — Cygan · Pilipczuk · Pilipczuk, 2016 | Foundations: Double-exponential dependence on the parameter under ETH. | Bibliographic pointer |
| W31 | [Improving exhaustive search implies superpolynomial lower bounds](https://people.csail.mit.edu/rrw/improved-algs-lbs2.pdf) — Ryan Williams, 2010 | Foundations: Circuit-SAT theorem needs the circuit-size quantifiers, not just fixed-width SAT. | Relevant statement/section inspected |
| + | [On the complexity of k-SAT — journal version](https://cseweb.ucsd.edu/~paturi/myPapers/pubs/ImpagliazzoPaturi_2001_jcss.pdf) — Impagliazzo · Paturi, 2001 | Foundations: Definition of the exponents s_k. | Relevant statement/section inspected |
| + | [MainResults.lean](https://github.com/anthropics/formal-math/blob/16a5ce41304fcdaea4e0be7c132e1c361dc26da5/eth/MainResults.lean) — Anthropic, 2026 | Paper & Lean: Short formal definitions and statements; machine model and encoding are part of the claim. | Relevant statement/section inspected |
| + | [SubexponentialSAT.lean](https://github.com/openai/math/blob/7ef5c0cc5ca4b0e072b7a050fca09ab24bc6fa3a/lean/ComparatorChallenges/SubexponentialSAT.lean) — OpenAI, 2026 | Paper & Lean: Comparator challenge. Intentional sorry is a requested theorem, not the submitted proof. | Relevant statement/section inspected |
| + | [SqrtLogSpace/Final.lean](https://github.com/openai/math/blob/7ef5c0cc5ca4b0e072b7a050fca09ab24bc6fa3a/lean/OAI/Algorithms/SubexponentialSAT/SqrtLogSpace/Final.lean) — OpenAI, 2026 | Paper & Lean: Solution declaration corresponding to the challenge; full dependency closure not rebuilt here. | Bibliographic pointer |
| + | [Independent comparator replication receipts](https://github.com/totobusnello/eth-subexp-note) — Totó Busnello, 28–30 Oct 2026 | Review & exposition: Reported OpenAI Lean replay and Anthropic Lean + nanoda replay, with logs and stated limitations. | Relevant statement/section inspected |
| + | [Lean replications](https://ethdiscussion.blog/2026/10/30/lean-replications/) — Francis Zane · community blog, 30 Oct 2026 | Review & exposition: Public collection of replication reports. | Relevant statement/section inspected |
| + | [Some exposition of “The Exponential Time Hypothesis Is False”](https://www.cs.cmu.edu/~odonnell/some_eth_false_exposition.pdf) — Ryan O’Donnell, 30 Oct 2026 | Review & exposition: A sparse-permanent presentation; exposition is distinct from a full audit. | Relevant statement/section inspected |
| + | [ETH False slides](https://msellke.com/Files/ETH-False-Slides.pdf) — Mark Sellke, Oct 2026 | Review & exposition: Lecture route through the OpenAI construction. | Relevant statement/section inspected |
| + | [A simplified exposition of the ETH refutation](https://shivakintali.github.io/papers/ETH.pdf) — Shiva Kintali, 26 Oct 2026 | Review & exposition: States a family of algorithms indexed by ε; watch quantifier order. | Relevant statement/section inspected |
| + | [ETH is Dead, Long Live SH](https://arxiv.org/abs/2611.02650) — MIT Hardness Group et al., 2 Nov 2026 | New research: Weak ETH / Stearns–Hunt hypothesis and coarser conditional lower bounds. | Relevant statement/section inspected |
| + | [Simulating Nondeterministic Turing Machines in Subexponential Deterministic Time](https://arxiv.org/html/2611.11832v1) — Strassle · Subercaseaux, 9 Nov 2026 | New research: Generalized Cook–Levin transfers savings in nondeterministic runtime t. | Relevant statement/section inspected |
| + | [Lowered crossover points of Anthropic’s subexponential 3SAT algorithm](https://arxiv.org/html/2610.41622v1) — Ruhollah Majdoddin, 30 Oct 2026 | New research: Optimizes main-term bound models; not a benchmark or general impossibility theorem. | Relevant statement/section inspected |
| + | [An upper bound of 4.268 for random 3-SAT](https://arxiv.org/abs/2610.10599) — Vorobyev, 6 Oct 2026 | New research: Upper bound, not an exact proof of the numerical threshold ≈4.267. | Relevant statement/section inspected |
| + | [Many hard examples for resolution](https://doi.org/10.1145/48014.48016) — Chvátal · Szemerédi, 1988 | Foundations: Unconditional restrictions on resolution refutations. | Bibliographic pointer |
| + | [On moderately exponential time for SAT](https://doi.org/10.1007/978-3-642-14186-7_27) — Dantsin · Wolpert, 2010 | Foundations: Further reading from the supplied article; bibliographic pointer. | Bibliographic pointer |
| + | [Solution.lean — the proved endpoints](https://github.com/anthropics/formal-math/blob/16a5ce41304fcdaea4e0be7c132e1c361dc26da5/eth/Solution.lean) — Anthropic, 26 Oct 2026 | Paper & Lean: Actual proof declarations for ETHIsFalse and MainTheorem, importing their dependency proofs. | Relevant statement/section inspected |
| + | [Original ETH proofs: two-kernel replay record](https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-kernel.json) — Carlos Toledo · cert-machine, Oct 2026 | Review & exposition: Reports both original proofs checked by Lean and nanoda. Separate from the later ported chains. | Relevant statement/section inspected |
| + | [Both ETH proofs reach a standard machine in one Lean](https://carlostoledo.co/reports/eth-chain.html) — Carlos Toledo, 4–5 Nov 2026 | Review & exposition: Explains the ports and bridges. Bridge author and audit operator are the same person. | Relevant statement/section inspected |
| + | [OpenAI chain: pinned statements, ports and checker receipts](https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-openai-chain.json) — Carlos Toledo · cert-machine, 5 Nov 2026 | Review & exposition: Four named checker configurations accept; bundled checker resource limits are recorded separately. | Relevant statement/section inspected |
| + | [Anthropic chain: pinned statements, ports and checker receipts](https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-chain.json) — Carlos Toledo · cert-machine, 4 Nov 2026 | Review & exposition: Six comparator checkers accept the ported chain. The next day’s OpenAI record supersedes its older OpenAI status. | Relevant statement/section inspected |
| + | [Formal bridges and composed proof endpoints](https://github.com/carlostoledo1891/claimbox/tree/bdf357ef782847f506a605b76f77edafa9fcc50f/lean/eth-bridge) — Carlos Toledo · Daniel Hawkley · AI-assisted development, Nov 2026 | Paper & Lean: Pinned source. Both not_eth declarations compose supplied proofs with the simulation bridge. | Relevant statement/section inspected |
| + | [Issue 36: statements, machine models and subsequent bridges](https://github.com/anthropics/formal-math/issues/36) — Public technical discussion, 28 Oct–5 Nov 2026 | Review & exposition: Read chronologically: later ports address earlier version and model questions. | Relevant statement/section inspected |
| + | [Lean reference: proof terms and independent verification](https://lean-lang.org/doc/reference/latest/The-Type-System/) — Lean, Reference | Foundations: Why a kernel-accepted proof proves the formal theorem; human re-proof is not an additional rule. | Relevant statement/section inspected |
| + | [CompCert: semantic preservation and verified compilation](https://compcert.org/man/manual001.html) — CompCert project, Reference | Foundations: Conceptual connection: preserving program behavior across a translation. ETH bridges additionally need time-overhead guarantees; CompCert is not a dependency of these proofs. | Relevant statement/section inspected |

## Follow-up: what a Lean check establishes

On the user's question about the strength of the evidence, the page now explicitly states that kernel acceptance establishes the formal theorem relative to its axioms and checker; a second human re-proof of every inference is not required. Lack of a local replay by this site is not evidence of a flaw.

Newly inspected primary records: [original two-kernel replays](https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-kernel.json), [Anthropic chain](https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-chain.json), [OpenAI chain](https://github.com/carlostoledo1891/cert-machine/blob/main/certs/eth-openai-chain.json), and the [November 4–5 discussion](https://github.com/anthropics/formal-math/issues/36). The records report formal bridges to complexitylib's ETH on cslib's deterministic multitape machine. Both chains were ported to one Lean environment; ported proof files differ from the original releases as recorded in their ledgers. OpenAI's record distinguishes checker resource exhaustion from rejection and records accepted runs with adjusted resources. The bridge author and audit operator are the same person; these checks have not been rerun here.

The [chain report](https://carlostoledo.co/reports/eth-chain.html) supersedes the older report's statement that OpenAI still crosses a version seam. No inference of a community-wide final verdict or absence of all possible errors is made. No demonstrated mathematical error in the ETH theorem was found in the specific technical discussions inspected for this follow-up.


## Full-page alignment after the bridge reports

The original 22 sections were reread, and the added connections section was reviewed against the same distinctions. The page now treats successful kernel verification as proof of the formal proposition, under its recorded axioms and trusted checker. Independent replay of the original proofs, author-operated checks of ported bridges, human understanding, and paper-only refinements have distinct descriptions. “No local Lean rebuild” describes this website review, not the state of all public verification.

| Section | Review outcome |
| --- | --- |
| 1. Hypothesis | Positive-rate ETH, SETH and the P vs NP distinction retained. |
| 2. Quantifiers | Uniform quantitative theorems distinguished from the shared positive-rate ETH endpoint. |
| 3. SAT bench | Finite experiments distinguished from proof; randomized budget exhaustion no longer presented as the reason ETH is deterministic. |
| 4. Threshold | Numerical threshold, rigorous upper bound and resolution-specific lower bounds remain distinct. |
| 5. History | Effective base tends to 1; no misleading identification with constant runtime. Keyboard access added. |
| 6. Two algorithms | Updated formal evidence; sharper paper bounds kept separate from actual formal endpoints. |
| 7. Growth | Bound shapes and unknown constants remain explicit; the fourth-power halving rule restricted to the sparse shape. |
| 8. Proof atlas | Both mathematical routes retain their scope; the OpenAI final paper refinement is distinguished from its formalized endpoint. |
| 9. OpenAI mechanism | Corrected the log-log parameter explanation and numerical-versus-exact cost wording. Measurement cost now evaluates log2(2D+1) stably instead of dropping the +1. |
| 10. Hermite | Exact rational recovery and underdetermination remain clearly identified as finite educational examples. |
| 11. General formulas | Sparsification, parity route and Appendix D scope kept separate. |
| 12. Anthropic | Added the equality-chain reduction from pairwise comparisons to fewer than km consistency bits. Recursion and quantifiers retained; comparison of mechanisms presented as research rather than an outstanding validity gate. |
| 13. Counting | Determinism, count-to-decision and OpenAI-only space guarantee retained. |
| 14. Sampling | Exact conditional-count sampling and practical-use limits retained. |
| 15. Transfers | Input overhead, variable blowup, fixed width and unique extension retained. |
| 16. Implication map | False premises do not invalidate implication theorems. Corrected cardinality and planar-transfer language; removed generic “if claims hold” status. Separate 3SUM/APSP claims retain separate attribution. |
| 17. Consequences | Dominating Set, communication, circuit lower bounds and parameterized separations remain individually scoped. |
| 18. Weak ETH | Both formal and sharper paper bounds leave the fixed-power-saving question open. Corrected the reduction exponent: the tight ETH barrier needs O(s^b) growth; s^(b+o(1)) only supports the fixed-power-saving conclusion in this argument. |
| 19. NTIME | New reduction explicitly identified as a follow-up paper theorem, not automatically covered by the ETH Lean records. |
| 20. Connections | Verified-compiler analogy distinguishes semantics from resource preservation. The transfer lab compares fixed polynomial simulation overhead with five variable-growth regimes. Counting is related to hard-constraint partition functions and conditional sampling; the eight-square identity is connected to the site's octonion study without claiming a runtime theorem from triality. |
| 21. Lean | Replaced obsolete model-gap text; new theorem reader; source declaration retained in a disclosure; actual solution links and axioms explained. Added the elementary rate-slack argument for polynomial input factors. |
| 22. Evidence | New interactive proof-chain map with pinned source links and report downloads; chronology and human-review explanation updated. Explained checker counts, declaration counts, ports and negative controls, the report's scope disclaimer, target-definition provenance and the separate D1/C1 routes. |
| 23. Sources | 55 total entries, including CompCert's primary semantic-preservation documentation; both report snapshots added to manifest and downloads. |

The hero, ETH catalog entry, timeline entry, thumbnail and README now use matching descriptions. The other concurrently edited studies are preserved.

Additional source inspection: the pinned `EthBridge.OpenAIChain.not_eth` and `EthBridge.AnthropicChain.not_eth` declarations compose the supplied proofs with `EthBridge.Anthropic.not_eth_of_ethIsFalse`. `EthBridge/Anthropic/Assemble.lean` states a degree-two time simulation with degree independent of the source machine, confirming the rate-quantifier issue explained in the theorem reader. The report's generic description of a controlled simulation should not be read as a claim of linear overhead throughout every stage.

The latest browser pass covered both verification routes and all four stages, keyboard activation, all four theorem-reader topics, Lean declaration disclosure, the transfer controls, all 23 sections at three widths, and ten artifact downloads. All six manifest hashes matched in the artifact review. Source inspection and published receipts are the extent of the Lean verification performed here.

## Deeper connections and the report's scope

The new connection to verified compilation is an explanatory analogy, supported by CompCert's account of semantic preservation; CompCert is not a dependency of these ETH developments. The simulation-versus-reduction comparison is derived directly from the stated bound: for n(s) = s(log s)^b, a fixed simulation power p gives normalized exponent asymptotic to p(log s)^(b−1/2)(log log s)^r. The laboratory uses r = 1 or 2, five size maps and logarithmic arithmetic. It labels loss of a transferred upper-bound guarantee separately from an impossibility result, and displays its polynomial encoding assumptions.

The partition-function and octonion connections are explanations of structures already present in the page. They do not extend the proved runtime to arbitrary weighted partition functions or derive it from triality. The evidence disclosures distinguish the literal formal conclusion ¬ETH from the report author's limited endorsement of the papers, and checker implementation independence from independent operation and definition authorship. The scope-disclaimer interpretation is labeled as this site's reading.
