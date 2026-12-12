#!/usr/bin/env node
// Explicit local snapshots keep QA offline and avoid fetching arbitrary lesson URLs.
import { readFileSync } from "node:fs";
import { sourceHash, verifySources, requireCurrent } from "../src/evidence/source-proof.mjs";
import { extractStudioConfigFromHtml } from "../src/contracts/embedded.mjs";
import { stepCopy } from "../src/studio/evidence.mjs";
import { checkLesson } from "../src/validation/evidence-check.mjs";

const [input, arg, dir] = process.argv.slice(2);
try {
  if (input === "--hash" && arg) console.log(sourceHash(readFileSync(arg, "utf8")));
  else if (input === "--outline" && arg) {
    const {steps} = extractStudioConfigFromHtml(readFileSync(arg, "utf8"));
    const coverage = steps.map(step => Object.fromEntries(Object.keys(stepCopy(step)).map(key => [key, []])));
    console.log(JSON.stringify({copy:steps.map(stepCopy), coverage}, null, 2));
  } else {
    if (arg !== "--sources" || !input || !dir) throw new Error("Use --outline <draft.html>, --hash <snapshot.txt> or <page.html> --sources <directory>");
    const config = extractStudioConfigFromHtml(readFileSync(input, "utf8"));
    checkLesson(config);
    const matches = verifySources(config.evidence, dir);
    requireCurrent(config.evidence);
    console.log(JSON.stringify({matches, scope:"Exact text and snapshot identity. Check meaning and context independently."}, null, 2));
  }
} catch (err) {
  console.error("Source verification failed. " + err.message);
  process.exitCode = 1;
}
