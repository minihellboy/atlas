# Research snapshot — 29 October 2026

`papers.json` records fifteen primary papers, their versions, and SHA-256 hashes.
GitHub manuscripts are pinned to repository commits; arXiv papers to versioned URLs;
LeBrun's 1987 paper to the AMS's free PDF, checked by hash like the rest.
Run `npm run research:fetch` to download them into `research/papers/` (ignored by git),
or `npm run research:fetch -- threesum kls-bkl` for a subset. The script rejects
changed files and non-PDF responses. Use `pdftotext -layout` locally to search a paper.
The PDFs remain the authors' work and are not redistributed in these review branches.

This is an exposition and statement check, not an independent proof verification.
The Lean developments were not rebuilt. The numerical checks test the educational
models and identities, not the claimed research theorems.

| Study | Primary proof locations | Details the exposition must preserve |
| --- | --- | --- |
| 3SUM / APSP | Alman–Vassilevska Williams, Theorems 1–3, Lemma 6, §2.3, §4 | Explicit bound needs `N ≥ D^18`, polynomially bounded integer entries and `|W| ≤ N²/√D`. Schönhage's ten products yield **G + E**; treating them as an exact scalar algorithm for thirteen independent products omits the main error-filtering step. The broader exponent range below 0.1204 is a different, existential bound. |
| KLS | Song–Zhang, Theorem 5.1; Bizeul–Klartag–Lehec, Theorem 3.1, §§4–7 | The short proof uses the Song–Zhang criterion. Bounds must control full Hilbert–Schmidt derivative tensors for every test function and every degree; checking one tilt direction or four cumulants cannot establish this. Suspension is the bridge from cumulants to arbitrary observables. |
| Local smoothing | October 25 paper, Theorems 1.1–1.2, Proposition 8.1, §9; Lean scope `lean/docs/079.md` | Euclidean waves, finite `p`, positive Sobolev loss, strict restriction range. Paper's annular log power `2/p_c` differs from the focusing obstruction `1/p_c`; the formalization's log power is weaker still. No zero-loss critical endpoint is claimed. |
| ETH | OpenAI, Theorem 1.1, §1, Appendix D; Anthropic, Main Theorem, §7; Lean scope `lean/docs/378.md` | Fixed clause width; polynomial input-size factor; constants may depend on width. ETH's failure also refutes SETH, but does not by itself refute OV or unrestricted CNF-SAT hardness. A reduction's variable growth and encoding time determine which speedups transfer. |

The 3SUM page's “SETH still standing” statement described the October 5 situation;
it needs a dated qualification after the October 26 ETH claims. The local-smoothing
page's conserved half-wave `L²` quantity is mass, not the usual wave energy, which
also involves derivatives. These are exposition corrections, not newly discovered
gaps in the papers.

Unit-distance and Köthe papers are fetched for the existing studies; this snapshot
does not claim to audit their full constructions.
The E8 and S6 papers (`e8-*`, `s6-*`) back the history and statement checks on those
pages; `s6-history` (Agricola et al.) is the source for the S6 timeline's dates. The Navier–Stokes, Jacobian and
Yang–Mills pages are outside the four expanded studies in this review series.

Design discipline: use an exactly checkable finite mechanism, derive the quantity
being plotted, identify the missing uniform estimate, then connect to an algorithm.
Show the obstruction alongside the positive result. Animations need a scrubber,
pause, reduced-motion support and a readable static state. Do not invent a practical
speedup from an asymptotic theorem with unspecified constants.


## Quasi-RH supplement — 15 November 2026

The manifest now also pins the 199-page 7/8 manuscript and the separate 49-page
11/12 manuscript to publisher commit `4eaee87548250b2682affda7d05d947c05554bae`.
Fetch or verify them with `npm run research:fetch -- quasirh-7-8 quasirh-11-12`.
The downloaded Lean subtree and its hash manifest live in
`research/papers/quasirh-lean/`; see [Lean review](quasirh-lean-review.md) for
scope and reproduction. This is an inspectable source snapshot, not a compiled
Lean project.

- [Proof review](quasirh-proof-review.md): exact paper locations, derivations,
  and remaining analytic proof obligations.
- [Implementation review](quasirh-implementation-review.md): fixes and browser checks.
- [Numerical audit](quasirh-numerics.json): 60-digit reference comparison.
- `npm run test:quasirh`: fourteen numerical, arithmetic and source tests plus exact rational checks of the
  amplification exponents and the stronger paper's endpoint polynomial certificate.

The new `/deep/quasirh/` page connects the existing `/lab/#zeta` visualization
and `/timeline/#quasirh` entry. Its finite demonstrations do not certify a
zero-free region; the released Lean source was not rebuilt locally.

The advanced study has 19 figures across 16 sections. See
[advanced source notes](quasirh-advanced-source-notes.md) for local compensation,
actual finite residue examples, moment capacities and the endpoint certificate.
The implementation review records module ownership, source-update discipline,
and the optional `tests/quasirh-browser.mjs` reproduction command.


## S⁶ supplement — 15 November 2026

The S⁶ study now follows the construction itself. Four papers are added to the manifest
(`npm run research:fetch -- s6-alpoge s6-engel s6-wang s6-chen`):

| ID | What | Used for |
| --- | --- | --- |
| `s6-alpoge` | Claude and L. Alpöge, 108-page manuscript at `alpo.ge/s6.pdf` (unversioned URL; the hash is the copy served on 15 November 2026) | Main Theorem items (1)–(8): invariants, `a(X) = 1`, Hodge numbers, Theorem 7.22 (homology for every admissible twist), §1.2 and §10 on Campana–Demailly–Peternell |
| `s6-engel` | P. Engel, arXiv:2609.38442v1 | Sections 10–16 of the page: the surface, Lemma 2.1, Propositions 2.4–2.9, Construction 3.5, Theorem 5.1, Proposition 6.1, Lemmas 7.2–7.6, Theorem 4.1, Remarks 8.1–8.5 |
| `s6-wang` | Z. Wang, arXiv:2609.11541v2 | Abstract and Theorem 1.1 only (the ℤ/2 variant) |
| `s6-chen` | Z. Chen, arXiv:2609.26706v2 | Theorems A, B and its statement of Du–Guo–Kusakabe–Xie's classification; the latter manuscript was not fetched |

The Lean development is `github.com/plby/HopfProblem` at commit
`9ac8a456b526527837d7082ff775213ca8bc9809`; `Challenge.lean` there has SHA-256
`9b0cbe638ce7b1bb879e633a01a8915fdb292619967dadc56158a4f7ba091c3b` and its theorem statement is
quoted on the page. `Solution.lean` (13 MB) was not downloaded or rebuilt.

What `npm run test:s6` recomputes, all in exact arithmetic: the discriminant, `j = 1728t` and the
Kodaira types; `6⟨nP, nP⟩ = n²` for `n ≤ 9` with `(5P·O) = (6P·O) = 2`, hence `deg Hom(t*M, M) = 1`;
the orders of `T₀`, `T₁`, equation (6.1), the vanishing cycles, the invariants `ψ, ξ, θ`, the
coinvariants and `[ξ] = 12`, the Gram matrices of Lemma 7.4, `H¹(P¹, j_*∧ᵏV) = 0`; that among
3,675 candidate gluings only `a = b = 0, p − 2q = ±1, r = −3q` satisfy the cusp condition; and
`|π₁| = |4m + 3n|`.

Details the exposition must preserve:

- The section `P = (0, √2·t²(t − 1))` is this repository's choice, not taken from either paper.
  It has height 1/6, the height of a generator of the infinite cyclic Mordell–Weil group
  (Oguiso–Shioda no. 49, as cited by Engel), so it is a generator up to sign.
- Not recomputed: that the three local models are complex manifolds, the good-reduction fibres,
  the bases of Theorem 5.1, the extension indices of Lemma 7.4 (only their Gram determinants),
  the differentials of Lemma 7.6, and every complex-analytic invariant.
- The Lean theorem states only that the unit sphere of ℝ⁷ has a holomorphic atlas modelled on ℂ³.
  The fibration, `a = 1`, the Hodge numbers and the family rest on the two papers.
- The page reports the conflict with Campana–Demailly–Peternell (1998; corrigendum 2020, Cor. 2.3)
  as the manuscript states it and does not adjudicate. Neither CDP paper was fetched.
- Homology for twists with `|p| > 1` is the manuscript's Theorem 7.22, in its own
  parametrisation `p = 12ℓ₀ − 4ℓ₁ − 3ℓ₂`; Engel's paper treats `|p| = 1` only, apart from the
  fundamental group.
- "π₁(X(u)) maps onto ℤ" (section 12) is an observation of this page: the covering
  `M× → X°(u)` extends over the Mumford fibre because the vanishing cycles lie in `ker ψ`.
- Dates: Quanta and Scientific American give 23 August for the announcement, the nLab 24 August;
  the timeline keeps 24 August. The timeline entry moved from `claim` to `proof` with rungs
  announced, checked (Engel's independent proof) and Lean; nothing is peer-reviewed.
- Press statements are paraphrased from the articles, not quoted.
- Wikipedia's list (canonical title `List_of_mathematical_discoveries_made_with_artificial_intelligence`;
  the older `..._by_artificial_intelligence` title redirects) still described the S⁶ result on
  15 November as "not yet independently verified", citing a 24 August news item. The page's status
  comes from Engel's paper and the Lean repository, which postdate that citation.

## ETH: source and implementation review, 15 November 2026

See [the dated ETH audit](eth-review-2026-11-15.md) for all 31 supplied article references, primary follow-ups, mathematical corrections, artifact hashes, and validation limits. The page now has 23 sections, 22 figures and 55 sources, including a formal verification map and a simulation-versus-input-growth lab; [browser results](eth-browser-review.json) and `previews/eth-*.png` record the live review. Pinned papers and Lean statements are served from `public/research/eth/`, with upstream licenses. ETH Lean builds were not rerun.


## Hadamard supplement — 15 November 2026

New study `/deep/hadamard/` and timeline entry `hadamard` (12 August 2026).

- Primary data: the first post of the announcement thread,
  `https://x.com/__alpoge__/status/2087504785952182273`, a string of 23,828 signs. It was
  retrieved through two public mirror APIs (fxtwitter, vxtwitter) whose texts agree byte for
  byte; X itself was not fetched. The string is embedded in `src/deep/hadamard/data.ts` with
  SHA-256 `5b5fe8fa42f0d6a8b4e4c9926726d82a6aab8e1070c1ae4d1b430c1277e58db4`, and the test
  suite re-hashes it.
- The second post is an obfuscated `sed`/`sh` program that assembles the matrices. It was read,
  not run, and is not reproduced. The offsets, lengths and the border layout in `data.ts` and
  `math.ts` come from that reading; the matrices are rebuilt by this repository's own
  Goethals–Seidel implementation.
- `hadamard-egan` in the manifest is Egan, Kotsireas, London, Ó Catháin, arXiv:2610.27175v2:
  the source for the history, Theorems 3, 5 and 7, Tables 1 and 2, the remarks on multiplier
  groups and flat spectra, and the open problems. Its abstract and body say 95 open orders up to
  10,000; the arXiv comment on v2 says ten more have since closed. The page quotes 95 and the
  smallest open order 2396, on which all sources agree.
- Verified here (`npm run test:hadamard`): nine of the twelve matrices (668, 716, 892, 1132,
  1244, 1676, 1772, 1948, 1964) satisfy H·Hᵀ = n·I, with generator row sums and set sizes
  equal to the paper's Table 2. **Not** reconstructed: 1388, 1436, 1916, whose generators live
  on non-cyclic groups with borders of width 20, 28 and 12; their data is in the string but the
  border layout was not worked out. The page says so wherever the count matters.
- A Hadamard matrix certifies itself, so the mathematical claim does not depend on the
  provenance of the string. The attribution (who posted it, and the credit line quoted on the
  page) rests on the mirrors, the paper's reference [3], MathWorld and Epoch AI.
- Not sourced beyond the paper: how the matrices were found. The page states that this is
  unpublished and reports only the paper's inferences, marked as such.
- Classical facts stated from memory rather than from a fetched source: the Mariner 9 code,
  the dates of Sylvester (1867), Hadamard (1893), Paley (1933), Williamson (1944) and
  Goethals–Seidel (1970); the last three agree with the paper's bibliography.

## Hopf surface foundations page — 15 November 2026

`/deep/hopfsurface/` is classical material (Hopf 1948, Kodaira 1964–66, Calabi–Eckmann 1953)
cited from standard references that were not fetched or pinned. Its numerical checks are in
`npm run test:hopfsurface`. The comparison table with the S⁶ construction follows `s6-engel`.
