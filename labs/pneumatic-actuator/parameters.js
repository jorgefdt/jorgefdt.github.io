// Slider bounds are initial display preferences. Domain rules live in the model.
function parameter(label, unit, value, min, max, step = 1) {
  return { label, unit, value, min, max, step };
}

export const parameters = {
  mass: parameter("Moving mass", "kg", 1, 0.1, 10, 0.1),
  dead: parameter("Dead volume per port", "mL", 3, 0.1, 20, 0.1),
  drag: parameter("Viscous drag", "N·s/m", 35, 0, 200),
  breakaway: parameter("Extra breakaway friction", "N", 0.5, 0, 10, 0.1),
  pressure: parameter("Supply pressure", "bar", 2, 0, 6, 0.1),
  bore: parameter("Cylinder bore", "mm", 25, 16, 63),
  rod: parameter("Rod diameter", "mm", 10, 0, 25),
  friction: parameter("Friction force", "N", 5, 0, 50),
  load: parameter("Opposing load", "N", 10, 0, 200),
  stroke: parameter("Captive stroke", "mm", 100, 20, 200, 5),
  flow: parameter("Rated inlet flow", "L/min", 0.5, 0, 1, 0.1),
  speedCap: parameter("Velocity ceiling", "mm/s", 100, 0, 200),
  target: parameter("Target travel", "%", 100, 0, 100),
  temperature: parameter("Air temperature", "K", 293, 280, 320),
  gain: parameter("Position gain", "", 4, 1, 8, 0.5),
  damping: parameter("Velocity feedback", "s", 0.3, 0, 2, 0.05),
  integral: parameter("Integral gain", "1/s", 0, 0, 2, 0.01),
  deadband: parameter("Valve deadband", "%", 0, 0, 20, 0.1),
  lag: parameter("Valve time constant", "ms", 0, 0, 100, 1),
  exhaust: parameter("Exhaust capacity", "%", 100, 0, 200, 5),
  pulse: parameter("Load pulse", "N", 0, 0, 100),
  delay: parameter("Pulse start", "s", 1, 0, 10, 0.1),
  duration: parameter("Pulse duration", "s", 0.5, 0, 5, 0.1),
  disturbance: parameter("Additional opposing load", "N", 0, 0, 20),
};

export function defaults() {
  return Object.fromEntries(
    Object.entries(parameters).map(([key, spec]) => [key, spec.value]),
  );
}
