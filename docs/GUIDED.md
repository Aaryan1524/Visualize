# Replay a guided lesson

A new guided spec needs a learning loop and a data-only `learningChecks` contract. It does not need a lesson ID in the engine. The following object is the value of `learningChecks` for the [gear example](../examples/specs/gear-pair.spec.json). The [executable test](../src/validation/guided-replay.test.mjs) includes the loop and intentionally reverses the lesson steps.

```json
{
  "version": 1,
  "stages": {
    "observe": "base",
    "predict": "boost",
    "manipulate": "boost",
    "discover": "boost",
    "explain": "base",
    "test": "boost",
    "transfer": "base"
  },
  "scenarios": [
    {
      "id": "base",
      "step": "External mesh reverses speed and multiplies torque",
      "checks": [{"field":"outputTorqueNm","eq":22.5,"unit":"N*m"}],
      "accepted": false
    },
    {
      "id": "boost",
      "step": "External mesh reverses speed and multiplies torque",
      "preset": "high-torque",
      "checks": [{"field":"outputTorqueNm","eq":100,"unit":"N*m"}],
      "accepted": true,
      "choiceChecks": ["outputRpm < 0", "outputRpm > 0"]
    }
  ]
}
```

Use all seven text stages in `learningLoop`. Each stage names a scenario through `stages`. This example assumes a prediction with the options “Reverse” and “Forward” and correct index zero. Several stages may share a scenario. Observe must use the default inputs. Test must demonstrate success.

- Supply one to 64 unique scenarios. Use the exact step title after trimming. Duplicate titles are ambiguous. Start from the defaults, optionally apply a named variant via `preset`, then supply partial control overrides via `params`. Every input must be on its slider grid.
- Supply one to 32 expectations per scenario. Each `field` names an equation. Use its declared unit, trimming outer spaces. Use an empty string for dimensionless quantities. `eq` expects a finite number or null for an unavailable value. `tolerance` is absolute and defaults to zero. Derive expectations independently and justify any rounding allowance.
- To link an evidence case, set `caseId`. Its step, settings and any specified preset must agree. The evidence audit still checks the referenced case separately. Model-specific requirements such as the PID domain benchmark remain in effect.
- For each challenge provide both an accepted and a rejected scenario. Omit `accepted` on steps with no challenge. Predict and transfer choices require one boolean expression per option in `choiceChecks` on their respective scenarios. Each expression must use an equation result. Only the declared correct option may evaluate to true. Use the restricted expression language, never JavaScript.
- The schema and quality checks replay declared scenarios. The learner remains free to experiment. Replays do not drive the controls automatically.

The older unversioned pilot references remain regression checks against their original teaching text and model. Insignificant whitespace and lesson slug changes do not affect them. To author a different guide use version 1.

The shipped [queue](../examples/specs/queue-latency.spec.json) and [compound growth](../examples/specs/compound-growth.spec.json) lessons are complete guides made only of this data. Copy one as a starting point.

In Studio the guide takes a column on the right. A view that draws a plot over a 3D scene marks it with `data-plot`, so the page moves it clear. `pnpm check:spec` opens every stage and answer at four laptop sizes and fails if the guide, challenge or a label covers the model or its text.

## Review and limits

Scenario replay tests numerical consistency. The author supplies both the expected values and the answer predicates. A matching result therefore cannot establish independence, language accuracy or subject expertise. Inspect wording, choices, distractors and reference derivations using the [review workflow](EXTENDING.md#review-a-strict-build). Never treat an author-supplied scenario or passing strict build as a signed review.
