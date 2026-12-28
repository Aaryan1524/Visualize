# Changelog

One version covers the kit and the skill (`package.json` `version` and `SKILL.md` `metadata.version` move together). Each entry names the failure that caused it, so the reason for a rule is never lost.

## [Unreleased]

### Installing

- An install copied the whole repository, 199.7 MB, and took minutes on a slow connection. It is now 11.3 MB. Finished lessons, recordings and README pictures sit on the `media` branch, and `node scripts/media.mjs <file>` fetches one when it is wanted. Each file is saved only when its size and SHA-256 match `media.json`. Lookup still lists every lesson and says how to fetch one. Contributors run `node scripts/media.mjs --all` once.
- The first install failed when npm timed out once, and only worked when it was run again by hand. Setup now tries again by itself when the connection drops, and says so each time. A cut in the 92 MB voice model goes on from where it stopped instead of starting again. Anything else stops at once with the reason, and a download that does not match its hash is never accepted.
- People met a 450 MB download in the middle of their first lesson. Setup now says at the start that a voice is optional and what it costs. Nothing is downloaded until it is asked for. Without a voice the lesson works silent, and one can be added later.
- The voice took about 580 MB with its model, mostly files for other systems and for browsers. It now takes about 180 MB and sounds the same.
- Every update deleted the voice and its model. They now live in `~/.cache/visualize`, outside the skill. Delete that folder to remove them.

### What a lesson cost

- In Claude Code, the usage receipt was empty and linked to OpenAI's prices. It now reads the session's own log, counts each response once, includes the subagents that worked on the lesson, and uses Anthropic's prices.
- Claude Code writes its log a moment late, so a receipt could miss the last reply or count the wrong agent. The timer now waits for the log to catch up, and says so if it cannot confirm.
- Only one model had a price. Current Claude and OpenAI models now have official prices, with the page and the date. A model without a known price shows its tokens and says so.
- A receipt could be read as a bill. It now says that it is an API-price equivalent. On a host with no readable log it showed blanks. It now says why.
- `finish` could not run again after a rebuild. Now it can.

## [5.0.0] (2026-12-26) — Lessons You Can Talk To

Ask a question, get a working model, then talk to it and watch it change. Lessons now speak while their parts move, answer what-ifs, compare two things side by side and, when asked, explain at other reading levels. A new lesson is only finished once its sources are credible and its drawing has been checked. Nine new lessons show it: a heartbeat, sound, a black hole, electricity, a zipper, attention, a cache, inflation and a web request. The jet engine is rebuilt the same way. Existing v4 lessons, imports and commands keep working.

No subject expert has reviewed the new lessons. Each one says what it simplifies. Phone layouts are not polished yet. A `.spec.json` lesson with its own `.scene.mjs` cannot be published to the community gallery yet. It builds, opens offline and shares as a file. [CONTRIBUTING.md](CONTRIBUTING.md#publish-a-community-lesson) lists what can be.

### Evidence and drawings you can check

- A lesson about caches cited Wikipedia, and nothing stopped it. The final build now needs [credible sources](references/evidence.md#choose-credible-sources), every quotation found in the saved text, an origin for every number, each line read against its evidence, and a note on what the drawing shows. When the evidence changes, the lines that rest on it are due again. `--preview` still builds a labelled draft without any of it.
- A fresh agent built a lesson on toilets with only the skill. A slider that ends where it began was called dead, and missing number origins came up only at the last build. Both are fixed.
- An outside audit got a saved AI answer, a source with no address and an unsourced constant past the research check. Each one now stops the build.
- A label could go on saying "440 times a second" after the voice had doubled the pitch. A label can now read a slider or a result, as in `{pitchHz}`, and a what-if can have labels of its own. The build refuses a label that reads something the model does not have.
- The guide went back to a step's close-up but left the opening labels on it, pointing at nothing. They now change together.
- Labels were placed by a guess at where the panels are, and slid under the challenge or the captions. They now measure the real panels.
- Mistakes in a drawing were left for a reader to find. [`critique.mjs look`](references/studio-qa.md#look-at-it-yourself-first) now photographs every setting the voice and the presets reach, shows each slider at six settings and each change as a film strip, and finds labels that point at empty space or state a number that has moved on. On its first run it found a black hole that turned into a gold ball when the light bent by a fifth. That is fixed in the engine for every lesson.
- Those drawing checks could be skipped, so the same mistakes came back in new lessons. A finished lesson with its own drawing now needs a recorded look at that exact drawing, with every measured fault gone or explained. Change the drawing and it is due again.

### Talk to an open lesson

- An open page could not respond to a follow-up. The reader had to wait for a new build. `scripts/live.mjs` now lets the agent hide parts, frame one, change values and compare on the page that is already open, and lets the reader ask from the page. See [LIVE.md](docs/LIVE.md).
- Even "take the casing off" waited for the agent. The page now does plain requests at once, and sends the rest on. While the agent works, the model turns to outlines and then builds back in front of the reader, also when the lesson itself was rebuilt.
- A lesson could not show why a change matters. A spec can now ask [a what-if](docs/EXTENDING.md#ask-what-if) and show the chain from cause to effect. A chain only builds if every link depends on the one before it in the model. The jet engine shows a blocked intake and a jammed turbine.
- “Compare it with a turboprop” had nothing to compare with. A spec can now put [two machines side by side](docs/EXTENDING.md#compare-two-things). The build fails if the side it names as the winner loses anywhere the row says it holds.

### Lessons that speak and teach

- The skill started every new question with the V4 starter, so a new lesson could not have what-ifs, comparisons, guesses or a voice that moves the model. Only the ten examples had them. `scripts/new-lesson.mjs` now starts each lesson from the closest example, with all of that already working.
- "How AirPods noise cancellation works" came back as a flat chart with no AirPod in it. The lookup knows a fixed list of words and suggested 2D for everything else, which was 45 of 50 everyday questions about physical things. It now names no renderer when it does not know the subject. The agent decides, and shows the thing itself whenever there is one.
- Agents wrote a lesson at three reading levels before anyone had asked for one. The two extra levels were about a third of each spec, and each needed its own recording. A lesson is now [written once](docs/EXTENDING.md#word-a-lesson-for-different-readers). A reader who wants it simpler or more technical asks, and gets an answer straight away. On a live page the level buttons appear only after someone asks. Lessons that already have levels keep them.
- Spec lessons were silent, and their Sound button turned on with nothing to play. They now [speak](docs/EXTENDING.md#give-the-lesson-a-voice) every step, what-if, comparison and guide answer. Parts light up and sliders move as the voice names them. The agent’s live answers are spoken too. A lesson with no recording hides the button.
- A lesson had one voice for everyone. When someone asks, it can now be worded for [different readers](docs/EXTENDING.md#word-a-lesson-for-different-readers), from age twelve to engineer, with the same model and the same numbers.
- A wrong answer in a guide got the same explanation as any other, and the model stood still. Answering now runs the prediction on the model and says what is mistaken about the option the learner chose. The jet engine has a guide.
- A preset that answers a question stayed on after the reader moved to another step, so the words described a picture that was not there. It now ends with the step. The guide also puts the model in the state it talks about, and hides the caption when the two would disagree.
- The voice could solve the challenge while explaining it. The build now refuses that.
- Three challenges accepted a near miss because they tested a rounded number. They now need the real thing.
- A switch showed 0 and 1. A control can now name its stops, such as Closed and Open.

### Nine new lessons and what they needed

- A spec lesson could only use the built-in views, so a detailed 3D model had to give up the shared model, undo and follow-ups. A spec can now [bring its own scene](docs/EXTENDING.md#bring-your-own-scene). The jet engine is the first.
- Every 3D lesson so far was a machine. Soft, hollow, living things had no way to be drawn. The engine can now [grow tissue from a formula, cut it open and squeeze it](docs/EXTENDING.md#draw-something-soft-and-hollow) by a real volume, with blood cells counted by the millilitre. The heartbeat lesson is the first, with its own voice, guide, what-ifs and an athlete’s heart beside an everyday one.
- A lesson about sound was silent about sound. A spec can now name the values that hold a pitch and a level, and [the page plays that note](docs/EXTENDING.md#play-the-note-you-show). It is heard when a slider moves or the voice asks for it, and never when the model says nobody could hear it.
- The engine could not draw a wave moving through something. It can now fill a space with grains that repeat what the source did a moment ago, so a change travels outward at the right speed. The sound lesson uses it: a speaker, the air and an ear, with water beside it.
- The engine could not draw what gravity does to light. It can now follow the path of the light behind every pixel, so the arch, the dark patch and the smeared stars around a black hole come from the physics. The black hole lesson uses it, with a beam to aim, two clocks and an explorer who falls in.
- The engine could not show a current. It can now run beads along any bent wire at even spacing, and cut a wire open to show electrons darting between atoms. The electricity lesson uses both, with a circuit you can break, short, or wire for two bulbs.
- A glow in a scene lost its light, or drew a grey box around itself. Both are fixed for every lesson.
- The engine had no cloth. It can now lay out a woven sheet with real thickness that follows a moving edge. The zipper lesson uses it: look inside the slider, wear it out, lose a tooth, or compare it with buttons.
- The engine could not name things or join them. It now has tiles with crisp lettering, and arcs whose width shows how much passes along them. The attention lesson uses both: watch the word "it" find its meaning, then change one word and see it swing.
- A 3D part could not change colour as the model changed. A scene can now own a colour through `userData.liveColor`.
- A cache lesson that runs a real cache inside: watch hits and misses, then give it one thing too many and see every request miss. A test checks its formula against the running cache in all 98 settings.
- An inflation lesson: a jar of coins that nobody touches buys less bread every year, and a small town shows why. The price is a stack of coins you can count.
- A web request lesson: a page travels from New York to Sydney through a cable of the right length, and a clock shows where the time goes. A line ten times as fast hardly helps.
- A globe for scenes, with dotted land, real distances and routes that follow the ground.

### Checks and fixes

- One CI run took almost three hours, so fixes waited in line. The same checks now run in parallel, and a test fails if one goes missing. `check` is still the only one that `main` requires.
- Commands did nothing and still reported success on Windows, through a linked skill folder, and in a path with a space. They now run in all three. CI installs with npm and checks this on Windows (#95).
- Comparing local code failed for anyone who installed with npm, because TypeScript 7.1 moved the parts it imports. The version is now fixed at 7.0.2, and npm now gets the patched `sharp` and `ws` that pnpm already had (#96).
- The export check could miss a network call in a script closed with a loose tag such as `</script >`. It now reads end tags the way browsers do. On V5 pages the security policy already blocked such calls.
- Two outside audits of the ten new lessons found answers that no longer matched the model. A preset kept a slider the reader had moved, a label pointed at the wrong arc, and the voice read out a verdict that had just stopped being true. A preset now opens exactly as written, and the voice changes its words when the model changes.
- Titles with an "f" ran into the line below them. They now get more room.
- Asking "What does the chip do?" returned a claim that happened to be called "what". Question words no longer name a claim.
- An Engineer formula could not use sine or cosine. It can now.
- Asking what a part does could return a fact that shared its name. The part now answers for itself.
- The unit checker did not know the ohm sign. It now reads Ω.
- A guide question ignored what its own step draws. It now keeps the step's settings.
- Engineer formulas spelled out “lambda” and ran symbols into numbers. They now show λ and a multiplication sign.
- The critique tool photographed every lesson in the light theme. It now uses the theme the lesson opens in.
- The evidence check read “343 metres each second” as a length. It now reads a spoken speed as a speed.
- Numbers ran into their units, as in “130mL”. Spec lessons now put a space before a unit made of letters.
- Agents showed lessons they had not looked at. `scripts/critique.mjs` photographs every state beside a published lesson and keeps asking until the weakest picture is better. On the jet engine it found squashed sliders, two labels on one spot, a fan that lost its highlight and a blade behind a button.
- The jet engine's shaft label circled the page because it was pinned to the spinning shaft. It now stays on the visible length of shaft (#47).
- Installing took a long command for each agent, downloaded all history and 539 MB of packages, and ran their install scripts. It is now one command, or one sentence to your agent. `scripts/setup.mjs` then installs 32 locked packages, about 100 MB, without running their scripts. The narrator is optional.
- The drawing check read an escaped `&lt;` in a label as a less-than sign. It now reads it as a browser shows it.

## [5.0.0-beta] (2026-12-22) — Lessons as Data, Guided Learning & Community Publishing

A lesson can now be written as data and built, checked and changed without writing scene code. This is a beta: spec lessons can use only the built-in views, and an open page does not yet respond to follow-up requests by itself. Existing v4 lessons, imports and commands keep working.

### Community lessons

- No community lesson could be published. Each one needed signatures from two registered reviewers, and none are registered. The maintainer’s review and merge is now the approval, and the card says so. Signatures are optional and earn an “expert verified” label. Invalid signatures and an author’s own signature are still rejected.
- One community lesson with an overdue source or an expired signature would have stopped the whole site from publishing. It now stays up with a label that says what is due.
- The path from submission to the gallery was undocumented. [CONTRIBUTING.md](CONTRIBUTING.md#publish-a-community-lesson) lists what is checked and by whom, and the Commons check gives the maintainer a sandboxed copy to open.

### Signed spec lessons

- A signed lesson opened in the review viewer as an empty page under “Signed review verified”, because it inherited a policy that blocks scripts. The viewer now runs the exact verified bytes, and `pnpm check:review-viewer` opens them in a browser.
- A reviewer could approve their own lesson if the page hid its spec markers or their registry entry had no GitHub login. Every Commons lesson now rejects its author as a signer, and publication requires a login for each reviewer.

### Spec previews and review

- Ordinary spec builds now show Preview and fail export. Use `--strict-visual` and [review the resulting HTML](docs/EXTENDING.md#review-a-strict-build). Language comparisons no longer veto a renderer. Meaning and data origin always require human review.
- A new guided lesson needed its text registered in the engine. Guides are now data in the spec, checked against the model and the page as it opens. See [GUIDED.md](docs/GUIDED.md) and the queue and compound growth lessons.
- The guide card covered the end of the growth chart, and long axis labels ran under the challenge card. Every view now stays clear of both, and `pnpm check:spec` checks it at four laptop sizes.
- A label pinned to a spinning part circled the page, and the Studio check judged only one instant of it. The check now samples each step over time and names any label that will not hold still (#47).
- On macOS, a browser check longer than about 30 seconds passed and then never exited, because Google's updater kept Chrome's output pipes open. Checks now release them when Chrome closes.
- The fix loop had no exit after round 2, and the guides disagreed with `studio-review.mjs`. All three now give one rule: stop, hand over an unreviewed draft with its blockers, and continue only if the user says so (#44).
- Strict challenges require passing and failing examples across all views. Strict guided lessons require registered text and replay references. The two pilots include references for both question stages and the intervention.

### Checks and review

- A review seal broke when Git changed a model file's line endings on Windows. Line endings no longer affect the model hash. Thanks to @andreostparreira-max (#72).

### `visualize.spec/1` compatibility

- Version 1.0 visual plans authored before mechanism facts were introduced can again be validated, inspected over MCP and built locally. Run `node scripts/spec.mjs plan <spec.json>` to see the preview-only `legacy` status. A missing mechanism declaration blocks delegation and strict release builds.
- To migrate, verify the model against its sources and [record the mechanism facts](docs/EXTENDING.md#5-plan-a-mechanism-and-divide-the-work) in `concept.mechanism` if the spec has a concept, otherwise in `mechanism`. Use the updated PID and attention examples for evidence and provenance. The previous PID sample’s unitless controls and obsolete display equations are normalized in memory for previews. Save the object returned by `validateSpec(oldSpec)` to a new file before adding facts. Check the guided recipe and references against the solver. Rebuild with `--strict-visual` and repeat evidence and browser checks before publishing.

## [4.1.0] (2026-12-17) — Laptop-First Dual-View Player, Offline Expert Packets & Local Code Review

- TypeScript function overloads and merged type declarations could hide a single callable implementation from local and multi-hop call paths in the code comparison graph. Call indexing now excludes non-callable declarations when resolving definitions.

- Muting a playing Studio lesson after leaving the page idle could skip a step. Dual-view builds now keep the clip running silently and resume narration at the current position when sound is enabled.

- A request to visualize a specific pull request previously led to a generic renderer choice. The [local JS/TS comparison](docs/CODEBASE.md) now separates source changes and possible calls from results tied to supplied logs. No target code runs during analysis.

- Expert packets bind partial notes to a lesson and domain benchmark. Stronger checks reject copied interpretations, unit changes, untested result fields and ambiguous reviewer registrations.
- The selection trial hides scores during observation and compares paired runs separately from offline routing checks. Development receipts exclude confirmed pauses between Codex turns.

- A 3D model could sit behind the captions. New dual-view exports fit the subject around laptop controls, keep detailed close-ups and yield to manual navigation. Shift with arrow keys and plus or minus move a focused camera. The black-hole equation now clears expanded captions.

- The lookup could misread subject words like “query only” as output restrictions and miss related lessons phrased differently. It now distinguishes format requests, related terms and explicit hypothetical examples. Questions about silence can still include narration.

- At 1100px the cache lesson used phone controls, and captions could cross Tune during a view change. Laptop layouts now reserve separate space for both panels. Challenge visibility and keyboard input at the first and last steps preserve the experiment.

- On phones and tablets, cache keys and values could shrink to a few pixels. Interactive and Studio cache builds and the Engine C starter now adapt the rows to the available space. Browser checks measure projected SVG text, flag undersized keys and values, warn about tiny free-form labels and check for clipped controls and captions that open partway through.

- A request to explain an incident with no measurements could trigger a speculative reconstruction. The shared lookup now asks for evidence when it recognizes an explicit information gap. Hypothetical experiments remain available.

- A host could choose a different skill with the same name. The offline selection trial compares skill files and records observed selections, uncertain outcomes and format violations separately from routing tests.

- A silent walkthrough could play a cached voice track. The router now records silence independently from the opening view. New silent scaffolds omit cached narration, and compatible files can start muted via a link.

- A follow-up link could open a different experiment from the one requested. New Interactive and Studio builds accept validated slider values. Agents can check the file digest across calls and link to a specific step, preset and experiment. A preset loses its highlight when its identifying values change.

- A phone opening on an exercise could cover the labels with the challenge card. The dock now opens that exercise on demand and keeps the live verification.

- A Moon question could suggest a flying car and “watch a queue” could select a timepiece. The CLI, SDK and MCP now share a catalog lookup that explains matches, respects output constraints and flags uncertain requests.

- A machine queuing objects could be mistaken for a software queue, and declining a tutorial could still start one. The router now distinguishes those requests. The CLI accepts both mode flag styles, and phone checks cover small tap targets, overlapping labels and stretched canvases after rotation.

- Opening a lesson used to hide the controls and captions. New lessons open in Interactive or Studio according to the question. Switch in place, or link to either view in the same offline file. Historical builds opt in with `--mode`.

- A signed Commons lesson could pass intake and block Pages when its engine disagreed with the gallery card. Publishing, intake and the site build now share that check. The gallery, CLI and read-only MCP tools report which review applies to each HTML file. Large catalog scans can resume without losing earlier results.

## [3.2.0] (2026-12-02) — Real-World Reference Grounding & Adversarial Fresh-Context Verifiers

Building a complex aerospace cutaway (`raptor-engine`) exposed a **Geometry–Physics Crack** in v3.1: without a mandatory reference-grounding step, the builder defaulted to a tidy symmetric textbook schematic instead of the real asymmetric hardware layout; Verifier 1 audited `model.mjs` and text without seeing the PNG screenshots, while Verifier 2 audited only design hygiene (silhouettes, overlaps, contrast) without checking real-world engineering anatomy. 3.2.0 closes that gap permanently across the skill, review harness, and QA manuals.

- **Mandatory Step 1.25 — Real-World Reference Grounding (`SKILL.md`, `references/studio-qa.md`):**
  - Before authoring `model.mjs` or `scene.mjs` for any named real-world machine, vehicle, hardware system, or biological organ, the builder must verify real-world component placement/asymmetry, flow or load paths, and 3–5 canonical operating specs, documenting them in a `VERIFIED_ARCHITECTURE` block at the top of `scene.mjs` and `model.mjs`.
- **Closed the Geometry–Physics Crack + Facts-First Adversarial Verification (`scripts/studio-review.mjs`, `scripts/studio-review.test.mjs`):**
  - **Verifier 1 (Concept & Physics Auditor)** now inspects `step0-light.png` and `mid-focus.png` alongside `model.mjs` and `STUDIO_CONFIG` and follows an **Adversarial Facts-First Protocol**: state 3–5 non-negotiable real-world facts (`verifiedFacts[]`) *before* grading, then actively try to falsify the math, narration, `tryOut` contract, and rendered 3D hardware layout (any stylized or invented topology is a mandatory `blocker`).
  - **Verifier 2 (Visual Design Director)** adds an **Adversarial Visual Protocol** (anti-halo bias) checking physically plausible proportions and CAD joints alongside overlap, clipping, and light/dark contrast.
  - Dispatch guidance defaults to a **separate model family or stronger `pro` reasoning tier** (`Model: "pro"` in Antigravity `invoke_subagent`) to break correlated single-model blind spots.
  - `verifyReviewFile()` validates `verifiedFacts[]` while remaining 100% backward-compatible with v3.1 reviews; expanded `scripts/studio-review.test.mjs` to 16 passing tests.
- **Two New Verified SpaceX Flagship Studios (`examples/raptor-engine/`, `examples/mechazilla-catch/`):**
  - `examples/raptor-engine/`: Authentic **SpaceX Raptor 2 (`34:1`) ↔ Raptor Vacuum (`90:1`)** full-flow staged combustion cutaway (coaxial on-axis LOX turbopump & O₂-rich preburner, side-mounted CH₄ turbopump & fuel-rich preburner, visible LOX/CH₄ cross-bleeds, upstream cryogenic methane regenerative wall cooling, Newton-Raphson supersonic isentropic nozzle solver, and flush-extending RVac bell skirt).
  - `examples/mechazilla-catch/`: Authentic **Stage 0 Mechazilla Chopsticks & Super Heavy Booster 12** catch studio (lattice truss tower, crown sheaves + back-tower return hoist cables to ground-level drawworks winch, sliding carriage + twin hydraulic swing rams, enclosed hydraulic shock-absorber cushion rails, full-diameter upper CH₄ / lower LOX common-dome tanks + central methane downcomer, asymmetric `120°–60°–120°–60°` paired grid fins, 2 opposing catch pins, 33-engine `20-10-3` Raptor cluster, and coherent inverted-pendulum TVC gimbal stabilization) — battle-tested directly through the v3.2 adversarial `pro` verifiers.

## [2.0.0] (2026-11-23) — The Visual Design Engine

Cross-model testing exposed why LLMs still produced clunky diagrams on multi-part physical subjects: forcing models to hand-guess raw `(x, y, z)` coordinates led to floating unmeshed gears in empty "ashtray" interiors, overlapping wheels, clunky rectangular watch lugs, closed opaque Step 0 dials, missing callouts, and 35,000+ raw SVG paths. 2.0.0 elevates Visualize above any single model into a **3-Layer Visual Design Engine** — backward-compatible with all shipped pages.

- **Layer 1 — Deterministic Spatial Layout Solvers & 6 Figma-Style Spread Presets (`src/rig/layout.ts`, `src/rig/spreads.ts`, `references/layout.md`, `references/spreads.md`):**
  - `solveGearTrain()` mathematically places compound trains on exact tangent pitch circles with exact ratios & spin signs and runs `assertNoCollisions()` automatically; `checkCavityFill()` catches empty "ashtray" layouts; `layoutFlowSpine()` snaps fluid/energy stages cleanly along an axis; `composeExplodedLayers()` guarantees monotonic vertical separation.
  - Added **6 Universal Page Spread Presets** (`cutaway-vessel`, `exploded-stack`, `axial-cutaway`, `linked-train`, `concept-plate`, `system-tiers`) plus `spread()`, `distributeCallouts()`, and `renderHudStack()` locking in zero-overlap hero boxes, zoomed clear zones, callout rails, and upper-right HUD stacks across `1440×900` and `1280×800`, wired directly into the `--kind object` scaffold (`scripts/templates/object/`).
- **Layer 2 — Studio Industrial-Design Renderer, Universal Primitives & Light-Faithful Dark Mode (`src/rig/draw.ts`, `src/rig/objects.ts`, `src/rig/rig.css`, `src/drawing/chrome.css`):**
  - 3-point studio shading (`studioShade` + `rimLight` + finish-aware Blinn-Phong specular `"metal" | "glass" | "satin" | "matte"`), grazing `.rig-rim-shine` highlights, pure-SVG layered `softShadow()`, architectural 45° `cutawayHatch()`, and a subtle museum spotlight vignette on `.vz-stage` (light & dark).
  - **Light-faithful dark-mode diagram palette (`src/rig/rig.css`):** 3D solids preserve crisp dark-ink outlines and exact studio material shading on the dark watchmaker's mat instead of inverting to washed-out pale strokes.
  - Upgraded `watchCaseDial` to a sleek rimless 240° exhibition cutaway default (`lugs: false`, `cutaway: true`, double-stepped chamfer bezel, sapphire sheen, tapered chamfered lugs when requested) and added `calibrePlate` (rhodium mainplate with recessed pockets, ruby jewels, and slotted screws).
  - Added **6 universal 3D engineering primitives** in `src/rig/objects.ts` (`references/objects.md`): `axialHousing`, `turbineRotor`, `pistonAssembly`, `helicalCoil`, `electrodeStack`, and `flowArrow3D`.
- **Layer 3 — Visual Compiler Gates, Draft-First Vision Loop & Figma-Ready SVG Export (`scripts/check-drawing.mjs`, `scripts/review-brief.mjs`, `scripts/export-drawing-svg.mjs`, `SKILL.md`):**
  - `check-drawing.mjs` now rejects unlabeled opening steps (`0` callouts) and excessive live SVG path bloat (`> 25,000` non-`<defs>` paths).
  - `review-brief.mjs` enforces ruthless Visual Design Director rules across all 4 modes (no closed opaque Step 0s, no floating unmeshed gears, no collisions, no chunky straps/stands >15% of silhouette, vertical separation for layered machines).
  - `SKILL.md` adds a mandatory **Draft-First Vision Pass** before voice recording.
  - Added **Figma-ready editable SVG export** (`scripts/export-drawing-svg.mjs`, `npm run export:drawing-svg`), which expands `<use>` templates in the live cascade, bakes CSS variables and `color-mix()` to static hex fills, scales `non-scaling-stroke` widths to viewBox units, and emits clean named `<g id="part-...">` layers ready to paste straight into Figma.
- **v2.0 Showstoppers (`examples/watch-everyday/` & `examples/turbofan/`):**
  - `watch-everyday`: 3-layer exhibition cutaway Automatic Watch (`spread("exploded-stack")` + `solveGearTrain` + `calibrePlate`, 0% leader crossings, `0.196` min OKLab contrast, `0.2 ms` median frame time, dual-specialist independent review passed).
  - `turbofan`: horizontal cutaway Turbofan Jet Engine (`spread("axial-cutaway")` + `axialHousing` + `turbineRotor` + `flowArrow3D`, Airliner `8:1` vs Fighter `1:1` bypass, `0.7 ms` median frame time, dual-specialist independent review passed).

## [1.2.0] (2026-11-22) — Everyday real-object visuals and composable modes

Everyday learners asking *"how does a perfume bottle spray?"* or *"how does a watch work?"* hit two barriers in 1.1.0: binary `machine` vs `concept` routing pushed physical subjects into abstract data-structure boxes, and engineering-manual defaults forced jargon (`N·mm`, `isochronism`) and 25–30 minute builds onto quick or introductory requests. 1.2.0 introduces a dedicated everyday physical-object lane, four composable modes, and mode-aware checks while remaining backward-compatible with all 1.1.0 pages.

- **Real-object 3D studio kit (`src/rig/objects.ts`, `references/objects.md`, `--kind object`):**
  - Recognizable physical-object primitives built on `src/rig/shapes.ts` & `draw.ts`: `OBJECT_VIEW`, `vesselShell`, `liquidColumn`, `dipTube`, `plungerNozzle`, `sprayCone`, `watchCaseDial`, `watchHand`, `coiledSpring`, plus upright side-explainer panels (`explainerCard`, `meterBar`).
  - Five new everyday studio materials in `src/rig/rig.css` (`glass`, `liquid`, `mist`, `rubber`, `wood`) tuned for OKLab contrast across light and dark themes, plus a dark-mode `data-t-bad` ink/fill contrast fix.
  - New `--kind object` scaffold (`scripts/templates/object/`, `scripts/new-figure.mjs --kind object --mode ...`) so physical subjects default to a real 3D cutaway beside a plain-English explainer card rather than abstract boxes.
- **4 Composable Modes (flags + natural-language triggers):**
  - **`everyday` (default):** best real-object studio visual, **voice ON**, simple college-level plain English backed by a real tested model, 5–7 steps, Predict + Lab, full independent review.
  - **`--fast`** (*"quick"*, *"fast"*, *"brief"*): streamlined 4–5 step visual (~3–4 min), no voice (`--no-voice`), no What-if variants, fast checks and sanity screenshots.
  - **`--technical`** (*"technical"*, *"engineering"*, *"exact math"*, *"with equations"*): exact SI units, equations/working strips on stage, multi-variant What-if, and strict domain audit.
  - **`--deep`** (*"in depth"*, *"deep dive"*, *"lengthy"*, *"thoroughly"*): 4–6 chapters, 14–20 steps, highest detail, full voice, and per-chapter Predict checkpoints.
  - Flags compose cleanly (for example `--deep --technical` for a full multi-chapter engineering masterclass), and `SKILL.md` documents 2-agent parallel independent review (Domain Auditor + Studio Visual Reviewer).
- **Mode-aware checks & reviews:** `scripts/check-drawing.mjs --fast`, `scripts/shoot-steps.mjs --fast`, and `scripts/review-brief.mjs --mode everyday|fast|technical|deep` align verification depth and review criteria with the chosen mode.
- **Everyday flagship (`examples/perfume-atomizer/`):** a cutaway glass perfume bottle with live liquid level, dip tube, pressable plunger nozzle, deterministic atomized mist cone, and plain-English side `explainerCard` + `meterBar`, driven by a real tested pressure-and-volume model.

## 1.1.0 (2026-11-21), studio rig, mechanical kit, deep mode and independent review

A unified studio-grade Drawing rig for both machines and abstract concepts, a reusable mechanical parts kit, automated visual look checks, multi-chapter `--deep` explanations, and a mandatory cross-model independent review gate (Claude Code, Codex and Antigravity). Backward-compatible with 1.0.0 pages and checks.

### Studio rig, mechanical kit and look checks

An early automatic watch passed every geometry check and still read as a squashed cream-on-cream disc: raw 2D rotation skewed thick gears, bucket-sorted faces interleaved coiled springs, convex contact shadows plugged a C-shaped rotor into a solid D-blob, flat materials vanished against the stage, every step shared one framing, and leader lines ran the height of the movement. Each failure is now fixed in the engine and enforced by `check-drawing`.

- **Rig engine upgrades (`src/rig/`):**
  - `turningPart()` computes the fewest pre-drawn angle bins across a solid's symmetry to keep screen error under `0.5 px`, places on the part's mid-plane, and records exact `turnErrPx` on `RigStage`.
  - Face-order sorting (`{ sort: "face" }`) and `drawSpiralRibbon` paint self-occluding coils and spoked cutouts without face-merge artefacts.
  - `plateShadow` preserves concave openings and holes instead of collapsing shadows into a convex hull.
  - Role classes (`.rig-cap`, `.rig-wall`, `.rig-end`) allow automated measurement of top-vs-side contrast across both themes.
- **Reusable mechanical parts kit (`src/rig/mech.ts`):** `spokedWheel` and `pinion` (clock and involute profiles with `readableTeeth` guard), `arbor`, `meshCentres` and `assertMeshed`, `bridge` (with screw/jewel hole records), `jewelSetting`, `screw`, `cutawayShell` (opened toward `facingCamera(cam)`), `helicalSpring`, plus `explodedStack()` and dashed `centreLines()` for flat layered assemblies.
- **Concept Plates (`src/rig/concept.ts`):** sculpted multi-tier instruments, hubs, conduits, and synchronized lenses for multi-stage system and architecture explanations.
- **Studio look & automated look checks (`references/look.md`, `scripts/lib/look.mjs`):** widened OKLab material spans and calm neutral chrome in `rig.css`/`chrome.css` (light and dark). `check-drawing.mjs` now enforces turn error (`< 1 px` and no unbudgeted thick rotation), OKLab cap-vs-wall and lit-top-vs-stage contrast, framing variety across steps, minimum subject span, leader length and crossing limits, and focus visibility — verified by 9 of 9 planted faults in `scripts/plant-look.mjs`.
- **Three new & rebuilt flagship pages:**
  - `examples/automatic-watch/`: 14-step `--deep` 4-chapter exploded horological calibre on `src/rig/mech.ts` with per-step shots, 28 voice clips, 3 chapter predictions, and a `Regulate it` lab.
  - `examples/differential/`: Open Differential cutaway second-machine proof built strictly on `src/rig/mech.ts` with meshed bevel/spur train, live 3D orbiting spider gears, and independent review.
  - `examples/multi-agent/`: 3-tier Concept Plate with per-step camera shots, studio contrast, and 3-state physical Shared Artifact Vault.
- **Cross-model studio consistency & mandatory end-of-`/visualize` independent review:**
  - Upgraded `scripts/templates/machine/` (onto `src/rig/mech.ts` + `turningPart()`) and fixed `scripts/templates/concept/` Step 1 framing plus macOS symlink path resolution in `scripts/new-figure.mjs`, so both scaffolds pass every `check-drawing` look, skew, camera and arithmetic gate out of the box.
  - Upgraded `scripts/review-brief.mjs` (auto-detecting `model.mjs` and `shots/`) to require a 3-part fresh-context review of **conceptual & domain sanity**, **studio visual consistency** in both light & dark themes, and **cross-consistency** — with explicit harness invocation instructions in `SKILL.md` for Claude Code, Codex and Antigravity.
  - Hardened `src/claims/audit.mjs` to reject missing or self-authored reviews (`"reviewer": "independent"` required) and validate `checks: { conceptual, visual }` pass gates.
  - Fixed `src/claims/arithmetic.mjs` to parse thousands separators (`28,800`, `1,200`) in printed equations and added `check-arithmetic.mjs` across all 7 Drawing pages in `check:drawing`.
  - Fixed `scripts/check-drawing.mjs` chapter-tab iteration via `data-first` on `--deep` multi-chapter pages.

### Deep mode and polish

- **Deep explanations, on request.** A reader who asks with `--deep` (or "in depth", "deep dive") gets 4–6 chapters and about 10–15 minutes instead of one short story. The header shows one tab a chapter (`chapter` on each step), `DATA.predict` may be a list with one prediction a chapter (play and the tour stop at each, each answer kept and revealed on its own), and a page of 12 steps or more offers "Resume at step k". `check-drawing` checks every prediction and fails a long page with fewer than one every 8 steps. Single-prediction pages are unchanged.

- **Pages open light on every system.** They followed the reader's system theme, so a reader in dark mode met a black page first; the builder found it ugly. The Dark button switches, and a `#theme=dark` link opens dark. The checks set the theme on the page as a link does, so the dark checks still test dark (49 of 49 planted faults caught).
- **Ready for contributors:** a contribution guide with the rules behind the checks, a code of conduct, a security policy, issue forms (a figure problem, a bug, a feature), a pull-request checklist, code owners and weekly dependency updates.
- **The README opens with the rear derailleur playing**, and links the full narrated tour (MP4 with sound) on the release.

### One route for machines and concepts

A fresh agent asked to explain a Bloom filter followed `SKILL.md` down the old concept route (scene.ts, the Unfold stage, `look: "drawing"`) and shipped a flat, pale plan view: two small rows of bits on an empty stage, with none of the rig's look, the lit subject or the camera. Its words were good (three review rounds to no open findings); its figure did not belong beside the derailleur, and two of the Drawing checks crashed on its page. The builder wants every subject to come out consistent and beautiful, so there is now one route.

- **Concept parts on the rig** (`src/rig/parts.ts`): a cell with a printed value and a tone set by flag, a rail with indices, a key card, a ring of slots, a marker, an arrow drawn in the figure's projection, a board. Each is drawn once and moved; a value or tone changes by attribute.
- **`scripts/new-figure.mjs <name> --kind machine|concept`.** The concept scaffold is a hash table with linear probing (slots, a key card walking to the slot it looks at, an arrow, a marker, a lab where the reader inserts a key). Both kinds build and pass `check-drawing` as generated, all but the review. `new-machine.mjs` remains as `--kind machine`.
- **`examples/bloom/`: the Bloom filter on the rig**, from the concept scaffold, reusing the eval's model, words, claims and topics: two rows of shaded bit cells, a word card, one arrow a hash function, the camera on each word's bits, What if for 1, 3, 4 and 6 hash functions, and a lab where the reader types any word.
- **The Drawing checks run on concept pages, and refuse old ones clearly.** `check-drawing`, `shoot-steps` and `check-arithmetic` say a scene.ts page is not a Drawing page and point to `verify.mjs`, instead of crashing.
- **The working on stage.** A Bloom filter's hashing hid in captions and lab rows, as an eval had found before; a `workingStrip` (`src/rig/parts.ts`) now shows each hash function's row beside the word card, `h1  2,668,802,083 mod 16 = 3`, added as its arrow lands and framed with the card.
- **The Bloom filter's independent review, nine findings fixed.** The true expected false-positive rate, E[(X/m)^k], is computed by counting and tested against an exact reference and a simulation; Bloom's classic formula is named as the estimate it is, and the hash counts are ranked by the true rate. The prediction is built per variant. Each variant's words are chosen by the model so every lesson happens in it. The readouts show this run's chance beside the expected rate. The sizing rule and the counter-overflow caveat are stated properly. The lab asks the filter on screen and says which; Now you try draws its own filter; the legend no longer calls a just-cleared bit "still 0".
- **Every lit part in view.** `check-drawing` fails a lit part that runs off the stage or sits under an open card, at every still frame and lab sample. The player frames the lab's and Now you try's state beside their card when the machine gives `cardShot`; the camera may zoom out below 1 there.
- **No arrow across a printed value.** Arrows to the back row cross the front row over the gap between two cells (`arrow`'s new `via`), and end on a face beside its index; `check-drawing` fails an arrow that runs across a value or an index at a still frame, and a planted fault proves it.
- **`check-arithmetic` redoes remainders** ("27 mod 8 = 3"), thousands separators included.
- **A lab input can be typed** (`{ type: "text", samples }`): the checks and the shots try each sample and an empty entry.
- **Coverage may place a topic at `"step:0"`**, the concept, where "the problem first" puts it.
- **The review brief** shoots with `shoot-steps.mjs` by its absolute path, so a reviewer started elsewhere can run it.
- **Values read in both themes.** A toned cell prints its value in the tone's dark ink; a set cell and a card have their own ink in each theme. White figures on a lit orange top, and light ones on a light card in the dark theme, had been unreadable.
- **`SKILL.md` and the references describe one route.** `figures.md` covers machines and concepts. The scene.ts route is marked legacy in `SKILL.md`, `authoring.md`, `kit.md` and `verify.md`. Fixed the points the test agent found unclear: the camera ("one camera" now means one angle that zooms and pans), checks listed for every page that only Drawing pages run, a delivery report promising checks the stage did not run, the hands-on rule naming only Drawing and Clay pages, step 0 and coverage, and the review brief's shoot path.

### The camera and the rear derailleur

- **The figure shows what is being explained.** The derailleur's limit screws are a few millimetres across, and on a whole-machine figure the reader had to hunt for them. The shared player now has a camera (`src/drawing/camera.mjs`): zoom and pan only, one transform, nothing redrawn. A step names its `shot` (part names), and the camera centres those parts, zoomed up to 2×. While the voice speaks a `[phrase|part]` the shot does not frame well, the camera eases to it, holds at least 0.8 s and comes back. Callouts follow; View A, the title block and the cards stay put. The machine supplies `boundsOf(names)` and `clearArea()`.
  - `check-drawing` checks it:
    - framing at every step and every spoken name;
    - the same camera by seek, play and tab;
    - no move faster than 2 short sides a second, and no hold under 0.8 s.
  - It fails three planted faults: a shot naming a missing part, a voice link to an unknown part, and a shot framed under a card.
  - The first version passed every check and still read wrong. At 3×, the barrel adjuster sat centred but small on a parallelogram five times its size, so the parallelogram read as the subject. A straight fade cut the zoomed drawing beside the heading, and the drawing clipped to its own box inside the stage. Now:
    - the zoom stops at 2×;
    - a shot's parts are lit while the rest recede;
    - parts a subject attaches to stay in view (`DATA.camera.around`);
    - nothing clips the drawing but the stage.
  - New checks would have caught it:
    - the subject's centre lies in the middle half of the clear area;
    - it spans 15% of the clear area;
    - it outweighs the other parts in focus;
    - nothing clips the drawing but the stage;
    - every name's bounds are smaller than the figure and hold its anchor.

    The first version's page fails them. A fourth planted fault, a shot pushed off centre, fails too. `shots.mjs --check-fresh` fails on a screenshot older than its page.
  - The escalator and lock have no shots and are pixel-identical.
- **View A is a true view from behind.** The builder: "It is not showing the side view, it's at an angle." The inset's camera sat a little outboard and above, so the cogs showed slanted faces, and the reader could not judge alignment by eye.
  - It is now a rear elevation: orthographic, azimuth 180°, elevation 0. Each cog is a bar as tall as its diameter and as thick as the cog, at its lateral position.
  - The chain is a ladder of links running down from its cog through the pulleys. The guide pulley sits between the cage plates.
  - Dashed centrelines mark the cog's line and the pulley's. When they differ, the gap is written in mm from the model, in red.
  - From behind everything only slides, so every part is drawn once and moved by a translate.
  - Tests hold:
    - the camera to 180° and 0;
    - each cog's bar to the model's lateral position, within a pixel;
    - the drawn offset to the model's, across the lab's whole range.
- **Round 5: the off-line label tells one story.**
  - Past half a cog off, the arrow and the readout measured from the nearest cog. Cog 6 with the cable 1.5 mm tight said "1.64 mm outboard" (of the 19), while the lab's rows said 2.10 mm inboard of the 17.
  - The arrow, the readout and the rows now all measure from the cog asked for and name it: "2.10 mm inboard of the 17".
  - The words sit at the pulley's end, as the pulley's position ("pulley 1.40 mm outboard of the 17"), and the arrow runs back to that cog's line.
  - A test across the lab holds all three to the same number, side and cog, and holds the rule that a slack cable puts the pulley outboard and a tight one inboard on every cog no limit screw holds.
- **Round 4 of the review: the picture shows the cause again.**
  - Step 4's heading, "The pulley moves at once; the chain waits for a ramp to come round", now has all three in frame through the step: the shift gate, the run of chain at an angle, and the guide pulley under the next cog. Its first framing after View A's removal showed only the cassette.
  - The "Ramp and pin" callout moved off the chain's upper run, so it names the gate on the cog.
  - New check: every part a step's heading names (`DATA.camera.subject`) stays in frame through the step. A planted step that frames only the cassette fails it.
  - Off line, the guide pulley's teeth turn red and an arrow under it points to its cog's line, labelled with the model's offset, e.g. "1.40 mm outboard". The arrow is drawn longer than the offset so it reads at 1×; the legend says so, and the number is exact. Before, the only mark was about 1 px long, behind the parallelogram.
  - Step 7 frames the guide pulley with the barrel adjuster and lights it.
  - A test holds the arrow's label, direction and length across the lab.
- **View A is removed; the main figure carries the explanation.** The builder: "remove the side view, we can add that later. I just want the main figure to be robust."
  - The derailleur draws no inset. The callout column on the right moves out, and the figure fits a wider box.
  - The camera's clear area widens with it. Every shot still passes centring, subject and framing; step 7 now frames the barrel adjuster with its cable.
  - The lab teaches alignment in the main figure: the off-line readout, the lab's rows, and the guide pulley's teeth turning red when it is off line.
  - In the docs an inset view is optional and off by default. If one is added later, it must be a true elevation, never a near angle.
- **What the derailleur taught is now the kit, not one page's memory.**
  - `references/figures.md` is the recipe for a machine figure on the rig: when to use one, the look, draw once and move, the camera, insets, and every failure with the check that now catches it.
  - `node scripts/new-machine.mjs <name>` writes a gear pair. As generated, it builds and passes `check-drawing`, all but the independent review. It has:
    - a model with a tested contact pair;
    - a rig figure;
    - a shot per step;
    - a recorded voice;
    - claims, topics, a lab and Now you try.

    Its first build drew every solid black, because `rig.css` was missing, and passed every check. So `check-drawing` now fails solids with no material colours.
  - **Shared checks:**
    - `checkContacts` in `src/rig/contacts.ts`: where a chain or gear drives a wheel, the two move together on screen.
    - `scripts/check-arithmetic.mjs`: every printed equation, re-done from the printed digits. It is in `check:drawing`.
    - `scripts/shoot-steps.mjs`: every step, theme, variant, lab end and Now you try, each printed with its time. `--check-fresh` fails on a shot older than the page.
  - Each fails a planted fault: a reversed gear, a wrong sum, a day-old screenshot.
  - `SKILL.md` routes machines to the recipe and the scaffold. A machine's report now states the contacts checked, the equations checked and the fresh shots looked at.

## 1.0.0 (2026-11-18), first public release

A skill that turns a one-line request into a step-through explanation checked against a working model: abstract concepts in Clay 3D, machines as technical cutaways, each with a voice that explains first and lights what it names, a prediction, What if and Now you try. Installs in Claude Code, Codex and the Antigravity CLI. Desktop first; phone layouts work but are not yet polished.

What a machine needs. The escalator built in Clay came out as about forty identical soft wheels in front of two thin track lines, with a floor shadow that meant nothing. The builder called it unprofessional. Drawn as a to-scale side cutaway, the same mechanism read at a glance.

- **Two looks, chosen by subject.** Real machines and physical systems are drawn as technical cutaways (`references/drawing.md`). Abstract concepts stay in Clay.
- **`examples/escalator` is the standard for mechanisms.** It is drawn to scale from a model whose tests check that the treads stay level, that no parts collide and that every wheel stays on its rail, for both a 30° and a 35° incline. It has a voice with parts lit as they are named, a prediction before the landing, What if and Now you try.
- **The timeline runs once, start to end.** The escalator's first bar showed the machine's 42 s loop, so it swept twice during a 98 s explanation and matched nothing on screen. Now each step is as long as its narration, and play stops at the prediction and at the end.
- **`scripts/check-drawing.mjs`** checks a Drawing page at 1440×900 and 1280×800:
  - the page contract and an embedded voice;
  - no page scroll, and the right step for each tab;
  - a forward-only timeline that stops at the end;
  - callouts at 11 px or larger that stay inside the stage and don't overlap;
  - no console errors.

  It fails on the old looping bar. It runs in CI as `pnpm check:drawing`, and `pnpm test` now runs `examples/**/*.test.mjs`.
- **Length.** A mechanism takes 5–8 steps. Narration stays under about 3 minutes, or the subject is split.
- **The voice is compressed again.** `scripts/voice.mjs` asked for 96 kb/s AAC, which afconvert rejects for 24 kHz mono, so every clip silently fell back to WAV. It now asks for 64 kb/s. Pages recorded before this need re-recording to shrink.
- **`src/rig/`: our own engine for machine figures that read as 3D and move cheaply.** Machines can now be drawn as bold shaded solids (a rear derailleur is the first), not only as flat cutaways:
  - an orthographic camera at any angle, with a second camera for a magnified inset;
  - plates from any outline (teeth, holes, windows), turned parts, pins, with rims drawn correctly when seen edge-on;
  - faces shaded from their real angle to one key light, a heavier silhouette, metal edge highlights and soft contact shadows, in the page's own light and dark tokens;
  - every part is drawn once and placed with one SVG transform per frame, in fixed painter's slots, so playback stays far under a frame. The first version of the derailleur redrew everything each frame and ran at about 25 fps with visible jumps, and nothing caught it, because every check read still frames.
- **`check-drawing` times playback, relative to the machine.** It runs the whole story for each variant and fails if the 95th-percentile frame is over 8 ms or any frame outside a step change is over 16.7 ms, with both limits scaled by how slow the machine is (a fixed reference workload is timed first; the scale is capped at 3). `VIZ_CPU_THROTTLE` runs the check as on a slower machine. It fails the slow derailleur at 1x and at 2.5x throttling, and passes the escalator, lock and the rebuilt derailleur at both. Making the rig move only the parts that are out of place, instead of every part a crossing part passes, cut the derailleur's 95th-percentile frame from 5.3 ms to 1.9 ms.
- **`examples/derailleur`: the rear derailleur, on the rig.** A blind eval had a plain agent beat the skill on this topic (the cage spring was described as pushing the cage the wrong way, and limit screws and pedalling were never taught). Its model now solves the spring and chain torques, and its steps cover indexing, the return spring, pedalling to shift, slack, limit screws and the barrel adjuster; a lab backs out the L screw and puts the chain in the spokes. A test guards the direction of every tooth against the chain it meets: both jockey pulleys had been turning backwards, and the cassette's angle jumped when the chain changed cog.
- **The player takes figures that build their own parts:** optional hooks to fade parts by tone instead of opacity, and to keep callouts on moving parts. The escalator and lock are pixel-identical.
- **What a page says is checked, not only what its model computes (`src/claims/audit.mjs`).** Round 5 lost both topics to a plain agent, and the losses were words: a derailleur page said the cage spring swings the cage forward (it pulls it back), a heading said 60° where the readout said 37°, and limit screws were never taught. The audit runs in every build (`drawingPage`) and in `verify`, and fails on any of these:
  - a number in the text that the model doesn't have at the precision shown;
  - a cause-and-effect claim that is not on the page word for word, or that the model contradicts;
  - a topic list with no source, or with fewer than three in four core topics taught;
  - no current independent review. `scripts/review-brief.mjs` writes the brief for a reviewer who did not build the page, and editing the text after the review makes it stale.

  It caught a real error on the approved escalator: its landing step said the two tracks "come together" with "both wheels at the same height", but the model keeps the trailer wheel 30 mm higher. The stairs flatten because the chain's path levels out; the narration, heading and prediction now say so. Every example has its topics with a source, its claims and a review.

  The first reviews found 56 problems across the six pages; the numbers held up and the words didn't. On the lock, the near-miss key was one depth too *shallow* and the page said "the chamfers cam it past". A key pin left too high rests on the key, so nothing pushes it down. Locks forgive the other way: a stack left low is cammed up against the driver's spring. The wrong key is now one depth too deep, and the model's allowance is asymmetric (generous low, limited by the key's drop in its keyway high). A worn lock opens for 32 keys; the tight one for 1. On the escalator, the title block's sprocket diameter was a band approximation (now the true pitch diameter), and the step-rise readout stayed at 200 mm on the landing (now live). On LRU, new keys were drawn at the least-recent end.
- **Concepts in the machines' style: `look: "drawing"`, now the default.** The builder wanted concept pages to match the machine drawings. The new look keeps the 3D layout but draws it like the machines:
  - ink outlines on the cream stage, with flat light and no cast shadows;
  - base plates hatched as cut sections; the hatching is in screen space, because world-space hatching bent with the view;
  - the drawings' palette: ink, blue, teal and red, plus orange for the part the reader follows;
  - leaders ending in dots;
  - a title block with the legend as line keys, which moves to whichever right-hand corner no part or label covers once a step settles.

  `examples/lru-3d` uses it, and Clay and Paper stay available on request.
- **One page and player for every machine (`src/drawing/`).** The lock built for an eval copied the escalator's page and rewrote about 1,000 lines of its player. Now a machine supplies its drawing and a few hooks (its model, the state at a moment of the story, how to draw it, its questions, its lab), and the shared player runs the timeline, the voice tour, the prediction, What if, Now you try, the lab, Details, the theme and the keys. The escalator moved onto it pixel for pixel: 29 captured states, identical before and after.
- **`examples/lock`, the second machine.** A pin tumbler lock, long section and section A–A to scale, with tests for every one-off key, 2,000 random keys, the insertion sweep, picking and the lab's whole range. It fixes what the blind judge found on the eval's version: a quiz about "6 pins" on a 5-pin lock (questions now read the lock's own count), a callout clipped by the prediction card, and a plug hatched exactly like its housing (the plug's section is now tinted and hatched closer).
- **Depth on every page.** A plain agent beat the skill on depth in both round-4 evals by opening with the problem, covering the topic's second idea and giving a hands-on lab. A page now does all three: the lock opens with one key among about 92,000 and ends with picking, and both machines have a lab (cut a key; move the orange step and set a track error). The Size row now gives the length as a ceiling.
- **`check-drawing` tests what a reader can do,** not only the steps: every step of every What if variant, the prediction answered, eight Now you try questions, the lab at every input's minimum and maximum, the narrated tour (with stand-in audio) stopping at the prediction, and the right arrow on a fresh page. A callout under an open card now fails; it catches the eval lock's clipped label, which the old check passed. Missing contract parts are reported instead of crashing.
- **Arrow keys work on a fresh Clay page.** They did nothing until the reader clicked the page (found on the hashing eval, reproduced on the LRU flagship). A standalone page now passes unfocused keys to the figure; an embedded figure still takes keys only when focused. `verify` presses → on a fresh page, with a planted control.
- **Codex and Antigravity.** Install paths, a Chrome hint for sandboxed agents, and a compatibility line. These were written for the README change but never reached main.

## 0.9.0 (internal, desktop first)

First release, desktop first.

- **The flagship is `examples/lru-3d`:** LRU Cache in Clay, with the voice tour, a prediction and Now you try.
- **The title is the concept's name**, set in Playfair Display SC (bundled, OFL), with one line under it; the question moves to Details.
- **The voice explains the concept first.** The first Next or ▶ waits for it, and it is also written on the opening step.
- **▶ is the narrated tour while the voice is on**, moving on only after each sentence. Timed autoplay had cut sentences as the next part came in.
- **Each step is recorded in one pass** with silence at both ends; the first version stitched sentences together and cut words. Keys are named in context ("key A").
- **Lettering is printed on the parts**, not floated above them.
- Clay is the one default look.

## 0.5.0

What a drawing cannot do. The builder found the isometric look too close to Anatomy and "boring", and asked for an edge a one-line prompt to a plain agent cannot match, with the goal that the reader understands.

- **The Unfold stage.** `look: "paper" | "clay"` draws the same marks in real 3D. The camera opens on the plan view (the flat diagram readers know), moves to each step's focus and ends flat; labels are HTML, crisp and upright. Paper outlines each part in ink by its own silhouette; clay is soft matte with shadows. Glass was tried and rejected.
- **Voice.** `voice()` scripts are recorded by a local open-source voice (Kokoro, offline after one download). Listen plays each clip after the move settles, lights each part as it is named, pauses at a prediction, and adds quiet cues. The browser's own speech was rejected as robotic.
- **What if?** Versions of the figure on other inputs, each a full scene from the same model, switched in place and verified like the first.
- **Now you try.** Questions the model makes and marks, with a score.
- **Checks for 3D pages.** Observations from projected bounds, ray-cast occlusion and HTML labels; framing by coverage (span was fooled by one stray part); label overlap and cut-off; determinism after random seeks. Three planted faults are caught.

## 0.4.0

The shape the field draws. Ten eval sessions on 0.3 (five prompts, with and without the skill) found that the skill won on finish and proof every time but taught worse in four of five: the kit's parts chose the picture.

- **Start from what the field draws.** Four subjects came out as a straight rail of slots. `SKILL.md` now asks for one line naming the textbook shape before any part is chosen, and the decision table adds pointers and time.
- **New parts** (`src/parts/flow.ts`): a ring of slots with pucks; markers that stand at their slot and hop to the next; a reservoir with a capacity post and countable items; a source with its rate; a gate that passes or turns away. Each has part tests and a gallery fixture that runs with the examples in verify.
- **A sequence-diagram panel.** A protocol figure lost its time axis. `sequence()` draws lanes with time running down, lit at `now`, with lost messages crossed.
- **Identity is drawn.** Connection names were dropped as optional labels. Names a scene gives slots are now never dropped, a toned cable shows that it is in use, and a pointer stands straight below its slot on screen (a lane in front read as the previous slot).
- **The caption no longer covers the drawing.** All five eval scenes were rearranged by hand to dodge the heading and prediction card. The camera fit now reserves their largest footprint; `caption clear` checks it, and depth names the overlay instead of a `null` painter.
- **Chip text cut off on phones** ("429", "timeout") now fails layout, and chips wrap instead.
- **Round parts are sorted by their footprints.** A marker beside a plinth sat inside the plinth's bounding square and was reported as intersecting it.
- **Fixes the eval runs found in the kit:** terminal pins on the base, labels too tall for their face, a crash in the surface check, and rails limited to 12 slots.
- **A blog image reads on its own.** `export-svg --frame` adds the title, the step's action and the legend around the checked drawing, and exports leave out inherited styles (a 1.7 MB file is now about a third the size per shape).
- **Focus on what remains.** A step that only rules things out focused the discarded cells; muted marks no longer count as the change.
- **The eval rubric scores the reader first.** The old rubric only checked that the skill was followed.

## 0.3.0

The look and the decisions.

- **Focus.** "Too much remains equally prominent throughout." Each editorial step now focuses what changed since the last one and lets everything else recede toward the stage. Emphasis is interpolated, so seeking stays exact. Checked by `focus`, with two planted faults.
- **The causal moment stays visible.** "The reply is lost." showed a fully dimmed scene: the loss happened mid-transition and left no trace at rest. The lost reply now lies on the wire for its step. If nothing focused is still drawn at rest, nothing recedes.
- **A decision table in `SKILL.md`.** Lint: "SKILL.md never states a default." Every choice a one-line prompt leaves open now has a default and a reason. Three are marked as the user's to make.
- **Scope tiers, a draft gate and a delivery report.** Agents jumped to polishing before the representation was right, and reported in their own shapes.
- **Reproducible builds and CI.** The step-5 gate was never checked. `pnpm check:reproducible` requires byte-identical rebuilds, and `.github/workflows/ci.yml` runs every gate.
- **A revisited step serialised differently from a fresh one.** An emptied `style` attribute was left behind by the emphasis variable. It is now removed, and reduced motion caught it.

## 0.2.0

Second reference, finished parts, outputs and packaging.

- **Network parts:** terminal, server, ledger, key store, plate, cable and message, each with named anchors. Retries was built from boxes that "said nothing about what each one was".
- **Turned cylinders, side-face panels, vents, seams and lamps,** for "large plain block faces" and "limited material depth".
- **Label rules:**
  - Unfit labels are hidden, after screen text spilled off a phone-sized terminal.
  - Optional labels drop, after slot numbers landed on a guide rail.
  - Leaders leave from the text's edge, after they crossed their own labels.
  - Chips keep one height, after a 6 px strip made the camera history-dependent.
- **Checks:**
  - A free label lying on a part, after "Idempotency key" sat across the terminal.
  - Stage size changing between steps.
  - A hidden value failing `text`, after gauges showed no numbers while verify passed.
  - Cable ends on parts.
  - Part tests found floating coins and an anchor in mid-air.
- **Outputs:** SVG export checked against the live stage, a React adapter, and scoped embedding with `destroy()`.
- **Packaging:** `SKILL.md`, `references/`, `evals/` and the `new-scene` scaffold. A clean npm install and a separate project were both tested.

## 0.1.0

The prototype: trace, keyed marks, a pure timeline, the isometric stage, the player, verify with planted faults, and the LRU, attention and retries examples. `research/PROTOTYPE_FINDINGS.md` records what it showed.
