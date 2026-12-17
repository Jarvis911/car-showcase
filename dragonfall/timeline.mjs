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
  const p = await browser.newPage({ viewport: { width: 900, height: 580 } });
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.error(m.text().slice(0, 380));
  });
  p.on("pageerror", console.error);
  // Replace the animation clock with a deterministic stepper for test snapshots only.
  await p.route("**/src/engine.js*", async (r) => {
    const response = await r.fetch();
    let body = await response.text();
    const render = /renderer\.render\(scene,\s*camera\)/;
    body = body.replace(
      render,
      `window.step=(n)=>{for(let j=0;j<n;j++){t+=1/60;trip.frame(1/60,t)} renderer.render(scene,camera)}; if(!studio){window.step(0);return} renderer.render(scene,camera)`,
    );
    await r.fulfill({ response, body });
  });
  await p.goto("http://localhost:5174/");
  await p.locator(".intro .primary").click();
  await p.waitForSelector("body[data-view=ride]");
  await p.waitForFunction(() => window.step !== undefined);
  let prev = 0;
  for (const f of [
    6, 216, 426, 484, 512, 561, 627, 669, 705, 766, 826, 904, 1260, 1826, 2950,
  ]) {
    await p.evaluate((n) => window.step(n), f - prev);
    prev = f;
    await p.waitForTimeout(100);
    console.log(
      f,
      await p.locator("#goal").innerText(),
      await p.locator("#meter div").getAttribute("style"),
    );
    await p.screenshot({ path: "/tmp/ride" + f + ".jpg", quality: 89 });
  }
} finally {
  await browser.close();
}
