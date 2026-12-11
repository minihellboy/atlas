# Critical line deep dive: sources

Page: `/deep/criticalline/` (`src/deep/criticalline/`). Timeline entry `zeros`.
This file records what was read for the page, which version, and which claims on the page come from where.
Read in November–December 2026.

## Read in full

- **Alpöge, Furman.** *More than two thirds of the zeros of the Riemann zeta function are simple and on the critical line.*
  - arXiv:2608.13637v2, https://arxiv.org/abs/2608.13637v2, 19 Aug 2026. Also compared with v1 (13 Aug).
  - Page claims taken from here:
    - Authorship line. Footnote: Jarred Sumner posed the problem; Eric Easley orchestrated the Lean formalisation.
    - Theorem A: 2/3 and 5/6; 0.67250 and 0.83625 with the Montgomery–Taylor window.
    - Theorem B: primitive Dirichlet L-functions.
    - Previous records "5/12 [PRZZ20]" and "0.6603 [Wu15]".
    - Proposition 4.1: block structure. Lemma 3.2: rank–trace inequality.
    - No mollifier, zero-density estimate or zero-free region is used.
    - §1.4, "What the results are not": insensitive to o(N) off-line zeros; the inputs hold for Davenport–Heilbronn and Epstein zeta functions.
    - §7.2: bandwidth-one ceiling ≈ 0.682.
    - RH-conditional constants: Montgomery 2/3; Chirre–Gonçalves–de Laat 0.6792.
    - Appendix A: Lean 4, tag v1.0, github.com/anthropics/zeta-23-lean, only the standard axioms.
    - Appendix B: how the argument was found; Conrey and Goldston read the manuscript.
- **Lamzouri.** *A new proof that more than 2/3 of the zeros of the Riemann zeta function are simple and on the critical line.*
  - arXiv:2609.02882v2, https://arxiv.org/abs/2609.02882v2, 8 Sep 2026 (v1 2 Sep).
  - Page claims taken from here:
    - Proposition 2.1 (the finite-multiset inequality used in Figure 10).
    - (1.1): C0 = 3/2 − (1/√2) cot(1/√2) = 0.6725007.
    - 88.76 % simple-or-on-line; average of the two proportions 83.62 %.
    - History paragraph: Hardy–Littlewood ≫ T; Selberg 1942; Levinson; Conrey 2/5; PRZZ; Aryan; BGSTB, including the b = 0.3185 statement; Goldston–Lee–Schettler–Suriajaya.
    - Appendix A: AxiomProver certificates, github.com/AxiomMath/ZetaZerosV2. Proposition 2.1 is certified unconditionally. Theorem 1.1 is certified under BGSTB Lemma 5 and Riemann–von Mangoldt.
- **Pratt, Robles, Zaharescu, Zeindler.** *More than five-twelfths of the zeros of ζ are on the critical line.*
  - arXiv:1802.10521v3, https://arxiv.org/abs/1802.10521v3. Published in Res. Math. Sci. 7 (2020), doi:10.1007/s40687-019-0199-8.
  - Page claims taken from here:
    - κ ≥ 0.417293962 and κ* ≥ 0.407511457.
    - The history of Feng's θ_F: 4/7, then 1/2 giving 0.4128; a gap reduced it to 3/7 (0.4107); Pratt–Robles reached 6/11, validating 1/2.
    - Feng's square-free claim is unproved; PRZZ prove the case they need.
    - Bettin–Chandee–Radziwiłł: 17/33 for arbitrary coefficients.
- **Bui, Conrey, Young.** *More than 41% of the zeros of the zeta function are on the critical line.*
  - arXiv:1002.4127v2. Published in Acta Arith. 150 (2011), doi:10.4064/aa150-1-3.
  - Page claims taken from here: formula (3.2), Conrey's c, used in Figure 8; κ ≥ .4105 and κ* ≥ .4058.
- **Feng.** *Zeros of the Riemann zeta function on the critical line.*
  - arXiv:1003.0059v2. Published in J. Number Theory 132 (2012), doi:10.1016/j.jnt.2011.10.002.
  - Page claims taken from the introduction:
    - Levinson 1974: 0.3420.
    - Levinson's semi-optimal mollifier: 0.3474.
    - Heath-Brown and Selberg: Levinson's zeros are simple.
    - Lou–Yao 0.3484; Conrey 0.3658 and κ* 0.3485; Anderson κ* 0.3532; Conrey 1989 0.4088 and 0.4013.
- **Young.** *A short proof of Levinson's theorem.*
  - arXiv:1002.4403v1.
  - Page claims taken from here: (1.3), and "c = 2.35…, κ ≥ .34" for Levinson's choice.
- **Kühn, Robles, Zeindler.** *On a mollifier of the perturbed Riemann zeta-function.*
  - arXiv:1605.02604v3.
  - Formulas (1.6)–(1.8) were transcribed but did not reproduce the published constants. See below.
- **Anthropic.** *Learning more about Claude's mathematical capabilities.*
  - https://www.anthropic.com/research/riemann-zeta, published 10 Aug 2026.
  - Says "from 41.6% to 67.2%"; Sumner is described as a non-mathematician staff member; 31 million output tokens.
- **Odlyzko.** Table zeros1, the first 100,000 zeros.
  - https://www-users.cse.umn.edu/~odlyzko/zeta_tables/
  - Used in the tests: zeros 1–10 and 640–649.

## Abstracts only

- BGSTB: arXiv:2306.04799v1, published in Acta Arith. 214 (2024); and arXiv:2501.14545.
- Aryan: arXiv:1902.05473v1.
- Goldston–Suriajaya: arXiv:2511.20059v2.
- Knausgård: arXiv:2609.33043v2 (distinct ≥ 0.83699) and arXiv:2610.08965v1 (distinct ≥ 0.83900; κ* ≥ 0.67353).
- Cobeli–Zaharescu: arXiv:2610.23467v1 (> 8/9 simple or on the line).
- Ye: arXiv:2611.31915v3 (withdrawn; not cited).

## Older papers

Not read. Crossref was used to check that each DOI resolves to the right title:
- Levinson, Adv. Math. 13 (1974), doi:10.1016/0001-8708(74)90074-7.
- Conrey, J. Number Theory 16 (1983), doi:10.1016/0022-314X(83)90031-8.
- Conrey, J. reine angew. Math. 399 (1989), doi:10.1515/crll.1989.399.1.

Their constants on the page are as quoted by Feng, BCY and PRZZ.

## Recomputed by the page (and `tests/criticalline.test.cjs`)

- **Zeros.**
  - Zeros of Z against Odlyzko: 1e-8 by Euler–Maclaurin for t < 50; 5e-6 by Riemann–Siegel (C0–C4) near t = 1000.
  - N(100) = 29 and N(1000) = 649, both from ϑ/π + 1 + S and from sign changes.
  - Winding numbers of boxes.
  - Gram's law first fails at g126.
- **Levinson.** The identity e^{iϑ}V = (1 − bϑ′/L)Z − i(b/L)Z′.
- **Conrey's c (BCY (3.2)).**
  - Levinson's choice: c = 2.35007, κ = 0.342735.
  - Q = 1 − x with optimal P: 0.348567 (published 0.3485).
  - θ = 1/2 with Q of degree 7: 0.365815 (published 0.3658).
  - θ = 4/7: 0.408959 (published 0.4088).
  - θ = 4/7 with Q linear: 0.402193 (published κ* 0.4013).
  - The optima are at or slightly above the published values, as expected from a slightly richer polynomial family.
- **Windows.** R(indicator) = 4/3; R_MT = 1/2 + (1/√2)cot(1/√2); C0 = 0.6725007.
- **Inequalities.** Lamzouri's Proposition 2.1 and the AF rank–trace lemma, checked on finite configurations.

## Not reproduced

These are quoted on the page, not recomputed:
- BCY two-piece main terms (3.4) and (3.6) at the published parameters: 0.40886 against .4105, and 0.39346 against .4058. The bivariate derivatives were checked against finite differences.
- The KRZ/PRZZ formulas for Feng's mollifier: far off. The error is probably a transcription or sign problem in reading the printed formulas.

The removed code is not in the repo.

## Discrepancies with the timeline entry `zeros`

1. `who: 'Jarred Sumner and Anthropic (unreleased Claude)'` omits Levent Alpöge and Ralph Furman, the paper's authors, who verified and wrote it up.
2. "Youness Lamzouri reviewed the argument" is not supported. AF does not name him. His paper is an independent, simpler proof posted on 2 September.
3. `ladder.formalized = false`, but AF Appendix A describes a complete Lean 4 formalisation of Theorems A and B (tag v1.0), and Lamzouri has AxiomProver certificates.
4. "up from 41.7%" matches PRZZ (41.7293 %); the Anthropic post says 41.6 %.
5. The thumbnail `zerofraction.ts` labels Levinson 1974 as 0.3474. Feng gives 0.3420 for 1974; 0.3474 is Levinson's 1975 semi-optimal mollifier.
