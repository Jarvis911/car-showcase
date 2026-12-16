// Compile the 60 fps rushes with FFmpeg. The 30 fps edit and the
// in-browser export share the same cuts, framing and loop boundaries.
import { spawn } from "node:child_process";
import { mkdir, readFile, stat, rename, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { worldCut } from "../src/tour/world-cut.js";
import { clips, clipFrames } from "./shots.mjs";
import { credit, tourCredit } from "../src/tour/credits.js";

const command = promisify(execFile);
const [source, destination, selection = "all"] = process.argv.slice(2);
const targets = ["tour", ...Object.keys(clips)];
if (!source || !destination || !["all", ...targets].includes(selection))
  throw Error(
    "Usage: npm run master -- <frame-folder> <output-folder> [all|tour|miami|cyberpunk|china|japan|wheel]",
  );
await mkdir(destination, { recursive: true });
await writeFile(join(destination, "GT3-Credits.txt"), tourCredit() + "\n");
async function make(name) {
  const tour = name === "tour";
  const title = tour ? "GT3-World-Tour" : clips[name].name;
  const attribution = tour ? tourCredit() : credit(clips[name].vehicle);
  const file = resolve(destination, title + ".mp4");
  const fps = tour ? 30 : 60;
  const list = tour ? worldCut(fps) : clipFrames(name);
  const inputs = new Set();
  const files = [];
  for (const { route, vehicle, lens, frame } of list) {
    const folder = join(source, lens === "auto" ? route : route + "-" + lens);
    if (!inputs.has(folder)) {
      const cfg = JSON.parse(
        await readFile(join(folder, "settings.json"), "utf8"),
      );
      const width = cfg.finalWidth || cfg.width;
      if (
        cfg.route !== route ||
        cfg.vehicle !== vehicle ||
        cfg.lens !== lens ||
        cfg.fps !== 60 ||
        width !== 1080 ||
        Math.round((cfg.height * width) / cfg.width) !== 1920
      )
        throw Error("Incorrect source settings in " + folder);
      inputs.add(folder);
    }
    const path = join(folder, String(frame).padStart(4, "0") + ".png");
    if ((await stat(path)).size < 1024) throw Error("Missing frame " + path);
    files.push(path);
  }
  const audio = process.env.SCORE_WAV;
  const sound = tour
    ? [
        "-i",
        audio || "public/tour/afterglow-tour.m4a",
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        ...(audio ? ["-c:a", "aac", "-b:a", "256k"] : ["-c:a", "copy"]),
      ]
    : ["-an"];
  const tmp = file + ".part.mp4";
  const args = [
    "-v",
    "error",
    "-y",
    "-threads",
    "2",
    "-f",
    "image2pipe",
    "-framerate",
    String(fps),
    "-c:v",
    "png",
    "-i",
    "pipe:0",
    ...sound,
    "-vf",
    "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-colorspace",
    "bt709",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    tour ? "16" : "15",
    "-g",
    String(fps),
    "-threads",
    "3",
    "-maxrate",
    tour ? "32M" : "49M",
    "-bufsize",
    tour ? "48M" : "64M",
    "-profile:v",
    "high",
    "-level:v",
    tour ? "4.1" : "4.2",
    "-movflags",
    "+faststart",
    "-metadata",
    "title=" + title.replaceAll("-", " "),
    "-metadata",
    "comment=" + attribution,
    tmp,
  ];
  const proc = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
  const finished = new Promise((ok, fail) => {
    proc.once("error", fail);
    proc.once("close", (status) =>
      status === 0 ? ok() : fail(Error("FFmpeg stopped with " + status)),
    );
  });
  const frames = async function* () {
    for (const [i, path] of files.entries()) {
      if (i % 150 === 0) console.log(title, i, "of", files.length);
      yield await readFile(path);
    }
  };
  await Promise.all([pipeline(Readable.from(frames()), proc.stdin), finished]);
  // Verify every frame decodes, file metadata and duration before publication.
  const info = JSON.parse(
    (
      await command("ffprobe", [
        "-v",
        "error",
        "-of",
        "json",
        "-show_streams",
        tmp,
      ])
    ).stdout,
  );
  const v = info.streams[0],
    a = info.streams[1];
  if (
    v.codec_name !== "h264" ||
    v.width !== 1080 ||
    v.height !== 1920 ||
    v.color_space !== "bt709" ||
    Number(v.nb_frames) !== files.length ||
    v.avg_frame_rate !== fps + "/1" ||
    Math.abs(+v.duration - files.length / fps) > 0.00001 ||
    (tour ? a?.codec_name !== "aac" || Math.abs(+a.duration - 30) > 0.025 : !!a)
  )
    throw Error("Stream validation failed for " + tmp);
  await command("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-i",
    tmp,
    "-f",
    "null",
    "-",
  ]);
  await rename(tmp, file);
  console.log("Verified", file, files.length, "frames", fps, "fps");
}
for (const name of selection === "all" ? targets : [selection])
  await make(name);
