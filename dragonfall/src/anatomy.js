import { reptileEye } from "./eyes";
import * as T from "three";
import {
  V,
  mesh,
  mat,
  group,
  oval,
  sweep,
  surface,
  tau,
  lerp,
  clamp,
} from "./forge";

// A scute has a recessed root, fluted shoulders, a raised keel and a free, swept point.
const scales = new Map();
export function plate(g, m, x, y, z, w, l, roll = 0, yaw = 0, pitch = 0) {
  const seed = Math.sin(Math.abs(x) * 398.1 + y * 829 + z * 174.67);
  const id = Math.round(3 + seed * 3);
  if (!scales.has(id)) {
    const geo = surface(8, 10, (a, b) => {
      const angle = b * tau;
      const across = Math.cos(angle),
        out = -Math.sin(angle);
      const span =
        (1 - a) ** 0.67 *
        Math.min(1, Math.sqrt(6 * a)) *
        (1.31 + 0.071 * Math.sin(a * 18 + id));
      const keel = 0.198 * Math.exp(-across * across * 16);
      return [
        span * across,
        (0.225 + keel + 0.047 * Math.cos(15 * across + id * 0.5)) * span * out +
          (0.36 + id * 0.046) * a * a -
          0.18 +
          0.05 * Math.sin(5 * a),
        a - 0.415 - 0.24 * Math.abs(across) * span * a,
      ];
    });
    scales.set(id, geo);
  }
  const o = mesh(g, scales.get(id), m, [x, y, z]);
  o.scale.set(w, w, l * (1 + 0.083 * seed));
  o.rotation.set(pitch, yaw, roll, "ZXY");
  return o;
}
export function face(head, jaw, type, M, spike) {
  const { hide, metal, ridge, bronze, horn, ivory, gum, hot } = M;
  const black = mat(0x0d0608, 0.05, 0.74),
    wet = mat(0x281116, 0.11, 0.19);
  const folds = [],
    eyes = [],
    nares = [];
  // The deeply inset throat, palate ridges and split tongue move in separate jaw spaces.
  sweep(
    jaw,
    hot,
    [
      [0, -0.02, -1.32, 0.003],
      [0, 0.007, -1.07, 0.096, 0.042],
      [0, 0.021, -0.7, 0.184, 0.072],
      [0, 0.027, -0.35, 0.215, 0.142],
      [0, 0.13, -0.08, 0.26, 0.168],
      [0, 0.23, 0.04, 0.01],
    ],
    16,
    20,
  );
  for (let i = 0; i < 9; i++) {
    const z = -0.41 - i * 0.111,
      w = 0.224 - i * 0.008;
    sweep(
      head,
      wet,
      [
        [-w, -0.133, z, 0.018],
        [0, -0.191, z - 0.06, 0.023],
        [w, -0.133, z, 0.016],
      ],
      7,
    );
  }
  for (const s of [-1, 1]) {
    const side = group(head),
      chin = group(jaw);
    side.scale.x = chin.scale.x = s;
    // Paired lizard eyes. The silhouette is defined by lids, independent of the globe.
    const eye = group(side, 0.461, 0.252, -0.463);
    eye.rotation.order = "YXZ";
    eye.rotation.y = 0.45;
    eye.rotation.x = -0.335;
    oval(eye, black, [0.034, 0, 0], [0.079, 0.116, 0.232], undefined, 24);
    eyes.push(reptileEye(eye, type, s, hide));
    for (const k of [-1, 1]) {
      const points = Array.from({ length: 9 }, (_, i) => {
        const a = i / 4 - 1,
          h = 1 - a * a;
        return [
          0.069 + 0.037 * h,
          k * 0.085 * h + 0.006,
          h * 0.01 + a * 0.225,
          0.021 + 0.012 * h,
        ];
      });
      sweep(eye, k < 0 ? metal : ridge, points, 15, 36);
      sweep(
        eye,
        wet,
        points.map(([x, y, z, r]) => [
          x + r * 0.81,
          y - k * r * 0.56,
          z,
          r * 0.144,
        ]),
        8,
        28,
      );
      for (let j = 1; j < 18; j++) {
        const u = j / 18,
          h = Math.sin(u * Math.PI);
        plate(
          eye,
          j % 4 ? metal : ridge,
          0.103 + 0.034 * h + 0.004 * Math.sin(2.18 * j + s),
          k * (0.043 + 0.053 * h),
          -0.213 + u * 0.416,
          0.015 + 0.009 * h + 0.004 * Math.sin(1.61 * j + s),
          0.063 + 0.012 * Math.cos(2.4 * j),
          -1.54 + k * 0.42 + 0.144 * Math.cos(j * 1.7),
          0.124,
          -k * 0.37,
        );
      }
      for (let i = 0; i < 8; i++) {
        const u = i / 8,
          h = Math.sin(u * Math.PI);
        plate(
          eye,
          i % 3 === 0 ? ridge : metal,
          0.076 + h * 0.018,
          k * (0.051 + h * 0.062),
          -0.191 + u * 0.4,
          0.034 + 0.012 * h,
          0.137,
          -1.55 + k * 0.26,
          0.07,
          -k * 0.14,
        );
        for (let r = 0; r < 2; r++)
          plate(
            eye,
            (r + i) % 3 === 0 ? ridge : metal,
            0.041 + h * 0.038 - 0.019 * r,
            k * (0.082 + 0.033 * r + 0.061 * h),
            -0.216 + u * 0.454 - 0.023 * r,
            0.035 + 0.009 * h,
            0.146,
            -1.55 + k * 0.41,
            0.18,
            -k * 0.17,
          );
      }
    }
    // Hooked outer nostril with an actual inset aperture and a folded inner rim.
    for (let i = 0; i < 6; i++) {
      const a = i / 6;
      plate(
        side,
        i % 3 ? metal : ridge,
        0.185 + a * 0.132,
        0.191 + 0.047 * a,
        -1.651 + a * 0.457,
        0.085,
        0.23,
        -0.77,
        0.28,
        -0.192,
      );
    }
    const nostril = group(side, 0.222, 0.158, -1.555);
    nares.push(nostril);
    nostril.rotation.set(0.23, 0.55, 0.73, "YXZ");
    // Pinch one end of the opening and roll the alar fold back into
    // the muzzle. The dark funnel is recessed behind the breathing lip.
    function aperture(u, radius, depth) {
      const angle = u * tau,
        c = Math.cos(angle),
        sn = Math.sin(angle);
      const y = 0.054 * c * (1 - 0.42 * sn) * radius + 0.023 * sn;
      return [depth + 0.012 * sn, y, 0.116 * sn * radius];
    }
    mesh(
      nostril,
      surface(44, 16, (u, v) => {
        const h = Math.sin(v * Math.PI);
        return aperture(
          1 - u,
          0.84 + v * 1.27,
          0.09 + 0.038 * h - 0.112 * v * v,
        );
      }),
      ridge,
    );
    const inlet = black.clone();
    inlet.side = T.DoubleSide;
    mesh(
      nostril,
      surface(44, 12, (u, v) => aperture(u, 0.88 * (1 - v), 0.092 - 0.065 * v)),
      inlet,
    );
    sweep(
      nostril,
      wet,
      Array.from({ length: 20 }, (_, i) => [
        ...aperture(i / 36, 0.89, 0.095),
        0.004 + 0.003 * Math.sin((Math.PI * i) / 19),
      ]),
      7,
      25,
    );
    for (let j = 0; j < 8; j++) {
      const p = aperture(0.44 + 0.076 * j, 1.78, 0.057);
      plate(
        nostril,
        j % 3 ? ridge : metal,
        ...p,
        0.024 + 0.009 * Math.cos(3 * j),
        0.083,
        -1.44,
        0.09,
        -0.21,
      );
    }
    // Tapered lateral lip flanges and a secondary line of labial scales.
    const lip = [],
      mandible = [],
      sockets = [],
      lowerSockets = [];
    for (let i = 0; i <= 17; i++) {
      const u = i / 17,
        z = -1.71 + u * 1.52,
        x = 0.167 + 0.291 * u + 0.045 * Math.sin(Math.PI * u * 1.54);
      const top = -0.116 + 0.064 * u + 0.023 * Math.sin(9 * u);
      lip.push([x, top, z, 0.048 + 0.016 * Math.sin(u * 6), 0.049]);
      mandible.push([x - 0.009, -0.066, z, 0.055, 0.039]);
      const fang = i === 2 || i === 6 || i === 15;
      sockets.push([
        x - 0.026,
        top - 0.023,
        z,
        0.052,
        0.037 + (fang ? 0.019 : 0.004 * Math.cos(i * 4.52)),
      ]);
      lowerSockets.push([
        x - 0.044,
        -0.052,
        z + 0.03,
        0.051,
        0.028 + 0.006 * Math.cos(i * 3.18),
      ]);
      if (i > 0) {
        const big = fang;
        const length =
          (0.88 + 0.16 * Math.sin(i * 5.73 + s * 0.38)) *
          (big
            ? 0.289
            : i % 3 === 0
              ? 0.176
              : 0.122 + 0.029 * (1 + Math.sin(i * 4.2)));
        const w = big ? 0.055 : 0.038 + 0.005 * Math.sin(i);
        const root = x - 0.009;
        spike(
          side,
          ivory,
          [root, top + 0.006, z, w],
          [root + 0.01, top - 0.56 * length, z + length * 0.072],
          [
            root - 0.021,
            top - length,
            z + length * (0.315 + 0.127 * Math.sin(i * 0.71)),
          ],
        );
        oval(
          side,
          wet,
          [root - 0.016, top - 0.036, z],
          [w * 1.21, 0.031, w * 1.16],
          undefined,
          9,
        );
        oval(
          chin,
          wet,
          [root - 0.039, -0.048, z + 0.045],
          [0.032, 0.027, 0.038],
          undefined,
          8,
        );
        const lower =
          0.066 +
          0.027 * Math.sin(i * 1.55) +
          (i === 3 || i === 10 ? 0.079 : 0);
        spike(
          chin,
          ivory,
          [root - 0.032, -0.073, z + 0.045, 0.032],
          [root - 0.039, -0.006, z + 0.05],
          [root - 0.052, lower - 0.024, z + 0.075],
        );
        plate(
          side,
          i % 3 === 0 ? metal : ridge,
          x + 0.022,
          top + 0.028,
          z,
          0.061 + 0.01 * Math.sin(4 * i),
          0.16 + 0.046 * Math.sin(i * 1.23),
          -1.4,
          0.087,
          -0.05,
        );
        plate(
          chin,
          i % 2 ? ridge : metal,
          x + 0.009,
          -0.112,
          z,
          0.081,
          0.21,
          -1.79,
          0.139,
          0.21,
        );
        if (i % 2 === 0 && i !== 4)
          spike(
            chin,
            metal,
            [x - 0.023, -0.173, z, 0.049 + 0.014 * Math.sin(i)],
            [x + 0.034, -0.29, z + 0.037],
            [
              x + 0.05,
              -0.31 - 0.071 * Math.sin(i * 0.64),
              z + 0.117 + 0.06 * Math.sin(i * 2),
            ],
          );
      }
    }
    sweep(side, gum, sockets, 12, 64);
    sweep(chin, gum, lowerSockets, 12, 64);
    sweep(side, metal, lip, 14, 56);
    sweep(chin, ridge, mandible, 10, 42);
    // Two folds close the rear of the mouth. Each lower edge follows
    // the jaw hinge so the membrane stretches when the dragon exhales.
    const cheek = group(side);
    const lining = surface(14, 10, (u, v) => [u, v, 0]);
    const velvet = gum.clone();
    velvet.side = T.DoubleSide;
    velvet.color.multiplyScalar(0.56);
    const inner = group(cheek);
    mesh(inner, lining, velvet);
    folds.push(lining);
    // Hinged outer jaw with layered scales over the masseter.
    oval(
      side,
      hide,
      [0.438, -0.026, -0.159],
      [0.149, 0.228, 0.321],
      [-0.36, 0, 0],
      20,
    );
    for (let j = 0; j < 6; j++) {
      const z = -0.513 + j * 0.097;
      plate(
        side,
        j % 2 ? ridge : metal,
        0.467 + 0.097 * Math.sin(j * 0.506),
        -0.112 + 0.036 * j,
        z,
        0.085,
        0.33,
        -1.41,
        0.28,
        -0.31,
      );
    }
    // Small, staggered muzzle shields lead up to the orbital ridge.
    for (let j = 0; j < 14; j++)
      for (let k = 0; k < 5; k++) {
        if (k >= 3 && j < 4) continue;
        if (k >= 2 && j > 11) continue;
        const u = (j + (k % 2) * 0.51) / 14,
          z = -1.548 + 0.975 * u;
        const a = 1.94 - 0.32 * k;
        const x = (0.279 + 0.137 * u + 0.014 * Math.sin(6 * u)) * Math.sin(a);
        const y = 0.075 + 0.053 * u + (0.211 + 0.067 * u) * Math.cos(a);
        plate(
          side,
          (j + k) % 4 ? ridge : metal,
          x,
          y,
          z,
          0.049 + 0.019 * u,
          0.173 + 0.024 * k,
          -a,
          0.083,
          -0.19,
        );
      }
    for (let i = 0; i < 8; i++) {
      const z = -0.76 + 0.131 * i,
        y = 0.325 + i * 0.039;
      plate(
        side,
        i % 3 ? metal : bronze,
        0.351 + i * 0.051,
        y + 0.063,
        z,
        0.076 + 0.012 * i,
        0.417,
        -0.73,
        0.385,
        -0.41,
      );
      if (i > 3)
        spike(
          side,
          ridge,
          [0.374 + i * 0.036, y, z, 0.068],
          [0.49 + i * 0.038, y + 0.162, z + 0.21],
          [0.63 + i * 0.032, y + 0.199, z + 0.443],
        );
    }
    // Facial ruff built from four fans of overlapping, tapering gill covers.
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 5; k++) {
        const x = 0.428 + j * 0.064 - 0.021 * Math.abs(2 - k);
        const y = 0.087 + 0.081 * j - 0.068 * k;
        const z = -0.418 + j * 0.203 + 0.037 * k;
        plate(
          side,
          (j + k) % 3 ? ridge : metal,
          x,
          y,
          z,
          0.101 + 0.022 * j,
          0.391 + 0.097 * j,
          -1.27 - 0.111 * k,
          0.34,
          -0.41 + k * 0.183,
        );
      }
    for (let k = 0; k < 6; k++) {
      const i = k / 6;
      plate(
        side,
        k % 2 ? metal : ridge,
        0.54 + 0.063 * Math.sin(i * 2),
        0.206 - 0.372 * i,
        -0.137,
        0.114,
        0.57,
        -1.28,
        0.43,
        i - 0.52,
      );
    }
    for (let j = 0; j < 3; j++) {
      const u = j / 3;
      spike(
        chin,
        j === 0 ? bronze : metal,
        [0.074 + j * 0.044, -0.146, -1.52 + 0.129 * j, 0.087],
        [0.1 + 0.134 * u, -0.342, -1.51 + 0.142 * j],
        [0.117 + 0.192 * u, -0.547 - 0.142 * (1 - u), -1.363 + 0.241 * j],
      );
    }
    sweep(
      chin,
      wet,
      [
        [0.018, 0.035, -0.937, 0.064],
        [0.034, 0.025, -1.196, 0.038],
        [0.083, 0.016, -1.446, 0.001],
      ],
      9,
    );
  }
  return (t, breath, bank = 0, inhale = 0, gaze = 0, flinch = 0, attention) => {
    for (const lining of folds) {
      const { position, uv } = lining.attributes;
      const a = jaw.rotation.x;
      for (let j = 0; j < position.count; j++) {
        const u = uv.getX(j),
          v = uv.getY(j),
          z = -0.715 + 0.58 * u;
        const r = Math.sin(v * Math.PI);
        position.setXYZ(
          j,
          0.289 + u * 0.13 - r * (0.022 + 0.013 * Math.cos(15 * u)),
          lerp(
            -0.064,
            jaw.position.y - z * Math.sin(a) - 0.059 * Math.cos(a),
            v,
          ),
          lerp(z, jaw.position.z + z * Math.cos(a) - 0.059 * Math.sin(a), v) +
            0.124 * r * (1 - u),
        );
      }
      position.needsUpdate = true;
      lining.computeVertexNormals();
    }
    const phase = (t + 0.13 * Math.sin(t * 0.84)) % 5.9;
    const lid =
      Math.exp(-(((phase - 3.75) / 0.077) ** 2)) +
      (0.39 + 0.37 * Math.sin(t * 0.48)) *
        Math.exp(-(((phase - 4.06) / 0.059) ** 2));
    for (const eye of eyes)
      eye(
        t,
        Math.max(lid, 0.89 * flinch ** 3),
        breath,
        bank,
        inhale,
        gaze,
        attention,
      );
    for (const nose of nares)
      nose.scale.set(
        1,
        1 + 0.13 * inhale + 0.21 * breath + 0.035 * Math.sin(4.1 * t),
        1 + 0.029 * inhale,
      );

    hot.emissiveIntensity = 0.78 + 0.13 * Math.sin(t * 4) + breath * 2.6;
    gum.emissiveIntensity = 0.028 + breath * 0.49;
  };
}

// Layered throat shields and rows of small lateral scales flow along the neck.
export function mantle(body, profile, M, spike, torso) {
  const { metal, bronze, horn, ridge } = M;
  for (let i = 1; i < profile.length - 2; i++) {
    const [z, y, w, h] = profile[i],
      [z2, , w2] = profile[i + 1];
    // Build the collar perpendicular to the spine, including the curved throat.
    const { position, normal } = torso.geometry.attributes;
    const stride = 49;
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 22; j++) {
        const t = (k + 0.38 * (j % 2)) / 3;
        const u = (j + 0.48 * (k % 2)) / 22;
        const index = Math.round((i + t) * 6) * stride + Math.round(u * 48);
        const p = V().fromBufferAttribute(position, index);
        const n = V().fromBufferAttribute(normal, index);
        const tangent = V()
          .fromBufferAttribute(position, index + stride)
          .sub(V().fromBufferAttribute(position, index - stride))
          .normalize();
        const axis = n.clone().cross(tangent).normalize();
        const down = Math.sin(u * tau);
        const m = down > 0.68 ? bronze : (j + i + k) % 3 ? metal : ridge;
        const size = lerp(w, w2, t) * (0.211 + 0.018 * Math.cos(j * 4));
        p.addScaledVector(n, 0.019);
        const o = plate(body, m, ...p.toArray(), size, (z2 - z) * 0.78 + 0.134);
        o.quaternion.setFromRotationMatrix(
          new T.Matrix4().makeBasis(axis, n, tangent.copy(axis).cross(n)),
        );
        if (k === 1 && i < 6 && Math.abs(Math.cos(tau * u)) > 0.991 && down < 0)
          spike(
            body,
            metal,
            [p.x, p.y, p.z, 0.124],
            [1.21 * p.x, p.y + 0.119, p.z + 0.341],
            [1.364 * p.x, p.y + 0.163, p.z + 0.637],
          );
      }
    if (i < 6 || i > 8) {
      const long = i < 6 ? 0.87 : 0.53;
      const b = long * (0.75 + 0.21 * Math.sin(i * 2.34));
      spike(
        body,
        metal,
        [0, y + h * 0.86, z, w * 0.302],
        [0, y + h + b * 0.59, z + 0.182],
        [0, y + h + b, z + 0.605],
        true,
      );
      for (const s of [-1, 1]) {
        spike(
          body,
          bronze,
          [s * w * 0.49, y + h * 0.73, z, 0.124],
          [s * (w * 0.62 + 0.084), y + h * 0.98, z + 0.258],
          [s * (w * 0.79 + 0.14), y + h * 1.12, z + 0.57],
        );
        for (let j = 0; j < 3; j++)
          plate(
            body,
            j === 2 ? bronze : ridge,
            s * (0.076 + j * 0.076),
            y + h + 0.075 - j * 0.023,
            z - 0.066 + j * 0.105,
            0.106,
            0.476,
            -s * 0.46,
            s * 0.24,
            -0.4,
          );
      }
    }
  }
}

export function talons(g, a, M, spike) {
  const { hide, horn, metal, bronze, ridge } = M;
  // shoulder cap, biceps and a transverse elbow spur
  spike(
    g,
    metal,
    [0.47, -0.806, a * 0.357, 0.156],
    [0.592, -0.783, a * 0.679],
    [0.69, -0.64, a * 0.996],
  );
  oval(
    g,
    hide,
    [0.425, -1.743, -0.288 * a],
    [0.274, 0.209, 0.237],
    [0.17, 0, 0],
    16,
  );
  for (let j = 0; j < 4; j++) {
    const u = j - 1.5,
      x = 0.428 + u * 0.167,
      z = -0.289 * a,
      ext = 0.102 * Math.abs(u);
    sweep(
      g,
      hide,
      [
        [0.422, -1.69, z + 0.049, 0.134],
        [0.415 + u * 0.124, -1.773, z - 0.067, 0.122],
        [x, -1.866, z - 0.276 + ext, 0.102],
        [x + u * 0.024, -1.966, z - 0.398 + ext, 0.093],
        [x + u * 0.028, -2.008, z - 0.41 + ext, 0.037],
      ],
      12,
      15,
    );
    for (let k = 0; k < 3; k++)
      plate(
        g,
        k === 2 ? bronze : metal,
        x + u * 0.02 * k,
        -1.706 - k * 0.065,
        z - 0.164 - k * 0.087 + ext,
        0.089,
        0.248,
        0,
        Math.PI - u * 0.081,
        -0.445,
      );
    spike(
      g,
      horn,
      [x + u * 0.018, -1.923, z - 0.314 + ext, 0.099],
      [x + u * 0.047, -1.973, z - 0.567 + ext],
      [x + u * 0.075, -2.266 + 0.054 * Math.abs(u), z - 0.636 + ext],
    );
  }
  spike(
    g,
    bronze,
    [0.467, -1.676, -0.246 * a + 0.132, 0.096],
    [0.524, -1.747, -0.246 * a + 0.319],
    [0.573, -1.942, -0.246 * a + 0.364],
  );
}

export function fingers(wing, curves, M, spike) {
  const { ridge, metal, bronze, horn, hide } = M;
  for (let k = 0; k < 5; k++) {
    const path = curves[k];
    const count = k === 0 ? 24 : 10;
    for (let j = 1; j < count; j++) {
      const u = j / count,
        p = path.getPoint(u),
        t = path.getTangent(u);
      const width = (k === 0 ? 0.17 : 0.096) * (1 - u * 0.84);
      const bend = Math.atan2(t.x, t.z);
      const cap = plate(
        wing,
        j % 3 ? metal : ridge,
        p.x,
        p.y + width * 0.73,
        p.z,
        width * 1.13,
        k === 0 ? 0.541 : 0.62,
      );
      cap.rotation.set(-Math.asin(t.y), bend, 0, "YXZ");
      if (j === 3 || j === 7) {
        oval(
          wing,
          ridge,
          p.toArray(),
          [1.25 * width, 1.28 * width, 1.44 * width],
          [0, bend, 0],
        );
      }
      if (k === 0 && j % 4 === 0)
        spike(
          wing,
          j === 4 ? bronze : metal,
          [p.x, p.y + 0.045, p.z, width * 0.92],
          [p.x + 0.15, p.y + width * 2.4, p.z - 0.08],
          [p.x + 0.44, p.y + width * 3.68, p.z - 0.1],
        );
    }
  }
  // Tendons converge at the thumb claw.
  for (let i = 0; i < 4; i++) {
    const p = curves[i].getPoint(0.184);
    sweep(
      wing,
      i === 0 ? metal : ridge,
      [
        [2.46, 1.496, -0.49, 0.027],
        [3.025 + i * 0.026, 1.93, -1.32 + i * 0.05, 0.066],
        [3.449, 2.15, -1.634 + 0.067 * i, 0.091],
        [p.x, p.y + 0.058, p.z, 0.018],
      ],
      9,
      16,
    );
  }
}

// Follow the limb's true surface, so the keratin tiles do not float when the joint rotates.
export function sheathe(g, tube, M, rows, around, from, to, width, length) {
  const { position, normal, uv } = tube.geometry.attributes;
  let stride = 1;
  while (uv.getX(stride) === 0) stride++;
  const count = position.count / stride - 1,
    sides = stride - 1;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < around; j++) {
      const k = clamp(
        Math.round(lerp(from, to, (i + 0.35 * (j % 2)) / rows) * count),
        1,
        count - 1,
      );
      const v =
        stride * k +
        (Math.round((sides * (j + 0.5 * (i % 2))) / around) % sides);
      const n = V().fromBufferAttribute(normal, v).normalize();
      const p = V().fromBufferAttribute(position, v);
      const t = V()
        .fromBufferAttribute(position, v + stride)
        .sub(V().fromBufferAttribute(position, v - stride))
        .normalize();
      const axis = n.clone().cross(t).normalize();
      const m = new T.Matrix4().makeBasis(axis, n, t.copy(axis).cross(n));
      const o = plate(
        g,
        (i + j) % 3 ? M.metal : M.ridge,
        ...p.toArray(),
        width * (1 - (0.46 * i) / rows),
        length,
      );
      o.quaternion.setFromRotationMatrix(m);
    }
}
