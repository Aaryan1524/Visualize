import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compileSpecToStudio } from "../spec/compile.mjs";
import { evaluateSpecModel } from "../spec/integrators.mjs";
import { evaluateExpr } from "../spec/expr.mjs";

const pilot = (name) =>
  JSON.parse(readFileSync(new URL("../../examples/specs/" + name + ".spec.json", import.meta.url)));

for (const [name, change] of [
  ["wrong reference value", (s) => (s.evidence.cases[0].checks[0].eq = 0)],
  ["always true", (s) => (s.steps[1].tryOut.expr = "kp > 0")],
  ["weak challenge", (s) => (s.steps[1].tryOut.expr = "overshootPct <= 5 && steadyError <= 0.02")],
]) {
  test("strict build rejects " + name, () => {
    const spec = pilot("pid-control");
    change(spec);
    assert.throws(() => compileSpecToStudio(spec, { strictVisual: true }), /SPEC_EVIDENCE_MISMATCH/);
  });
}

test("attention challenge agrees with full-precision probabilities across the entire control grid", () => {
  const spec = pilot("transformer-attention");
  let count = 0,
    mismatches = 0,
    entropyFlips = 0;
  for (let queryFocus = 0; queryFocus <= 3; queryFocus += 0.5)
    for (let temperature = 0.25; temperature <= 3; temperature += 0.25)
      for (let affinity = 0.5; affinity <= 4; affinity += 0.5) {
        const scores = [0, 1, 2, 3].map((i) =>
          Math.exp((affinity * Math.exp(-((i - queryFocus) ** 2) / 1.15)) / temperature),
        );
        const sum = scores.reduce((a, b) => a + b);
        const p = scores.map((x) => x / sum);
        const entropy = -p.reduce((acc, x) => acc + x * Math.log2(x), 0);
        const sim = evaluateSpecModel(spec, { queryFocus, temperature, affinity });
        if (entropy < 0.9 !== sim.entropy < 0.9) entropyFlips++;
        if (
          (Math.max(...p) >= 0.85 && entropy < 0.9) !==
          Boolean(evaluateExpr(spec.steps[1].tryOut.expr, sim))
        )
          mismatches++;
        count++;
      }
  assert.deepEqual({ count, mismatches, entropyFlips }, { count: 672, mismatches: 0, entropyFlips: 0 });
});

test("strict builds reject stale observations, answer keys and unsupported data sources", () => {
  for (const name of ["pid-control","transformer-attention"]) {
    const s = pilot(name);
    s.learningLoop.observe = "The response is 40% with zero error.";
    assert.throws(() => compileSpecToStudio(s,{strictVisual:true}),/observation/i);
    const wrong = pilot(name);
    wrong.learningLoop.predictChoice.correctIndex = 0;
    assert.throws(() => compileSpecToStudio(wrong,{strictVisual:true}),/prediction/i);
  }
  const curve = pilot("compound-growth");
  curve.about = "Real historical market returns.";
  assert.throws(() => compileSpecToStudio(curve,{strictVisual:true}), /provenance/i);
});
