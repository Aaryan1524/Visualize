---
name: visualize
description: Build interactive, voice-guided visual explanations powered by a Deterministic 2-Engine Studio Kit + Unified Frameless Director Shell + 2 Parallel Fresh-Context Final Verifiers. Every topic is routed automatically to the right medium — Engine A (Three.js Orthographic Matte-Clay 3D CAD for EVERY physical object, machine, fluid/thermal/optical device, hardware, watch, battery, atomizer, or organ) or Engine C (2D Tactile Conceptual Studio with Braun/Rams switchboard strips, milled sliding rails, spring lift-arc motion, and single-active-thread Bézier arcs for algorithms, data structures, protocols, distributed systems, ML/transformers, math, finance, and circuits/logic) — wrapped in one cinema-minimal player with Kokoro voiceover, single-source-of-truth simModel telemetry, Dim & Illuminate, Progressive Reveal, hard max-2 collision-aware callouts, verified "Now You Try" micro-challenges, automated headless Chrome Visual QA, and mandatory dual fresh-context verification (Concept & Physics Auditor + Visual Design Director). Use whenever someone wants an object, physical phenomenon, machine, algorithm, data structure, protocol, distributed system, ML mechanism, or paper explained visually, animated, or step by step. Outputs a standalone offline HTML page.
license: MIT
compatibility: Works in Claude Code, Codex and Antigravity. Needs Node.js 24+ (runs TypeScript directly) and Google Chrome or Chromium for the checks. Run `npm install` (or `pnpm install`) once in this folder.
metadata:
  version: "3.2.0"
---

# Visualize Studio (`v3.2`) — Grounded 2-Engine Kit + Adversarial Fresh-Context Verifiers

Every `/visualize` topic is built by **1 focused Builder** grounded in real-world engineering references, routing to **2 Deterministic Studio Engines** wrapped inside **1 Unified Frameless Director Shell**, verified by headless Chrome, and signed off by **2 Parallel Read-Only Fresh-Context Adversarial Verifiers** (on a separate model family or stronger `pro` tier whenever available) on the final file, including optional offline Kokoro narration.

## The 6-Step Studio Pipeline (Claude Code, Codex, Antigravity)

`<skill>` is this repository folder. From ANY one-line user request, execute these steps in exact order:

### Usage for every generation

Always follow [usage tracking](references/usage.md). Scaffolding starts the development clock. For edits start a new timer before working. Pause unrelated work and external waits. After QA run `node <skill>/scripts/studio-usage.mjs finish <folder> --artifact dist/<slug>.html`. Provide the usage receipt alongside the HTML and state the model, total tokens, development duration and model cost with the pricing basis or explicit missing data. Include each Codex reviewer once with `--worker <thread-id>` when its usage is available. Disclose any gaps.

### Step 1 — Route & Scaffold
Auto-select **Engine A** (3D Physical CAD) or **Engine C** (2D Tactile Conceptual). Pass `--engine A|C` explicitly if the topic is ambiguous or low-confidence:
```sh
node <skill>/scripts/new-studio.mjs <slug> --topic "<user prompt>" --dir <folder> [--engine A|C]
```

### Ground every topic in evidence

Use evidence version 2. Preserve permitted reference text privately in `<folder>/.sources/<id>.txt`. Use `evidence-sources.mjs --hash` to pin each snapshot and `--outline` on the draft page to map titles, narration, callouts and challenges to claims. Include precise passages and set a refresh date. Write independent expected outputs and nearby wrong answers before implementing the model. Keep unsubstantiated details out of the lesson. If a source cannot be checked, narrow the claim or mark the gap explicitly.

Read [the evidence contract](references/evidence.md). Before rendering, collect primary sources or supplied artifacts for the claims that matter. Record exact locations, revisions, assumptions and uncertainty in the scaffold’s `evidence.json`. Remove `draft` when complete. If a fact cannot be established, label it unknown or use an explicitly illustrative alternative. Do not invent a reference, hidden layout or measurement. Explain disagreements in the lesson and cite both sources. Never claim expert review based on agent output.

### Step 1.25 (MANDATORY for Real-World Objects & Machines) — Real-World Reference Grounding
Before writing a single line of `model.mjs` or `scene.mjs` for any named real-world machine, vehicle, hardware system, or biological organ, **verify its real physical layout and specs** (via web search or official engineering docs — never invent a symmetric textbook diagram from memory!):
1. Verify **exact component placement & asymmetry** (e.g., where pumps, turbines, actuators, rails, pins, valves, and mounts physically sit on the real hardware).
2. Verify **real flow / load / control paths** (including cross-bleeds, shock absorbers, return loops, and clearances).
3. Where available, verify **3–5 canonical operating numbers** (pressures, masses, thrusts, speeds, dimensions) and record them in a concise `VERIFIED_ARCHITECTURE` header comment at the top of `scene.mjs` and `model.mjs`.

### Step 1.5 (MANDATORY) — Read Closest Flagship Scene Before Writing `scene.mjs`
Open and inspect the closest golden reference **before** authoring `scene.mjs` so geometry, camera framing, part registration, and `removeMissing` patterns match the verified baseline:
- **Engine A (3D Physical CAD):** `examples/turbofan-studio/scene.mjs` (rotary / aerospace / mechanical) or `examples/venturi-atomizer/scene.mjs` (vessels / fluids / pistons / sprays).
- **Engine C (2D Tactile Conceptual):** `examples/lru-studio/scene.mjs` (switchboards, sliding rails, lift-arc physics, active threads, `stage.removeMissing`).

### Step 2 — Single Focused Builder (`model.mjs` + `model.test.mjs` + `scene.mjs` + `build.mjs`)
Keep math, geometry, and storyboard tightly coupled in one builder:
- Write pure `simModel(params, variant, t?)` (optional `t` in seconds for cyclic machines) + unit tests (`node --test <folder>/model.test.mjs`).
- Write compact `scene.mjs` (60–140 lines) using only the locked primitives in `references/studio-engines.md`.
- Write `build.mjs` with **5–7 steps** via `studioPage(...)` (`references/studio-director.md`). **Never override variant-controlled keys inside `step.sim`** — let the active variant own its distinguishing parameters across steps!
```sh
node --test <folder>/model.test.mjs && node <folder>/build.mjs --no-voice
```

### Step 3 — Prepare and check the final artifact

Use the actual HTML path printed by the scaffold. External folders default to `<folder>/dist/<slug>.html`. Test against an independent reference and include success checks for every challenge. Run a fast preview first. For silent output omit the two voice lines. Use `--gpu` to opt into Chrome’s native renderer locally.

```sh
node <skill>/scripts/evidence-sources.mjs dist/<slug>.html --sources <folder>/.sources
node <skill>/scripts/check-studio.mjs dist/<slug>.html --fast --evidence
node <skill>/scripts/studio-voice.mjs --from-html dist/<slug>.html --out <folder>/voice.json
node <folder>/build.mjs
node <skill>/scripts/check-studio.mjs dist/<slug>.html --evidence --shots <folder>/shots
```

### Step 4 — Mandatory 2 Parallel Read-Only Fresh-Context Adversarial Verifiers (NEVER Self-Review!)
Generate 2 ready-to-send adversarial verifier prompts + exact `htmlSha256` / `modelSha256` / `shotSha256s`:
```sh
node <skill>/scripts/studio-review.mjs brief dist/<slug>.html --shots <folder>/shots --model <folder>/model.mjs --out <folder>/review.json
```
Dispatch **both** disjoint read-only verifiers **in parallel** with zero prior build context — **preferring a separate model family or stronger reasoning tier** whenever supported to break single-model blind spots:
- **Claude Code:** `Agent` tool (2 parallel read-only calls; use a stronger/distinct model when available)
- **Codex:** `spawn_agent` with `fork_turns="none"` (2 parallel calls; distinct model if configured)
- **Antigravity:** `invoke_subagent` with `research` and `Model: "pro"` (2 parallel calls; or a cross-family verifier when configured)
- **Verifier 1 — End-to-End Concept & Physics Auditor (Facts-First Adversarial + Visual Fidelity):** inspects `model.mjs` + `STUDIO_CONFIG` **AND** `step0-light.png` / `mid-focus.png` to close the Geometry–Physics Crack. Must list 3–5 non-negotiable real-world facts *first*, then actively try to falsify the math, narration, `tryOut`, and **real-world 3D component layout** (flagging stylized/invented geometry as a `blocker`).
- **Verifier 2 — Visual Design Director:** inspects **ONLY** the 4 fresh PNGs (`step0-light.png`, `step0-dark.png`, `mid-focus.png`, `final-step.png`) — zero code bias — grading silhouette, grounded connections, proportions, callout clearance, and Light/Dark contrast.
- **Fix Loop:** Any `blockers[]` triggers fix → rebuild → re-shoot → re-verify (up to `max_rounds = 2`). Non-blocking `nits[]` are logged without blocking.

If blockers remain after round two, stop automatic retries, report the evidence and keep the file unreviewed. If the harness lacks independent reviewers, return a clearly labeled local draft and the briefs. Never fabricate a verdict or publish a blocked lesson. After a targeted repair, repeat the final build, screenshots and both reviews.

### Step 5 — Verify the final file
Require an independent verdict and citation notes per claim in `conceptual.claimChecks`, a `stepChecks` note for every step and independent calculations in `caseChecks`. Merge both passing verdicts into `<folder>/review.json` (`"reviewer": "independent"`) and pass the automated gate:
```sh
node <skill>/scripts/studio-review.mjs verify dist/<slug>.html --review <folder>/review.json --shots <folder>/shots --model <folder>/model.mjs --evidence
```

Set `evidence.domain` to the matching project benchmark when applicable. Check semantic scope, counterexamples and context for every source. Only registered people can sign reviews. Follow [reviewer enrollment](trust/README.md) before public submission. Keep unsigned lessons local and identify them as drafts.

### Step 6 — Deliver

Give the learner the exact checked HTML and identify important assumptions, unverified details and any sampling limits. Mention the Evidence button. Any change, including a voice edit, requires fresh checks and review.

### Publish to the Commons (only when the user asks: `/visualize publish <slug>`)
Shelve a finished lesson in the public library at https://aaryan1524.github.io/Visualize/. List the shelves, choose the one that fits the subject, write a one-sentence `--summary` a stranger understands at first glance, then dry-run, show the user the card, preview and card loop (`preview.mp4`, filmed when ffmpeg is installed), and publish only after they confirm. It opens a pull request from their GitHub account (needs `gh auth login`), and the Commons check runs on it.
```sh
node <skill>/scripts/publish.mjs --shelves
node <skill>/scripts/publish.mjs <slug> --wing <wing> --shelf <shelf> --title "How … works" --summary "…" --prompt "explain how … works" --dry-run
node <skill>/scripts/publish.mjs <slug> --wing <wing> --shelf <shelf> --title "…" --summary "…" --prompt "…"
```

## Studio Manuals (Read Before Your First Build)

- **`references/studio-engines.md`** — Strict 2-Engine routing table (`A` vs `C`), Color Lock, 3D CAD + Volumetric WebGL craft rules, and type-exact cheat-sheets for `engine-a.ts` (all 17 primitives including `airVolume` and `jetPlume`) and `engine-c.ts` (all 5 kinetic primitives + `removeMissing`).
- **`references/studio-director.md`** — `studioPage()` contract (`hint`, outer-margin callout `place`), storyboard schema, `simModel(params, variant, t?)`, variant-key rule, Dim & Illuminate, Progressive Reveal, `tryOut` challenges, and `window.__studio` + `diagnostics()`.
- **`references/studio-qa.md`** — End-to-end QA pipeline, `studio-review.mjs` v3.1 schema (`conceptual` / `visual` with `blockers[]` & `nits[]`, `round`, `max_rounds = 2`, SHA-256 locks), cross-harness verifier dispatch, and failure-recovery triage.

## The Strict 2-Engine Split (`src/studio/router.mjs`)

| Engine | Kit Module | Route Here For | Flagship Examples |
|---|---|---|---|
| **Engine A — 3D Physical CAD Studio** | `src/studio/engine-a.ts` (Three.js Orthographic Matte-Clay + `EdgesGeometry` + `RoomEnvironment` + Volumetric WebGL GLSL Shaders + damped `OrbitControls`) | **EVERY physical object, machine, fluid/thermal/optical device, hardware, watch, battery, atomizer, or organ** — **NO flat 2D drawings for physical objects!** (`cutawayCylinder`, `bladeRing`, `combustorRing`, `shaft`, `pipe`, `spring`, `gear`, `glassVessel`, `liquidVolume`, `pistonPlunger`, `mistCone`, `baseMount`, `flowRibbon`, `airVolume`, `jetPlume`, `boxPlate`, `gasVolume`) | `examples/turbofan-studio/` (`dist/turbofan-studio.html`), `examples/venturi-atomizer/` (`dist/venturi-atomizer.html`) |
| **Engine C — 2D Tactile Conceptual Studio** | `src/studio/engine-c.ts` (Braun/Rams tactile instruments on warm drafting paper: switchboard strips, milled sliding rails with lift-arc spring reorder & drop-off eviction, single-active-thread Bézier arcs — ZERO nested dashed SaaS boxes or badge soup!) | **EVERY conceptual / abstract topic**: algorithms, data structures, protocols, distributed systems, ML/transformers, math, finance, circuits/logic (`strip`, `track`, `arcLink`, `stageNode`, `flowPipe`, `removeMissing`, `hint: ""`, max 1 outer-margin callout with `place: "top"\|"bottom"`) | `examples/lru-studio/` (`dist/lru-studio.html`) |

## Hardcoded "Anti-Slop" Guardrails (Enforced in Code)

1. **Color Lock:** Structural geometry uses only 4 monochrome tokens (`clayLight`, `clayMid`, `clayDark`, `graphite`). Saturated color (`orange`, `cobalt`, `ember`, `teal`, `gold`) is reserved strictly for `focus[]` highlights and invisible forces (airflow, liquid, gas, mist, heat, pressure, electric current, active packets).
2. **Volumetric WebGL Over Rigid Tubes (Engine A):** Whenever visualizing physical invisible forces in Engine A, **use full WebGL procedural GLSL shaders** — `airVolume()` for wide diffused air/wind/cooling mist (optical rim-depth weighted so cutaway internals stay razor-sharp), `jetPlume()` for strong fiery exhaust/rockets/afterburners (Mach shock diamonds + turbulent shear sheath), volumetric `combustorRing()` flames, `mistCone()` for sprays, and feathered `flowRibbon({ colorStops })` only for narrow channeled conduits/throats. Never draw rigid opaque rods for air or flames, and always adapt shader luminance across Light & Dark themes (`uDarkMode`).
3. **Tactile Instruments Over Bare Flowcharts (Engine C):** Never collapse an Engine C topic into a plain `stageNode`-only box-and-arrow tree when it has sequential stages, queues, token lists, active pools, or message channels. Map pipelines/queues/tokens/registers to `strip`, active worker pools/windows/recency rails to `track`, and directional message/packet channels to `flowPipe` (using `±laneOffset` for opposite directions). Reserve `stageNode` for discrete endpoints, state-machine states, or true tree/graph vertices.
4. **Light-Faithful Dark Mode:** Warm gallery paper (`#f6f5f0`) in Light mode; obsidian studio mat (`#111317`) in Dark mode with luminous 3D matte-clay solids and crisp matte-ivory 2D ceramic tiles.
5. **Single Source of Truth (`simModel(params, variant, t?)`):** One pure function drives animation, quiet monospace telemetry, and verified `tryOut` challenges — test each declared numerical relationship independently.
6. **Hard Label Budget:** `director.mjs` caps callouts at ≤ 2 per step (use ≤ 1 outer-margin callout in Engine C) with 2D AABB repulsion and viewport clamping.
7. **Cinema-Minimal Chrome:** ≥85% unobstructed frameless canvas, Dim & Illuminate on `focus[]`, Progressive Reveal on `reveal[]`, floating subtitle bar, quiet telemetry strip, bottom pill dock (`Play`, presets, `Tune`, `Reset`), and verified "Now You Try" challenges.

---

*Maintaining legacy `v2.0` 2.5D SVG Drawing pages (`examples/escalator/`, `lock/`, `bloom/`, `automatic-watch/`, etc.)? See [`references/legacy-v2-drawing.md`](references/legacy-v2-drawing.md) — never use `v2.0` for new `/visualize` pages.*
