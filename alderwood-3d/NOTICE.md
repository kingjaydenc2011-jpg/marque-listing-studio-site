# Third-party notices — MARQUE 3D prototype

This prototype vendors small, permissively licensed third-party code so it can run offline with no installs.
Nothing in this folder is part of the MARQUE application build or its dependencies.

## Big Bang Planner — viewer engine

- Source: https://github.com/darkspock/bigbangplanner
- Pinned commit: `ea595a31176526495e877e1f5c0e78499f31f195`
- Files copied into `vendor/bigbangplanner/engine/`: `engine.js`, `floorplan.js`, `i18n.js`, `materials.js`, `pieces.js`, `walk.js`, `styles.css`
- License: MIT (see `vendor/bigbangplanner/LICENSE`)
- Local changes: in `engine/i18n.js` the language detection is fixed to English (`LANG` is set to `'en'`) so the prototype is English-only. In `engine/engine.js` the dollhouse (`fullView`) fit factors are raised from 0.92 / 0.62 to 1.0 / 0.68 for about 9% more margin around the house; `window.__house` also exposes the `renderer` (used to stop the interactive loop and render offline frames); and the `?film=1` query flag turns MSAA off for the offline film renderer (software WebGL is much faster without it). The interactive viewer is unchanged otherwise.
- The sample house (`house.js`), the Monograph styling (`monograph.css`), the shell (`index.html`), the tour and the static server are original prototype work, not from Big Bang Planner.

## three.js r186

- Source: https://cdn.jsdelivr.net/npm/three@0.186.0/ (npm `three@0.186.0`, built from https://github.com/mrdoob/three.js)
- Files: `build/three.module.js`, `build/three.core.js`, `examples/jsm/controls/OrbitControls.js`, `examples/jsm/controls/PointerLockControls.js`, `examples/jsm/renderers/CSS2DRenderer.js`, `examples/jsm/environments/RoomEnvironment.js`, `examples/jsm/geometries/RoundedBoxGeometry.js`
- License: MIT (see `vendor/three/LICENSE`)

## Fonts

- Playfair Display (600, 700) and Manrope (400, 500, 600, 700)
- Source: copied unchanged from the MARQUE project's own `public/fonts/`
- License: SIL Open Font License 1.1 (Playfair Display — Claus Eggers Sørensen; Manrope — Mikhail Sharanda)
