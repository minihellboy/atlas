# Crouzeix deep dive: sources

Page: `/deep/crouzeix/` (`src/deep/crouzeix/`). Explains the timeline entry `crouzeix`; companion to the lab demo `/lab/crouzeix/` (whose math it imports from `src/scenes/crouzeix/math.ts`).
This file records what was read for the page, which version, and which claims on the page come from where.
Read in December 2026.

## The 2026 proofs and their assessment (read in full)

- **Jin.** *The Numerical Range Is a 2-Spectral Set.*
  - Preprints.org 202607.1919, version 4, https://www.preprints.org/manuscript/202607.1919/v4, doi:10.20944/preprints202607.1919.v4. Version 4 submitted 6 August 2026, posted 7 August 2026; version 1 posted 27 July 2026. Labelled "not peer-reviewed". Read through a headless browser (the site blocks plain HTTP clients).
  - Page claims taken from here (section 8, hero, history table):
    - The abstract: polynomial inequality with constant 2, the holomorphic extension, optimality of 2; "mass-parameterized positive-real completion theorem relative to an auxiliary eigenbasis".
    - Theorem 2 (positive-real completion of mass m), quoted on the page: 2 ≤ m < ∞, B = S diag(β)S⁻¹ with distinct β, T = SΛS⁻¹ with |λᵢ| ≤ 1, H analytic on the disc with H(0) = I, Re H ⪰ 0 and H(w) − (2/m)(I − wT)⁻¹ ∈ alg(B*) ⇒ ‖T‖ ≤ m. (The HTML rendering garbles the factor as "2 m"; the proof's Θ(w) = S*(H(w) − 2τ(I − wT)⁻¹)(S*)⁻¹ with τ = 1/m fixes it as 2/m.)
    - From the proof of Theorem 2: τ = 1/m, G = S*S, sampling at τλ̄ᵢ and at 0, the Gramians Pᵢⱼ = Gᵢⱼ/(1 − τ²λ̄ᵢλⱼ), Qᵢⱼ = Gᵢⱼ/(1 − τλ̄ᵢλⱼ) (eq. (17)).
    - Outline of the reduction (sections 4–5): the double layer has mass two; completions for f(B) with B of simple spectrum by a radial Cayley construction; simple-spectrum approximation; parallel convex domains W(A) + δD (Lemma 4); Krylov compression for operators (Corollary 2). The page says explicitly that it has not re-derived this reduction step by step.
    - Data availability statement: ChatGPT contributed the idea of sampling at scaled conjugate eigenvalues together with the origin, which cancels the adjoint-algebra correction, and assisted with exposition.
- **Jin.** Repository https://github.com/jinshanmu/CrouzeixConjecture, read at commit f9d5c8d39bece41ceedf6346ef50ad1fb393260e (16 August 2026).
  - README/status files: prompt, conversation record, manuscripts, and a Lean 4 development (Lean 4.28.0 with a pinned Mathlib) whose documentation states that the matrix and Hilbert-space theorems are proved using only propext, Classical.choice and Quot.sound. **Not built or audited for this page**; the page says so.
- **Lorist, Schwenninger.** *A solution to Crouzeix's conjecture.*
  - arXiv:2608.03841v2 [math.CA], https://arxiv.org/abs/2608.03841v2 (v1 4 August 2026, v2 17 August 2026), 7 pages.
  - Page claims taken from here (sections 7, 8, 12):
    - Lemma 1 (quoted), its proof: mₙ = Re⟨EₙTⁿx, x⟩, u = Q*VTx − κVx, the completed square κmₙ − mₙ₊₁ ≥ −‖u‖²/(κ(κ − 1)), (3), (4) and the final inequality ‖u‖²(1 − (κ − 1)⁻²) ≤ κ²(2 − κ).
    - Remark 2(i): κ ≤ 1 + √(1 − m₁).
    - Theorem 3 and its proof: P_Ω(σ) = (1/π)Re(n(σ)(σI − A)⁻¹), Φ(f) = ½∫ f P |dσ|, 2Φ(f) − f(A) = α(f)(A)*, V x = P^{1/2}x/√2, Q = multiplication by f, Eₙ = α(fⁿ)(A).
    - Remark 3(ii): m₁ can be negative for 3 × 3 matrices; m₁ ≥ 0 for d = 2 with Ω = W(A) (Mashreghi et al. 2026).
    - Remark 3(iii): the n = 1 identity gives κ⁴ ≤ 2κ³ + κ², hence 1 + √2.
    - Remark 3(iv): neither proof gives the completely bounded case directly; the obstruction is the commutativity assumption.
    - Introduction: 1 + √2 is never attained ([19] = Malman, Mashreghi, O'Loughlin, Ransford); d = 2 case in Crouzeix 2004; disc case from Okubo–Ando; double layer originates with Delyon–Delyon.
    - AI disclosure: GPT-5.6 Sol Pro used on 25–26 July 2026 to explore strategies; authors learned of Jin's preprint on 28 July 2026.
- **Townsend, Greenbaum.** *The Neurosurgery Resident Who Proved Crouzeix's Conjecture*, essay dated 15 August 2026, https://alextownsend.net/essays/SIAMNews_CrouzeixConjecture.pdf.
  - Page claims: both authors and Crouzeix "have checked the proof thoroughly and believe that Dr. Jin's manuscript is correct" (quoted); Jin is a postdoctoral researcher and neurosurgery resident at Peking Union Medical College Hospital; Theorem 2 emerged in an approximately sixteen-hour autonomous run of GPT-5.6 Sol, with a prompt denying web access; Lorist–Schwenninger posted on 4 August, eight days after Jin's first preprint; the holomorphic extension follows from the polynomial case.

## Earlier work (read in full or the relevant sections)

- **Crouzeix, Palencia.** *The numerical range is a (1 + √2)-spectral set.* arXiv:1702.00668v1, https://arxiv.org/abs/1702.00668v1; SIAM J. Matrix Anal. Appl. 38 (2017) 649–655. Section 7: the double layer, the Cauchy transform g of f̄, Lemma 1 (|g| ≤ 1 on convex domains), ‖f(A) + g(A)*‖ ≤ 2.
- **Ransford, Schwenninger.** *Remarks on the Crouzeix–Palencia proof…* arXiv:1708.08633v2, https://arxiv.org/abs/1708.08633v2; SIAM J. Matrix Anal. Appl. 39 (2018) 342–345. Section 7: the inequality κ⁴ ≤ ‖S‖κ³ + κ‖(fgf)(A)‖ and K⁴ ≤ 2K³ + K².
- **Greenbaum, Overton.** *Numerical investigation of Crouzeix's conjecture.* Linear Algebra Appl. 542 (2018) 225–245, https://doi.org/10.1016/j.laa.2017.04.035. Section 9: BFGS on f = max_W|p|/‖p(A)‖, n = 3,…,8, 100 runs each, Table 1 (lowest values agree with 0.5 to 6–15 digits), the Choi–Crouzeix matrices (eq. (8)), the two kinds of stationary point (value 0.5 with W a disc and A essentially Choi–Crouzeix; value 1 with "ice-cream-cone" W). Figure 9 is a small re-implementation, not a reproduction.
- **Badea, O'Loughlin, Virtanen.** arXiv:2609.03637v1, https://arxiv.org/abs/2609.03637v1 (3 September 2026). Section 12 only: uses the Lorist–Schwenninger lemma for the Clouâtre–Ostermann–Ransford conjecture; lists three proofs (Jin; Lorist–Schwenninger; Luo, Preprints.org 202608.1661 v2 — Luo **not read**).
- **Looi.** arXiv:2611.01416v1, https://arxiv.org/abs/2611.01416v1 (1 November 2026). Section 12 only: complete Crouzeix inequality for d ≤ 3; cites two OpenAI preprints (September 2026) claiming the complete inequality in all dimensions — **not read**.

## Books (local copies)

- **Trefethen, Embree.** *Spectra and Pseudospectra*, Princeton 2005.
  - §14 (transient growth; example (14.17): eigenvalues 0, ±i/10, max ‖e^{tA}‖ ≈ 600.7 at t ≈ 30.7, κ(V) bound ≈ 635.8, K ≈ 300.3, upper bound 2449) — recomputed by the page and by the tests.
  - §17 (Theorems 17.1, 17.4; Berger's inequality; matrix (17.7) with α = −0.3, ω ≈ 2.11; resolvent bound and σ_ε ⊂ W + Δ_ε).
  - §18 (Theorems 18.1, 18.5; the history table of the constant, Kreiss 1962 to Spijker 1991, eN).
  - §20 (plane Couette flow: no unstable eigenvalues, Romanov 1973), §21 (model (21.1), Trefethen–Trefethen–Reddy–Driscoll, Science 261 (1993); saddles near (±2/R², ±2/R³); basin width ∝ R⁻³, real flows closer to R⁻¹).
  - §39 (Schur + inverse Lanczos for σ_min), §42 (0.4·Grcar(100): ρ ≈ 0.9052, ‖A¹⁰⁴‖ ≈ 60,060,433).
- **Trefethen, Bau.** *Numerical Linear Algebra*, SIAM 1997, Lecture 35 (Theorem 35.2 on p. 271; Example 35.1).

## Cited without rereading

- Crouzeix, IEOT 48 (2004) 461–477, and JFA 244 (2007) 668–690 (11.08); Delyon and Delyon, Bull. SMF 127 (1999) 25–41; Okubo and Ando, Manuscripta Math. 16 (1975) 385–394; Malman, Mashreghi, O'Loughlin, Ransford, IMRN 2025 rnaf084 (https://arxiv.org/abs/2407.19049); von Neumann (1951). Their content on the page is as described by the sources above. The page marks these as not reread.

## Numbers computed by the page and checked by `tests/crouzeix.test.cjs`

Schur reconstruction; σ_min(zI − J₂) closed form; σ_min ≥ dist(z, W); Bauer–Fike; elliptical range theorem; ω(17.7) ≈ 2.112 and the initial slope; (14.17) peak 600.7 at t ≈ 30.7 and K ≈ 300.3; 0.4·Grcar(100) ρ ≈ 0.9052 and ‖A¹⁰⁴‖ ≈ 60,060,433; ratio 2 for J₂ and Ξ_k (k = 2, 3, 4, 6) with W(Ξ_k) the unit disc and Ξ_k^{k−1} = 2e₁e_kᵀ; von Neumann and Okubo–Ando on random samples; Crouzeix–Palencia quadrature (positivity, mass 2I, |g| ≤ 1, ‖S‖ ≤ 2, Ransford–Schwenninger inequality); the m₁ < 0 example (κ ≈ 1.43) with inequalities (3), (4) and the telescoping terms; TTRD closed form and threshold scaling; GMRES ≤ 2ρᵏ; Taylor errors ≤ 2 max_W.

The m₁ < 0 pair of Figures 7–8 was found on this page by a Nelder–Mead search (maximise ‖f(A)‖ subject to m₁ ≤ −0.03 at δ = 0.05 μ(A)); it is not taken from Lorist–Schwenninger, who only state that such 3 × 3 examples exist.
