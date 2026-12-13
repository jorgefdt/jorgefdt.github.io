import { fresh, values, setupPanel } from "./setups.js";
import { Stroke } from "./model.js";
import { buildControls } from "./controls.js";
import { showParameters, showMotion } from "./view.js";

const mode = document.getElementById("mode");
import { Clock } from "./clock.js";
import { sample, plot, clear } from "./plot.js";
let stroke, frame;
const clock = new Clock();
function draw() {
  if (!stroke.time) clear();
  sample(stroke);
  showMotion(stroke);
  plot();
}
function tick(now) {
  clock.tick(now, stroke, sample);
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
      const next = { ...stroke.input, [key]: value };
      if (["bore", "rod", "stroke", "dead"].includes(key)) configure(next);
      else {
        stroke.tune(next);
        showParameters(stroke);
        draw();
      }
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
  clock.reset();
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
