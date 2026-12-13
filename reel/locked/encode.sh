#!/usr/bin/env bash
set -eo pipefail
export OMP_NUM_THREADS=3 XDG_CACHE_HOME=/tmp/f
dest=../../GT3-RS-Phone
mkdir -p "$dest"
g++ -std=c++17 -march=native -Ofast -fopenmp phone.cpp -o phone
./phone | ffmpeg -nostdin -v error -y -f rawvideo -r 30 -pix_fmt rgb24 -s:v 1080x1920 -i pipe:0 -i slow.wav -i ../../GT3-RS-Dark/GT3-RS-Dark.mp4 -map 0:v -map 1:a -map_metadata 2 -metadata title="911 GT3 RS • Night Shift" -metadata genre="Phonk" -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -profile:v high -level:v 4.1 -crf 16 -preset fast -threads 3 -maxrate 17M -bufsize 32M -g 60 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -af 'volume=-2dB' -c:a aac -b:a 256k -movflags +faststart "$dest/GT3-RS-Night-Shift.mp4"
ffmpeg -v error -y -i "$dest/GT3-RS-Night-Shift.mp4" -vf "select=eq(n\,232)" -frames:v 1 -q:v 1 "$dest/GT3-RS-Cover.jpg"
