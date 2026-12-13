// SI units. Isothermal ideal gas, regulated source and atmospheric exhaust.
// Rated volume flow is measured at source conditions. The square-root
// restriction is illustrative, not a calibrated sonic nozzle law.
export const ambient = 101325;
const R = 287.05;
export class Chamber {
  constructor(area, volume, T) {
    this.area = area;
    this.volume = volume;
    this.mass = (ambient * volume) / (R * T);
  }
  pressure(T) {
    return (this.mass * R * T) / this.volume;
  }
  connect(reservoir, capacity, T, dt) {
    const delta = reservoir - this.pressure(T);
    const rate = capacity * Math.sqrt(Math.min(1, Math.abs(delta) / ambient));
    // A single valve step cannot push pressure past its reservoir.
    this.mass +=
      Math.sign(delta) *
      Math.min(rate * dt, (Math.abs(delta) * this.volume) / (R * T));
  }
}
export class Cylinder {
  constructor(p, extend) {
    const full = Math.PI * (p.bore / 2000) ** 2;
    const annular = (Math.PI * (p.bore - p.rod) * (p.bore + p.rod)) / 4e6;
    this.length = p.stroke / 1000;
    this.dead = p.dead * 1e-6;
    this.a = new Chamber(extend ? full : annular, this.dead, p.temperature);
    const back = extend ? annular : full;
    this.b = new Chamber(back, this.dead + this.length * back, p.temperature);
    this.x = this.v = 0;
  }
  step(p, opening, dt, load) {
    const { a, b } = this,
      T = p.temperature;
    const supply = ambient + p.pressure * 1e5;
    const capacity =
      (((Math.abs(opening) * p.flow) / 60000) * supply) / (R * T);
    const inlet = opening > 0 ? a : b,
      outlet = opening > 0 ? b : a;
    inlet.connect(supply, capacity, T, dt);
    outlet.connect(ambient, (capacity * p.exhaust) / 100, T, dt);
    const drive =
      (a.pressure(T) - ambient) * a.area - (b.pressure(T) - ambient) * b.area;
    const force = drive - load;
    const momentum = this.v * p.mass + force * dt;
    const threshold = (p.friction + (this.v === 0 ? p.breakaway : 0)) * dt;
    const v =
      Math.abs(momentum) <= threshold
        ? 0
        : (momentum - Math.sign(momentum) * p.friction * dt) /
          (p.mass + p.drag * dt);
    const cap = p.speedCap / 1000;
    this.v = Math.max(-cap, Math.min(cap, v));
    this.x = Math.min(this.length, Math.max(0, this.x + this.v * dt));
    if (this.x === 0 || this.x === this.length) this.v = 0;
    a.volume = this.dead + a.area * this.x;
    b.volume = this.dead + b.area * (this.length - this.x);
  }
}
