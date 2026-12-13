import { parameters } from "./parameters.js?v=3.1.1";

export function buildControls(container, settings, commit, saveRange) {
  container.replaceChildren();
  const groups = {
    Motion: ["target", "pressure", "load", "disturbance", "flow", "speedCap"],
    Cylinder: ["bore", "rod", "stroke", "dead", "temperature"],
    Mechanics: ["mass", "friction", "breakaway", "drag"],
    Controller: ["gain", "integral", "damping"],
    Valve: ["deadband", "lag", "exhaust"],
    "Load pulse": ["pulse", "delay", "duration"],
  };
  const jump = document.getElementById("jump");
  jump.options.length = 1;
  jump.onchange = () => {
    if (jump.value)
      document.getElementById(jump.value).scrollIntoView({ block: "start" });
    jump.selectedIndex = 0;
  };
  for (const [name, keys] of Object.entries(groups)) {
    const heading = document.createElement("h2");
    heading.id = "group-" + keys[0];
    heading.textContent = name;
    jump.add(new Option(name, heading.id));
    container.append(heading);
    for (const key of keys) {
      const spec = parameters[key];
      const group = document.createElement("div");
      group.innerHTML = `
      <label for="${key}">${spec.label}
        <span><input type="number" inputmode="decimal" step="any" required aria-label="${spec.label}"> ${spec.unit}</span>
      </label>
      <input type="range" id="${key}" aria-label="${spec.label}" step="any">
      <small role="alert"></small>
      <details class="range-settings">
        <summary></summary>
        <form class="bounds">
          <label>Minimum<input name="low" type="number" inputmode="decimal" required step="any"></label>
          <label>Maximum<input name="high" type="number" inputmode="decimal" required step="any"></label>
          <label>Step<input name="stepSize" type="number" inputmode="decimal" required step="any"></label>
          <button>Apply range</button>
        </form>
      </details>`;
      container.append(group);
      const number = group.querySelector("input");
      const slider = group.querySelector("[type=range]");
      const form = group.querySelector("form");
      const { low, high, stepSize } = form.elements;
      let { value, min, max, step } = settings[key];

      function sync() {
        slider.min = low.value = min;
        slider.max = high.value = max;
        stepSize.value = step;
        slider.value = number.value = value;
        group.querySelector("summary").textContent =
          `Range · ${min} to ${max} · step ${step}`;
      }

      function change(candidate) {
        const message = group.querySelector("small");
        message.textContent = "";
        try {
          if (candidate !== value) commit(key, candidate);
          value = candidate;
          min = Math.min(min, value);
          max = Math.max(max, value);
          saveRange(key, { value, min, max, step });
        } catch (error) {
          message.textContent = error.message;
        }
        sync();
      }

      number.onchange = () => change(number.valueAsNumber);
      slider.oninput = () => {
        const raw = slider.valueAsNumber;
        const snapped = min + Math.round((raw - min) / step) * step;
        change(
          raw === max ? max : Math.min(max, Number(snapped.toPrecision(14))),
        );
      };
      slider.onkeydown = (event) => {
        const signs = {
          ArrowRight: 1,
          ArrowUp: 1,
          ArrowLeft: -1,
          ArrowDown: -1,
        };
        if (!(event.key in signs)) return;
        event.preventDefault();
        const next = Number((value + signs[event.key] * step).toPrecision(14));
        change(Math.max(min, Math.min(max, next)));
      };
      form.onsubmit = (event) => {
        event.preventDefault();
        const a = low.valueAsNumber,
          b = high.valueAsNumber,
          s = stepSize.valueAsNumber;
        if (
          a < 0 ||
          b <= a ||
          a > value ||
          b < value ||
          (key === "target" && b > 100) ||
          !(s > 0 && s <= b - a) ||
          !Number.isFinite((b - a) / s)
        ) {
          low.setCustomValidity(
            "Use increasing nonnegative bounds including the current value, a positive step within the span, and at most 100% for target.",
          );
          low.reportValidity();
          low.setCustomValidity("");
          return;
        }
        min = a;
        max = b;
        step = s;
        saveRange(key, { value, min, max, step });
        sync();
        group.querySelector("details").open = false;
      };
      sync();
    }
  }
}
