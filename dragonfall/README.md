# Dragonfall

A standalone Three.js game. Select Vaelor, Nivara or Rhaen. The viewer lets you rotate and zoom the model, inspect its head or eye, fold its wings and trigger its breath. Use the right mouse button to pan, or use two fingers on a touchscreen. Choose Eye again to return to the full-body view. Start Ride launches a silver Porsche on a fictional route inspired by Tianmen Mountain in Hunan, China.

## Play

- The car moves forward automatically. Steer with A and D, accelerate with W, brake with S and boost with Space. Arrow keys work too.
- Drive past the final gateway. The car tumbles for about 1.6 seconds, transforms in open air and spreads its wings to pull out of the dive.
- Use W and S to climb and dive, A and D to bank, and Space to use your dragon’s breath. Let go to follow the river automatically. The flight crosses low clouds and two wooded ravines, passes through a thunderstorm, then climbs above the peaks. Turning on reduced motion in your device settings dims the lightning.
- Use Escape to pause and the speaker icon for sound. On a touchscreen use the on-screen direction pad and lightning button.
- After finishing, choose Fly again to skip the drive and crash.

## Run locally

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev` and visit http://localhost:5174/ in a WebGL 2 browser with hardware acceleration.

## Build

`npm run build` outputs a static website in `dist` and a portable page in `offline/Dragonfall.html`. The portable file contains all game assets. If a browser blocks opening downloaded HTML files, serve the offline folder locally with `python3 -m http.server 5176 --bind 127.0.0.1 --directory offline` and visit http://127.0.0.1:5176/Dragonfall.html.

## Checks

With the development server running, set CHROME_PATH to a local Chromium executable if needed. The default is /usr/bin/chromium.

- `node geometry.mjs` validates mesh indices and animated transforms across all three dragons.
- `node inspect.mjs 0` captures model, eye and breath views. Choose 1 for Nivara or 2 for Rhaen.
- `node verify.mjs` simulates four runs at different time steps and checks the free fall, flight path, storm, cloud cover, steering limits, and finish.
- `node smoke.mjs` checks the mobile menu, route, pause, resume, return, and 3D controls.
- `node timeline.mjs` records test screenshots for the drive, tumble, transformation, storm, forest and finish. Add MOBILE=1 for portrait framing. This uses an instrumented development build.
- `node test.mjs viewer` captures the viewer and head detail. Test screenshots go to /tmp.

## Art and attribution

The menu uses generated illustrations. The interactive dragons and rider are separately modeled with procedural meshes. Dragonfall is an original fantasy game. The route and physics are stylized. The car and road textures come from the existing car showcase. See public/credits.txt for the car license and modifications. The build also includes license notices for third-party libraries and fonts.
