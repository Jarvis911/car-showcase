import * as T from "three";
import { finishes, kit, tau, X, Z, up } from "../engine/parts.js";
import { component } from "../engine/castings.js";
import { sparkPlug } from "../engine/ignition.js";

// Enlarged service study in millimetres. Terminal count, jacket colours
// and winding arrangement are illustrative and are not a vehicle pinout.
export function wiring(id) {
  const m = finishes(),
    root = new T.Group();
  const [n, accent] = {
    porsche: [3, 0xce1424],
    centenario: [4, 0xe6ad30],
    laferrari: [4, 0xcf2624],
    p1: [3, 0xff6a11],
    supra: [2, 0x2787c0],
  }[id];
  const latch = m.red.clone();
  latch.color.setHex(accent);
  const accents = [m.wire, m.rubber, m.teal, m.ceramic],
    width = n * 5 + 6;
  function part(name, travel, fn) {
    const p = component(root, name, travel),
      k = kit(p, m);
    fn(k);
    k.finish();
    return p;
  }
  function rim(k, mat, x, w, h, l, t) {
    for (const s of [-1, 1]) {
      k.box(mat, [x, (s * (h - t)) / 2, 0], [l, t, w], t * 0.35);
      k.box(mat, [x, 0, (s * (w - t)) / 2], [l, h - t, t], t * 0.35);
    }
  }
  const coilCase = part("Ignition coil", [-14, 0, 0], (k) => {
    k.box(m.polymer, [-45, -4, 0], [44, 33, 40], 6);
    for (const a of [-1, 1]) {
      k.box(m.iron, [-45, -9, a * 20], [37, 3, 4], 1);
      for (let j = 0; j < 4; j++)
        k.box(m.black, [-58 + j * 8, -2, a * 20], [4, 21, 2], 0.8);
    }
    k.box(m.black, [-45, 11, 0], [40, 6, 37], 3);
    k.box(m.iron, [-45, 14, 0], [30, 1.5, 27], 0.7);
    for (let i = 0; i < 5; i++)
      k.box(latch, [-55 + i * 3, 15, 0], [1.3, 0.6, 19 - i * 2]);
    k.cyl(m.steel, [-45, -22, 0], 17, 7);
    for (const d of [-1, 1]) k.bolt([-45 + 15 * d, 13, 14 * d], up, 2);
    k.box(m.polymer, [-68, -12, 0], [23, 8, 20], 3);
    k.cyl(m.zinc, [-76, -12, 0], 9.6, 9);
    k.bolt([-76, -7, 0], up, 5);
    k.cyl(m.iron, [-45, -37, 0], 7, 32);
    for (const y of [-48, -26]) k.cyl(m.black, [-45, y, 0], 12, 3);
    const coil = Array.from({ length: 501 }, (_, i) => [
      -45 + 9 * Math.sin((i * tau) / 16),
      -46 + i * 0.038,
      9 * Math.cos((i * tau) / 16),
    ]);
    k.pipe(m.copper, 0.31, coil, 500, 7);
    k.pipe(m.copper, 0.54, [coil.at(-1), [-33, -25, 0], [-30, -18, 0]]);
    k.cyl(m.steel, [-45, -55, 0], 5, 14);
    // Sectioned insulating jacket reveals the primary winding.
    k.add(
      m.rubber,
      new T.CylinderGeometry(13, 12, 28, 48, 1, true, 1.52, 3.46),
      [-45, -37, 0],
    );
    k.cyl(m.black, [-45, -53, 0], 12, 8);
    for (let i = 0; i < 4; i++)
      k.ring(m.polymer, [-45, -50 - i * 2, 0], 12, 0.85, up);
  });
  if (typeof document !== "undefined") {
    const plate = document.createElement("canvas");
    plate.width = 512;
    plate.height = 384;
    const ctx = plate.getContext("2d");
    ctx.fillStyle = "#c7c6bb";
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = "#1b1c20";
    ctx.font = "bold 63px monospace";
    ctx.fillText(
      {
        porsche: "4.0 H6",
        supra: "2JZ-GTE",
        centenario: "L539",
        laferrari: "F140 FE",
        p1: "M838TQ",
      }[id],
      25,
      78,
    );
    ctx.font = "40px monospace";
    ctx.fillText("IGNITION   12V", 25, 139);
    ctx.fillRect(26, 167, 457, 6);
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("HIGH VOLTAGE", 105, 224);
    ctx.beginPath();
    ctx.moveTo(22, 240);
    ctx.lineTo(57, 183);
    ctx.lineTo(93, 240);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ecbc23";
    ctx.font = "bold 40px monospace";
    ctx.fillText("!", 45, 231);
    ctx.fillStyle = "#292c31";
    for (let i = 0; i < 66; i++)
      ctx.fillRect(
        26 + i * 7,
        267,
        2 + ((i * 7 + id.charCodeAt(i % id.length)) % 5),
        84,
      );
    const map = new T.CanvasTexture(plate);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const label = new T.Mesh(
      new T.PlaneGeometry(17, 12.75),
      new T.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0.18 }),
    );
    label.position.set(-37.4, 15, 0);
    label.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    coilCase.add(label);
  }
  const ceramic = part("Spark plug", [-14, -48, 0], (k) =>
    sparkPlug(k, m, -121, 0),
  );
  ceramic.position.x = -45;
  part("Receptacle", [-9, 0, 0], (k) => {
    k.box(m.black, [-22, 0, 0], [8, 17, width + 1], 2);
    rim(k, m.polymer, -12, width, 16, 19, 2);
    rim(k, m.iron, -3, width + 1, 17, 2, 2.4);
    k.box(m.black, [-9, 9, 0], [7, 3, 8], 1);
    for (let j = 0; j < n; j++) {
      const z = (j - (n - 1) / 2) * 5;
      k.box(m.iron, [-17, 0, z], [3, 8, 4.1], 0.6);
      k.box(m.brass, [-7, 0, z], [20, 1.2, 2.05], 0.22);
      k.box(m.chrome, [1, 0, z], [4, 0.94, 1.83], 0.2);
    }
  });
  part("Weather seal", [8, 0, 0], (k) => {
    rim(k, m.teal, 1, width - 4, 11.7, 5, 1.4);
    for (const x of [-1, 1, 3]) rim(k, m.teal, x, width - 3, 12.6, 1, 1.3);
  });
  part("Connector housing", [23, 0, 0], (k) => {
    rim(k, m.black, 10, width + 2, 17, 17, 2);
    rim(k, m.polymer, 17, width + 3, 18, 4, 2.4);
    rim(k, m.iron, 4, width + 2.7, 18, 1.6, 2);
    for (const d of [-1, 1])
      k.box(m.polymer, [9, 1, d * (width / 2 + 1)], [14, 4, 1.7], 0.5);
    k.box(m.polymer, [12, 10.4, 0], [14, 2.5, 8], 1);
    for (let j = 0; j < 5; j++)
      k.box(m.iron, [10 + j * 2, 11.9, 0], [1, 0.75, 7], 0.23);
  });
  part("Locking tab", [23, 18, 0], (k) => {
    k.box(latch, [6, 12, 0], [4, 2, 13], 0.45);
    for (const d of [-1, 1]) {
      k.box(latch, [1, 11, d * 5.6], [14, 2, 1.8], 0.4);
      k.box(latch, [-5, 9, d * 5.6], [2, 4, 1.8], 0.5);
    }
  });
  // Secondary terminal retainer. The open comb slips over the crimp barrels.
  part("Terminal retainer", [29, -14, 0], (k) => {
    k.box(m.iron, [11, -4, 0], [2.1, 1.6, width - 5], 0.42);
    for (let j = 0; j <= n; j++) {
      const z = (j - n * 0.5) * 5;
      k.box(m.polymer, [11, -0.53, z], [2, 6, 1.03], 0.38);
      k.box(m.iron, [11, 2.4, z], [2.1, 1.3, 1.21], 0.32);
    }
    k.box(latch, [11, -4.86, 0], [2.26, 0.7, 5.1], 0.2);
  });
  for (let j = 0; j < n; j++) {
    const z = (j - (n - 1) / 2) * 5;
    const pin = part("Terminal " + (j + 1), [36, 0, z * 0.6], (k) => {
      rim(k, m.brass, 6, 3.4, 3.2, 10, 0.42);
      k.box(m.copper, [7, -0.83, 0], [9, 0.32, 2.4], 0.1, [0, 0, 0.086]);
      k.box(m.brass, [9, 1.89, 0], [4, 0.4, 2.4], 0.12, [0, 0, 0.24]);
      k.cyl(m.brass, [13, 0, 0], 1.58, 5, X, 12);
      for (const x of [12, 14, 16])
        k.ring(m.chrome, [x, 0, 0], 1.49, 0.25, [1, 0, 0], 16);
      k.cyl(m.teal, [19, 0, 0], 1.84, 6, X, 20);
      for (const x of [17, 19, 21])
        k.ring(m.teal, [x, 0, 0], 1.93, 0.39, [1, 0, 0], 18);
    });
    pin.position.z = z;
    const conductor = part("Wire " + (j + 1), [46, 0, z * 0.6], (k) => {
      for (let strand = 0; strand < 19; strand++) {
        const R = strand === 0 ? 0 : strand <= 6 ? 0.3 : 0.59,
          angle = strand * (strand <= 6 ? tau / 6 : tau / 12);
        const points = Array.from({ length: 15 }, (_, a) => [
          15 + a * 0.88,
          R * Math.sin(angle + a * 0.11),
          R * Math.cos(angle + a * 0.11),
        ]);
        k.pipe(m.copper, 0.143, points, 14, 10);
        k.cyl(m.copper, points[0], 0.143, 0.025, X, 10);
      }
      k.cyl(accents[j], [26, 0, 0], 1.36, 0.05, X, 22);
      k.cyl(m.iron, [25.96, 0, 0], 0.82, 0.055, X, 22);
      const path = k.pipe(
        accents[j],
        1.37,
        [
          [26, 0, 0],
          [32, 0, 0],
          [39, 1 + j, 0],
          [52, 3 - j, -0.31 * z],
          [68, -3, -0.6 * z],
          [84, -7, -0.7 * z],
        ],
        28,
        14,
      );
      if (j === 0 || j === 2) {
        const frames = path.computeFrenetFrames(46, false);
        const tracer = Array.from({ length: 47 }, (_, a) =>
          path
            .getPointAt(a / 46)
            .addScaledVector(frames.normals[a], 1.3 * Math.cos(a * 0.11))
            .addScaledVector(frames.binormals[a], 1.3 * Math.sin(a * 0.11))
            .toArray(),
        );
        k.pipe(j ? m.zinc : m.iron, 0.122, tracer, 46, 6);
      }
      for (const t of [0.05, 0.085, 0.48])
        k.band(j === 1 ? m.zinc : m.iron, path, t, 1.42, 0.61);
    });
    conductor.position.z = z;
  }
  part("Braided loom", [46, 0, 0], (k) => {
    const line = k.pipe(
      m.black,
      5.2,
      [
        [64, -2, 0],
        [82, -7, 0],
        [99, -6, 0],
        [118, 4, -3],
        [125, 8, -8],
      ],
      56,
      24,
    );
    const frame = line.computeFrenetFrames(80, false);
    for (const d of [-1, 1])
      for (let j = 0; j < 13; j++) {
        const pts = Array.from({ length: 81 }, (_, i) => {
          const a = d * i * 0.2 + (j * tau) / 13,
            r = 5.3 + 0.15 * Math.cos(i * 2.6) * d;
          return line
            .getPointAt(i / 80)
            .addScaledVector(frame.normals[i], r * Math.sin(a))
            .addScaledVector(frame.binormals[i], r * Math.cos(a))
            .toArray();
        });
        k.pipe(d > 0 ? m.iron : m.polymer, 0.48, pts, 80, 5);
      }
    for (const t of [0.04, 0.11, 0.82, 0.89, 0.96])
      k.band(m.rubber, line, t, 6.48, 4);
    k.band(latch, line, 0.79, 6.4, 1.4);
  });
  return { root, n };
}
