const canvas = document.getElementById("trace");
const select = document.getElementById("signal");
const output = document.getElementById("cursor");
let points = [],
  reference = [],
  cursor = null;
export function clear() {
  points = [];
  cursor = null;
  output.textContent = "Drag on the plot to inspect samples.";
}
export function sample(s) {
  const t = s.time;
  if (points.length && t - points.at(-1).t < 0.02 && s.status === "Running")
    return;
  if (points.at(-1)?.t === t) points.pop();
  points.push({
    t,
    load: s.load,
    opening: s.opening * 100,
    pressureA: s.pressureA,
    pressureB: s.pressureB,
    position: s.travel * s.input.stroke,
    speed: s.velocity * s.input.stroke,
    target: (s.input.target * s.input.stroke) / 100,
  });
  if (points.length > 3001) points.shift();
}
export function plot() {
  if (!points.length) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = window.devicePixelRatio || 1;
  if (
    canvas.width !== Math.round(w * scale) ||
    canvas.height !== Math.round(h * scale)
  ) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  const g = canvas.getContext("2d");
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, w, h);
  const key = select.value;
  const end = Math.max(10, Math.ceil(points.at(-1).t)),
    start = end - 10;
  const visible = (data) => data.filter((p) => p.t >= start && p.t <= end);
  const a = visible(points),
    b = visible(reference);
  const values = [...a, ...b].flatMap((p) =>
    key === "position" ? [p.position, p.target] : [p[key]],
  );
  const lo = Math.floor(Math.min(0, ...values)),
    hi = Math.ceil(Math.max(1, ...values));
  const x = (t) => 46 + ((w - 64) * (t - start)) / 10,
    y = (v) => 12 + ((h - 38) * (hi - v)) / (hi - lo);
  g.font = "11px system-ui";
  g.fillStyle = "#c2cfdf";
  g.strokeStyle = "#374963";
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4;
    g.fillText(Number(v.toPrecision(3)), 2, y(v) + 4, 40);
    g.fillRect(x(start + i * 2.5), h - 24, 1, 4);
    g.fillText(start + i * 2.5 + "s", x(start + i * 2.5) - 12, h - 5, 30);
    g.beginPath();
    g.moveTo(46, y(v));
    g.lineTo(w - 18, y(v));
    g.stroke();
  }
  function line(data, field, color) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    for (const p of data) g.lineTo(x(p.t), y(p[field]));
    g.stroke();
  }
  line(b, key, "#ce9aff");
  if (key === "position")
    line([...a, { ...a.at(-1), t: end }], "target", "#fbbf24");
  line(a, key, "#38bdf8");
  if (cursor !== null && a.length) {
    const p = a.reduce((best, p) =>
      Math.abs(p.t - cursor) < Math.abs(best.t - cursor) ? p : best,
    );
    g.fillRect(x(p.t), 10, 1, h - 34);
    output.textContent =
      p.t.toFixed(3) +
      " s · " +
      select.selectedOptions[0].text +
      " " +
      p[key].toFixed(2);
  }
}
function inspect(e) {
  const rect = canvas.getBoundingClientRect();
  cursor =
    Math.max(10, Math.ceil(points.at(-1).t)) -
    10 +
    (10 * (e.clientX - rect.left - 46)) / (rect.width - 64);
  plot();
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  inspect(e);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) inspect(e);
};
select.onchange = plot;
window.addEventListener("resize", plot);
document.getElementById("pin").onclick = (e) => {
  reference = reference.length ? [] : points.slice();
  e.target.textContent = reference.length ? "Unpin" : "Pin run";
  plot();
};
