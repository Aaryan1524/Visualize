// Local Node API for agents and authoring tools. Browser scenes import the
// appropriate engine entry point directly to keep Node dependencies out.
export { routeTopic, ENGINES } from "../studio/router.mjs";
export { routeTopicWithCatalog } from "./routing.mjs";
export { resolveLessonLink } from "./links.mjs";
export { normalizeStudioConfig } from "../contracts/studio.mjs";
export { studioPage, embeddedModel } from "../compiler/studio-page.mjs";
export { extractStudioConfigFromHtml } from "../contracts/embedded.mjs";
export { validateEvidence } from "../evidence/validate.mjs";
export { verifySources, requireCurrent } from "../evidence/source-proof.mjs";
export { checkLesson } from "../validation/evidence-check.mjs";
export { checkReviewRecord } from "../review/review-record.mjs";
export { benchmarkCases, packRecord, runBenchmarks } from "../review/benchmarks.mjs";
export { readLessonManifest } from "./lesson.mjs";
export { createCatalog } from "./catalog.mjs";
export { reviewStatus } from "../review/status.mjs";
export { prepareCodeReview, reviewOutline } from "../codebase/report.mjs";
export { analyzeCodebase } from "../codebase/graph.mjs";
export { buildArchitectureMap } from "../codebase/architecture.mjs";
export {
  createSession, bindSession, editSession, undoSession,
  inspectSessionImpact, resolveSessionLink, catalogForArtifact,
} from "./session.mjs";
export { evaluateExpr, evaluateModelEquations } from "../spec/expr.mjs";
export { SPEC_SCHEMA, SPEC_VERSION, validateSpec, applySpecEdit } from "../spec/schema.mjs";
export { createComponentRegistry, registerComponent, getComponent, listComponents } from "../spec/components.mjs";
export { answerFollowUp } from "../spec/followup.mjs";
export { compileSpecToStudio } from "../spec/compile.mjs";
