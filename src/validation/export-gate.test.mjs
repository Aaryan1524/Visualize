import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { compileSpecToStudio } from "../spec/compile.mjs";
import { renderReview } from "../codebase/render.mjs";
import { prepareCodeReview } from "../codebase/report.mjs";
import { comparison } from "../../test/fixtures/codebase.mjs";
import { validateExportArtifact, EXPORT_RECEIPT_SCHEMA } from "./export-gate.mjs";

const root = resolve(import.meta.dirname, "../..");

test("validateExportArtifact approves clean compiled spec HTML, gallery lesson HTML, and codebase HTML", async () => {
  // 1. Compiled declarative spec
  const spec = JSON.parse(readFileSync(resolve(root, "examples/specs/gear-pair.spec.json"), "utf8"));
  const specHtml = compileSpecToStudio(spec);
  const specReceipt = validateExportArtifact(specHtml);
  assert.equal(specReceipt.schema, EXPORT_RECEIPT_SCHEMA);
  assert.equal(specReceipt.ok, true, JSON.stringify(specReceipt.errors));
  assert.equal(specReceipt.kind, "spec-studio");
  assert.equal(specReceipt.offlineSafe, true);
  assert.equal(specReceipt.privacyClean, true);
  assert.equal(specReceipt.digestVerified, true);

  // 2. Curated gallery Studio lesson
  const galleryHtml = readFileSync(resolve(root, "gallery/lessons/nvidia-rubin-nvl72.html"));
  const galleryReceipt = validateExportArtifact(galleryHtml);
  assert.equal(galleryReceipt.ok, true, JSON.stringify(galleryReceipt.errors));
  assert.equal(galleryReceipt.kind, "studio");
  assert.equal(galleryReceipt.metadata.sceneId, "nvidia-rubin-nvl72");

  // 3. Codebase Visualizer report
  let clean;
  try {
    const fixture = comparison({ after: fn => { clean = fn; } });
    const report = await prepareCodeReview(fixture);
    const codeHtml = renderReview(report);
    const codeReceipt = validateExportArtifact(codeHtml);
    assert.equal(codeReceipt.ok, true, JSON.stringify(codeReceipt.errors));
    assert.equal(codeReceipt.kind, "codebase");
    assert.equal(codeReceipt.digestVerified, true);
    assert.equal(codeReceipt.privacyClean, true);

    // Tampered codebase JSON digest must fail closed
    const tampered = codeHtml.replace(report.question, "Tampered question");
    const tamperedReceipt = validateExportArtifact(tampered);
    assert.equal(tamperedReceipt.ok, false);
    assert.ok(tamperedReceipt.errors.some(e => e.code === "REPORT_DIGEST_MISMATCH"));
  } finally {
    clean?.();
  }
});

test("validateExportArtifact rejects external assets, local user paths, private keys, and credentials", () => {
  const spec = JSON.parse(readFileSync(resolve(root, "examples/specs/gear-pair.spec.json"), "utf8"));
  const baseHtml = compileSpecToStudio(spec);

  const ext = validateExportArtifact(baseHtml.replace("</body>", '<script src="https://cdn.example.com/lib.js"></script></body>'));
  assert.equal(ext.ok, false);
  assert.equal(ext.offlineSafe, false);
  assert.ok(ext.errors.some(e => e.code === "EXTERNAL_NETWORK_ASSET"));

  const pathLeak = validateExportArtifact(baseHtml.replace("</body>", "<!-- /Users/alice/secret/repo --></body>"));
  assert.equal(pathLeak.ok, false);
  assert.equal(pathLeak.privacyClean, false);
  assert.ok(pathLeak.errors.some(e => e.code === "LOCAL_PATH_LEAK"));

  const keyLeak = validateExportArtifact(baseHtml.replace("</body>", "<!-- -----BEGIN PRIVATE KEY----- --></body>"));
  assert.equal(keyLeak.ok, false);
  assert.ok(keyLeak.errors.some(e => e.code === "PRIVATE_KEY_LEAK"));

  const tokenLeak = validateExportArtifact(baseHtml.replace("</body>", "<!-- ghp_1234567890abcdefghij123456 --></body>"));
  assert.equal(tokenLeak.ok, false);
  assert.ok(tokenLeak.errors.some(e => e.code === "CREDENTIAL_LEAK"));
});
