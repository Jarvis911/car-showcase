// Shared descriptions for the rushes, encoder and editable project. All
// source frames run at 60 Hz, including the wheel-camera pickup.
import { worldCut } from "../src/tour/world-cut.js";

export const clips = {
  miami: { vehicle: "porsche", name: "Miami-911-GT3-RS" },
  cyberpunk: { vehicle: "centenario", name: "Cyberpunk-Centenario" },
  china: { vehicle: "laferrari", name: "Li-River-LaFerrari" },
  japan: { vehicle: "supra", name: "Fuji-Supra" },
  wheel: {
    vehicle: "porsche",
    name: "Miami-Wheel-Insert",
    route: "miami",
    lens: "wheel",
    first: 87,
    count: 76,
  },
};
export function clipFrames(key) {
  const {
    vehicle,
    route = key,
    lens = "auto",
    first = 0,
    count = 900,
  } = clips[key];
  return Array.from({ length: count }, (_, i) => ({
    route,
    vehicle,
    lens,
    frame: i + first,
  }));
}
export function editList() {
  const shots = [];
  for (const [index, frame] of worldCut(30).entries()) {
    const key = frame.lens === "auto" ? frame.route : frame.lens;
    const src = clips[key];
    const origin = frame.frame - (src.first || 0);
    if (frame.key)
      shots.push({
        key,
        name: src.name,
        offset: index,
        start: origin,
        duration: 0,
      });
    const row = shots.at(-1);
    if (
      !row ||
      src.vehicle !== frame.vehicle ||
      row.key !== key ||
      row.start + 2 * row.duration !== origin ||
      origin < 0 ||
      origin + 2 > (src.count || 900)
    )
      throw Error("Source frames for edit are not continuous at " + index);
    row.duration++;
  }
  return shots;
}
