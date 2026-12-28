# Working on Visualize

For lesson generation, follow [SKILL.md](SKILL.md). For repository changes, use Node 24+ and pnpm 11. Install with `pnpm install --frozen-lockfile`. Browser checks require Chrome or Chromium.

## Design and review on laptops first

Start visual work in a laptop browser. Review Interactive and Studio at 1440×900 and 1280×800, then try a shorter window such as 1280×720. Inspect the opening view, the busiest step and the challenge. Check that the part being explained stays visible with Tune and captions open, labels are readable, and trackpad and keyboard controls work. Compare the same states before and after changes.

Keep existing phone and tablet regression checks running. Defer dedicated mobile optimization until the laptop experience is sound. Preserve laptop rendering quality and interaction depth when adapting smaller layouts.

## Decide where the code belongs

1. **Find the owner first.** Read the relevant row below, a caller and a nearby test. Search for an existing implementation before creating a file.
2. **Keep one-off behavior with its lesson.** Use `scripts/new-lesson.mjs` for a new lesson. Keep its spec, scene, evidence and tests together in `examples/studio/<slug>/`. Edit existing projects in place. Use `projectPath` and `projectDirs` from `scripts/lib/projects.mjs` for lookup and discovery.
3. **Separate subject knowledge from rendering.** A black hole's radius calculation belongs in its lesson model. Independent reference cases belong in `domains/<id>/`, registered in `domains/index.mjs`. A reusable rendering effect belongs in the relevant engine.
4. **Extend a focused module first.** For example, add a 3D surface finish in `src/engines/spatial/surfaces.ts`. Extract a module when it has a distinct responsibility and a clear interface. Create a directory only when related files need one. Name it for the work it owns. Avoid catch-all helpers, speculative folders and copied implementations.
5. **Keep the map current.** When an entry point, task or command changes, update the relevant row and linked guide. Keep public instructions in [README.md](README.md) and lesson authoring instructions in [SKILL.md](SKILL.md) consistent with the code.

## Find the implementation and first test

| Task | Start here | First check |
|---|---|---|
| Plan a mechanism or delegate independent visual work | [Extension guide](docs/EXTENDING.md#5-plan-a-mechanism-and-divide-the-work), `src/spec/{planning,orchestration}.mjs`, `scripts/spec.mjs` | `node --test src/spec/planning.test.mjs src/spec/orchestration.test.mjs` |
| Compile and verify declarative views | `examples/specs/`, `src/spec/{schema,compile,model}.mjs`, `src/spec/views/` | `node --test src/spec/*.test.mjs src/spec/views/*.test.mjs`, `pnpm check:spec` and `node scripts/check-studio.mjs <page> --all-steps` |
| Review the spatial cache experiment | `examples/lru-studio/{recency-frame,spatial,build}.mjs` | `node --test examples/lru-studio/spatial.test.mjs` and check the `--spatial --mode interactive` export with `--evidence` |
| Measure a lesson's model, tokens, time and cost | [Usage guide](references/usage.md), `scripts/studio-usage.mjs`, `scripts/lib/{claude-usage,usage-prices}.mjs` | `node --test scripts/studio-usage.test.mjs scripts/lib/claude-usage.test.mjs` |
| Install what the skill needs, or the voice | `scripts/setup.mjs`, `scripts/lib/narrator.mjs` | `node --test scripts/setup.test.mjs`, then a real run in a copy of the files with an empty `HOME` |
| Start a V5 lesson from a working one | [Skill, step 1](SKILL.md), `scripts/new-lesson.mjs`, `examples/specs/` | `node --test scripts/new-lesson.test.mjs` |
| Route or scaffold | `src/studio/router.mjs`, `scripts/new-studio.mjs`, `scripts/lib/projects.mjs` | `node --test src/studio/router.test.mjs scripts/new-studio.test.mjs scripts/lib/projects.test.mjs` |
| 3D geometry, materials, lighting or camera | `src/engines/spatial/` | `node --test src/engines/spatial/*.test.ts src/studio/engine-a*.test.ts` |
| Soft, hollow or living shapes, and blood cells | [Guide](docs/EXTENDING.md#draw-something-soft-and-hollow), `src/engines/spatial/{tissue,cells}.ts`, `examples/specs/heartbeat.scene.mjs` | `node --test src/engines/spatial/tissue.test.ts`, then `pnpm check:spec` |
| Waves that travel, and a note you can hear | [Waves](docs/EXTENDING.md#draw-a-travelling-wave), [note](docs/EXTENDING.md#play-the-note-you-show), `src/engines/spatial/waves.ts`, `src/runtime/tone-view.mjs`, `examples/specs/sound.scene.mjs` | `node --test src/engines/spatial/waves.test.ts src/spec/speech.test.mjs`, then `pnpm check:voice` |
| Light bent by gravity | [Bent light](docs/EXTENDING.md#bend-light-around-a-black-hole), `src/engines/spatial/lensing.ts`, `examples/specs/black-hole.scene.mjs` | `node --test src/engines/spatial/lensing.test.ts`, then `node scripts/check-spec.mjs examples/specs/black-hole.spec.json` |
| Charge in a wire, or beads along a path | [Currents](docs/EXTENDING.md#move-things-along-a-wire), `src/engines/spatial/currents.ts`, `examples/specs/electricity.scene.mjs` | `node --test src/engines/spatial/currents.test.ts`, then `node scripts/check-spec.mjs examples/specs/electricity.spec.json` |
| Cloth, tape or straps that change shape | [Cloth](docs/EXTENDING.md#lay-out-cloth), `src/engines/spatial/cloth.ts`, `examples/specs/zipper.scene.mjs` | `node --test src/engines/spatial/cloth.test.ts examples/specs/zipper.scene.test.mjs`, then `node scripts/check-spec.mjs examples/specs/zipper.spec.json` |
| Named tiles and weighted arcs between things | [Links](docs/EXTENDING.md#join-things-with-arcs), `src/engines/spatial/links.ts`, `examples/specs/attention.scene.mjs` | `node --test src/engines/spatial/links.test.ts`, then `node scripts/check-spec.mjs examples/specs/attention.spec.json` |
| A process with rules, run for real inside a scene | `examples/specs/cache.scene.mjs`, `examples/specs/cache.spec.json` | `node --test examples/specs/cache.scene.test.mjs`, then `node scripts/check-spec.mjs examples/specs/cache.spec.json` |
| The Earth, places on it and routes between them | `src/engines/spatial/globe.ts`, `src/engines/spatial/land.ts`, `examples/specs/web-request.spec.json` | `node --test src/engines/spatial/globe.test.ts examples/specs/web-request.scene.test.mjs`, then `node scripts/check-spec.mjs examples/specs/web-request.spec.json` |
| Amounts drawn as things you can count | `examples/specs/inflation.scene.mjs`, `examples/specs/inflation.spec.json` | `node --test examples/specs/inflation.scene.test.mjs`, then `node scripts/check-spec.mjs examples/specs/inflation.spec.json` |
| Diagram layout, motion or gestures | `src/engines/diagram/` | `node --test src/engines/diagram/*.test.ts src/studio/engine-c.test.ts` |
| Fit a 3D model around laptop controls | `src/runtime/framing.mjs` | `node --test src/runtime/framing.test.mjs`, compare a close-up and a challenge in both views |
| Keyboard camera controls and wheel zoom | `src/runtime/navigation.mjs`, `src/engines/diagram/navigation.ts` | `node --test src/engines/diagram/navigation.test.ts`, then `pnpm check:studio` |
| Fit a key strip and rail on phones and tablets | [Author guide](references/studio-engines.md#short-keys-on-phones-and-tablets), `src/studio/short-keys.ts`, `src/engines/diagram/short-keys.{ts,css}` | `node --test src/engines/diagram/short-keys.test.ts scripts/new-studio.test.mjs`, then `pnpm check:studio` |
| Measure automatic skill selection | `SKILL.md`, `agents/openai.yaml`, [fresh chat trials](evals/agent-selection.md), `scripts/selection-trial.mjs` | `node --test scripts/selection-trial.test.mjs`, `node scripts/selection-trial.mjs --offline` for routing and `--compare` for two saved host runs |
| Change the opening view or lesson matching | `src/studio/router.mjs`, `src/sdk/routing.mjs`, [routing prompts](evals/routing.json) | `node --test src/studio/router.test.mjs src/sdk/routing.test.mjs scripts/inspect-lesson.test.mjs src/mcp/server.test.mjs` |
| Change a field or the player | `src/contracts/`, `src/compiler/studio-page.mjs`, `src/runtime/`, `src/studio/director.css`, `src/studio/presentation.css` | `node --test src/studio/director.test.mjs scripts/check-studio.test.mjs`, `pnpm check:studio` for browser checks including [laptop layouts](scripts/lib/check-laptop.mjs) and [phone layouts](scripts/lib/check-presentation.mjs) |
| The research gate before a build: credible sources, found quotations, number origins, lines read against their evidence, and the picture note | [Evidence guide](references/evidence.md#check-the-research-before-building), `src/evidence/{research,trace,numbers,figures,picture,source-proof,credibility}.mjs`, `scripts/evidence-sources.mjs`, `src/runtime/evidence-view.mjs` | `node --test src/evidence/*.test.mjs scripts/new-studio.test.mjs`, then `node --test scripts/evidence.test.mjs src/validation/adversarial.test.mjs` and `pnpm check:quality` |
| Evidence, validation and review | `src/evidence/`, `src/validation/`, `src/review/`, [reviewers](trust/README.md) | `node --test scripts/evidence.test.mjs scripts/trust.test.mjs scripts/studio-review.test.mjs src/review/viewer.test.mjs src/validation/spec-publication.test.mjs` |
| Signed spec publication & detached review viewer | [Publication guide](trust/README.md#publish-an-independently-reviewed-spec), `src/validation/spec-publication.mjs`, `src/review/viewer.mjs`, `scripts/review-viewer.mjs`, `scripts/export-check.mjs`, `scripts/publish.mjs`, `scripts/check-commons.mjs` | `node --test src/validation/spec-publication.test.mjs src/review/viewer.test.mjs src/validation/export-gate.test.mjs`, then `pnpm check:review-viewer` |
| Prepare an offline expert packet | [Reviewer guide](trust/README.md#prepare-an-offline-review-packet), `src/review/packet.mjs`, `src/review/packet.html`, `scripts/review-packet.mjs` | `node --test scripts/evidence.test.mjs scripts/trust.test.mjs` |
| Add reference cases | [Domain guide](domains/README.md) | `node --test scripts/trust.test.mjs scripts/foundation.test.mjs src/review/domains.test.mjs` |
| Domain quality, claim graph, dimensions & adversarial checks | `domains/*/domain.json`, `src/review/domains.mjs`, `src/evidence/{graph,dimensions,freshness}.mjs`, `src/validation/adversarial.mjs`, `scripts/domain-quality.mjs` | `node --test src/review/domains.test.mjs src/evidence/*.test.mjs src/validation/adversarial.test.mjs scripts/domain-quality.test.mjs`, then `pnpm check:quality` |
| Compare local JS/TS changes | [Code review](docs/CODEBASE.md), `src/codebase/{git,syntax,graph,browse,report}.mjs`, `scripts/codebase.mjs` | `node --test src/codebase/*.test.mjs` |
| Change the offline review interface | `src/codebase/{diagram,view,evidence}.mjs`, `src/codebase/view.{html,css}`, Engine C link routing | `pnpm check:codebase` |
| Integrate an agent or change imports | [Node API and compatibility](docs/FOUNDATION.md) | `node --test scripts/foundation.test.mjs scripts/engine-boundaries.test.mjs` |
| Inspect lessons or add an agent tool | [MCP contract](docs/MCP.md), `src/mcp/`, `src/sdk/catalog.mjs`, `src/review/status.mjs` | `node --test src/mcp/server.test.mjs src/sdk/catalog.test.mjs scripts/evidence.test.mjs scripts/engine-boundaries.test.mjs` |
| Resume an experiment | [Link contract](docs/MCP.md#resume-an-experiment), `src/sdk/links.mjs`, `src/contracts/presentation.mjs`, `src/runtime/presentation.mjs` | `node --test src/sdk/links.test.mjs scripts/inspect-lesson.test.mjs`, then `pnpm check:studio` |
| Add or change a what-if and its cause chain | [Ask what if](docs/EXTENDING.md#ask-what-if), `src/spec/whatif.mjs`, `src/runtime/cause-view.mjs` | `node --test src/spec/whatif.test.mjs`, then `pnpm check:live` |
| Make a spec lesson talk, and the model follow | [Voice](docs/EXTENDING.md#give-the-lesson-a-voice), `src/contracts/speech.mjs`, `src/spec/speech.mjs`, `src/runtime/speech-view.mjs`, `scripts/studio-voice.mjs` | `node --test src/spec/speech.test.mjs`, then `pnpm check:voice` |
| Compare two machines side by side | [Compare two things](docs/EXTENDING.md#compare-two-things), `src/spec/comparison.mjs`, `src/runtime/cause-view.mjs` | `node --test src/spec/comparison.test.mjs`, then `pnpm check:live` |
| Word a lesson for different readers | [Reading levels](docs/EXTENDING.md#word-a-lesson-for-different-readers), `src/spec/depth.mjs`, `src/runtime/{cause-view,formula}.mjs` | `node --test src/spec/depth.test.mjs`, then `pnpm check:live` |
| Hand one piece of work to an independent auditor | `scripts/audit.mjs` writes `dist/audits/<name>/` with the change, lesson, pictures, claims and a neutral brief | Run it on a committed branch |
| Let a lesson critique its own pictures | [Studio QA](references/studio-qa.md#look-at-it-yourself-first), `src/review/{critique,labels}.mjs`, `scripts/critique.mjs` | `node --test src/review/critique.test.mjs src/review/labels.test.mjs`, then run it on one built lesson |
| Follow-up sessions, baseline compare & scoped edits | `src/contracts/session.mjs`, `src/sdk/session.mjs`, `src/runtime/session-view.mjs`, `scripts/session.mjs` | `node --test src/contracts/session.test.mjs src/sdk/session.test.mjs scripts/session.test.mjs`, then `pnpm check:session` |
| Talk to an open lesson | [Live guide](docs/LIVE.md), `src/live/{server,page,commands}.mjs`, `scripts/live.mjs`, `installLive` in `src/runtime/session-view.mjs` | `node --test src/live/*.test.mjs src/contracts/session.test.mjs`, then `pnpm check:live` |
| Declarative spec, component registry & follow-up Q&A | `src/spec/{expr,schema,components,followup,compile,runtime,integrators,scene}.mjs`, `examples/specs/`, `scripts/spec.mjs`, `scripts/lib/spec-files.mjs` | `node --test src/spec/*.test.mjs`, then `pnpm check:spec` |
| Concept exploration, visual quality gate, Studio active learning & 34-topic eval | [Guided replay contract](docs/GUIDED.md), `src/spec/{concept,capabilities,consistency,compatibility,planning}.mjs`, `src/validation/{visual-quality,spec-evidence,challenges,guided-replay,guided-scenarios}.mjs`, `src/runtime/learning-view.mjs`, `domains/pid-control/`, `evals/generalization-30.json`, `scripts/eval-generalization.mjs`, `test/v5-{generalization,phase5}.test.mjs` | `node --test src/spec/*.test.mjs src/validation/*.test.mjs test/v5-generalization.test.mjs test/v5-phase5.test.mjs`, then `node scripts/eval-generalization.mjs` and `node scripts/check-pid-grid.mjs <pid-control.html>` for PID changes |
| Interactive reasoning, failure lab, validated exports & V5 extension API | [Extending Visualize](docs/EXTENDING.md), `src/codebase/reasoning.mjs`, `src/sdk/reasoning.mjs`, `src/validation/export-gate.mjs`, `scripts/export-check.mjs`, `test/v5-proof.test.mjs` | `node --test src/codebase/reasoning.test.mjs src/sdk/reasoning.test.mjs src/validation/export-gate.test.mjs test/v5-proof.test.mjs`, then `pnpm check:export` |
| Change the gallery | `scripts/build-site.mjs`, `gallery/assets/` | `node scripts/build-site.mjs --check` |
| Maintain older projects | `scripts/legacy/`, [examples](examples/legacy/README.md) | `pnpm verify`, `pnpm check:drawing` |

## Keep dependencies predictable

- Lesson scenes import `src/studio/engine-a.ts` or `src/studio/engine-c.ts`. Inside each engine, import sibling modules directly. Local runtime imports may reach that engine and `src/contracts/` only. The [boundary tests](scripts/engine-boundaries.test.mjs) check bundled imports and cycles.
- Keep v4 imports and commands working. Expose new public functionality through the owning entry point. Use `src/sdk/index.mjs` for Node integrations. Keep CLI argument parsing in `scripts/` and reusable behavior in its owning module.
- For a new lesson field, trace it through normalization, HTML generation, playback and validation. Test the field in a built page and check that a v4 lesson without it still works.
- Keep inspection read-only. Use the shared manifest and review status. Never evaluate lesson code to discover metadata, infer trust from signature counts, or accept a client-supplied filesystem path.
- Keep Git comparisons opt-in and local. Analyze committed blobs through the trusted parser. Keep imports, possible calls, author interpretations and recorded results distinct. Keep the MCP inspector free of repository paths and process launchers.
- Preserve offline playback. Keep Node dependencies, local source excerpts and private keys out of exports. UI, spoken results and challenges must agree with the model.

## Verify before handing off

- Run the focused checks above. For a bug fix, show that the regression test fails before the fix and passes afterward.
- For shared code changes run `pnpm test`, `pnpm typecheck`, `pnpm check:reproducible` and `pnpm check:studio`. For visual changes, [compare the same lesson before and after](docs/FOUNDATION.md#check-a-migration) and explain any differences.
- Preserve old receipts and reviews. Changed HTML needs fresh verification before publication. Never update a digest just to pass a test.
- Report what changed, which checks ran and any gaps. See [CI](.github/workflows/ci.yml) for the full release checks.
