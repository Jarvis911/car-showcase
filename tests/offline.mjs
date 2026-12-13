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
  page.on("pageerror", (e) => console.log("error", e.message.slice(0, 250)));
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
  console.log("Offline viewer and all four initial hotspots passed");
} finally {
  await browser.close();
}
