# 911 GT3 RS Studio · World Tour

[Open the studio](https://gt3-rs-studio.vercel.app/) · [Start filming in Miami](https://gt3-rs-studio.vercel.app/#film/miami) · [Drive](https://gt3-rs-studio.vercel.app/#drive)

Use the make at the top left to switch between five interactive cars. The Porsche also opens Drive, Film and the Noob vs Pro comparison. Drive and Film retain their four touring cars and four 576-metre loops.

## Dustwake

[Open Red Mesa](https://gt3-rs-studio.vercel.app/canyon/) • [Play the narrated breakdown](https://gt3-rs-studio.vercel.app/canyon/?reel&sound) • [Drive the sprint](https://gt3-rs-studio.vercel.app/canyon/?mode=race) • [Offline ZIP](https://gt3-rs-studio.vercel.app/canyon/Dustwake.zip)

Open the make picker in the garage and choose **Red Mesa Sprint**. The canyon is a separate Vite entry with its own WebGL 2 renderer. Drive the garage’s GT Silver Metallic Porsche 911 GT3 RS through 2.35 km of sandstone, three jumps and a flooded basin. Five rivals share the course.

Both routes load `public/rs.glb` and the same side stripe. Red Mesa batches the meshes into a sprung chassis, glazing and four wheel assemblies with independently rotating discs and fixed calipers. Canyon reflections come from a two-sided atlas of the actual cliffs. The live sound and video export share the garage’s flat-six sample bank and a simulated seven-speed transmission. The export panel includes the attribution for [Black Snow’s model](https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- **Race** starts with auto throttle. Steer with A and D or the arrow keys. W accelerates, S brakes and Space engages nitro. Release nitro to recharge. Touch controls support steering and boost together.
- **Breakdown** replays the same 48-second chase with 17 timed cues. Scrub the timeline or step between effects. M toggles sound, N toggles English device speech, H hides controls, P pauses, R restarts and Escape returns to the preview. Tap the picture to bring hidden controls back.
- **Export Reel** opens from the filmstrip button. Choose a 48-second breakdown, the full race without graphics or the eight-second nitro run. Exports use WebCodecs at 30 fps and 720 × 1280 or 1080 × 1920. The browser picks MP4 or WebM according to available codecs. Keep the tab open while it renders. Voice uploads stay on device. Browser speech plays live only. Use the [narration cues](https://gt3-rs-studio.vercel.app/canyon/Voiceover.srt) to record a separate track for export.

For a clean pass, use [the full scene](https://gt3-rs-studio.vercel.app/canyon/?clean) or [the breakdown with just titles and telemetry](https://gt3-rs-studio.vercel.app/canyon/?reel). Append `&still&t=24` for a paused water crossing or `&quality=high` to disable adaptive resolution and raise the pixel budget. Devices that prefer reduced motion start paused by default.

`npm run build` includes the normal site, the SRT and a ZIP containing a standalone HTML build with textures and engine sound. Run `npm run test:canyon` with Playwright Chromium installed for clearance, physics, interaction and video checks. The other four maps and the garage's separate offline script are unchanged.

## Garage

| Model | Engine | Close-up |
| --- | --- | --- |
| [Ferrari LaFerrari](https://gt3-rs-studio.vercel.app/?car=laferrari) | 6.3 L V12 | [Open the clamshell](https://gt3-rs-studio.vercel.app/?car=laferrari#bay) |
| [Lamborghini Centenario](https://gt3-rs-studio.vercel.app/?car=centenario) | 6.5 L V12 | [Raise the doors](https://gt3-rs-studio.vercel.app/?car=centenario#open) |
| [McLaren P1](https://gt3-rs-studio.vercel.app/?car=p1) | 3.8 L twin-turbo V8 | [Sit behind the wheel](https://gt3-rs-studio.vercel.app/?car=p1#cockpit) |
| [Toyota Supra Mk IV](https://gt3-rs-studio.vercel.app/?car=supra) | 3.0 L twin-turbo inline-six | [Inspect the 2JZ-GTE](https://gt3-rs-studio.vercel.app/?car=supra#engine) |

Select a panel or use **Inspect**. Choose **Engine stand**, then **Remove covers** and **Cutaway**. Press **Run** or drag the crank through two revolutions. Choose any wheel and press **Separate tire** to inspect the brake, rim and tire. Drag to orbit, pinch or scroll to zoom and press **H** for a clean frame. The camera saves a PNG.

The garage loads a single vehicle at a time. `src/garage/assemblies.json` records alternating exclusive triangle ends and part IDs in mesh traversal order. The entries match the GLBs under `public/tour`. Reordering geometry or changing mesh compression can invalidate those assignments. IDs 1–7 cover doors, lids, steering and glazing. IDs 10–21 cover tires, rims and brake assemblies in front-left, front-right, rear-left, rear-right order. ID 22 selects interior trim and 99 omits replaced geometry. The mechanical assemblies and motion are illustrative. See [the model credits](public/credits.txt) for authors and licenses.

### Engine inspection

On the [GT3 RS](https://gt3-rs-studio.vercel.app/#engine), choose **Fuel system** for the pumps, rails, lines and looms. **Cutaway → Spark plug** clears the cam gear for an unobstructed view of the electrodes. On the other four stands, use **Full engine** to select a component. With the engine paused, selecting **Spark plug** moves the crank to the selected cylinder’s compression TDC. **Run** animates the cycle at inspection speed.

| Engine | Configuration | Bore × stroke (mm) | Layout reference |
| --- | --- | --- | --- |
| GT3 RS | flat-six | 102 × 81.5 | 4.0 L boxer |
| [LaFerrari](https://gt3-rs-studio.vercel.app/?car=laferrari#engine) | 65° V12 | 94 × 75.2 | [F140](https://en.wikipedia.org/wiki/Ferrari_F140_engine) |
| [Centenario](https://gt3-rs-studio.vercel.app/?car=centenario#engine) | 60° V12 | 95 × 76.4 | [L539](https://en.wikipedia.org/wiki/Lamborghini_V12) |
| [P1](https://gt3-rs-studio.vercel.app/?car=p1#engine) | 90° flat-plane V8 | 93 × 69.9 | [M838T family](https://en.wikipedia.org/wiki/McLaren_M838T_engine) |
| [Supra](https://gt3-rs-studio.vercel.app/?car=supra#engine) | inline-six | 86 × 86 | [2JZ](https://en.wikipedia.org/wiki/Toyota_JZ_engine) |

### Workshop

Choose **Workshop** on an engine stand or open the [GT3 RS](https://gt3-rs-studio.vercel.app/#engine/workshop), [Supra](https://gt3-rs-studio.vercel.app/?car=supra#engine/workshop), [P1](https://gt3-rs-studio.vercel.app/?car=p1#engine/workshop), [LaFerrari](https://gt3-rs-studio.vercel.app/?car=laferrari#engine/workshop) or [Centenario](https://gt3-rs-studio.vercel.app/?car=centenario#engine/workshop) directly.

- **Assembly** separates groups along their modeled axes. Tap an assembly or select it from the list, then isolate, remove or refit it. Closing the workshop discards the teardown.
- **Fasteners** lets you extract a selected bolt, inspect its thread and washer, and locate the mounting point on the isolated parent assembly. The model contains 398 selectable bolts on the Porsche, 229 on the Toyota, 301 on the McLaren, 329 on the Ferrari and 330 on the Lamborghini.
- **Wiring** includes a separate ignition coil, spark plug, terminals, seals and 19-strand conductors. **Pin detail** frames the connector. Select **Wire 1** and isolate it to inspect the copper. Pin counts, colors and routing are illustrative.
- **Four-stroke** shows one cylinder upright for every engine. Scrub the crank from 0 to 720 degrees or jump to a stroke. The colored flow paths, combustion, fastener dimensions and disassembly sequence are visual approximations.

Replace `#engine/workshop` with `#engine/dyno`, `#engine/bolts`, `#engine/wiring` or `#engine/cycle` for direct access. Use `node tests/workshop.mjs` for geometry, motion and reassembly checks. Run `node tests/workshop-ui.mjs` against the dev server, or `OFFLINE=1 node tests/workshop-ui.mjs` after building the offline HTML.

#### Running the engines

Choose [Dyno](https://gt3-rs-studio.vercel.app/#engine/dyno) and press **Start engine**. Drag the throttle to hold a speed, hold Space to rev, or run a **Sweep**. **Cutaway** exposes the running gear and **Slow motion** makes the motion easier to follow without changing the pitch. **Vibration** starts off for browsers that request reduced motion. The engine shuts down when you hide the page or leave the dyno. Returning to Assembly preserves the parts you removed.

Each motor has its own idle, redline, starter, throttle response, mounting motion and accessory drive. The mixer blends generated engine effects with live firing pulses, induction, turbo spool where applicable and short stereo reflections. The audio assets in `public/tour/stand-*.wav` are already processed. The optional preparation script requires NumPy, SciPy and the original source takes. The sounds and motion are interpretations. These are not field recordings, hardware measurements, torque curves or belt service diagrams.

Run `node tests/dyno.mjs` to check speed ratios, rev limits, boost and motion. With the development server running, `node tests/stand-audio.mjs` renders each engine in Chromium and checks the peak and half-second RMS levels.

#### Lighting and photography

Use the sun icon to switch between **Studio**, **Low key** and **Warm**. The workshop reflects [Studio Small 09 by Sergej Majboroda](https://polyhaven.com/a/studio_small_09) from Poly Haven (CC0). The floor shadow is projected from the underside of the assembled engine. Separation and isolation remove that floor reference.

- Click **55 mm** to cycle through 85, 35 and 55 mm. The camera moves to hold the subject scale as perspective changes.
- Enable the aperture icon and tap a point on the model to set focus. Orbit to see the depth of field change. Turn off the aperture to resume part selection. **Fit view** resets the camera and focus point.
- Press **H** or the corner icon to hide the controls. Drag to orbit. Tap once or press **H** to restore the controls. The camera button downloads a clean PNG with a 2,560-pixel long edge.
- Choose **Fasteners → Head detail** to inspect a die impression. In **Wiring**, isolate the terminal retainer or ignition coil. In **Four-stroke**, press **Chamber** and scrub through the end of compression. A representative Wiebe curve drives the flame front. Intake and exhaust paths follow the valve events and port geometry.

The visual markings, wire identifiers and bolt grades are illustrative. The combustion view illustrates the process in a sectioned cylinder. It does not predict physical temperatures, flow rates or pressure.

**Other inspection views**

- [GT3 RS individual throttles](https://gt3-rs-studio.vercel.app/#engine/intake) removes the upper manifold. Drag the throttle slider, or start the engine and orbit to the other bank.
- [GT3 RS chain drive](https://gt3-rs-studio.vercel.app/#engine/chain) exposes the chain runs. Scrub the crank angle to examine the two-to-one drive ratio.
- [Supra belt](https://gt3-rs-studio.vercel.app/?car=supra#engine/timing), [P1 chains](https://gt3-rs-studio.vercel.app/?car=p1#engine/timing), [Centenario chains](https://gt3-rs-studio.vercel.app/?car=centenario#engine/timing) and [LaFerrari chains](https://gt3-rs-studio.vercel.app/?car=laferrari#engine/timing) use instanced links on tangent paths. The number of links and pulley sizes are chosen to fit the model.
- [Supra engine bay](https://gt3-rs-studio.vercel.app/?car=supra#bay) shows vehicle-mounted hardware. The battery, strut towers, cooling hardware and air box stay in the car when you select **Inspect engine**.

Photo references for this pass include [1995 Toyota Supra](https://commons.wikimedia.org/wiki/File:1995_Toyota_Supra_(83295).jpg), [Mk4 Supra engine bay](https://commons.wikimedia.org/wiki/File:MK4_supra_engine_bay.JPG), [Ferrari LaFerrari](https://www.ferrari.com/en-EN/auto/laferrari) and [Aventador V12](https://commons.wikimedia.org/wiki/File:Lamborghini_Aventador_Engine.JPG). Engine-family references guide shapes and routing. The photos are not bundled with the studio.

The crank and rods use slider-crank geometry. Stroke dimensions drive actual piston travel. Pin spacing, rod lengths, cam profiles, ignition timing, turbo speeds, accessories and plumbing are approximations for visualization. Several assemblies share components. Spark visibility is extended for inspection. The models are unsuitable for servicing or manufacturing.

Run `node tests/engine.mjs`, `node tests/cam-drive.mjs` and `node tests/powertrains.mjs` for motion and shading checks. After changing a garage engine mesh, run `python scripts/bake-engine.py --garage supra` with the appropriate ID (`supra`, `centenario`, `laferrari`, or `p1`). This needs NumPy and embreex.

Run `node tests/garage.mjs` against the local Vite server, or point `URL` at a served build.

![Silver 911 GT3 RS on a palm-lined boulevard in Miami at sunset](public/miami.webp)

## Noob vs Pro

Open [the beginner build](https://gt3-rs-studio.vercel.app/#noob), [the split comparison](https://gt3-rs-studio.vercel.app/#compare) or [the detailed GT3 RS](https://gt3-rs-studio.vercel.app/#pro). In the garage, **Noob vs Pro** opens a draggable divider. Drag the car to orbit both versions or select a camera below. The paint, lights, camera and part positions match across builds. Try [the open rear deck](https://gt3-rs-studio.vercel.app/#compare/deck) or [the cockpit](https://gt3-rs-studio.vercel.app/#compare/cockpit).

Press **B** for a matched cut between builds. Press **H** to hide the interface for recording and again to restore it. The photo button saves either car or the current split as a clean PNG. Close the comparison with **×** to return to the main studio.

The beginner model is a separate collection of simple shapes, handmade graphics and a toy motor. The detailed mechanical cutaways and instrument readouts belong to the Pro build. Drive and Film continue to use the detailed GT3 RS. Run `node tests/compare.mjs` with the Vite server running to check the comparison controls.

## Film a Reel

1. Open **Film**. Choose a location at the top and a car at the bottom. These links open the featured pairings.
2. Choose **Director’s cut** for a five-shot loop, or hold one camera for the full 15 seconds. Choose **9:16** to see the exact composition of the export. The preview follows the screen until you enable this option.
3. Select **Export**. Keep the full film, isolate the current shot in Director’s cut, enter a custom time range, or select **World Tour · 30 s** to combine all four featured pairings in 16 shots. Choose the built-in music or silent footage for editing.
4. Select **Render video** and keep the tab open. Review the result, save it or share it on supported devices, then use **Copy credit** or **Copy credits** for the post. **View last render** reopens the last completed file in this tab, even after a cancelled render. Save it before reloading or closing the page.

| Location | Featured car | On camera |
| --- | --- | --- |
| [Miami · Ocean Drive](https://gt3-rs-studio.vercel.app/#film/miami/porsche) | Porsche 911 GT3 RS | Orange light through palms, pastel hotels, a turning observation wheel, marina and moving train |
| [Cyberpunk · Neon Harbor](https://gt3-rs-studio.vercel.app/#film/cyberpunk/centenario) | Lamborghini Centenario | Rain, reflected signs, airborne taxis, a swimming holographic whale and a light tunnel |
| [China · Li River](https://gt3-rs-studio.vercel.app/#film/china/laferrari) | Ferrari LaFerrari | Moonlit karst hills, floating lanterns, pagodas, junks and a stone arch bridge |
| [Japan · Fuji Five Lakes](https://gt3-rs-studio.vercel.app/#film/japan/supra) | Toyota Supra Mk IV | Morning light on Fuji, lakeside torii, a passing train and drifting cherry petals |

These are imagined roads. Each route has its own bends, architecture, light and atmosphere. Vehicles, road surfaces, roadside scenery, weather and camera moves are rendered in 3D. Distant scenery uses illustrated panoramic backdrops. The GT3 RS carries its studio paint into both modes. The other three cars have fixed finishes.

**Cameras** include Chase, Tracking, Front, Crane, Wheel cam and the Porsche cockpit. The wheel shot deliberately crops into the car. Scrub the timeline to compose a photo and choose **Save current frame** for a portrait PNG. The interface is excluded from every saved frame.

| Film control | Keyboard |
| --- | --- |
| Play or pause | Space |
| Step 1/30 second | Left / right |
| Step one second | Shift + left / right |
| Toggle vertical preview | F |
| Hide or reveal controls | H, or tap the clean preview to reveal |
| Toggle music | M |
| Close a panel or leave Film | Escape |

Video is rendered locally at 1080 × 1920 or 720 × 1280, at 30 or 60 fps. Export uses explicit frame timestamps, so a slow preview does not drop output frames. WebCodecs availability depends on the device, browser, security context and codecs. HTTPS or localhost is recommended. The encoder prefers H.264 MP4 with AAC, then WebM where supported. A browser without an encoder can still save PNGs. Try 720p at 30 fps on devices with less memory. The World Tour mix adds original engine sounds to the 96 BPM instrumental. The single-location score is instrumental only. Playback begins paused when the browser requests reduced motion.

## Drive

Use the flag in Film to drive that combination with traffic, or open **Drive** in the studio to begin in Miami. The clapperboard in Drive returns to Film. Links use `#film/<location>/<car>` or `#drive/<location>/<car>`, for example [a Supra in China](https://gt3-rs-studio.vercel.app/#drive/china/supra).

| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate | Hold **W** or **↑** | Hold **Gas** |
| Steer | **A/D** or **←/→** | Left and right arrows |
| Brake | **S**, **↓** or **Space** | Hold **Brake** |
| Switch camera | **C** | Camera |
| Pause or resume | **P** | Pause, then **Resume** |
| Start over | **R** | Pause, then **Restart** |
| Return to the studio | **Esc** | Back arrow |

Tap to move one lane or hold to cross several. The gearbox shifts automatically. Use the speaker for synthesized engine sounds, gear changes, wind and passing traffic. The Porsche switches to a live cockpit with a rear-view mirror on wide screens. The other three cars switch to a hood camera. Handling and traffic use arcade physics. Rendering resolution adapts to frame times.

Earn one point per metre and 25 per overtake. Close passes add a speed bonus. Make another within 3.5 seconds to build a multiplier up to **5×**. A collision ends the run. Best score and distance are saved in this browser when storage is available.

## Explore

Drag to orbit. Scroll or pinch to zoom. Shift-drag or right-drag to pan. Use the plus markers or **Explore parts** to inspect an assembly. The center camera button opens the full view selector. The left and right arrow keys cycle views. Press Escape to return. The photo button saves the current render as a PNG without interface elements.

[Front hood](https://gt3-rs-studio.vercel.app/#hood) opens the front cooling compartment. Choose **Inspect cooling → Wiring** to open the fuse box, or **Run fans** to spin the radiator fans.

[Rear deck](https://gt3-rs-studio.vercel.app/#deck) raises the wing and twin fans to reveal the installed flat-six. Select **Bay view → Run engine** to operate it in place. **View engine** opens the standalone cutaway.

[Cockpit](https://gt3-rs-studio.vercel.app/#cockpit) opens the driver's view. Drag the steering wheel to turn it, or drag elsewhere to look around. Tap the center display or choose **Screen** from either seat. **Chassis** shows the steering angle and **Steer** turns the front wheels. Choose **Engine data → Gauges** or tap the instrument cluster to center the wheel and see all five dials. **Rev** sweeps the tachometer and lights the shift indicators. **Cockpit** returns to your seat. The readings, steering ratio and display graphics are illustrative.

Select **Controls** to inspect the steering wheel. Tap a dial or use its toolbar button to cycle drive mode, damping (PASM), torque vectoring (PTV) or stability control (ESC). The settings update the displays. They do not simulate handling. Tap the clock on the dash or choose **Screen → Chrono** to start, pause, time a lap or reset the stopwatch.

Separate any wheel and tire, examine the brakes, operate the doors and glass, adjust the rear wing, or enter the cockpit. [Open the flat-six](https://gt3-rs-studio.vercel.app/#engine) and select **Run engine** to see the intake butterfly open and the accessory drive turn. Choose **Cutaway** for a view of the crank, six pistons, four cams and 24 spring-loaded valves. Choose **Timing** in the cutaway to see the 1–6–2–4–3–5 firing order. Select a cylinder to jump to its firing point. Drag the crank slider to scrub the 720° cycle, or use the arrow keys for single degrees. The animation runs slowly for inspection. The cam profiles and timing are illustrative.

## Build and test

Use Node.js 22.12+ or 24 and a browser with WebGL 2. Run `npm ci` then `npm run dev`. The local site listens on port 3000.

- `npm run build` creates a static site in `dist/`. Serve it at the site root. `npm run preview` serves this directory on port 3000.
- `npm run offline` embeds the site, models, code, textures, audio, fonts and credits into `911-GT3-RS.html`. Open it locally. Run `npm run build` again before deploying, since both commands use `dist/`.
- Install Playwright Chromium or set `CHROMIUM` to a local executable. Run `npm test`, `npm run test:drive` and `npm run test:tour` against the running site. Set `URL` to override `http://localhost:3000/`.
- `CHECK_ALL=1 TOUR_MEDIA_DIR=/tmp/tour-check npm run test:tour` checks all 16 combinations and saves browser screenshots, a PNG and a short video where encoding is supported. `SKIP_DOWNLOADS=1` skips captures. Tests use software rendering and can take several minutes.
- After building, `TOUR_MEDIA_DIR=/tmp/tour-video HD=1 npm run test:export` exercises a mid-render cancellation and a full 900-frame export, checks its streams and decodes every frame. This is a long test requiring FFmpeg and FFprobe. Leave off `HD=1` for 720p.
- `npm run test:recovery` exercises a failed car download, retry, a browser without video encoding and recovery of the last saved file after a graphics reset.
- After the offline build run `node tests/offline.mjs` and `OFFLINE=1 node tests/tour.mjs` for network-disconnected checks.

## Render an editing master

The optional renderer uses Playwright and the same Three.js scene with exact camera timing. It stores numbered PNGs and resumes when run again with the same settings. Use a fresh folder if you change the scene or camera. The following commands require FFmpeg, FFprobe and several gigabytes of free space. For systems without a GPU, set `SOFTWARE_GL=1`. The full render can take hours.

```sh
export FPS=60 FINAL_WIDTH=1080
npm run capture -- miami porsche frames/miami auto 0 900 1440
npm run capture -- miami porsche frames/miami-wheel wheel 87 76 1440
npm run capture -- cyberpunk centenario frames/cyberpunk auto 0 900 1440
npm run capture -- china laferrari frames/china auto 0 900 1440
npm run capture -- japan supra frames/japan auto 0 900 1440
npm run master -- frames finished
```

The renderer downsamples from 1440 × 2560 in RGB. The final pass encodes BT.709 H.264. The four silent clips are 15 seconds at 60 fps. The World Tour is 30 seconds at 30 fps with stereo audio. To compile a single output, append `miami`, `cyberpunk`, `china`, `japan`, `wheel` or `tour` to the last command. The editor and browser share `src/tour/world-cut.js`.

To regenerate audio, install NumPy and SciPy and run `python scripts/afterglow.py` for the 15-second score. Run `python scripts/motors.py music --install` to generate the 30-second music, engine and mix stems and refresh the site's tour soundtrack. Use `SCORE_WAV=music/tour.wav npm run master -- frames finished tour` to encode directly from the stereo master.

Run `npm run edit -- finished music GT3-World-Tour` after generating the films and stems to assemble an optional editing folder. It includes the four clips, the extra Miami wheel shot, the 16-cut timeline as FCPXML 1.10 and CSV, the finished Reel, credit text and separate music and effects WAVs. Keep the Media subfolder alongside the XML. Use the editor’s relink command if needed.

## Source guide

`src/tour/stage.js` connects the camera, road, lighting, vehicles and shared WebGL renderer. The four location modules and `world.js` build and animate each block. `timeline.js` directs the camera, `film.js` runs the transport and `export.js` and `encoder.js` generate clean media files. `src/drive/` contains the simulation, traffic, dashboard, post-processing and audio.

The Three.js scene and environment are in `src/studio.js`. The body, wheels and movable parts are in `src/car.js` and `src/mechanics.js`. The cockpit displays, stopwatch and material patterns are in `src/cockpit.js`, `src/chrono.js` and `src/finishes.js`. The animated flat-six assembly is in `src/engine.js` and `src/engine/`. The checked-in `shading.ao` stores one byte per vertex and is bundled into the viewer. After changing engine geometry, run `python scripts/bake-engine.py` with NumPy and embreex installed to recalculate the occlusion, then `node tests/engine.mjs` to check the vertex count and a full four-stroke cycle. The model and lighting assets live in `public/`.

Both compartments are modeled in `src/bays/`. Run `python scripts/bake-engine.py --bays` to rebuild their shading after geometry changes, then `node tests/bays.mjs` to verify the assemblies. The lifting deck and service access are illustrative.

The optional [Reel production scripts](reel/README.md) use the same assemblies to create the vertical demos. They have their own dependencies and are separate from the website build.

## Credits and accuracy

All four base models use Creative Commons Attribution 4.0. Credits for Black Snow, SDC PERFORMANCE and Ddiaz Design, links to the source models and the changes made to each are in [credits and third-party licenses](public/credits.txt). Keep the relevant attribution with posted images, videos and copies.

The studio mesh is adapted from [Porsche GT3 RS by Black Snow](https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The visible internals are illustrative reconstructions using modeled cables, mechanical assemblies, and a separate flat-six cutaway. Dimensions, materials, wiring routes and part movement are approximate. This is an independent interactive model with no manufacturer affiliation.
