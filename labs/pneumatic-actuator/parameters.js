// Slider bounds are initial display preferences. Domain rules live in the model.
function parameter(label, unit, value, min, max, step = 1) {
  return { label, unit, value, min, max, step };
}

export const parameters = {
  pressure: parameter("Supply pressure", "bar", 2, 0, 6, 0.1),
  bore: parameter("Cylinder bore", "mm", 25, 16, 63),
  rod: parameter("Rod diameter", "mm", 10, 0, 25),
  friction: parameter("Friction force", "N", 5, 0, 50),
  load: parameter("Opposing load", "N", 10, 0, 200),
  stroke: parameter("Captive stroke", "mm", 100, 20, 200, 5),
  flow: parameter("Metered chamber flow", "L/min", 0.5, 0, 1, 0.1),
  speedCap: parameter("Speed limit", "mm/s", 100, 0, 200),
  target: parameter("Target travel", "%", 100, 0, 100),
  temperature: parameter("Air temperature", "K", 293, 280, 320),
  gain: parameter("Position response gain", "1/s²", 4, 1, 8, 0.5),
  damping: parameter("Response damping", "1/s", 5, 2, 10, 0.5),
  disturbance: parameter("Additional opposing load", "N", 0, 0, 20),
};

export function defaults() {
  return Object.fromEntries(
    Object.entries(parameters).map(([key, spec]) => [key, spec.value]),
  );
}
