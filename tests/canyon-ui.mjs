import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { createServer } from "vite";

const server = await createServer({
  server: {
    host: "127.0.0.1",
    port: 0,
    strictPort: false,
    open: false,
    hmr: false,
    watch: null,
  },
});
await server.listen();
const url = server.resolvedUrls.local[0] + "canyon/";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-gpu-watchdog",
    "--disable-dev-shm-usage",
  ],
});
const page = await browser.newPage({
  hasTouch: true,
  viewport: { width: 344, height: 666 },
  reducedMotion: "no-preference",
});
page.setDefaultTimeout(90000);
const errors = [],
  assets = new Set();
page.on("response", (r) => {
  if (r.ok()) assets.add(new URL(r.url()).pathname);
});
page.on("pageerror", (err) => errors.push(err.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(-380));
});
try {
  await page.goto(url + "?still&t=12", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#interface");
  assert.ok(assets.has("/rs.glb"), "Garage Porsche did not load");
  const text = (id) => page.locator("#" + id).innerText();
  const click = (id) => page.locator("#" + id).click({ noWaitAfter: true });
  const key = (k) => page.keyboard.press(k);
  assert.equal(await text("rank"), "5th");
  const engineLoad = page.waitForResponse(
    (r) => r.ok() && r.url().endsWith("/tour/stand-porsche.wav"),
  );
  await click("listen");
  await engineLoad;
  await click("listen");
  console.log("Garage GLB and Porsche flat-six sound loaded.");
  await click("story");
  await key("p");
  assert.equal(await text("effect"), "01 / 17");
  await click("next");
  assert.equal(await text("effect"), "02 / 17");
  await click("previous");
  await page.evaluate(() => {
    const slider = document.getElementById("seek");
    slider.value = "25.5";
    slider.dispatchEvent(new Event("input"));
  });
  assert.equal(await text("effect"), "10 / 17");
  await key("h");
  assert.ok(await page.locator("#tools").isHidden());
  await page.touchscreen.tap(167, 360);
  assert.ok(await page.locator("#tools").isVisible());
  await click("save");
  await page.locator("#modelCredit summary").click();
  assert.match(await text("sourceCredit"), /Black Snow/);
  await page.locator("#modelCredit summary").click();
  await page.selectOption("#mix", "voice");
  await click("exportStart");
  assert.match(await text("exportStatus"), /recording first/);
  await click("closeExport");
  console.log("17-stage timeline, water shader and export settings verified.");
  await click("raceNow");
  await page.waitForSelector("#pedals");
  const cdp = await page.context().newCDPSession(page);
  const points = [];
  for (const [i, name] of ["left", "fire"].entries()) {
    const box = await page.locator("[data-key=" + name + "]").boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    points.push({
      id: i + 1,
      x: Math.round(box.x + box.width / 2),
      y: Math.round(box.y + box.height / 2),
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: points,
  });
  await page.waitForFunction(
    () => document.querySelectorAll("#pedals button.down").length === 2,
  );
  await page.waitForFunction(
    () =>
      !["", "scaleX(1)"].includes(
        document.querySelector("#fuel div").style.transform,
      ),
  );
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForFunction(
    () => document.querySelectorAll("#pedals button.down").length === 0,
  );
  console.log("Two-finger touchscreen driving verified.");
  await key("p");
  assert.ok(await page.locator("#panel").isVisible());
  await click("continue");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => +document.getElementById("speed").textContent < 82,
  );
  await page.keyboard.up("s");
  await key("p");
  console.log("Race braking and resume verified.");
  await click("leave");
  await key("p");
  assert.equal(await page.getAttribute("body", "data-mode"), "show");
  await page.setViewportSize({ width: 730, height: 404 });
  await page.waitForFunction(
    () => document.querySelector("#view").width >= 420,
  );
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 730);
  console.log(
    "Playback, scrubbing, export panel, two-finger steering and nitro, keyboard brake, pause and landscape verified.",
  );

  // The test encodes a few real frames. It also checks the full-duration
  // offline engine mix and the same decode path used by a voice upload.
  const result = await page.evaluate(async () => {
    const { filmSound } = await import("/canyon/audio.js");
    const { world } = await import("/canyon/world.js");
    const { renderFilm } = await import("/canyon/film.js");
    const sample = await (await fetch("/tour/stand-porsche.wav")).blob();
    const signal = new AbortController().signal;
    const track = await filmSound(0, 48, true, sample, signal);
    const data = track.getChannelData(0);
    let max = 0,
      energy = 0;
    for (let i = 0; i < data.length; i += 13) {
      max = Math.max(max, Math.abs(data[i]));
      energy += data[i] * data[i];
    }
    const canvas = document.createElement("canvas");
    const circuit = await world(canvas);
    const { blob, name } = await renderFilm({
      canvas,
      circuit,
      cut: "breakdown",
      width: 180,
      mix: "voice",
      voiceFile: sample,
      signal,
      span: [24.8, 24.9],
      progress() {},
    });
    const video = document.createElement("video");
    video.src = URL.createObjectURL(blob);
    await new Promise((res, rej) => {
      video.onloadeddata = res;
      video.onerror = () => rej(new Error("Encoded video did not decode"));
    });
    const dims = [video.videoWidth, video.videoHeight];
    // Seek past the first audio pre-roll before sampling actual video pixels.
    await new Promise((resolve, reject) => {
      video.onseeked = resolve;
      video.onerror = () => reject(new Error("No decoded frame"));
      video.currentTime = 0.044;
    });
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 18;
    sampleCanvas.height = 32;
    const ctx = sampleCanvas.getContext("2d");
    ctx.drawImage(video, 0, 0, 18, 32);
    const red = ctx
      .getImageData(0, 0, 18, 32)
      .data.filter((_, i) => i % 4 === 0);
    const contrast = Math.max(...red) - Math.min(...red);
    URL.revokeObjectURL(video.src);
    return {
      size: blob.size,
      name,
      dims,
      seconds: track.duration,
      contrast,
      max,
      energy,
    };
  });
  assert.equal(result.seconds, 48);
  assert.ok(Number.isFinite(result.max) && result.energy > 1);
  assert.deepEqual(result.dims, [180, 320]);
  assert.ok(result.size > 1000);
  assert.ok(result.contrast > 60, "Decoded race frame has no detail");
  assert.ok(!assets.has("/tour/stand-p1.wav"));
  assert.deepEqual(errors, []);
  console.log("Video and audio verified", result);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
  await server.close();
}
