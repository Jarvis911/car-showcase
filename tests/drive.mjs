import assert from "node:assert/strict";
import { resolution } from "../src/resolution.js";
import {
  newRun,
  advance,
  sampleRun,
  laneWidth,
  district,
  roadFrame,
  cityLength,
} from "../src/drive/run.js";

const gas = { gas: true, left: false, right: false };
const headOn = newRun();
advance(headOn, gas, 8);
assert.ok(headOn.crashed);
assert.equal(headOn.passed, 2);
const stop = headOn.distance;
advance(headOn, gas, 1);
assert.equal(headOn.distance, stop);

const clear = newRun();
clear.cars = [];
advance(clear, gas, 20);
assert.equal(clear.speed, 296);
assert.equal(clear.gear, 7);
advance(clear, { ...gas, tap: -1 }, 1.2);
assert.ok(Math.abs(clear.x + laneWidth) < 0.05);
advance(clear, { ...gas, right: true }, 3);
assert.equal(clear.x, 8.1);
advance(clear, { ...gas, brake: true }, 7);
assert.equal(clear.speed, 0);
assert.equal(clear.gear, 1);
assert.equal(clear.rpm, 900);

const pass = newRun();
pass.cars[0].x = 2.3;
advance(pass, gas, 4);
assert.ok(!pass.crashed && pass.near === 1 && pass.passed >= 1);
const repeat = newRun();
repeat.speed = 296;
repeat.gear = 7;
for (let i = 0; i < 1800; i++) {
  const blocked = repeat.cars.filter((c) => Math.abs(c.gap) < 7);
  // Test long-run recycling independently of steering choices.
  const open = [0, -1, 1, -2, 2].filter((lane) =>
    blocked.every((c) => c.x !== lane * laneWidth),
  );
  assert.ok(open.length >= 2);
  repeat.x = open[0] * laneWidth;
  repeat.target = repeat.x / laneWidth;
  advance(repeat, gas, 1 / 60);
  assert.ok(!repeat.crashed);
  assert.ok(
    repeat.cars.every(
      (c) => c.gap >= -16 && c.gap <= 408 && Math.abs(c.x) <= 7.4,
    ),
  );
}
assert.ok(repeat.passed > 80);
console.log(
  "Drive simulation passed: shifts, braking, steering, impacts, close passes and traffic recycling.",
);

// A reproducible run with actual lane taps instead of teleporting the car.
// Run it with eight render cadences through every district and the loop seam.
const taps = [
  [230, 1],
  [320, -1],
  [450, -1],
  [520, -1],
  [620, 1],
  [710, 1],
  [790, -1],
  [830, 1],
  [880, -1],
  [900, 1],
  [970, -1],
  [1050, 1],
  [1120, 1],
  [1150, -1],
  [1200, -1],
  [1230, 1],
  [1310, -1],
  [1360, 1],
  [1470, 1],
  [1530, -1],
  [1580, 1],
  [1610, -1],
  [1640, 1],
  [1730, -1],
  [1800, 1],
  [1850, -1],
  [1900, 1],
  [1950, -1],
  [1980, 1],
  [2050, -1],
  [2110, 1],
  [2220, 1],
  [2280, -1],
  [2320, -1],
];
let reference;
for (const rate of [24, 30, 60, 72, 90, 120, 144, 240]) {
  const run = newRun();
  const districts = new Set();
  const inputs = new Map(taps.map(([tick, tap]) => [(tick * rate) / 60, tap]));
  let longest = 0;
  for (let n = 0; n < 40 * rate; n++) {
    const prev = run.score;
    advance(run, { ...gas, tap: inputs.get(n) }, 1 / rate);
    assert.ok(!run.crashed, "Collision at " + run.time + " s, " + rate + " Hz");
    assert.ok(run.score >= prev);
    assert.equal(run.score, Math.floor(run.distance) + run.bonus);
    longest = Math.max(longest, run.chain);
    districts.add(district(run.distance));
    assert.ok(
      run.cars.every(
        (c) => Number.isFinite(c.gap) && Math.abs(c.priorX) <= 7.4,
      ),
    );
  }
  assert.deepEqual([...districts], ["Brickell", "Biscayne Bay", "Downtown"]);
  assert.equal(district(run.distance), "Brickell");
  assert.ok(run.distance > cityLength);
  assert.equal(run.passed, 138);
  assert.equal(longest, 5);
  assert.equal(run.near, 38);
  assert.equal(run.score, 53433);
  reference ??= run;
  assert.deepEqual(run, reference);
}
// A 240 Hz display should still show forward motion on frames between ticks.
const smooth = newRun(),
  scratch = newRun();
smooth.speed = 120;
smooth.gear = 2;
let d0 = 0;
for (let j = 0; j < 240; j++) {
  advance(smooth, gas, 1 / 240);
  const score = smooth.score;
  const x = sampleRun(smooth, scratch);
  assert.ok(x.distance > d0);
  assert.equal(smooth.score, score);
  d0 = x.distance;
}
for (let d = 0; d < cityLength; d += 17) {
  const { offset } = roadFrame(d);
  assert.ok(Math.abs(offset(0)) < 1e-8);
  assert.ok(Math.abs(offset(0.1) - offset(-0.1)) < 1e-6);
  assert.ok(
    Math.abs(offset(126) - roadFrame(d + cityLength).offset(126)) < 1e-7,
  );
}
const combo = newRun();
combo.cars = [];
combo.remaining = 2;
combo.chain = 4;
advance(combo, gas, 2.1);
assert.equal(combo.chain, 0);
assert.equal(combo.score, Math.floor(combo.distance));
const launch = newRun();
advance(launch, gas, 3.2);
assert.ok(Math.abs(launch.speed - 100) < 2);
console.log(
  "Drive route, scoring, combo expiry, launch and 40-second control replay passed.",
);

const quality = resolution();
const scale = () => quality.ratio(1280, 800, 1.32);
for (let i = 0; i < 360; i++) quality.sample(1 / 30);
assert.equal(scale(), 1.32);
quality.sample(0.95);
for (let i = 0; i < 23; i++) quality.sample(1 / 30);
assert.equal(scale(), 1.32);
for (let i = 0; i < 160; i++) quality.sample(1 / 12);
assert.ok(scale() >= 0.55 && scale() < 1);
for (let i = 0; i < 720; i++) quality.sample(1 / 60);
assert.equal(scale(), 1.32);
assert.ok(quality.ratio(390, 844, 1.85) === 1.85);
assert.ok(quality.ratio(3840, 2160, 2) < 1);
const overloaded = resolution();
overloaded.sample(0.14);
assert.equal(overloaded.ratio(980, 670, 1.4), 1.4);
overloaded.sample(0.14);
assert.ok(overloaded.ratio(980, 670, 1.4) < 0.8);
console.log(
  "Adaptive rendering passed through sustained stalls and at 12, 30 and 60 Hz.",
);
