import { chromium } from "playwright";
const [test = "home", url = "http://localhost:5174/", w = 1440, h = 900] =
  process.argv.slice(2);
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: [
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.error(m.text().slice(0, 500));
  });
  p.on("pageerror", (e) => console.error(e));
  await p.goto(url);
  await p.waitForTimeout(700);
  const shot = async (n) => {
    await p.screenshot({
      path: "/tmp/df" + n + ".jpg",
      quality: 90,
      timeout: 20000,
    });
  };
  if (test === "home") {
    await shot("home");
    await p.setViewportSize({ width: 393, height: 852 });
    await p.waitForTimeout(330);
    await shot("mobile");
  } else if (test === "viewer") {
    await p.locator("[data-go=viewer]").click();
    await p.waitForSelector("body[data-view=viewer]");
    await p.waitForTimeout(700);
    await shot("model");
    await p.locator("#detail").click();
    await p.waitForTimeout(1500);
    await shot("face");
    await p.locator("#breath").click();
    await p.waitForTimeout(700);
    await shot("fire");
  } else if (test === "ride") {
    await p.locator(".intro .primary").click();
    await p.waitForSelector("body[data-view=ride]");
    await shot("start");
    for (let i = 0; i < 28; i++) {
      await p.waitForTimeout(700);
      console.log(i, await p.locator("#goal").innerText());
      if (i % 2 === 0) await shot(i);
    }
  }
} finally {
  await b.close();
}
