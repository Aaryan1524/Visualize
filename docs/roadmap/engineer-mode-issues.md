# Roadmap Issues — Engineer Mode & Production Grounding

Ready-to-file GitHub issues for elevating Visualize from an elite interactive explainer into an opt-in engineering communication and simulation workbench (keeping the default Cinema-Minimal chrome 100% untouched).

---

## Issue 1 — `feat(studio): Add opt-in Engineer Lab Mode (--depth engineer + collapsible Inspect drawer)`

**Labels:** `enhancement`

### Motivation
Visualize's default **Cinema-Minimal Chrome** (4 quiet telemetry KPIs, ≤ 2 callouts, collapsible `Tune` drawer) is ideal for learners and 60-second social videos — keeping ≥85% of the canvas unobstructed. However, working mechanical, aerospace, controls, and systems engineers inspecting a machine want deeper quantitative introspection without sacrificing the default gallery aesthetic.

### Proposed Design
Introduce an opt-in **`--depth engineer`** flag and a collapsible **`Inspect` drawer (`E` hotkey, closed by default)** inside the Unified Director Shell (`src/studio/director.mjs`):

1. **Live Telemetry Sparklines / Phase Plots:**
   - 2–3 compact Braun/Rams-styled vector traces (e.g., axial nozzle $M(x), P(x), T(x)$ profiles for propulsion; attitude $\theta(t)$, gimbal angle $\delta(t)$, and damper reaction force $F_{\text{pin}}(t)$ for GNC/controls).
   - Driven directly from `simModel` (Single Source of Truth) with zero external charting CDN dependencies.
2. **3D Free-Body Force & Torque Vector Overlay (Engine A):**
   - Toggleable vector arrows rendered cleanly on the 3D CAD assembly ($\vec{F}_{\text{thrust}}, \vec{W}, \vec{F}_{\text{wind}}, \vec{F}_{\text{pin}}, \vec{\tau}$) using locked `ACCENT_TOKENS` so engineers can see load paths and equilibrium directly on the hardware.
3. **Governing Equations, Constants & Safety Margins Card:**
   - Collapsible formula panel (leveraging bundled `katex`) displaying exact equations, physical constants ($\gamma, c^*, I_{zz}, \zeta$), and live derived safety factors (e.g., `Pin Shear SF: 1.42×`, `Wall Thermal Margin: 380 K`).
4. **Telemetry Snapshot Export:**
   - One-click **Copy JSON / Download CSV** of the current parameter sweep or time-series trace.

### Acceptance Criteria
- Default view (when `Inspect` is closed) remains 100% visually identical to v3.2 Cinema-Minimal chrome across Light and Dark themes.
- `check-studio.mjs` verifies zero layout overlap when the `Inspect` drawer is toggled open at `1440×900` and `1280×800`.
- `studio-review.mjs` Verifier 1 verifies every displayed equation and safety margin agrees with `model.mjs`.

---

## Issue 2 — `feat(engine-a): Support closed-loop RK4/PID physics & fault-injection failure modes`

**Labels:** `enhancement`

### Motivation
In `v3.2`, physical scenes like `raptor-engine` solve analytical steady-state equations (Newton-Raphson isentropic Area-Mach inversion), while dynamic multi-phase scenes like `mechazilla-catch` animate via deterministic parametric progress curves (`smoothstep` over `catchProgress 0..100%`). While great for clear storytelling, a parametric curve always succeeds — engineers cannot tune controller gains or watch genuine instability and failure modes.

### Proposed Design
Extend the `simModel` / Director contract to support an optional **deterministic real-time state-space ODE solver (`stepModel(state, params, dt)`)** alongside the existing stateless `simModel(params, variant, t)`:

1. **Fixed-Timestep RK4 Integration Loop:**
   - Support rigid-body & control-system state integration (e.g., $\ddot{x}, \ddot{y}, \ddot{\theta}$ for inverted-pendulum rocket TVC landing; $m\ddot{y} + c\dot{y} + ky = F$ for hydraulic shock-absorber arrest; PID / LQR controller laws).
   - Remain 100% deterministic (seeded disturbances, fixed substep `dt`) so `model.test.mjs` unit tests and headless Chrome QA (`check-studio.mjs`) stay reproducible.
2. **Tunable Controller Gains & Live Fault Injection:**
   - Expose engineering controls inside `Tune` / `Inspect` (e.g., $K_p, K_d$, damping ratio $\zeta$, structural load limit).
   - Add one-shot impulse triggers (e.g., **Trigger Wind Gust**, **Drop Engine**, **Inject Network Partition**) so users can stress-test closed-loop response live.
3. **Real Failure Envelopes:**
   - Allow physically accurate failure states when parameters leave the safe envelope (underdamped oscillation, tip-over / missed catch, nozzle flow-separation stall, or safety-factor breach), clearly reported in telemetry with a one-click `Reset` recovery.

### Acceptance Criteria
- Backward-compatible with all existing stateless `simModel(params, variant, t?)` scenes.
- Reference flagship upgrade (closed-loop PID/LQR Mechazilla hover controller) with unit tests verifying stability under nominal gains and predictable divergence under mistuned gains.
- Verified cleanly by `check-studio.mjs` and `studio-review.mjs` with zero NaN/Infinity divergence even during failure states.

---

## Issue 3 — `feat(studio): Add Codebase, PR diff & RFC-to-Interactive-Explainer mode for engineers`

**Labels:** `enhancement`

### Motivation
Software, infrastructure, and ML engineers spend hours writing static Mermaid/Excalidraw diagrams in RFCs, design docs, incident postmortems, and PR descriptions that quickly go stale and fail to show runtime causality. Visualize's **Engine C (2D Tactile Conceptual Studio)** is uniquely positioned to turn real production specs and codebases into interactive, voice-guided, single-file HTML explainers embeddable in Notion, Confluence, or GitHub PRs.

### Proposed Design
Add a **`--source <path>`** grounding workflow to `/visualize` (and `scripts/new-studio.mjs`) for real software artifacts:

1. **Direct Artifact Grounding (Step 1.25 for Code & Specs):**
   - Accept local files/directories as grounding inputs: source modules, Git PR diffs, RFC/ADR markdown docs, OpenAPI/gRPC schemas, Terraform plans, SQL `EXPLAIN` plans, or distributed-system state machines.
   - Extract real symbol names, state transitions, latency/throughput budgets, and failure paths directly from the source into a `VERIFIED_ARCHITECTURE` manifest.
2. **Interactive Production-System Simulation (`Engine C`):**
   - Automatically wire sliders and What-if variants to real knobs from the artifact (concurrency limits, retry backoff, cache eviction capacity, partition timeout, batch size) so teammates can explore real trade-offs and incident triggers interactively.
3. **PR / Doc Embedding Workflow:**
   - Support a `--no-voice --compact` export profile optimized for lightweight HTML/GIF/MP4 previews attached to design docs and pull requests.
   - Update `studio-review.mjs` Verifier 1 to cross-check the rendered Engine C diagram directly against the referenced source file/diff so zero hallucinated services or edges slip through.

### Acceptance Criteria
- `new-studio.mjs --source <file-or-dir>` scaffolds an Engine C studio pre-linked to the source artifact.
- End-to-end flagship example built from a real codebase module/protocol showing interactive failure-mode simulation.
- Passes `check-studio.mjs` and `studio-review.mjs` adversarial verification against the source artifact.

---

## Issue 4 — `feat(skill,router): Add composable prompt modifiers (DEEP, TECHNICAL, ENGINEER) to /visualize`

**Labels:** `enhancement`, `architecture`

### Motivation
Different users invoke `/visualize` with very different goals:
- Most users want the current **Default** experience: crisp, 6–8 steps (~2 min), intuitive language, fast generation, and unobstructed Cinema-Minimal visuals.
- Deep learners want a **2–3× longer, thorough breakdown** covering *why* mechanisms are designed the way they are, edge cases, failure modes, and strategic/system trade-offs.
- Technical specialists want **exact engineering terminology, governing equations, and primary-source vs. modeled provenance** without hand-wavy analogies.
- Practicing engineers want **multi-layered technical illustrations** (cutaway/section planes, load paths, force vectors, dimensional callouts, and orthographic views) usable directly in engineering discussions.

Making every studio long and dense by default would bloat bundle sizes, hurt pacing, and slow down casual builds. Instead, Visualize should support **opt-in, composable prompt modifiers** that preserve Default mode untouched while unlocking measurable, concrete upgrades when requested.

### Proposed Design
1. **3-Axis Orthogonal Modifier Taxonomy:**
   Extend `src/studio/router.mjs` with `parseVisualizeModifiers(prompt, overrides?)` returning a deterministic config object:
   ```ts
   {
     depth: "standard" | "deep",         // Triggered by: DEEP, "in-depth", "long-form", "extended", "2x/3x longer"
     rigor: "accessible" | "technical",  // Triggered by: TECHNICAL, "first-principles", "with equations", "exact math"
     layers: "standard" | "engineer",    // Triggered by: ENGINEER, "blueprint", "schematic", "technical layers", "CAD layers"
   }
   ```
   - **Zero lock-in / fully composable:**
     - `/visualize how Mechazilla works` → `{ depth: "standard", rigor: "accessible", layers: "standard" }` (identical to v3.2).
     - `/visualize deep how Mechazilla works` → 12–15 steps + Deep Brief drawer, still accessible prose.
     - `/visualize technical how Raptor 2 works` → Crisp 6–8 steps, exact thermodynamic equations, dimensionless numbers, and source-vs-model tags.
     - `/visualize deep technical engineer how Mechazilla catches Super Heavy` → Full 14-step multi-layer engineering studio with equations, Deep Brief, toggleable CAD layers, and live diagnostics.
2. **Hard Anti-Bloat Guardrail in `SKILL.md`:**
   - Every extra step added by `DEEP` **must animate a distinct physical regime, failure mode, or control transition** (e.g., fail-safe offshore abort corridor, dynamic pressure $q \to 0$ authority collapse, 13-engine hoverslam vs. 3-engine `T/W < 1` hover margin).
   - Non-visual narrative context (economics, industry comparisons like *"Why only SpaceX?"*, historical iteration cadence) **must never** become static frozen-camera narration steps — it belongs exclusively inside the collapsible **Deep Brief drawer** (Issue 5).
3. **CLI & Scaffold Integration:**
   - Add optional flags to `scripts/new-studio.mjs`: `--depth standard|deep`, `--rigor accessible|technical`, `--layers standard|engineer`.
   - Record resolved modifiers inside `STUDIO_CONFIG.profile` so `check-studio.mjs` and `studio-review.mjs` automatically tighten their QA checklists when `deep`, `technical`, or `engineer` is active.

### Affected Files
- `src/studio/router.mjs` & `src/studio/router.test.mjs`
- `scripts/new-studio.mjs` & `scripts/new-studio.test.mjs`
- `SKILL.md` & `references/studio-qa.md`

### Acceptance Criteria
- Default prompts (no modifiers) produce 100% identical routing, step budgets, and chrome to v3.2.
- `parseVisualizeModifiers()` has deterministic unit tests covering explicit keywords (`DEEP`, `TECHNICAL`, `ENGINEER`), natural-language phrasings, multi-modifier combinations, and false-positive avoidance (e.g., *"deep sea submarine"* or *"technical debt"* do not accidentally force unwanted modes without intent cues).
- `STUDIO_CONFIG.profile` is optional and backward-compatible with all existing studio builds.

---

## Issue 5 — `feat(director,qa): Implement DEEP & TECHNICAL studio modes (12–15 step extended tours, collapsible Deep Brief drawer & epistemic provenance)`

**Labels:** `enhancement`, `director`

### Motivation
Even when an interactive 3D/2D studio explains *what* happens cleanly in 7 steps (~2 min), curious learners and engineers often immediately ask deeper *why* questions (e.g., *"Why doesn't Super Heavy fall straight down onto the tower?"*, *"Why drop from 13 engines to 3?"*, *"What assumptions are modeled vs. verified flight telemetry?"*, *"Why has only SpaceX achieved this?"*). Right now, none of that deeper reasoning lives inside the generated HTML artifact.

### Proposed Design
1. **Optional `STUDIO_CONFIG.brief` & Collapsible `Deep Brief` Drawer (`B` hotkey, closed by default):**
   Extend `src/studio/director.mjs` and `src/studio/director.css` with a sleek, light/dark-themed slide-out panel (matching the existing `Tune` drawer tokens) triggered by a subtle dock button (`Brief` / `Notes`) **only when `STUDIO_CONFIG.brief` is provided**:
   - **Section A — Deep Why & Failure Modes (`sections[]`):** Concise structured engineering explanations tied to step numbers (clicking a step link jumps the 3D/2D studio directly to that state).
   - **Section B — Governing Equations & Units (`equations[]`):** Rendered with bundled `katex` (zero CDN), showing exact symbolic relationships (e.g., $a_{\text{net}} = T/m - g$, $v^2 - v_{\text{end}}^2 = 2a_{\text{net}}\Delta y$, $q = \frac{1}{2}\rho v^2$, $F_x \approx -T\sin\theta$) linked to the live variables in `model.mjs`.
   - **Section C — Epistemic Provenance Table (`provenance[]`):** Explicit two-column separation of **Verified Primary-Source Facts** (with citations/references) vs. **Illustrative Model Parameters** so users never mistake pedagogical inputs for flight/lab measurements.
   - **Section D — Comparative / Systems Context (`context[]`):** High-signal tables or bullets for non-visual context (e.g., the 6-barrier systems comparison explaining why only SpaceX catches orbital boosters today).
2. **`DEEP` Extended Step Budget (12–15 Visual-Physics Steps, ~4.5–6 min):**
   - Enhance `.sd-steps` stepper navigation in `director.css` / `director.mjs` with smooth horizontal auto-centering of the active pill + optional chapter grouping ticks so 12–15 steps stay effortless to scrub at `1280×800` and `1440×900`.
   - Add voice/bundle size guardrails in `scripts/studio-voice.mjs` (optimized AAC bitrate for >10 steps so a 14-step voiced HTML stays compact and fast to load).
3. **`TECHNICAL` Rigor & Verifier 1 Upgrade (`scripts/studio-review.mjs`):**
   - When `profile.rigor === "technical"`, Verifier 1 explicitly checks:
     1. Every equation in `STUDIO_CONFIG.brief.equations[]` matches the exact implementation in `model.mjs` (including signs, gravity subtraction, and units).
     2. Zero hand-wavy analogies replacing primary mechanisms when exact terminology applies.
     3. Every quantitative claim in narration and `Deep Brief` is accurately classified in `provenance[]` (primary-source vs. modeled assumption).
4. **Flagship Validation Target:**
   - Build a `DEEP + TECHNICAL` reference edition of `mechazilla-catch` (12–14 steps covering offshore fail-safe corridor, $q \to 0$ authority handoff, non-minimum-phase inverted-pendulum kick, 13-engine hoverslam vs. 3-engine hover margin, catch-ring load path, plus the complete Deep Brief drawer).

### Affected Files
- `src/studio/director.mjs`, `src/studio/director.css`, `src/studio/director.test.mjs`
- `scripts/check-studio.mjs`, `scripts/studio-review.mjs`, `scripts/studio-voice.mjs`
- `references/studio-qa.md`, `SKILL.md`

### Acceptance Criteria
- When `STUDIO_CONFIG.brief` is omitted, rendered DOM and pixel layout are 100% unchanged from v3.2.
- `check-studio.mjs` verifies opening/closing the `Deep Brief` drawer (`B` hotkey + button) produces zero console errors, zero horizontal overflow, and clean contrast in both Light and Dark themes at `1440×900` and `1280×800`.
- Stepper bar cleanly scrolls and keeps the active step centered across 15-step pages without clipping top-left title or top-right telemetry.
- `studio-review.mjs verify` validates equation-to-model agreement and provenance completeness for `TECHNICAL` builds.

---

## Issue 6 — `feat(engine-a,engine-c): Add ENGINEER Multi-Layer Technical Illustration Mode (section planes, load paths, vector fields, tolerances & blueprint export)`

**Labels:** `enhancement`, `engine-a`, `engine-c`

### Motivation
Issue 1 introduces quantitative plots and an inspection drawer; this issue specifically upgrades the **illustrations themselves** when a user invokes **`ENGINEER`** (or `"technical layers"`, `"blueprint"`, `"schematic"`). Today, Engine A renders a single clean matte-clay 3D cutaway and Engine C renders a single conceptual topology. Working engineers need to peel back subsystems independently, inspect structural load paths, visualize force/velocity vector fields, read exact dimensions/clearances, and export crisp orthographic views for design reviews and documentation.

### Proposed Design
Introduce an opt-in **`STUDIO_CONFIG.layers[]`** registry with compact toggle chips in the studio HUD (hidden unless declared):

1. **Engine A (3D Physical CAD — `src/studio/engine-a.ts`):**
   - **Named Subsystem Layer Toggles:** Toggle visibility/ghosting (`opacity` wireframe/x-ray mode) independently by engineering layer — e.g., `Outer Structure`, `Internal Tanks / Plenums`, `Actuators & Mechanisms`, `Structural Load Path`, `Fluid / Thermal Flow`.
   - **Live 3D Force, Velocity & Moment Vectors:** Declarative helper `vectorArrow({ origin, dir, magnitude, label, accent })` driven directly by `simModel` (e.g., live $\vec{F}_{\text{thrust}}, m\vec{g}, \vec{F}_{\text{rail}}, \vec{F}_{\text{drag}}, \vec{v}$ arrows updating smoothly as sliders move).
   - **Interactive Section-Plane Slicer & Exploded View Slider:** Optional clipping plane (`renderer.localClippingEnabled = true`, clean cross-section caps) + exploded-assembly factor (`0..100%`) so engineers can inspect internal bulkheads, seals, bearing interfaces, and fastener joints without leaving the browser.
   - **True Orthographic Blueprint Views & Dimensional Callouts:** One-click camera snaps (`ISO`, `FRONT`, `SIDE`, `TOP`) plus technical dimension lines (`dimensionBracket({ p0, p1, label })` showing exact SI dimensions/clearances like `Ø 9.0 m`, `120° / 60°`, `34:1 → 90:1`).
   - **Technical Sheet Export:** One-click high-DPI PNG / orthographic multi-view sheet export suitable for pasting directly into engineering RFCs, slides, or Confluence docs.
2. **Engine C (2D Tactile Conceptual — `src/studio/engine-c.ts`):**
   - **Architectural Overlay Layers:** Toggleable orthogonal layers over the Braun/Rams canvas — `Data Plane`, `Control Plane`, `Failure / Retry Paths`, `Latency & Bottleneck Heatmap`, and `State-Transition Guard Conditions`.
   - **Vector SVG Export:** One-click crisp `.svg` download of the current active layer combination directly from the Studio HUD.
3. **Strict Non-Destructive Defaults:**
   - Default (non-`ENGINEER`) scenes omit `layers` and keep the exact ultra-clean v3.2 visual aesthetic with zero extra buttons or HUD noise.

### Affected Files
- `src/studio/engine-a.ts` & `src/studio/engine-a.test.ts`
- `src/studio/engine-c.ts` & `src/studio/engine-c.test.ts`
- `src/studio/director.mjs` & `src/studio/director.css`
- `scripts/check-studio.mjs` & `scripts/studio-review.mjs`

### Acceptance Criteria
- All new helpers (`vectorArrow`, `dimensionBracket`, `setLayerVisibility`, `setSectionPlane`, `setExplodeFactor`, orthographic preset snaps) have unit tests in `engine-a.test.ts` / `engine-c.test.ts`.
- `check-studio.mjs` toggles every declared layer in `STUDIO_CONFIG.layers[]` during verification to confirm zero WebGL/SVG errors, zero NaN transforms, and crisp legibility in Light and Dark modes.
- Zero breaking changes or visual regressions across all existing v3.2 Engine A and Engine C studio pages.

---

## Quick CLI Commands (Once `gh auth login` Is Active)

```bash
# File Issues 4–6 directly to GitHub:
gh issue create --title "feat(skill,router): Add composable prompt modifiers (DEEP, TECHNICAL, ENGINEER) to /visualize" --label enhancement --body-file - <<'EOF'
See Issue 4 in docs/roadmap/engineer-mode-issues.md
EOF

gh issue create --title "feat(director,qa): Implement DEEP & TECHNICAL studio modes (12-15 steps, Deep Brief drawer & epistemic provenance)" --label enhancement --body-file - <<'EOF'
See Issue 5 in docs/roadmap/engineer-mode-issues.md
EOF

gh issue create --title "feat(engine-a,engine-c): Add ENGINEER Multi-Layer Technical Illustration Mode (section planes, load paths, vector fields & blueprint export)" --label enhancement --body-file - <<'EOF'
See Issue 6 in docs/roadmap/engineer-mode-issues.md
EOF
```
