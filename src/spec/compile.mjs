// Compiles a validated visualize.spec/1 JSON into a standalone offline dual-view HTML page.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { studioPage } from "../compiler/studio-page.mjs";
import { createComponentRegistry } from "./components.mjs";
import { evaluateModelEquations } from "./expr.mjs";
import { validateSpec } from "./schema.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
let cachedRuntime = null;

function specRuntimeBundle() {
  if (cachedRuntime !== null) return cachedRuntime;
  cachedRuntime = buildSync({
    entryPoints: [join(HERE, "runtime.mjs")],
    bundle: true, write: false, platform: "browser", format: "iife",
    target: "es2022", minify: true, legalComments: "none",
  }).outputFiles[0].text;
  return cachedRuntime;
}

function safeJson(data) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function compileSpecToStudio(spec, { registry = createComponentRegistry() } = {}) {
  const valid = validateSpec(spec, { knownKinds: registry.kinds() });
  const defaults = Object.fromEntries(valid.parameters.map(p => [p.id, p.default]));
  const variants = valid.variants?.length
    ? valid.variants.map(v => ({ name: v.name, label: v.label || v.name, defaults: { ...defaults, ...(v.defaults ?? {}) } }))
    : [{ name: "default", label: "Default", defaults }];

  const controls = valid.parameters.map(p => ({
    id: p.id, label: p.label, min: p.min, max: p.max, step: p.step, unit: p.unit ?? "",
  }));

  const telemetry = (valid.model.equations ?? []).map(eq => ({
    id: eq.id,
    label: eq.label || eq.id,
    formatSrc: `s => s && s[${JSON.stringify(eq.id)}] != null ? String(s[${JSON.stringify(eq.id)}]) + ${JSON.stringify(eq.unit ?? "")} : ""`,
  }));

  const steps = valid.steps.map((s, idx) => ({
    step: idx,
    tab: s.tab || `Step ${idx + 1}`,
    title: s.title,
    narration: s.narration,
    ...(s.variant ? { variant: s.variant } : {}),
    focus: s.focus ?? valid.entities.map(e => e.id),
    callouts: (s.callouts ?? []).slice(0, 2),
    sim: { ...defaults, ...(s.sim ?? {}) },
    ...(s.tryOut ? {
      tryOut: {
        prompt: s.tryOut.prompt,
        successText: s.tryOut.successText || "Verified against the model.",
        checkSrc: `(sim) => globalThis.__specEvalExpr(${JSON.stringify(s.tryOut.expr)}, sim)`,
      },
    } : {}),
  }));

  const builtInKinds = createComponentRegistry().kinds();
  const seenCustom = new Set();
  const customComponents = [];
  for (const e of valid.entities) {
    if (builtInKinds.has(e.kind) || seenCustom.has(e.kind)) continue;
    const def = registry.get(e.kind);
    if (!def) continue;
    seenCustom.add(e.kind);
    const { kind, family, shape, accent, summary, defaultProps } = def;
    customComponents.push({ kind, family, shape, accent, summary, defaultProps });
  }

  const embeddedSpec = { ...valid, customComponents };
  const engineBundle = `globalThis.STUDIO_SPEC = ${safeJson(embeddedSpec)};\n${specRuntimeBundle()}`;
  const modelSrc = `function simModel(params) { return globalThis.__specEvalModel(params); }`;

  // Verify default simulation runs cleanly before emitting HTML.
  evaluateModelEquations(valid.model.equations ?? [], defaults, valid.model.constants ?? []);

  return studioPage({
    title: valid.title,
    about: valid.about || `${valid.intent} · ${valid.domain}`,
    sceneId: valid.id,
    engine: "C",
    mode: valid.mode ?? "interactive",
    muted: true,
    themeDefault: valid.themeDefault === "dark" ? "dark" : "light",
    hint: "Click any component to inspect · Compare to pin a baseline & ask follow-up questions",
    variants,
    controls,
    telemetry,
    steps,
    modelSrc,
    engineBundle,
    spec: {
      schema: valid.schema,
      schemaVersion: valid.schemaVersion,
      id: valid.id,
      title: valid.title,
      intent: valid.intent,
      domain: valid.domain,
      entities: valid.entities,
      relationships: valid.relationships,
      parameters: valid.parameters,
      model: valid.model,
      claims: valid.claims ?? [],
    },
    inferredNote: valid.entities.some(e => e.inferred) ? "Dashed components are inferred" : undefined,
  });
}
