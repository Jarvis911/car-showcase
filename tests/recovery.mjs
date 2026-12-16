// Test the failure paths on a local production server with Playwright.
// Intentionally block the first model request, disable browser encoding,
// and simulate a WebGL reset after a successful still render.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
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
  viewport: { width: 393, height: 852 },
  reducedMotion: "reduce",
});
const url = process.env.URL || "http://localhost:3000/";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(240000);
const q = (s) => page.locator(s);
try {
  await page.addInitScript(() =>
    Object.defineProperty(window, "VideoEncoder", {
      value: undefined,
      configurable: true,
    }),
  );
  await page.route("**/tour/supra.glb", (route) => route.abort("failed"), {
    times: 1,
  });
  await page.goto(url + "#film/japan/supra");
  await q("#location-retry").waitFor();
  assert.match(await q("#location-note").textContent(), /Supra/);
  await page.click("#location-retry");
  await page.waitForSelector(".filming.ready:not(.tour-loading)");
  assert.equal(await q("#film-city").textContent(), "Japan");
  await page.click("#film-export");
  await q("#export-format").getByText(/still/).waitFor();
  assert.ok(await q("#export-start").isDisabled());
  assert.ok(await q("#export-duration [value=tour]").isDisabled());
  await page.selectOption("#export-size", "720");
  await page.click("#export-still");
  await page.waitForSelector("#export-download");
  const name = await q("#export-download").getAttribute("download");
  assert.match(name, /japan-supra.*\.png/);
  const lost = await page.evaluate(() => {
    const ext = document
      .querySelector("#viewport")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    if (!ext) return false;
    ext.loseContext();
    return true;
  });
  assert.ok(lost, "Test requires the WEBGL_lose_context testing extension");
  await page.waitForSelector("#graphics-loss[open]");
  assert.ok(!(await q("#export-sheet").isVisible()));
  assert.equal(await q("#graphics-file").getAttribute("download"), name);
  const dims = await q("#graphics-file").evaluate(async (el) => {
    const data = await (await fetch(el.href)).blob();
    const bitmap = await createImageBitmap(data);
    return [bitmap.width, bitmap.height];
  });
  assert.deepEqual(dims, [720, 1280]);
  await page.click("#graphics-reload");
  await page.waitForSelector(".filming.ready:not(.tour-loading)");
  assert.equal(await q("#film-city").textContent(), "Japan");
  assert.ok(!(await q("#graphics-loss").isVisible()));
  assert.deepEqual(errors, []);
  console.log(
    "Retry, photo-only fallback, graphics reset, preserved render and reload passed",
  );
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
