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

  const inner = direction === "extend" ? 0 : p.rod;
  const area = (Math.PI * (p.bore - inner) * (p.bore + inner)) / 4;
  const force = p.pressure * 0.1 * area;
  const margin = force - p.friction - p.load - p.disturbance;
  const available = Math.max(0, margin);
  const speed = Math.min(p.speedCap, (p.flow * 1e6) / 60 / area);
  const stiffness = p.gain * (p.temperature / 293);
  if (
    !(area > 0) ||
    ![area, force, margin, speed, speed / p.stroke, stiffness].every(
      Number.isFinite,
    )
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
    stiffness,
  };
}

// Normalized teaching response. Force is a feasibility gate, not acceleration.
export class Stroke {
  constructor(input, direction) {
    this.input = Object.freeze({ ...input });
    this.direction = direction;
    this.metrics = calculate(input, direction);
    this.rewind();
  }

  tune(input) {
    const metrics = calculate(input, this.direction);
    this.input = Object.freeze({ ...input });
    this.metrics = metrics;
    if (this.status === "Running" && this.warning) this.status = "Stalled";
    if (this.status === "Complete") this.status = "Paused";
  }

  rewind() {
    this.time = this.travel = this.velocity = 0;
    this.status = "Ready";
  }

  get warning() {
    if (!this.input.target) return "";
    if (!this.metrics.available)
      return "Insufficient force to overcome resistance.";
    if (!this.metrics.speed)
      return "Flow and speed limit must be positive for motion.";
    if (!this.metrics.stiffness) return "Increase gain to enable motion.";
    return "";
  }

  run() {
    if (this.status === "Complete") this.rewind();
    this.status = this.warning
      ? "Stalled"
      : this.input.target || this.travel
        ? "Running"
        : "Complete";
  }

  pause() {
    if (this.status === "Running") this.status = "Paused";
  }

  advance(seconds) {
    const { target, stroke, damping } = this.input;
    const { stiffness, speed } = this.metrics;
    const limit = speed / stroke;
    // Implicit spring and damping terms for adjustable gains.
    while (seconds > 0 && this.status === "Running") {
      const dt = Math.min(seconds, 1 / 240);
      const error = target / 100 - this.travel;
      const next =
        (this.velocity + dt * stiffness * error) /
        (1 + dt * damping + dt * dt * stiffness);
      this.velocity = Math.max(-limit, Math.min(limit, next));
      this.travel = Math.max(0, Math.min(1, this.travel + this.velocity * dt));
      this.time += dt;
      seconds -= dt;
      if (
        Math.abs(target / 100 - this.travel) < 0.001 &&
        Math.abs(this.velocity) < Math.min(0.001, limit * 0.01)
      ) {
        this.status = "Complete";
        this.velocity = 0;
      }
    }
  }
}
