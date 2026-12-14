import * as T from "three";
import { batch } from "./mechanics";

const tau = Math.PI * 2;
const two = (n) => String(n).padStart(2, "0");
export function elapsedText(ms) {
  const t = Math.floor(ms / 10);
  return (
    two(Math.floor(t / 6000)) +
    ":" +
    two(Math.floor(t / 100) % 60) +
    "." +
    two(t % 100)
  );
}

export function stopwatch(root, parts) {
  const casework = (parts.chrono = new T.Group());
  root.add(casework);
  casework.position.set(0.00035, 0.8624, 0.6418);
  casework.rotation.x = 0.315;
  const face = document.createElement("canvas");
  face.width = face.height = 512;
  const ctx = face.getContext("2d");
  const map = new T.CanvasTexture(face);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const dial = new T.Mesh(
    new T.CircleGeometry(0.0305, 96),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  dial.rotation.y = Math.PI;
  dial.position.z = -0.0024;
  casework.add(dial);
  const bezel = batch(casework);
  const metal = new T.MeshStandardMaterial({
    color: 0x939599,
    metalness: 0.87,
    roughness: 0.24,
  });
  bezel.ring(metal, [0, 0, -0.0029], 0.0302, 0.00065, [0, 0, 0]);
  bezel.cyl(metal, [0, 0, -0.0047], 0.002, 0.0013, 32, [Math.PI / 2, 0, 0]);
  bezel.finish();
  const needle = new T.Mesh(
    new T.BoxGeometry(0.00078, 0.031, 0.0004),
    new T.MeshBasicMaterial({ color: 0xff2a3a, toneMapped: false }),
  );
  needle.geometry.translate(0, 0.0103, 0);
  needle.position.z = -0.0039;
  casework.add(needle);
  ctx.translate(256, 256);
  const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, 256);
  bg.addColorStop(0, "#202229");
  bg.addColorStop(0.85, "#101115");
  bg.addColorStop(1, "#020306");
  ctx.fillStyle = bg;
  ctx.fillRect(-256, -256, 512, 512);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f2f4f8";
  for (let i = 0; i < 60; i++) {
    ctx.save();
    ctx.rotate((i * tau) / 60);
    const major = i % 5 === 0;
    ctx.fillRect(major ? -3 : -1.2, -239, major ? 6 : 2.4, major ? 28 : 13);
    ctx.restore();
    if (major) {
      ctx.font = "600 31px sans-serif";
      ctx.fillText(
        two(i || 60),
        181 * Math.sin((i * tau) / 60),
        -181 * Math.cos((i * tau) / 60),
      );
    }
  }
  ctx.font = "italic 900 28px sans-serif";
  ctx.fillText("GT3 RS", 0, -95);
  ctx.font = "500 13px sans-serif";
  ctx.fillText("S P O R T   C H R O N O", 0, -67);
  let base = 0,
    start = null,
    lapStart = 0,
    lap = null,
    last;
  const elapsed = (now) =>
    base + (start === null ? 0 : Math.max(0, now - start));
  function update(now) {
    const ms = elapsed(now);
    needle.rotation.z = (ms / 60000) * tau;
    const value = elapsedText(ms);
    if (last === value) return;
    last = value;
    ctx.fillStyle = "#040508";
    ctx.fillRect(-110, 49, 220, 59);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 39px monospace";
    ctx.fillText(value, 0, 80);
    map.needsUpdate = true;
  }
  update(0);
  return {
    get running() {
      return start !== null;
    },
    get lap() {
      return lap;
    },
    toggle(now) {
      if (start === null) start = now;
      else {
        base = elapsed(now);
        start = null;
      }
      update(now);
    },
    split(now) {
      const total = elapsed(now);
      lap = elapsedText(total - lapStart);
      lapStart = total;
    },
    reset() {
      start = null;
      base = lapStart = 0;
      lap = null;
      update(0);
    },
    update,
  };
}
