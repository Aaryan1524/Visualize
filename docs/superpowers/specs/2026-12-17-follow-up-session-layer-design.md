# Follow-Up & Session Layer Design (Milestone 4.3, Phase 1)

**Date:** 2026-12-17  
**Branch:** `feat/follow-up-session-layer` (from `v4.1.0` at `0036e36`)  
**Status:** Draft for approval (builder-reviewed)  

---

## 1. Intent & Why

Today, Visualize compiles a lesson (`model.mjs` + `scene.mjs` + `STUDIO_CONFIG`) into a standalone offline HTML file and lets agents inspect metadata (`get_lesson`, `inspect_evidence`) or build a one-shot deep link (`open_lesson`). That leaves the core V5 follow-up loop unimplemented:

- A user or agent cannot pin a baseline experiment and compare it side-by-side against a modified assumption on the same model.
- A user or agent cannot make a scoped in-place edit (add a comparison preset, adjust step narration/callouts, or attach an inspectable follow-up note) with conflict checking, dry-run diff, undo/redo, and automatic evidence-invalidation reporting.
- A second agent or browser tab cannot resume an interactive investigation with its baseline, focus, custom overlays, notes, and undo history intact.

Phase 1 of Milestone 4.3 builds the **versioned Session + Scoped-Edit layer** on top of existing Visualize lessons (`turbofan-studio`, `lru-studio`, `schwarzschild`, and all curated gallery lessons), proving the complete interactive visual reasoning loop before generalizing declarative geometry components in Phase 2.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Define a deterministic, portable **`visualize.session/1`** JSON contract (`src/contracts/session.mjs`) with zero Node dependencies so browser, CLI, SDK, and MCP share identical validation, diffing, compact undo/redo, and evidence-impact logic.
- Support **scoped in-place mutations** (`set_view`, `set_baseline`, `clear_baseline`, `add_variant`, `update_step_copy`, `add_note`, `remove_note`) guarded by optimistic concurrency (`baseRevision`), dry-run diff previews, bounded delta-based undo/redo history, and explicit evidence-invalidation reports.
- Provide an offline **Compare & Session drawer** (`src/runtime/session-view.mjs`) inside dual-view HTML exports (`sessionVersion: 1`) that evaluates both the pinned baseline and the live state through the lesson's own `simModel`, displays live parameter/telemetry deltas and active claim targets, highlights `focusEntity`, supports undo/redo, applies in-session copy/variant overlays with an unreviewed-draft banner (suppressing stale spoken audio on edited steps), and saves/loads `session.json` or resume URLs.
- Expose matching **SDK** (`src/sdk/session.mjs`), **CLI** (`scripts/session.mjs`), and **MCP** (`create_session`, `edit_session`, `undo_session`, `inspect_session_impact`) interfaces with **zero target code execution** in Node/MCP and full compatibility with MCP's existing 64 KiB request / 96 KiB response caps.

### Non-Goals
- Declarative 3D/2D geometry authoring (`create_visualization`, `add_entity`, `connect_entities`) — deferred to Phase 2 after validating the session/edit contract on real lessons.
- Running untrusted lesson `simModel` functions inside Node/MCP (requires independent OS-level sandbox isolation per the execution gate).
- Rewriting or signing gallery HTML files in place; session edits are non-destructive overlays until an author explicitly rebuilds and re-reviews.
- Cloud storage or multi-user live sync.

### Anti-Goals
- Never display a "Verified" or "Reviewed" status for session notes or in-session copy/variant edits.
- Never silently clamp invalid control values or emit unsupported URL hash parameters for older HTML exports.
- Never store local absolute filesystem paths inside portable `session.json`.
- Never alter the bytes of legacy v4 no-mode exports (`config.mode === undefined` must remain byte-identical).
- Never cover the 3D/2D stage when closed or break existing laptop/phone QA checks (`check-laptop.mjs`, `check-presentation.mjs`).
- Never break `scripts/engine-boundaries.test.mjs` (no new external deps, no cycles, no compiler/renderer/process imports in inspection CLIs or MCP) or weaken MCP's 64 KiB `MAX_REQUEST` limit.

---

## 3. Approaches Considered

### Approach 1 (Selected): Follow-Up & Session Layer on existing lessons first
Build `visualize.session/1`, scoped edits, live baseline comparison, undo/redo, and SDK/CLI/MCP session tools working immediately on `turbofan-studio`, `lru-studio`, `schwarzschild`, and curated gallery lessons.
- **Pros:** Delivers real interactive reasoning on flagship 3D + 2D lessons immediately; keeps Node/MCP 100% execution-free while letting the offline browser run `simModel` for live baseline deltas; satisfies the V5 rule to prove contracts on working examples before generalizing declarative components.
- **Tradeoffs:** Does not yet author brand-new 3D/2D geometry purely from JSON.

### Approach 2 (Deferred): Declarative Component Compiler first
Build a JSON-to-Engine-A/C component compiler before adding sessions or follow-up editing.
- **Pros:** Enables pure-JSON scene creation earlier.
- **Tradeoffs:** Large compiler surface before any existing lesson gets baseline comparison, undo/redo, or multi-agent session handoff; higher risk of designing the wrong component contract in the abstract.

---

## 4. Architecture & Module Ownership

All new modules follow `AGENTS.md` ownership rules and fit inside the existing `scripts/engine-boundaries.test.mjs` allowlist:

| Module | Role |
|---|---|
| `src/contracts/session.mjs` | Pure JS (browser + Node) `visualize.session/1` schema, validator, `createSessionState`, `applySessionEdit`, `undoSessionEdit`, `redoSessionEdit`, `diffSessions`, `computeSessionImpact`, URL hash helpers (`encodeSessionHash`, `decodeSessionHash`). |
| `src/contracts/studio.mjs` & `src/sdk/lesson.mjs` | Emit `sessionVersion: 1` on dual-view configs (`config.mode` set) and expose `manifest.sessionVersion` (`1` or `null`). Legacy no-mode configs stay unchanged. |
| `src/sdk/session.mjs` | Local Node SDK wrapping `src/contracts/session.mjs` against a `catalog` or explicit HTML bytes, enforcing exact `htmlSha256` binding, explicit `bindSession` for browser-created (`htmlSha256: null`) sessions, and honest `resolveSessionLink`. Re-exported from `src/sdk/index.mjs`. |
| `src/runtime/director.mjs` & `src/compiler/studio-page.mjs` | Minimal gated `// <dual-session> ... // </dual-session>` hooks inside `directorRuntime` (stripped when `!config.mode` in `directorSource()`, identical to `// <dual-narration>` so legacy v4 builds stay byte-identical): `evalSim(params, variant, t)`, `setSessionOverlays(overlays)` (subtitle/callout override + stale-audio suppression), and `setFocusEntity(id)` (part focus highlight / restore). |
| `src/runtime/session-view.mjs` | Self-contained browser module serialized into dual-view HTML (`config.mode` set). Renders the Compare & Session `<dialog id="sd-session">`, live baseline-vs-current evaluation via `studio.evalSim`, undo/redo, focus inspector, session JSON import/export, resume link copy, and in-session overlay application. |
| `src/studio/presentation.css` | Compact styles for the Compare button, unreviewed-draft badge, and `#sd-session` dialog (matching `#sd-evidence`, light & dark theme aware). |
| `src/mcp/tools.mjs` | Adds 4 pure-data stateless tools (`create_session`, `edit_session`, `undo_session`, `inspect_session_impact`) within MCP's 64 KiB request / 96 KiB response bounds. |
| `scripts/session.mjs` | Local CLI for `create`, `bind`, `edit`, `undo`, `redo`, and `inspect` on `session.json` files (exclusive `wx` writes for `--out`). |
| `scripts/check-session.mjs` | Offline headless Chrome smoke test verifying baseline pinning, live telemetry deltas, claim targets, focus highlighting, undo/redo, session JSON save/load, overlay stale-audio suppression + unreviewed-draft banner, and zero laptop layout regressions. |

---

## 5. Data Contracts (`src/contracts/session.mjs`)

### 5.1 `visualize.session/1` Record

```json
{
  "schema": "visualize.session/1",
  "lessonId": "turbofan-studio",
  "sceneId": "turbofan-studio",
  "htmlSha256": "<64 lowercase hex or null in browser-only draft>",
  "revision": 0,
  "view": {
    "step": 0,
    "variant": "airliner",
    "mode": "interactive",
    "muted": false,
    "theme": "light",
    "params": { "bypassRatio": 8, "throttle": 0.85 },
    "focusEntity": null
  },
  "baseline": null,
  "overlays": {
    "variants": [],
    "stepCopy": {},
    "notes": []
  },
  "history": {
    "past": [],
    "future": []
  }
}
```

**Design calls & invariants:**
- **Artifact binding & browser-to-agent handoff:**
  - Node SDK and MCP require a 64-hex `htmlSha256` matching the exact lesson HTML bytes (`STALE_ARTIFACT` on mismatch, `UNBOUND_SESSION` if `htmlSha256 === null`).
  - Browser-created sessions have `htmlSha256: null` (because an HTML page cannot embed its own digest without circularity) and validate `sceneId === STUDIO_CONFIG.sceneId` + control/step/variant bounds on load; if a Node-created session with `htmlSha256` is loaded in the browser, its `htmlSha256` is preserved verbatim on re-export.
  - To hand a browser-created (`htmlSha256: null`) session to an agent, `bindSession(catalog, { session, lessonId, expectedSha256 })` (and `scripts/session.mjs bind <session.json> --lesson <id-or-html>`) explicitly validates `sceneId` and re-validates all fields against the target lesson, attaching `lessonId` + `htmlSha256`.
  - No local filesystem paths are ever stored in `session.json`. CLI commands accept `--lesson <catalog-id-or-html-path>` and `--include-dist`; when `--lesson` is omitted on `edit`/`undo`/`redo`/`inspect`, the CLI looks up `session.lessonId` in the catalog.
- **Legacy no-mode lesson compatibility:**
  - `view.mode` is `"interactive" | "studio" | null` (`null` for legacy no-mode lessons such as existing `gallery/lessons/*.html`, so default MCP and CLI work immediately on all 9 curated gallery lessons).
- **Compact delta history & 48 KiB size cap (fits MCP's 64 KiB `MAX_REQUEST`):**
  - Instead of duplicating full `overlays` on every undo step, each entry in `history.past` and `history.future` (capped at 32 entries each) stores a **compact reversible patch**: `{ revision, op, summary, before, after }`, holding only the specific slice changed by that operation (e.g., changed `view` fields, `{ prevBaseline, nextBaseline }`, `{ step, prevCopy, nextCopy }`, `{ name, variant }`, or `{ note }`).
  - Total serialized `visualize.session/1` size is capped at **48 KiB** across SDK, CLI, browser, and MCP, guaranteeing stateless wire-passed sessions stay cleanly under MCP's 64 KiB request limit and 96 KiB response limit without weakening `MAX_REQUEST`.
- **Strict field validation:**
  - `params` is validated through `controlPatch(config.controls, Object.entries(params))` — no silent clamping, no unknown keys, no prototype keys.
  - `baseline` is `null` or `{ label: string (1..60), variant: string, params: Record<string, number> }` where `variant` is a built-in or overlay variant and `params` passes `controlPatch`.
  - `focusEntity` is `null` or a known identifier from `config`: callout `target`, step `focus` part ID, `control.id`, `telemetry.id`, or `evidence.claims[].id`.
  - `overlays.variants`: max 6 entries, each `{ name: /^[a-z][a-z0-9_-]{0,39}$/, label: string (1..48), baseVariant: string, defaults: Record<string, number> }`. `name` must be unique (not colliding with built-in or other overlay variants); `baseVariant` must be an existing built-in variant in `config.variants` (defaults to `config.variants[0].name`) so `simModel` physics branches and `step.variant` constraints remain well-defined.
  - `overlays.stepCopy`: map from valid step index string (`"0"`..`String(steps.length - 1)`) to `{ title?, narration?, narrationByVariant?, callouts? }`. Strings trimmed, non-empty, bounded (`title <= 140`, `narration <= 1200`, `callout.label <= 80`), `callouts.length <= 2`, and every `callout.target` must match an existing callout target or step `focus` part in `config`.
  - `overlays.notes`: max 32 entries, each `{ id: string, target: { kind: "step" | "callout" | "claim" | "variant", id: string }, text: string (1..600), author: "user" | "agent" }`. Every target must resolve against `config` (including overlay variants).

### 5.2 Scoped Edits (`applySessionEdit`, `undoSessionEdit`, `redoSessionEdit`)

Signature: `applySessionEdit(config, session, edit, { dryRun = false } = {})`

1. **Conflict check:** Require `Number.isSafeInteger(edit.baseRevision) && edit.baseRevision === session.revision`. Otherwise throw `SessionError("CONFLICT", ...)`.
2. **Operations (`edit.op`):**
   - `set_view`: `{ step?, variant?, mode?, muted?, theme?, params?, focusEntity? }` — changing `step` or `variant` applies built-in/overlay defaults first unless `params` overrides specific controls; rejects `mode` on no-mode lessons and rejects `variant` incompatible with a step's fixed `step.variant` (comparing `baseVariant` for overlay variants).
   - `set_baseline`: `{ label?, variant?, params? }` — defaults `variant`/`params` to current `session.view`; default label `"Baseline"`.
   - `clear_baseline`: `{}` — sets `baseline = null`.
   - `add_variant`: `{ name, label, baseVariant?, defaults }` — appends validated comparison preset to `overlays.variants`.
   - `update_step_copy`: `{ step, title?, narration?, narrationByVariant?, callouts? }` — validates and merges patch into `overlays.stepCopy[String(step)]`.
   - `add_note`: `{ target: { kind, id }, text, author? }` — appends validated note with deterministic ID (`note-1`, `note-2`, ...).
   - `remove_note`: `{ id }` — removes matching note (`NOT_FOUND` if absent).
3. **Immutability & Undo/Redo:**
   - All functions are pure/immutable. `dryRun: true` validates and returns `{ session: nextSession, diff, impact, dryRun: true }` without requiring the caller to commit.
   - Commit pushes the compact reversible patch onto `history.past` (trimming oldest beyond 32), clears `history.future`, and increments `revision`.
   - `undoSessionEdit` / `redoSessionEdit` require `baseRevision === session.revision`, throw `EMPTY_HISTORY` when empty, apply the inverse/forward patch, move it to the opposite stack, and increment `revision` monotonically (preventing ABA conflicts across concurrent agents).

### 5.3 Evidence Impact & Diff (`computeSessionImpact`)

Computed deterministically from `config` and `session`:
- **`baselineParamDeltas`**: when `session.baseline` is set, for every declared control where `baseline.params[id] !== view.params[id]`, emit `{ id, label, unit, baseline, current, delta }`.
- **`affectedSteps`**: sorted step indices touched by `overlays.stepCopy` or notes targeting steps.
- **`affectedClaims`**: sorted unique claim IDs from `config.evidence.claims`:
  1. For each modified step/field in `overlays.stepCopy`: every claim covering that `(step, field)` in `config.evidence.coverage[step][field]` (falling back to `claim.steps.includes(step)` if `coverage` is absent).
  2. For each overlay variant in `overlays.variants` (with `baseVariant`): every claim with `checks` or `kind === "simulated"` where `!claim.variant || claim.variant === baseVariant` (claims scoped exclusively to a different built-in variant are excluded).
- **`audioInvalidatedSteps`**: step indices where `narration` or `narrationByVariant` was modified in `overlays.stepCopy`.
- **`reviewInvalidated`**: `true` iff `overlays.variants.length > 0 || Object.keys(overlays.stepCopy).length > 0`. Pure navigation (`set_view`), `baseline`, and `notes` do **not** invalidate authored content or review status.
- **`status`**: `"clean"` when `!reviewInvalidated`, or `"modified-in-session"` with explicit note `"In-session edits are unreviewed drafts and do not carry prior review approval."`

---

## 6. URL Resume Links & Browser Player UX

### 6.1 Capability-Aware URL Links (`resolveSessionLink`)
Honest degradation based on `manifest`:
- **`sessionVersion === 1` (new dual-view builds):** emits `#mode=&step=&variant=&mute=1&p.<id>=` plus optional `b.variant=<builtIn>&b.label=<label>&b.p.<id>=<val>` and `focus=<entity>` (`linkSupport: "full"`). If `session.overlays` is non-empty or `view.variant`/`baseline.variant` is an overlay variant, emits the underlying `baseVariant` in the URL and sets `requiresSessionFile: true`.
- **`controlLinkVersion === 1` (pre-session dual-view builds):** emits `#mode=&step=&variant=&mute=1&p.<id>=` only (`linkSupport: "controls-only"`), setting `requiresSessionFile: true` if baseline/focus/overlays exist.
- **Legacy no-mode builds (`mode === null`):** emits `#step=&variant=&theme=` only (`linkSupport: "step-only"`), setting `requiresSessionFile: true` if custom params/baseline/focus/overlays exist.

### 6.2 Offline Player (`src/runtime/session-view.mjs` + gated `director.mjs` hooks)
Embedded only when `config.mode` is set (`sessionVersion: 1`):
1. **Top-right utility bar (`.sd-utils`):** Adds a single compact button `Compare` (`id="sd-session-btn"`, `aria-haspopup="dialog"`, `aria-controls="sd-session"`). When `overlays.variants` or `overlays.stepCopy` is active, shows an amber `Draft edit` indicator on the button.
2. **Gated `// <dual-session>` hooks in `director.mjs` (stripped on `!config.mode`):**
   - `studio.evalSim(params, variant, t = 0)`: evaluates `runSim` cleanly without mutating live state.
   - `studio.setSessionOverlays(overlays)`:
     - Overrides `updateSubtitle()` text with `overlays.stepCopy[step]` (`textContent` only) and suppresses stale `voice.json` audio playback on `audioInvalidatedSteps` (falling back to the silent timer so spoken narration never contradicts edited captions).
     - Overrides `rebuildCalloutDom()` with validated `overlays.stepCopy[step].callouts` so chips, leader lines, and `state.calloutBoxes` stay in sync.
   - `studio.setFocusEntity(entityId)`:
     - If `entityId` matches a scene part (callout `target` or step `focus` part), calls `controller.setFocus([entityId])`; passing `null` restores `STEPS[state.step].focus`.
3. **Compare & Session Dialog (`<dialog id="sd-session">`):**
   - Pauses playback on open; traps `keydown` inside the dialog; restores focus on close.
   - **Baseline vs. Current section:** `Pin current as baseline` / `Clear baseline` / `Swap` buttons. Evaluates both states live via `studio.evalSim` (resolving overlay variants through `baseVariant`) and renders:
     - **Parameters table** (Control · Baseline · Current · Delta)
     - **Live Model Readouts table** (Telemetry label · Baseline · Current · Delta)
     - **Active Step Claim Targets** (Baseline · Current · Target for claims on the current step)
   - **Focus Inspector section:** Displays active `focusEntity` (with `Clear focus`), quick jump to slider if control ID, or inline claim/source summary if claim ID.
   - **History section:** `Undo` / `Redo` buttons (plus `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` outside inputs/dialogs) tracking live interactions and loaded history.
   - **Notes & Overlays section:** Lists `overlays.notes` (tagged `User note` / `Agent note`, never `Verified`) and any active `overlays.stepCopy` / `overlays.variants` with an `"Unreviewed in-session draft"` banner and `Clear overlays` reset button. Overlay variants also appear as clickable preset buttons in `.sd-variants` (`data-session-overlay="true"`), switching to `baseVariant` + `defaults`.
   - **Handoff section:** `Save session.json`, `Load session.json` (validates schema, `sceneId`, `controlPatch`, 48 KiB cap), and `Copy resume link`.

---

## 7. SDK, CLI & MCP Interfaces

### 7.1 SDK (`src/sdk/session.mjs`, re-exported via `src/sdk/index.mjs`)
- `createSession(catalog, options)` -> `{ session, href, linkSupport, requiresSessionFile, impact, review }`
- `bindSession(catalog, { session, lessonId, expectedSha256 })` -> `{ session, href, linkSupport, requiresSessionFile, impact, review }`
- `editSession(catalog, { session, edit, dryRun })` -> `{ session, diff, impact, href, linkSupport, requiresSessionFile, dryRun, review }`
- `undoSession(catalog, { session, baseRevision, direction = "undo" })` -> `{ session, diff, impact, href, linkSupport, requiresSessionFile, review }`
- `inspectSessionImpact(catalog, { session })` -> `{ impact, href, linkSupport, requiresSessionFile, review }`
- `resolveSessionLink(catalog, { session })` -> `{ id, filePath, href, linkSupport, requiresSessionFile, review, launched: false }`

### 7.2 CLI (`scripts/session.mjs`)
- `node scripts/session.mjs create --lesson <id-or-html> [--include-dist] [--step N] [--variant V] [--mode interactive|studio] [--param k=v ...] [--baseline-variant V] [--baseline-param k=v ...] [--baseline-label TEXT] [--focus ID] [--out new.json]`
- `node scripts/session.mjs bind <session.json> --lesson <id-or-html> [--include-dist] [--out new.json]`
- `node scripts/session.mjs edit <session.json> --op <op> --json <patch-json> [--lesson <id-or-html>] [--include-dist] [--dry-run] [--out new.json]`
- `node scripts/session.mjs undo|redo <session.json> [--lesson <id-or-html>] [--include-dist] [--out new.json]`
- `node scripts/session.mjs inspect <session.json> [--lesson <id-or-html>] [--include-dist]`

### 7.3 MCP Tools (`src/mcp/tools.mjs`)
Keep all 5 existing tools unchanged. Add 4 pure-data stateless tools (`readOnlyHint: true`, zero execution, <= 48 KiB sessions, <= 96 KiB responses):
- `create_session`: `{ lessonId, expectedSha256?, step?, variant?, mode?, muted?, theme?, controls?, baseline?, focusEntity? }`
- `edit_session`: `{ session, edit, dryRun? }`
- `undo_session`: `{ session, baseRevision, direction?: "undo" | "redo" }`
- `inspect_session_impact`: `{ session }`

---

## 8. Verification & Test Strategy

1. **Contract & SDK tests (`src/contracts/session.test.mjs`, `src/sdk/session.test.mjs`):**
   - Schema validation, control bounds/prototype rejection, `baseVariant` validation, unknown `focusEntity`/note target rejection, 2-callout cap, 48 KiB size cap, compact delta history round-trip across 32 edits + undo/redo.
   - Optimistic concurrency (`CONFLICT`), monotonic revision numbers across undo/redo, dry-run immutability.
   - Evidence impact: exact `affectedClaims` for `update_step_copy` and `add_variant` (including excluding claims pinned to a different built-in variant), `audioInvalidatedSteps`, `reviewInvalidated: false` for pure view/baseline/note edits.
   - Browser-to-agent handoff via `bindSession`, legacy no-mode lesson compatibility (`linkSupport: "step-only"`), and `STALE_ARTIFACT` / `UNBOUND_SESSION` negative controls.
2. **MCP & boundary tests (`src/mcp/server.test.mjs`, `scripts/engine-boundaries.test.mjs`):**
   - End-to-end JSON-RPC tests for all 4 new tools on curated gallery lessons + error cases (`CONFLICT`, `STALE_ARTIFACT`, `UNBOUND_SESSION`, `EMPTY_HISTORY`, `INVALID_INPUT`).
   - Confirm zero new cycles, zero disallowed imports, and 64 KiB request / 96 KiB response compliance.
3. **Backward compatibility & reproducibility:**
   - Legacy no-mode exports remain byte-identical (`src/studio/director.test.mjs`, `scripts/check-reproducible.mjs`).
4. **Offline browser QA (`scripts/check-session.mjs` + `scripts/check-studio.mjs`):**
   - Dual-view `turbofan-studio`, `lru-studio`, and `schwarzschild`: zero laptop overlaps across 1440×900, 1280×800, 1280×720, 1100×760; live baseline pinning + telemetry/claim deltas; `focusEntity` highlight/restore; undo/redo; loaded session JSON with overlay variant, step copy edit (verifying stale audio suppression + `Draft edit` badge + text-only XSS safety), and tampered `sceneId` rejection; URL resume (`#b.variant`, `#b.p.*`, `#focus`).

---

## 9. Left to the Builder

- Visual styling tokens inside `#sd-session` (table spacing, typography, light/dark contrast) provided it matches `#sd-evidence` and passes contrast/overlap checks.
- Internal helper decomposition within `src/contracts/session.mjs` and `src/runtime/session-view.mjs`.
- Exact CLI help text wording in `scripts/session.mjs`.
