#!/usr/bin/env bash
set -eo pipefail
mkdir -p /tmp/phone/base
( for i in {0..399} 0 1 2; do cat /tmp/cinema/"$i".rgba; done ) | ffmpeg -nostdin -v error -f rawvideo -s 1080x675 -r 20 -pix_fmt rgba -i pipe:0 -vf "pad=1088:688:4:6:color=0x101114,format=yuv444p,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:me=epzs:mb_size=16:search_param=12:vsbmc=1:scd=fdiff:scd_threshold=8,crop=1080:675:4:6,format=rgba" -frames:v 600 -f image2 -c:v rawvideo -threads 1 -start_number 0 -y /tmp/phone/base/%d.rgba
