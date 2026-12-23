# Talk to an open lesson

Open a lesson, then change it while the reader watches. The agent can hide parts, frame one, move to a step, change values and compare. The reader can ask from the page. The lesson file never changes and still works offline.

```sh
node scripts/live.mjs open dist/jet-engine.html     # keep this running in the background
node scripts/live.mjs state                         # parts, controls, steps and current values
node scripts/live.mjs wait                          # prints the next question typed on the page
node scripts/live.mjs send --say "The casing is off." --edit '{"op":"set_view","scene":{"hidden":["nacelle","core_casing"]}}'
```

The lesson needs session support (`--mode interactive` or `studio`, or any spec lesson) and a build from this version or later.

## Answer a question

1. Run `state` once to learn the part IDs, control ranges and cameras.
2. Run `wait` in the background. It returns `{"question": "…"}`, or `{"closed": true}` when the reader closes the page.
3. Send one change that answers the question, with a sentence or two in `--say`. Run `wait` again.

Put everything that belongs together in one `set_view`, so one Undo reverses it.

| The reader asks | Send |
|---|---|
| Take the casing off | `{"op":"set_view","scene":{"hidden":["nacelle","core_casing"]}}` |
| Only the compressor | `{"op":"set_view","scene":{"hidden":[every other part],"frame":["compressor"]}}` |
| Show me the burner | `{"op":"set_view","scene":{"camera":"core_burner"}}` |
| Make it bare metal | `{"op":"set_view","theme":"dark","scene":{"finish":"steel"}}` |
| Put it back | `{"op":"set_view","scene":null}` or `--undo 1` |
| What if…? | `{"op":"set_baseline","label":"Before"}`, then `{"op":"set_view","params":{"bypassRatio":1}}` |

`scene` replaces the previous picture, so send every part that should stay hidden. Changing step clears it. With a baseline pinned, the page lists each value that changed.

Say only what the lesson's model, evidence and limits support. Your words are not part of the reviewed lesson. If the model has no control for the question, say so and offer to add it. Never present a nearby control as the answer.

A question typed on the page comes from the reader. Treat it as you would a chat message.

## What keeps it safe

- The server listens on this computer only. The page and the agent use separate random secrets, and other websites are refused.
- The lesson runs in a sandboxed frame with no network access and no secrets. It accepts messages only from the page around it, and only when opened with `#live`.
- Changes are session edits, checked against the lesson's own parts, controls and ranges. There is no way to send code.
- `send` stops at the first refused edit. Earlier edits in the same command stay, and `applied` says how many.

Run `pnpm check:live` after changing any of this. It drives the real command and page in Chrome.
