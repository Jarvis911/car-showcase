import * as T from "three";

// Printed service markings stay on their respective parts as the lids move.
function print(parent, p, w, h, draw, underside = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#17191b";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#eee";
  draw(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map, roughness: 0.58 }),
  );
  mesh.position.set(...p);
  mesh.rotation.x = underside ? Math.PI / 2 : -Math.PI / 2;
  parent.add(mesh);
}
export function markings(front, fuse) {
  print(fuse, [0, 17.1, 87], 131, 61, (ctx) => {
    ctx.fillStyle = "#f4b91f";
    ctx.fillRect(9, 46, 13, 160);
    ctx.font = "bold 66px sans-serif";
    ctx.fillStyle = "#e1e2e3";
    ctx.fillText("FUSES", 55, 124);
    ctx.font = "36px monospace";
    ctx.fillText("12 V  /  FRONT", 56, 189);
  });
  print(
    fuse,
    [0, -6, 83],
    192,
    106,
    (ctx) => {
      ctx.font = "bold 24px monospace";
      ctx.fillText("F1 – F21     12 V", 16, 36);
      for (let i = 0; i < 21; i++) {
        const x = 14 + (i % 7) * 50,
          y = 59 + Math.floor(i / 7) * 58;
        ctx.strokeStyle = "#e5e4e1";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 44, 50);
        ctx.fillText(String(i + 1).padStart(2, "0"), x + 7, y + 32);
      }
      for (let i = 0; i < 6; i++) {
        const x = 386 + (i % 2) * 59,
          y = 59 + Math.floor(i / 2) * 58;
        ctx.strokeRect(x, y, 52, 50);
        ctx.fillText("K" + (i + 1), x + 9, y + 32);
      }
    },
    true,
  );
  print(front, [145, 831, 1237], 108, 59, (ctx) => {
    ctx.fillStyle = "#d3d1c9";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#15181a";
    ctx.font = "bold 47px sans-serif";
    ctx.fillText("GT3 RS", 24, 64);
    ctx.font = "27px monospace";
    ctx.fillText("FAN CONTROL   12V", 24, 113);
    ctx.fillText("992", 419, 58);
    for (let j = 0; j < 100; j++)
      ctx.fillRect(23 + j * 4.6, 135, 1 + ((j * 7) % 5) * 0.65, 85);
  });
  for (const s of [-1, 1])
    print(front, [s * 348, 805.9, 1248], 64, 31, (ctx) => {
      ctx.fillStyle = "#ffcb27";
      ctx.font = "bold 90px sans-serif";
      ctx.fillText(s > 0 ? "12 V" : "H₂O", 112, 160);
    });
}
