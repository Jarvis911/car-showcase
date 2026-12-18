import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: [
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const mobile = process.env.MOBILE === "1";
  const errors = [];
  const p = await browser.newPage({
    hasTouch: mobile,
    viewport: mobile
      ? { width: 393, height: 852 }
      : { width: 900, height: 580 },
  });
  p.setDefaultTimeout(160000);
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    if (["warning", "error"].includes(m.type()))
      console.error(m.text().slice(0, 380));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  // Replace the animation clock with a deterministic stepper for test snapshots only.
  await p.route("**/src/engine.js*", async (r) => {
    const response = await r.fetch();
    let body = await response.text();
    const render = /renderer\.render\(scene,\s*camera\)/;
    body = body.replace(
      render,
      `window.step=(n)=>{for(let j=0;j<n;j++){t+=1/60;trip.frame(1/60,t)} window.distance=camera.position.toArray(); renderer.render(scene,camera)}; if(!studio){window.step(0);return} renderer.render(scene,camera)`,
    );
    await r.fulfill({ response, body });
  });
  await p.goto("http://localhost:5174/");
  await p.locator(".intro .primary").click();
  await p.waitForSelector("body[data-view=ride]");
  await p.waitForFunction(() => window.step !== undefined);
  const stunts = process.env.STUNTS === "1";
  if (stunts) {
    await p.keyboard.press("t");
    if ((await p.locator("#tempo").getAttribute("aria-pressed")) !== "true")
      throw Error("Quarter speed was not enabled");
    await p.keyboard.press("t");
    await p.keyboard.press("h");
    if (await p.locator("header").isVisible())
      throw Error("Controls still visible");
  }
  let prev = 0;
  for (const f of process.argv.length > 2
    ? process.argv.slice(2).map(Number)
    : stunts
      ? [360, 457, 480, 506, 760, 781, 805, 835, 952, 1488, 2325, 2368, 2448]
      : [
          21, 352, 392, 441, 467, 523, 636, 825, 939, 1175, 1330, 1525, 1786,
          1942, 2170, 2370, 2760,
        ]) {
    await p.evaluate((n) => window.step(n), f - prev);
    if (stunts && (f === 760 || f === 2325)) {
      if (mobile) {
        await p.keyboard.press("h");
        await p
          .locator(f === 760 ? '[data-roll="1"]' : '[data-roll="-1"]')
          .tap();
        await p.keyboard.press("h");
      } else await p.keyboard.press(f === 760 ? "e" : "q");
    }
    prev = f;
    await p.waitForTimeout(100);
    console.log(
      f,
      await p.locator("#hud").getAttribute("data-mode"),
      await p.evaluate(() => window.distance),
    );
    await p.screenshot({
      path: (mobile ? "/tmp/phone" : "/tmp/ride") + f + ".jpg",
      quality: 89,
    });
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
