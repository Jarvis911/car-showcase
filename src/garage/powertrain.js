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
  copper,
  gold,
  inscription,
} from "./hardware";

// Origin on the main bearings. All dimensions in metres. The rotating
// assembly stays in the same coordinate system in the bay and on the stand.
export function powertrain(parent, id) {
  const p1 = id === "p1",
    inline = id === "supra",
    ferrari = id === "laferrari";
  const root = group(parent),
    casework = group(root),
    trim = group(root),
    mechanism = group(root);
  const banks = inline ? [0] : pair,
    n = p1 ? 4 : 6,
    gap = 0.108,
    length = n * gap,
    half = length / 2;
  const radius = inline ? 0.043 : p1 ? 0.03475 : ferrari ? 0.0376 : 0.0382;
  const angle = inline ? 0 : p1 ? pi / 4 : ferrari ? (65 * pi) / 360 : pi / 6;
  const phases = (p1 ? [0, 90, 270, 180] : [0, 120, 240, 240, 120, 0]).map(
    (a) => (a * pi) / 180,
  );
  const paint = ferrari ? red : inline ? metal(0x484854) : black;
  const seal = p1 ? orange : inline ? red : ferrari ? alloy : gold;
  const movers = [],
    crank = group(mechanism);
  box(casework, steel, 0, -0.035, 0, 0.255, 0.135, length, 0.017);
  box(casework, black, 0, -0.12, 0, 0.235, 0.066, length - 0.04, 0.018);
  for (let i = -5; i <= 5; i++)
    box(casework, steel, 0.019 * i, -0.152, 0, 0.006, 0.013, length - 0.09);
  for (let i = 0; i <= n; i++) {
    const z = i * gap - half;
    cyl(crank, chrome, 0, 0, z, 0.03, 0.036, "z");
    if (i === n) break;
    const web = group(crank, 0, 0, z + gap / 2);
    web.rotation.z = -phases[i];
    cyl(web, chrome, 0, radius, 0, 0.022, 0.081, "z");
    for (const s of pair) {
      box(web, steel, 0, 0.002, s * 0.037, 0.062, 0.119, 0.017, 0.008);
      cyl(web, alloy, 0, -0.036, s * 0.037, 0.043, 0.017, "z");
      bolt(web, 0, -0.048, s * 0.047, "z");
    }
  }
  for (const bank of banks) {
    const head = group(casework),
      cap = group(trim),
      row = group(mechanism);
    for (const p of [head, cap, row]) p.rotation.z = -bank * angle;
    box(head, steel, 0, 0.126, 0, 0.144, 0.214, length, 0.009);
    box(head, alloy, 0, 0.261, 0, 0.188, 0.084, length + 0.009, 0.009);
    box(head, black, 0, 0.303, 0, 0.187, 0.006, length + 0.012);
    for (let i = 0; i < 5; i++)
      box(head, alloy, 0, 0.224 + i * 0.016, 0, 0.194, 0.004, length - 0.018);
    box(cap, paint, 0, 0.327, 0, 0.18, 0.05, length, 0.018);
    for (const s of pair) {
      box(cap, paint, 0.047 * s, 0.353, 0, 0.066, 0.048, length - 0.014, 0.016);
      for (let r = 0; r < 3; r++)
        box(
          cap,
          seal,
          s * (0.04 + r * 0.009),
          0.377,
          0,
          0.003,
          0.003,
          length - 0.088,
        );
      const cam = group(row, s * 0.044, 0.29);
      cyl(cam, steel, 0, 0, 0, 0.011, length + 0.025, "z");
      cyl(cam, alloy, 0, 0, half + 0.022, 0.044, 0.022, "z", 48);
      ring(cam, steel, 0, 0, half + 0.034, 0.035, 0.004);
      for (let h = 0; h < 8; h++)
        cyl(
          cam,
          black,
          0.025 * Math.cos((h * pi) / 4),
          0.025 * Math.sin((h * pi) / 4),
          half + 0.034,
          0.006,
          0.003,
          "z",
        );
      movers.push((a) => (cam.rotation.z = -a / 2));
      for (let j = 0; j < n; j++) {
        const z = (j - (n - 1) / 2) * gap + bank * 0.014;
        for (const t of pair) {
          const position = z + t * 0.019;
          const lobe = group(cam, 0, 0, position);
          lobe.rotation.z = -phases[j] / 2 + s * 0.9;
          cyl(lobe, chrome, 0, 0.006, 0, 0.016, 0.012, "z");
          const x = s * 0.029;
          cyl(row, chrome, x, 0.228, position, 0.003, 0.064);
          cyl(row, steel, x, 0.196, position, 0.014, 0.004);
          cyl(row, alloy, x, 0.259, position, 0.01, 0.005);
          for (let k = 0; k < 6; k++)
            ring(
              row,
              copper,
              x,
              0.228 + 0.004 * k,
              position,
              0.007,
              0.00145,
              "y",
            );
        }
        bolt(cap, 0.082 * s, 0.347, z, "y", 0.005);
      }
      batch(cam);
    }
    for (let j = 0; j < n; j++) {
      const z = (j - (n - 1) / 2) * gap + bank * 0.014;
      const piston = group(row, 0, 0, z),
        rod = group(row, 0, 0, z);
      cyl(piston, alloy, 0, 0, 0, 0.043, 0.061, "y", 40);
      cyl(piston, steel, 0, 0.031, 0, 0.031, 0.0015);
      for (let i = 0; i < 3; i++)
        cyl(
          piston,
          i === 2 ? gold : black,
          0,
          0.021 - i * 0.006,
          0,
          0.0437,
          0.0028,
          "y",
          40,
        );
      cyl(piston, chrome, 0, -0.01, 0, 0.012, 0.091, "z");
      box(rod, alloy, 0, 0.069, 0, 0.021, 0.138, 0.014, 0.004);
      for (const t of pair)
        box(rod, chrome, t * 0.009, 0.066, 0, 0.004, 0.115, 0.02);
      cyl(rod, steel, 0, 0, 0, 0.028, 0.023, "z");
      cyl(rod, alloy, 0, 0, 0, 0.022, 0.025, "z");
      cyl(rod, copper, 0, 0, 0, 0.016, 0.026, "z");
      for (const x of [-0.019, 0.019]) bolt(rod, x, -0.008, 0.013, "z", 0.003);
      batch(rod);
      batch(piston);
      movers.push((a) => {
        const theta = a + phases[j] - bank * angle;
        const x = radius * Math.sin(theta),
          y = radius * Math.cos(theta);
        const height = Math.sqrt(0.138 ** 2 - x * x);
        rod.position.set(x, y, z);
        rod.rotation.z = Math.atan2(x, height);
        piston.position.y = y + height + 0.01;
      });
      const dir = bank || 1;
      box(head, steel, 0.074 * dir, 0.14, z, 0.013, 0.142, 0.013);
      box(cap, black, 0, 0.353, z, 0.036, 0.037, 0.054, 0.006);
      bolt(cap, 0, 0.373, z);
      pipe(
        cap,
        rubber,
        0.004,
        [0, 0.366, z],
        [0.017, 0.395, z],
        [dir * 0.08, 0.391, z + 0.009],
        [dir * 0.096, 0.334, z + 0.026],
      );
      pipe(
        head,
        copper,
        0.019,
        [dir * 0.084, 0.253, z],
        [dir * 0.144, 0.245, z],
        [dir * (0.191 + 0.014 * (j % 3)), 0.19, z],
        [dir * 0.177, 0.09, z * 0.79],
        [dir * 0.167, 0.04, z * 0.47 - 0.087],
      );
      ring(head, alloy, dir * 0.108, 0.253, z, 0.02, 0.003, "x");
      if (inline) {
        pipe(
          head,
          alloy,
          0.026,
          [-0.085, 0.259, z],
          [-0.154, 0.281, z],
          [-0.205, 0.235, z],
          [-0.213, 0.16, z],
        );
      } else {
        pipe(
          cap,
          alloy,
          0.021,
          [-dir * 0.082, 0.273, z],
          [-dir * 0.13, 0.309, z],
          [-dir * 0.119, 0.383, z],
          [-dir * 0.075, 0.419, z],
        );
      }
    }
    batch(head);
    batch(cap);
    batch(row);
  }
  if (inline) {
    box(trim, alloy, -0.208, 0.153, 0, 0.116, 0.109, 0.59, 0.03);
    box(trim, black, 0, 0.39, 0, 0.079, 0.017, 0.517, 0.007);
    inscription(
      trim,
      "TOYOTA   •   3000   TWIN TURBO",
      0,
      0.399,
      0,
      0.482,
      0.047,
    );
    cyl(trim, black, 0.04, 0.385, 0.27, 0.024, 0.024);
    ring(trim, gold, 0.04, 0.398, 0.27, 0.016, 0.002, "y");
  } else {
    for (const s of pair) {
      const x = s * (p1 ? 0.087 : 0.081),
        height = p1 ? 0.346 : 0.407;
      box(
        trim,
        paint,
        x,
        height,
        0,
        p1 ? 0.16 : 0.141,
        0.104,
        length + 0.01,
        0.032,
      );
      for (const r of pair)
        box(
          trim,
          seal,
          x + r * 0.052,
          height + 0.052,
          0,
          0.004,
          0.003,
          length - 0.075,
        );
      inscription(
        trim,
        p1 ? "McLaren" : ferrari ? "Ferrari" : "Lamborghini",
        x,
        height + 0.053,
        0,
        length * 0.68,
        0.06,
      );
      for (let i = 0; i < n; i++) {
        const z = gap * (i - (n - 1) / 2);
        for (const q of pair)
          bolt(trim, x + q * 0.064, height + 0.039, z, "y", 0.0045);
      }
      cyl(trim, steel, x, height, half + 0.052, 0.052, 0.122, "z");
      for (let j = 0; j < 6; j++)
        ring(
          trim,
          j === 0 || j === 5 ? chrome : rubber,
          x,
          height,
          half + 0.013 + j * 0.017,
          0.051,
          0.007,
        );
    }
  }
  for (const s of pair) {
    const x = inline ? 0.221 : s * 0.318,
      z = inline ? s * 0.137 : -0.178;
    if (inline || p1) {
      ring(casework, alloy, x, 0.126, z, 0.067, 0.036);
      cyl(casework, steel, x, 0.126, z, 0.057, 0.087, "z");
      ring(casework, chrome, x, 0.126, z + 0.046, 0.048, 0.005);
      const impeller = group(mechanism, x, 0.126, z + 0.05);
      for (let j = 0; j < 12; j++) {
        const blade = group(impeller);
        blade.rotation.z = (j * pi) / 6;
        box(blade, alloy, 0, 0.024, 0, 0.004, 0.033, 0.013).rotation.y = 0.56;
      }
      cyl(impeller, chrome, 0, 0, 0, 0.011, 0.029, "z", 8);
      movers.push((a) => (impeller.rotation.z = 3 * a));
      pipe(
        casework,
        alloy,
        0.026,
        [x, 0.19, z],
        [x, 0.25, z + 0.017],
        [x * 0.78, 0.282, z + 0.099],
        [x * 0.68, 0.197, half],
      );
    }
    const a = s * (inline ? 0.139 : 0.295);
    for (let j = 0; j < 3; j++) {
      const u = a + s * 0.015 * j;
      pipe(
        trim,
        (p1 || ferrari) && j !== 1 ? orange : rubber,
        0.006,
        [u, 0.15, -half],
        [u, 0.27, -half + 0.015],
        [u, 0.268, -half + 0.14],
        [u, 0.26, 0.053],
        [u * 0.8, 0.17, 0.128],
      );
      cyl(trim, chrome, u, 0.265, -0.11, 0.009, 0.017, "z");
    }
  }
  for (const [x, y, r] of [
    [0, 0, 0.077],
    [-0.131, 0.108, 0.052],
    [0.119, 0.112, 0.057],
    [0, 0.18, 0.043],
  ]) {
    const pulley = group(mechanism, x, y, half + 0.059);
    cyl(pulley, rubber, 0, 0, 0, r, 0.032, "z", 48);
    cyl(pulley, steel, 0, 0, 0.018, r * 0.88, 0.012, "z");
    ring(pulley, alloy, 0, 0, 0.025, r * 0.78, 0.002);
    bolt(pulley, 0, 0, 0.027, "z", 0.011);
    for (let j = 0; j < 6; j++)
      bolt(
        pulley,
        r * 0.54 * Math.sin((j * pi) / 3),
        r * 0.54 * Math.cos((j * pi) / 3),
        0.025,
        "z",
        0.004,
      );
    batch(pulley);
    movers.push((a) => (pulley.rotation.z = (-a * 0.077) / r));
  }
  batch(trim);
  batch(casework);
  batch(crank);
  belt(mechanism, half + 0.059);
  batch(mechanism);
  const fittings = group(trim);
  for (const s of pair) {
    const x = s * (inline ? 0.104 : p1 ? 0.25 : 0.221);
    // Fuel galleries with end fittings, injector plugs and crossed wiring looms.
    const h = inline ? 0.298 : p1 ? 0.283 : 0.307;
    cyl(fittings, steel, x, h, 0, 0.014, length + 0.036, "z");
    for (const dir of pair) {
      cyl(fittings, gold, x, h, dir * (half + 0.009), 0.017, 0.016, "z", 6);
      pipe(
        fittings,
        rubber,
        0.007,
        [x, h, dir * (half + 0.02)],
        [x * 1.08, h - 0.01, dir * (half + 0.034)],
        [x * 1.16, h - 0.078, dir * (half + 0.015)],
        [x * 1.06, h - 0.104, dir * (half - 0.022)],
      );
    }
    for (let j = 0; j < n; j++) {
      const z = (j - (n - 1) / 2) * gap;
      cyl(fittings, alloy, x, h - 0.021, z, 0.011, 0.042);
      box(
        fittings,
        black,
        x + s * 0.012,
        h - 0.008,
        z,
        0.019,
        0.022,
        0.025,
        0.003,
      );
      cyl(fittings, seal, x, h, z + 0.012, 0.015, 0.009, "z");
      pipe(
        fittings,
        rubber,
        0.0028,
        [x + s * 0.021, h - 0.008, z],
        [x + s * 0.038, h + 0.016, z - 0.004],
        [x + s * 0.034, h + 0.022, z - 0.026],
        [x + s * 0.007, h + 0.014, z - 0.046],
      );
    }
    if (!inline) {
      const w = p1 ? 0.087 : 0.081,
        d = p1 ? 0.346 : 0.407;
      pipe(
        fittings,
        steel,
        0.039,
        [s * w, d, half + 0.096],
        [s * w, d, half + 0.13],
        [s * 0.151, d - 0.021, half + 0.168],
        [s * 0.244, d - 0.067, half + 0.145],
        [s * 0.262, d - 0.16, half + 0.052],
      );
      for (const a of [0.103, 0.122])
        ring(fittings, chrome, s * w, d, half + a, 0.041, 0.003);
      for (let k = 0; k < 10; k++) {
        const z = ((k - 4.5) * (length - 0.096)) / 10;
        box(fittings, steel, s * 0.079, -0.034, z, 0.118, 0.106, 0.011, 0.004);
        bolt(fittings, s * 0.138, -0.013, z, "x", 0.004);
      }
    }
    const width = inline ? 0.17 : 0.19;
    cyl(
      fittings,
      steel,
      s * 0.129,
      0.094,
      -half - 0.038,
      0.073,
      0.102,
      "z",
      36,
    );
    ring(fittings, alloy, s * 0.129, 0.094, -half - 0.093, 0.059, 0.006);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6;
      cyl(
        fittings,
        black,
        s * 0.129 + 0.044 * Math.cos(a),
        0.094 + 0.044 * Math.sin(a),
        -half - 0.092,
        0.007,
        0.008,
        "z",
      );
    }
    pipe(
      fittings,
      rubber,
      0.013,
      [s * 0.128, 0.095, -half - 0.095],
      [s * 0.151, 0.108, -half - 0.113],
      [s * width, 0.108, -half - 0.111],
      [s * (width + 0.012), 0.146, -half - 0.079],
      [s * width, 0.156, -half + 0.03],
    );
  }
  batch(fittings);
  const update = (angle) => movers.forEach((f) => f(angle));
  update(0.6);
  return {
    root,
    update,
    cut(level) {
      trim.visible = level === 0;
      casework.visible = level !== 2;
    },
  };
}
// The outside of the convex hull of the four pitch circles is the
// tensioned auxiliary belt. Offset its ribs along the pulley axes.
function belt(parent, z) {
  const pts = [];
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48,
      x = Math.cos(a),
      y = Math.sin(a);
    let best = -Infinity,
      pt;
    for (const [cx, cy, r] of [
      [0, 0, 0.077],
      [-0.131, 0.108, 0.052],
      [0.119, 0.112, 0.057],
      [0, 0.18, 0.043],
    ]) {
      const projection = x * cx + y * cy + r;
      if (projection > best) {
        pt = [cx + x * (r + 0.001), cy + y * (r + 0.001)];
        best = projection;
      }
    }
    pts.push(pt);
  }
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    box(
      parent,
      rubber,
      (x + u) / 2,
      (y + v) / 2,
      z,
      Math.hypot(u - x, v - y) + 0.0007,
      0.0045,
      0.023,
    ).rotation.z = Math.atan2(v - y, u - x);
  });
}
