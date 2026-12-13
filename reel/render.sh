set -eo pipefail
export XDG_CACHE_HOME=/tmp/f
node screen.mjs
./camera | ffmpeg -hide_banner -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1080x1920 -r 30 -i - -an -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -preset fast -threads 4 -crf 15 -profile:v high -level 4.1 -maxrate 22M -bufsize 32M -g 60 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags faststart /tmp/picture.mp4
