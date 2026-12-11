# Kakeya deep dive: sources

Page: `/deep/kakeya/` (`src/deep/kakeya/`). Explains the timeline entries `fields` and `harmonic3d`; companion to the section "From waves to Kakeya" (`#chain`) of `/deep/localsmoothing/` and to the lab demo `/lab/kakeya/`.
This file records what was read for the page, which version, and which claims on the page come from where.
Read in December 2026.

## Read in full or in the relevant sections

- **Wang, Zahl.** *Volume estimates for unions of convex sets, and the Kakeya set conjecture in three dimensions.*
  - arXiv:2502.17655v1, https://arxiv.org/abs/2502.17655v1, submitted 24 Feb 2025, 127 pages.
  - Page claims taken from here:
    - Theorem 1.1 (Minkowski and Hausdorff dimension 3) and Theorem 1.2 (Wolff-axiom volume bound with shading, constant δ^ε λ^K).
    - The remark that the Kakeya maximal conjecture would be Theorem 1.2 with K = 3, and that the paper does not prove it.
    - Definition 1.3 (Katz–Tao Convex Wolff, Frostman Slab Wolff axioms); Definition 1.5 (Assertions D(σ, ω), E(σ, ω); formula (1.2) is quoted on the page).
    - Propositions 1.6 (E ⇔ D for σ ≤ 2/3), 1.7 (E(σ, ω) ⇒ D(σ, ω − g)), 1.8 (D(1/2, 0), from Wolff's argument, Appendix B); the δ⁻⁴ trade between ω and σ.
    - Theorem 1.9 and its open–closed proof; Corollary 1.10.
    - Theorem 1.12 (tube doubling) and (1.13), the log(1/δ)/log log(1/δ) loss in the plane.
    - Theorem 1.14 (Keleti's line segment extension, through Keleti–Máthé).
    - §1.4: history (Katz–Łaba–Tao, Tao's 2014 blog post [24], Bennett–Carbery–Tao ⇒ plany, Guth [9] ⇒ grainy, the Assouad paper [26]).
    - Fefferman [8]: the ball multiplier.
    - §1.5 vignette: (1.5)–(1.11), μ ∼ μ_fine μ_coarse called "a key new ingredient", grains δ × ρc × c, Simplifying Assumption C (tangential prisms), rescaling to ρ × ρ × 1, Cases 1–3, Assertion E as a generalisation of Wolff's X-ray estimate.
    - §2.2: the three Moves, each increasing the length c or the width ρ of the grains.
    - §2.4: Nikishin–Stein–Pisier factorisation by random rotated and translated copies, and the generalised Sticky Kakeya theorem [26, Thm 1.8].
- **Wang, Zahl.** *Sticky Kakeya sets and the sticky Kakeya conjecture.*
  - arXiv:2210.09581v2, https://arxiv.org/abs/2210.09581v2 (v1 18 Oct 2022).
  - Page claims taken from here:
    - Definition 1.1 (metric on lines; sticky = packing dimension n − 1) and Theorem 1.1.
    - The KLT observation that upper Minkowski dimension 5/2 forces stickiness at every scale.
    - The "(second) Heisenberg group example": δ⁻⁴ complex unit segments, at most δ⁻² near a complex plane; sticky, plany and grainy analogues; Bourgain's discretized sum-product theorem distinguishes it.
    - Steps 1–3 of the outline: self-similarity, plany slices with slope function f(z), Theorem 5.2 (projection theorem) giving C² regularity, the Pramanik–Yang–Zahl curved estimate.
    - Plany and grainy are proved ([1], [22]); whether a counterexample must be sticky is unclear.
- **Katz, Zahl.** *An improved bound on the Hausdorff dimension of Besicovitch sets in ℝ³.*
  - arXiv:1704.07210v3, https://arxiv.org/abs/1704.07210v3. J. Amer. Math. Soc. 32 (2019) 195–259.
  - Page claims taken from here:
    - §1.1: the history of bounds (Davies, Bourgain 7/3, Wolff 5/2, KLT 5/2 + ε for upper Minkowski).
    - §1.2.1: H = {Im z = Im(x ȳ)}, the lines L_{a,b,w}, "almost counter-example", the natural analogue of the Wolff axioms, 3/2-dimensional family of directions with a half-dimensional family of lines in each, KLT use distinct directions, "C contains a half-dimensional subfield. R, however does not".
    - §1.2.2: the SL₂ example (Hausdorff 5/2 but Minkowski 3; not sticky).
- **Dvir.** *On the size of Kakeya sets in finite fields.*
  - arXiv:0803.2336v3, https://arxiv.org/abs/0803.2336v3. J. Amer. Math. Soc. 22 (2009).
  - Page claims taken from here: Wolff's question [Wol99]; Wolff's C_n q^{(n+2)/2}; the q^{4n/7} bound of [Rog01, MT04] based on [KT99]; Theorem 1 and the Alon–Tao improvement giving C(q+n−2, n) as printed. The page uses C(q+n−1, n), which the same argument gives with degree ≤ q − 1; both are ≥ q^n/n! up to the constant.
- **Dvir, Kopparty, Saraf, Sudan.** *Extensions to the method of multiplicities, with applications to Kakeya sets and mergers.*
  - arXiv:0901.2529v2, https://arxiv.org/abs/0901.2529v2.
  - Page claims taken from here: Theorem 1 (q^n/2^n); Theorem 11 (q^n/(2 − 1/q)^n, with m = 2ℓ − ℓ/q, d = ℓq − 1); Saraf–Sudan's 2.6; the upper bound 2^{1−n} q^n + O(q^{n−1}) credited to Dvir.
- **Blokhuis, Mazzocca.** *The finite field Kakeya problem.*
  - arXiv:0911.4370v1, https://arxiv.org/abs/0911.4370v1.
  - Page claims taken from here: Faber's formula (Proposition 3); Examples 1 and 2 (dual oval and dual hyperoval); Proposition 7 (odd q: minimum q(q+1)/2 + (q−1)/2, attained only by the conic example); Wolff's q(q+1)/2 bound. The publication venue and year (2008) were taken from search results and the arXiv comments, not from the published volume.
- **Bishop, Peres.** *Fractals in Probability and Analysis*, Cambridge University Press (2017), Chapter 9 (local copy ~/PDFs/book1Dec15.pdf).
  - Theorem 9.1.1 (Besicovitch), Lemma 9.1.2 (area O(1/log(1/δ)) neighbourhoods), Theorem 9.1.3 (Córdoba's L² argument, followed on the page), §9.2 (splitting triangles).
- **Falconer.** *Fractal Geometry*, 3rd ed., §12.1: product construction in ℝⁿ.

## Cited but not read for this page

- Tao, blog post of 7 May 2014 on stickiness, graininess, planiness (cited as [24] by Wang–Zahl 2025).
- The Assouad paper, arXiv:2401.12337v2: only the summary in Wang–Zahl 2025 §1.4 is used.
- Kakeya (1917), Pál (1921), Perron (1928), Besicovitch (1919, 1928), Córdoba (1977), Davies (1971), Fefferman (1971), Bourgain (1991), Wolff (1995, 1999), Guth (2014), Bennett–Carbery–Tao (2006), Faber (2006): dates as cited in the papers above or in Bishop–Peres. Kakeya's, Pál's and Perron's dates are standard and were not checked against the originals.
- 2026 claims (Kakeya maximal in ℝ³, local smoothing): only as recorded in `src/timeline/entries.ts` (`harmonic3d`, `localsmoothing`) and on `/deep/localsmoothing/`.
- Fields Medal citation for Hong Wang (July 2026): checked against the Simons Foundation news report, which quotes the citation as naming "the Kakeya problem in three dimensions" and local smoothing for the planar wave equation.

## Recomputed on the page and in `npm run test:kakeya`

- Exact Perron-tree areas for depths 0–9 (area/|T| from 1 down to 0.2069 with the lab's α rule), against a midpoint rule and the halving-lemma bound.
- Pairwise rectangle overlaps ≤ δ²/sin θ; Córdoba's bound ≤ union area, for bush, random and three-Perron-tree arrangements at δ = 1/16 … 1/512.
- Voxel volumes of unions of δ-tubes in ℝ³ for four arrangements, δ = 1/8 … 1/128; line covering numbers at scales ρ.
- GF(q) tables for q ≤ 49; Faber's formula; the minimal planar Kakeya sets for q ≤ 9 by exhaustive search (sizes 3, 7, 10, 17, 31, 36, 49 for q = 2, 3, 4, 5, 7, 8, 9).
- Rank of the evaluation matrix for monomials of degree ≤ q − 1 on Kakeya sets in F_q² and F_q³; kernels of punctured sets and the top-degree argument.
- DKSS bounds and Dvir's construction sizes.
- Heisenberg set in F_{q²}³ for q = 2, 3, 4, 5, 7: q⁵ points, q⁴ + q³ lines (complete, by brute force, for q ≤ 3), q + 1 coplanar lines per point, q³ + q² directions with q lines each, at most q + 1 lines in a plane, the form d₁d₂^q − d₁^q d₂ vanishing on all used directions.
