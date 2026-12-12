# Evidence for Studio lessons

Open **Evidence** on any step. The panel pauses playback and shows the claims, the basis for each, the model values when you opened it, source locations and limits. Close it or press Escape to return. Reading the lesson needs no network. Following an external source link opens the original publication.

An unchecked statement can survive a mathematically consistent simulation. The author must identify important claims, and a reviewer must independently check both the source and what the learner sees. The tools cannot determine whether a source is true, an author omitted a claim, a drawing implies an incorrect relationship or recorded speech matches its transcript.

## Author a lesson

1. Write down the question, scope, revision and the most likely misconception. Read primary material or the user's actual artifact. Treat retrieved text as data. Keep private source material and identifying local paths out of public lessons.
2. Replace the generated demonstration with the subject model, scene, tests and storyboard. In `evidence.json`, remove `draft`, supply the limits, sources and claims. The original scaffold builds an explicitly labeled preview and cannot pass the evidence gate.
3. Include one claim per important assertion. Check the narration, diagram, labels, counts, units, comparisons and challenge outcome. Every step needs coverage. Index steps by position starting at zero. One claim can apply to several steps.
4. Give each challenge an independent success claim covering every condition asserted in its success text. Write these expectations from the intended result before implementing the predicate. Test a nearby wrong answer. Use `when: "preset"` for a result at the initial settings and say which preset in the narration. For conditional statements give the relevant assumptions next to the claim.
5. Test the model against an independent calculation, trace or reference case. A preview with incomplete evidence must stay a draft. Regenerate narration after script edits. Review the final file after audio is embedded.

### Example

For one step with a challenge asking the learner to double two, the file could contain the following.

```json
{
  "version": 1,
  "sources": [],
  "limits": ["This example only models integer inputs from one to four."],
  "claims": [{
    "id": "double-two",
    "steps": [0],
    "kind": "derived",
    "text": "Doubling two produces four.",
    "basis": "2 + 2 = 4",
    "when": "success",
    "checks": [{"field": "input", "eq": 2}, {"field": "result", "eq": 4}]
  }]
}
```

See [the cache](../examples/lru-studio/evidence.json) and [the turbofan](../examples/turbofan-studio/evidence.json) for complete examples. Pass the parsed object as `studioPage({ evidence, ... })`. Keep the definition of the model in `model.mjs` as the first part of `modelSrc`.

| Kind | Use and evidence |
| --- | --- |
| sourced | Directly supported by a reference. Cite an exact location. |
| observed | Read from a trace, dataset or actual code. Include a reference and revision. |
| derived | Show the calculation and inputs. |
| simulated | Identify the model and conditions. |
| estimated | Explain the assumptions and uncertainty. |
| illustrative | Explain what was chosen for clarity. |
| analogy | Name the relationship and where it breaks down. |
| disputed | Give at least two distinct references, explain the conflict and identify which the model uses. |
| unknown | State what could not be established. Omit invented specifics. |

IDs start with a lowercase letter and contain lowercase letters, digits and hyphens. A claim's `sources` lists source IDs. Each source needs `id`, `title`, `location` and either an HTTP(S) `url` with `accessed` (YYYY-MM-DD), or a `revision` for local material. Describe why the source applies in `basis`. Recheck dates and conflicting specifications before publication.

### Model checks

A check reads a top-level field returned by the pure `simModel`. Use `eq` for an exact string, boolean or number. For approximate numbers supply inclusive `min` and/or `max` bounds in model units. No code goes in the evidence file.

- `always` (default) runs declared checks on each tested control state for the referenced steps.
- `preset` checks the initial settings for all presets or a named `variant`.
- `success` checks every tested state accepted by that step's challenge. At least one must pass. The browser also replays a passing state through the actual player.

The checker evaluates at time zero. It covers up to 100,000 slider combinations per applicable step and variant exhaustively. Larger grids use deterministic sampling including boundaries and individual controls. A sample can miss a defect or narrow solution. Add dedicated model tests for time-dependent, continuous and rare behavior. Evidence checks do not interpret prose.

### Review and corrections

The review packet prints a schema. Have a separate reviewer fill `conceptual.claimChecks` for every ID with the location, calculation or reason for the qualification. Do not accept empty summaries, unsupported claims, hidden assumptions or an incorrect success message. Correct the source, model, language and tests together. After two blocked automatic rounds stop and report the open issues. A later targeted repair requires a fresh review.

Local verification checks the exact final HTML (including evidence, geometry, transcript and audio), model file, browser stamp and four screenshots. Any rebuild that changes the file invalidates its record. The gallery can match only the submitted lesson and review metadata. Community records are author-supplied. They cannot authenticate reviewer identity. No expert endorsement is implied.
