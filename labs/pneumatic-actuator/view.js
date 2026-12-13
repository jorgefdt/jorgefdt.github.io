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
  element("resistance").textContent =
    format(p.load + p.disturbance) + " N load";
  element("dims").textContent =
    "Ø " +
    p.bore +
    " mm  ·  Rod " +
    p.rod +
    " mm  ·  Stroke " +
    p.stroke +
    " mm";
}

function attr(id, values) {
  for (const [key, value] of Object.entries(values))
    element(id).setAttribute(key, value);
}

function cylinder(p, travel, extend) {
  const length = 80 + (56 * p.stroke) / (100 + p.stroke);
  const h = 30 + (48 * p.bore) / (25 + p.bore);
  const y = 66 - h / 2;
  const x = 30 + length * (extend ? travel : 1 - travel);
  const goal = 30 + length * (extend ? p.target / 100 : 1 - p.target / 100);
  const rod = h * (p.rod / p.bore);
  attr("shell", { x: 12, y, width: length + 36, height: h });
  attr("ports", { d: `M20 21V${y} M${40 + length} 21V${y}` });
  attr("left", { x: 13, y, width: x - 18, height: h });
  attr("right", { x: x + 5, y, width: length + 42 - x, height: h });
  attr("moving", { transform: `translate(${x} 0)` });
  attr("piston", { x: -5, y, width: 10, height: h });
  attr("shaft", { x: 5, y: 66 - rod / 2, width: length + 19, height: rod });
  attr("weight", { x: length + 24 });
  attr("opposition", {
    d: extend ? `M${length + 34} 42h-28` : `M${length + 6} 42h28`,
    opacity: p.load + p.disturbance ? 1 : 0,
  });
  attr("goal", { d: `M${goal} ${y - 6}v${h + 12}` });
}
export function showMotion(
  { input, travel, direction, time, status },
  history,
) {
  cylinder(input, travel, direction === "extend");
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
