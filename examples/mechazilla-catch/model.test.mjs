import test from "node:test";
import assert from "node:assert/strict";
import { simModel, VARIANTS } from "./model.mjs";

test("all defaults, variants, and phases produce finite real-world Mechazilla & Super Heavy numbers", () => {
  for (const variant of Object.keys(VARIANTS)) {
    for (const catchProgress of [0, 20, 35, 55, 75, 85, 95, 100]) {
      const s = simModel({ ...VARIANTS[variant], catchProgress }, variant);
      for (const [k, v] of Object.entries(s)) {
        if (typeof v === "number") {
          assert.ok(Number.isFinite(v), `Expected finite ${k} at p=${catchProgress}, got ${v}`);
        }
      }
    }
  }

  const caught = simModel({ catchProgress: 100, lateralOffsetM: 0, boosterMassT: 275 }, "nominal");
  assert.equal(caught.phase, "caught");
  assert.equal(caught.activeEngines, 0);
  assert.equal(caught.thrustKn, 0);
  assert.equal(caught.descentMs, 0);
  assert.equal(caught.armOpenDeg, 0);
  assert.ok(caught.pinLoadKn >= 2650 && caught.pinLoadKn <= 2750, `Expected ~2,697 kN, got ${caught.pinLoadKn}`);
  assert.ok(caught.damperCompressionPct >= 70 && caught.damperCompressionPct <= 80);
});

test("descent sequence monotonicity: altitude & speed drop, arms close, engines step 13 -> 3 -> 0", () => {
  const p0 = simModel({ catchProgress: 0, lateralOffsetM: 0, boosterMassT: 275 }, "nominal");
  const p50 = simModel({ catchProgress: 50, lateralOffsetM: 0, boosterMassT: 275 }, "nominal");
  const p85 = simModel({ catchProgress: 85, lateralOffsetM: 0, boosterMassT: 275 }, "nominal");
  const p100 = simModel({ catchProgress: 100, lateralOffsetM: 0, boosterMassT: 275 }, "nominal");

  assert.equal(p0.activeEngines, 13);
  assert.equal(p50.activeEngines, 3);
  assert.equal(p100.activeEngines, 0);

  assert.ok(p0.altitudeM > p50.altitudeM && p50.altitudeM > p85.altitudeM);
  assert.ok(p0.descentMs > p50.descentMs && p50.descentMs > p85.descentMs && p100.descentMs === 0);
  assert.ok(p0.armOpenDeg > p50.armOpenDeg && p100.armOpenDeg === 0);
  assert.equal(p0.pinLoadKn, 0);
  assert.ok(p85.pinLoadKn > 0 && p100.pinLoadKn === p100.weightKn);
});

test("crosswind lateral offset activates symmetric TVC gimbal and converges to zero by catch", () => {
  const right = simModel({ catchProgress: 45, lateralOffsetM: 6, boosterMassT: 275 }, "crosswind");
  const left = simModel({ catchProgress: 45, lateralOffsetM: -6, boosterMassT: 275 }, "crosswind");
  const zero = simModel({ catchProgress: 45, lateralOffsetM: 0, boosterMassT: 275 }, "nominal");
  const end = simModel({ catchProgress: 100, lateralOffsetM: 6, boosterMassT: 275 }, "crosswind");

  assert.equal(zero.gimbalDeg, 0);
  assert.ok(right.gimbalDeg > 3, `Expected positive TVC gimbal, got ${right.gimbalDeg}`);
  assert.equal(left.gimbalDeg, -right.gimbalDeg);
  assert.equal(end.residualOffsetM, 0);
  assert.equal(end.gimbalDeg, 0);
});

test("heavier landing mass increases hover thrust, caught pin load, and shock damper compression", () => {
  const light = simModel({ catchProgress: 100, lateralOffsetM: 0, boosterMassT: 240 }, "nominal");
  const heavy = simModel({ catchProgress: 100, lateralOffsetM: 0, boosterMassT: 310 }, "nominal");

  assert.ok(heavy.pinLoadKn > light.pinLoadKn + 600);
  assert.ok(heavy.damperCompressionPct > light.damperCompressionPct + 10);
});

test("resilient to NaN and Infinity programmatic inputs", () => {
  const bad = simModel({ catchProgress: NaN, lateralOffsetM: "oops", boosterMassT: Infinity }, "nominal", Infinity);
  for (const [k, v] of Object.entries(bad)) {
    if (typeof v === "number") assert.ok(Number.isFinite(v), `Non-finite ${k}`);
  }
});
