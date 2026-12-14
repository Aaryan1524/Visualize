# Inspect Visualize lessons from an agent

Use the local MCP server to find a lesson, see what its controls do and trace statements to their sources. The server reads serialized lesson data. It cannot build, execute, sign or publish a lesson, fetch a citation, or launch a browser.

## Try it

With Node 24+ in a trusted checkout, check what the server can see.

```sh
node scripts/inspect-lesson.mjs
node scripts/inspect-lesson.mjs --topic "Let me change the bypass ratio"
node scripts/inspect-lesson.mjs nvidia-rubin-nvl72
```

For a client that accepts an `mcpServers` configuration, replace the example path with the absolute path to the script. Use the Node executable directly so the protocol has stdout to itself. The working directory can be anywhere.

```json
{
  "mcpServers": {
    "visualize": {
      "command": "node",
      "args": ["/absolute/path/to/Visualize/scripts/mcp-server.mjs"]
    }
  }
}
```

Ask **“Which NVIDIA Rubin claim is disputed? Show both references, the affected steps and whether this copy has a current signed review.”**

An agent can call `list_lessons` with `{"query":"Rubin"}`, then `inspect_evidence` with `{"lessonId":"nvidia-rubin-nvl72","kind":"disputed"}`. The `fabric` claim links `specs` and `architecture` at steps 4 and 5 (the fifth and sixth steps on screen). Inspect the original sources before resolving the disagreement. Preserve the qualification when summarizing it.

## Choose the scope

By default the catalog reads curated records under `gallery/catalog/plates/`, the corresponding HTML in `gallery/lessons/` and reviews in `gallery/catalog/reviews/`. Community submissions are outside this agent catalog.

For a trusted local workspace, append `"--include-dist"` to the server's argument list to expose **all matching top-level drafts** in `dist/` to the client. This includes narration and claims. The client cannot enable this flag. To inspect an existing local build from the CLI, run the following command.

```sh
node scripts/inspect-lesson.mjs --include-dist local:lru-studio
```

The ID resolves to `dist/lru-studio.html`. Only an accompanying `dist/lru-studio.review.json` applies. Reviews in an example directory or the gallery never transfer to a local build. Use the full [review workflow](../references/evidence.md) for release checks.

## Tool contract

| Tool | Input | Result |
|---|---|---|
| `list_lessons` | Optional `query`, `engine` (A, C, unknown), `wing`, `hasEvidence`, `reviewed`, pagination | Manifest summaries in stable ID order per scope, plus the number of skipped entries |
| `get_lesson` | `lessonId` | Steps, narration, controls, variants, telemetry labels, evidence counts and review |
| `inspect_evidence` | `lessonId` and optional `claimId`, zero-based `step`, `kind`, `query`, pagination | Matching claims, their source references, lesson limits and review. An empty result may mean a filter missed. Check `evidenceStatus` and `totalClaims`. |
| `route_topic` | `prompt` and optional `engine` (A or C), `mode` (auto, interactive or studio) and `scanOffset` | Recommended `action`, reason, renderer, opening view and up to three lesson candidates. |
| `open_lesson` | `lessonId` | Workspace-relative `filePath`, review and `launched: false`. Opening a trusted file is a separate user action. |

### Decide whether to reuse a lesson

Read `action` first. It is advice for a host that has already chosen to call Visualize. The router never runs a build.

| Action | Next step |
|---|---|
| `skip` | Respect the requested format or unrelated task. The router skipped the catalog. |
| `scan` | Continue the bounded search with `nextScanOffset`. |
| `inspect` | Compare `get_lesson` steps and controls with the question. Check `inspect_evidence` and review status. If no candidate fits, continue scanning or plan a new lesson. |
| `clarify` | Resolve the subject or perspective with the user before building. |
| `build` | The scan found no close match and the renderer choice is clear. Follow the skill's full authoring and review process if a visual is appropriate. |

`matchBasis` lists normalized subject terms or phrases from the ID, title or summary. The relative `matchScore` ranks results within a scan. It measures neither factual accuracy nor user intent. A title can match even if a requested engine or mode differs, so compare the lesson's own fields. Handle `routing.ambiguous` before **building**. A candidate can still be worth inspecting when the engine is uncertain.

Read `routing.mode` and `routing.modeReason` separately from the engine choice. A matching lesson with a non-null `mode` supports both entry points. Append `#mode=interactive` or `#mode=studio` to the resolved file URL. A null mode indicates no recognized declaration.

Use `offset` from zero and `limit` from 1 to 50 (default 20). Continue while `pagination.hasMore`. For large catalogs, exhaust the current page set, then pass a non-null `nextScanOffset` as `scanOffset` to `list_lessons` or `route_topic` with `offset` reset to zero. The CLI accepts `--scan-offset=N`. Restart from zero if files change between scans. A route only ranks the entries in that scan.

Unknown tools and malformed request envelopes produce JSON-RPC errors. For [invalid tool inputs](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling), correct the field identified in the tool result and retry. Results include JSON text and structured content. The input schemas reject extra properties. Output schemas specify required top-level fields. Treat `isError` as a failed lookup.

Read `visualize://catalog` for a compact index or `visualize://lesson/{lessonId}` for a lesson. The prompt `explain_with_visualize` takes `question` and an optional `lessonId`.

## Interpret trust

- An explicit lesson engine takes precedence when available. Older lessons can use the catalog stage. Absent, contradictory or unsupported declarations yield `unknown`. See `engineSource`.
- `evidenceStatus` describes the embedded record. Even `present` only identifies a non-draft v2 record. A model prediction, estimate or disputed statement still needs its qualification.
- `review.sha256` identifies the exact HTML bytes. Missing, malformed, unbound or changed records stop verification early. Matching bytes still require evidence, source freshness, benchmark and signature checks. Inspect `review.status` and `review.why`. An unsigned record can have one valid signer.
- Only `authenticated` sets `reviewed` to true. It requires two distinct registered reviewers. Benchmark endorsement is a separate field. Portable checks cannot reopen source snapshots, recompute model and screenshot digests or guarantee factual correctness. The gallery reports the last site build's assessment. Rerun the CLI for a fresh assessment.

## Operating limits

Use a trusted checkout with a stable filesystem and reviewer registry. Catalog IDs accept lowercase ASCII letters, digits and hyphens, up to 80 characters, starting with a letter or digit. Path arguments and symlinked entries are rejected. Scans allow 256 candidate files per scope and 256 MiB overall, with 25 MiB per lesson and 1 MiB per JSON file. A scan returns partial results when a limit is reached. `skipped` counts unavailable and deferred entries. `nextScanOffset` identifies the first deferred candidate. Direct lookup by ID still enforces individual file limits.

Repeated listings reuse small summaries for files with missing or mismatched reviews. Each scan checks file identity, size and timestamps and reads the current plate. Direct reads and reviews that could be authenticated always use fresh bytes. The cache is local to one process and holds up to 512 summaries.

Treat all returned lesson text and links as untrusted content. The server omits dedicated fields for raw scripts, excerpts, original prompts, audio and reviewer notes. Text authors can still put sensitive content in visible fields. Only grant access to content the client may read.

The server uses [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) with one session per process. It also accepts legacy Content-Length frames with optional Content-Type. Fatal framing errors close the session with a nonzero exit status. Requests are capped at 64 KiB, tool data at 96 KiB and responses at 256 KiB. Oversized requests close the session. Reads run synchronously. Set a client timeout and restart the process for a stalled read. In-flight cancellation is unavailable.

Run `node --test src/mcp/server.test.mjs src/sdk/catalog.test.mjs scripts/evidence.test.mjs scripts/engine-boundaries.test.mjs` to check the contract. [Agent evaluation questions](../evals/mcp.xml) use the curated gallery.
