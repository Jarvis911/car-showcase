#!/usr/bin/env bash
set -euo pipefail
export XDG_CACHE_HOME=/tmp/f
folder=../GT3-RS-Dark
mkdir -p "$folder"
node finish.mjs | ffmpeg -hide_banner -v error -y -f rawvideo -pix_fmt rgba -s:v 1080x1920 -r 30 -i pipe:0 \
  -an -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' \
  -c:v libx264 -preset fast -threads 3 -crf 15 -profile:v high -level 4.1 -maxrate 18M -bufsize 28M -g 60 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart /tmp/night-picture.mp4
if [ -n "${FRAMES:-}" ]; then exit; fi
for version in '' '-FX';do
  ffmpeg -v error -y -i /tmp/night-picture.mp4 -i "../GT3-RS-Reel/GT3-RS${version}.mp4" \
    -map 0:v -map 1:a -map_metadata 1 -c copy -metadata title="911 GT3 RS • Dark Studio" -movflags +faststart "$folder/GT3-RS-Dark${version}.mp4"
done
ffmpeg -v error -y -i /tmp/night-picture.mp4 -vf 'select=eq(n\,135)' -frames:v 1 -q:v 1 "$folder/GT3-RS-Dark-Cover.jpg"
