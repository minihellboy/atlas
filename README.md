# Quaternions

Interactive three.js playground for quaternions. Switch demos with the panel or the URL hash:

- `#slerp` – interpolate a cube between two orientations (shortest vs long path, rotation axis)
- `#hopf` – the Hopf fibration S³ → S²: every point of S² has a circle of unit quaternions
  rotating ẑ onto it. Fibers are stereographically projected to R³ (nested linked tori),
  with a 4D view rotation and a slerp tracer that follows a great-circle arc in S³ and its
  shadow on S² (inset)

Each demo is a module in `src/scenes/` exporting `setup(ctx)`; `src/main.ts` owns the
renderer, camera, controls and GUI.

```bash
npm install
npm run dev
```

## three.js source

`three` currently points at the local dev clone (`file:../three.js`, r187dev).

- `npm run three:dev` – rebuild the clone and relink it (run after `git pull` in `../three.js`)
- `npm run three:release` – switch back to the latest npm release

`@types/three` tracks npm releases only, so typings may lag behind dev APIs.
