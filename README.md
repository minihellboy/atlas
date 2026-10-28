# Quaternions

Interactive three.js playground for quaternion rotations (slerp, shortest vs long path, rotation axis).

```bash
npm install
npm run dev
```

## three.js source

`three` currently points at the local dev clone (`file:../three.js`, r187dev).

- `npm run three:dev` – rebuild the clone and relink it (run after `git pull` in `../three.js`)
- `npm run three:release` – switch back to the latest npm release

`@types/three` tracks npm releases only, so typings may lag behind dev APIs.
