// One edit list for WebCodecs and the high-resolution frame render.
// In-points refer to a 60 Hz source. At 30 Hz we take every other frame.
// A beat is 0.625 s, so round boundaries once in output-frame space.
export const tourDuration = 30;
const edits = [
  // first beat, location, vehicle, source frame, optional dedicated lens
  [0, "miami", "porsche", 0],
  [4, "miami", "porsche", 87, "wheel"],
  [6, "miami", "porsche", 248],
  [9, "miami", "porsche", 393],
  [12, "cyberpunk", "centenario", 0],
  [15, "cyberpunk", "centenario", 247],
  [18, "cyberpunk", "centenario", 375],
  [22, "cyberpunk", "centenario", 592],
  [24, "china", "laferrari", 0],
  [28, "china", "laferrari", 246],
  [31, "china", "laferrari", 400],
  [33, "china", "laferrari", 532],
  [36, "japan", "supra", 0],
  [40, "japan", "supra", 255],
  [43, "japan", "supra", 379],
  [46, "miami", "porsche", 825],
];

export function worldCut(fps) {
  const boundary = (beat) => Math.round(beat * 0.625 * fps);
  const stride = 60 / fps;
  return edits.flatMap(
    ([beat, route, vehicle, inPoint, lens = "auto"], index) => {
      const size = boundary(edits[index + 1]?.[0] ?? 48) - boundary(beat);
      // End on the frame directly before the opening shot, even if the
      // preceding half-frame boundary rounded up at 30 fps.
      const first = index === edits.length - 1 ? 900 - size * stride : inPoint;
      return Array.from({ length: size }, (_, i) => ({
        route,
        vehicle,
        lens,
        frame: first + i * stride,
        key: i === 0,
      }));
    },
  );
}
