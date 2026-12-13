import { fresh, values, setupPanel } from "./setups.js";
import { Stroke } from "./model.js";
import { buildControls } from "./controls.js";
import { showParameters, showMotion } from "./view.js";

const mode = document.getElementById("mode");
let stroke, frame, last;
const samples = [];

function draw() {
  const { time, travel } = stroke;
  if (!time) samples.length = 0;
  if (samples.at(-1)?.time !== time) samples.push({ time, travel });
  if (samples.length > 900) samples.shift();
  showMotion(stroke, samples);
}

function tick(now) {
  if (last !== undefined) stroke.advance(Math.min(0.05, (now - last) / 1000));
  last = now;
  draw();
  if (stroke.status === "Running") frame = requestAnimationFrame(tick);
}

function configure(input) {
  // Validate before replacing an active run.
  stroke = new Stroke(input, mode.value);
  cancelAnimationFrame(frame);
  showParameters(stroke);
  draw();
}

let setup;
function applySetup(data) {
  setup = data;
  mode.value = data.direction;
  configure(values(data));
  buildControls(
    document.getElementById("controls"),
    data.settings,
    (key, value) => {
      configure({ ...stroke.input, [key]: value });
    },
    (key, range) => {
      Object.assign(data.settings[key], range);
      saveCurrent(data);
    },
  );
}
const saveCurrent = setupPanel(applySetup);
mode.onchange = () => {
  configure(stroke.input);
  setup.direction = mode.value;
  saveCurrent(setup);
};
document.getElementById("animate").onclick = () => {
  cancelAnimationFrame(frame);
  stroke.run();
  last = undefined;
  draw();
  if (stroke.status === "Running") frame = requestAnimationFrame(tick);
};
document.getElementById("pause").onclick = () => {
  cancelAnimationFrame(frame);
  stroke.pause();
  draw();
};
document.getElementById("rewind").onclick = () => {
  cancelAnimationFrame(frame);
  stroke.rewind();
  draw();
};
document.getElementById("reset").onclick = () => {
  applySetup(fresh());
  saveCurrent(setup);
};
