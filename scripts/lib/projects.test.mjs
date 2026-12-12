import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { projectDirs, projectPath } from "./projects.mjs";

test("flat and grouped projects share one slug namespace", t => {
  const root = mkdtempSync(join(tmpdir(), "visualize-projects-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const base = join(root, "examples");
  const flat = join(base, "existing");
  const studio = join(base, "studio", "new");
  const legacy = join(base, "legacy", "queue");
  assert.equal(projectPath(root, "new", "studio"), studio);
  assert.equal(projectPath(root, "queue", "legacy"), legacy);
  for (const dir of [flat, studio, legacy]) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, dir === legacy ? "scene.ts" : "build.mjs"), "");
  }
  assert.deepEqual(projectDirs(root), [flat, legacy, studio]);
  assert.equal(projectPath(root, "existing", "studio"), flat);
  assert.equal(projectPath(root, "queue"), legacy);
  assert.throws(() => projectPath(root, "queue", "studio"), /another group/);
  for (const slug of ["studio", "legacy", ".", "..", "../outside", "a/b"]) {
    assert.throws(() => projectPath(root, slug), /Invalid or reserved/);
  }
  assert.throws(() => projectPath(root, "New"), /case/);
  mkdirSync(join(base, "new"));
  writeFileSync(join(base, "new", "build.mjs"), "");
  assert.throws(() => projectPath(root, "new"), /Duplicate/);
  assert.throws(() => projectDirs(root), /Duplicate/);
});
