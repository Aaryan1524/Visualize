import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { packRecord } from "./lib/benchmarks.mjs";

const v4 = JSON.parse(readFileSync(new URL("../test/fixtures/foundation/v4.json", import.meta.url)));
for (const [path, names] of Object.entries(v4.exports)) {
  test("v4 imports still work through " + path, async () => {
    const api = await import(new URL("../" + path, import.meta.url));
    for (const name of names) assert.ok(Object.hasOwn(api, name), "Missing public export " + name);
  });
}

test("existing benchmark inputs and expected results retain their v4 digests", () => {
  for (const [domain, digest] of Object.entries(v4.benchmarks)) {
    assert.equal(packRecord(domain).digest, digest, domain + " needs an explicit benchmark revision and review");
  }
});

test("the Node entry point uses the same contracts as the v4 tools", async () => {
  const sdk = await import("../src/sdk/index.mjs");
  for (const [path, name] of [
    ["../src/studio/director.mjs", "studioPage"],
    ["../src/studio/evidence.mjs", "validateEvidence"],
    ["./studio-voice.mjs", "extractStudioConfigFromHtml"],
    ["./lib/evidence-check.mjs", "checkLesson"],
    ["./lib/review-record.mjs", "checkReviewRecord"],
    ["./lib/benchmarks.mjs", "benchmarkCases"],
  ]) {
    assert.equal(typeof sdk[name], "function");
    assert.equal(sdk[name], (await import(path))[name]);
  }
  const html = readFileSync(new URL("../gallery/lessons/nvidia-rubin-nvl72.html", import.meta.url), "utf8");
  const config = sdk.extractStudioConfigFromHtml(html);
  assert.equal(config.evidence.version, 2);
  sdk.checkLesson(config);
  assert.throws(() => sdk.checkReviewRecord(Buffer.from(html), {}), /digest/);
  assert.throws(() => sdk.extractStudioConfigFromHtml("<html></html>"), /STUDIO_CONFIG/);
});
