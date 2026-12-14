import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { createCatalog } from "../src/sdk/catalog.mjs";
import { routeTopicWithCatalog } from "../src/sdk/routing.mjs";

const run = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, "inspect-lesson.mjs"), ...args],
  { cwd: tmpdir(), timeout: 10000, encoding: "utf8" });

test("topic CLI matches the SDK from outside the checkout and supports both flag styles", () => {
  const prompt = "Let me change the bypass ratio.";
  const result = run("--topic", prompt);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), routeTopicWithCatalog(createCatalog(), { prompt }));
  const noOutput = run("--topic=Text only. Show a jet engine", "--scan-offset=0");
  assert.equal(JSON.parse(noOutput.stdout).action, "skip");
  const last = run("--scan-offset=1000000", "--topic", "Show a jet engine");
  assert.equal(JSON.parse(last.stdout).action, "build");
});

test("bad topic and scan flags produce one diagnostic and no JSON", () => {
  for (const args of [
    ["--topic"], ["--topic", "--include-dist"], ["--topic="], ["--topic", "a", "--topic=b"],
    ["demo", "--topic", "jet engine"], ["demo", "--scan-offset=1"], ["--scan-offset="],
    ["--scan-offset=1.5"], ["--scan-offset=-1"], ["--scan-offset=0", "--scan-offset=1"],
  ]) {
    const { status, stdout, stderr } = run(...args);
    assert.equal(status, 2, args.join(" "));
    assert.equal(stdout, "");
    assert.match(stderr, /^Usage:/);
  }
});
