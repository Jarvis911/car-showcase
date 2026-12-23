import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 980, height: 670 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const part = async (name) => {
  await click("Explore parts");
  await page
    .locator("#list")
    .getByRole("button", { name, exact: true })
    .click();
  assert.equal(await page.locator("#partname").textContent(), name);
};
const back = () => click("Back to car");
const render = () =>
  page.evaluate(
    () =>
      new Promise((res) =>
        requestAnimationFrame(() => requestAnimationFrame(() => res())),
      ),
  );
const image = () =>
  page.evaluate(() =>
    document.querySelector("canvas").toDataURL("image/webp", 0.35).slice(-700),
  );
try {
  await page.goto(process.env.URL || "http://localhost:3000/");
  await page.waitForSelector("body.ready", { timeout: 60000 });
  assert.equal(await page.locator(".hotspot:visible").count(), 4);
  const initial = await image();
  await click("Guards Red");
  await render();
  assert.notEqual(initial, await image());
  await click("Hide hotspots");
  await render();
  assert.equal(await page.locator(".hotspot:visible").count(), 0);
  await click("Show hotspots");
  await click("Rear right wheel");
  await page.waitForTimeout(1100);
  await render();
  await click("Split tire");
  await page.waitForTimeout(1100);
  await render();
  await click("Brakes");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click("Refit wheel");
  await back();
  console.log("Paint, hotspots, wheel removal and tire separation passed");
  await part("Front hood");
  await click("Close hood");
  await click("Open hood");
  await click("Inspect cooling");
  await click("Wiring");
  await click("Run fans");
  await render();
  await click("Stop fans");
  await back();
  await part("Driver door");
  await click("Lower glass");
  await click("Raise glass");
  await page.locator("#actions").getByText("Cockpit").click();
  await render();
  const center = async () =>
    page.screenshot({ clip: { x: 200, y: 185, width: 480, height: 274 } });
  const straight = await center();
  // Drag the 12 o'clock band, then tap the display beside the wheel.
  await page.mouse.move(490, 213);
  await page.mouse.down();
  await page.mouse.move(611, 268);
  await page.mouse.up();
  await render();
  assert.notDeepEqual(await center(), straight);
  await page.mouse.click(750, 320);
  await render();
  await click("Chassis");
  await render();
  const turned = await center();
  await click("Steer");
  await render();
  assert.notDeepEqual(await center(), turned);
  await click("Engine data");
  await click("Gauges");
  await render();
  await click("Rev");
  await render();
  await click("Cockpit");
  await click("Controls");
  await render();
  // Touch the actual drive-mode switch on the rim, then operate the others via the toolbar.
  await page.mouse.click(746, 335);
  assert.equal(
    await page.locator("[data-control=drive]").getAttribute("title"),
    "Track",
  );
  for (const [name, value] of [
    ["PASM", "Firm"],
    ["PTV", "+1"],
    ["ESC", "Dynamic"],
  ]) {
    await click(name);
    assert.equal(
      await page
        .locator("#actions")
        .getByText(name, { exact: true })
        .getAttribute("title"),
      value,
    );
  }
  await click("Cockpit");
  await click("Passenger seat");
  await click("Screen");
  await click("Chrono");
  await click("Start");
  await click("Lap");
  assert.match(await page.locator("#message").textContent(), /Lap/);
  await click("Pause");
  await click("Reset timer");
  await click("Cockpit");
  await page
    .getByRole("button", { name: "Driver seat", exact: true })
    .waitFor();
  await back();
  console.log("Hood, cooling, wiring, driver door and cockpit passed");
  await part("Flat-six engine");
  await render();
  await click("Intake");
  await page.locator("#throttle").fill("90");
  await render();
  assert.equal(await page.locator("#opening").textContent(), "90%");
  await click("Refit intake");
  await render();
  const covered = await image();
  await click("Cutaway");
  await render();
  const cutaway = await image();
  assert.notEqual(cutaway, covered);
  await click("Run engine");
  await render();
  assert.notEqual(await image(), cutaway);
  await click("Stop engine");
  await click("Cam drive");
  await page.locator("#crank").fill("180");
  await render();
  assert.equal(await page.locator("#angle").textContent(), "180°");
  await click("Timing");
  await click("Cylinder 3");
  await render();
  assert.equal(await page.locator("#angle").textContent(), "480°");
  assert.equal(await page.locator("#firePin").textContent(), "3");
  await page.locator("#crank").press("ArrowRight");
  await render();
  assert.equal(await page.locator("#angle").textContent(), "481°");
  await click("Covers");
  assert(await page.locator("#timing").isHidden());
  await click("Rear deck");
  await click("Run fans");
  await click("Stop fans");
  await click("Bay view");
  await click("Run engine");
  await render();
  await click("Stop engine");
  await click("Wide view");
  await click("Close deck");
  await click("Lift deck");
  await click("View engine");
  await click("Cutaway");
  await click("Rear deck");
  await click("Close deck");
  await back();
  await part("Rear wing");
  await click("Flatten wing");
  await back();
  await part("Lighting");
  await click("Taillights");
  await click("Lights off");
  await back();
  console.log("Engine, deck, wing and lighting passed");
  await click("Dark studio");
  await click("Specs");
  const specifications = page.getByRole("dialog", {
    name: "Specifications",
    exact: true,
  });
  await specifications.waitFor();
  assert.match(await specifications.textContent(), /525 PS/);
  await click("Close");
  await click("Next view");
  await click("Previous view");
  await click("Auto-rotate");
  await render();
  await click("Stop rotation");
  await click("Reset view");
  const photo = page.waitForEvent("download");
  await click("Save photo");
  const download = await photo;
  assert.equal(download.suggestedFilename(), "911-GT3-RS.png");
  assert.ok(fs.statSync(await download.path()).size > 10000);
  console.log("Studio, views and PNG capture passed");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Light studio");
  await render();
  for (const el of await page.locator("button:visible").all()) {
    const b = await el.boundingBox();
    if (b)
      assert.ok(
        b.x >= 0 && b.x + b.width <= 391,
        (await el.getAttribute("aria-label")) || (await el.textContent()),
      );
  }
  await part("Front left wheel");
  await click("Split tire");
  await back();
  await page.evaluate(() => {
    location.hash = "cockpit";
  });
  await page.waitForSelector("#actions button");
  await click("Passenger seat");
  await click("Screen");
  await click("Chassis");
  for (const el of await page.locator("#actions button").all()) {
    const rect = await el.boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= 390);
  }
  await click("Engine data");
  await click("Gauges");
  await click("Cockpit");
  await click("Driver seat");
  await back();
  console.log("Mobile controls, cockpit link, displays and seat recall passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
