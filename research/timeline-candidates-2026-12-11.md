# Timeline candidates, 27 Oct – 11 Dec 2026 (researched 11 Dec 2026)

Every entry below was checked against a primary source that was opened: the authors' PDF, the lab's repository or Lean scope doc, the arXiv abstract page, or the announcement page. Where only secondary reporting exists, the entry says so. Quotes are verbatim from the source named.

Ladder conventions follow `entries.ts`. `checked` = independent humans reviewed or re-proved it in public. `formalized` = Lean the authors claim is complete. This site has not rebuilt any of these Lean projects.

Two issues found in the repo:
- `kindLabel.prize` renders as "Fields Medal". None of the entries below is a prize, so this doesn't matter here.
- The existing `yangmills` entry is now out of date (see "Updates to existing entries" at the end).

---

## Ranked: in window

### 1. Riemann Hypothesis and GRH for Dirichlet L-functions, Lean-only proof (20 Nov)

```ts
	{
		id: 'grh',
		date: '2026-11-20',
		title: 'The Riemann Hypothesis, in Lean',
		area: 'Number theory',
		kind: 'proof',
		origin: 'ai-assisted',
		statement: 'Every nontrivial zero of $\\zeta(s)$, and of every Dirichlet $L$-function, has real part $\\tfrac12$.',
		story: 'Released as Lean only: about 17 million lines, with no written proof. Within a day the Lean FRO and the Mathlib Initiative reported that dozens of people had rebuilt it and that several independent kernels accepted it against Mathlib\'s own <code>RiemannHypothesis</code>. A 76,000-line compact edition followed on 25 November. Alpöge\'s note sketches a descendant of Stepanov\'s method: chains of theta lifts that play the role of multiplicity.',
		who: 'Levent Alpöge with Claude (Anthropic); Lean checks by the Lean FRO, the Mathlib Initiative and Andrew Sutherland',
		ladder: L(true, false, true, false),
		caveat: 'Machine checks only. No human-readable proof yet, and no mathematician has publicly reviewed the argument; a Polymath-style digestion project began on 24 November. "GRH" here means Dirichlet $L$-functions only, not Dedekind or automorphic $L$-functions.',
		demos: ['zeta'],
		sources: [
			{ label: 'Alpöge, announcement', url: 'https://alpo.ge/remark.pdf' },
			{ label: 'Lean community statement', url: 'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/' },
			{ label: 'Sutherland: checks', url: 'https://math.mit.edu/~drew/grh/' },
			{ label: 'Short edition checks', url: 'https://math.mit.edu/~drew/shortgrh/' },
			{ label: 'Polymath proposal (Tao blog)', url: 'https://terrytao.wordpress.com/2026/11/24/g-r-h-polymath/' },
		],
	},
```

Evidence:
- **alpo.ge/remark.pdf.** PDF created 20 Nov 2026, 4 pages. "I believe I have, working with Claude, discovered a proof of the Riemann Hypothesis. In fact, the method easily extends much further, resolving the so-called Generalized Riemann Hypothesis … Claude and I have also formalized the arguments without assumptions." Also: "It being obviously inappropriate to attempt to post some massive unreadable travesty of 'slop', I decided to only present Lean." The note's timeline ends "11/16/26: GRH."
- **Lean community blog, 21 Nov.** Statement checked against Mathlib's `RiemannHypothesis`, "carefully vetted by experts in Lean and number theory". Dozens of people reproduced the export. Comparator and con-leche --compare confirmed the statement matches.
- **Sutherland, math.mit.edu/~drew/grh.** 175,187 files and 17,374,215 lines. Depends only on propext, Classical.choice and Quot.sound. Accepted by leanchecker, nanoda, con-leche, con-ron and lean4lean. States that "GRH" covers Dirichlet L-functions only.
- **Sutherland, shortgrh (25 Nov).** Compact edition of 76,149 lines of code proving the same five theorems. "passed machine checks only."
- **Tao's blog, 20 Nov.** Calls this the least digested of three results. It "appears to use the full power of modern developments on the Langlands program".

Why it qualifies: this is the most famous open problem in mathematics, with a kernel-checked proof whose statement experts verified independently.

### 2. Smooth 4D Poincaré conjecture disproved (4 Dec)

```ts
	{
		id: 'poincare4',
		date: '2026-12-04',
		title: 'Exotic four-spheres: smooth Poincaré fails in dimension 4',
		area: 'Geometry',
		kind: 'disproof',
		origin: 'ai',
		statement: 'There is a smooth 4-manifold homeomorphic to $S^4$ but not diffeomorphic to it; in fact infinitely many, with Yamabe invariant at most $-8\\sqrt2\\,\\pi$.',
		story: 'This was the last open case of the Poincaré conjecture. Six manuscripts give two independent routes: Khovanov skein lasagna modules, which detect spheres that need both 1- and 3-handles, and nonabelian monopole counts. A by-product is a smoothly knotted 2-sphere in $S^4$ with infinite cyclic knot group.',
		who: 'OpenAI (unreleased internal model)',
		ladder: L(true, false, true, false),
		caveat: 'Not yet independently reviewed. OpenAI says the Lean proof (monopole count, torus fillings) differs from the arguments in the papers; Epoch AI notes it does not follow the strategy in its problem statement.',
		sources: [
			{ label: 'Khovanov paper', url: 'https://github.com/openai/math/blob/main/preprints/Exotic-four-spheres-detected-by-Khovanov-homology-December-4-2026/paper.pdf' },
			{ label: 'Yamabe paper', url: 'https://github.com/openai/math/blob/main/preprints/The-exact-Yamabe-invariant-of-an-exotic-four-sphere-December-4-2026/paper.pdf' },
			{ label: 'Lean scope', url: 'https://github.com/openai/math/blob/main/lean/docs/381.md' },
			{ label: 'Lean statement', url: 'https://github.com/openai/math/blob/main/lean/ComparatorChallenges/SmoothPoincare.lean' },
			{ label: 'Epoch AI', url: 'https://epoch.ai/frontiermath/open-problems/smooth-poincare-4d' },
		],
	},
```

Evidence:
- **OpenAI CONTENTS.md, family 381.** "The smooth four-dimensional Poincaré conjecture is false." The Yamabe paper's abstract: "We construct a smooth homotopy four-sphere with Yamabe invariant −8√2π … disproving the smooth four-dimensional Poincaré conjecture." The monopole paper's abstract: "infinitely many pairwise nondiffeomorphic smoothings".
- **lean/docs/381.md.** "The formalized proof differs from the arguments in the accompanying papers."
- **Lean statement.** `theorem smooth_dimension_four_false : ¬ SmoothConjectureFor.{u} 4`. The statement is adapted from Formal Conjectures and Mathlib's PoincareConjecture.
- **Commit date.** Commit 2026-12-05T00:56Z, "Add six manuscripts on exotic four-spheres".
- **Epoch AI.** Lists the problem as "Solved (AI)", "Breakthrough", and adds that it "has not been checked by our verifier".
- **Quanta, 11 Dec.** Quotes Kim Morrison: "Wow. If I'd have to pick something that I expected to be hardest to formalize".

### 3. Unforced Navier–Stokes blowup: the Millennium problem itself (20 Nov)

```ts
	{
		id: 'nsunforced',
		date: '2026-11-20',
		title: 'Navier–Stokes blows up without a force',
		area: 'Physics & PDE',
		kind: 'disproof',
		origin: 'ai-assisted',
		statement: 'Smooth, compactly supported, divergence-free initial data on $\\R^3$, and smooth periodic data on $\\mathbb{T}^3$, whose unforced Navier–Stokes solutions blow up in finite time, disproving Fefferman\'s statements (A) and (B).',
		story: 'The September proofs needed a force; this one does not. A backward discretely self-similar profile, found as a numerical "certificate" and made exact by perturbation theory, is shown to be stable, so nearby solutions blow up at rate $(T-t)^{-1/4}$ in $\\dot H^1$. The same day the authors and Matei Coiculescu posted a human-readable unforced 3D Euler blowup, also checked in Lean.',
		who: 'Levent Alpöge, Tristan Buckmaster (with Claude and OpenAI models)',
		ladder: L(true, false, false, false),
		caveat: 'The Lean package (about 600,000 lines) proves "certificate ⇒ profile ⇒ blowup", but the certificate and its interval-arithmetic check are not yet released, so the chain cannot be checked end to end. Tao: the strategy is "broadly clear", but "more work needs to be done".',
		demos: ['vortex'],
		sources: [
			{ label: 'Paper + Lean', url: 'https://github.com/tristanbuckmaster/navier-stokes' },
			{ label: 'Euler paper', url: 'https://cims.nyu.edu/~tristanb/cc.pdf' },
			{ label: 'Tao', url: 'https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/' },
			WIKI_AI,
		],
	},
```

Evidence:
- **Paper abstract** (79 pages, PDF dated 20 Nov). "We prove that there exist smooth, compactly supported, divergence-free initial data on R3, and smooth divergence-free initial data on the torus T3, for which the solutions of the three-dimensional Navier–Stokes equations without force blow up in finite time. This disproves the statements (A) and (B) of the Millennium Prize problem as formulated by Fefferman … The certificate will be released soon".
- **Repository README.** "The certificate whose hash the paper gives is not in this repository … verified by a rigorous computation … which is not part of the formalization".
- **Euler paper (cc.pdf).** "We construct smooth periodic initial data for the three-dimensional incompressible Euler equations whose solution blows up in finite time."
- **Origin.** The paper and repository don't state the AI role. Tao says "with heavy AI usage". Wikipedia lists "Anthropic and OpenAI models". `ai-assisted` is the safe label; the exact models are unverified.
- **Placement.** Consider placing this next to the existing `navierstokes` entry, which covers forced blowup and a priority dispute.

### 4. Invariant subspace problem: counterexample on ℓ² (2 Dec)

```ts
	{
		id: 'isp',
		date: '2026-12-02',
		title: 'Invariant subspace problem: a counterexample on Hilbert space',
		area: 'Analysis',
		kind: 'disproof',
		origin: 'ai',
		statement: 'There is a bounded operator $T$ on $\\ell^2$, with $\\|T\\| \\le 1$, whose only closed invariant subspaces are $\\{0\\}$ and $\\ell^2$.',
		story: 'Enflo and Read built such operators on Banach spaces in the 1980s; Hilbert space was the famous open case. The five-page construction is a norm limit of nilpotent operators on a tower of finite-dimensional spaces, each an orthogonal sum of copies of the last. Tao, reading it, called it "surprisingly elementary".',
		who: 'Claude (Anthropic internal research model); checked by Anthropic researchers',
		ladder: L(true, false, true, false),
		caveat: 'No published independent review yet. The Lean statement file is short so readers can check it; DEVIATIONS.md lists where the formal route differs from the paper.',
		sources: [
			{ label: 'Paper', url: 'https://github.com/anthropics/formal-math/blob/main/isp-hilbert-spaces/paper.pdf' },
			{ label: 'Lean', url: 'https://github.com/anthropics/formal-math/tree/main/isp-hilbert-spaces' },
			{ label: 'Quanta', url: 'https://www.quantamagazine.org/the-ai-avalanche-continues-to-sweep-over-math-20261211/' },
		],
	},
```

Evidence:
- **Paper abstract.** "We construct a bounded linear operator T on the Hilbert space ℓ2 whose only closed invariant subspaces are {0} and ℓ2." Theorem 1.1 is `IspMinimal.exists_no_invariant_subspace`.
- **README.** "The result was discovered by an internal Claude research model … Anthropic researchers read and confirmed the paper's argument". Lean checks with comparator and nanoda, using only the 3 standard axioms.
- **Commit date.** First commit 2026-12-02T17:38Z.
- **Quanta, 11 Dec.** Tao is "still checking". Tao quote: "the Anthropic-generated counterexample is surprisingly elementary".

### 5. Resolution of singularities in positive and mixed characteristic (6 Dec)

```ts
	{
		id: 'resolution',
		date: '2026-12-06',
		title: 'Resolution of singularities in characteristic p',
		area: 'Geometry',
		kind: 'claim',
		origin: 'ai',
		statement: 'Every variety over a perfect field of positive characteristic, in every dimension, has a resolution of singularities; the package also claims semistable reduction and resolution in mixed characteristic.',
		story: 'Hironaka settled characteristic zero in 1964; in characteristic $p$ only dimensions up to three were known. An anonymous sender gave Bhargav Bhatt and János Kollár about 4.5 million lines of Lean, which compiled on their computer over several days; they posted it with LLM-written expositions.',
		who: 'Anonymous; posted by Bhargav Bhatt and János Kollár',
		ladder: L(true, false, true, false),
		caveat: 'Origin unknown: the announcement does not say whether AI was used (the "ai" label is a guess, so set it deliberately). Bhatt and Kollár "do not guarantee" the PDFs and claim no mathematical contribution. The statement audit against Formal Conjectures was still in progress.',
		sources: [
			{ label: 'Bhatt–Kollár announcement', url: 'https://www.math.ias.edu/~bhatt/resolutions/index.html' },
			{ label: 'Mirror + comparator', url: 'https://github.com/CBirkbeck/resolutionOfSingularities' },
			{ label: 'Quanta', url: 'https://www.quantamagazine.org/the-ai-avalanche-continues-to-sweep-over-math-20261211/' },
		],
	},
```

Evidence:
- **Bhatt–Kollár page.** The live page was behind a Cloudflare challenge, so it was read through web.archive.org. "Posted December 6, 2026. Last updated December 8, 2026." The page says: "A person who wishes to remain anonymous (at least for now) recently sent us Lean code for a proof of resolution of singularities and semistable reduction in positive and mixed characteristic … about 4.5 million lines, compiled on our computer over the course of several days." Also: "We do not guarantee that the PDF files are correct … We do not claim to have made any mathematical contributions".
- **Mirror README.** "The positive-characteristic statement has no dimension bound and no infinite-field hypothesis." It calls itself "not a claim that the mathematical statements … have been independently verified."
- **Quanta.** Lieblich: "A solution is a truly epic achievement."
- **Origin.** The `origin` field is uncertain. Nothing primary says AI was used. Since `Origin` has no 'unknown' value, consider `'human'` plus a caveat, or leave the entry out until the origin is known.

### 6. VP ≠ VNP over every field (23 Nov, two labs)

```ts
	{
		id: 'vpvnp',
		date: '2026-11-23',
		title: 'VP ≠ VNP',
		area: 'Complexity',
		kind: 'proof',
		origin: 'ai',
		statement: 'Over every field, arithmetic circuits for the $m \\times m$ permanent (characteristic $\\ne 2$) and the Hamiltonian cycle polynomial need more than $m^{c(\\log m)^{1/3}}$ gates: Valiant\'s algebraic analogue of P ≠ NP.',
		story: 'Valiant\'s 1979 conjecture. Anthropic posted a 70-page paper and Lean proof; a few hours later OpenAI posted its own, found on 6 November, later extended to separate the whole hierarchy VF ⊊ VBP ⊊ VP ⊊ VNP. It says nothing about Boolean P vs NP.',
		who: 'Claude (Anthropic); independently OpenAI',
		ladder: L(true, false, true, false),
		caveat: 'Anthropic\'s README: "no human mathematician has checked the proof." Both Lean developments pass their labs\' checks; no independent review yet.',
		sources: [
			{ label: 'Anthropic paper + Lean', url: 'https://github.com/anthropics/formal-math/tree/main/vp-vnp' },
			{ label: 'OpenAI paper', url: 'https://github.com/openai/math/blob/main/preprints/VP-and-VNP-are-different-November-23-2026/paper.pdf' },
			{ label: 'OpenAI Lean scope', url: 'https://github.com/openai/math/blob/main/lean/docs/379.md' },
			{ label: 'heise', url: 'https://www.heise.de/en/news/Math-race-Anthropic-and-OpenAI-offer-near-simultaneous-proofs-of-VP-VNP-11536759.html' },
		],
	},
```

Evidence:
- **Anthropic paper abstract.** "every arithmetic circuit that computes the permanent of an m × m matrix over the reals has more than m^{c(log m)^{1/3}} gates … Hence VP ≠ VNP over every field … does not settle that conjecture."
- **Anthropic README.** "Both were written by AI models, and no human mathematician has checked the proof." Commit 2026-11-23T20:04Z.
- **OpenAI history.md.** 23 Nov: "VP and VNP are different", "obtained November 6, 2026". On 24 Nov the family-379 paper "Paths, trees and grids separate Valiant's hierarchy" says: "We prove that VP≠VNP over every field … n^{Ω((log n)^{1/12})}".

### 7. The matrix multiplication exponent is 9/4 (upper bound 6 Oct, lower bound 24 Nov)

```ts
	{
		id: 'omega',
		date: '2026-11-24',
		title: 'Matrix multiplication exponent ω = 9/4',
		area: 'Complexity',
		kind: 'proof',
		origin: 'ai',
		statement: 'Over every field, $n \\times n$ matrices can be multiplied with $O(n^{9/4+\\eps})$ operations, and no arithmetic circuit uses fewer than $n^{9/4}/2$ multiplications: $\\omega = 9/4$.',
		story: 'The best bound had crept down from Strassen\'s 2.81 to about 2.371, and most experts expected $\\omega = 2$. OpenAI\'s 2 October manuscript gave $\\omega \\le 9/4$ via Strassen\'s asymptotic spectrum; Amir Shpilka posted an elementary re-proof with explicit algorithms on 27 October. The 24 November paper proves the matching lower bound, via "Euclidean tensor prices", together with an exact formula for rectangular exponents.',
		who: 'OpenAI; exposition of the upper bound by Amir Shpilka',
		ladder: L(true, false, true, false),
		caveat: 'The upper bound has an independent human proof; the lower bound $\\omega \\ge 9/4$, the surprising half, has not been independently reviewed. The explicit algorithms are galactic.',
		sources: [
			{ label: 'Upper bound (Oct 2)', url: 'https://github.com/openai/math/blob/main/preprints/Matrix-Multiplication-Nine-Fourths-October-2-2026/paper.pdf' },
			{ label: 'Shpilka, ECCC TR26-281', url: 'https://eccc.weizmann.ac.il/report/2026/281' },
			{ label: 'Lower bound (Nov 24)', url: 'https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026' },
			{ label: 'Lean scope', url: 'https://github.com/openai/math/blob/main/lean/docs/379.md' },
		],
	},
```

Evidence:
- **CONTENTS.md, family 107.** "Proves ω≤9/4 over ℂ".
- **Family 379 abstract.** "We prove that the exponent of square matrix multiplication is 9/4 over every field. The upper bound was known. For each n≥2, a formal arithmetic circuit multiplying two n×n matrices needs at least n^{9/4}/2 multiplication or division gates."
- **lean/docs/379.md.** "the square matrix multiplication exponent is ω_MM=ω(F;1,1,1)=9/4". The per-n gate bound "remains unformalized".
- **ECCC, 27 Oct.** "A recent manuscript of OpenAI proves that the exponent of matrix multiplication satisfies ω≤9/4. We give an elementary, self-contained proof of this bound."

### 8. Smale's 9th problem and the polynomial Hirsch conjecture (24 Nov)

```ts
	{
		id: 'smale9',
		date: '2026-11-24',
		title: 'Strongly polynomial linear programming; Hirsch fails',
		area: 'Complexity',
		kind: 'claim',
		origin: 'ai',
		statement: 'A deterministic algorithm solves every linear program with real coefficients in a number of steps polynomial in the numbers of variables and constraints (Smale\'s ninth problem), and simple polytopes with $n$ facets can have graph diameter larger than every power of $n$ (the polynomial Hirsch conjecture fails).',
		story: 'Two companion papers on the same object. Ellipsoid and interior-point methods are polynomial only in the bit length; the new algorithm counts arithmetic steps alone. The polytope result says no pivot rule of the simplex method can be polynomial in the worst case.',
		who: 'OpenAI',
		ladder: L(true, false, true, false),
		caveat: 'Lean covers rational data only; Smale\'s question is about real coefficients, which only the paper claims. No independent review yet.',
		sources: [
			{ label: 'LP paper', url: 'https://github.com/openai/math/blob/main/preprints/Strongly-polynomial-linear-programming-November-24-2026/paper.pdf' },
			{ label: 'Hirsch paper', url: 'https://github.com/openai/math/blob/main/preprints/Superpolynomial-graph-diameter-of-simple-polytopes-November-24-2026/paper.pdf' },
			{ label: 'Lean scope', url: 'https://github.com/openai/math/blob/main/lean/docs/380.md' },
		],
	},
```

Evidence:
- **LP abstract.** "We give a deterministic strongly polynomial algorithm for linear programming, answering Smale's ninth problem. For arbitrary real coefficients, the number of steps is bounded by a polynomial in the numbers of variables and constraints."
- **Hirsch abstract.** "We disprove the polynomial Hirsch conjecture. For every sufficiently large n, we construct a bounded simple rational polytope with exactly n facets whose graph diameter grows faster than every fixed power of n."
- **lean/docs/380.md.** "Rational linear programming is solvable in strongly polynomial time."
- **Split option.** These are two famous problems. If you prefer, split them into two entries.
- **Pivot-rule sentence.** The story's sentence about simplex pivot rules is my inference from the diameter result: any edge path is at least the diameter. The paper's abstract does not say it. Drop the sentence if you want only sourced claims.

### 9. Erdős–Rado sunflower conjecture (24 Nov)

```ts
	{
		id: 'sunflower',
		date: '2026-11-24',
		title: 'The sunflower conjecture',
		area: 'Combinatorics',
		kind: 'proof',
		origin: 'ai',
		statement: 'For every $r \\ge 3$ there is $B_r$ such that any family of more than $B_r^k$ sets of size at most $k$ contains $r$ sets with identical pairwise intersections.',
		story: 'Erdős and Rado (1960) proved a $k!$-type bound and conjectured $C_r^k$. The best bound before, from Alweiss–Lovett–Wu–Zhang (2019) and refinements, was about $(r\\log k)^k$. Here $\\log B_r = O((\\log r)^4 (\\log\\log 2r)^{5/2})$, from the same tensor-geometry machinery as the 9/4 paper.',
		who: 'OpenAI',
		ladder: L(true, false, true, false),
		caveat: 'Lean proves the $C_r^k$ statement for $k$-element sets; the explicit $B_r$ is unformalized. No independent review yet.',
		sources: [
			{ label: 'Paper', url: 'https://github.com/openai/math/blob/main/preprints/An-exponential-bound-for-sunflowers-November-24-2026/paper.pdf' },
			{ label: 'Lean scope', url: 'https://github.com/openai/math/blob/main/lean/docs/379.md' },
		],
	},
```

Evidence:
- **Abstract.** "We prove the fixed-petal sunflower conjecture of Erdős and Rado. For every r≥3, a family of more than B_r^k distinct sets of size at most k contains r sets whose pairwise intersections are all the same."
- **lean/docs/379.md.** "For each integer r≥3 there is an integer C_r≥1 such that any finite family of more than C_r^k distinct k-element sets contains an r-petal sunflower."
- **Unchecked history.** The Erdős–Rado 1960 and Alweiss–Lovett–Wu–Zhang 2019 history in the story is from memory, not from a source opened today. Check it, or trim the story to the abstract.

### 10. Cohen–Lenstra for 5-torsion (3 Dec)

```ts
	{
		id: 'cohenlenstra',
		date: '2026-12-03',
		title: 'Cohen–Lenstra: average 5-torsion is 2',
		area: 'Number theory',
		kind: 'proof',
		origin: 'ai-assisted',
		statement: 'Averaged over imaginary quadratic fields, the 5-torsion subgroup of the class group has exactly 2 elements, as Cohen and Lenstra predicted.',
		story: 'Davenport and Heilbronn proved the 3-torsion case in 1971; 5 was the next prime. A companion paper bounds the second moment of 3-torsion, so a positive proportion of quadratic fields, real and imaginary, have class number divisible by 3. Found by the Cogentic agent harness on Gemini 4 and steered by Pagano, who generalized its parametrization by sublattices.',
		who: 'Carlo Pagano with Google DeepMind (Gemini 4, Cogentic and Aletheia 2 harnesses)',
		ladder: L(true, false, false, false),
		caveat: 'Working papers, not reviewed. The README says Lean formalizations exist and "will be added here shortly"; not public as of 11 Dec.',
		sources: [
			{ label: '5-torsion paper', url: 'https://github.com/google-deepmind/superhuman/blob/main/cohen_lenstra/average_5_torsion.pdf' },
			{ label: '3-torsion second moment', url: 'https://github.com/google-deepmind/superhuman/blob/main/cohen_lenstra/second_moment_3_torsion.pdf' },
			{ label: 'README', url: 'https://github.com/google-deepmind/superhuman/tree/main/cohen_lenstra' },
		],
	},
```

Evidence:
- **Abstract** (paper dated December 3, 2026). "In this work it is proved that the average size of the 5-torsion subgroup of the class group of an imaginary quadratic field equals 2 as predicted by Cohen and Lenstra."
- **Paper §1.5.** "The first breakthrough was obtained by the Cogentic harness … the agents made a second breakthrough … the author had understood enough of the proof to be able to reformulate the agent's strategy".
- **Commit date.** 2026-12-03T02:31Z.

---

## Also in window (lower priority; entries ready if wanted)

### 11. Aaronson–Ambainis conjecture (6 Nov)

This was the only in-window AI result with a public, independent human exposition. Rank it higher if `checked` matters to you.

```ts
	{
		id: 'aaronsonambainis',
		date: '2026-11-06',
		title: 'Aaronson–Ambainis conjecture',
		area: 'Complexity',
		kind: 'proof',
		origin: 'ai-assisted',
		statement: 'Every bounded polynomial $f$ of degree $d$ on $\\{-1,1\\}^n$ has a variable of influence at least $c\\,\\mathrm{Var}(f)^{5/2}/d^6$.',
		story: 'Posed in 2009; it implies that quantum query algorithms can be simulated classically on most inputs, so exponential quantum speedups need structure such as a promise. Two days later a Stanford group posted a 30-page exposition; they called it "a huge result".',
		who: 'David Turturean (Physical Superintelligence), with a non-public Anthropic model; exposition by Blanc, Docter, Strassle, Tan',
		ladder: L(true, true, true, false),
		sources: [
			{ label: 'arXiv 2611.09773', url: 'https://arxiv.org/abs/2611.09773v1' },
			{ label: 'Exposition, arXiv 2611.11626', url: 'https://arxiv.org/abs/2611.11626v1' },
			{ label: 'PSI', url: 'https://psi.inc/research/aaronson-ambainis' },
			{ label: 'Lean', url: 'https://github.com/physical-superintelligence/aaronson-ambainis' },
		],
	},
```

Evidence:
- **arXiv 2611.09773v1** (6 Nov). "every bounded polynomial of low degree on the discrete cube has an influential variable", with influence ≥ "c Var(f)^{5/2}/d^{6}". Comments: "60 pages. Lean formalization…".
- **arXiv 2611.11626v1** (8 Nov). Blanc, Docter, Strassle and Tan, "Proof of the Aaronson-Ambainis Conjecture: An Exposition".
- **PSI page.** "instances of a non-public Anthropic model". Stanford quote: "This is a huge result."
- **"Posed in 2009".** This year is from memory and was not checked.

### 12. Unconditional factoring in L[1/3] (25 Nov)

```ts
	{
		id: 'factoring',
		date: '2026-11-25',
		title: 'Factoring in time L[1/3], unconditionally',
		area: 'Number theory',
		kind: 'claim',
		origin: 'ai',
		statement: 'A zero-error randomized algorithm factors every integer $N$ in expected time $L_N[1/3, 105]$, with no unproven hypotheses.',
		story: 'The number field sieve has exponent 1/3 only heuristically; the best rigorous bound was Lenstra–Pomerance\'s $L_N[1/2, 1]$ (1992). The paper says it was produced with no human input beyond the first prompt.',
		who: 'Google (Cogentic harness, Gemini 4)',
		ladder: L(true, false, false, false),
		caveat: 'Working paper, not reviewed; the constant 105 makes it far slower than the heuristic sieve in practice.',
		sources: [{ label: 'Paper', url: 'https://github.com/google-research/google-research/blob/master/cogentic_research_papers/integer_factorization/paper.pdf' }],
	},
```

Evidence:
- **Abstract.** "computes the complete prime factorization of every integer N ≥ 2 in worst-case expected time L_N[1/3, 105] … the argument relies on no unproven hypotheses."
- **Footnote.** "This paper was entirely obtained by Cogentic … There was no human interaction other than the initial prompt".
- **Commit date.** 2026-11-25T10:11Z.

### 13. Quantum algorithms for module lattices (30 Nov – 1 Dec): note only

This item is relevant to post-quantum cryptography, but the authors call the algorithms "galactic" and "not practical for the parameter sets of ML-KEM and ML-DSA". The source is `anthropics/formal-math/lattices` (a 283-page paper; committed 2026-11-30T00:51Z). The README says this project "is not submitted to Palomar for now" and CI runs it only manually. I would not add it without expert commentary.

### Not included (no primary source opened, or below the bar)

- **Alpöge et al., abc / Vojta / effective Mordell (7 Dec).** Reports say the X post had 41 Lean statements, all `sorry`, with no proofs released. I could not open a primary source: X and the news pages returned 403, and nothing was on alpo.ge. Revisit when the proofs are released.
- **Hadwiger covering conjecture in R³** (arXiv 2611.32334) and **VC-dimension of visibility is 6** (arXiv 2611.31760), Gemini 4 Carbon with Aiger and Har-Peled. Listed on Wikipedia; abstracts not opened. These are niche relative to the bar.
- **Liu, "Two messages suffice for quantum interactive proof systems"** (arXiv 2611.31236). Not opened.
- **Knausgård, arXiv:2610.08965v1** (6 Oct; distinct > 0.83900, simple on the line > 0.67353). The abstract carries an internal inconsistency ("more than 67.80% are simple" against 67.35% elsewhere) and calls itself "an experiment in AI-assisted mathematical research".
- **Cobeli–Zaharescu, arXiv:2610.23467v1** (16 Oct; > 8/9 simple or on the line).
- Both of these are dated before the window and are incremental. If the GRH claim holds, the critical-line proportion is 100%, but simplicity is still open. Better as one line in the `zeros` caveat than as entries.

---

## Earlier 2026 results the timeline missed

### A. ζ(5) is irrational (17 Sep)

This is the strongest miss: the first specific odd zeta value beyond Apéry's ζ(3), and already the base of several follow-ups.

```ts
	{
		id: 'zeta5',
		date: '2026-09-17',
		title: 'ζ(5) is irrational',
		area: 'Number theory',
		kind: 'proof',
		origin: 'human',
		statement: '$\\zeta(5) = 1 + 2^{-5} + 3^{-5} + \\cdots$ is irrational; in fact $|\\zeta(5) - a/b| > b^{-260}$ for all large $b$.',
		story: 'The first specific odd zeta value shown irrational since Apéry\'s $\\zeta(3)$ in 1978; before, only "one of $\\zeta(5), \\dots, \\zeta(11)$" (Zudilin) was known. The proof uses integer polynomials built from Hankel determinants. The method spread fast: $1, \\zeta(3), \\zeta(4)$ linearly independent (Lai), and many more odd zeta values irrational (Fischler–Lai–Sprang–Zudilin).',
		who: 'Aabir Fauzan; Lean formalization in mo271/zeta5',
		ladder: L(true, true, true, false),
		caveat: 'Posted on Zenodo, not yet on arXiv or refereed. The author used generative AI only for editing and checking; Epoch AI lists the problem as solved "human + AI".',
		sources: [
			{ label: 'Zenodo preprint', url: 'https://zenodo.org/records/22826419' },
			{ label: 'Lean', url: 'https://github.com/mo271/zeta5' },
			{ label: 'Lai, arXiv:2610.06838', url: 'https://arxiv.org/abs/2610.06838v2' },
			{ label: 'Fischler–Lai–Sprang–Zudilin, arXiv:2611.16156', url: 'https://arxiv.org/abs/2611.16156v1' },
		],
	},
```

Evidence:
- **Zenodo record 22826419** (publication date 2026-09-17, v1). "We prove that ζ(5) is irrational … |ζ(5) − a/b| > b⁻²⁶⁰".
- **The PDF's "Use of generative AI" section.** "used in a supporting role for editing the exposition, proofreading, LaTeX preparation, and consistency checks".
- **mo271/zeta5 README.** "The formalisation is complete. `irrational_five` is proved without `sorry`". Axioms: propext, Classical.choice, Quot.sound. It is checked against the Formal Conjectures statement.
- **arXiv 2611.16156** (12 Nov). This uses "the Hankel determinant method that appeared in the proof that ζ(5) is irrational posted by Fauzan on September 17, 2026".
- **Ladder `checked = true`.** The basis is that two independent human papers build on the method and the Lean formalization is independent. Set it to false if you require an explicit review.

### B. M₂₃ is a Galois group over ℚ (9 Aug)

```ts
	{
		id: 'm23',
		date: '2026-08-09',
		title: 'The last sporadic group: M₂₃ over ℚ',
		area: 'Algebra',
		kind: 'proof',
		origin: 'ai-assisted',
		statement: 'An explicit degree-23 polynomial with rational coefficients whose Galois group is the Mathieu group $M_{23}$.',
		story: 'Between 1984 and 1989, 25 of the 26 sporadic simple groups were realized as Galois groups over $\\Q$; $M_{23}$ resisted for nearly four decades. The key was an unexpected splitting of a Nielsen class and numerically computed Belyi maps. The human team set the strategy; Claude and ChatGPT sped up the computations and code, and the final results were verified in Magma and PARI without AI.',
		who: 'Xiaoyu Huang, Blake Jackson, Kyu-Hwan Lee, Bjorn Poonen, Rachel Pries, Shaowu Zhang',
		ladder: L(true, false, false, false),
		sources: [
			{ label: 'arXiv 2608.08538', url: 'https://arxiv.org/abs/2608.08538v2' },
			{ label: 'Epoch AI', url: 'https://epoch.ai/frontiermath/open-problems/inverse-galois' },
		],
	},
```

Evidence:
- **arXiv 2608.08538v2** (v1 9 Aug, v2 7 Oct). "We complete this program by proving that the last remaining sporadic group, the Mathieu group M23, occurs as a Galois group over Q."
- **"Use of AI" section.** "We used Claude Fable 5 and 5.1, Claude Opus 4.8, and ChatGPT 5.6 Sol for searching the literature, generating code, checking results, and proofreading … verified our final results in Magma 2.29-9 and PARI/GP 2.17.4 without the use of AI".

### C. Catalan's constant is irrational (OpenAI, released 6 Oct): short entry

The statement is: "$G = 1 - 3^{-2} + 5^{-2} - \cdots$ is irrational."
- **Source.** OpenAI CONTENTS.md, family 005, "Irrationality of Catalan's constant", with Lean doc 005. Manuscript: https://github.com/openai/math/blob/main/preprints/Catalans-constant-is-irrational-September-24-2026/paper.pdf. Quote: "We prove that Catalan's constant G=∑(−1)^j/(2j+1)² is irrational."
- **Epoch AI** (apery-irrationality page) also notes it.
- **Status.** Not independently reviewed as far as I found. I did not open the Lean doc. Suggested values: `kind: 'proof', origin: 'ai', ladder L(true, false, true, false)`.

### D. Rational Hodge conjecture for CM abelian varieties (OpenAI, released 6 Oct)

- **Source.** CONTENTS.md, family 032. Quote: "We prove the rational Hodge conjecture for complex abelian varieties with complex multiplication … As consequences, we obtain … the Tate conjecture for abelian varieties over finite fields, and the Hodge standard conjecture for abelian varieties in arbitrary characteristic." Manuscript: preprints/The-rational-Hodge-conjecture-for-CM-abelian-varieties-October-6-2026/paper.pdf.
- **Why it matters.** It is a very large claim (Tate for abelian varieties over finite fields). It belongs to the same 6 Oct release as `quasirh`.
- **What I did not check.** Expert reaction and the Lean scope (lean/docs/032.md) were not opened. Write it up only after reading those.

### E. EFX allocations need not exist (20 Apr; Quanta 2 Dec): optional

- **Source.** arXiv 2604.18216, "EFX Need Not Exist", by Akrami, Mackenzie, Mayorov, Mehlhorn, Srinivas, Suzuki and Weidenbach. Versions v1 20 Apr through v4 10 Nov.
- **Result.** A three-agent, eight-good counterexample (submodular valuations), found with SAT/SMT solvers. Quanta, 2 Dec: https://www.quantamagazine.org/with-a-counterexample-mathematicians-show-that-its-an-unfair-world-20261202/
- **Origin.** Human (solver-assisted). The additive case is still open.
- **Fit.** It is notable in fair division but is a borderline fit for this timeline.

---

## Updates to existing entries (no new entry)

### `yangmills`: needs revision

- **KITP statement, 9 Nov** (opened). "Full Lean code submitted by OpenAI to the group on Oct 28, 2026, https://github.com/yang-mills-group/OpenAI-YM-20261028" and "Validation … specifically that it proves the existence of pure Yang-Mills theory according to the problem statements" (assessment: https://github.com/yang-mills-group/YM/blob/main/docs/assessment-1.pdf).
- **Quanta, 9 Dec** (https://www.quantamagazine.org/ai-comes-for-quantum-field-theory-partially-solving-yang-mills-millennium-problem-20261209/). "Neither construction solves the full problem". OpenAI's long-distance control shows bounds, not unique limits. A competing Sussman–Alpöge construction was posted on 9 Nov, with Lean added on 20 Nov. The shepherds released OpenAI's English proof on 25 Nov.
- **Suggested changes:**
  - Caveat: "nothing public to check yet" is now wrong.
  - Kind: change 'claim' to 'partial'.
  - Sources: add the Quanta and KITP links.

### `zeros`

Optionally add the Knausgård (0.67353) and Cobeli–Zaharescu (> 8/9 simple-or-on-line) follow-ups, and cross-link to `grh`.

### `navierstokes`

The story could say that the 20 Nov unforced proof (`nsunforced`) disputes the same priority claim.
