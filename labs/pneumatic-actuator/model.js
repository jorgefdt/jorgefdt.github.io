import { Cylinder, ambient } from "./gas.js?v=3.1.1";
import { Servo, loadAt } from "./control.js?v=3.1.1";
// Gauge pressure in bar, dimensions in mm, actual chamber flow in L/min.
export function calculate(p, direction) {
  if (Object.values(p).some((x) => !Number.isFinite(x) || x < 0))
    throw new RangeError("Enter a finite, nonnegative value.");
  if (!p.stroke || !p.temperature || !p.bore)
    throw new RangeError(
      "Stroke, absolute temperature and bore must be positive.",
    );
  if (p.rod >= p.bore)
    throw new RangeError(
      "Rod diameter must be smaller than the bore. Adjust the rod or bore first.",
    );
  if (p.target > 100) throw new RangeError("Target travel cannot exceed 100%.");

  if (!p.mass || !p.dead)
    throw RangeError("Mass and dead volume must be positive.");
  if (p.deadband >= 100) throw RangeError("Valve deadband must be below 100%.");
  const inner = direction === "extend" ? 0 : p.rod;
  const area = (Math.PI * (p.bore - inner) * (p.bore + inner)) / 4;
  const force = p.pressure * 0.1 * area;
  const margin = force - p.friction - p.load - p.disturbance;
  const available = Math.max(0, margin);
  const speed = Math.min(p.speedCap, (p.flow * 1e6) / 60 / area);
  if (
    !(area > 0) ||
    ![area, force, margin, speed, speed / p.stroke].every(Number.isFinite)
  )
    throw new RangeError(
      "These values exceed the numerical range of the model.",
    );
  return {
    inner,
    area,
    force,
    available,
    kgf: available / 9.80665,
    speed,
  };
}

export class Stroke {
  constructor(input, direction) {
    this.direction = direction;
    this.tune(input);
    this.rewind();
  }
  tune(input) {
    const metrics = calculate(input, this.direction);
    this.input = Object.freeze({ ...input });
    this.metrics = metrics;
    this.settled = 0;
    if (this.status === "Complete") this.status = "Paused";
  }
  rewind() {
    this.servo = new Servo();
    this.opening = 0;
    this.plant = new Cylinder(this.input, this.direction === "extend");
    this.time = this.settled = 0;
    this.status = "Ready";
  }
  get travel() {
    return this.plant.x / this.plant.length;
  }
  get load() {
    return loadAt(this.input, this.time);
  }
  get velocity() {
    return this.plant.v / this.plant.length;
  }
  get pressureA() {
    return (this.plant.a.pressure(this.input.temperature) - ambient) / 1e5;
  }
  get pressureB() {
    return (this.plant.b.pressure(this.input.temperature) - ambient) / 1e5;
  }
  get warning() {
    const p = this.input;
    if (!p.flow || !p.speedCap || !p.gain)
      return "Check flow, velocity ceiling and position gain.";
    if (this.metrics.available <= p.breakaway)
      return "Insufficient static force for forward breakaway.";
    return "";
  }
  run() {
    if (this.status === "Complete") this.rewind();
    this.status =
      this.warning && !this.time && this.input.target ? "Stalled" : "Running";
  }
  pause() {
    if (this.status === "Running") this.status = "Paused";
  }
  advance(seconds) {
    const p = this.input;
    while (seconds > 1e-12 && this.status === "Running") {
      const dt = Math.min(seconds, 1 / 2400);
      const error = p.target / 100 - this.travel;
      this.opening = this.servo.step(p, error, this.velocity, dt);
      this.plant.step(p, this.opening, dt, this.load);
      this.time += dt;
      seconds -= dt;
      if (
        ![this.travel, this.velocity, this.pressureA, this.pressureB].every(
          Number.isFinite,
        )
      ) {
        this.rewind();
        this.status = "Numerical limit";
        break;
      }
      this.settled =
        Math.abs(error) < 0.001 && Math.abs(this.velocity) < 0.001
          ? this.settled + dt
          : 0;
      if (
        this.settled > 0.2 &&
        !(p.pulse && p.duration && this.time < p.delay + p.duration + 0.2) &&
        Math.abs(this.opening) < 0.005
      )
        this.status = "Complete";
    }
  }
}
