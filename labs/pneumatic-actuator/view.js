const element = (id) => document.getElementById(id);
const format = (x, digits = 1) =>
  x && x < 10 ** -digits ? x.toExponential(2) : x.toFixed(digits);

export function showParameters({ input: p, metrics: m, direction, warning }) {
  const extend = direction === "extend";
  element("area").textContent = format(m.area) + " mm²";
  element("force").textContent = format(m.force) + " N";
  element("net").textContent = format(m.available) + " N";
  element("kg").textContent = format(m.kgf, 2) + " kgf";
  element("formula").textContent =
    `A = π/4 × (${p.bore}² − ${m.inner}²) = ${format(m.area, 2)} mm²
F = ${p.pressure} × 0.1 × A = ${format(m.force, 2)} N
Available = max(0, F − ${p.friction} − ${p.load} − ${p.disturbance}) = ${format(m.available, 2)} N
kgf = Available / 9.80665
Speed limit = min(${p.speedCap}, flow × 10⁶ / (60 × A)) = ${format(m.speed, 2)} mm/s`;
  element("warning").textContent = warning;
  element("left").setAttribute("opacity", extend ? 0.4 : 0.08);
  element("right").setAttribute("opacity", extend ? 0.08 : 0.4);
  element("lt").textContent = extend ? p.pressure + " bar" : "Exhaust";
  element("rt").textContent = extend ? "Exhaust" : p.pressure + " bar";
  const height = 67 * (p.rod / p.bore);
  element("shaft").setAttribute("height", height);
  element("shaft").setAttribute("y", 62.5 - height / 2);
}

export function showMotion(
  { input, travel, direction, time, status },
  history,
) {
  const x = direction === "extend" ? -55 + 80 * travel : 25 - 80 * travel;
  element("moving").setAttribute("transform", `translate(${x} 0)`);
  element("left").setAttribute("width", 102 + x);
  element("right").setAttribute("x", 145 + x);
  element("right").setAttribute("width", 101 - x);
  element("live").textContent =
    `Time: ${time.toFixed(1)} s · Travel: ${format(travel * input.stroke)} / ${input.stroke} mm · ${status}`;
  const canvas = element("trace");
  const g = canvas.getContext("2d");
  const { width, height } = canvas;
  g.clearRect(0, 0, width, height);
  function line(y, color) {
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(width, y);
    g.stroke();
  }
  for (let i = 0; i <= 4; i++) line((i * height) / 4, "#52647b");
  line(height * (1 - input.target / 100), "#f59e0b");
  g.strokeStyle = "#38bdf8";
  g.lineWidth = 2;
  g.beginPath();
  const start = history[0].time;
  for (const sample of history) {
    g.lineTo(
      (width * (sample.time - start)) / (time - start || 1),
      height * (1 - sample.travel),
    );
  }
  g.stroke();
}
