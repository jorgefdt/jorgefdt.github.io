import { parameters } from "./parameters.js?v=3.1.1";
import { Stroke } from "./model.js?v=3.1.1";

export function fresh() {
  return {
    version: 3,
    direction: "extend",
    settings: structuredClone(parameters),
  };
}
export function validate(data) {
  if (
    ![1, 2, 3].includes(data?.version) ||
    !["extend", "retract"].includes(data.direction)
  )
    throw Error("Unsupported setup.");
  const clean = fresh();
  clean.direction = data.direction;
  for (const key of Object.keys(parameters)) {
    if (
      data.version < 3 &&
      [
        "integral",
        "lag",
        "deadband",
        "exhaust",
        "pulse",
        "delay",
        "duration",
      ].includes(key)
    )
      continue;
    if (
      data.version === 1 &&
      ["mass", "dead", "drag", "breakaway", "damping"].includes(key)
    )
      continue;
    const { value, min, max, step } = data.settings?.[key] ?? {};
    if (
      ![value, min, max, step].every(Number.isFinite) ||
      min < 0 ||
      value < min ||
      value > max ||
      step <= 0 ||
      step > max - min ||
      !Number.isFinite((max - min) / step) ||
      (key === "target" && max > 100)
    )
      throw Error("Invalid range for " + key);
    Object.assign(clean.settings[key], { value, min, max, step });
  }
  new Stroke(values(clean), clean.direction);
  return clean;
}
export function values(data) {
  return Object.fromEntries(
    Object.entries(data.settings).map(([k, s]) => [k, s.value]),
  );
}
export function setupPanel(apply) {
  const el = (id) => document.getElementById(id);
  const prefix = "pneumatic.v1.";
  const report = (msg) => (el("notice").textContent = msg);
  let current = fresh();
  function store(data) {
    current = data;
    try {
      localStorage.setItem(prefix + "current", JSON.stringify(data));
    } catch {
      report("Storage unavailable. Export JSON to keep changes.");
    }
  }
  const saved = el("saved");
  function refresh() {
    saved.replaceChildren();
    for (const k of Object.keys(localStorage).sort()) {
      if (k.startsWith(prefix + "preset."))
        saved.add(new Option(k.slice((prefix + "preset.").length)));
    }
  }
  function load(data) {
    const clean = validate(data);
    apply(clean);
    store(clean);
    report("Setup loaded.");
  }
  el("save").onclick = () => {
    const name = el("name").value.trim();
    if (!name) return report("Enter a setup name.");
    try {
      const key = prefix + "preset." + name;
      if (localStorage.getItem(key) && !confirm("Replace this setup?")) return;
      localStorage.setItem(key, JSON.stringify(current));
      refresh();
      saved.value = name;
      report("Saved on this device.");
    } catch {
      report("Could not save. Export JSON instead.");
    }
  };
  el("loadSetup").onclick = () => {
    try {
      load(JSON.parse(localStorage.getItem(prefix + "preset." + saved.value)));
    } catch (e) {
      report(e.message);
    }
  };
  el("export").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(current, null, 2)], {
        type: "application/json",
      }),
    );
    link.download = "pneumatic-setup.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  el("import").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 100000) throw Error("Setup file too large.");
      load(JSON.parse(await file.text()));
    } catch (e) {
      report("Import failed. " + e.message);
    }
    e.target.value = "";
  };
  try {
    refresh();
    const raw = localStorage.getItem(prefix + "current");
    if (raw) current = validate(JSON.parse(raw));
  } catch {
    report("Unable to restore settings. Using defaults.");
  }
  apply(current);
  return store;
}
