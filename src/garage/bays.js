import {
  group,
  box,
  bolt,
  ring,
  cyl,
  pipe,
  batch,
  metal,
  pair,
  pi,
  alloy,
  steel,
  black,
  rubber,
  chrome,
  red,
  orange,
  gold,
  inscription,
} from "./hardware";

// The four throttle bores of the V12 connect to remote air boxes.
// Coordinates are relative to the bay lip, in metres.
function intakeDucts(p) {
  for (const s of pair) {
    const x = s * 0.414;
    box(p, black, x, -0.092, 0, 0.158, 0.19, 0.623, 0.038);
    box(p, steel, x, -0.014, 0, 0.166, 0.017, 0.627, 0.008);
    box(p, rubber, x, -0.003, 0, 0.151, 0.029, 0.595, 0.013);
    for (let i = -8; i <= 8; i++)
      box(p, black, x, 0.011, 0.031 * i, 0.108, 0.008, 0.012, 0.004);
    for (const f of pair) {
      for (const z of [-0.28, 0, 0.28]) bolt(p, x + 0.067 * f, 0.008, z);
      const inlet = 0.094 * s,
        port = 0.428 * f;
      pipe(
        p,
        rubber,
        0.047,
        [inlet, 0.064, port - f * 0.011],
        [inlet, 0.064, port + f * 0.027],
        [s * 0.132, 0.053, f * 0.498],
        [s * 0.244, 0.025, f * 0.486],
        [s * 0.35, 0.009, f * 0.398],
        [x, -0.071, f * 0.277],
      );
      cyl(p, steel, inlet, 0.064, port, 0.051, 0.012, "z");
      for (let j = 1; j < 6; j++)
        ring(p, black, inlet, 0.064, port + j * f * 0.005, 0.047, 0.002);
      cyl(p, black, x, -0.07, f * 0.298, 0.057, 0.035, "z");
      ring(p, alloy, x, -0.07, f * 0.31, 0.054, 0.003);
      for (let j = 0; j < 3; j++) {
        const off = 0.009 * j;
        pipe(
          p,
          j === 1 ? steel : rubber,
          0.004,
          [s * 0.377, -0.023, f * 0.243],
          [s * (0.33 + off), -0.025, f * 0.206],
          [s * (0.317 + off), -0.032, f * 0.11],
          [s * (0.284 + off), -0.046, f * 0.04],
          [s * (0.255 + off), -0.083, f * 0.018],
        );
      }
      box(p, alloy, s * 0.336, -0.021, f * 0.164, 0.041, 0.009, 0.014, 0.003);
      bolt(p, s * 0.336, -0.014, f * 0.164);
    }
    box(p, black, s * 0.492, -0.11, 0.546, 0.162, 0.25, 0.12, 0.013);
  }
}

export function bay(parent, z, y, width, depth, service = false, id) {
  const p = group(parent, 0, y, z),
    w = width / 2,
    h = depth / 2;
  box(p, black, 0, -0.34, 0, width, 0.04, depth, 0.009);
  for (const s of pair) {
    box(p, rubber, s * (w - 0.012), -0.179, 0, 0.028, 0.343, depth, 0.01);
    box(p, steel, 0, -0.173, s * (h - 0.016), width, 0.334, 0.034, 0.012);
    box(p, black, s * (w - 0.034), -0.037, 0, 0.079, 0.052, depth, 0.01);
    for (let j = 1; j <= 8; j++)
      bolt(p, s * (w - 0.041), -0.012, (j / 9 - 0.5) * depth);
    cyl(p, steel, s * (w - 0.101), -0.114, -h + 0.144, 0.072, 0.206);
    cyl(p, black, s * (w - 0.101), -0.011, -h + 0.144, 0.051, 0.018);
    bolt(p, s * (w - 0.101), 0, -h + 0.144, "y", 0.017);
    for (let j = 0; j < 3; j++)
      bolt(
        p,
        s * (w - 0.101) + 0.042 * Math.cos((j * 2 * pi) / 3),
        0,
        -h + 0.144 + 0.042 * Math.sin((j * 2 * pi) / 3),
      );
    for (let j = 0; j < 5; j++) {
      const x = (w - 0.064 - j * 0.011) * s;
      pipe(
        p,
        j === 0 ? alloy : j === 2 ? red : rubber,
        0.004,
        [x, -0.084, -h + 0.041],
        [x, -0.048, -0.08],
        [x, -0.047, h * 0.53],
        [x * 0.86, -0.088, h - 0.047],
        [x * 0.43, -0.176, h - 0.046],
      );
    }
    for (let j = 0; j < 3; j++)
      box(
        p,
        steel,
        (w - 0.086) * s,
        -0.05,
        0.02 + j * 0.067,
        0.057,
        0.018,
        0.009,
        0.003,
      );
  }
  const x = w - 0.138;
  box(p, black, x, -0.092, h - 0.133, 0.112, 0.124, 0.157, 0.015);
  cyl(p, steel, x, -0.021, h - 0.133, 0.045, 0.024);
  cyl(p, gold, x, -0.003, h - 0.133, 0.032, 0.02, "y", 12);
  box(p, rubber, x, 0.008, h - 0.133, 0.046, 0.009, 0.009);
  if (id === "centenario") intakeDucts(p);
  if (service) {
    const c = group(p, -0.096, -0.055, -0.048);
    box(c, rubber, 0, -0.1, 0, 0.31, 0.183, 0.2, 0.012);
    box(c, black, 0, 0, 0, 0.323, 0.028, 0.21, 0.006);
    box(c, steel, 0, 0.019, 0, 0.036, 0.013, 0.229);
    for (const s of pair) {
      const m = s > 0 ? red : steel;
      box(c, m, s * 0.119, 0.026, -0.066, 0.054, 0.029, 0.048, 0.007);
      bolt(c, s * 0.119, 0.043, -0.066);
      pipe(
        c,
        m,
        0.009,
        [s * 0.119, 0.028, -0.066],
        [s * 0.167, 0.029, -0.053],
        [s * 0.181, -0.044, 0.06],
        [s * 0.168, -0.118, 0.209],
      );
      for (let i = 0; i < 3; i++)
        cyl(c, steel, s * 0.042 * (i + 1), 0.018, 0.039, 0.016, 0.008, "y", 10);
    }
    batch(c);
    box(p, black, 0.19, -0.114, -0.041, 0.148, 0.174, 0.234, 0.008);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 4; j++) {
        const x = 0.151 + j * 0.026,
          z = -0.126 + i * 0.022;
        box(
          p,
          [gold, steel, red, orange][(i + j) % 4],
          x,
          -0.016,
          z,
          0.018,
          0.021,
          0.015,
          0.003,
        );
        box(p, chrome, x, -0.005, z, 0.01, 0.002, 0.003);
      }
    for (let i = 0; i < 2; i++) {
      const fan = group(p, (i - 0.5) * 0.233, -0.065, h - 0.125);
      cyl(fan, rubber, 0, 0, 0, 0.113, 0.059);
      ring(fan, steel, 0, 0.029, 0, 0.107, 0.006, "y");
      for (let i = 0; i < 10; i++) {
        const a = (i * pi) / 5;
        box(
          fan,
          steel,
          0.057 * Math.cos(a),
          0.033,
          0.057 * Math.sin(a),
          0.082,
          0.006,
          0.023,
        ).rotation.set(0.41, -a + 0.33, 0, "YXZ");
      }
      cyl(fan, black, 0, 0.033, 0, 0.032, 0.023);
      bolt(fan, 0, 0.046, 0);
      batch(fan);
    }
  } else {
    const x = -w + 0.128;
    box(p, black, x, -0.103, h - 0.165, 0.142, 0.143, 0.231, 0.012);
    for (let i = 0; i < 13; i++)
      box(p, steel, x, -0.031, h - 0.26 + i * 0.016, 0.11, 0.012, 0.006);
    pipe(
      p,
      rubber,
      0.023,
      [x, -0.119, h - 0.161],
      [x * 0.79, -0.093, h - 0.099],
      [x * 0.64, -0.13, h - 0.055],
      [x * 0.63, -0.257, h - 0.142],
    );
  }
  batch(p);
}

export function brakes(parent, s, r, id) {
  const p = group(parent),
    caliper = metal(
      id === "centenario" ? 0xffac00 : id === "p1" ? 0xf85a00 : 0xbe1615,
      0.4,
    );
  const d = r * (id === "supra" ? 0.476 : 0.573);
  cyl(p, steel, 0, 0, 0, d, 0.029, "x", 72);
  for (const a of pair) cyl(p, alloy, 0.016 * a, 0, 0, d, 0.006, "x", 80);
  cyl(p, black, 0.021 * s, 0, 0, d * 0.56, 0.041, "x", 48);
  cyl(p, steel, 0.041 * s, 0, 0, 0.064, 0.02, "x", 36);
  for (let i = 0; i < 5; i++) {
    const a = (i * pi * 2) / 5;
    bolt(p, s * 0.055, 0.043 * Math.cos(a), 0.043 * Math.sin(a), "x", 0.009);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16;
    box(
      p,
      black,
      0,
      d * Math.cos(a),
      d * Math.sin(a),
      0.017,
      0.002,
      0.014,
    ).rotation.x = a;
    for (let j = 0; j < 3; j++) {
      const b = a + 0.066 * j,
        r = d * (0.65 + 0.127 * j);
      cyl(
        p,
        steel,
        0.019 * s,
        r * Math.cos(b),
        r * Math.sin(b),
        0.0036,
        0.002,
        "x",
        9,
      );
    }
    if (i % 2 === 0)
      bolt(
        p,
        s * 0.041,
        d * 0.463 * Math.cos(a),
        d * 0.463 * Math.sin(a),
        "x",
        0.004,
      );
  }
  box(p, caliper, 0, 0, -d * 0.8, 0.095, 0.19, 0.072, 0.025);
  for (const a of pair) {
    cyl(p, caliper, s * 0.041, 0.049 * a, -d * 0.81, 0.033, 0.018, "x");
    bolt(p, 0.052 * s, 0.06 * a, -d * 0.81, "x");
  }
  inscription(
    p,
    id === "supra"
      ? "TOYOTA"
      : id === "p1"
        ? "McLaren"
        : id === "centenario"
          ? "Lamborghini"
          : "Ferrari",
    0.053 * s,
    0,
    -d * 0.81,
    0.16,
    0.024,
  ).rotation.set(0, (s * pi) / 2, pi / 2);
  const x = -s * 0.138;
  cyl(p, black, x, 0.09, 0, 0.04, 0.302);
  cyl(p, chrome, x, 0.193, 0, 0.022, 0.22);
  const pts = Array.from({ length: 115 }, (_, i) => [
    x + 0.051 * Math.cos(i * 0.39),
    0.084 + i * 0.00162,
    0.051 * Math.sin(i * 0.39),
  ]);
  pipe(p, caliper, 0.008, ...pts);
  for (const a of pair)
    pipe(
      p,
      steel,
      0.016,
      [x * 1.87, -0.083, 0.153 * a],
      [x, -0.087, 0.068 * a],
      [0, -0.072, 0],
    );
  pipe(
    p,
    rubber,
    0.006,
    [x, 0.23, 0],
    [x + 0.02, 0.19, -0.121],
    [x, 0.022, -0.19],
    [0, 0.036, -0.145],
  );
  batch(p);
}

// Close-up tread for the smooth carcasses on the LaFerrari scan.
export function tread(p, x, y, z, r, rear) {
  const center = group(p, x, y, z),
    band = metal(0x202024, 0.05, 0.71);
  const width = rear ? 0.264 : 0.213;
  for (const s of pair) {
    for (let j = 0; j < 2; j++)
      ring(
        center,
        black,
        s * width * (0.09 + 0.197 * j),
        0,
        0,
        r - 0.0027,
        0.0039,
        "x",
      );
    for (let i = 0; i < 84; i++) {
      const a = (i * pi) / 42;
      const block = box(
        center,
        band,
        s * width * 0.347,
        Math.cos(a) * r,
        Math.sin(a) * r,
        width * 0.249,
        0.0038,
        0.017,
      );
      block.rotation.set(a, s * 0.22, 0);
    }
  }
  batch(center);
}
