<h1 align="center">Visualize</h1>

<p align="center">
  <b>Explore a 3D cutaway or tactile diagram, then follow a guided explanation in the same offline file.</b><br>
  Volumetric WebGL 3D CAD for physical machines &amp; devices · Braun/Rams tactile instruments for algorithms &amp; systems.<br>
  Explore a running model, inspect its assumptions and follow its references.
</p>

<p align="center">
  <a href="#install"><img src="https://img.shields.io/badge/Claude_Code-skill-1b1b19?style=flat-square&logo=claude&logoColor=white" alt="Claude Code skill"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Codex-skill-1b1b19?style=flat-square" alt="Codex skill"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Antigravity-skill-1b1b19?style=flat-square" alt="Antigravity skill"></a>
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent_Skills-open_standard-1b1b19?style=flat-square" alt="Agent Skills open standard"></a>
  <a href="#requirements"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-1b1b19?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node 24 or later"></a>
  <a href="SKILL.md"><img src="https://img.shields.io/badge/version-5.0.0-c85a17?style=flat-square" alt="Version 5.0.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1b1b19?style=flat-square" alt="MIT license"></a>
  <a href="https://github.com/Aaryan1524/Visualize/actions/workflows/ci.yml"><img src="https://github.com/Aaryan1524/Visualize/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#showcase">Showcase</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#where-the-claims-come-from">Verification</a> ·
  <a href="#repository-layout">Repository layout</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="#install">Install</a> ·
  <a href="#prompts-to-try">Prompts</a> ·
  <a href="#requirements">Requirements</a>
</p>

<p align="center">
  <a href="https://github.com/Aaryan1524/Visualize/releases/download/v3.1.0/turbofan-studio-demo.mp4"><img src="https://raw.githubusercontent.com/Aaryan1524/Visualize/18fae2a1cd22dfe85163c2922f6bad6715d408d9/.github/assets/turbofan-studio.gif" width="820" alt="High-Bypass Turbofan Jet Engine complete 7-step 3D cutaway demo: spinning matte-clay blades, diffused volumetric blue bypass air, flickering annular combustor flames, blazing red-orange exhaust, Airliner 8:1 to Fighter 1:1 morph, and Dark Obsidian studio mode."></a>
</p>

<p align="center"><sub><b>High-Bypass Turbofan Jet Engine — Complete End-to-End 7-Step Demo</b> — built from <code>/visualize explain how a jet engine works</code>.<br>Orthographic matte-clay 3D CAD, procedural GLSL volumetric airflow &amp; jet exhaust, Dim &amp; Illuminate camera tour, Airliner (8:1) ↔ Fighter (1:1) morph, and Light/Dark modes.<br><a href="https://github.com/Aaryan1524/Visualize/releases/download/v3.1.0/turbofan-studio-demo.mp4"><b>▶ Watch the complete end-to-end HD demo (MP4, 1280×800)</b></a> · <a href="https://github.com/Aaryan1524/Visualize/releases/download/v3.1.0/turbofan-studio-tour.mp4"><b>▶ Narrated voice tour (MP4, with sound)</b></a></sub></p>

---

## Showcase

Select a linked preview to open a lesson, or [browse the interactive gallery](https://aaryan1524.github.io/Visualize/).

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
      <img src="https://raw.githubusercontent.com/Aaryan1524/Visualize/18fae2a1cd22dfe85163c2922f6bad6715d408d9/.github/assets/showcase-helion-polaris.jpg" width="380" alt="Cutaway of the pulsed-fusion chamber and magnets."><br>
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
      <img src="https://raw.githubusercontent.com/Aaryan1524/Visualize/18fae2a1cd22dfe85163c2922f6bad6715d408d9/.github/assets/showcase-neuralink-n1.jpg" width="380" alt="The implant and electrode threads beneath the skull."><br>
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
      <img src="https://raw.githubusercontent.com/Aaryan1524/Visualize/18fae2a1cd22dfe85163c2922f6bad6715d408d9/.github/assets/showcase-concert-grand-piano.jpg" width="380" alt="The piano and the mechanism that strikes its strings."><br>
      <b>Concert Grand Piano</b>
    </td>
    <td width="50%" valign="top">
      <img src="https://raw.githubusercontent.com/Aaryan1524/Visualize/18fae2a1cd22dfe85163c2922f6bad6715d408d9/.github/assets/showcase-mitochondria-atp.jpg" width="380" alt="ATP synthase embedded in the inner mitochondrial membrane."><br>
      <b>How Mitochondria Make ATP</b>
    </td>
  </tr>
</table>

---

<a id="30-second-quick-start"></a>

## Quick start

Use **Node.js 24+** and a compatible coding agent. For browser checks, install Chrome or Chromium. If you want to work on Visualize itself, see [Contributing](#contributing).

**1. Install it once.** Run this in a terminal:

```sh
npx skills add Aaryan1524/Visualize -g -y
```

Or tell Claude Code, Codex or Antigravity:

> Install the Visualize skill from https://github.com/Aaryan1524/Visualize

**2. Start a new session and ask for an explanation.** The first lesson takes a moment longer while Visualize sets itself up.

Try “Show me how changing the bypass ratio affects a jet engine” or “Walk me through how an LRU cache decides what to evict.” An enabled agent can select the skill from your question. Selection depends on the host. To request it explicitly, use `/visualize` or `$visualize` in Codex.

For a factual or technical lesson, [prepare an offline expert review](trust/README.md#prepare-an-offline-review-packet) to inspect each claim, its original context and independent calculations. Review notes stay separate from signed approvals.

If more than one installed skill is named `visualize`, check which file the agent opened. The [offline selection trial](evals/agent-selection.md#run-the-offline-trial) helps you compare the skill file and record choices across fresh chats.

| Opening view | What you see |
|---|---|
| **Interactive** | Start with live controls. Move a slider and watch the model and readings change. |
| **Studio** | Start with captions. Play the guided sequence with any embedded narration. |

Switch views without losing your inputs, step, preset or camera. **Play** enters Studio. **Interactive** pauses narration. Both use the same renderer and **Evidence** drawer. No connection or model call is needed to switch.

In new dual-view lessons, press **Tab** to focus a 3D model or a supported diagram. **Shift + arrows** orbits or pans, **+** and **−** zoom, and **R** resets the view. Plain left and right arrows change steps. A slider keeps its native keyboard controls.

On phones, tap **Challenge** for the exercise and **Back to model** to try it. Reopen the challenge to see whether your settings solved it.

To check for an existing lesson, run `node scripts/inspect-lesson.mjs --topic "How does a jet engine work?"`. You'll see which terms matched, what evidence is available and whether the exact file has a current review. An agent can use the same [read-only lookup](docs/MCP.md) before deciding to build.

To try both locally after installation, run these commands from the repo root.

```sh
node examples/turbofan-studio/build.mjs --mode interactive --out dist/jet-demo.html
node examples/lru-studio/build.mjs --mode studio --out dist/cache-demo.html
```

Open either HTML file in a browser. Append `#mode=studio&step=2` to open the third step directly. These are local previews. Review status applies to the exact file that was checked.

For a quiet walkthrough, open `dist/jet-demo.html#mode=studio&mute=1`. Play advances the captions silently. You can enable sound yourself if the file includes narration.

**Try a follow-up.** Ask “What gets evicted with three slots?” An agent can link back to the [same cache experiment](docs/MCP.md#resume-an-experiment) without rebuilding it. Open `dist/cache-demo.html#mode=interactive&step=5&variant=tight&p.accessStep=7&p.capacity=3` to try it. Change capacity to four and watch which key leaves the rail.

---

## Architecture

The [router](src/studio/router.mjs) recommends an engine for the topic. If the choice is ambiguous, the scaffolder asks for an explicit `--engine A` or `--engine C`. Both engines use the same player and produce a standalone HTML file.

| Engine | When to use it | Public scene import | Example |
|---|---|---|---|
| **A · Spatial** | Physical objects, machines and phenomena where shape or motion matters | [engine-a.ts](src/studio/engine-a.ts) | [Turbofan cutaway](examples/turbofan-studio/) |
| **C · Diagram** | Algorithms, protocols and systems where order or relationships matter | [engine-c.ts](src/studio/engine-c.ts) | [LRU cache](examples/lru-studio/) |

### How a lesson works

1. The lesson's `simModel` calculates the state for the selected controls and variant. The scene, live readouts and **Now You Try** challenge use that state.
2. The [compiler](src/compiler/studio-page.mjs) packages the model, scene, steps and available evidence and narration into one HTML file. The [player](src/runtime/director.mjs) manages playback, captions, camera changes and user input.
3. The [validation tools](src/validation/) check declared model behavior and the browser output. [Domain cases](domains/README.md) provide independent expected results for selected models.

For example, the [black hole lesson](examples/schwarzschild/) calculates a radius in its [model](examples/schwarzschild/model.mjs). Its [reference cases](domains/schwarzschild/cases.mjs) check the result across different masses and viewing angles. The renderer only needs to draw the scene.

Use the [local Node API](docs/FOUNDATION.md#use-visualize-from-a-node-agent) to inspect a built lesson's configuration without executing its model. Existing lessons can keep importing `studioPage` from [src/studio/director.mjs](src/studio/director.mjs).

### Plan a visual experiment

The [declarative examples](examples/specs/) show meshing gears, a single-server queue with a live wait curve, orbital escape, inflation-adjusted growth, PID control and a simplified attention model. Try the queue in an offline browser.

```sh
node scripts/spec.mjs plan examples/specs/queue-latency.spec.json
node scripts/spec.mjs build examples/specs/queue-latency.spec.json --strict-visual --out dist/queue-experiment.html
node scripts/check-studio.mjs dist/queue-experiment.html --all-steps
```

A renderer needs explicit facts about the mechanism. For example, a priority queue cannot use the first-in, first-out simulation. A ready plan still needs someone to check those facts against the question.

Ordinary builds show **Preview** and cannot pass export checks. Strict builds show **Review pending**. [Prepare a review worksheet](docs/EXTENDING.md#review-a-strict-build) to check the explanation, sources and exact HTML together.

Earlier 1.0 specs without mechanism facts still open as previews. Follow the [migration guide](docs/EXTENDING.md#upgrade-an-earlier-10-spec) before requesting a strict build.

The plan lists the representation, why it fits, how to test it and three independent authoring briefs. See [parallel authoring and limits](docs/EXTENDING.md#5-plan-a-mechanism-and-divide-the-work). For a spatial cache experiment, run `node examples/lru-studio/build.mjs --spatial --mode interactive`. The standard cache builder keeps the existing diagram.

### Inspect lessons from an agent

Run `node scripts/inspect-lesson.mjs` to list curated lessons or `node scripts/inspect-lesson.mjs nvidia-rubin-nvl72` to see one file’s engine, evidence counts, digest and review status. The second command needs the lesson itself. If it is not downloaded yet, the message gives the command that fetches it.

The [read-only MCP server](docs/MCP.md) lets an agent find lessons, inspect controls, trace disputed claims to sources and suggest a renderer. It reads embedded data without running a lesson. Local drafts require explicit opt-in. The gallery and CLI share the same review checks. A signed review applies only to the exact file the reviewers checked.

### Visualize a pull request locally

Try `/visualize this PR` with a local JavaScript or TypeScript repository and two known commits. The [experimental code review](docs/CODEBASE.md) shows which declarations changed, which files may depend on them and which paths have recorded outcomes. Switch between base and head, inspect a matching local source file, or explore a different starting point. The report works offline and leaves the target project unexecuted.

For a comparison of the last committed change in this checkout, run the following from the trusted Visualize root.

```sh
node scripts/codebase.mjs --repo . --base HEAD^ --head HEAD --out review.html
```

The report includes relative paths and names. Check its contents before sharing. Missing observations remain unknown.

### Built-in guardrails

- **Visual focus.** Neutral surfaces keep the structure legible. Accents draw attention to active parts, packets and flows. Engine A can mark inferred parts with `inferred: true` so they appear translucent.
- **Label limits.** Use up to two callouts per step in Engine A and one outer-margin callout in Engine C. The [director guide](references/studio-director.md) explains how to coordinate labels, camera moves and reveals.
- **Shared components.** The [engine reference](references/studio-engines.md) covers 3D components such as `cutawayCylinder` and `airVolume`, plus diagram tools such as `strip`, `track` and `arcLink`.

---

## Where the claims come from

Open **Evidence** to see the current step’s sources, assumptions and model limits, where each number comes from, and which parts of the picture are simplified. The lesson works offline. External references open only when you choose them. Older lessons may lack this panel.

New Studio builds carry [structured evidence](references/evidence.md). A new lesson does not build as finished until its sources are credible, its quotations are found and every number says where it comes from. The checker tests declared model relationships, tries challenge answers across the controls and compares narration with the embedded transcript. Community lessons are checked by machine, then [reviewed by the maintainer](CONTRIBUTING.md#publish-a-community-lesson) before they are published. Two [registered reviewer signatures](trust/README.md) are optional and earn an “expert verified” label. Each generation should include its own [model, token, time and cost receipt](references/usage.md). The local verifier matches cited excerpts against saved source text and checks for overdue references. Reviewers must reopen the originals to judge meaning and context. A matching review records which file was checked. It cannot guarantee accuracy or certify an expert opinion.

Try one example from each engine from the repository root after setup.

```sh
node examples/lru-studio/build.mjs
node scripts/check-studio.mjs dist/lru-studio.html --evidence
node examples/turbofan-studio/build.mjs
node scripts/check-studio.mjs dist/turbofan-studio.html --evidence
```

Open either generated HTML file and explore Tune and Evidence. The checker tries hardware rendering on local macOS and defaults to software rendering elsewhere and in CI. Use `--software` or `--gpu` to select a renderer explicitly. See the [reliability checklist](docs/RELIABILITY.md) for outstanding work.

---

## Install

Visualize follows the open [Agent Skills](https://agentskills.io) standard — this repository *is* the skill folder.

```sh
npx skills add Aaryan1524/Visualize -g -y
```

The open source [skills](https://github.com/vercel-labs/skills) tool finds the agents on your computer and gives them one shared copy. The download is about 6 MB, and 11 MB on disk. Start a new session, then use `/visualize …` in Claude Code and Antigravity, or `$visualize …` in Codex. Leave out `-g` to install for one project only.

**If you are an agent asked to install Visualize:** run the command above with `npx --yes`, then run `node scripts/setup.mjs` in the installed folder and tell the user to start a new session.

| To | Run |
|---|---|
| Update | `npx skills update visualize -g` |
| Remove | `npx skills remove visualize -g` |
| Add the voice, about 210 MB to download and 180 MB on disk | `node scripts/setup.mjs --voice` in the installed folder |
| Remove the voice | Delete `~/.cache/visualize` |

**What setup does.** The first time your agent uses Visualize, it runs [`scripts/setup.mjs`](scripts/setup.mjs). That installs the exact package versions in `package-lock.json` into the skill's own folder, about 100 MB. npm checks each one against its recorded hash, and none of their install scripts run. It needs no administrator rights.

If the connection drops, setup tries again by itself. The voice model goes on from where it stopped, also when you run setup again later. If a download does not match its hash, it stops.

**The voice is optional.** Lessons work silent. A voice is a one-time download of about 210 MB and takes about 180 MB on disk. It is kept in `~/.cache/visualize`, outside the skill, so an update does not delete it. Removing the skill does not delete it either. Delete that folder to free the space.

**What a lesson cost.** Each lesson comes with a `usage.json` that lists the models, tokens, active time and an estimated cost. It works in Claude Code and Codex. The cost is what the same tokens would cost at public API prices. It is not a bill, and a subscription does not charge per token. Antigravity does not record usage where the skill can read it, so there you get the time only.

**What to know first.** A skill runs with your agent's permissions, so install only skills you trust, and check that the name is `Aaryan1524/Visualize`. The skills tool sends anonymous usage data. Put `DISABLE_TELEMETRY=1` before the command to turn that off.

<details>
<summary><b>Install with Git instead</b></summary>

<br>

Clone into your agent's skills folder: `~/.claude/skills` for Claude Code, `~/.agents/skills` for Codex, `~/.gemini/config/skills` for Antigravity CLI or `~/.gemini/antigravity/skills` for the Antigravity app.

```sh
git clone --depth 1 https://github.com/Aaryan1524/Visualize.git ~/.claude/skills/visualize
node ~/.claude/skills/visualize/scripts/setup.mjs
```

Update with `git pull`, then run setup again.

</details>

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

Start with [AGENTS.md](AGENTS.md) for the implementation and first test for each task. [SKILL.md](SKILL.md) describes how to author a lesson. The [foundation guide](docs/FOUNDATION.md) covers the Node API, compatibility and visual comparisons.

The main Studio paths are shown below. Older rendering and drawing systems remain available for existing projects.

```text
Visualize/
├── src/
│   ├── studio/              Stable v4 imports, topic router and player styles
│   ├── engines/
│   │   ├── spatial/         Engine A geometry, materials, lighting and camera
│   │   └── diagram/         Engine C layout, links, motion and gestures
│   ├── contracts/           Configuration and embedded JSON extraction
│   ├── compiler/            Standalone HTML generation
│   ├── runtime/             Browser player and evidence panel
│   ├── evidence/            Claims, sources and semantic checks
│   ├── validation/          Model checks and visual QA rules
│   ├── review/              Benchmarks, review records and signatures
│   ├── codebase/            Local Git comparison, static analysis and review interface
│   ├── mcp/                 Read-only agent tools and stdio transport
│   └── sdk/                 Local Node API and lesson catalog
├── domains/                 Independent reference cases
├── examples/
│   ├── studio/              New Studio lessons
│   └── legacy/              New scenes and drawings in older formats
├── scripts/                 CLI commands, templates and regression checks
├── test/                    Shared fixtures and compatibility baselines
├── gallery/                 Website, catalog and published lessons
├── trust/                   Reviewer registry and benchmark approvals
├── references/              Authoring manuals
└── docs/                    Engineering guides
```

New projects go under [examples/studio/](examples/studio/) or [examples/legacy/](examples/legacy/) by default. Existing examples such as `examples/lru-studio/` keep their original paths. Choose a unique slug across all three locations and use the paths printed by the scaffolder.

---

## Requirements

| Requirement | Needed for | Notes |
|---|---|---|
| **[Claude Code](https://code.claude.com/docs/en/overview)**, **[Codex](https://developers.openai.com/codex/skills)**, or **[Antigravity](https://antigravity.google)** | Running the skill | Follows the open Agent Skills format; tested across all three. |
| **Git** | Code comparison | Both revisions must already be available locally. |
| **Node.js 24+** | Builds & checks | Runs TypeScript directly via native type stripping. |
| **Chrome or Chromium** | Visual & runtime QA | Auto-detected on macOS, Linux, and Windows (`CHROME_PATH` override supported). |
| **~210 MB (once), optional** | Offline voiceover | `node scripts/setup.mjs --voice` downloads Kokoro TTS and its model. After that it runs 100% offline. |

## Limits

- **Desktop first.** Standalone pages open on mobile, though the interactive 3D orbit + dock layout is tuned primarily for desktop viewports (`1280×800`+).
- **Build time varies.** Model tests, narration, browser checks and independent review all take time. A scaffold is a draft until the lesson has been checked.

## Contributing

Start with the smallest module that owns the behavior. Keep a calculation specific to one lesson in its model. Put independent expected results in [domains/](domains/README.md). Add reusable drawing behavior to the relevant engine.

| I want to… | Start here |
|---|---|
| Create a Studio lesson | [Authoring workflow](SKILL.md) and [example index](examples/studio/README.md) |
| Change a material or camera | [Spatial engine](src/engines/spatial/) |
| Change diagram routing or gestures | [Diagram engine](src/engines/diagram/) |
| Compare two commits | [Code review guide](docs/CODEBASE.md) and [offline browser check](scripts/check-codebase.mjs) |
| Integrate a Node tool | [SDK entry point](src/sdk/index.mjs) and [worked example](docs/FOUNDATION.md#use-visualize-from-a-node-agent) |
| Check a claim or review | [Evidence guide](references/evidence.md) and [reviewer guide](trust/README.md) |

For development, use **Node 24+**, **pnpm 11** and **Chrome or Chromium**. Run these commands from the repository root to use the same dependency versions as CI.

```sh
pnpm install --frozen-lockfile
node scripts/media.mjs --all   # finished lessons and recordings, 188 MB, once
pnpm test
pnpm typecheck
pnpm check:reproducible
pnpm check:studio
```

For rendering changes, [compare the same lesson across revisions](docs/FOUNDATION.md#check-a-migration). Reproducibility checks two builds of one revision. A visual comparison can reveal changes between revisions.

See [contribution guidelines](CONTRIBUTING.md), [all CI checks](.github/workflows/ci.yml), [open issues](https://github.com/Aaryan1524/Visualize/issues), the [code of conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Aaryan
