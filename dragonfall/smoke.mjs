import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const errors = [];
  const p = await browser.newPage({
    viewport: { width: 393, height: 852 },
    hasTouch: true,
  });
  p.setDefaultTimeout(80000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  await p.goto(process.argv[2] || "http://localhost:5174/");
  const click = (s) => p.locator(s).first().click();
  const shot = (n) =>
    p.screenshot({ path: "/tmp/check" + n + ".jpg", quality: 90 });
  await click(".portrait:nth-child(2)");
  await p.waitForTimeout(700);
  await shot("nivara");
  await click("#sound");
  await click("#map");
  await click("#close");
  await click(".intro .primary");
  await p.waitForSelector("body[data-view=ride]");
  await shot("drive");
  await click("#pause");
  await p.waitForSelector("dialog[open]");
  await click('[data-go="resume"]');
  await p.keyboard.press("Escape");
  await p.waitForSelector("dialog[open]");
  await click("[data-go=home]");
  await click(".portrait:nth-child(3)");
  await p.waitForTimeout(700);
  await shot("rhaen");
  await click("[data-go=viewer]");
  await p.waitForSelector("body[data-view=viewer]");
  await shot("dragon");
  const pressed = (id) => p.locator(id).getAttribute("aria-pressed");
  const bounds = await p.locator(".bar").boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 393);
  await click("#soar");
  assert.equal(await pressed("#soar"), "true");
  await shot("soar");
  await click("#eye");
  assert.equal(
    await p
      .locator("#eye")
      .evaluate((button) => button.classList.contains("on")),
    true,
  );
  await click("#detail");
  assert.equal(
    await p
      .locator("#eye")
      .evaluate((button) => button.classList.contains("on")),
    false,
  );
  await click("#detail");
  await click("#wings");
  assert.equal(await pressed("#soar"), "false");
  assert.equal(await pressed("#wings"), "true");
  assert.equal(await p.locator("#wings span").innerText(), "Spread wings");
  await click("#breath");
  await p.waitForTimeout(1400);
  await shot("fold");
  await click("#soar");
  assert.equal(await pressed("#wings"), "false");
  await click("#reset");
  assert.equal(await pressed("#soar"), "false");
  await click("#back");
  await p.waitForSelector("body[data-view=home]");
  console.log("Smoke test", errors);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
