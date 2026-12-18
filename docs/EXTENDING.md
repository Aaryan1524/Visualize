# Extending Visualize (V5 Public Interfaces)

Contributors, domain specialists, and agent builders can extend Visualize using only the public Node SDK (`src/sdk/index.mjs`) and documented JSON contracts—without modifying core engine internals.

## 1. Add a custom visual component

Register a component with an isolated `createComponentRegistry([...])` instance (built-in kinds cannot be silently overwritten), validate a `visualize.spec/1` specification (declaring any physical constants under `model.constants` so numeric literals never bypass unit checks; note that torque `N*m` and energy `J` share identical SI base dimensions `L^2 M T^-2`), compile it into a standalone offline HTML page, and verify it through the export gate:

```js
import {
  createComponentRegistry,
  validateSpec,
  checkSpecDimensions,
  compileSpecToStudio,
  validateExportArtifact,
} from "./src/sdk/index.mjs";

const registry = createComponentRegistry([
  {
    kind: "heat-exchanger",
    family: "physics",
    shape: "vessel",
    accent: "#ea580c",
    summary: "Counter-flow thermal transfer stage between hot and cold streams.",
  },
]);

validateSpec(mySpec, { knownKinds: registry.kinds() });
const dims = checkSpecDimensions(mySpec);
if (!dims.ok) throw new Error(JSON.stringify(dims.issues));

const html = compileSpecToStudio(mySpec, { registry });
const receipt = validateExportArtifact(html);
if (!receipt.ok) throw new Error(JSON.stringify(receipt.errors));
```

## 2. Disprove a claim with a domain fixture

Keep domain knowledge and independent reference cases separate from lesson implementations under `domains/<id>/`:

1. Create `domains/<id>/cases.mjs` exporting a pure function returning `{ params, expected }` cases derived independently from primary references.
2. Create `domains/<id>/domain.json` matching `visualize.domain/1` (scope, units, assumptions, limits, terminology, misconceptions, and known `adversarialFaults`).
3. Explicitly register the generator in `domains/index.mjs` (never scan directories automatically).
4. Verify your model against `runBenchmarks(benchmarkCases(id), variants, model)` and verify negative controls fail loudly.
5. Run `node scripts/domain-quality.mjs adversarial` (`pnpm check:quality`).

Reviewer endorsements live solely in `trust/reviewers.json` and signed `trust/<id>.json` records. An unsigned pack always reports `endorsed: false`.

## 3. Resume an interactive session from another agent or client

Both Studio/Spec sessions (`visualize.session/1`) and Codebase Visualizer sessions (`visualize.codebase-session/1`) carry exact artifact SHA-256 bindings and monotonic `revision` counters for optimistic concurrency:

```js
import {
  catalogForArtifact,
  createSession,
  editSession,
  askLesson,
  undoSession,
} from "./src/sdk/index.mjs";

// Agent A creates a session bound to exact exported HTML bytes
const catalog = catalogForArtifact(Buffer.from(html), { id: "my-spec", filePath: "my-spec.html" });
const { session } = createSession(catalog, {
  lessonId: "my-spec",
  baseline: { label: "Initial" },
});

// Agent B resumes from the serialized session JSON, makes a scoped edit, asks a question, or undoes
const next = editSession(catalog, {
  session,
  edit: { baseRevision: session.revision, op: "add_note", target: { kind: "step", id: "0" }, text: "Verified thermal gradient.", author: "agent" },
});
const answer = askLesson(catalog, { lessonId: "my-spec", question: "What are the limits?", session: next.session });
const restored = undoSession(catalog, { session: next.session, baseRevision: next.session.revision, direction: "undo" });
```

If a third agent replays an edit with a stale `baseRevision`, `editSession` rejects it with a `CONFLICT` error instead of silently clobbering prior work.

## 4. Validate every offline export before sharing

Before distributing any Studio, Spec, or Codebase HTML file:

```sh
node scripts/export-check.mjs dist/specs/gear-pair.html dist/codebase/visualize-architecture.html
```

The gate checks offline self-containment (no external HTTP assets), privacy hygiene (no local user paths, PEM private keys, API tokens, or raw source bodies), and embedded report/config integrity.
