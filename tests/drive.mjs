import assert from "node:assert/strict";
import { newRun, advance, laneWidth } from "../src/drive/run.js";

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
  const next = repeat.cars
    .filter((c) => c.gap >= -5)
    .sort((a, b) => a.gap - b.gap)[0];
  // Test long-run recycling independently of steering choices.
  repeat.x = next.x === 0 ? laneWidth : 0;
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
