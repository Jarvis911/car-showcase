import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const load = (name) => readFileSync("dist/" + name, "utf8");
const pack = {};
const mime = {
  glb: "model/gltf-binary",
  webp: "image/webp",
  svg: "image/svg+xml",
  jpg: "image/jpeg",
};
for (const name of [
  "vaelor.webp",
  "rhaen.webp",
  "nivara.webp",
  "tianmen.webp",
  "rs.glb",
  "asphalt.jpg",
  "grain.jpg",
  "rock_face_04.jpg",
  "rock_face_04_nor.jpg",
  "mossy_rock.jpg",
  "mossy_rock_nor.jpg",
  "crest.svg",
]) {
  pack[name] =
    "data:" +
    mime[name.split(".")[1]] +
    ";base64," +
    readFileSync("dist/" + name).toString("base64");
}
const script = /<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/;
const style = /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/;
let html = load("index.html")
  .replace(
    script,
    (_, js) =>
      "<script>window.pack=" +
      JSON.stringify(pack) +
      '</script>\n<script type="module">' +
      load(js).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    style,
    (_, css) =>
      "<style>" +
      load(css).replace("../tianmen.webp", pack["tianmen.webp"]) +
      "</style>",
  )
  .replaceAll('"./crest.svg"', '"' + pack["crest.svg"] + '"')
  .replace(/<link rel="preload"[^>]*>/g, "");
mkdirSync("offline", { recursive: true });
writeFileSync("offline/Dragonfall.html", html);
const notices = [
  "three",
  "lucide",
  "@fontsource-variable/inter",
  "@fontsource-variable/cinzel",
].map(
  (lib) =>
    lib + "\n" + readFileSync("node_modules/" + lib + "/LICENSE", "utf8"),
);
const doc = load("credits.txt") + "\n" + notices.join("\n\n");
for (const path of ["offline", "dist"])
  writeFileSync(path + "/Credits.txt", doc);
