#!/usr/bin/env bash
set -eo pipefail
dest=../../GT3-RS-Phone
original="$dest/GT3-RS-Night-Shift.mp4"
video="$dest/GT3-RS-Night-Shift-Reframed.mp4"
export OMP_NUM_THREADS=3
ffmpeg -v error -y -i ../../generated_images/exec-7b85*.png -f rawvideo -pix_fmt rgb24 upper.rgb
ffmpeg -v error -y -i ../../generated_images/exec-c97d*.png -f rawvideo -pix_fmt rgb24 room.rgb
g++ -std=c++17 -march=native -Ofast -fopenmp raised.cpp -o raised
./raised | ffmpeg -nostdin -v error -y -f rawvideo -r 30 -pix_fmt rgb24 -s:v 1080x1920 -i pipe:0 -i "$original" -map 0:v -map 1:a -map_metadata 1 -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -profile:v high -level:v 4.1 -crf 15 -preset fast -threads 3 -maxrate 18M -bufsize 34M -g 60 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:a copy -movflags +faststart "$video"
ffmpeg -v error -y -i "$video" -vf "select=eq(n\,232)" -frames:v 1 -q:v 1 "$dest/GT3-RS-Cover-Reframed.jpg"
