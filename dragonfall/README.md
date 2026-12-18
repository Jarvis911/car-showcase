# Dragonfall

A standalone Three.js game. Select Vaelor, Nivara or Rhaen. The viewer lets you rotate and zoom the model, inspect its head or eye, fold its wings and trigger its breath. Use the right mouse button to pan, or use two fingers on a touchscreen. Choose Eye again to return to the full-body view. Start Ride launches a silver Porsche on a fictional route inspired by Tianmen Mountain in Hunan, China.

## Inspect the dragon

Open 3D Viewer and choose Flight to see a sequence of wingbeats, glides and banks from any angle. Head and Eye follow the moving face. Fold wings stops flight and tucks the wings. Reset restores the resting pose and camera.

Each dragon has 58 bones, including a shoulder, elbow, wrist and five three-joint fingers on each wing. Membranes share weights along the fingers. A separate nine-link tail responds to steering and pitch with a delay. The eyes have animated pupils and curved upper and lower lids.

For a close look, turn on Flight, choose Head, then toggle Breath. The chest and shoulder plates move together under load, and the jaw stretches the folds at the back of the mouth. In Eye view the dragon tracks the camera as you orbit. In the rain, the hide darkens and becomes more reflective.

Vaelor has hooked leading edges, Nivara has longer swept fingers and Rhaen has a broad fan. The articulated ribs, wingtips and wake trails follow each model’s outline. The rider wears a trimmed cape that moves with each bank.

## Photo mode

Press **P** or tap the camera in the viewer or during a ride to freeze the scene. Drag to orbit, pinch or scroll to zoom, and change the field of view with the slider. **9:16** pulls the camera back on wide screens and frames a vertical shot. **Save PNG** exports a clean 1080 × 1920 image in portrait mode or an image with a 1920-pixel long edge in screen mode. Press **P**, **Escape** or **Return** to continue.

For a sunset photo, wait for the mist to clear on the last climb and the first floating lanterns to appear. For a storm shot, watch for the suspension bridge after the first pair of waterfalls.

## Play

- The car moves forward automatically. Steer with A and D, accelerate with W, brake with S and boost with Space. Arrow keys work too.
- Drive past the final gateway. The car tumbles for about 1.6 seconds, transforms in open air and spreads its wings to pull out of the dive.
- Use W and S to climb and dive, A and D to bank, and Space to use your dragon’s breath. Let go to follow the river automatically. The flight crosses low clouds and two wooded ravines, passes through a thunderstorm, then climbs above the peaks. Turning on reduced motion in your device settings dims the lightning and ignition flash and reduces camera motion.
- Use Escape to pause and the speaker icon for sound. On a touchscreen use the on-screen direction pad and lightning button.
- After finishing, choose Fly again to skip the drive and crash.

## How flight works

The route guides the player through the gorge. Thrust peaks on the downstroke, drag rises with speed and dives trade height for speed. The roll rate responds gradually to steering. The camera follows the turn with a short delay.

During the transformation, 880 fragments connect samples on the moving chassis to vertices on the skinned dragon. The outer wing joints leave short condensation trails in humid air. Low passes disturb the surface of the river, push mist aside and sway nearby tree crowns. These are real-time visual effects with a guided flight model. The water, atmosphere and muscles use procedural approximations.

## Run locally

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev` and visit http://localhost:5174/ in a WebGL 2 browser with hardware acceleration.

## Build

`npm run build` outputs a static website in `dist` and a portable page in `offline/Dragonfall.html`. The portable file contains all game assets. If a browser blocks opening downloaded HTML files, serve the offline folder locally with `python3 -m http.server 5176 --bind 127.0.0.1 --directory offline` and visit http://127.0.0.1:5176/Dragonfall.html.

## Checks

With the development server running, set CHROME_PATH to a local Chromium executable if needed. The default is /usr/bin/chromium.

- `node photo-test.mjs` tests photo mode in the viewer and on a touch viewport, including a 1080 × 1920 PNG download. Set URL to test the standalone HTML served over HTTP.
- `node geometry.mjs` checks mesh indices, bone weights, eyelid closure, chest deformation and animated vertex positions across all three dragons.
- `node inspect.mjs 0` captures model, eye, breath and flight views. Set COUNT=6 to include a blink. Choose 1 for Nivara or 2 for Rhaen.
- `node verify.mjs` simulates four runs at different time steps and checks the free fall, flight path, storm, cloud cover, steering limits, wingtip clearance above river level and finish.
- `node smoke.mjs` checks the mobile menu, route, pause, resume, return and 3D controls with audio enabled.
- `node timeline.mjs` records test screenshots for the drive, tumble, transformation, storm, forest and finish. Add MOBILE=1 for portrait framing. This uses an instrumented development build.
- `node test.mjs viewer` captures the viewer and head detail. Test screenshots go to /tmp.

## Art and attribution

The menu uses generated illustrations. The interactive dragons and rider are separately modeled with procedural meshes. Dragonfall is an original fantasy game. The route and physics are stylized. The car and road textures come from the existing car showcase. See public/credits.txt for the car license and modifications. The build also includes license notices for third-party libraries and fonts.
