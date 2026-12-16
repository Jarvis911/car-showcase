import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
    offline: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => console.log(m.text().slice(0, 160)));
  await page.setContent(fs.readFileSync("911-GT3-RS.html", "utf8"));
  await page.waitForSelector(".ready", { timeout: 60000 });
  await page
    .getByRole("button", { name: "Passenger door" })
    .click({ timeout: 15000 });
  await page.waitForSelector("#actions button");
  assert.equal(await page.locator("#partname").textContent(), "Passenger door");
  await page.getByRole("button", { name: "Back to car" }).click();
  for (const part of ["Front right wheel", "Rear right wheel", "Rear wing"]) {
    await page.getByRole("button", { name: part, exact: true }).click();
    assert.equal(await page.locator("#partname").textContent(), part);
    await page.getByRole("button", { name: "Back to car" }).click();
  }
  await page.click("#drive");
  // Input is enabled once the first fully rendered street replaces the loader.
  await page.waitForSelector("body.driving:not(.tour-loading)", {
    timeout: 90000,
  });
  await page.waitForSelector("#radar");
  await page.keyboard.press("c");
  await page.waitForSelector("#race.inside", { timeout: 90000 });
  await page.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  await page.waitForSelector("#drive");
  assert.equal(await page.evaluate(() => location.hash), "");
  assert.deepEqual(errors, []);
  console.log(
    "Offline viewer, all four initial hotspots and Drive mode passed",
  );
} finally {
  await browser.close();
}
