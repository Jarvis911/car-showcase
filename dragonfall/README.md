# Dragonfall

A standalone Three.js game. Select Vaelor, Nivara or Rhaen. The viewer lets you rotate and zoom the model, inspect its head or eye, fold its wings and trigger its breath. Use the right mouse button to pan, or use two fingers on a touchscreen. Choose Eye again to return to the full-body view. Start Ride launches a silver Porsche on a fictional route inspired by Tianmen Mountain in Hunan, China.

## Replay the transformation

Open [Replay ignition](https://dragonfall-tianmen.vercel.app/?ignition) to start at the final drift. Tire smoke and rubber follow the rear wheels. The chassis glows and splits along its seams as the Porsche rolls over the cliff. Fourteen assemblies, including the wheels, rear wing, roof and doors, detach in sequence and follow the unfolding wings. The game slows briefly at the reveal unless reduced motion is enabled. Turn on sound to hear the metal tear, roar and first downstroke. Press **T** for quarter speed or **P** to freeze and orbit the moment.

At [the last gate](https://dragonfall-tianmen.vercel.app/?gate), hold **Space** or the breath button as you approach the golden seal. The stream tracks the jaw and breaks 72 sections of the seal away from the center. Without input the seal opens later to allow hands-free flight. Pause or finish a run to jump to any of the four highlights.

## Inspect the dragon

Open 3D Viewer and choose Flight to see a sequence of wingbeats, glides and banks from any angle. Head and Eye follow the moving face. Fold wings stops flight and tucks the wings. Reset restores the resting pose and camera.

Each dragon has 58 bones, including a shoulder, elbow, wrist and five three-joint fingers on each wing. Membranes share weights along the fingers. A separate nine-link tail responds to steering and pitch with a delay. The eyes have animated pupils and curved upper and lower lids.

For a close look, turn on Flight, choose Head, then toggle Breath. The chest and shoulder plates move together under load, and the jaw stretches the folds at the back of the mouth. In Eye view the dragon tracks the camera as you orbit. In the rain, the hide darkens and becomes more reflective.

Vaelor has hooked leading edges, Nivara has longer swept fingers and Rhaen has a broad fan. The articulated ribs, wingtips and wake trails follow each model’s outline. The rider wears a trimmed cape that moves with each bank.

## Skim the river

Open [Fly the river](https://dragonfall-tianmen.vercel.app/?river) or choose **Fly the river** from the pause menu. Red-crowned cranes rise at the first bend. Release the controls to level out above the water. Hold **S** or the down arrow to extend the skim. Pull up with **W**, bank toward the shore or roll to break away.

Hold **Space** or touch the breath button during the glide. Vaelor sends steam up from the surface, Nivara leaves a trail of cracked frost and Rhaen charges the ripples. Look for another low pass at the second lightning crossing. Press **T** to watch at quarter speed.

## Photo mode

Press **P** or tap the camera in the viewer or during a ride to freeze the scene. Drag to orbit, pinch or scroll to zoom, and change the field of view with the slider. **9:16** pulls the camera back on wide screens and frames a vertical shot. **Save PNG** exports a clean 1080 × 1920 image in portrait mode or an image with a 1920-pixel long edge in screen mode. Press **P**, **Escape** or **Return** to continue.

Open [Fly the storm](https://dragonfall-tianmen.vercel.app/?storm) or choose **Fly the storm** from the pause menu to start a few seconds before the first close strike. The same crossings happen on a full ride. Watch for the first fork as you climb out of the pines and another beside the falls on the low river pass. Try a barrel roll as the sky lights up. The electrical arcs follow the wingtips, and the glow lingers in the wake. Reduced motion dims the strike and disables the wing arcs and charged trails.

For a sunset photo, wait for the mist to clear on the last climb and the first floating lanterns to appear. For a storm shot, watch for the suspension bridge after the first pair of waterfalls.

## Play

- The car moves forward automatically. Steer with A and D, accelerate with W, brake with S and boost with Space. Arrow keys work too.
- Drive past the final gateway. The car tumbles for about 1.6 seconds, transforms in open air and spreads its wings to pull out of the dive.
- Use W and S to climb and dive, A and D to bank, and Space to use your dragon’s breath. Let go to follow the river automatically. The flight crosses low clouds and two wooded ravines, passes through a thunderstorm, then climbs above the peaks. Turning on reduced motion in your device settings dims the lightning and ignition flash and reduces camera motion.
- Tap **Q** to roll left or **E** to roll right in flight. Touchscreens have two curved arrow buttons. The dragon tucks its wings as it turns and spreads them to brake. Near a wall or the upper flight limit, the roll tightens automatically.
- Press **T** or tap the timer to switch between normal and quarter speed. This works in the viewer and throughout the ride. Use **H** to hide the ride interface. Press **H** again or click the scene to bring it back. You can still use the keyboard while the interface is hidden.
- Use Escape to pause and the speaker icon for sound. On a touchscreen use the on-screen direction pad and lightning button.
- After finishing, choose Fly again to skip the drive and crash.

## How flight works

The route guides the player through the gorge. Thrust peaks on the downstroke, drag rises with speed and dives trade height for speed. The roll rate responds gradually to steering. The camera follows the turn with a short delay.

The neck aims into the next bend before the body banks, and the outer fingers sweep back on each recovery stroke. A close strike briefly loads the nearer wing, closes the eyelids and makes the rider duck. Reduced motion disables that response.

The two wrists carry independent spring loads. In a bank the outside wing bears more weight, and the shoulder plates shift with the muscles below them. Airflow flexes the finger joints, camber changes with each stroke, and the throat expands with breath. A filtered map of the mountain sky lights the car and dragon. During the storm, the direction of each lightning flash follows the strike. The river approximates a broken reflection from four points on the moving skeleton.

During the transformation, the chassis heats and cracks. A wave of light sweeps out to the wingtips as 880 fragments connect samples on the moving chassis to vertices on the skinned dragon. The outer wing joints leave short condensation trails in humid air. Low passes disturb the surface of the river, push mist aside and sway nearby tree crowns. These are real-time visual effects with a guided flight model. The water, atmosphere and muscles use procedural approximations.

## Rendering

The river combines broad surface waves with finer moving ripples, reflected light and a pressure wake. Each waterfall accelerates over ledges, breaks into threads and fades into spray. The ground and cliffs use different color and normal maps.

On hardware supporting renderable half floats, a quarter-resolution pass estimates sunset light through gaps in the terrain. A full-resolution pass applies contact shading, highlight compression and diffuse glow. The same passes apply to ride photos. Other devices use the direct WebGL renderer. The dragon viewer keeps its separate studio lights.

Technical references include [GPU Gems on water](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) and [GPU Gems 3 on light scattering](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process).

## Run locally

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev` and visit http://localhost:5174/ in a WebGL 2 browser with hardware acceleration.

## Build

`npm run build` outputs a static website in `dist` and a portable page in `offline/Dragonfall.html`. The portable file contains all game assets. If a browser blocks opening downloaded HTML files, serve the offline folder locally with `python3 -m http.server 5176 --bind 127.0.0.1 --directory offline` and visit http://127.0.0.1:5176/Dragonfall.html.

## Checks

With the development server running, set CHROME_PATH to a local Chromium executable if needed. The default is /usr/bin/chromium.

- `node photo-test.mjs` tests photo mode in the viewer and on a touch viewport, including a 1080 × 1920 PNG download. Set URL to test the standalone HTML served over HTTP.
- `node geometry.mjs` checks mesh indices, bone weights, eyelid closure, chest deformation and animated vertex positions across all three dragons.
- `node inspect.mjs 0` captures model, eye, breath and flight views. Set COUNT=6 to include a blink. Choose 1 for Nivara or 2 for Rhaen.
- `node verify.mjs` simulates nine runs including river and storm shortcuts and repeated barrel rolls at different time steps and checks the free fall, flight path, storm, cloud cover, steering limits, both world-locked lightning strikes, wing arc alignment, wingtip clearance above river level, panel separation and reset, gate timing, finish and both new replay shortcuts.
- `node river-test.mjs` checks river skims, element reactions and clearance across dragon variants.
- `node smoke.mjs` checks the mobile menu, route, pause, resume, return and 3D controls with audio enabled.
- `node timeline.mjs` records test screenshots for the drive, tumble, transformation, storm, forest and finish. Add MOBILE=1 for portrait framing. Set STUNTS=1 to check the speed toggle, clean view and barrel rolls. This uses an instrumented development build.
- `node test.mjs viewer` captures the viewer and head detail. Test screenshots go to /tmp.

## Art and attribution

The menu uses generated illustrations. The interactive dragons and rider are separately modeled with procedural meshes. Dragonfall is an original fantasy game. The route and physics are stylized. The car and road textures come from the existing car showcase. Poly Haven provides the CC0 rock and moss textures. See public/credits.txt for texture authors, the car license and modifications. The build also includes license notices for third-party libraries and fonts.
