#!/usr/bin/env bash
set -eo pipefail
out=../../GT3-RS-Phonk
mkdir -p "$out"
ffmpeg -v error -y -i /tmp/laptop-film.mp4 -i drift.wav -i ../../GT3-RS-Dark/GT3-RS-Dark.mp4 -map 0:v -map 1:a -map_metadata 2 -metadata title="911 GT3 RS • After Hours" -metadata genre="Drift phonk" -c:v copy -af "volume=-3.8dB" -c:a aac -b:a 256k -movflags +faststart "$out/GT3-RS-After-Hours.mp4"
ffmpeg -v error -y -i "$out/GT3-RS-After-Hours.mp4" -vf 'select=eq(n\,103)' -frames:v 1 -q:v 1 "$out/GT3-RS-Cover.jpg"
