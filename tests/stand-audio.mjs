import { chromium } from "playwright";
import { existsSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
});
try {
  const page = await browser.newPage();
  await page.goto(
    (process.env.URL || "http://127.0.0.1:3000/") + "credits.txt",
  );
  for (const id of ["porsche", "supra", "centenario", "p1", "laferrari"]) {
    const data = await page.evaluate(async (id) => {
      const { bank, soundStage } = await import("/src/workshop/exhaust.js");
      const { dynamics } = await import("/src/workshop/motors.js");
      const ctx = new OfflineAudioContext(2, 32000 * 8, 32000);
      const signal = soundStage(
        ctx,
        id,
        await ctx.decodeAudioData((await bank(id)).slice(0)),
        0,
      );
      const model = dynamics(id);
      for (let i = 0; i < 470; i++) {
        const t = i / 60;
        const s = model.advance(
          1 / 60,
          t < 2.1
            ? 0
            : t < 3.4
              ? 0.34
              : t < 4.76
                ? 1
                : t < 6.2
                  ? 0
                  : t < 6.65
                    ? 0.84
                    : 0,
        );
        signal.update(s, 0.68, 0, 1, t);
      }
      signal.stop(7.84);
      const b = await ctx.startRendering(),
        l = b.getChannelData(0),
        r = b.getChannelData(1);
      let peak = 0;
      const rms = [],
        raw = new Int16Array(b.length * 2);
      for (let i = 0; i < l.length; i++) {
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
        raw[2 * i] = l[i] * 32767;
        raw[2 * i + 1] = r[i] * 32767;
        const j = Math.floor(i / 16000);
        rms[j] = (rms[j] || 0) + (l[i] ** 2 + r[i] ** 2) / 32000;
      }
      let bytes = new Uint8Array(raw.buffer),
        s = "";
      for (let i = 0; i < bytes.length; i += 24000)
        s += btoa(String.fromCharCode(...bytes.slice(i, i + 24000)));
      return { rms: rms.map(Math.sqrt), peak, raw: s };
    }, id);
    console.log(
      id,
      data.peak.toFixed(3),
      data.rms.map((x) => x.toFixed(3)).join(" "),
    );
    if (process.env.OUT)
      writeFileSync(
        process.env.OUT + "/" + id + "-test.raw",
        Buffer.from(data.raw, "base64"),
      );
    assert(
      data.peak < 0.99 &&
        data.peak > 0.13 &&
        data.rms.slice(2, -1).every((x) => x > 0.011),
    );
  }
} finally {
  await browser.close();
}
