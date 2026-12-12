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
