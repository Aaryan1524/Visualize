import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSync } from "esbuild";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
for (const [entry, folder] of [["a", "spatial"], ["c", "diagram"]]) {
  test("Engine " + entry.toUpperCase() + " bundles independently without import cycles", () => {
    const start = "src/studio/engine-" + entry + ".ts";
    const { inputs } = buildSync({
      absWorkingDir: root,
      entryPoints: [start],
      bundle: true,
      write: false,
      platform: "browser",
      external: ["three", "three/*"],
      metafile: true,
    }).metafile;
    const visited = new Set();
    const stack = [];
    function visit(path) {
      if (visited.has(path)) return;
      assert.ok(!stack.includes(path), "Cycle: " + [...stack, path].join(" -> "));
      stack.push(path);
      for (const dep of inputs[path].imports) {
        if (dep.external) continue;
        assert.ok(dep.path.startsWith("src/engines/" + folder + "/") ||
          dep.path.startsWith("src/contracts/"), path + " depends on " + dep.path);
        visit(dep.path);
      }
      stack.pop();
      visited.add(path);
    }
    visit(start);
    assert.ok(visited.has("src/engines/" + folder + "/stage.ts"));
  });
}
