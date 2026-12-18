import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: [
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--use-gl=angle",
    "--use-angle=gl-egl",
    "--disable-gpu-watchdog",
  ],
});
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 864, height: 540 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(90000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const wait = async () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(true)),
          ),
        ),
    );
  const choose = async (build) => {
    await page.locator('[data-build="' + build + '"]').click();
    await page.waitForSelector(
      '[data-build="' + build + '"][aria-pressed=true]',
    );
    await wait();
  };
  const hash = async () =>
    page
      .locator("#viewport")
      .evaluate((c) => c.toDataURL("image/png").slice(-7000));
  await page.goto((process.env.URL || "http://localhost:3000/") + "#noob");
  await page.waitForSelector("body.ready");
  assert.equal(await page.locator("#markers").isVisible(), false);
  const rough = await hash();
  await choose("pro");
  assert.notEqual(rough, await hash());
  await choose("compare");
  const slide = page.locator("#wipe input");
  await page.mouse.move(432, 368);
  await page.mouse.down();
  await page.mouse.move(691, 368, { steps: 3 });
  await page.mouse.up();
  assert.ok(
    Math.abs(Number(await slide.inputValue()) - 80) < 2,
    "Split drag " + (await slide.inputValue()),
  );
  await slide.press("ArrowLeft");
  assert.equal(await slide.inputValue(), "79");
  assert.match(await page.locator("#view").textContent(), /Rear/);
  const pic = page.waitForEvent("download");
  await page.click("#photo");
  assert.equal((await pic).suggestedFilename(), "911-GT3-RS-compare.png");
  console.log("Two builds, draggable split, keyboard slider and photo passed");
  await page.keyboard.press("b");
  await page.waitForSelector("[data-build=noob][aria-pressed=true]");
  await page.click("#explore");
  await page.locator("#list").getByText("Rear deck").click();
  await page.getByText("Bay view", { exact: true }).click();
  await choose("pro");
  await page.getByText("Run engine", { exact: true }).click();
  await page.getByText("Stop engine", { exact: true }).click();
  await choose("noob");
  await page.getByText("Wide view", { exact: true }).click();
  await page.click("#back");
  await page.keyboard.press("h");
  assert.ok(await page.locator("header").isHidden());
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await choose("compare");
  for (const el of await page.locator("header button:visible").all()) {
    const b = await el.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 391);
  }
  await page.click("#leave-builds");
  await page.waitForSelector("body:not(.comparing)");
  assert.ok(await page.locator("#markers").isVisible());
  assert.deepEqual(errors, []);
  console.log("Engine comparison, clean view, mobile controls and exit passed");
} finally {
  await browser.close();
}
