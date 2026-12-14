import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 820, height: 522 },
  hasTouch: true,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(90000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
try {
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.waitForSelector("body.ready");
  await page.getByRole("button", { name: "Guards Red" }).click();
  await page.click("#drive");
  await page.waitForSelector("body.driving");
  await page.click("#audio");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => Number(document.querySelector("#kmh").textContent) > 20,
  );
  await page.keyboard.press("KeyP");
  await page.waitForSelector("#race-dialog");
  await page.keyboard.up("w");
  await page.click("#resume");
  await page.keyboard.press("c");
  assert.match(await page.getAttribute("#cam", "aria-label"), /Chase/);
  await page.click("#hold");
  await page.click("#retry");
  await page.waitForFunction(
    () => document.querySelector("#kmh").textContent === "0",
  );
  await page.click("#cam");
  await page.setViewportSize({ width: 390, height: 844 });
  const gas = page.locator('[data-control="gas"]');
  await gas.waitFor();
  const box = await gas.boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.waitForSelector("#race-dialog");
  await page.mouse.up();
  assert.equal(await page.textContent("#run-title"), "Run complete");
  assert.equal(await page.textContent("#passes"), "2");
  await page.click("#quit");
  await page.waitForSelector("#drive");
  assert.equal(await page.textContent("#paintName"), "Guards Red");
  await page.click("#drive");
  await page.waitForSelector("body.driving");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#drive");
  assert.deepEqual(errors, []);
  console.log(
    "Drive mode launch, controls, collision, restart and studio return passed.",
  );
} finally {
  await browser.close();
}
