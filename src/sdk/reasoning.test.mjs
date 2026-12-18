import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { createCatalog } from "./catalog.mjs";
import { searchComponentsTool, askLesson, validateSpecReport, authorSpecEdit } from "./reasoning.mjs";

const root = resolve(import.meta.dirname, "../..");

test("searchComponentsTool filters built-in visual components by family, shape, and query", () => {
  const all = searchComponentsTool();
  assert.ok(all.count >= 13);
  const phys = searchComponentsTool({ family: "physics" });
  assert.ok(phys.count >= 4);
  assert.ok(phys.components.every(c => c.family === "physics"));
  const q = searchComponentsTool({ query: "eviction" });
  assert.ok(q.components.some(c => c.kind === "cache-rail"));
});

test("askLesson answers grounded questions about cataloged lessons without executing lesson code", () => {
  const catalog = createCatalog({ rootDir: root });
  const ans = askLesson(catalog, {
    lessonId: "nvidia-rubin-nvl72",
    question: "Which claim is disputed and what are the limits?",
  });
  assert.equal(ans.lessonId, "nvidia-rubin-nvl72");
  assert.ok(ans.matchedClaims.some(c => c.kind === "disputed"));
  assert.ok(ans.limits.length > 0);
  assert.ok(ans.review.sha256);

  assert.throws(
    () => askLesson(catalog, { lessonId: "nvidia-rubin-nvl72", expectedSha256: "0".repeat(64), question: "What are the limits?" }),
    /changed/i
  );
});

test("validateSpecReport and authorSpecEdit validate dimensions, apply scoped edits, and catch stale revisions", () => {
  const spec = JSON.parse(readFileSync(resolve(root, "examples/specs/gear-pair.spec.json"), "utf8"));
  const report = validateSpecReport({ spec });
  assert.equal(report.valid, true);
  assert.equal(report.dimensions.ok, true);
  assert.ok(report.claimGraphSummary.nodes > 0);

  const edited = authorSpecEdit({
    spec,
    edit: { baseRevision: 0, op: "add_equation", equation: { id: "outputOmegaRadS", label: "Output Omega", unit: "rad/s", expr: "round(outputRpm * 0.104719755, 3)" } },
  });
  assert.equal(edited.spec.revision, 1);
  assert.equal(edited.dimensions.ok, true);

  // Adding a dimensionally invalid equation is flagged immediately in dimensions
  const badDim = authorSpecEdit({
    spec: edited.spec,
    edit: { baseRevision: 1, op: "add_equation", equation: { id: "brokenMix", label: "Broken", unit: "N*m", expr: "inputTorqueNm + inputRpm" } },
  });
  assert.equal(badDim.dimensions.ok, false);
  assert.ok(badDim.dimensions.issues.some(i => i.code === "DIMENSIONAL_MISMATCH"));

  // Stale baseRevision throws CONFLICT
  assert.throws(
    () => authorSpecEdit({ spec: edited.spec, edit: { baseRevision: 0, op: "set_assumption", text: "Stale" } }),
    /revision mismatch/i
  );
});
