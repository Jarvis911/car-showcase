// Optional full-length browser export. Run against a stable production
// build. This intentionally exercises the user-facing download path.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { chromium } from "playwright";
import { preview } from "vite";

const output = process.env.TOUR_MEDIA_DIR;
assert.ok(output, "Set TOUR_MEDIA_DIR to a new folder for the rendered film");
const url = process.env.URL;
const master = process.env.HD === "1";
const width = master ? 1080 : 720;
const server = url
  ? null
  : await preview({
      configFile: false,
      build: { outDir: process.env.DIST || "dist" },
      preview: { host: "127.0.0.1", port: 3041, strictPort: true },
    });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
    "--disable-background-timer-throttling",
  ],
});
const page = await browser.newPage({
  viewport: { width: 440, height: 780 },
  reducedMotion: "reduce",
  acceptDownloads: true,
});
page.setDefaultTimeout(300000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 1800));
  if (m.text().includes(" frames"))
    console.log(new Date().toISOString(), m.text());
});
const q = (s) => page.locator(s);
const wait = async () => page.waitForSelector("#export-start:enabled");
const inspect = async () =>
  page.evaluate(() => {
    const c = document.getElementById("viewport");
    const small = document.createElement("canvas");
    small.width = 24;
    small.height = 40;
    small.getContext("2d").drawImage(c, 0, 0, 24, 40);
    return small.toDataURL();
  });
try {
  await mkdir(output, { recursive: true });
  await page.goto((url || "http://127.0.0.1:3041/") + "#film/japan/supra");
  await page.waitForSelector("body.ready.filming:not(.tour-loading)");
  const before = await inspect();
  await page.click("#film-export");
  await page.selectOption("#export-size", String(width));
  await page.selectOption("#export-duration", "tour");
  await wait();
  assert.match(await q("#export-format").textContent(), /30 fps.*30 s/);
  await page.click("#export-start");
  // Check cancellation after the renderer has actually changed scenes.
  await page.waitForFunction(
    () => document.getElementById("frame-count").value >= 1,
  );
  await page.click("#export-stop");
  await wait();
  await page.click("#export-sheet [data-dismiss]");
  await page.waitForFunction(
    () =>
      !document.body.classList.contains("render-output") &&
      document.querySelector("#viewport").width /
        document.querySelector("#viewport").height >
        0.563,
  );
  const afterCancel = await inspect();
  assert.equal(
    afterCancel === before,
    true,
    "Cancelled render must restore the original filmed frame",
  );
  console.log("Cancelled mid-render and restored the Supra");
  await page.click("#film-export");
  await page.selectOption("#export-duration", "tour");
  await wait();
  await page.evaluate(() => {
    const out = document.getElementById("export-percent");
    new MutationObserver(() => {
      const n = document.getElementById("frame-count").value;
      if (n === 1 || n % 15 === 0) console.log(out.textContent);
    }).observe(out, { childList: true });
  });
  await page.click("#export-start");
  await page.waitForSelector(
    "#export-download:visible,#export-message:visible",
    { timeout: 0 },
  );
  if (await q("#export-message").isVisible())
    throw Error(await q("#export-message").textContent());
  await page.waitForFunction(
    () => document.querySelector("#export-preview video")?.readyState >= 2,
  );
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#export-download"),
  ]);
  const file = resolve(output, download.suggestedFilename());
  await download.saveAs(file);
  console.log("Downloaded", file);
  const run = promisify(execFile);
  const { stdout } = await run("ffprobe", [
    "-v",
    "error",
    "-of",
    "json",
    "-show_streams",
    file,
  ]);
  const {
    streams: [v, a],
  } = JSON.parse(stdout);
  assert.equal(v.width, width);
  assert.equal(v.height, (width * 16) / 9);
  assert.equal(v.avg_frame_rate, "30/1");
  assert.equal(Number(v.nb_frames), 900);
  assert.equal(Number(v.duration), 30);
  assert.equal(a.channels, 2);
  assert.ok(Math.abs(+a.duration - 30) < 0.025);
  await run("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-i",
    file,
    "-f",
    "null",
    "-",
  ]);
  console.log("900 frames decoded.", v.codec_name, a.codec_name);
  await page.click("#export-sheet [data-dismiss]");
  await page.waitForFunction(
    () =>
      document.getElementById("viewport").width /
        document.getElementById("viewport").height >
      0.563,
  );
  assert.equal(
    (await inspect()) === before,
    true,
    "Full export must restore the selected frame",
  );
  await page.click("#film-back");
  await page.waitForSelector("body.ready:not(.filming,.tour-loading)");
  assert.deepEqual(errors, []);
  console.log("All four scenes, audio and return to the studio passed");
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
  if (server) await server.close();
}
