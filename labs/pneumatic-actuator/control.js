// Normalized travel feedback. Differentiate the measured position to avoid
// a derivative kick when the user changes the target.
export class Servo {
  integral = 0;
  spool = 0;
  step(p, error, velocity, dt) {
    const pd = p.gain * error - p.damping * velocity;
    if (!p.integral) this.integral = 0;
    const proposed = this.integral + p.integral * error * dt;
    if (Math.abs(pd + proposed) <= 1 || (pd + proposed) * error < 0)
      this.integral = Math.max(-1, Math.min(1, proposed));
    const command = Math.max(-1, Math.min(1, pd + this.integral));
    this.spool +=
      (command - this.spool) * (p.lag ? -Math.expm1((-dt * 1000) / p.lag) : 1);
    const band = p.deadband / 100;
    return (
      (Math.sign(this.spool) * Math.max(0, Math.abs(this.spool) - band)) /
      (1 - band)
    );
  }
}

export function loadAt(p, t) {
  const active = t >= p.delay && t < p.delay + p.duration;
  return p.load + p.disturbance + (active ? p.pulse : 0);
}
