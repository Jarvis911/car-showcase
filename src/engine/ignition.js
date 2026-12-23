import { X, up } from "./parts.js";

// The firing end sits at "tip", measured from the crank centre.
// V and inline banks use local +Y. The flat six uses opposed X axes.
export function sparkPlug(k, m, tip, z, side = 0) {
  const p = (h, y = 0, dz = 0) =>
    side ? [side * (tip + h), y, z + dz] : [y, tip + h, z + dz];
  const axis = side ? [side, 0, 0] : up;
  const cyl = (mat, h, r, length, n = 16) =>
    k.cyl(mat, p(h), r, length, side ? X : undefined, n);
  cyl(m.chrome, 2, 1.1, 4);
  cyl(m.ceramic, 5, 2.9, 5);
  cyl(m.steel, 15, 5.75, 19);
  k.pipe(
    m.zinc,
    0.91,
    [p(6, 4.9), p(0.2, 4.9), p(-1.9, 3.8), p(-1.9, 0)],
    9,
    6,
  );
  // One continuous thread, a sealing washer and wrench flats.
  const thread = Array.from({ length: 105 }, (_, i) =>
    p(
      6 + i * 0.165,
      5.83 * Math.cos((i * Math.PI) / 4),
      5.83 * Math.sin((i * Math.PI) / 4),
    ),
  );
  k.pipe(m.chrome, 0.62, thread, 104, 4);
  cyl(m.copper, 24, 8.5, 2);
  cyl(m.steel, 29, 9, 8, 6);
  cyl(m.ceramic, 44, 5.6, 24);
  for (let h = 39; h < 55; h += 3.5)
    k.ring(m.ceramic, p(h), 5.7, 1.1, axis, 12);
  cyl(m.chrome, 59, 3.5, 8);
}
