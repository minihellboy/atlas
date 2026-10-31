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
