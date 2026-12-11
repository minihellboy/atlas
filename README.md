# Atlas

Interactive maps of mathematics, built with three.js. It has deep dives into recent proofs, a lab of
live demos (quaternions and the Hopf fibration onward) and a timeline of results from 2026.

Live at <https://minihellboy.github.io/atlas/>.

- `/` – overview, the hub: the deep dives, every lab demo (classical and 2026) as a live, animated
  card, and a strip of the timeline. The SVG thumbnails reuse the demos' own math modules; they
  animate only while visible and respect `prefers-reduced-motion`.
- Nav bar (`src/nav.ts`), the same on every page: Overview · Timeline · Deep dives ▾ · Lab ▾, then a
  strip for the current context (the section's demos in the lab, the deep dives on a deep page).
- `/lab/<name>/` – every lab demo has a page of its own (`lab/<name>/index.html`); old `/#name` and
  `/lab/#name` links redirect there. Shared layout in `src/lab/lab.css`. Three kinds:
  - `/lab/hopf/`, `/lab/slerp/` and `/lab/forms/` have stages written for them (`src/lab/<name>/stage.ts`): two linked
    views with their own controls. Hopf: the fibres in S³ next to a clickable base S², eight Try
    cards, five figures (roll, stereographic projection, tori, linking, holonomy); `npm run test:hopf`.
    Slerp: an object turning between two poses next to the same path in the ball of rotations
    (θ·axis, radius π), four interpolation methods (slerp, nlerp, lerp, Euler), five Try cards and four
    figures (chord and arc, angular velocity, the double cover, squad through keyframes);
    `src/lab/slerp/math.ts`, `npm run test:slerp`.
    Forms: one triangulated surface (a disc, sphere, torus or genus-two surface) and a 1-form on it next to
    the chain complex Ω⁰ → Ω¹ → Ω² drawn as bars split by Hodge theory; Stokes on a region, the Hodge
    decomposition ω = dα + δβ + h as particle flows, Needham's stacks, Poincaré–Hopf zeros, tree–cotree
    generators, closed forms drawn by hand as dual loops, and a Solid tab with grad, curl and div on
    tetrahedral meshes (`src/lab/forms/dec3.ts`), sharing one control bar and side panel; nine Try cards and three figures (the torus's conformal
    modulus from its harmonic forms, cotan against barycentric star; three counts of χ; Whitney forms);
    `src/lab/forms/dec.ts`, `npm run test:forms`.
  - The other eighteen are built by `src/lab/shell.ts` from a content module `src/lab/pages/<name>.ts`:
    the formula under the title, a legend for the picture, what the controls do, Try cards, notes,
    optional computed figures (`src/lab/figures/`) and connections; the status ladder and sources of
    any timeline entry the demo belongs to are added automatically. The scene itself
    (`src/scenes/<name>.ts`, unchanged) runs embedded as the stage: `/lab/?embed=1#name` is the old
    shared renderer without nav or caption and with the control panel in the site's style.
  - Try cards (`src/lab/tries.ts`) script a stage with captions. For embedded scenes they go through
    `window.__lab` (`src/lab/bridge.ts`): set a control by its label, press a button, move the camera.
    A script names controls by their on-screen labels, so renaming a control in a scene breaks the
    Try that uses it; the bridge logs a warning when a name is not found.
  - Figures so far beyond Hopf and slerp: belt (a loop sliding off a sphere; the 720° interference
    pattern), clifford (two mirrors make a rotation; drift of matrices against rotors in single
    precision), hopf8 (orbits against fibres over ℂ, ℍ, 𝕆), crouzeix (the elliptical range theorem
    for 2 × 2 matrices), sendov (ten thousand random polynomials against the bound).
- `/timeline/` – 2026 in proofs: a dated list of recent results, each with a status ladder
  (announced → checked → Lean → published), human vs AI-assisted, sources, a live thumbnail and
  links to its lab demos and deep dive. Several entries telling one story (the Navier–Stokes saga)
  form a thread; an `aside` comments on a thread and is not counted as a result. Data in
  `src/timeline/entries.ts`; statuses are a snapshot of public reporting (2026-10-29), not a verdict.
- `npm run test:navierstokes` – numerical checks for the Navier–Stokes page (Node test runner).
- `/deep/` – index of the deep dives.
- `/deep/<name>/` – long-form deep dives on single results, with interactive figures that compute
  what they show:
  - `/deep/quasirh/` – quasi-Riemann hypothesis: fixed zero-free strips, explicit-formula waves,
    Möbius cancellation, sixth-power amplification giving 11/12, the distinct 7/8 common-probe
    argument, and the actual Lean solution/import chain. Five interactive figures; both original
    PDFs and pinned Lean sources fetched. `npm run test:quasirh` checks numerics and selected
    exact proof calculations; the full Lean development has not been rebuilt.
  - `/deep/e8/` – why E₈ (Hurwitz integers and icosians as the 24-cell and 600-cell with exact ℤ[φ] closure checks,
    the McKay correspondence for every finite subgroup of SU(2) with exact Burnside–Dixon character tables over ℚ(ζ_M),
    E₈ from 240 icosians under "replace φ by 1", θ_E8 = E₄ and the
    functional equation, the Cohn–Elkies bound, the Golay code from an icosahedron with S(5,8,24), the 196,560 Leech
    vectors, the 26 sporadic groups and moonshine); `npm run test:e8`
  - `/deep/s6/` – is the 6-sphere complex (the Cayley–Dickson ladder tested in exact arithmetic, the Fano plane and
    G₂ as a 14-dim derivation algebra, the sphere sieve leaving S² and S⁶, J(v) = x × v and its holomorphic and
    totally real 2-spheres, the Nijenhuis tensor at a point checked against Lie brackets, exact ∂̄² = 0 on ℂⁿ in BigInt
    and (dα)^{0,2} = α∘N on S⁶ by finite differences; then the August 2026 construction after Engel's
    arXiv:2609.38442: the rational elliptic surface with fibres IV*, III, I₁ and the multiples of its section in exact
    arithmetic over ℚ(t), the Mumford degeneration as a glued hexagon, the monodromy on ℤ⁴ with every matrix identity
    recomputed, π₁ = ℤ/|4m + 3n| by Smith normal form, the (3, 4) Seifert fibration of S³, the Leray E₂ page and the
    Hodge diamond of a complex six-sphere); `npm run test:s6`
  - `/deep/flt/` – Fermat's Last Theorem and its 2026 Lean proof (the n = 4 descent on Euclid's parameters, the
    reduction to primes, the Frey curve's exact discriminant, semistability and prime-by-prime level lowering on near
    misses, a_p from point counts against η-product coefficients for eight curves, the genus of X₀(N) for N ≤ 100 with
    S₂(Γ₀(2)) = 0, and a dependency graph marking what the formalization proves); `npm run test:flt`
  - `/deep/elliptic/` – elliptic curves of rank ≥ 31 (exact BigInt group law and associativity, heights of nP, Mazur's
    fifteen torsion groups with Nagell–Lutz and a gcd N_p bound, E(F_p) grids, Hasse and Sato–Tate up to 10⁵ by
    baby-step giant-step, every public rank record from 12 to 32 checked point by point and certified independent by
    characters mod p, 2-Selmer groups of congruent-number curves with Tunnell, Mestre–Nagao sums); `npm run test:elliptic`
  - `/deep/unitdistance/` – the unit distance disproof (Erdős's grid, Gaussian unit circle, ℚ(ζ₈) in ℂ² = ℍ with
    q_L v q_R double rotations, the shadow of a lattice, pigeonholing ideal classes, the 6.24·10⁻³⁸ exponent)
  - `/deep/borsuk/` – Borsuk's problem down to dimension 63 (diameter graphs on the triangular lattice and Pál's
    hexagon, the sphere needing n + 1, x ⊗ x and the Frankl–Wilson polynomials mod 3, BigInt record counts, the G₂(4)
    graph built from PG(2, 16) with ω = 5 checked on all 249,600 triangles, Gram ranks 65/64/63, the 321st point
    in ℚ(√222)); `npm run test:borsuk`
  - `/deep/jacobian/` – the dimension-3 Jacobian counterexample (exact BigInt checks of det J ≡ −2 and the
    collision, the fibre cubic Q·x³ + (4 − 3bc)x − 2c, real preimage counts, preimages escaping through Q = 0)
  - `/deep/koethe/` – the Köthe counterexample (nilpotent shears, weighted shifts on a staircase, Lemma 2.3,
    square–domino tilings of Hⁿ, the two nil columns whose sum W = H² is not nilpotent)
  - `/deep/threesum/` – Alman–Vassilevska Williams, truly subquadratic 3SUM (Strassen pruning, lopsided triangles)
  - `/deep/kls/` – the KLS conjecture (halving cuts, Neumann Laplacian, ball walk, thin shell, stochastic localization)
  - `/deep/navierstokes/` – the 2026 blowup saga (2D spectral solver, Clay alternatives, CLM model, BKM, dated
    chronology of the priority dispute, the Lean-vs-paper audit); linked from three timeline entries
  - `/deep/yangmills/` – the Yang–Mills existence claim (SU(2) lattice gauge theory with unit-quaternion links:
    heat bath vs the exact 2D result, gauge invariance, Wilson loops, running coupling, a 4⁴ lattice)
  - `/deep/localsmoothing/` – Sogge's local smoothing conjecture in every dimension (a focusing wave by radial
    Fourier integration, the exponent diagram, the implication web, imaginary light rays as an angular filter,
    the quaternionic Gram rows, the determinant (β+α)α^(n−1) behind 2n/(n−1), two circles and two logarithms,
    the Lean comparator statements)
  - `/deep/eth/` – the October 2026 ETH refutations and November verification reports (live SAT bench with five solvers in a worker, the 3-SAT
    threshold, growth calculator for the Lean and paper bounds, the paper's three costs, a toy swap-polynomial
    construction, disjoint sparsification, Beigel–Tarui parity, the eight-square identity, the reduction web,
    the Lean statement line by line, both checked bridge routes with receipts, a theorem reader, exact Hermite
    interpolation, Weak ETH and new Cook–Levin reductions)
  - `/deep/hadamard/` – Hadamard matrices of order 668 and eleven more (Hadamard's bound with live Gram matrices,
    Sylvester and Paley and the 136 orders up to 2000 they miss, Williamson's quaternion array found by search up to
    order 92, the Goethals–Seidel array with a border, and nine of the twelve August 2026 matrices rebuilt from the
    published 23,828-sign string with every pair of rows checked in the browser); `npm run test:hadamard`
  - `/deep/hopfsurface/` – foundations: Hopf surfaces and logarithmic transforms ((ℍ ∖ 0)/α^ℤ = S¹ × S³, the annulus
    picture of ℂ*/α^ℤ with its period τ, Hodge diamonds against Betti numbers, the dilation-invariant metric with
    dω = θ∧ω checked by finite differences, the Hopf fibration and its weighted Seifert relatives as elliptic
    fibrations, every principal elliptic bundle over ℙ¹ by regluing with a logarithm, and a step-by-step dictionary
    with the 2026 complex structure on S⁶); `npm run test:hopfsurface`
  - `/deep/spin/` – foundations: Spin(4) = S³ × S³ and triality (the double cover S³ → SO(3) and the jump of any
    matrix-to-quaternion formula, the 24-cell/tesseract/16-cell under v ↦ q_L v q̄_R with the angles θ_L ± θ_R and
    Clifford translations, (q_L, q_R) factored from a Haar-random 4×4 matrix, Λ² = Λ²₊ ⊕ Λ²₋ by the Hodge star and
    the quaternionic instanton, the D₄ triality map as a pair of Hurwitz units, g(xy) = g₁(x)g₂(y) solved by
    Moufang's identity, the triple algebra of dimension 28 and g₂ of dimension 14 by exact rank); `npm run test:spin`
  - `/deep/primegaps/` – large gaps between primes, Erdős problem 4 (record gaps from a segmented sieve in a worker
    checked against OEIS, factorial and primorial runs, covering [1, y] by residue classes with a BigInt CRT
    certificate, j(P_k) by exact search against A048670, Ψ, Dickman's ρ and Rankin's trick, the large-prime stage,
    the 2026 tilted residue law against Monte Carlo, the bounds in iterated logarithms); `npm run test:primegaps`
  - `/deep/crouzeix/` – Crouzeix's conjecture and what the numerical range controls (spectrum, ε-pseudospectra and W(A) computed
    in a worker for Jordan, Grcar, Toeplitz and editable matrices, random perturbations against the pseudospectra, Johnson's
    supporting lines, ‖e^{tA}‖ and ‖A^k‖ against the spectral, numerical-abscissa and Kreiss bounds, the TTRD model of
    transition to turbulence, von Neumann and Okubo–Ando sampled live, the Crouzeix–Palencia argument and the Lorist–Schwenninger
    lemma evaluated by quadrature on ∂W, a BFGS search for counterexamples stalling at 2, Taylor and GMRES error bounds);
    `npm run test:crouzeix`
  - `/deep/criticalline/` – two thirds of the zeros on the critical line (a record chart from Selberg to 2026, Hardy's Z by
    Riemann–Siegel with Gram points, zeros counted by winding number, N(T) and S(T), Levinson's V and the mollifier as heatmaps,
    Littlewood's lemma with both sides computed, Conrey's mean-value formula as a live κ calculator reproducing 0.3420–0.4088,
    Montgomery's window constants against real zeros, and the rank–trace inequality of the 2026 Alpöge–Furman proof);
    `npm run test:criticalline`
  - `/deep/kakeya/` – foundations: Kakeya sets from finite fields to ℝ³ (Perron trees with exact union areas, Córdoba's L²
    argument, bushes and hairbrushes as voxel volumes, minimal Kakeya sets in 𝔽_q² by search against Blokhuis–Mazzocca, Dvir's
    proof run in exact arithmetic with the DKSS bound, the Heisenberg set over 𝔽_{q²}, stickiness as covering numbers, the
    bounds from 1971 to Wang–Zahl 2025, and the implications to restriction and local smoothing); `npm run test:kakeya`
  - `/deep/hilbert6/` – foundations: from Newton to Navier–Stokes (one hard-disk gas as particles, density and fluid, the
    Boltzmann–Grad limit measured against Enskog, DSMC against the particle system, collision trees and recollisions as in
    Deng–Hani–Ma, Lanford's radius, the collision integral by Monte Carlo, a shear-wave viscosity against the Enskog value,
    and the chain of theorems to the fluid equations); `npm run test:hilbert6`

  Each is `deep/<name>/index.html` (picked up by `vite.config.ts` automatically) plus
  `src/deep/<name>/`; shared styles, figure helpers (`figure.ts`) and page scaffolding (`page.ts`) are in
  `src/deep/`. Math is typeset with KaTeX through `src/tex.ts`: `tex`…`` inline and `texBlock`…`` display in
  page templates (raw source, no backslash escaping), `texify()` for `$…$` in timeline entry strings.
  Register a new page in `src/deeps.ts` (title, question, its timeline entries,
  thumbnail); the nav, overview, `/deep/`, timeline links and each page's related footer follow.

`src/content.ts` ties the three views together: thumbnails by name, entry ↔ demo ↔ deep dive
lookups, and the counts the pages show.

Demos (registry in `src/demos.ts`):

- `#slerp` – interpolate a cube between two orientations (shortest vs long path, rotation axis)
- `#hopf` – the Hopf fibration S³ → S²: every point of S² has a circle of unit quaternions
  rotating ẑ onto it. Fibers are stereographically projected to R³ (nested linked tori),
  with a 4D view rotation and a slerp tracer that follows a great-circle arc in S³ and its
  shadow on S² (inset)
- `#hopf8` – Hopf fibrations S^(d−1) → S^(2d−1) → S^d over ℂ, ℍ, 𝕆 via (a, b) ↦ (2 ā b, |a|² − |b|²): a 3-sphere slice
  where the fibres over a 2-sphere Σ are exact circles, one fibre drawn whole and tilted off Σ (principal angles to the
  slice), Gauss linking and a transverse-disc certificate for lk = ±1, the octonionic line {(α, α s)} against the
  drifting orbit {(ua, ub)} (also exactly, in integers), frames x ↦ x eᵢ on S¹, S³, S⁷, and Radon–Hurwitz fields built
  from Clifford matrices; `npm run test:hopf8`
- `#belt` – the belt (Dirac) trick: π₁(SO(3)) = Z/2, a 720° twist untwists, a 360° one can't;
  rotation-ball inset with antipodal identification
- `#forms` – now its own page, `/lab/forms/` (see above): Stokes edge by edge on a hill, sphere, torus and genus-two
  surface, the Hodge decomposition with barycentric and cotan stars, tree–cotree homology, drawn closed forms,
  Poincaré–Hopf indices, the monopole's Dirac string in two gauges, ∫ df along a path; `npm run test:forms`
- `#forms3d` – the Solid tab of `/lab/forms/` (`/lab/forms/#solid`), no longer a scene of its own: the de Rham chain on tetrahedral (Kuhn) meshes of a cube, the 3-torus T³ and a cube with a tunnel:
  d₀ = grad, d₁ = curl, d₂ = div as integer incidences, d∘d = 0, V − E + F − T and Betti numbers (1,0,0,0), (1,3,3,1),
  (1,1,0,0) from exact ranks over ℚ; polynomial fields sampled by exact rational quadrature, so the divergence theorem,
  Stokes on a planar patch, ∫ df along a path and d R = R d hold as rational identities; Hodge decomposition with a
  barycentric star (the circumcentric dual of this mesh is degenerate), harmonic fields on T³ and around the tunnel,
  the monopole and its Dirac string; `npm run test:forms3d`
- `#zeta` – Riemann ζ over the critical strip (height log|ζ|, hue arg ζ), zeros via Hardy Z(t),
  and the proven vs *claimed* (Oct 2026) zero-free bands
- `#percolation` – bond/site percolation on Z³ with union-find clusters and the θ_L(p) curve near p_c
- `#fourcolor` – a spherical Voronoi map 4-coloured step by step with Kempe chain swaps
- `#unitdistance` – Erdős unit distance problem on square/triangular lattices, exact pair counts,
  log–log chart against n^(4/3)
- `#kakeya` – Kakeya needle turning in a disk, deltoid and Perron tree; unit tubes in R³
- `#vortex` – vortex filament dynamics (regularized Biot–Savart): rings, leapfrogging, a trefoil
- `#condorcet` – Condorcet cycles, the octahedron of pairwise statements and a Möbius band
- `#clifford` – rotors in Cl(3,0): a plane as an oriented bivector disc, R = e^(−Bθ/2) and v ↦ R v R̃ checked against
  q v q̄ with i = e₃e₂, j = e₁e₃, k = e₂e₁, R = −1 at 360°, composing two rotors into one plane, and a computed table
  of Cl(0,n), Cl(n,0) whose centre and I² follow (p − q) mod 8; `npm run test:clifford`
- `#symplectic` – the Chirikov standard map on the torus with Lyapunov colouring

Timeline demos (section `timeline`):

- `#graham` – Graham's rearrangement: partial-sum walks mod p on a helix, random order + repair
- `#cycles` – cycle double covers of Petersen, snarks and random cubic graphs (exact search, verified)
- `#boltzmann` – event-driven hard-sphere gas relaxing to Maxwell, Boltzmann's H, Loschmidt reversal
- `#crouzeix` – numerical range W(A), |p| over the plane and the ratio ‖p(A)‖ / max_W |p| ≤ 2
- `#ehrhart` – lattice bodies whose centroid is the only interior lattice point, volume vs (n+1)ⁿ/n!
- `#sendov` – draggable roots in the unit disk, critical points as saddles of log|p|, an adversary
- `#sandwich` – G(n,p₁) ⊆ G_{n,d} ⊆ G(n,p₂) as three stacked layers (illustrative coupling)

Anything about 2026 research results is labelled on screen as claim/preprint where it is one,
and the illustrations do not reproduce those proofs or constructions.

Each demo is a module `src/scenes/<name>.ts` exporting `setup(ctx)` (found by file name) plus an
entry in `src/demos.ts`; timeline thumbnails are `src/timeline/thumbs/<key>.ts` exporting `thumb`; `src/main.ts` owns the
renderer, camera, controls and GUI. The overview lives in `src/overview/`, the nav bar in `src/nav.ts`.

```bash
npm install
npm run dev
```

## three.js source

`three` is pinned to the npm release (0.187.0) with matching `@types/three`, so a fresh clone
and the Pages build install it like any other dependency.

- `npm run three:dev` – build a local dev clone in `../three.js` and link it, to try unreleased APIs
- `npm run three:release` – switch back to the latest npm release

Commit only with a release in `package.json`. A `file:../three.js` dependency exists only on
the machine that has the clone. `@types/three` tracks npm releases only, so with a dev clone the
typings may lag behind the API.

## Hosting

`.github/workflows/pages.yml` runs the tests, builds and publishes the site to GitHub Pages on
every push to `main`. The site is served under `/<repository name>/`. The build gets that base path
from the repository name, and every internal link goes through `import.meta.env.BASE_URL`, so
renaming the repository needs no code change. To check a sub-path build locally:

```sh
npx vite build --base=/atlas/ && npx vite preview --base=/atlas/
```

## License

MIT, see [LICENSE](LICENSE). Third-party material keeps its own license. The ETH papers and Lean
files in `public/research/eth/` and the Lean excerpts listed in `public/licenses/` are Apache-2.0,
with the license texts next to them.

## Research review

The October 29 source snapshot, proof locations and exposition corrections are in
[research/README.md](research/README.md). `npm run research:fetch` retrieves eight
version-pinned primary PDFs with SHA-256 verification into `research/papers/`.
The `/deep/` hub includes reading paths through the proof mechanisms.

The expanded 3SUM, KLS, local-smoothing and ETH studies add seven interactive proof
labs with derivations and computing applications. Run `npm run test:studies` for
their mathematical checks. [research/REVIEW.md](research/REVIEW.md) describes the
local review branches, study routes, limits and visual previews.
