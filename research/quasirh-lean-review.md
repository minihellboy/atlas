# Quasi-RH: Lean source review, 15 November 2026

Snapshot: `openai/math` commit `4eaee87548250b2682affda7d05d947c05554bae`.
Local source: `research/papers/quasirh-lean/` (ignored downloads). Its
`manifest.json` records source URLs and SHA-256 hashes; `dirichlet-tree.json`
records upstream Git blob identities; `import-closure.json` records imports.

Recreate or validate the source download from the repository root:

```sh
python3 scripts/fetch-quasirh-lean.py
python3 scripts/fetch-quasirh-lean.py --verify-only
```

The fetcher uses only the Python standard library. It pins the subtree's Git
tree and a SHA-256 digest of its complete index, verifies all 2,926 subtree
files by Git blob identity, and pins the 17 auxiliary files by SHA-256. Valid
cached files are reused; invalid files are replaced only after a verified
download. `--verify-only` reads the cache without network access or writes.
Both commands passed with all 2,943 files cached. Additional isolated checks
confirmed rejection of a tampered tree index, corrupt cache, and incorrect
download, and successful replacement by verified bytes. Neither command runs
Lean or rebuilds the separately recorded import graph.

## What was checked

- Downloaded all **2,926** files in `lean/OAI/NumberTheory/DirichletL/`
  (25,011,626 bytes before filesystem allocation), plus the four relevant
  comparator challenges/configurations, scope documentation, license, and build metadata.
- Verified every file in that subtree against its pinned upstream Git blob hash.
- Computed the main theorem's source import closure: **2,924 OAI modules**, with
  251 distinct external imports. The external roots are Mathlib, Lean,
  PrimeNumberTheoremAnd, and RellichKondrachov. This is an import graph, not a
  declaration-level proof dependency graph.
- A token scan of the entire DirichletL subtree found no explicit `sorry`,
  `admit`, `axiom`, or `unsafe` tokens. This does **not** establish that every
  transitive dependency is assumption-free or that the compiled proof passes.
- Read the theorem statements, final assembly, supremum contradiction,
  analytic-continuation interface, and the bridge from Hecke to Dirichlet L-functions.

**Not performed:** compilation, comparator execution, `#print axioms`, external
dependency verification, or an independent audit of all 25 MB of proofs. Lean
and Lake are not installed in this environment. The source bundle is an
inspectable snapshot; a full upstream checkout and its dependencies/patches are
needed for the publisher's build procedure.

## Statement and challenge/solution distinction

The [challenge](https://github.com/openai/math/blob/4eaee87548250b2682affda7d05d947c05554bae/lean/ComparatorChallenges/QuasiRiemannHypothesis.lean)
contains a target theorem ending in `sorry`. It is not the submitted solution.
Its [JSON configuration](https://github.com/openai/math/blob/4eaee87548250b2682affda7d05d947c05554bae/lean/ComparatorChallenges/QuasiRiemannHypothesis.json)
points to `OAI.NumberTheory.DirichletL.Nonvanishing`. The solution concludes:

```lean
theorem riemannZeta_ne_zero_of_seven_eighths_lt_re
    {s : ℂ} (hs : (7 / 8 : ℝ) < s.re) : riemannZeta s ≠ 0 :=
  SevenEighths.ProbeFinalAssemblyUnconditional.zeta_nonzero s hs
```

The configuration permits only `propext`, `Quot.sound`, and `Classical.choice`;
`enable_nanoda` is false. These are configuration settings, not a locally
observed successful comparator result.

The same top-level solution proves nonvanishing of Mathlib's Dirichlet
`LFunction` for every positive modulus and character, with the exclusion
`¬ (χ = 1 ∧ s = 1)`. A companion module proves the Hecke statement over
`CyclotomicField 3 ℚ`, the Eisenstein field Q(√−3).

## A readable proof spine

The following describes the inspected **Lean development**. It should not be
presented as a line-for-line transcription of either PDF.

1. **Enlarge the family.** `Hecke/Family.lean` defines characters on ideal
   residue quotients of the Eisenstein integers, trivial on global units.
   `Hecke/ZeroSupremum.lean` takes β to be the supremum of real parts of zeros
   over this family, adjoining 1/2 as a sentinel so the defining set is nonempty.
   It proves 1/2 ≤ β ≤ 1. There need not be a rightmost zero: a supremum supplies
   zeros arbitrarily close to β from the left.
2. **Assume β > 7/8 and construct one shared probe.**
   `Hecke/CommonProbe.lean` asks for positive ω, σ with ω < β−7/8, uniform in
   the character. The amplitude constants may depend on the character.
   For each primitive character it supplies a suitably modified character χ,
   an analytic correction H with |H−1| ≤ 1/2, and an arithmetic probe J.
3. **Obtain two estimates for the same signal.** For the inverse-Mellin
   signal S associated to exp((s−5/6)²) H(s)/L(s,χ), normalized by c=−11/16:
   J(x)=O(x^(3/16+ω)) and J(x)−S(x)=O(x^(β−11/16−σ)).
   The final assembly derives these from certified centered-moment bands,
   selected data, and detector estimates. The hard arithmetic work is in
   constructing these bounds, not the elementary exponent comparison.
4. **A positive gap forces continuation.** Put
   δ=min(β−7/8−ω, σ)>0. The triangle inequality gives
   S(x)=O(x^(β−11/16−δ)), since
   max(3/16+ω, β−11/16−σ)=β−11/16−δ.
   `Hecke/SignalIdentity.lean` and the continuation modules turn this growth
   bound into an analytic Mellin transform on Re(s)>β−δ. Multiplication by
   the appropriately regularized L-function gives an analytic identity.
   Because the Gaussian never vanishes and |H−1|≤1/2 keeps H nonzero, a zero
   of L in this region cannot disappear by numerator cancellation.
5. **Contradict the supremum.** A primitive zero exists with real part greater
   than β−δ. The analytic identity says no such zero exists. Therefore β≤7/8.
6. **Return to the familiar functions.** `Hecke/Dirichlet.lean` proves a
   base-change factorization into two Dirichlet L-functions and transfers
   nonvanishing to each factor, then specializes to modulus 1 for ζ.

The uniform positive improvement in step 4 is essential. An exponent gap that
shrinks with each chosen zero would not contradict the supremum.

## The pole at s = 1

The final zeta theorem does not explicitly exclude s=1. This is explained by
Lean's use of total functions, not removal of the classical pole.
`Hecke/Dirichlet.lean` treats s=1 separately using Mathlib's
`riemannZeta_one_ne_zero`. The pinned Mathlib
[RiemannZeta.lean](https://github.com/leanprover-community/mathlib4/blob/d13f23b723b8a846827a245b89c10fc7d3f11612/Mathlib/NumberTheory/LSeries/RiemannZeta.lean)
explicitly documents assigned values at the classically undefined points.
An educational analytic statement should retain “s ≠ 1”; the visualizer should
continue displaying a pole there.

## Exact navigation through the source

All paths below are relative to the pinned repository's `lean/` directory.

| File | Role |
| --- | --- |
| `OAI/NumberTheory/DirichletL/Nonvanishing.lean` | Public zeta and Dirichlet theorems |
| `OAI/NumberTheory/DirichletL/Detector/FinalAssemblyUnconditional.lean` | Instantiates certified bands and discharges the final hypotheses |
| `OAI/NumberTheory/DirichletL/Energy/CertifiedExistence.lean` | Builds certified bands by finite induction |
| `OAI/NumberTheory/DirichletL/Detector/FinalAssemblyCertifiedBands.lean` | Converts certified bands to moment inputs |
| `OAI/NumberTheory/DirichletL/Detector/FinalAssemblyChosenData.lean` | Absorbs polynomial height losses; derives a uniform common probe |
| `OAI/NumberTheory/DirichletL/Hecke/CommonProbe.lean` | Contradiction near the supremum; transfer to zeta |
| `OAI/NumberTheory/DirichletL/Hecke/SignalIdentity.lean` | Analytic identity excludes zeros where the signal continues |
| `OAI/NumberTheory/DirichletL/Supremum.lean` | Positive margin and maximum-exponent identities |
| `OAI/NumberTheory/DirichletL/Hecke/Dirichlet.lean` | Base change and the s=1 totalization case |

## Rebuild recipe from the publisher

Use a complete checkout pinned to the commit above. The toolchain is
`leanprover/lean4:v4.34.1`; Mathlib is pinned to
`d13f23b723b8a846827a245b89c10fc7d3f11612`. The publisher instructs installing
`comparator`, `landrun`, and `lean4export`, then running from `lean/`:

```sh
lake update
lake exe cache get
lake env comparator ComparatorChallenges/QuasiRiemannHypothesis.json
```

The [publisher's instructions](https://github.com/openai/math/blob/4eaee87548250b2682affda7d05d947c05554bae/lean/ComparatorChallenges/README.md)
and [scope document](https://github.com/openai/math/blob/4eaee87548250b2682affda7d05d947c05554bae/lean/docs/003.md)
should be linked beside any “Lean available” label. The scope document excludes
the paper's later applications from the formalization.
