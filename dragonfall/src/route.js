// Metres along the gorge, east, elevation. The same spine drives the land,
// neutral flight and the chase camera, leaving steering room on both sides.
export const cliff = 228,
  ignition = 296,
  launch = 358,
  finish = 1860;
export const ease = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const roadX = (d) => 3.4 * (1 - Math.cos(((d - cliff) * Math.PI) / 57));
export const slope = (d) => 0.042 * (cliff - d);
const path = [
  [0, 0, -34],
  [launch, 0, -34],
  [455, 15, -48],
  [578, 52, -94],
  [685, 32, -125],
  [810, -28, -95],
  [942, -52, -50],
  [1055, -26, -25],
  [1182, 39, -46],
  [1289, 48, -86],
  [1418, -15, -121],
  [1528, -45, -71],
  [1660, -17, -12],
  [1790, 39, 6],
  [1900, 55, 8],
  [2200, 44, 8],
];
function tangent(i, k) {
  if (i === 0 || i === path.length - 1 || i === 1) return 0;
  const a = path[i - 1],
    b = path[i],
    c = path[i + 1];
  if ((b[k] - a[k]) * (c[k] - b[k]) <= 0) return 0;
  return (c[k] - a[k]) / (c[0] - a[0]);
}
function sample(d, k) {
  let i = 0;
  while (i < path.length - 2 && d > path[i + 1][0]) i++;
  const a = path[i],
    b = path[i + 1],
    len = b[0] - a[0],
    u = Math.max(0, Math.min(1, (d - a[0]) / len));
  return (
    a[k] +
    (b[k] - a[k]) * u * u * (3 - 2 * u) +
    len * u * (1 - u) * ((1 - u) * tangent(i, k) - u * tangent(i + 1, k))
  );
}
export const east = (d) => sample(d, 1),
  height = (d) => sample(d, 2);
export const forest = (d) =>
  ease(484, 602, d) * (1 - ease(809, 956, d)) +
  ease(1140, 1298, d) * (1 - ease(1456, 1585, d));
export const storm = (d) => ease(740, 1010, d) * (1 - ease(1380, 1630, d));
export const width = (d) => 23 - 12 * forest(d);
export const banks = [
  [448, -51, 21],
  [540, -69, 14],
  [902, -60, 23],
  [1180, -52, 24],
  [1260, -72, 19],
  [1522, -79, 15],
  [1675, -56, 12],
];
export function moisture(d, y) {
  let value = 0;
  for (const [z, h, r] of banks) {
    const q = ((d - z) / (r * 2.9)) ** 2 + ((y - h) / r) ** 2;
    if (q < 6) value += Math.exp(-q);
  }
  return Math.min(1, value);
}
