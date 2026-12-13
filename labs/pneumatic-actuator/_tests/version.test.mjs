import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
test("all published asset URLs match the release", () => {
  const dir = new URL("../", import.meta.url);
  const read = (file) => readFileSync(new URL(file, dir), "utf8");
  const version = read("index.html").match(/Release v([\d.]+)/)[1];
  for (const file of readdirSync(dir).filter((f) => /\.(js|html)$/.test(f))) {
    for (const [, url] of read(file).matchAll(
      /(?:from |href=|src=)"([^"]+\.(?:js|css)[^"]*)"/g,
    )) {
      assert.ok(url.endsWith("?v=" + version), file + " " + url);
    }
  }
});
