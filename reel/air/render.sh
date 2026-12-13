#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../../GT3-RS-Air
target="$(cd ../../GT3-RS-Air && pwd)"
src="../../GT3-RS-Phone/GT3-RS-Night-Shift-Reframed.mp4"
dst="$target/GT3-RS-MacBook-Air.mp4"
tmp=$(mktemp -d)
curl --fail --location --silent --show-error https://images.unsplash.com/photo-1541807084-5c52b6b3adef -o "$tmp/air.jpg"
test "$(identify -format '%wx%h' "$tmp/air.jpg")" = "4000x6000"
convert "$tmp/air.jpg" -depth 8 "rgb:$tmp/mac.rgb"
ffmpeg -v error -i ../../generated_images/exec-7b85*.png -f rawvideo -pix_fmt rgb24 "$tmp/upper.rgb"
export OMP_NUM_THREADS=3
g++ -Ofast -std=c++17 -fopenmp -march=native mac.cpp -o "$tmp/mac"
for i in {0..899};do test "$(stat -c %s /tmp/phone/ui/$i.rgba)" = 2916000;done
( cd "$tmp" && ./mac ) | ffmpeg -nostdin -v error -y -f rawvideo -r 30 -pix_fmt rgb24 -s:v 1080x1920 -i pipe:0 -i "$src" -map 0:v -map 1:a -map_metadata 1 -metadata title="911 GT3 RS • Night Shift | MacBook Air" -metadata comment="$(ffprobe -v error -show_entries format_tags=comment -of default=nk=1:nw=1 "$src") • MacBook Air photograph adapted from https://images.unsplash.com/photo-1541807084-5c52b6b3adef under https://unsplash.com/license" -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -profile:v high -level:v 4.1 -crf 15 -preset fast -threads 3 -maxrate 19M -bufsize 32M -g 60 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:a copy -movflags +faststart "$dst"
ffmpeg -v error -y -i "$dst" -vf 'select=eq(n\,232)' -frames:v 1 -q:v 1 "$target/GT3-RS-Air-Cover.jpg"
