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
const cars = {
  centenario: "Lamborghini",
  laferrari: "Ferrari",
  p1: "McLaren",
  supra: "Toyota",
  porsche: "Porsche",
};
const url = process.env.URL || "http://localhost:3000/";
const images = new Set();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [car, make] of Object.entries(cars)) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url + "?car=" + car, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("body.ready .choose img.brand");
    const brand = page.locator(".choose img.brand");
    const src = await brand.evaluate(async (el) => {
      await el.decode();
      return el.src;
    });
    assert.match(src, /^data:image\/svg\+xml/);
    assert.equal(await brand.getAttribute("alt"), make);
    images.add(src);
    const check = async () => {
      const rect = await page.locator("header").evaluate((h) => {
        const bounds = (s) => h.querySelector(s).getBoundingClientRect();
        const logo = bounds(".brand"),
          toggle = bounds(".choose"),
          tools = bounds(".tools");
        return [
          logo.width,
          logo.height,
          tools.left - toggle.right,
          innerWidth - tools.right,
        ];
      });
      assert(
        rect[0] > 65 && rect[1] > 4 && rect[2] >= 0 && rect[3] >= 0,
        make + " " + rect,
      );
    };
    const shot = async (suffix) => {
      if (process.env.SHOTS)
        await page.screenshot({
          clip: {
            x: 0,
            y: 0,
            width: suffix === "desktop" ? 355 : 375,
            height: 95,
          },
          path: process.env.SHOTS + "/" + car + "-" + suffix + ".png",
        });
    };
    await check();
    await shot("desktop");
    await page.evaluate(() => document.querySelector("#night, #theme").click());
    await page.waitForSelector("body.dark");
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 812 });
      await check();
    }
    await shot("phone");
    await page.locator(".choose").click();
    assert.equal(
      await page.locator("#inventory [aria-current]").getAttribute("href"),
      "?car=" + car,
    );
    await page.keyboard.press("Escape");
    assert(await page.locator("#inventory").isHidden());
    assert.deepEqual(errors, []);
    console.log(make, "passed");
  }
  assert.equal(images.size, 5);
} finally {
  await browser.close();
}
