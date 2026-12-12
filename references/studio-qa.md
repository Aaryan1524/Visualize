# Studio QA — Builder + 2 Parallel Fresh-Context Final Verifiers Pipeline

Every Studio page follows one deterministic, end-to-end verified pipeline from a 1-line user prompt to a ship-ready, narrated standalone HTML page.

---

## Why This Orchestration Architecture?

1. **1 Focused Builder (Never Split a Compact Scene):** One Builder writes `model.mjs`, `model.test.mjs`, `scene.mjs`, and `build.mjs`. Splitting a ~250-line visual scene across multiple builders causes part-ID mismatches, anchor drift, and `simModel` vs storyboard inconsistencies.
2. **1 Automated Headless Chrome Gate (`check-studio.mjs --shots`):** Proves offline loading, zero runtime/WebGL errors, valid telemetry, callout budget/bounds, UI clearance via `window.__studio.diagnostics()`, variant separation, theme switching, and captures 4 deterministic PNGs (`step0-light.png`, `step0-dark.png`, `mid-focus.png`, `final-step.png`).
3. **2 Parallel Read-Only Fresh-Context Final Verifiers (`studio-review.mjs`):** The Builder's own eyes are anchored on its own intent. Spawning two **disjoint, fresh-context, read-only** verifiers in parallel catches both subtle domain/physics bugs AND visual framing/aesthetic flaws on the final lesson, including its transcript.

---

## Stage 1 — Plan, Route & Read Flagship (~30s)

Scaffold the project directory and auto-route to **Engine A** (3D Physical CAD Studio — every physical object, machine, fluid/thermal/optical device, hardware, watch, battery, atomizer, or organ) or **Engine C** (2D Tactile Conceptual Studio — algorithms, data structures, protocols, distributed systems, ML/transformers, math, finance, circuits/logic):

```bash
node scripts/new-studio.mjs <slug> --topic "<user prompt>" --dir examples/<slug> [--engine A|C]
```

*(Pass `--engine A|C` if the topic is ambiguous or `routeTopic` reports low confidence.)*

**Mandatory Step 1.25 (Real-World Reference Grounding):** For any named real-world physical machine, vehicle, hardware device, or biological organ, verify its real component placement/asymmetry, physical flow or load path, and 3–5 canonical operating numbers (via web search or official engineering references) BEFORE writing `model.mjs` or `scene.mjs`, and record a concise `VERIFIED_ARCHITECTURE` block at the top of `scene.mjs`. Never guess a symmetric textbook schematic from memory.

**Mandatory Step 1.5:** Before writing `scene.mjs`, read the closest flagship scene (`examples/turbofan-studio/scene.mjs`, `examples/venturi-atomizer/scene.mjs`, or `examples/lru-studio/scene.mjs`) to match geometry, camera framing, anchor placement, and `removeMissing` hygiene.

Before writing code, lock a crisp 10-line plan:
- **Core mechanism**: What 1 visual insight makes the concept click?
- **Variants (1–2)**: e.g. `Airliner (8:1)` vs `Fighter (1:1)`, or `Balanced (Cap 4)` vs `Tight Memory (Cap 3)`.
- **Controls (2–3)**: Continuous sliders that visibly morph 3D CAD geometry/flows or 2D tactile instrument state.
- **Telemetry (3–4)**: Quiet monospace KPIs computed directly by `simModel`.
- **Storyboard (5–7 steps)**: Overview → Component breakdown (`focus` + progressive `reveal`) → Invisible forces / causal loop → Final comparison with 1–2 verified `tryOut` micro-challenges.

---

## Stage 2 — Single Focused Builder: Model + Scene + Build (~1–2 min)

1. **Pure Math Model (`<dir>/model.mjs` + `<dir>/model.test.mjs`)**
   - Implement `export function simModel(params, variant, t = 0)` (optional `t` in seconds for cyclic machines) returning every number needed by animation, telemetry, and `tryOut` checks.
   - Run unit tests immediately to lock real-world directionality, monotonicity, conservation, range bounds, and zero `NaN`:
     ```bash
     node --test <dir>/model.test.mjs
     ```
2. **Compact Engine Scene (`<dir>/scene.mjs`, target 60–140 lines)**
   - Assemble strictly from **Engine A** (`src/studio/engine-a.ts`) or **Engine C** (`src/studio/engine-c.ts`) primitives ([studio-engines.md](studio-engines.md)).
   - Respect the **Color Lock** (4 monochrome tones for structure; saturated accents ONLY for `focus[]` and invisible flows/liquid/gas/mist/packets).
   - Register every named part with a well-placed surface/centerline anchor (`stage.registerPart(id, obj, { anchor, accent })`), mechanically connect every 3D sub-assembly, and call `stage.removeMissing(activeIds)` in dynamic Engine C scenes.
   - Drive every visual motion/morph directly from `sim` inside `update(dt, sim, params, step)`.
   - Export `globalThis.STUDIO_SCENE = { mount }`.
3. **Storyboard & Builder (`<dir>/build.mjs`)**
   - Bundle `scene.mjs` via `esbuild.buildSync({ bundle: true, write: false, format: "iife", platform: "browser", target: ["es2022"], minify: true })`.
   - Call `studioPage({...})` ([studio-director.md](studio-director.md)):
     - Set `hint: "Drag to orbit · Scroll to zoom"` (default) for **Engine A**; pass `hint: ""` for **Engine C**.
     - **Never override variant-controlled keys inside `step.sim`**!
     - Use ≤ 2 callouts per step in Engine A; use **≤ 1 outer-margin callout** (`place: "top"` or `"bottom"`) in Engine C.
     - Keep `voice` conditional on `existsSync(join(HERE, "voice.json"))` and support a silent build with `--no-voice`.

---

## Stage 3 — Build the final file, run Chrome and capture screenshots

Use the [evidence contract](evidence.md). Start with a silent preview. Omit the voice generation and second build for a silent delivery. Use the actual output path printed by the scaffold. The final command checks the exact file for review.

```bash
node <dir>/build.mjs --no-voice
node scripts/evidence-sources.mjs dist/<slug>.html --sources <dir>/.sources
node scripts/check-studio.mjs dist/<slug>.html --fast --evidence
node scripts/studio-voice.mjs --from-html dist/<slug>.html --out <dir>/voice.json
node <dir>/build.mjs
node scripts/check-studio.mjs dist/<slug>.html --evidence --shots <dir>/shots
```

Use `--gpu` for Chrome's native rendering path where supported. CI defaults to SwiftShader. The full run checks evidence scopes, declared model relationships, the transcript and challenge answers. A fast run cannot qualify for review.

`check-studio.mjs` verifies automatically across `1440×900` and `1280×800`:
- Standalone HTML loads offline with **zero** console errors, page errors, unhandled rejections, or WebGL context failures.
- `#studio-canvas` renders real non-blank visual content (`>400×300`).
- `window.__studio` + `window.__studio.diagnostics()` sweeps every step, variant, and Light/Dark theme cleanly.
- Every telemetry KPI, subtitle, and challenge renders concrete values (no `NaN`, `undefined`, or `Infinity`).
- Every step obeys the **hard ≤ 2 callouts budget** with zero bounding-box overlap and full viewport containment.
- Captures 4 deterministic inspection PNGs into `<dir>/shots/`:
  - `step0-light.png`
  - `step0-dark.png`
  - `mid-focus.png`
  - `final-step.png`

---

## Stage 4 — MANDATORY 2 Parallel Fresh-Context Final Verifiers (Zero Self-Review)

> **HARD RULE:** The Builder MUST NEVER self-review. After Stage 3 exits `0`, generate the verifier briefs and dispatch **both** fresh-context, read-only verifiers **in parallel** using the final file.

### 4.1 Generate the Verifier Briefs (and Exact SHA-256 Hashes)

```bash
node scripts/studio-review.mjs brief dist/<slug>.html --shots <dir>/shots --model <dir>/model.mjs --out <dir>/review.json
```

This prints the exact `htmlSha256`, `modelSha256`, and `shotSha256s` along with two ready-to-send prompts for the independent verifiers.

### 4.2 Dispatch Both Fresh Verifiers in Parallel (Cross-Harness)

Spawn **two disjoint read-only agents with zero prior build context** at the same time — **preferring a separate model family or stronger `pro` reasoning tier** to avoid correlated single-model blind spots:
- **Claude Code:** call the `Agent` tool twice in parallel (read-only; use a distinct/stronger model if available).
- **Codex:** call `spawn_agent` twice in parallel **with `fork_turns="none"`** (strict context isolation so neither verifier inherits build turns; or two fresh read-only `codex exec` runs on a distinct model).
- **Antigravity:** call `invoke_subagent` twice in parallel using the read-only `research` subagent with `Model: "pro"`.
- **No subagent tool available:** stop and hand the printed briefs + screenshot paths to the user — **never self-review**.

| Verifier | Inputs (Read-Only) | Scope & Pass Criteria |
| :--- | :--- | :--- |
| **Verifier 1 — End-to-End Concept & Physics Auditor (Facts-First Adversarial)** | `<dir>/model.mjs` + `STUDIO_CONFIG` extracted from `dist/<slug>.html` **+ `step0-light.png` & `mid-focus.png`** | 0. **Facts-First Protocol:** state 3–5 non-negotiable real-world facts (`verifiedFacts[]`) *before* grading, then actively try to falsify the build against them.<br>1. Real-world physics / algorithmic accuracy (correct laws, conservation, order of magnitude, no inverted causes).<br>2. **Visual–Physical Layout Fidelity (closes the Geometry–Physics Crack):** inspect `step0-light.png` & `mid-focus.png` to confirm real hardware/anatomy placement (not an invented or over-symmetrized diagram).<br>3. `simModel` directionality (sliders & variants move every output in the true direction; no variant keys overwritten by `step.sim`).<br>4. Narration ↔ telemetry ↔ `tryOut` challenge alignment & end-to-end learner sense. |
| **Verifier 2 — Visual Design Director (Adversarial, PNGs Only)** | **ONLY** the 4 fresh PNGs with vision (`step0-light.png`, `step0-dark.png`, `mid-focus.png`, `final-step.png`) | 1. **3D CAD / 2D Tactile silhouette, proportions & framing**: physically plausible 3D CAD cutaway (Engine A) or calm Braun/Rams tactile instrument (Engine C); zero dead space or edge cropping.<br>2. **Zero floating, clipped, or implausible joints**: all shafts, blades, pipes, actuators, vessels, plungers, or tiles connect physically and stay clear of top bar, subtitle pill, bottom dock, and `Now you try` card.<br>3. **Zero overlapping labels / threads**: ≤ 2 callouts (≤ 1 outer-margin in Engine C), crisp leaders landing on named features, zero crossed active threads or badge soup.<br>4. **Crisp Light & Light-Faithful Dark contrast**: warm gallery paper (`#f6f5f0`) and obsidian (`#111317`) both show bright, legible solids/matte-ivory tiles, vivid saturated invisible forces (`ACCENT_TOKENS`), and clear Dim & Illuminate focus. |

### 4.3 Mandatory Fix Loop (`max_rounds = 2`)

Verifiers classify issues into **`blockers[]`** (must fix before shipping) and **`nits[]`** (non-blocking polish notes logged for reference):
- If **EITHER** verifier returns `status: "fail"` or reports any item in `blockers[]`:
  1. Builder fixes every reported conceptual, physics, framing, or visual blocker.
  2. Repeat Stage 3, regenerating audio whenever the script changes. For unchanged narration recheck the final build with the following commands.
     ```bash
     node --test <dir>/model.test.mjs && node <dir>/build.mjs && node scripts/check-studio.mjs dist/<slug>.html --evidence --shots <dir>/shots
     ```
  3. Increment `round`, generate new briefs and obtain two fresh reviews. After round two stop automatic repair attempts and report outstanding blockers. Leave the page unreviewed and unpublished. A later targeted repair can exceed round two with a warning. Open blockers always fail.
- Record cosmetic nits without additional rounds. A misleading diagram, incorrect condition, stale source or unsupported factual claim is a blocker.

### 4.4 Record the review

Use the exact schema printed by `brief`. The conceptual reviewer must record a meaningful `claimChecks` entry for every claim ID, including the evidence checked, assumptions and result. Also require per-citation notes, stepChecks and independently recomputed caseChecks. Never pre-fill passing verdicts. Without independent reviewers, supply a clearly labeled local draft with the briefs and screenshots.

## Stage 5 — Verify the final artifact

```bash
node scripts/studio-review.mjs verify dist/<slug>.html --review <dir>/review.json --shots <dir>/shots --model <dir>/model.mjs --evidence
```

Ensure model tests passed. The gate checks both verdicts and compares the model, final HTML, Chrome stamp and screenshots. Share this exact file. Any meaningful edit requires a new check and review.

---

## Fast Failure-Recovery Triage

| Symptom | Likely Root Cause | One-Step Fix |
| :--- | :--- | :--- |
| Subject overlaps bottom subtitle / dock | Camera target too high or `zoom` too tight | Shift camera `target[1]` slightly negative (Engine A) or adjust stage `y` / `zoom` (Engine C) and lower `zoom` by `0.1`. |
| Callout chip crosses diagram or collides | Default auto-side placed chip across threads/parts | Set explicit `place: "top" \| "bottom" \| "left" \| "right"` on the callout and move `anchor` to the part's surface/centerline (Engine C: keep max 1 outer-margin callout per step). |
| 3D orbit hint appears on a 2D Engine C diagram | `hint` omitted in `studioPage()` | Pass `hint: ""` in `studioPage({...})` for every Engine C build. |
| Stale threads or nodes linger after switching steps in Engine C | Missing pruning call in `update()` | Track `activeIds` each frame and call `stage.removeMissing(activeIds)` before `stage.render(dt)`. |
| Switching variants resets back when stepping | Variant-controlled key placed inside `step.sim` | Remove variant-controlled keys from `step.sim`; keep them exclusively in `variants[].defaults`. |
| Part stays bright when unfocused (or vanishes) | Custom material bypassed `createClayMaterial` or part missing from `step.reveal` | Build meshes via Engine A primitives / `createClayMaterial`, and include the ID in `step.reveal` (or use `reveal: null`). |
| Telemetry shows blank / `NaN` / `? %` | `simModel` returned missing key or `formatSrc` threw | Verify `simModel` return keys in `model.test.mjs` and test `formatSrc` against every variant's defaults. |
| `tryOut` never verifies | Target threshold unreachable by `controls` min/max or `variants` | Check `controls` bounds + `variants[].defaults` against `tryOut.checkSrc` and adjust thresholds. |
| `studio-review.mjs verify` rejects `review.json` | `htmlSha256`/`modelSha256`/`shotSha256s` stale after edits, `"reviewer"` != `"independent"`, `conceptual` key misspelled, or open `blockers[]` | Rebuild, re-shoot, re-run the fresh verifier on the new HTML/shots, and update `review.json` with fresh hashes and `blockers: []`. |
