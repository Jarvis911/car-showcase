# Rendering the GT3 RS Reels

These optional Linux production scripts animate the Three.js assemblies from the website. They render a staged demonstration with a choreographed pointer, camera and original synthesized music. The website itself runs independently.

## Setup

Install Node.js 22.12+ or 24, Chromium at `/usr/bin/chromium`, Python 3 with NumPy and SciPy, FFmpeg with libx264, ImageMagick with `convert`, curl, Bash and g++ with OpenMP. Use an isolated Linux environment with at least 12 GB free for intermediate frames. The renderers share fixed paths under `/tmp` and overwrite their outputs. Set `FORCE=1` to refresh cached captures.

Run these commands from the project root and keep the server running.

```sh
npm ci
npm ci --prefix reel
npm run dev -- --port 5173
```

Use a second shell at the project root for each section below. Run the sections in order. Video exports are excluded from Git.

## First laptop demo and audio

```sh
mkdir -p /tmp/shots
node reel/shoot.mjs
cd reel
node hud.mjs
convert ../generated_images/exec-bcea*.png -depth 8 rgba:laptop.raw
g++ -Ofast -std=c++17 -march=native camera.cpp -o camera
bash render.sh
python3 mix.py
bash export.sh
```

The two versions in `GT3-RS-Reel` include a scored mix and a mechanical effects mix. The first laptop background was AI-generated.

## Dark studio and After Hours

```sh
node reel/night.mjs
cd reel
bash publish.sh
cd after-hours
mkdir -p /tmp/cinema
node decor.mjs
node monitor.mjs
bash film.sh
python3 ../mix.py
python3 phonk.py
bash master.sh
```

The dark portrait edit uses the first mixes. After Hours builds a separate procedural laptop scene in `studio.cpp`. The later edits use the screen frames produced by `monitor.mjs`.

## Night Shift and the MacBook Air edit

```sh
node reel/locked/shoot.mjs
cd reel/locked
bash retime.sh
node cursor.mjs
python3 slow.py
ffmpeg -v error -y -i ../../generated_images/exec-c97d*.png -f rawvideo -pix_fmt rgb24 room.rgb
bash encode.sh
cd ../raised
bash remake.sh
cd ../air
bash render.sh
```

The locked edits use generated room backgrounds. The last render downloads a [MacBook Air photograph](https://images.unsplash.com/photo-1541807084-5c52b6b3adef) under the [Unsplash License](https://unsplash.com/license), aligns the website with the display and simulates reflected screen light on the keys. The final file is `GT3-RS-Air/GT3-RS-MacBook-Air.mp4`.

The [model credits](../public/credits.txt) apply to the renders. Keep attribution with distributed videos.
