# Working on Visualize

Read the row for your task first. For lesson generation, follow [SKILL.md](SKILL.md).
Use Node 24+ and pnpm 11. Install with `pnpm install --frozen-lockfile`. Browser checks require Chrome.

| Task | Start here | First check |
|---|---|---|
| Choose an engine or scaffold | `src/studio/router.mjs`, `scripts/new-studio.mjs` | `node --test src/studio/router.test.mjs scripts/new-studio.test.mjs` |
| Change 3D rendering | `src/studio/engine-a.ts` | `node --test src/studio/engine-a*.test.ts` |
| Change diagram layout | `src/studio/engine-c.ts` | `node --test src/studio/engine-c.test.ts` |
| Change the player | `src/studio/director.mjs` | `node --test src/studio/director.test.mjs` |
| Update evidence or review rules | [Evidence guide](references/evidence.md), [reviewers](trust/README.md) | `node --test scripts/evidence.test.mjs scripts/trust.test.mjs scripts/studio-review.test.mjs` |
| Update the site | `scripts/build-site.mjs`, `gallery/assets/` | `node scripts/build-site.mjs --check` then build and inspect |
| Verify compatibility | `test/fixtures/foundation/v4.json` | `node --test scripts/foundation.test.mjs` |

## Invariants

- Keep the v4 imports and CLI commands working. Keep models deterministic. UI, spoken results and challenges must agree with the model.
- Preserve offline playback. Never load Node dependencies in the browser runtime. Keep local source excerpts and private keys out of exports.
- Fix causes of failures. Preserve old receipts and reviews when output changes. New HTML needs fresh verification before it can inherit any public approval.
- Test changes at the smallest relevant boundary first. For shared changes run `pnpm test`, `pnpm typecheck`, `pnpm check:reproducible` and `pnpm check:studio`. See [CI](.github/workflows/ci.yml) for all release checks.
- Include a regression case for each behavior fix. Report the baseline, the paths changed, what ran and anything still unverified.
