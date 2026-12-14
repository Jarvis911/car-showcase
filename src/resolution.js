// Keep a predictable pixel budget when switching cameras and keep the
// browser's display cadence separate from the physics clock.
const baseline = 1_840_000;
const ceiling = 3_680_000;
const floor = 325_000;
export function resolution() {
  let budget = baseline;
  let elapsed = 0,
    frames = 0,
    stalled = 0,
    headroom = 0;
  function sample(interval) {
    // Ignore time spent switching tabs and limit the weight of a single
    // slow shader compilation. Respond early to persistently slow frames.
    if (!(interval > 0)) return;
    stalled = interval > 0.1 ? stalled + 1 : 0;
    if (stalled >= 2) {
      // A backed-up GPU can block the next interaction. Don't wait for
      // an entire sample window when even two frames took over 200 ms.
      budget = floor;
      elapsed = frames = headroom = stalled = 0;
      return;
    }
    elapsed += Math.min(interval, 0.125);
    frames++;
    const mean = elapsed / frames;
    if (frames < 24 && !(frames >= 8 && mean > 0.06)) return;
    if (mean > 0.0375) {
      budget = Math.max(floor, budget * (mean > 0.06 ? 0.52 : 0.8));
      headroom = 0;
    } else if (mean < 0.02) {
      // Moving up more slowly avoids resizing the render targets during
      // short bursts of speed. A stable 30 Hz device keeps its resolution.
      if (++headroom >= 2) {
        budget = Math.min(ceiling, budget * 1.18);
        headroom = 0;
      }
    } else headroom = 0;
    elapsed = frames = 0;
  }
  function ratio(width, height, desired) {
    return Math.min(desired, Math.sqrt(budget / (width * height)));
  }
  return { sample, ratio };
}
