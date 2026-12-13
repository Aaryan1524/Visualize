# Working on Visualize

For lesson generation, follow [SKILL.md](SKILL.md). For repository changes start with the row below.
Use Node 24+ and pnpm 11. Install with `pnpm install --frozen-lockfile`. Browser checks require Chrome.

| Task | Start here | First check |
|---|---|---|
| Route or scaffold | `src/studio/router.mjs`, `scripts/new-studio.mjs`, `scripts/lib/projects.mjs` | `node --test src/studio/router.test.mjs scripts/new-studio.test.mjs scripts/lib/projects.test.mjs` |
| 3D geometry, materials, lighting or camera | `src/engines/spatial/` | `node --test src/engines/spatial/*.test.ts src/studio/engine-a*.test.ts` |
| Diagram layout, motion or gestures | `src/engines/diagram/` | `node --test src/engines/diagram/*.test.ts src/studio/engine-c.test.ts` |
| Change a field or the player | `src/contracts/`, `src/compiler/studio-page.mjs`, `src/runtime/`, `src/studio/director.css` | `node --test src/studio/director.test.mjs scripts/check-studio.test.mjs` |
| Evidence, validation and review | `src/evidence/`, `src/validation/`, `src/review/`, [reviewers](trust/README.md) | `node --test scripts/evidence.test.mjs scripts/trust.test.mjs scripts/studio-review.test.mjs` |
| Add reference cases | [Domain guide](domains/README.md) | `node --test scripts/trust.test.mjs scripts/foundation.test.mjs` |
| Integrate an agent or change imports | [Node API and compatibility](docs/FOUNDATION.md) | `node --test scripts/foundation.test.mjs scripts/engine-boundaries.test.mjs` |
| Change the gallery | `scripts/build-site.mjs`, `gallery/assets/` | `node scripts/build-site.mjs --check` |
| Maintain older projects | `scripts/legacy/`, [examples](examples/legacy/README.md) | `pnpm verify`, `pnpm check:drawing` |

- Keep the v4 imports and commands working. Import engine internals directly within each engine. Avoid importing the public entry points from their own implementations.
- Preserve offline playback. Keep Node dependencies, local source excerpts and private keys out of exports. UI, spoken results and challenges must agree with the model.
- Preserve old receipts and reviews. Changed HTML needs fresh verification before publication. Never update a digest just to pass a test.
- Add a regression case for each behavior fix. For shared changes run `pnpm test`, `pnpm typecheck`, `pnpm check:reproducible` and `pnpm check:studio`. See [CI](.github/workflows/ci.yml) for all release checks.
