import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: [
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    hasTouch: true,
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(150000);
  await page.goto(process.env.URL || "http://localhost:5174/");
  const click = (selector) => page.locator(selector).click();
  const waitFor = (selector) => page.locator(selector).waitFor();
  await click('[aria-label="Nivara"]');
  await click(".intro [data-go=viewer]");
  await waitFor('[data-view="viewer"]');
  await click("#soar");
  await page.waitForTimeout(1300);
  await page.keyboard.press("p");
  await waitFor("#savePhoto");
  await page.mouse.move(360, 273);
  await page.mouse.down();
  await page.mouse.move(440, 311, { steps: 3 });
  await page.mouse.up();
  await page.locator("#lens").fill("49");
  assert.equal(await page.locator("#degrees").textContent(), "49°");
  await click("#resetPhoto");
  assert.equal(await page.locator("#degrees").textContent(), "40°");
  await click("#portrait");
  const download = page.waitForEvent("download");
  await click("#savePhoto");
  const png = await download;
  const bytes = await readFile(await png.path());
  assert.equal(bytes.readUInt32BE(16), 1080);
  assert.equal(bytes.readUInt32BE(20), 1920);
  assert.ok(bytes.length > 140000);
  if (process.env.SNAPSHOT) await png.saveAs(process.env.SNAPSHOT);
  await page.keyboard.press("Escape");
  await waitFor("#studio");
  console.log("Viewer and PNG passed");
  await click("#back");
  await page.setViewportSize({ width: 375, height: 812 });
  await click(".intro .primary");
  await waitFor('[data-view="ride"]');
  await page.locator("#photo").tap();
  await waitFor("#savePhoto");
  await page.locator("#portrait").tap();
  const rect = await page.locator("#world").boundingBox();
  assert.ok(Math.abs(rect.width / rect.height - 9 / 16) < 0.002);
  await page.locator("#exitPhoto").tap();
  await waitFor("#hud");
  await click("#pause");
  await click("[data-go=home]");
  await waitFor("#menu");
  assert.deepEqual(errors, []);
  console.log("Ride, touch controls and pause passed");
} finally {
  await browser.close();
}
