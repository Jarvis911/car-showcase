set -e
dest=../GT3-RS-Reel
mkdir -p "$dest"
credit="Adapted from Porsche GT3 RS by Black Snow (BlackSnow02), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ • https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d • Reworked geometry, materials, decals, rigging, mechanisms and animation. Independent visualization. https://gt3-rs-studio.vercel.app/credits.txt"
for mix in original mechanical;do
  name=GT3-RS; gain=-1.8
  if [ "$mix" = mechanical ]; then name=GT3-RS-FX; gain=0; fi
  ffmpeg -v error -y -i /tmp/picture.mp4 -i $mix.wav -c:v copy -map 0:v -map 1:a -c:a aac -b:a 256k -af "volume=${gain}dB" -movflags +faststart -metadata title="This is a WEBSITE. | Porsche 911 GT3 RS" -metadata comment="$credit" "$dest/$name.mp4"
done
ffmpeg -v error -y -i /tmp/picture.mp4 -vf "select=eq(n\,127)" -frames:v 1 -q:v 1 "$dest/GT3-RS-Cover.jpg"
