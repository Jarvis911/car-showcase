// Visual and acoustic tuning parameters. Redlines and firing intervals
// distinguish engine families. Load response, idle and mount motion are
// approximations for a stationary engine, not ECU maps or measured telemetry.
export const motors = {
  porsche: {
    title: "4.0 · Boxer six",
    type: "Naturally aspirated",
    cyl: 6,
    idle: 900,
    limit: 9000,
    rise: 0.33,
    fall: 0.53,
    catchAt: 0.77,
    boost: 0,
    roll: 1.9,
    lateral: 1.22,
    rock: 0.43,
    pitch: [1140, 2310, 6950],
    spread: 0.68,
    timbre: 1.34,
    resonance: 440,
  },
  supra: {
    title: "2JZ-GTE · Straight six",
    type: "Sequential twin turbo",
    cyl: 6,
    idle: 790,
    limit: 6800,
    rise: 0.58,
    fall: 0.77,
    catchAt: 0.53,
    boost: 1,
    roll: 2.82,
    lateral: 0.48,
    rock: 1.13,
    pitch: [1050, 2480, 4650],
    spread: 0.23,
    timbre: 0.85,
    resonance: 215,
  },
  p1: {
    title: "M838TQ · Flat-plane V8",
    type: "Twin turbo · Hybrid",
    cyl: 8,
    idle: 980,
    limit: 8500,
    rise: 0.4,
    fall: 0.48,
    catchAt: 0.61,
    boost: 0.78,
    roll: 2.47,
    lateral: 1.13,
    rock: 0.92,
    pitch: [1310, 2150, 5480],
    spread: 0.5,
    timbre: 1.05,
    resonance: 321,
  },
  centenario: {
    title: "L539 · 60° V12",
    type: "Naturally aspirated",
    cyl: 12,
    idle: 850,
    limit: 8600,
    rise: 0.42,
    fall: 0.68,
    catchAt: 0.73,
    boost: 0,
    roll: 2.28,
    lateral: 0.56,
    rock: 0.58,
    pitch: [880, 3000, 7470],
    spread: 0.82,
    timbre: 1.14,
    resonance: 375,
  },
  laferrari: {
    title: "F140 FE · 65° V12",
    type: "Naturally aspirated · Hybrid",
    cyl: 12,
    idle: 1000,
    limit: 9250,
    rise: 0.29,
    fall: 0.45,
    catchAt: 0.64,
    boost: 0,
    roll: 1.63,
    lateral: 0.47,
    rock: 0.68,
    pitch: [1000, 3450, 7900],
    spread: 0.69,
    timbre: 1.6,
    resonance: 528,
  },
};
const approach = (a, b, time, dt) => a + (b - a) * (1 - Math.exp(-dt / time));
export function dynamics(id) {
  const p = motors[id];
  let rpm = 0,
    t = 0,
    a = 0,
    spin = 0,
    surge = 0,
    spool = 0,
    elapsed = 0;
  function advance(dt, pedal, slow = false) {
    const before = rpm;
    t += dt;
    const age = t - p.catchAt;
    const input = age < 0 ? 0 : pedal;
    const rev =
      input > 0.98 && age > 0 ? Math.max(0, Math.sin(age * 47)) * 118 : 0;
    const drift =
      12 * Math.sin(t * 4.7) + 7 * Math.sin(9.93 * t) + 4 * Math.sin(2.49 * t);
    const flare = age < 0 ? 0 : Math.exp(-age / 0.39) * 1250;
    const aim =
      age < 0
        ? 205 + 23 * Math.sin(32 * t)
        : Math.min(
            p.limit,
            p.idle + drift + flare + (p.limit - p.idle) * input,
          ) - rev;
    rpm = approach(
      rpm,
      aim,
      age < 0.27 ? 0.08 : aim > rpm ? p.rise : p.fall,
      dt,
    );
    const acceleration = (rpm - before) / Math.max(0.0001, dt);
    surge = approach(surge, Math.tanh(acceleration / 6500), 0.087, dt);
    const norm = rpm / p.limit;
    spool = approach(
      spool,
      p.boost * input * Math.min(1, norm * 2.6),
      input > spool ? 0.34 : 0.21,
      dt,
    );
    elapsed += dt;
    const delta = (((rpm + before) * Math.PI) / 60) * dt;
    a += delta;
    spin += slow ? Math.min(delta, dt * (3 + norm * 15)) : delta;
    const impulse = age > 0 ? Math.exp(-age / 0.26) * Math.sin(age * 29) : 0;
    const cycle = (a * p.cyl) / 2;
    const shake =
      (0.67 + 0.24 * input + 0.75 * Math.exp(-(((rpm - 1450) / 600) ** 2))) *
      (1 - Math.exp(-t * 15));
    const vibration = {
      x:
        p.lateral * shake * (Math.sin(a) + 0.31 * Math.sin(cycle)) +
        2.7 * impulse,
      y:
        shake * (0.58 * Math.sin(cycle + 0.13) + 0.37 * Math.cos(2 * a)) +
        1.6 * impulse,
      z: shake * p.rock * (0.4 * Math.sin(a * 0.5) + 0.19 * Math.cos(cycle)),
      roll:
        p.roll *
        (0.0009 * shake * Math.sin(a) + 0.0059 * surge + 0.011 * impulse),
      pitch: p.rock * 0.0025 * Math.sin(a + 0.72) * shake,
    };
    return {
      rpm,
      t: elapsed,
      spin,
      throttle: input,
      spool,
      acceleration,
      vibration,
      fire: (rpm * p.cyl) / 120,
      age,
    };
  }
  return { advance };
}
