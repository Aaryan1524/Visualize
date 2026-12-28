# Per-lesson usage

Scaffolding starts a local timer. For an existing project, start it immediately before the first development action. Use a separate directory for every deliverable. Pause while waiting for external input or switching to unrelated work. Resume in the same session. End as soon as development and QA finish, before posting, publishing or waiting for human signatures.

```sh
node scripts/studio-usage.mjs start <folder>
node scripts/studio-usage.mjs pause <folder>
node scripts/studio-usage.mjs resume <folder>
node scripts/studio-usage.mjs status <folder>
node scripts/studio-usage.mjs finish <folder> --artifact <lesson.html>
```

Deliver the generated `usage.json` next to the exact HTML. It binds the report to the file hash without modifying a reviewed document. Report all models, total tokens (cached input counted once), active elapsed time and estimated model USD. Preserve each previous receipt before starting a new generation. Never sum overlapping wall times.

If you rebuild the page after `finish`, run `finish` again in the same session. It adds the work done since the last receipt and binds the new file. If you did unrelated work in between, run `resume` first, then do the rebuild and `finish`. In a new session, use `start`. The earlier receipt is kept as `usage-<hash>.json`.

## What is counted

Only active intervals in the current session count. The timer leaves out the gap between the end of one turn and the start of the next. Quiet time during a build still counts. Use explicit pause and resume for unrelated work within a turn or when supplying external events. Avoid unrelated calls in the same session. A call is counted at the time it completed.

**Claude Code.** The tracker finds the transcript by session id and counts each API response once. Run `finish` directly in the shell, not inside another script, so the tracker can tell which agent is asking. It counts that agent, plus the subagents it started while the timer was running. To choose the subagents yourself, name each one with `--worker <agent-id>`. Then only those are counted, and the receipt says how many others were left out. A subagent that started before the timer must be named. Claude Code writes its log a moment late, so `start`, `status` and `finish` wait up to 3 seconds for the reply that called them. If it does not appear, `notes` says that the latest reply may be missing and which agent the receipt covers. Run the command again a little later. Claude Code's own background calls, such as compacting the conversation or summarizing a web page, are not counted.

**Codex.** The tracker reads the current thread. For each dedicated reviewer (including any follow-up turns) add `--worker <thread-id>` to finish. The tracker validates parentage and combines their calls once using the union of active intervals.

**Any other host, such as Antigravity.** The tracker cannot read a log, so the receipt gives the time and says that usage is unknown. If the host shows you its own numbers, pass `--events file.json`: an array with `at` (epoch milliseconds), `model`, `input`, `cached`, `output` and `total` for each request. `input` includes cached tokens and cache writes. If there were cache writes, add `writes`, split into `writes5m` and `writes1h`. Never make up numbers for this file.

## What the cost means

The cost is what the same tokens would cost at the provider's public API prices. It is not a bill. Someone on a subscription does not pay per token. Say this when you report the cost.

Prices are in `scripts/lib/usage-prices.mjs`, copied from [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) and [OpenAI](https://developers.openai.com/api/docs/pricing) with the date they were read. Cache reads, 5-minute and 1-hour cache writes, long prompts, Claude fast mode and US-only inference have their own prices. A model at a different price gets its own row with a `tier`.

- `estimatedUsd` is `null` when any model has no known price. Its tokens still count, and `costUnknown` gives the reason.
- `partialUsd` appears when only some models have a price. Report it as a partial cost, never as the total.
- `notes` holds anything else the reader must know. Repeat it in your report.

Billing plans, discounts, paid tools and local speech are outside this estimate. The receipt never contains session ids, prompts, replies or file paths from a transcript.
