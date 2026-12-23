import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
    "--disable-gpu-watchdog",
  ],
});
const errors = [];
const url = process.env.URL || "http://localhost:3000/";
const ids = process.argv.slice(2);
try {
  const page = await browser.newPage({
    viewport: { width: 820, height: 540 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.setDefaultTimeout(120000);
  const click = (s) => page.locator(s).click();
  const changed = async () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              resolve(
                document.querySelector("#viewport").toDataURL("image/jpeg", 0.2)
                  .length,
              ),
            ),
          ),
        ),
    );
  for (const id of ids.length
    ? ids
    : ["laferrari", "p1", "centenario", "supra"]) {
    await page.goto(url + "?car=" + id + "#hood", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector("main.showroom.ready");
    assert.equal(await page.locator("#inventory a").count(), 5);
    assert.equal(
      await page
        .locator("#viewport")
        .evaluate((el) => getComputedStyle(el).opacity),
      "1",
    );
    const save = async (part) => {
      if (process.env.CAPTURE)
        await page.screenshot({
          path: process.env.CAPTURE + "/" + id + "-" + part + ".jpg",
        });
    };
    await save("hood");
    await click("#inspect");
    await click("[data-part=bay]");
    await save("bay");
    await click("#stand");
    const full = await changed();
    const view = page.locator("#engineView");
    await view.selectOption("timing");
    await page.locator("#crank").fill("119");
    assert.notEqual(await changed(), full);
    await view.selectOption("spark");
    await page.locator("#crank").fill("217");
    assert.equal(await page.locator("#degrees").textContent(), "217°");
    assert.notEqual(await changed(), full);
    await view.selectOption("gas");
    assert.notEqual(await changed(), full);
    await view.selectOption("all");
    await click("#layer");
    await click("#layer");
    const cut = await changed();
    assert.notEqual(full, cut);
    await page.locator("#crank").fill("173");
    assert.notEqual(await changed(), cut);
    await click("#run");
    assert.equal(await page.locator("#run").innerText(), "Pause");
    await click("#exit");
    await click("#inspect");
    await click("[data-part=wheel0]");
    const rim = await changed();
    await click("#split");
    assert.notEqual(await changed(), rim);
    await click("#exit");
    await click("#view");
    await click("[data-view=cockpit]");
    const wheel = await changed();
    await page.locator("#steer").fill("-75");
    assert.notEqual(await changed(), wheel);
    await click("#center");
    assert.equal(await page.locator("#steer").inputValue(), "0");
    await click("#exit");
    await page.setViewportSize({ width: 390, height: 844 });
    await save("mobile");
    await click(".choose");
    assert(await page.locator("#inventory").isVisible());
    await page.setViewportSize({ width: 820, height: 540 });
    console.log(id, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
