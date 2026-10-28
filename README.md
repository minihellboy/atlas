# Quaternions

Interactive three.js playground for quaternions and some of the mathematics around them.

- `/` – overview: every demo as a live, animated card (4 × 3 matrix on desktop). The SVG
  thumbnails reuse the demos' own math modules; they animate only while visible and respect
  `prefers-reduced-motion`.
- `/lab/#name` – the lab: one shared renderer, switch demos with the one-line nav bar.
  Old `/#name` links redirect here.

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

Anything about 2026 research results is labelled on screen as claim/preprint where it is one,
and the illustrations do not reproduce those proofs or constructions.

Each demo is a module in `src/scenes/` exporting `setup(ctx)`; `src/main.ts` owns the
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
