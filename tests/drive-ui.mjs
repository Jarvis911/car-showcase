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
const visible = async (selector) => page.locator(selector).isVisible();
const cdp = await page.context().newCDPSession(page);
async function finger(selector, id) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44);
  return {
    x: Math.round(box.x + box.width / 2),
    y: Math.round(box.y + box.height / 2),
    id,
  };
}
function touch(type, ...touchPoints) {
  return cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
}
async function mapReady() {
  await page.waitForFunction(() => {
    const map = document.getElementById("radar");
    return map.getContext("2d").getImageData(192, 236, 1, 1).data[3] > 100;
  });
}
try {
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.waitForSelector("body.ready");
  await page.getByRole("button", { name: "Guards Red" }).click();
  await page.click("#drive");
  await page.waitForSelector("body.driving");
  await mapReady();
  assert.equal(await page.textContent("#district"), "Brickell");
  assert.equal(await page.locator("#rev-dial text").count(), 10);
  assert.equal(await page.textContent("#gear"), "1");
  assert.ok(await visible("#rev-dial"));
  await page.click("#audio");
  assert.match(await page.getAttribute("#audio", "aria-label"), /Mute/);
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => Number(document.querySelector("#kmh").textContent) > 20,
  );
  await page.keyboard.press("KeyP");
  await page.waitForSelector("#race-dialog");
  await page.keyboard.up("w");
  assert.equal(await page.textContent("#run-title"), "Paused");
  assert.ok(await visible("#resume"));
  await page.click("#resume");
  await page.keyboard.press("c");
  assert.match(await page.getAttribute("#cam", "aria-label"), /Chase/);
  await page.waitForSelector("#race.inside");
  assert.ok(!(await visible("#rev-dial")));
  assert.ok(await visible("#speed"));
  await page.click("#hold");
  await page.click("#retry");
  await page.waitForFunction(
    () => document.querySelector("#kmh").textContent === "0",
  );
  await page.click("#cam");
  await page.setViewportSize({ width: 390, height: 844 });
  const gas = page.locator('[data-control="gas"]');
  await gas.waitFor();
  const pedal = await finger('[data-control="gas"]', 1);
  const right = await finger('[data-control="right"]', 2);
  await touch("touchStart", pedal);
  await page.waitForFunction(
    () => Number(document.getElementById("kmh").textContent) > 8,
  );
  await touch("touchStart", pedal, right);
  assert.equal(await page.locator(".pedals .held").count(), 2);
  await touch("touchEnd");
  await page.waitForFunction(
    () => document.querySelectorAll(".pedals .held").length === 0,
  );
  await page.keyboard.press("r");
  await page.waitForFunction(
    () => document.getElementById("kmh").textContent === "0",
  );
  await touch("touchStart", pedal);
  await page.waitForSelector("#race-dialog");
  await touch("touchEnd");
  assert.equal(await page.textContent("#run-title"), "Run complete");
  assert.equal(await page.textContent("#passes"), "2");
  assert.ok(!(await visible("#resume")));
  assert.match(await page.textContent("#run-result"), /2 overtakes/);
  const score = await page.textContent("#score");
  assert.ok(Number(score) > 100);
  assert.equal(await page.textContent("#run-score"), score + " pts");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("gt3-brickell-best-pts")),
    score,
  );
  await page.click("#quit");
  await page.waitForSelector("#drive");
  assert.equal(await page.textContent("#paintName"), "Guards Red");
  await page.click("#drive");
  await page.waitForSelector("body.driving");
  await page.waitForFunction(
    (expected) =>
      document.getElementById("best-score").textContent === expected,
    score,
  );
  assert.equal(await page.textContent("#score"), "0");
  assert.equal(await page.textContent("#passes"), "0");
  await page.click("#audio");
  assert.match(await page.getAttribute("#audio", "aria-label"), /Turn on/);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#drive");
  assert.deepEqual(errors, []);
  console.log(
    "Drive HUD, sound, cockpit, two-finger steering, collision, restart, records and studio return passed.",
  );
} finally {
  await browser.close();
}
