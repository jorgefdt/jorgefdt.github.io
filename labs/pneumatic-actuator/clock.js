// Integrate independently of display refresh. Ignore long background gaps.
export class Clock {
  reset() {
    this.pending = 0;
    this.last = undefined;
  }
  constructor() {
    this.reset();
  }
  tick(now, stroke, sample) {
    if (this.last !== undefined)
      this.pending += Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    const dt = 1 / 240;
    while (this.pending + 1e-12 >= dt && stroke.status === "Running") {
      stroke.advance(dt);
      this.pending -= dt;
      sample(stroke);
    }
  }
}
