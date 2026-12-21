#!/usr/bin/env node
// Validate one or more exported offline HTML artifacts for self-containment,
// privacy hygiene, and embedded digest integrity.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { validateExportArtifact } from "../src/validation/export-gate.mjs";

const { values, positionals } = parseArgs({
  options: {
    "allow-local-paths": { type: "boolean", default: false },
  },
  allowPositionals: true,
});

const targets = positionals.length
  ? positionals
  : ["gallery/lessons/nvidia-rubin-nvl72.html"];

const results = [];
let allOk = true;

for (const file of targets) {
  const bytes = readFileSync(resolve(file));
  const receipt = validateExportArtifact(bytes, { allowLocalPaths: values["allow-local-paths"] });
  if (!receipt.ok) allOk = false;
  results.push({ file, ...receipt });
}

console.log(JSON.stringify(results.length === 1 ? results[0] : { ok: allOk, checked: results.length, results }, null, 2));
if (!allOk) process.exitCode = 1;
