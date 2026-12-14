# 911 GT3 RS Interactive Studio

An independent browser-based 3D study of the 2023 Porsche 911 GT3 RS. The silver body, black graphics, center-lock wheels and rear three-quarter view take their cues from the supplied photo.

[Open the live studio](https://gt3-rs-studio.vercel.app/)

![Rear three-quarter view of the GT3 RS in the studio](public/studio.webp)

## Run locally

Use Node.js 22.12+ or Node.js 24. Run `npm ci`, then `npm run dev`. The local site listens on port 3000. The app needs WebGL 2.

- `npm run build` creates a static site in `dist/`. Serve this directory at the site root.
- `npm run preview` serves the production build on port 3000.
- `npm run offline` builds a portable, self-contained `911-GT3-RS.html` with all geometry, scripts, textures and fonts embedded. Open it in a modern browser.
- `npm test` exercises the running site in Chromium. Set `CHROMIUM` to a local executable or install Playwright Chromium. The default URL is http://localhost:3000/.

## Drive

Choose **Drive** or [start on the expressway](https://gt3-rs-studio.vercel.app/#drive). The drive uses the studio paint and a fictional five-lane route inspired by Brickell at sunset. Hold **W** or **↑** to launch, tap **A/D** or **←/→** to change lanes, hold to steer across multiple lanes, and brake with **S**, **↓** or **Space**. Touchscreens have steering buttons, a gas pedal and a brake.

**C** switches between chase and cockpit views. The speaker enables synthesized engine sound. **P** pauses, **R** restarts and **Esc** returns to the studio. Passing traffic adds to the overtake count. A collision ends the run and shows your distance, overtakes and close passes. The best distance stays in this browser.

The handling, automatic shifts and traffic use arcade physics. The city and traffic are generated locally. Run `node tests/drive.mjs` to test the simulation without WebGL. Run `node tests/drive-ui.mjs` with the server running to test the browser controls.

## Explore

Drag to orbit. Scroll or pinch to zoom. Shift-drag or right-drag to pan. Use the plus markers or **Explore parts** to inspect an assembly. The center camera button opens the full view selector. The left and right arrow keys cycle views. Press Escape to return. The photo button saves the current render as a PNG without interface elements.

[Front hood](https://gt3-rs-studio.vercel.app/#hood) opens the front cooling compartment. Choose **Inspect cooling → Wiring** to open the fuse box, or **Run fans** to spin the radiator fans.

[Rear deck](https://gt3-rs-studio.vercel.app/#deck) raises the wing and twin fans to reveal the installed flat-six. Select **Bay view → Run engine** to operate it in place. **View engine** opens the standalone cutaway.

[Cockpit](https://gt3-rs-studio.vercel.app/#cockpit) opens the driver's view. Drag the steering wheel to turn it, or drag elsewhere to look around. Tap the center display or choose **Screen** from either seat. **Chassis** shows the steering angle and **Steer** turns the front wheels. Choose **Engine data → Gauges** or tap the instrument cluster to center the wheel and see all five dials. **Rev** sweeps the tachometer and lights the shift indicators. **Cockpit** returns to your seat. The readings, steering ratio and display graphics are illustrative.

Select **Controls** to inspect the steering wheel. Tap a dial or use its toolbar button to cycle drive mode, damping (PASM), torque vectoring (PTV) or stability control (ESC). The settings update the displays. They do not simulate handling. Tap the clock on the dash or choose **Screen → Chrono** to start, pause, time a lap or reset the stopwatch.

Separate any wheel and tire, examine the brakes, operate the doors and glass, adjust the rear wing, or enter the cockpit. [Open the flat-six](https://gt3-rs-studio.vercel.app/#engine) and select **Run engine** to see the intake butterfly open and the accessory drive turn. Choose **Cutaway** for a view of the crank, six pistons, four cams and 24 spring-loaded valves. Choose **Timing** in the cutaway to see the 1–6–2–4–3–5 firing order. Select a cylinder to jump to its firing point. Drag the crank slider to scrub the 720° cycle, or use the arrow keys for single degrees. The animation runs slowly for inspection. The cam profiles and timing are illustrative.

## Source guide

The Three.js scene and environment are in `src/studio.js`. The body, wheels and movable parts are in `src/car.js` and `src/mechanics.js`. The cockpit displays, stopwatch and material patterns are in `src/cockpit.js`, `src/chrono.js` and `src/finishes.js`. The animated flat-six assembly is in `src/engine.js` and `src/engine/`. The checked-in `shading.ao` stores one byte per vertex and is bundled into the viewer. After changing engine geometry, run `python scripts/bake-engine.py` with NumPy and embreex installed to recalculate the occlusion, then `node tests/engine.mjs` to check the vertex count and a full four-stroke cycle. The model and lighting assets live in `public/`.

Both compartments are modeled in `src/bays/`. Run `python scripts/bake-engine.py --bays` to rebuild their shading after geometry changes, then `node tests/bays.mjs` to verify the assemblies. The lifting deck and service access are illustrative.

The optional [Reel production scripts](reel/README.md) use the same assemblies to create the vertical demos. They have their own dependencies and are separate from the website build.

## Asset and accuracy

The base mesh is adapted from [Porsche GT3 RS by Black Snow](https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [credits and third-party licenses](public/credits.txt). Keep the attribution with copies.

The visible internals are illustrative reconstructions using modeled cables, mechanical assemblies, and a separate flat-six cutaway. Dimensions, materials, wiring routes and part movement are approximate. This is an independent interactive model with no manufacturer affiliation.
