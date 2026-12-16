import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { cars, vehicleList, routes } from "../src/tour/palettes.js";

const out = process.env.TOUR_MEDIA_DIR;
const offline = !!process.env.OFFLINE;
const url = offline
  ? "http://127.0.0.1/911-GT3-RS.html"
  : process.env.URL || "http://localhost:3000/";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const page = await browser.newPage({
  viewport: { width: 816, height: 486 },
  reducedMotion: "reduce",
  acceptDownloads: true,
  offline,
});
page.setDefaultTimeout(180000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 2000));
});
if (offline) {
  // Fulfil only the main document in memory. No server, disk URL or
  // network access is needed. Every external subrequest is a failure.
  await page.route(
    url,
    (request) =>
      request.fulfill({ path: "911-GT3-RS.html", contentType: "text/html" }),
    { times: 1 },
  );
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      (!r.isNavigationRequest() || r.url().split("#")[0] !== url)
    )
      errors.push(r.url());
  });
}
const q = (s) => page.locator(s);
const snapshot = async (name) => {
  if (out)
    await page.screenshot({ path: join(out, name + ".jpg"), quality: 94 });
};
async function ready(id, car) {
  await page.waitForFunction(
    ([city, model]) => {
      const get = (id) => document.getElementById(id);
      return (
        document.body.matches(".ready.filming:not(.tour-loading)") &&
        get("film-city").innerText === city &&
        get("film-car").querySelector("b").innerText === model
      );
    },
    [routes[id].label, vehicleList[car].model],
  );
  const range = await q("#viewport").evaluate((c) => {
    const frame = document.createElement("canvas");
    frame.width = 24;
    frame.height = 24;
    const ctx = frame.getContext("2d");
    ctx.drawImage(c, 0, 0, 24, 24);
    const data = ctx
      .getImageData(0, 0, 24, 24)
      .data.filter((_, i) => i % 4 === 1);
    return Math.max(...data) - Math.min(...data);
  });
  assert.ok(range > 40, "Expected a rendered scene");
  assert.deepEqual(errors, []);
  console.log("Rendered", id, car);
}
async function choose(menu, value) {
  await page.click("#film-" + menu);
  await page.click('[data-choice="' + value + '"]');
  await q("#film-select").waitFor({ state: "hidden" });
}
async function seek(t) {
  await q("#film-time").evaluate((node, t) => {
    node.value = t;
    node.dispatchEvent(new Event("input"));
  }, t);
  await page.waitForFunction(
    (t) =>
      document.getElementById("film-stamp").textContent ===
      "0:" + String(Math.floor(t)).padStart(2, "0"),
    t,
  );
}
async function save() {
  await page.waitForSelector(
    "#export-download:visible,#export-message:visible",
    { timeout: 480000 },
  );
  assert.equal(
    await q("#export-message").isVisible(),
    false,
    await q("#export-message").innerText(),
  );
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#export-download"),
  ]);
  const dest = join(out, dl.suggestedFilename());
  await dl.saveAs(dest);
  const bytes = await readFile(dest);
  assert.ok(bytes.length > 10000, dest);
  await page.waitForFunction(() => {
    const media = document.querySelector("#export-preview>*");
    return media?.tagName === "VIDEO"
      ? media.readyState >= 2
      : media?.naturalWidth > 0;
  });
  const still = dest.endsWith(".png");
  const el = q("#export-preview>*");
  assert.ok(await el.isVisible());
  assert.equal(
    await el.evaluate((node) => node.tagName),
    still ? "IMG" : "VIDEO",
  );
  if (!still) {
    const dimensions = await el.evaluate(async (v) => {
      await v.play();
      v.pause();
      return [v.videoWidth, v.videoHeight, Math.round(v.duration * 100)];
    });
    assert.deepEqual(dimensions, [720, 1280, 30]);
  }
  await snapshot(still ? "saved-photo" : "saved-video");
  if (dest.endsWith(".png")) {
    assert.equal(bytes.readUInt32BE(16), 1080);
    assert.equal(bytes.readUInt32BE(20), 1920);
  } else if (dest.endsWith(".mp4")) {
    assert.equal(bytes.toString("ascii", 4, 8), "ftyp");
    assert.ok(
      bytes.includes(Buffer.from("avc1")) &&
        bytes.includes(Buffer.from("mp4a")),
    );
  }
  console.log("Saved", dest, bytes.length);
  await page.click("#export-sheet [data-dismiss]");
  await page.click("#film-export");
  await page.click("#export-last");
  assert.equal(
    await q("#export-download").getAttribute("download"),
    dl.suggestedFilename(),
  );
  assert.ok(await q("#export-preview>*").isVisible());
  await page.click("#export-again");
  assert.equal(await q("#export-preview>*").count(), 0);
}
try {
  if (out) await mkdir(out, { recursive: true });
  await page.goto(url + "#film/miami/porsche");
  await ready("miami", "porsche");
  assert.equal(await q("#film-play").getAttribute("aria-label"), "Play film");
  await snapshot("wide");
  await page.keyboard.press("f");
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector("#viewport").getBoundingClientRect().width /
          innerHeight -
          9 / 16,
      ) < 0.01,
  );
  await page.keyboard.press("h");
  assert.ok(!(await q("#film-hud").isVisible()));
  await page.click("#film-reveal");
  assert.ok(await q("#film-hud").isVisible());
  await page.click("#film-lens");
  await snapshot("cameras");
  assert.equal(await q("#film-options button").count(), 7);
  await page.click("[data-choice=wheel]");
  assert.ok(!(await q("#film-cuts").isVisible()));
  await seek(1.51);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(
    () => Number(document.querySelector("#film-time").value) > 1.53,
  );
  await snapshot("wheel");
  await page.click("#film-export");
  await q("#export-format")
    .getByText(/fps|still/)
    .waitFor();
  assert.ok(await q("#export-duration option[value=shot]").isDisabled());
  assert.match(await q("#credit-text").inputValue(), /Black Snow.*CC BY 4.0/);
  await snapshot("export");
  const video = await q("#export-start").isEnabled();
  if (out && !process.env.SKIP_DOWNLOADS) {
    await page.click("#export-still");
    await save();
  }
  if (video) {
    await page.selectOption("#export-size", "720");
    await page.selectOption("#export-fps", "60");
    await page.selectOption("#export-duration", "tour");
    await page.waitForSelector("#export-start:enabled");
    assert.match(await q("#export-format").textContent(), /60 fps.*30 s/);
    assert.equal(await q("#world-places span").count(), 4);
    assert.ok(!(await q("#export-still").isVisible()));
    assert.match(
      await q("#credit-text").inputValue(),
      /Black Snow[\s\S]*SDC PERFORMANCE[\s\S]*Ddiaz Design[\s\S]*Supra/,
    );
    await snapshot("tour");
    await page.selectOption("#export-duration", "custom");
    await page.fill("#trim-start", "4");
    await page.fill("#trim-end", "3");
    assert.ok(await q("#export-start").isDisabled());
    await page.fill("#trim-start", "1.5");
    await page.fill("#trim-end", "1.8");
    await page.waitForSelector("#export-start:enabled");
    assert.match(await q("#export-format").textContent(), /60 fps.*0\.3 s/);
    await snapshot("trim");
    await page.click("#export-start");
    await page.click("#export-stop");
    await q("#export-settings").waitFor();
    assert.ok(!(await q("#export-message").isVisible()));
    if (out && !process.env.SKIP_DOWNLOADS) {
      await page.click("#export-start");
      await save();
    }
  }
  await page.click("#export-sheet [data-dismiss]");
  await choose("lens", "auto");
  assert.ok(await q("#film-cuts").isVisible());
  await page.click("#film-location");
  await snapshot("places");
  await page.click("[data-choice=cyberpunk]");
  await ready("cyberpunk", "porsche");
  await choose("car", "centenario");
  await ready("cyberpunk", "centenario");
  await seek(7.03);
  await snapshot("whale");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.click("#film-lens");
  assert.equal(await q("#film-options button").count(), 6);
  await snapshot("small-lenses");
  await page.keyboard.press("Escape");
  await snapshot("small");
  assert.ok(
    await page.evaluate(() =>
      [...document.querySelectorAll(".film-choices b")].every(
        (el) => el.scrollWidth <= el.clientWidth + 1,
      ),
    ),
  );
  await page.click("#film-car");
  await snapshot("cars");
  await page.click("[data-choice=laferrari]");
  await ready("cyberpunk", "laferrari");
  await choose("location", "china");
  await ready("china", "laferrari");
  await seek(4.8);
  await snapshot("bridge");
  await page.evaluate(() => (location.hash = "film/japan/supra"));
  await ready("japan", "supra");
  await snapshot("fuji");
  if (process.env.CHECK_ALL) {
    for (const id of Object.keys(routes))
      for (const vehicle of cars) {
        await page.evaluate(
          (hash) => (location.hash = hash),
          `film/${id}/${vehicle}`,
        );
        await ready(id, vehicle);
        await snapshot(id + "-" + vehicle);
      }
  }
  await page.click("#film-drive");
  await page.waitForSelector("body.driving.ready:not(.tour-loading)");
  assert.match(await q("#cam").getAttribute("aria-label"), /Hood/);
  assert.match(await q("#race").getAttribute("aria-label"), /Japan/);
  await page.click("#cam");
  await page.waitForSelector("#race.inside");
  await snapshot("hood");
  await page.click("#audio");
  assert.match(await q("#audio").getAttribute("aria-label"), /Mute/);
  await page.click("#film-race");
  await ready("japan", "supra");
  if (out && !process.env.SKIP_DOWNLOADS && video) {
    await page.click("#film-export");
    assert.match(await q("#credit-text").inputValue(), /Supra/);
    await page.click("#export-last");
    assert.match(await q("#credit-text").inputValue(), /Porsche/);
    await page.click("#export-again");
    assert.match(await q("#credit-text").inputValue(), /Supra/);
    await page.click("#export-sheet [data-dismiss]");
  }
  await page.click("#film-back");
  await page.waitForSelector("body.ready:not(.driving,.filming,.tour-loading)");
  assert.ok(await q("#film").isVisible());
  assert.equal(await page.evaluate(() => location.hash), "");
  assert.deepEqual(errors, []);
  console.log(
    "Film, camera and car picks, transport, export controls, Drive handoff and Studio return passed",
  );
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
