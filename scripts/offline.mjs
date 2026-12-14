import { readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
const read = (path) => readFileSync("dist" + path, "utf8");
const inline = (path, mime) =>
  "data:" + mime + ";base64," + readFileSync("dist" + path).toString("base64");
// The standalone build uses an embedded model and must never request a server.
let html = read("/index.html").replace(
  /<link\b[^>]*href="\/rs\.glb"[^>]*>/g,
  "",
);
assert.ok(!html.includes("/rs.glb"));
html = html.replace(
  "<head>",
  () => "<head>\n<!--\n" + read("/credits.txt").replaceAll("--", "—") + "-->",
);
html = html.replace(
  '<script type="module" crossorigin src="',
  '<script type="module" src="',
);
html = html.replace(
  /<script type="module" src="([^"]+)"><\/script>/,
  (_, src) => {
    const js = read(src).replace("/rs.glb", () =>
      inline("/rs.glb", "model/gltf-binary"),
    );
    assert.ok(js.includes("data:model/gltf-binary"));
    return (
      '<script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>"
    );
  },
);
html = html.replace(
  /<link rel="stylesheet" crossorigin href="([^"]+)">/,
  (_, src) => {
    const css = read(src).replace(
      /url\((\/assets\/.+?\.woff2)\)/g,
      (_, font) => "url(" + inline(font, "font/woff2") + ")",
    );
    const bundled = css.replace("/miami.webp", () =>
      inline("/miami.webp", "image/webp"),
    );
    assert.ok(bundled.includes("data:image/webp"));
    return "<style>" + bundled + "</style>";
  },
);
html = html
  .replace("/studio.webp", () => inline("/studio.webp", "image/webp"))
  .replace("/signature.svg", () => inline("/signature.svg", "image/svg+xml"));
assert.ok(!/src="\//.test(html));
writeFileSync("911-GT3-RS.html", html);
