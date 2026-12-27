import { build } from "vite";
import { stages, duration } from "../canyon/track.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { zipSync, strToU8 } from "three/addons/libs/fflate.module.js";
import assert from "node:assert/strict";

// Embed the shared garage Porsche, no server required. Compile a second time
// to keep the normal site's Three.js and sound modules shared between routes.
const bundle = await build({
  configFile: false,
  logLevel: "error",
  base: "./",
  publicDir: false,
  build: {
    write: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    target: "es2022",
    rolldownOptions: {
      input: "canyon/index.html",
      output: { codeSplitting: false },
    },
  },
});
const files = bundle.output;
const chunks = files.filter((f) => f.type === "chunk");
assert.equal(chunks.length, 1);
const inline = (path, mime) =>
  "data:" + mime + ";base64," + readFileSync(path).toString("base64");
let js = chunks[0].code;
const media = [
  ["/canyon/dirt.webp", "image/webp"],
  ["/canyon/salt.webp", "image/webp"],
  ["/canyon/rock.webp", "image/webp"],
  ["/tour/stand-porsche.wav", "audio/wav"],
  ["/rs.glb", "model/gltf-binary"],
];
for (const [url, mime] of media) {
  assert.ok(js.includes(url), url);
  js = js.replaceAll(url, () => inline("public" + url, mime));
}
const font = inline(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "font/woff2",
);
const style =
  "@font-face{font-family:'Inter Variable';font-weight:100 900;font-style:normal;font-display:swap;src:url(" +
  font +
  ") format('woff2')}" +
  files
    .find((f) => f.fileName.endsWith(".css"))
    .source.replace(/@font-face\s*\{[^}]*\}/g, "");
const studioCredits = readFileSync("public/credits.txt", "utf8");
const credits =
  studioCredits.split("“Lamborghini Centenario")[0] +
  studioCredits.slice(studioCredits.indexOf("DUSTWAKE / RED MESA SPRINT")) +
  ["three", "lucide", "@fontsource-variable/inter", "mediabunny"]
    .map(
      (name) =>
        "\n" +
        name +
        "\n" +
        readFileSync("node_modules/" + name + "/LICENSE", "utf8"),
    )
    .join("\n");
const timecode = (t) =>
  new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
const cues =
  stages
    .map(([t, , , line], i) =>
      [
        i + 1,
        timecode(t) +
          " --> " +
          timecode((stages[i + 1]?.[0] ?? duration) - 0.12),
        line,
      ].join("\n"),
    )
    .join("\n\n") + "\n";
const html = readFileSync("canyon/index.html", "utf8")
  .replace(
    /<link\s+rel="stylesheet"[^>]*>/,
    () => "<style>" + style + "</style>",
  )
  .replace(
    /<script\s+type="module"[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(/<link[^>]*rel="preload"[^>]*>/g, "")
  .replace(/<img[^>]*id="cover"[^>]*>/, "")
  // file:// tabs can have opaque origins, so a sibling SRT may open as a page.
  .replace(
    'href="./Voiceover.srt"',
    () =>
      'href="data:application/x-subrip;base64,' +
      Buffer.from(cues).toString("base64") +
      '"',
  )
  .replace('href="/"', 'href="https://gt3-rs-studio.vercel.app/"');
assert.ok(
  html.includes("data:image/webp") &&
    html.includes("data:audio/wav") &&
    html.includes("data:model/gltf-binary") &&
    html.includes("data:font/woff2"),
);
assert.ok(!html.includes('src="./main.js"'));
assert.ok(!html.includes("/rs.glb"));
const howTo = [
  "DUSTWAKE  /  RED MESA SPRINT  /  PORSCHE 911 GT3 RS",
  "",
  "Unzip the folder. Open Dustwake.html in a WebGL 2 browser such as Chrome, Edge, or Safari.",
  "Race starts a new sprint. Steer with A and D or the arrow keys. W boosts the throttle, S brakes, and Space uses nitro.",
  "Breakdown replays the race in 17 stages. Use the timeline to scrub or the arrow keys to step through effects.",
  "M toggles sound. N toggles narration when a device voice is available. H hides the controls. P pauses. R restarts.",
  "Choose the filmstrip button for a 9:16 video. A compatible WebCodecs browser is required. Voiceover.srt contains all 17 spoken cues.",
  "The export panel includes a model credit to copy into your post. See Credits.txt for the full license.",
  "The garage link returns to the live site and requires internet access. Some system voices may also require a connection.",
].join("\n");
const archive = zipSync(
  {
    "Dustwake.html": strToU8(html),
    "Voiceover.srt": strToU8(cues),
    "Controls.txt": strToU8(howTo),
    "Credits.txt": strToU8(credits),
  },
  { level: 6, mtime: new Date("2025-01-01T00:00:00Z") },
);
mkdirSync("dist/canyon", { recursive: true });
writeFileSync("dist/canyon/Dustwake.zip", archive);
writeFileSync("dist/canyon/Voiceover.srt", cues);
console.log(
  "Wrote dist/canyon/Dustwake.zip (" + archive.byteLength + " bytes).",
);
