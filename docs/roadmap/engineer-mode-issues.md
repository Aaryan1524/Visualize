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
