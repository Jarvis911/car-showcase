import { readFile, writeFile, mkdir, stat, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, join, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build } from "vite";
import { spawnSync } from "node:child_process";

// npm run capture -- miami porsche /tmp/shots auto 0 450 1080 1920
const [
  route,
  vehicle,
  out,
  lens = "auto",
  start = "0",
  count,
  width = "1080",
  height,
] = process.argv.slice(2);
const fps = Number(process.env.FPS || 30);
const first = Number(start),
  end = count === undefined ? 15 * fps : first + Number(count);
const setup = {
  route,
  vehicle,
  lens,
  fps,
  width: +width,
  height: height === undefined ? Math.round((+width * 16) / 9) : +height,
};
const finalWidth = Number(process.env.FINAL_WIDTH || width);
const finalHeight = Math.round((finalWidth * setup.height) / setup.width);
if (finalWidth !== setup.width) setup.finalWidth = finalWidth;
if (
  !out ||
  ![first, end, fps, setup.width, setup.height, finalWidth].every(
    Number.isInteger,
  ) ||
  first < 0 ||
  first >= end ||
  end > 15 * fps ||
  fps < 1 ||
  fps > 120 ||
  finalWidth > setup.width ||
  Math.min(finalWidth, finalHeight) < 64 ||
  Math.max(setup.width, setup.height) > 4096
)
  throw Error(
    "Usage: npm run capture -- <route> <car> <out> [lens] [first-frame] [frame-count] [width] [height]",
  );
const root = fileURLToPath(new URL("../", import.meta.url)),
  assets = join(root, "public");
const options = join(out, "settings.json");
await mkdir(out, { recursive: true });
if (existsSync(options)) {
  if (
    JSON.stringify(JSON.parse(await readFile(options, "utf8"))) !==
    JSON.stringify(setup)
  )
    throw Error(
      "These settings differ from the existing render. Pick a new output folder.",
    );
} else
  await writeFile(options, JSON.stringify(setup, null, 2) + "\n", {
    flag: "wx",
  });
function filename(i) {
  return join(out, String(i).padStart(4, "0") + ".png");
}
const todo = [];
for (let i = first; i < end; i++)
  if (!existsSync(filename(i)) || (await stat(filename(i))).size < 1024)
    todo.push(i);
if (!todo.length) {
  console.log("Frames already rendered");
  process.exit(0);
}
// Optional supersampled master. Scale in RGB before the only YUV
// conversion, at the very last encode. Keep intermediate frames lossless.
function downsample(png) {
  if (setup.width === finalWidth) return png;
  const result = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      "pipe:0",
      "-vf",
      `scale=${finalWidth}:${finalHeight}:flags=lanczos+accurate_rnd,format=rgb24`,
      "-c:v",
      "png",
      "-compression_level",
      "3",
      "-pred",
      "mixed",
      "-f",
      "image2pipe",
      "pipe:1",
    ],
    { input: png, maxBuffer: 128 * 1024 * 1024 },
  );
  if (result.status !== 0)
    throw result.error || Error(result.stderr.toString());
  return result.stdout;
}
const started = Date.now();
const log = (...items) =>
  console.log(new Date().toISOString(), route, lens, ...items);
log("Rendering", todo.length, "frames", setup.width, "x", setup.height);
const result = await build({
  root,
  configFile: false,
  logLevel: "error",
  build: {
    write: false,
    copyPublicDir: false,
    lib: { entry: join(root, "scripts/capture.js"), formats: ["es"] },
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const { code } = [result].flat()[0].output.find((f) => f.isEntry);
const executablePath =
  process.env.CHROMIUM ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const browser = await chromium.launch({
  executablePath,
  args: [
    "--disable-background-timer-throttling",
    "--disable-dev-shm-usage",
    ...(process.env.SOFTWARE_GL === "1"
      ? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
      : []),
  ],
});
try {
  const page = await browser.newPage();
  let failure;
  page.on("pageerror", (e) => {
    failure = e;
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") failure = Error(msg.text());
  });
  // Resolve every request in memory or from this checkout. No network,
  // open port, HMR or transition into a new edit halfway through a shot.
  const origin = "http://127.0.0.1";
  const types = {
    ".glb": "model/gltf-binary",
    ".woff": "font/woff",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
  };
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== origin) return r.abort();
    if (u.pathname === "/")
      return r.fulfill({
        body: "<!doctype html><title>Film</title><body>",
        contentType: "text/html",
      });
    if (u.pathname === "/stage.js")
      return r.fulfill({ body: code, contentType: "text/javascript" });
    const path = resolve(assets, "." + u.pathname);
    if (!path.startsWith(assets + sep) || !types[extname(path)])
      return r.abort();
    return r.fulfill({ path, contentType: types[extname(path)] });
  });
  await page.goto(origin);
  await page.evaluate(async (settings) => {
    const { prepare } = await import("/stage.js");
    window.renderFrame = await prepare(settings);
  }, setup);
  let lastShot;
  for (const [j, i] of todo.entries()) {
    const { shot, png } = await page.evaluate(
      (frame) => window.renderFrame(frame),
      i,
    );
    if (failure) throw failure;
    const data = downsample(Buffer.from(png, "base64"));
    if (
      data.length < 1024 ||
      data.readUInt32BE(16) !== finalWidth ||
      data.readUInt32BE(20) !== finalHeight
    )
      throw Error("Invalid frame " + i);
    const file = filename(i);
    await writeFile(file + ".part", data);
    await rename(file + ".part", file);
    if ((j + 1) % 10 === 0 || j === todo.length - 1 || shot !== lastShot) {
      const average = (Date.now() - started) / (j + 1) / 1000;
      log(
        shot,
        i,
        `${j + 1}/${todo.length}`,
        `${average.toFixed(2)}s/frame`,
        `${Math.round((average * (todo.length - j - 1)) / 60)} min left`,
      );
    }
    lastShot = shot;
  }
} finally {
  await browser.close();
}
