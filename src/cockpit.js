import * as T from "three";
import { batch } from "./mechanics";

const white = "#f7f8fa",
  gray = "#b6bec9",
  red = "#ff3047";
const deg = Math.PI / 180;

function surface(mesh, width, height, scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  mesh.material = new T.MeshBasicMaterial({
    map,
    toneMapped: false,
    side: T.DoubleSide,
  });
  return ctx;
}

// Project the markings onto the original screens, including the curved wings
// of the instrument binnacle. From the driver's seat, X decreases to the right.
function project(mesh, left, top, width, height) {
  mesh.updateWorldMatrix(true, false);
  const pos = mesh.geometry.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
  const p = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    uv.setXY(i, (left - p.x) / width, 1 - (top - p.y) / height);
  }
  mesh.geometry.setAttribute("uv", uv);
}

function text(
  ctx,
  value,
  x,
  y,
  size,
  color = white,
  weight = 600,
  align = "center",
) {
  ctx.font = weight + " " + size + "px sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
function line(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function arc(ctx, x, y, r, from, to, thickness, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, (from - 90) * deg, (to - 90) * deg);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();
}

const tachAngle = (rpm) => (-135 + rpm * 0.027) * deg;
function tachometer(root, meshes) {
  // The imported needle and its counterweight turn above a fixed dial.
  meshes[163].material = new T.MeshStandardMaterial({
    color: 0x16181e,
    metalness: 0.42,
    roughness: 0.32,
    side: T.DoubleSide,
  });
  const dial = new T.Mesh(new T.CircleGeometry(0.0453, 96));
  dial.rotation.set(0.11, Math.PI, 0);
  dial.position.set(0.3447, 0.811, 0.442);
  root.add(dial);
  meshes[125].material = new T.MeshBasicMaterial({
    color: 0xff3025,
    side: T.DoubleSide,
    toneMapped: false,
  });
  meshes[126].material = new T.MeshStandardMaterial({
    color: 0x28292f,
    metalness: 0.55,
    roughness: 0.35,
  });
  const ctx = surface(dial, 512, 512);
  ctx.translate(256, 256);
  const face = ctx.createRadialGradient(0, 0, 55, 0, 0, 256);
  face.addColorStop(0, "#08090c");
  face.addColorStop(0.78, "#25282e");
  face.addColorStop(1, "#101216");
  line(ctx, -256, -256, 512, 512, face);
  arc(ctx, 0, 0, 250, -180, 180, 6, "#9a9b9e");
  arc(ctx, 0, 0, 215, 108, 136, 40, "#db1528");
  for (let i = 0; i <= 50; i++) {
    const a = tachAngle(i * 200);
    ctx.save();
    ctx.rotate(a);
    line(
      ctx,
      -(i % 5 ? 1.7 : 3.5),
      -235,
      i % 5 ? 3.4 : 7,
      i % 5 ? 16 : 35,
      white,
    );
    ctx.restore();
    if (i % 5 === 0)
      text(
        ctx,
        i / 5,
        166 * Math.sin(a),
        -166 * Math.cos(a),
        43,
        i === 50 ? red : white,
      );
  }
  text(ctx, "GT3 RS", 0, -87, 33, white, "italic 900");
  text(ctx, "1/min × 1000", 0, -52, 19, gray);

  return (mode, gear = "P") => {
    line(ctx, -44, 51, 88, 76, face);
    text(ctx, gear, 0, 87, 65, white);
    line(ctx, -83, 142, 166, 48, face);
    text(ctx, mode.toUpperCase(), 0, 166, 26, red, "italic 800");
    dial.material.map.needsUpdate = true;
  };
}

// The four auxiliary instruments sit on the two wings around the analog dial.
function instruments(mesh) {
  project(mesh, 0.5642, 0.8731, 0.4397, 0.1218);
  const ctx = surface(mesh, 440, 122, 4);
  line(ctx, 0, 0, 440, 122, "#050609");
  function gauge(x, y, r, label, value, unit, fill) {
    arc(ctx, x, y, r, -143, 143, 1, "#888f9a");
    arc(ctx, x, y, r - 3, -143, 143, 2.5, "#34383e");
    if (fill) arc(ctx, x, y, r - 3, -143, -143 + 286 * fill, 2.5, white);
    for (let j = 0; j <= 20; j++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((-143 + 14.3 * j) * deg);
      line(ctx, -0.5, -r, 1, j % 5 ? 2 : 5, white);
      ctx.restore();
    }
    text(ctx, label, x, y - r * 0.48, r * 0.19, gray);
    text(ctx, value, x, y + 1, r * 0.66, white, 500);
    text(ctx, unit, x, y + r * 0.52, r * 0.235, white, 500);
    arc(ctx, x, y, r - 3, -145 + 286 * fill, -140 + 286 * fill, 7, red);
  }
  gauge(42, 63, 33, "FUEL", 75, "%", 0.75);
  gauge(319, 60, 43, "OIL", 92, "°C", 0.58);
  gauge(398, 63, 33, "WATER", 89, "°C", 0.5);
  gauge(121, 60, 43, "SPEED", 0, "km/h", 0);
  return (kmh) => {
    line(ctx, 76, 15, 90, 90, "#050609");
    gauge(121, 60, 43, "SPEED", kmh, "km/h", kmh / 296);
    mesh.material.map.needsUpdate = true;
  };
}

function display(ctx, rpm, angle, chassis, settings) {
  const bg = ctx.createLinearGradient(0, 0, 0, 324);
  bg.addColorStop(0, "#171a21");
  bg.addColorStop(1, "#030407");
  line(ctx, 0, 0, 990, 324, bg);
  text(ctx, "911 GT3 RS", 45, 48, 34, white, "italic 900", "left");
  text(ctx, settings.drive.toUpperCase(), 758, 48, 26, red, "italic 800");
  for (const [i, name] of ["Engine", "Chassis"].entries()) {
    const x = 415 + i * 165;
    const active = i === Number(chassis);
    text(ctx, name, x, 48, 27, active ? white : gray, active ? 700 : 400);
    if (active) line(ctx, x - 70, 80, 140, 5, red);
  }
  line(ctx, 34, 85, 900, 1, "#464a55");
  if (chassis) {
    // Show front-wheel deflection with the same steering ratio as the model.
    for (const x of [103, 273]) {
      line(ctx, x, 140, 3, 120, "#717683");
      for (const y of [140, 260]) {
        line(ctx, 103, y, 170, 3, "#717683");
        ctx.save();
        ctx.translate(x, y);
        if (y === 140) ctx.rotate((angle * deg) / 14);
        line(ctx, -16, -29, 32, 58, "#303641");
        line(ctx, -11, -24, 22, 48, y === 140 ? red : white);
        ctx.restore();
      }
    }
    text(ctx, "L", 54, 200, 20, gray);
    text(ctx, "R", 322, 200, 20, gray);
    text(ctx, "STEERING", 472, 132, 21, gray);
    text(ctx, Math.abs(angle) + "°", 472, 204, 65);
    text(
      ctx,
      angle === 0 ? "Center" : angle > 0 ? "Right" : "Left",
      472,
      270,
      28,
    );
    for (const [i, name, value] of [
      [0, "PASM", settings.pasm],
      [1, "PTV", settings.ptv],
      [2, "ESC", settings.esc],
    ]) {
      text(ctx, name, 657, 140 + 61 * i, 24, gray, 500, "left");
      text(ctx, value, 890, 140 + 61 * i, 27, white, 600, "right");
    }
  } else {
    for (const [x, title, value, unit] of [
      [46, "ENGINE SPEED", rpm, "rpm"],
      [445, "OIL TEMP", 92, "°C"],
      [720, "COOLANT", 89, "°C"],
    ]) {
      text(ctx, title, x, 136, 23, gray, 600, "left");
      text(ctx, value, x - 2, 206, 64, white, 600, "left");
      const w = ctx.measureText(value).width;
      text(ctx, unit, x + w + 10, 221, 27, gray, 500, "left");
    }
    for (let j = 0; j < 45; j++)
      line(
        ctx,
        46 + j * 20,
        265,
        16,
        17,
        j >= Math.round(rpm / 200) ? "#30343e" : j >= 39 ? red : white,
      );
  }
}

function wheelDetails(wheel, meshes) {
  // The split in the rim mesh is the 12 o'clock leather alignment band.
  const rim = meshes[139];
  // Color whole triangles at the seam so the stripe cannot bleed into the grip.
  if (rim.geometry.index) rim.geometry = rim.geometry.toNonIndexed();
  const { position, color } = rim.geometry.attributes;
  const local = new T.Vector3();
  for (let i = 0; i < position.count; i += 3) {
    let band = true;
    for (let j = i; j < i + 3; j++) {
      local.fromBufferAttribute(position, j).applyMatrix4(rim.matrix);
      if (Math.abs(local.x) > 0.0055 || local.y < 0.14) band = false;
    }
    for (let j = i; j < i + 3; j++) {
      const shade = color.getX(j);
      if (band)
        color.setXYZ(j, Math.min(shade * 2, 1), shade * 0.022, shade * 0.04);
      else color.setXYZ(j, shade * 0.33, shade * 0.34, shade * 0.36);
    }
  }
  rim.material.roughness = 0.88;
  meshes[136].material.metalness = 0.63;
  meshes[136].material.roughness = 0.3;

  const trim = batch(wheel);
  const metal = new T.MeshStandardMaterial({
    color: 0xa0a2a8,
    metalness: 0.75,
    roughness: 0.32,
  });
  const mark = new T.MeshBasicMaterial({ color: 0xf6f7fa });
  const scarlet = new T.MeshStandardMaterial({
    color: 0xde0d1e,
    metalness: 0.36,
    roughness: 0.3,
  });
  for (const s of [-1, 1]) {
    // Magnesium paddles, plus on the driver's right.
    trim.box(mark, [s * 0.103, 0.062, 0.044], [0.009, 0.0018, 0.0007], 0, [
      0,
      s * 0.2,
      0,
    ]);
    if (s < 0)
      trim.box(mark, [s * 0.103, 0.062, 0.044], [0.0018, 0.009, 0.0007]);
    for (const [x, y] of [
      [0.088, -0.052],
      [0.062, -0.087],
    ]) {
      trim.ring(
        s < 0 && x > 0.08 ? scarlet : metal,
        [s * x, y, 0.0026],
        0.0126,
        0.0011,
        [0, 0, 0],
      );
    }
  }
  trim.finish();
}

// Positions relative to the inclined steering column. Each dial has a fixed
// knurled bezel, a position mark and a legible centre readout.
export const switches = [
  {
    id: "drive",
    label: "Drive mode",
    legend: "DRIVE",
    x: -88,
    y: -52,
    values: ["Sport", "Track", "Normal"],
  },
  {
    id: "pasm",
    label: "PASM",
    legend: "PASM",
    x: 88,
    y: -52,
    values: ["Sport", "Firm", "Soft"],
  },
  {
    id: "ptv",
    label: "PTV",
    legend: "PTV",
    x: 62,
    y: -87,
    values: ["0", "+1", "+2", "−2", "−1"],
  },
  {
    id: "esc",
    label: "ESC",
    legend: "ESC",
    x: -62,
    y: -87,
    values: ["On", "Dynamic", "Off"],
  },
];
function steeringSwitches(wheel) {
  const settings = {};
  const faces = {};
  const trim = batch(wheel);
  const rubber = new T.MeshStandardMaterial({
    color: 0x131418,
    metalness: 0.16,
    roughness: 0.48,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0x52545b,
    metalness: 0.72,
    roughness: 0.33,
  });
  for (const item of switches) {
    const { x, y, id } = item;
    const cx = x / 1000,
      cy = y / 1000;
    const dial = new T.Mesh(new T.CircleGeometry(0.0121, 64));
    dial.rotation.y = Math.PI;
    dial.position.set(cx, cy, -0.0025);
    dial.userData.control = id;
    wheel.add(dial);
    faces[id] = { dial, ctx: surface(dial, 256, 256) };
    trim.cyl(rubber, [cx, cy, 0.0006], 0.012, 0.006, 48, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 36; i++) {
      const a = i * 10 * deg;
      trim.box(
        edge,
        [cx + 0.0121 * Math.cos(a), cy + 0.0121 * Math.sin(a), -0.0002],
        [0.00045, 0.00055, 0.0038],
        0,
        [0, 0, a],
      );
    }
    set(item, 0);
  }
  trim.finish();
  function set({ id, values, legend }, index) {
    const { dial, ctx } = faces[id];
    const value = (settings[id] = values[index]);
    const face = ctx.createLinearGradient(0, 0, 0, 256);
    face.addColorStop(0, "#30323a");
    face.addColorStop(0.65, "#0c0d11");
    face.addColorStop(1, "#191b20");
    line(ctx, 0, 0, 256, 256, face);
    for (let j = 0; j < values.length; j++) {
      const start = -114 + (j * 228) / values.length;
      arc(
        ctx,
        128,
        128,
        108,
        start + 4,
        start + 228 / values.length - 4,
        10,
        j === index ? red : "#676975",
      );
    }
    text(ctx, legend, 128, 94, 29, gray, 700);
    text(ctx, value, 128, 145, value.length > 5 ? 32 : 42);
    line(ctx, 119, 207, 18, 4, white);
    dial.material.map.needsUpdate = true;
  }
  return {
    settings,
    advance(item) {
      const i = item.values.indexOf(settings[item.id]);
      set(item, (i + 1) % item.values.length);
    },
  };
}

export function dashboard({ root, meshes, parts }) {
  const setMode = tachometer(root, meshes);
  const controls = steeringSwitches(parts.steering);
  setMode(controls.settings.drive);
  const refreshSpeed = instruments(meshes[162]);
  wheelDetails(parts.steering, meshes);
  const screen = meshes[159];
  project(screen, 0.1219, 0.819, 0.3318, 0.1113);
  const ctx = surface(screen, 990, 324);
  const lamps = [];
  for (let i = 0; i < 9; i++) {
    const led = new T.Mesh(
      new T.BoxGeometry(0.0035, 0.0022, 0.001),
      new T.MeshBasicMaterial({ toneMapped: false }),
    );
    led.position.set(0.3447 - (i - 4) * 0.0045, 0.833, 0.443);
    root.add(led);
    lamps.push(led);
  }
  let lastRPM,
    lastAngle,
    lastPage,
    lastSpeed = 0,
    lastGear = "P";
  function update(rpm = 900, chassis = false, speed = 0, gear = "P") {
    if (gear !== lastGear) {
      setMode(controls.settings.drive, gear);
      lastGear = gear;
    }
    if (speed !== lastSpeed) {
      refreshSpeed(speed);
      lastSpeed = speed;
    }
    const angle = Math.round(parts.steering.rotation.z / deg);
    if (rpm !== lastRPM) {
      parts.tach.rotation.z = tachAngle(rpm);
      lamps.forEach((lamp, i) =>
        lamp.material.color.set(
          rpm < 5000 + 450 * i
            ? 0x36383d
            : i < 4
              ? 0x45ff96
              : i < 7
                ? 0xffbd36
                : 0xff2439,
        ),
      );
    }
    if (angle !== lastAngle) {
      for (const side of ["L", "R"]) {
        const yaw = (-angle * deg) / 14;
        parts["front" + side].rotation.y = yaw;
        parts["brakefront" + side].rotation.y = yaw;
      }
    }
    if (
      chassis !== lastPage ||
      (chassis ? lastAngle !== angle : lastRPM !== rpm)
    ) {
      display(ctx, rpm, angle, chassis, controls.settings);
      screen.material.map.needsUpdate = true;
    }
    lastRPM = rpm;
    lastAngle = angle;
    lastPage = chassis;
  }
  update.adjust = (id) => {
    const item = switches.find((s) => s.id === id);
    controls.advance(item);
    if (id === "drive") setMode(controls.settings.drive);
    lastPage = undefined;
    return item.label + "  ·  " + controls.settings[id];
  };
  update.settings = controls.settings;
  update();
  return update;
}
