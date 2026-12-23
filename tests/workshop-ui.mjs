import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: [
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--use-gl=angle",
    "--use-angle=gl-egl",
    "--disable-dev-shm-usage",
    "--disable-gpu-watchdog",
  ],
});
const url = process.env.OFFLINE
  ? "http://localhost/911-GT3-RS.html"
  : process.env.URL || "http://localhost:3000/";
const errors = [];
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  if (process.env.OFFLINE) {
    await page.context().setOffline(true);
    await page.route(url + "**", (route) =>
      route.fulfill({ path: "911-GT3-RS.html", contentType: "text/html" }),
    );
  }
  page.setDefaultTimeout(150000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 400));
  });
  const cars =
    process.argv.length > 2
      ? process.argv.slice(2)
      : ["porsche", "supra", "centenario", "laferrari", "p1"];
  for (const id of cars) {
    const mobile = id === "p1" || id === "supra";
    await page.setViewportSize(
      mobile ? { width: 375, height: 812 } : { width: 1060, height: 710 },
    );
    await page.goto(url + "?car=" + id + "#engine/workshop", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector("#workshop[open]");
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + id + ".jpg",
        quality: 92,
      });
    if (id === "p1" || id === "centenario") {
      await page.locator("#benchLight").click();
      await page.locator("#benchLens").click();
      const box = await page.locator("#benchCanvas").boundingBox();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.click(x, y);
      assert.match(await page.locator("#benchFocus").innerText(), /locked/);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 65, y + 12, { steps: 3 });
      await page.mouse.up();
      assert.match(await page.locator("#benchFocus").innerText(), /locked/);
      await page.locator("#benchClean").click();
      await page.waitForSelector("#workshop.clean");
      if (id === "p1") await page.keyboard.press("h");
      else await page.mouse.click(x, y);
      await page.waitForSelector("#benchLight");
      await page.locator("#benchLens").click();
    }
    const count = await page.evaluate(async () => {
      const $ = (s) => document.querySelector(s);
      const check = (ok, why) => {
        if (!ok) throw Error(why);
      };
      const draw = () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        );
      const click = (s) => $(s).click();
      function select(s, match) {
        const option = [...$(s).options].find((o) => match.test(o.text));
        check(option, "Missing " + match);
        $(s).value = option.value;
        $(s).dispatchEvent(new Event("change"));
      }
      const count = $("#benchBolt").length;
      check(count > 200, "Missing hardware");
      select("#benchPart", /gasket/);
      click("#benchSolo");
      await draw();
      click("#benchSolo");
      click("#benchRemove");
      check($("#partCount").textContent === "1 removed", "Removal failed");
      click("[data-tab=bolts]");
      click("#benchHead");
      click("#benchUndo");
      await draw();
      check($("#benchLift").value === "100", "Extraction failed");
      click("#benchMacro");
      await draw();
      click("#benchFitAll");
      check($("#benchLift").value === "0", "Hardware refit failed");
      click("[data-tab=wiring]");
      click("#benchPins");
      await draw();
      select("#benchPart", /Wire 1/);
      click("#benchSolo");
      await draw();
      click("[data-tab=cycle]");
      click("#benchChamber");
      click("[data-phase='2']");
      await draw();
      check(
        $("#benchSubject").textContent.startsWith("Intake"),
        "Stroke mismatch",
      );
      click("#benchPlay");
      await draw();
      click("#benchPlay");
      check($("#benchAngle").value !== "433", "Animation stopped");
      click("[data-tab=workshop]");
      click("#benchReset");
      check(
        $("#partCount").textContent.endsWith(" parts"),
        "Assembly reset failed",
      );
      check(
        $("#workshop").scrollWidth <= $("#workshop").clientWidth + 1,
        "Horizontal overflow",
      );
      click("#benchClose");
      return count;
    });
    await page.waitForSelector("#workshop", { state: "detached" });
    assert.deepEqual(errors, []);
    console.log(id, count, "fasteners, controls passed");
  }
} finally {
  await browser.close();
}
