const bar = (x) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);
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
Nominal flow speed = min(${p.speedCap}, flow × 10⁶ / (60 × A)) = ${format(m.speed, 2)} mm/s`;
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

function cylinder(p, travel, extend, load) {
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
    opacity: load ? 1 : 0,
  });
  attr("goal", { d: `M${goal} ${y - 6}v${h + 12}` });
}
export function showMotion({
  input,
  travel,
  direction,
  time,
  status,
  load,
  pressureA,
  pressureB,
}) {
  cylinder(input, travel, direction === "extend", load);
  element("resistance").textContent = format(load) + " N load";
  element("lt").textContent =
    bar(direction === "extend" ? pressureA : pressureB) + " bar";
  element("rt").textContent =
    bar(direction === "extend" ? pressureB : pressureA) + " bar";
  element("live").textContent =
    `Time: ${time.toFixed(1)} s · Travel: ${format(travel * input.stroke)} / ${input.stroke} mm · ${status}`;
}
