// Bore and stroke are published dimensions. Journal spacing, connecting
// rod length and valve events are visualization parameters.
const dimensions = {
  supra: [86, 86, 0, 100, 142, [1, 5, 3, 6, 2, 4]],
  centenario: [95, 76.4, 60, 108, 143, [1, 4, 2, 6, 3, 5]],
  laferrari: [94, 75.2, 65, 108, 143, [1, 5, 3, 6, 2, 4]],
  p1: [93, 69.9, 90, 108, 144, [1, 3, 4, 2]],
};
export function specification(id) {
  const [bore, stroke, vee, gap, rod, order] = dimensions[id],
    n = order.length;
  const banks = vee ? [-1, 1] : [0],
    tilt = (vee * Math.PI) / 360;
  const length = n * gap,
    half = length / 2;
  const pins = Array.from({ length: n }, (_, j) => {
    const fire = (order.indexOf(j + 1) * Math.PI * 4) / n;
    return { j, fire, phase: -fire - tilt, z: half - (j + 0.5) * gap };
  });
  const cylinders = banks.flatMap((s) =>
    pins.map((p) => ({
      ...p,
      bank: s,
      z: p.z + s * 12,
      tdc: p.fire + (s === 1 ? tilt * 2 : 0),
      number: s === 1 ? 2 * n - p.j : p.j + 1,
    })),
  );
  return {
    id,
    bore,
    stroke,
    vee,
    tilt,
    gap,
    rod,
    banks,
    n,
    length,
    half,
    pins,
    cylinders,
    inline: !vee,
    p1: id === "p1",
    ferrari: id === "laferrari",
    lambo: id === "centenario",
  };
}
export function position(spec, cylinder, a) {
  const phase = a - cylinder.tdc,
    r = spec.stroke / 2;
  const x = r * Math.sin(phase),
    y = r * Math.cos(phase),
    reach = Math.sqrt(spec.rod ** 2 - x * x);
  return { x, y, height: y + reach, swing: Math.atan2(x, reach) };
}
