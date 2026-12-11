# Quasi-RH implementation review — 15 November 2026

## Delivered

`/deep/quasirh/` is registered in the common deep-dive catalog and linked from
the timeline, navigation, overview and existing `/lab/#zeta` legend. It contains
nine sections and five interactive figures: strip selection, a hypothetical
zero pair's explicit-formula contribution, exact integer Möbius sums, the 11/12
amplification budget, and the 7/8 common-signal continuation gap.

The manuscripts and relevant Lean source tree were downloaded at publisher
commit `4eaee87548250b2682affda7d05d947c05554bae`. See
[proof review](quasirh-proof-review.md) and [Lean review](quasirh-lean-review.md).
No full independent proof certification or local Lean build is claimed.

## Shared site design

Following visual review, the page now reuses the existing deep-dive components:
`deep-hero`, `facts`, `ladderHtml`, the zeta hero thumbnail, numbered headings,
`figure()` with shared controls/captions, `proof-detail`, `history`, `sources`,
and `footHtml`. Its title is “The quasi-Riemann hypothesis”. The separate
palette, hero layout, spacing and footer styles were removed. Page-specific CSS
is scoped to the mathematical figures and technical content.

Computed-style checks match the Fermat deep dive for body, heading and document
styles, figure frames and controls. All five figure interaction checks and
360–1440-pixel responsive checks pass after the change.

## Corrections

- The original lab omitted the primary papers and did not distinguish the
  shorter proof from the stronger released formalization. Sources and status
  descriptions now do; the challenge's `sorry` is distinguished from the
  solution theorem.
- Sign changes locate odd-multiplicity zeros and cannot rule out off-line or
  even-multiplicity zeros. The comments and visible explanations now say this.
- The theta approximation claimed accuracy that its four Stirling terms did not
  deliver. Eight terms reduce the sampled maximum theta error from about
  4.07e-12 to 3.36e-14.
- Grid evaluation replaced finite near-pole values with a sentinel. It now uses
  that sentinel only at the exact pole.
- The zero scanner skipped its first interval and could loop indefinitely on
  invalid steps. It now includes the first interval, handles exact sampled
  zeros, and rejects invalid/nonadvancing steps.
- A grid resize retained the old normal buffer, potentially too small for the
  new vertices. Rebuilds now dispose replaced GPU buffers and recreate normals.
- Exact-zero coloring avoids the undefined fractional part of log(0). Dashed
  line buffers are reused, and contour-only changes avoid rebuilding geometry.
- The legend tracks linear/log height and the actual axis-stretch ratio.
  Reduced-motion preferences disable automatic narrowing on load.
- The new continuation figure compares integer slider ticks: equality at
  beta=0.876, omega=0.001 cannot become a false positive gap through rounding.
- The Möbius figure explicitly distinguishes its square-root guide curves from
  the false universal Mertens bound.

## Verification

- `npm run test:quasirh`: fourteen numerical, arithmetic and source-excerpt tests and four exact proof-calculation
  checks pass. The polynomial identity is verified coefficient by coefficient
  over rational numbers, not by floating-point sampling.
- Independent mpmath comparison at 60 decimal digits: 4,990 zeta values, 801
  Hardy/theta values, and all 21 reference zeros below height 80. Maximum zeta
  error 8.15e-12 absolute (2.37e-13 scaled); zero ordinate error 2.28e-14.
- Browser interaction checks cover all nineteen figures, all slider endpoints, the
  positive-gap equality case, both proof-map routes, all ten Lean excerpts,
  bounded/empty recursion branches, disclosure panels and internal anchors.
  Catalog and timeline integration passed in the initial review. No page errors, failed requests, or KaTeX errors.
- Responsive checks at 360, 390, 768, 1024 and 1440 pixels: no document overflow.
- The original WebGL lab was exercised through max/min/max grid changes, both
  height modes, slider extremes, marker/wall controls and reduced-motion load.
  At 578,221 vertices all position/color/normal arrays were finite, normal
  counts matched, and WebGL reported no errors.

Machine-readable evidence: [page](quasirh-browser-review.json),
[lab](quasirh-lab-review.json), [numerics](quasirh-numerics.json).
Screenshots are in `research/previews/quasirh-*.png`.

## Local service

PM2 process `quaternions` runs Vite on port 43917 with live reload and binds to
0.0.0.0. The process list is saved; no system boot service was installed.
Use `pm2 status`, `pm2 logs quaternions`, or `pm2 restart quaternions`.


## Advanced study expansion

The page now has sixteen sections and nineteen figures, retaining the shared
page, typography, figure frames and controls. The twelve proposed additions
are all implemented: proof map, Eisenstein lattice, sextic characters/Gauss
sums, actual finite ideal family, Poisson duality, cube inversion, quadratic
character/Gram-matrix analysis, scale recursion, Mellin workbench, local prime
compensation, simultaneous witnesses plus endpoint certificate, and a pinned
paper-to-Lean source browser. A further zero-density figure accompanies four
current research connections, each with primary sources and dated status.

Owning files:

- `src/deep/quasirh/advanced-math.ts`: pure finite arithmetic and analytic models.
- `src/deep/quasirh/workbenches.ts`: plots, controls and explicit model limits.
- `src/deep/quasirh/technical.ts`: proof explanations, maps and source browser.
- `src/deep/quasirh/lean-sources.json`: ten exact excerpts with source hashes,
  assumptions, line ranges and paper-mapping caveats.
- `tests/quasirh-workbenches.test.cjs`: mathematical identities and source checks.
- `tests/quasirh-browser.mjs`: reproducible interaction and responsive checks.

Finite experiments are labeled separately from analytic estimates. The ideal
family computes actual residue symbols, but samples selected rows rather than
claiming to test the full mean square. Gaussian Poisson and integer cube
inversion illustrate exact mechanisms without claiming to construct Kubota's
automorphic theta function. The recursion respects both bounded smooth-support
terms and an empty admissible transfer supremum. The local compensation uses
the conjugate phase and separately displays the full residual formula.

The advanced paper reading is recorded in
[quasirh-advanced-source-notes.md](quasirh-advanced-source-notes.md).
The browser reports no runtime, request or KaTeX errors, and no document
horizontal overflow at 360, 390, 768, 1024 or 1440 pixels with every disclosure
open. Wide diagrams and equations scroll within their own frames. The sampled
Dirichlet-polynomial scatter derives its axis extent from all points.

Reproduce the optional browser check against the running PM2 service with an
installed Playwright and Chrome:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/quasirh-browser.mjs
```

`QUASIRH_ORIGIN` and `CHROME_PATH` can override the server and browser locations.
The local run used `/tmp/quasirh-browser/node_modules/playwright/index.mjs`
and `/usr/bin/google-chrome`. The Lean development itself was not rebuilt.

When updating source material, pin new versions, recheck statements and line
ranges, update hashes, and retain the distinction between source inspection
and a successful comparator/kernel run. Update the dated frontier notes only
after rereading their primary sources. The redistributed exact Lean snippets
have their upstream Apache-2.0 license and attribution under `public/licenses/`.
