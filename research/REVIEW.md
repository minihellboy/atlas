# Local review branches

The branches form a stack. `review/waves-and-sat` contains the complete study;
`main` remains at the original checkout. No remote repository was changed.

| Branch | Review against | Change |
| --- | --- | --- |
| `review/research-sources` | `main` | Eight pinned source PDFs, reproducible checksum-verified fetching, theorem-scope corrections, and four reading paths on `/deep/`. |
| `review/threesum-proof` | `review/research-sources` | Schönhage's structured errors, the exact inner-level invariant that removes them, sparse output dependencies, and preprocessing/query budgets. Two labs. |
| `review/kls-proof` | `review/threesum-proof` | Tilt response identities, cumulants, the full tensor criterion, suspension, and spectral-gap intuition through exact Gaussian diffusion. Two labs. |
| `review/waves-and-sat` | `review/kls-proof` | Critical wave-scale accumulation, exact SAT sampling, reduction-size budgets, and computing applications. Three labs, combined validation and these previews. |

For example:

```sh
git diff review/research-sources..review/threesum-proof
git switch review/waves-and-sat
npm run dev
```

Open these sections:

- `/deep/threesum/#errors` — why ten products alone are not an exact replacement for thirteen.
- `/deep/threesum/#applications` — where the sparse-product saving goes.
- `/deep/kls/#response` — a mean's derivative is a covariance; the proof needs every tensor order.
- `/deep/kls/#relaxation` — how a Poincaré inequality bounds the decay of memory.
- `/deep/localsmoothing/#scales` — equal octave contributions create a logarithmic obstruction.
- `/deep/eth/#sampling` — conditional counts give uniform witnesses, unlike fair feasible branches.
- `/deep/eth/#transfers` — a linear reduction preserves a saving that a quadratic encoding can consume.

## Review the mathematical boundary

The new sections derive their displayed quantities and identify their proof locations.
The 3SUM lab checks a finite identity and the filtering invariant, not the full runtime
construction. The KLS lab checks scalar reference laws; full Hilbert–Schmidt control,
all derivative orders and the suspension theorem remain mathematical inputs from
the papers. The wave lab integrates a stationary-phase scale model, with comparison
constants suppressed. The SAT lab uses exhaustive counts on tiny formulas.

The exposition does not independently certify the research papers or rebuild the
Lean developments. See [the source audit](README.md) and [pinned versions](papers.json).

Applications distinguish consequences established by reductions from design
analogies. In particular, selective joins and numerical kernels need their own
implementation analysis; wave imaging needs its own stability argument; a smaller
SAT exponent is not a claim about practical industrial solvers.

## Validation

- `npm run build`: TypeScript check and production build passed.
- `npm run test:studies`: 11 checks passed. These cover mixed-term cancellation,
  two-level batched error filtering, query thresholds, cumulant derivatives,
  nonlinear observable response, exact Gaussian dissipation, focusing scale sums,
  SAT rank bijections and sampling bias, reduction budgets and count-preserving
  graph-coloring encodings.
- `npm run test:navierstokes`: all 15 existing checks passed.
- `npm run research:fetch`: all eight PDFs fetched and SHA-256 verified.
- Chromium browser checks exercised every new select and slider, output selection,
  random sampling, play and reduced-motion controls. No page runtime errors or
  KaTeX errors. All four updated pages fit a 390-pixel viewport. Every contents
  link resolves, and all seven figures mount.
- Production-preview smoke checks mounted the seven labs on all four pages with
  no failed application requests or math-rendering errors.

## Visual samples

The figures are interactive on the site. Screenshots show selected static states.

![Schönhage's products, contaminated outer coefficients and exact cancellation](previews/threesum.png)

![Tilted probability density and the first four cumulants](previews/kls.png)

![Equal focusing contributions at the critical exponent](previews/waves.png)

![Conditional SAT counts and the bias from fair feasible-branch sampling](previews/sat.png)
