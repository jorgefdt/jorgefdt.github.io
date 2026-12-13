import test from "node:test";
import assert from "node:assert/strict";
import { Stroke } from "../model.js";
import { defaults } from "../parameters.js";

const make = (changes = {}, direction = "extend") =>
  new Stroke({ ...defaults(), ...changes }, direction);

test("force and flow calculations", () => {
  assert.equal(make().metrics.available.toFixed(2), "83.17");
  assert.equal(make({}, "retract").metrics.available.toFixed(2), "67.47");
  assert.equal(make().metrics.speed.toFixed(2), "16.98");
  assert.equal(make({ speedCap: 5 }).metrics.speed, 5);
});

test("domain is independent of slider presets", () => {
  assert.equal(make({ pressure: 10.234, rod: 24.99 }).input.pressure, 10.234);
  for (const patch of [
    { rod: 25 },
    { stroke: 0 },
    { pressure: -1 },
    { target: 101 },
    { flow: NaN },
  ])
    assert.throws(() => make(patch), RangeError);
});

test("overload and closed flow stall", () => {
  for (const s of [make({ load: 100 }), make({ flow: 0 })]) {
    s.run();
    s.advance(1);
    assert.equal(s.status, "Stalled");
    assert.equal(s.travel, 0);
  }
});

test("pause, rewind, partial target and replay", () => {
  const s = make({ target: 50 });
  s.run();
  s.advance(1);
  s.pause();
  const before = s.travel;
  s.advance(1);
  assert.equal(s.travel, before);
  s.rewind();
  assert.equal(s.velocity, 0);
  s.run();
  s.advance(20);
  assert.equal(s.status, "Complete");
  assert.ok(Math.abs(s.travel - 0.5) < 0.001);
  s.run();
  assert.equal(s.time, 0);
  assert.equal(s.travel, 0);
});
import { Clock } from "../clock.js";
test("live tuning retains position and integration is refresh independent", () => {
  function simulate(hz) {
    const s = make(),
      clock = new Clock();
    s.run();
    for (let i = 0; i <= hz; i++) clock.tick((i * 1000) / hz, s, () => {});
    const pos = s.travel;
    s.tune({ ...s.input, target: 70 });
    assert.equal(s.travel, pos);
    return pos;
  }
  assert.equal(simulate(60), simulate(120));
});
test("pressure, load and inertia affect trajectories", () => {
  function position(p) {
    const s = make(p);
    s.run();
    s.advance(0.1);
    return s.travel;
  }
  assert.ok(position({ pressure: 4 }) > position({}));
  assert.ok(position({ load: 90 }) < position({}));
  assert.ok(position({ mass: 5 }) < position({}));
});
import { Chamber, ambient } from "../gas.js";
test("sealed chamber conserves mass and follows isothermal compression", () => {
  const c = new Chamber(0.001, 0.0001, 293);
  const mass = c.mass;
  c.volume /= 2;
  c.connect(ambient, 0, 293, 0.01);
  assert.equal(c.mass, mass);
  assert.ok(Math.abs(c.pressure(293) - 2 * ambient) < 1e-7);
});
import { Servo, loadAt } from "../control.js";
import { validate, fresh } from "../setups.js";
test("pulse is reproducible and stops at its configured boundary", () => {
  const p = { ...defaults(), pulse: 25 };
  assert.deepEqual(
    [0, 1, 1.499, 1.5].map((t) => loadAt(p, t)),
    [10, 35, 35, 10],
  );
  const s = make(p);
  s.run();
  s.advance(1.2);
  const before = s.travel;
  s.rewind();
  s.run();
  s.advance(1.2);
  assert.equal(s.travel, before);
});
test("valve lag, deadband and anti-windup", () => {
  const c = new Servo(),
    p = { ...defaults(), lag: 100, integral: 1 };
  assert.ok(c.step(p, 1, 0, 0.01) < 0.1);
  assert.equal(c.integral, 0);
  assert.equal(new Servo().step({ ...p, deadband: 10 }, 0.01, 0, 0.01), 0);
  assert.throws(() => make({ deadband: 100 }), RangeError);
});
test("earlier setups migrate and bad ranges fail", () => {
  const data = fresh();
  data.version = 2;
  delete data.settings.pulse;
  assert.equal(validate(data).settings.pulse.value, 0);
  data.settings.flow.step = 0;
  assert.throws(() => validate(data));
});
