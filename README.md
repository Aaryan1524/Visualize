<h1 align="center">Visualize</h1>

<p align="center">
  <b>Turn a one-line prompt into an interactive, voice-guided 3D cutaway or tactile explainer with inspectable evidence.</b><br>
  Volumetric WebGL 3D CAD for physical machines &amp; devices · Braun/Rams tactile instruments for algorithms &amp; systems.<br>
  Explore a running model, inspect its assumptions and follow its references.
</p>

<p align="center">
  <a href="#install"><img src="https://img.shields.io/badge/Claude_Code-skill-1b1b19?style=flat-square&logo=claude&logoColor=white" alt="Claude Code skill"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Codex-skill-1b1b19?style=flat-square" alt="Codex skill"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Antigravity-skill-1b1b19?style=flat-square" alt="Antigravity skill"></a>
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent_Skills-open_standard-1b1b19?style=flat-square" alt="Agent Skills open standard"></a>
  <a href="#requirements"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-1b1b19?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node 24 or later"></a>
  <a href="SKILL.md"><img src="https://img.shields.io/badge/version-3.2.0-c85a17?style=flat-square" alt="Version 3.2.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1b1b19?style=flat-square" alt="MIT license"></a>
  <a href="https://github.com/Aaryan1524/Visualize/actions/workflows/ci.yml"><img src="https://github.com/Aaryan1524/Visualize/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="#30-second-quick-start">Quick start</a> ·
  <a href="#showcase">Showcase</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#where-the-claims-come-from">Verification</a> ·
  <a href="#install">Install</a> ·
  <a href="#prompts-to-try">Prompts</a> ·
  <a href="#requirements">Requirements</a>
</p>

<p align="center">
  <a href="https://github.com/Aaryan1524/Visualize/releases/download/v3.1.0/turbofan-studio-demo.mp4"><img src=".github/assets/turbofan-studio.gif" width="820" alt="High-Bypass Turbofan Jet Engine complete 7-step 3D cutaway demo: spinning matte-clay blades, diffused volumetric blue bypass air, flickering annular combustor flames, blazing red-orange exhaust, Airliner 8:1 to Fighter 1:1 morph, and Dark Obsidian studio mode."></a>
</p>

<p align="center"><sub><b>High-Bypass Turbofan Jet Engine — Complete End-to-End 7-Step Demo</b> — built from <code>/visualize explain how a jet engine works</code>.<br>Orthographic matte-clay 3D CAD, procedural GLSL volumetric airflow &amp; jet exhaust, Dim &amp; Illuminate camera tour, Airliner (8:1) ↔ Fighter (1:1) morph, and Light/Dark modes.<br><a href="https://github.com/Aaryan1524/Visualize/releases/download/v3.1.0/turbofan-studio-demo.mp4"><b>▶ Watch the complete end-to-end HD demo (MP4, 1280×800)</b></a> · <a href="https://github.com/Aaryan1524/Visualize/releases/download/v3.1.0/turbofan-studio-tour.mp4"><b>▶ Narrated voice tour (MP4, with sound)</b></a></sub></p>

---

## Showcase

One preview per lesson. Select a linked figure to open its interactive lesson.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/raptor-engine.html"><img src="gallery/previews/raptor-engine.webp" width="380" alt="Cutaway of the rocket combustion chamber and propellant plumbing."></a><br>
      <b>Raptor Rocket Engine</b>
    </td>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/turbofan-studio.html"><img src="gallery/previews/turbofan-studio.webp" width="380" alt="Airflow through the fan, bypass duct, and engine core."></a><br>
      <b>High-Bypass Turbofan</b>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/showcase-helion-polaris.jpg" width="380" alt="Cutaway of the pulsed-fusion chamber and magnets."><br>
      <b>Helion Polaris Pulsed Fusion</b>
    </td>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/v6-engine.html"><img src="gallery/previews/v6-engine.webp" width="380" alt="Six cylinders driving a shared crankshaft."></a><br>
      <b>V6 Internal Combustion Engine</b>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/asml-euv.html"><img src="gallery/previews/asml-euv.webp" width="380" alt="The light path through an EUV lithography machine."></a><br>
      <b>ASML EUV Lithography</b>
    </td>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/mechazilla-catch.html"><img src="gallery/previews/mechazilla-catch.webp" width="380" alt="A launch tower catching a returning booster."></a><br>
      <b>Mechazilla Booster Catch</b>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/showcase-neuralink-n1.jpg" width="380" alt="The implant and electrode threads beneath the skull."><br>
      <b>Neuralink N1</b>
    </td>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/nvidia-rubin-nvl72.html"><img src="gallery/previews/nvidia-rubin-nvl72.webp" width="380" alt="Inside a rack-scale computing system."></a><br>
      <b>NVIDIA Vera Rubin NVL72</b>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/morphing-evtol.html"><img src="gallery/previews/morphing-evtol.webp" width="380" alt="The aircraft and its movable flight surfaces."></a><br>
      <b>Morphing eVTOL</b>
    </td>
    <td width="50%" valign="top">
      <a href="https://aaryan1524.github.io/Visualize/lessons/tesla-roadster-thrusters.html"><img src="gallery/previews/tesla-roadster-thrusters.webp" width="380" alt="An illustrative thruster layout on a Roadster."></a><br>
      <b>Tesla Roadster Thruster Concept</b>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/showcase-concert-grand-piano.jpg" width="380" alt="The piano and the mechanism that strikes its strings."><br>
      <b>Concert Grand Piano</b>
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/showcase-mitochondria-atp.jpg" width="380" alt="ATP synthase embedded in the inner mitochondrial membrane."><br>
      <b>How Mitochondria Make ATP</b>
    </td>
  </tr>
</table>

---

## 30-second quick start

Works out of the box in **Claude Code**, **Codex**, and **Antigravity** (and any [Agent Skills](https://agentskills.io)-compatible agent).

**1. Clone into your agent's skills folder & install once:**

```sh
# Claude Code
git clone https://github.com/Aaryan1524/Visualize.git ~/.claude/skills/visualize && cd ~/.claude/skills/visualize && npm install

# Codex
git clone https://github.com/Aaryan1524/Visualize.git ~/.agents/skills/visualize && cd ~/.agents/skills/visualize && npm install

# Antigravity (CLI)
git clone https://github.com/Aaryan1524/Visualize.git ~/.gemini/config/skills/visualize && cd ~/.gemini/config/skills/visualize && npm install
```

**2. Open a new session and ask for any machine, phenomenon, algorithm, or system:**

```text
/visualize explain how a V6 engine works
```

*(In Codex, type `$visualize ...`.)*

You get **one standalone offline HTML file** — interactive 3D orbit or tactile 2D instrument, light & dark themes, live monospace telemetry, offline Kokoro voiceover, What-If variants, Tune sliders, and a model-verified **Now You Try** challenge.

---

## Architecture

Visualize routes every prompt automatically (`src/studio/router.mjs`) to one of two deterministic, color-locked rendering engines wrapped in a single **Unified Frameless Director Shell** (`src/studio/director.mjs`):

| Engine | Visual Idiom | Used For | Key Primitives |
|---|---|---|---|
| **Engine A — 3D Physical CAD Studio** (`src/studio/engine-a.ts`) | Three.js Orthographic Matte-Clay + `EdgesGeometry` + `RoomEnvironment` + procedural GLSL volumetric shaders + damped `OrbitControls` | **Every physical object, machine, fluid/thermal/optical device, hardware, or organ** | `cutawayCylinder`, `bladeRing`, `combustorRing`, `shaft`, `pipe`, `spring`, `gear`, `glassVessel`, `liquidVolume`, `gasVolume`, `pistonPlunger`, `mistCone`, `airVolume`, `jetPlume`, `flowRibbon`, `boxPlate`, `baseMount` |
| **Engine C — 2D Tactile Conceptual Studio** (`src/studio/engine-c.ts`) | Braun/Rams tactile instruments on warm drafting paper (`#f6f5f0`) / obsidian dark (`#111317`) | **Algorithms, data structures, protocols, distributed systems, ML/transformers, math, finance, circuits** | `strip` (switchboard stages/keys), `track` (milled rail with lift-arc spring reorder & eviction), `flowPipe` (packet lanes), `arcLink` (single-active-thread Bézier), `stageNode` |

### Built-in Guardrails
- **Color Lock:** Structural hardware uses strictly 4 monochrome tokens (`clayLight`, `clayMid`, `clayDark`, `graphite`). Saturated accents (`orange`, `cobalt`, `ember`, `teal`, `gold`) are reserved for active `focus[]` highlights and invisible forces (airflow, flames, pressure, liquids, active packets).
- **Volumetric WebGL Over Rigid Tubes:** Invisible physical forces use real procedural GLSL shaders (`airVolume` fBM mist, `jetPlume` Mach-diamond exhaust, volumetric `combustorRing` flames) with automatic Light/Dark `uDarkMode` adaptation.
- **Single Source of Truth (`simModel`):** One pure function drives 3D/2D animation, quiet top-right telemetry, and live `Now You Try` challenge verification — with independent checks on declared results.
- **Cinema-Minimal Chrome:** ≥85% unobstructed canvas, Dim & Illuminate, Progressive Reveal, hard callout budget (≤2 per step, collision-resolved), floating subtitle bar, and compact bottom pill dock.

---

## Where the claims come from

Open **Evidence** to see the current step’s sources, assumptions and model limits. The lesson works offline. External references open only when you choose them. Older lessons may lack this panel.

New Studio builds carry [structured evidence](references/evidence.md). The checker tests declared model relationships, tries challenge answers across the controls and compares narration with the embedded transcript. New Commons submissions require [two registered reviewer signatures](trust/README.md) on the final review. Each generation should include its own [model, token, time and cost receipt](references/usage.md). The local verifier matches cited excerpts against saved source text and checks for overdue references. Reviewers must reopen the originals to judge meaning and context. A matching review records which file was checked. It cannot guarantee accuracy or certify an expert opinion.

Try the two examples locally after setup.

```sh
node examples/lru-studio/build.mjs
node scripts/check-studio.mjs dist/lru-studio.html --evidence --gpu
node examples/turbofan-studio/build.mjs
node scripts/check-studio.mjs dist/turbofan-studio.html --evidence --gpu
```

Open either generated HTML file and explore Tune and Evidence. Omit `--gpu` for the default software renderer. See the [reliability checklist](docs/RELIABILITY.md) for outstanding work.

---

## Install

Visualize follows the open [Agent Skills](https://agentskills.io) standard — this repository *is* the skill folder.

| Agent | Install command | Invoke with |
|---|---|---|
| **Claude Code** | `git clone https://github.com/Aaryan1524/Visualize.git ~/.claude/skills/visualize` | `/visualize …` |
| **Codex** | `git clone https://github.com/Aaryan1524/Visualize.git ~/.agents/skills/visualize` | `$visualize …` |
| **Antigravity (CLI)** | `git clone https://github.com/Aaryan1524/Visualize.git ~/.gemini/config/skills/visualize` | `/visualize …` |
| **Antigravity (App)** | `git clone https://github.com/Aaryan1524/Visualize.git ~/.gemini/antigravity/skills/visualize` | `/visualize …` |
| **Single project** | Clone into `.claude/skills/visualize` or `.agents/skills/visualize` inside your repo | as above |

Install dependencies once inside the cloned folder:

```sh
cd <your-visualize-folder> && npm install
```

Start a new agent session and you're ready. Update anytime with `git pull`.

<details>
<summary><b>Troubleshooting: Codex sandbox &amp; Antigravity headless permissions</b></summary>

<br>

- **Codex:** Headless Chrome checks (`check-studio.mjs`) may be blocked by Codex's sandbox — the HTML still builds cleanly. Approve running `check-studio.mjs` outside the sandbox when prompted, or run `node ~/.agents/skills/visualize/scripts/check-studio.mjs dist/<slug>.html --shots <dir>` in your terminal.
- **Antigravity (`agy -p`):** Add allow rules for `~/.gemini/config/skills/visualize` and `node ~/.gemini/config/skills/visualize/scripts/` under `permissions.allow` in `settings.json` to run unattended without prompts.

</details>

---

## Prompts to try

```text
# Engine A — 3D Physical CAD & Volumetric WebGL
/visualize explain how a jet engine works
/visualize explain how a V6 internal combustion engine works
/visualize explain how a perfume atomizer sprays mist
/visualize explain how a lithium-ion battery charges and discharges
/visualize explain how a mechanical watch escapement keeps time

# Engine C — 2D Tactile Conceptual Instruments
/visualize explain how multi-agent orchestration works
/visualize explain how an LRU cache achieves O(1) lookup and eviction
/visualize explain how a TCP 3-way handshake and fast retransmit work
/visualize explain how transformer self-attention routes context across tokens
```

---

## Repository layout

<details>
<summary><b>Project structure &amp; developer commands</b></summary>

<br>

```text
visualize/
├── SKILL.md                     Studio v3.1 pipeline, 2-Engine split & guardrails
├── src/studio/
│   ├── engine-a.ts              Engine A: Three.js Orthographic Matte-Clay 3D CAD + Volumetric WebGL shaders
│   ├── engine-c.ts              Engine C: 2D Tactile Conceptual Studio (strip, track, flowPipe, arcLink, stageNode)
│   ├── director.mjs             Unified Frameless Director Shell (telemetry, focus/reveal, callouts, challenges)
│   ├── studio-page.mjs          Standalone offline HTML bundler
│   └── router.mjs               Deterministic 2-Engine topic router
├── scripts/
│   ├── new-studio.mjs           Route & scaffold a new Engine A or Engine C studio project
│   ├── check-studio.mjs         Headless Chrome runtime, telemetry, callout & visual screenshot gate
│   ├── studio-review.mjs        Dual fresh-context verifier brief generator & SHA-256 verification gate
│   └── studio-voice.mjs         Offline Kokoro TTS narration with technical-token normalization
├── references/
│   ├── studio-engines.md        Type-exact Engine A (17 primitives) & Engine C (5 primitives) cheat-sheets
│   ├── studio-director.md       Storyboard schema, simModel contract, challenges & diagnostics
│   └── studio-qa.md             QA pipeline, verifier schema & recovery triage
└── examples/
    ├── turbofan-studio/         Flagship Engine A: High-bypass turbofan with airVolume + jetPlume
    ├── venturi-atomizer/        Flagship Engine A: Cutaway glass Bernoulli atomizer with mistCone
    └── lru-studio/              Flagship Engine C: Tactile O(1) LRU cache with lift-arc spring rail
```

```sh
npm test                                                  # Full unit & integration test suite (690+ tests)
npm run typecheck                                         # Strict TypeScript check
node examples/turbofan-studio/build.mjs                   # Build dist/turbofan-studio.html
node scripts/check-studio.mjs dist/turbofan-studio.html --shots /tmp/shots --fast
```

</details>

---

## Requirements

| Requirement | Needed for | Notes |
|---|---|---|
| **[Claude Code](https://code.claude.com/docs/en/overview)**, **[Codex](https://developers.openai.com/codex/skills)**, or **[Antigravity](https://antigravity.google)** | Running the skill | Follows the open Agent Skills format; tested across all three. |
| **Node.js 24+** | Builds & checks | Runs TypeScript directly via native type stripping. |
| **Chrome or Chromium** | Visual & runtime QA | Auto-detected on macOS, Linux, and Windows (`CHROME_PATH` override supported). |
| **~90 MB (once)** | Offline voiceover | Kokoro TTS downloads once on first narration run, then runs 100% offline. |

## Limits

- **Desktop first.** Standalone pages open on mobile, though the interactive 3D orbit + dock layout is tuned primarily for desktop viewports (`1280×800`+).
- **Thorough by design.** Building a verified simulation model, 3D CAD or tactile 2D scene, headless Chrome QA, dual fresh-context reviews, and offline voiceover takes a real multi-step run — not an instant one-shot SVG dump.

## Contributing

Contributions are welcome! Check the [open issues](https://github.com/Aaryan1524/Visualize/issues) for roadmap items (Engine A reciprocating primitives, Engine C lifelines/brackets, narration-vs-model numeric audit), or see [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Aaryan
