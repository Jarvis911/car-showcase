#!/usr/bin/env bash
set -eo pipefail
export XDG_CACHE_HOME=/tmp/f OMP_NUM_THREADS=4
g++ -Ofast -march=native -fopenmp -std=c++17 studio.cpp -o studio
./studio | ffmpeg -v error -y -f rawvideo -s 1080x1920 -pix_fmt rgb24 -r 30 -i pipe:0 -an -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -profile:v high -level 4.1 -preset fast -crf 15 -maxrate 22M -bufsize 32M -threads 4 -g 60 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart /tmp/laptop-film.mp4
