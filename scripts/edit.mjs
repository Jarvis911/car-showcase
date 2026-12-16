// Package the same edit as a Final Cut Pro timeline with two separate
// stereo audio clips. Source paths are relative so the folder can move.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { clips, editList } from "./shots.mjs";
const run = promisify(execFile);
const [movieFolder, musicFolder, out] = process.argv.slice(2);
if (!movieFolder || !musicFolder || !out)
  throw Error("Usage: npm run edit -- <master-folder> <stem-folder> <output>");
const media = join(out, "Media");
const title = "GT3-World-Tour";
const tracks = [
  ["music", "Afterglow", "score.wav", 0.92],
  ["effects", "Engines", "motors.wav", 1.12],
];
const records = Object.entries(clips);
const shots = editList();
function timestamp(frames, frequency = 30) {
  return frames % frequency === 0
    ? frames / frequency + "s"
    : frames + "/" + frequency + "s";
}
function buildXML() {
  const videoFormats = [30, 60].map(
    (rate) =>
      `<format id="rate${rate}" frameDuration="1/${rate}s" width="1080" height="1920" fieldOrder="progressive" colorSpace="1-1-1 (Rec. 709)"/>`,
  );
  const videoAssets = records.map(
    ([key, { name, count = 900 }]) =>
      `<asset id="${key}" name="${name}" start="0s" duration="${timestamp(count, 60)}" hasVideo="1" format="rate60" videoSources="1">
      <media-rep kind="original-media" src="./Media/${name}.mp4"/>
    </asset>`,
  );
  const audioAssets = tracks.map(
    ([role, name]) =>
      `<asset id="${role}" name="${name}" start="0s" duration="30s" hasAudio="1" audioSources="1" audioChannels="2" audioRate="48000">
      <media-rep kind="original-media" src="./Media/${name}.wav"/>
    </asset>`,
  );
  const audio = tracks.map(
    ([role, name], i) =>
      `<asset-clip ref="${role}" lane="-${i + 1}" offset="0s" name="${name}" start="0s" duration="30s" audioRole="${role}"/>`,
  );
  const spine = shots.map(
    ({ key, name, offset, start, duration }, i) =>
      `<asset-clip ref="${key}" offset="${timestamp(offset)}" name="${String(i + 1).padStart(2, "0")} · ${name}" start="${timestamp(start, 60)}" duration="${timestamp(duration)}" format="rate60">${i === 0 ? "\n              " + audio.join("\n              ") + "\n            " : ""}</asset-clip>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.10">
  <resources>
    ${[...videoFormats, ...videoAssets, ...audioAssets].join("\n    ")}
  </resources>
  <library colorProcessing="standard">
    <event name="GT3 RS Studio">
      <project name="World Tour · 30 seconds">
        <sequence format="rate30" duration="30s" tcStart="0s" tcFormat="NDF" audioLayout="stereo" audioRate="48k">
          <spine>
            ${spine.join("\n            ")}
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>
`;
}
function csv() {
  const columns =
    "Shot,Media,Timeline in (30 fps),Timeline out (30 fps),Source in (60 fps),Source out (60 fps)";
  const rows = shots.map(({ name, offset, start, duration }, i) =>
    [
      i + 1,
      name + ".mp4",
      offset,
      offset + duration,
      start,
      start + duration * 2,
    ].join(","),
  );
  return [columns, ...rows, ""].join("\r\n");
}
const guide = `GT3 RS Studio   /   World Tour

GT3-World-Tour.mp4 is the finished 30-second vertical film with sound.
Use the text in GT3-Credits.txt to credit the adapted car models when posting.

The Media folder contains four 15-second silent drives at 60 fps, one wheel insert, and two 48 kHz stereo WAVs. Each WAV runs the full 30 seconds. Place both at the beginning of the timeline at unity gain for the original mix. Mute Afterglow to use your own music. Mute Engines to keep only the instrumental.

In Final Cut Pro, choose File → Import → XML and select GT3-World-Tour.fcpxml. Keep the Media folder next to it. If the editor asks for originals, select all clips and use File → Relink Files → Original Media to point to that folder.

For other editors, Shot-list.csv gives the 16 cuts in frames. Counting begins at zero. Out points are exclusive. Use a 1080 × 1920 portrait sequence at 30 fps. Play the 60 fps sources at normal speed to reproduce the edit, or slow individual shots to half speed for smooth slow motion.

All locations are fictional. Full credits and license information are in Sources.txt.
`;
await mkdir(media, { recursive: true });
await writeFile(join(out, title + ".fcpxml"), buildXML());
await writeFile(join(out, "Shot-list.csv"), csv());
await writeFile(join(out, "Read me.txt"), guide);
await copyFile(
  fileURLToPath(new URL("../public/credits.txt", import.meta.url)),
  join(out, "Sources.txt"),
);
for (const [, name, source, gain] of tracks) {
  await run("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    join(musicFolder, source),
    "-af",
    "volume=" + gain,
    "-ar",
    "48000",
    "-ac",
    "2",
    "-c:a",
    "pcm_s24le",
    join(media, name + ".wav"),
  ]);
}
for (const [, clip] of records) {
  const file = clip.name + ".mp4";
  await copyFile(join(movieFolder, file), join(media, file));
}
for (const file of [title + ".mp4", "GT3-Credits.txt"])
  await copyFile(join(movieFolder, file), join(out, file));
console.log(
  "Prepared",
  out,
  "with",
  shots.length,
  "cuts and",
  tracks.length,
  "stems",
);
