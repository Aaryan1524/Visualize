---
name: visualize
description: Build interactive, voice-guided, source-grounded visual explanations using a 2-Engine Studio Kit (Engine A KeyShot-grade 3D CAD for physical objects, machines, instruments, vehicles, astronomy, and organs; Engine C Braun/Rams 2D tactile instruments for algorithms, systems, protocols, ML, and math) wrapped in a frameless Director shell with Evidence Layer V2, per-generation usage benchmarking, Kokoro voiceover, headless Chrome QA, and dual parallel fresh-context blind verifiers. Outputs a standalone offline HTML page.
license: MIT
compatibility: Works in Claude Code, Codex and Antigravity. Requires Node.js 24+ and Google Chrome/Chromium. Run `npm install` (or `pnpm install`) once.
metadata:
  version: "4.0.0"
---

# Visualize Studio (`v4.0`) — KeyShot CAD + Evidence V2 + Usage Benchmarks

One focused Builder grounds every `/visualize` prompt in verified primary sources, routes to **Engine A** (3D Physical CAD) or **Engine C** (2D Tactile Conceptual), packages a standalone offline HTML page with an interactive **Evidence** panel, tracks model/token/time/cost receipts, and passes automated Chrome QA + **2 parallel read-only fresh-context blind verifiers** on the final artifact.

## Pipeline (`<skill>` = this repo)

Execute in exact order for every request:

### 0. Usage Accounting (Always On)
Follow [references/usage.md](references/usage.md). Scaffolding starts the active development timer; pause unrelated work or external waits. After QA, run `node <skill>/scripts/studio-usage.mjs finish <folder> --artifact dist/<slug>.html` and report model, total tokens, active duration, estimated cost (with pricing basis or explicit gaps), and reviewer threads (`--worker <id>`).

### 1. Route, Scaffold & Ground in Evidence V2
```sh
node <skill>/scripts/new-studio.mjs <slug> --topic "<user prompt>" [--dir <folder>] [--engine A|C]
```
Use the project and output paths printed by the command. Without `--dir`, new projects go to `examples/studio/<slug>/`. Existing examples keep their paths.

Before writing `model.mjs` or `scene.mjs`:
- **Evidence V2 ([references/evidence.md](references/evidence.md)):** Collect primary sources or supplied artifacts for every material claim. Save permitted excerpts privately in `<folder>/.sources/<id>.txt`, pin snapshots via `evidence-sources.mjs --hash`, map titles/narration/callouts/challenges to claims via `--outline`, set a refresh date, and remove `draft` when complete. Write independent reference cases + nearby wrong answers before coding the model. Mark unknowns explicitly; cite both sides when credible sources disagree; never claim human expert review from AI output.
- **Physical Grounding (Engine A):** For named machines, vehicles, instruments, hardware, or organs, verify real asymmetric layout, dimensions, flow/load paths, and 3–5 canonical numbers in a `VERIFIED_ARCHITECTURE` header comment. Use sculpted `loftedShell()` / `airfoilWing()` / `curvedRim()` / `tunedStrings()` (never stacked-box proxies). Set `cameraMode: "telephoto"` (`fov: 26`) when product-lens depth fits.
- **Inspect 1 Golden Reference First:** `examples/turbofan-studio/scene.mjs` (rotary/fluid), `examples/concert-grand-piano/scene.mjs` or `examples/neuralink-n1/scene.mjs` (sculpted KeyShot CAD), `examples/schwarzschild/scene.mjs` (Evidence V2 + shaders), or `examples/lru-studio/scene.mjs` (Engine C). Do **not** read the full 4,500-line engine source files — use the compact cheat-sheets in [references/studio-engines.md](references/studio-engines.md).

### 2. Build (`model.mjs` + `model.test.mjs` + `scene.mjs` + `build.mjs`)
- Pure `simModel(params, variant, t?)` driving animation, telemetry, and `tryOut` checks + unit tests.
- Compact `scene.mjs` using locked primitives ([references/studio-engines.md](references/studio-engines.md)). For sim-driven part hiding, set `obj.userData.hiddenBySim = true` (or toggle a child group) so `stage.render()` reveal glides never override it.
- `build.mjs` with **5–7 steps** via `studioPage()` ([references/studio-director.md](references/studio-director.md)) using exact keys (`about`, `variants[].name`, `controls[].id`, `steps[].accents`, `telemetry[]`, `evidence`). Never override variant-owned keys inside `step.sim`.
```sh
node --test <folder>/model.test.mjs && node <folder>/build.mjs --no-voice
```

### 3. Check, Synthesize Voice & Shoot Final Artifact
Use `--gpu` locally for fast hardware-accelerated Chrome checks; omit the two voice lines for silent builds:
```sh
node <skill>/scripts/evidence-sources.mjs dist/<slug>.html --sources <folder>/.sources
node <skill>/scripts/check-studio.mjs dist/<slug>.html --fast --evidence [--gpu]
node <skill>/scripts/studio-voice.mjs --from-html dist/<slug>.html --out <folder>/voice.json
node <folder>/build.mjs
node <skill>/scripts/check-studio.mjs dist/<slug>.html --evidence --shots <folder>/shots [--gpu]
```

### 4. Dual Parallel Fresh-Context Blind Verifiers (Never Self-Review)
```sh
node <skill>/scripts/studio-review.mjs brief dist/<slug>.html --shots <folder>/shots --model <folder>/model.mjs --out <folder>/review.json
```
Dispatch **both** disjoint read-only verifiers in parallel with zero shared build context (prefer a distinct model family or `pro` tier: Claude Code `Agent`, Codex `spawn_agent` with `fork_turns="none"`, Antigravity `invoke_subagent` with `research` + `Model: "pro"`):
- **Verifier 1 (Concept, Evidence & Physics Auditor):** inspects `model.mjs`, `STUDIO_CONFIG`, `evidence`, and `step0-light.png` / `mid-focus.png`. Derives real-world constraints first, audits source meaning/scope/counterexamples (`claimChecks`), checks every step (`stepChecks`) and reference case (`caseChecks`), and verifies 3D physical layout fidelity.
- **Verifier 2 (Visual Design Director):** inspects **only** the 4 fresh PNGs (`step0-light.png`, `step0-dark.png`, `mid-focus.png`, `final-step.png`) — zero code bias.
- **Fix loop:** Any `blockers[]` triggers targeted fix → final rebuild → fresh shots → both reviews (`max_rounds = 2`). Stop after round 2 if blockers remain, report them, and leave the lesson unreviewed.

### 5. Seal Review Gate & Deliver
Merge both passing verdicts into `<folder>/review.json` (`"reviewer": "independent"`) and run:
```sh
node <skill>/scripts/studio-review.mjs verify dist/<slug>.html --review <folder>/review.json --shots <folder>/shots --model <folder>/model.mjs --evidence
```
Set `evidence.domain` when a project benchmark applies. Only registered human reviewers ([trust/README.md](trust/README.md)) may sign public submissions; keep unsigned lessons local and labeled as drafts. Deliver the verified HTML, usage receipt, key assumptions, and Evidence panel note.

### Publish to the Commons (`/visualize publish <slug>` only when requested)
```sh
node <skill>/scripts/publish.mjs --shelves
node <skill>/scripts/publish.mjs <slug> --wing <wing> --shelf <shelf> --title "How … works" --summary "…" --prompt "explain how … works" --dry-run
node <skill>/scripts/publish.mjs <slug> --wing <wing> --shelf <shelf> --title "…" --summary "…" --prompt "…"
```

## Core Guardrails (Enforced in Code)
1. **Strict 2-Engine Split:** Engine A (`src/studio/engine-a.ts` — 4× MSAA `GTAOPass`, auto-beveled `boxPlate`, sculpted `loftedShell`/`airfoilWing`/`curvedRim`/`tunedStrings`, 9 procedural PBR finishes, `InstancedMesh` hardware kits, volumetric GLSL `airVolume`/`jetPlume`/`combustorRing`/`mistCone`/`flowRibbon`) for **every** physical object, machine, instrument, vehicle, organ, or astronomical system; Engine C (`src/studio/engine-c.ts` — Braun/Rams `strip`, `track`, `arcLink`, `stageNode`, `flowPipe` + `removeMissing`) for **every** abstract/conceptual/CS/math topic.
2. **Color Lock & Physical Honesty:** 4 monochrome structural tokens (`clayLight`, `clayMid`, `clayDark`, `graphite`) + `createSurfaceMaterial({ lockColor: true })` for natural wood/bronze/felt/rubber/copper/tissue. Saturated accents (`orange`, `cobalt`, `ember`, `teal`, `gold`) are reserved for `focus[]` and invisible forces. Warm gallery paper (`#f6f5f0`) in Light mode; luminous solids/matte-ivory ceramic tiles on obsidian (`#111317`) in Dark mode.
3. **Cinema-Minimal Chrome & Hard Budgets:** ≥85% unobstructed canvas, ≤2 callouts/step (≤1 outer-margin callout in Engine C), single-source-of-truth `simModel`, verified `tryOut` challenges, and Evidence one click away.

## Reference Manuals (Read Only What You Need)
- [references/studio-engines.md](references/studio-engines.md) — Type-exact primitive cheat-sheets (26 Engine A + 5 Engine C).
- [references/studio-director.md](references/studio-director.md) — `studioPage()` schema, storyboard, telemetry, `tryOut`, `window.__studio`.
- [references/evidence.md](references/evidence.md) — Evidence V2 schema, source pinning, reference cases.
- [references/studio-qa.md](references/studio-qa.md) — QA pipeline, review JSON schema, triage.
- [references/usage.md](references/usage.md) — Usage timer and cost receipt workflow.
- *Legacy `v2.0` SVG drawing maintenance only:* [references/legacy-v2-drawing.md](references/legacy-v2-drawing.md).
