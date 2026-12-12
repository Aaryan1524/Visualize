import { createHash } from "node:crypto";
import { extractStudioConfigFromHtml } from "../studio-voice.mjs";
import { checkLesson } from "./evidence-check.mjs";

export const EXPECTED_SHOTS = Object.freeze([
  "step0-light.png", "step0-dark.png", "mid-focus.png", "final-step.png",
]);

const hash = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const complete = value => typeof value === "string" && value.trim() && !value.trim().startsWith("<");

// Portable checks for both the full verifier and the static catalogue.
// These records are self-reported. Only the local verifier has the raw model,
// browser stamp and screenshots to independently recompute their digests.
export function checkReviewRecord(bytes, review) {
  if (!review || review.htmlSha256 !== createHash("sha256").update(bytes).digest("hex")) {
    throw new Error("review outdated or missing final HTML digest");
  }
  const config = extractStudioConfigFromHtml(bytes.toString("utf8"));
  checkLesson(config);
  if (!config.sceneId || review.sceneId !== config.sceneId || review.reviewer !== "independent" ||
      !Number.isInteger(review.round) || review.round < 1) throw new Error("missing review identity, scene or round");
  if (!hash(review.modelSha256) || EXPECTED_SHOTS.some(name => !hash(review.shotSha256s?.[name]))) {
    throw new Error("missing model or screenshot digests");
  }
  for (const name of ["conceptual", "visual"]) {
    const r = review[name];
    if (r?.status !== "pass" || !complete(r.summary) || !Array.isArray(r.blockers) || r.blockers.length ||
        (r.findings !== undefined && (!Array.isArray(r.findings) || r.findings.length)) ||
        (r.nits !== undefined && !Array.isArray(r.nits))) throw new Error(name + " review incomplete or blocked");
  }
  const notes = review.conceptual.claimChecks;
  for (const { id } of config.evidence.claims) {
    if (!notes || !Object.hasOwn(notes, id) || !complete(notes[id])) throw new Error("missing claim review for " + id);
  }
}
