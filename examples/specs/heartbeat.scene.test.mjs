import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { signalLegs } from "./heartbeat.scene.mjs";
import { evaluateExpr } from "../../src/spec/expr.mjs";
import { evaluateSpecModel } from "../../src/spec/integrators.mjs";

const spec = JSON.parse(readFileSync(new URL("./heartbeat.spec.json", import.meta.url), "utf8"));
const base = Object.fromEntries(spec.parameters.map(p => [p.id, p.default]));

test("the challenge is met only by a heart that really moves more than 15 litres", () => {
  const { expr } = spec.steps.find(s => s.tryOut).tryOut;
  for (let heartRate = 60; heartRate <= 100; heartRate += 5) for (let effortPct = 0; effortPct <= 100; effortPct += 5) for (const leakPct of [0, 10]) {
    const said = evaluateSpecModel(spec, { ...base, heartRate, effortPct, leakPct });
    if (evaluateExpr(expr, said)) assert.ok(said.beatMl * said.beatsPerMin / 1000 > 15, JSON.stringify({ heartRate, effortPct, leakPct }));
  }
});

test("the signal always waits between the two halves of the heart", () => {
  // The start of the squeeze, from the fastest heart to a resting one.
  for (const start of [0.045, 0.065, 0.1, 0.16]) {
    const [atria, middle, sides] = signalLegs(start);
    assert.ok(atria[1] < middle[0] && middle[0] < sides[0] && middle[1] < start, `start ${start}`);
    assert.ok(middle[0] - atria[1] > 0.35 * start, "the pause can be seen");
  }
});
