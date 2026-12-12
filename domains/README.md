# Reference cases

Each directory owns independent inputs and expected outputs for one model. Keep subject knowledge here. The browser runner, signatures and validity checks live in [the review module](../src/review/benchmarks.mjs).

| Identifier | Scope | Useful negative control |
|---|---|---|
| lru-trace | Recency order, hits and evictions on the specified trace | Reverse the order |
| turbofan-split | Rounded percentages for this lesson's teaching curve | Swap fan and core percentages |
| schwarzschild | Radius in km for the rounded solar coefficient at three elevations | Substitute a diameter or let the angle change radius |

To add a subject, create a pure function returning fresh JSON cases. Each has a params object with control IDs and an expected object with model fields. Specify units and validity limits. Derive answers independently of the code under test. Include a boundary and a plausible incorrect result in the tests. Register the generator explicitly in [index.mjs](index.mjs) and use the same ID in the lesson's evidence.domain field.

Only trusted code from this checkout supplies generators. No directory scanning, lesson imports or automatic registration. Changing an existing case changes the pack digest. Follow [reviewer enrollment](../trust/README.md) for independent approval. A passing regression test covers only the fields and scenarios it exercises.
