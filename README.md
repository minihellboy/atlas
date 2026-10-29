# Quaternions

Interactive three.js playground for quaternions and some of the mathematics around them.

- `/` – overview: every demo as a live, animated card (4 × 3 matrix on desktop). The SVG
  thumbnails reuse the demos' own math modules; they animate only while visible and respect
  `prefers-reduced-motion`.
- `/lab/#name` – the lab: one shared renderer, switch demos with the one-line nav bar.
  Old `/#name` links redirect here.
- `/timeline/` – 2026 in proofs: a dated list of recent results, each with a status ladder
  (announced → checked → Lean → published), human vs AI-assisted, sources, a live thumbnail and,
  where there is one, a link to its lab demo. Data in `src/timeline/entries.ts`; statuses are a
  snapshot of public reporting (2026-10-28), not a verdict.
- `/deep/<name>/` – long-form deep dives on single results, with interactive figures that compute
  what they show:
  - `/deep/threesum/` – Alman–Vassilevska Williams, truly subquadratic 3SUM (Strassen pruning, lopsided triangles)
  - `/deep/kls/` – the KLS conjecture (halving cuts, Neumann Laplacian, ball walk, thin shell, stochastic localization)
  - `/deep/navierstokes/` – the 2026 blowup saga (2D spectral solver, Clay alternatives, CLM model, BKM, dated
    chronology of the priority dispute, the Lean-vs-paper audit); linked from three timeline entries
  - `/deep/yangmills/` – the Yang–Mills existence claim (SU(2) lattice gauge theory with unit-quaternion links:
    heat bath vs the exact 2D result, gauge invariance, Wilson loops, running coupling, a 4⁴ lattice)
  - `/deep/eth/` – the October 2026 ETH refutation claims (live SAT bench with five solvers in a worker, the 3-SAT
    threshold, growth calculator for the Lean and paper bounds, the paper's three costs, a toy swap-polynomial
    construction, disjoint sparsification, Beigel–Tarui parity, the eight-square identity, the reduction web,
    the Lean statement line by line)

  Each is `deep/<name>/index.html` (picked up by `vite.config.ts` automatically) plus
  `src/deep/<name>/`; shared styles, figure helpers (`figure.ts`) and page scaffolding (`page.ts`) are in
  `src/deep/`. A timeline entry links
  to it with `deep: '<name>'`.

Demos (registry in `src/demos.ts`):

- `#slerp` – interpolate a cube between two orientations (shortest vs long path, rotation axis)
- `#hopf` – the Hopf fibration S³ → S²: every point of S² has a circle of unit quaternions
  rotating ẑ onto it. Fibers are stereographically projected to R³ (nested linked tori),
  with a 4D view rotation and a slerp tracer that follows a great-circle arc in S³ and its
  shadow on S² (inset)
- `#belt` – the belt (Dirac) trick: π₁(SO(3)) = Z/2, a 720° twist untwists, a 360° one can't;
  rotation-ball inset with antipodal identification
- `#zeta` – Riemann ζ over the critical strip (height log|ζ|, hue arg ζ), zeros via Hardy Z(t),
  and the proven vs *claimed* (Oct 2026) zero-free bands
- `#percolation` – bond/site percolation on Z³ with union-find clusters and the θ_L(p) curve near p_c
- `#fourcolor` – a spherical Voronoi map 4-coloured step by step with Kempe chain swaps
- `#unitdistance` – Erdős unit distance problem on square/triangular lattices, exact pair counts,
  log–log chart against n^(4/3)
- `#kakeya` – Kakeya needle turning in a disk, deltoid and Perron tree; unit tubes in R³
- `#vortex` – vortex filament dynamics (regularized Biot–Savart): rings, leapfrogging, a trefoil
- `#condorcet` – Condorcet cycles, the octahedron of pairwise statements and a Möbius band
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

`three` currently points at the local dev clone (`file:../three.js`, r187dev).

- `npm run three:dev` – rebuild the clone and relink it (run after `git pull` in `../three.js`)
- `npm run three:release` – switch back to the latest npm release

`@types/three` tracks npm releases only, so typings may lag behind dev APIs.
