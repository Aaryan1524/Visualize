# Enrolling the first reviewers

The project owner confirms identity, qualifications and independence outside the submitted lesson. Ask each reviewer to run the following locally in a trusted checkout. They should keep the owner-only private key outside the repository and never send it to anyone.

```sh
node scripts/reviewer.mjs keygen ~/.visualize-review.key
```

Collect only the printed public key, fingerprint, chosen public name, areas of expertise, consent to attribution and an independent way to verify identity. Compare the fingerprint in a separate conversation. Add a row to the `reviewers` array in `trust/reviewers.json` through a separate maintainer-reviewed change. The registry ships empty.

```json
{
  "id": "stable-person-id",
  "publicKey": "<Ed25519 public PEM>",
  "domains": ["schwarzschild"],
  "roles": ["conceptual", "maintainer"],
  "validFrom": "2026-12-01T00:00:00Z",
  "expires": "2027-12-01T00:00:00Z",
  "revoked": false
}
```

Register each public key once and use arrays of exact role and domain identifiers. Use one stable ID per person even across key rotations. Register a second independent person as `visual` for the same domain. Check the author is neither signer. Restrict changes to trust files and the checker to trusted maintainers in branch protection. Set `revoked` true on compromise or withdrawal and rebuild the catalogue. Recheck memberships before renewal. The registry establishes trust in people. Signatures prove control of their registered keys.

## Prepare an offline review packet

Build a packet from the exact HTML you want reviewed. Use a new output path. Supply `--sources <dir>` when you have the pinned text and `--review <review.json>` when checking a prior record. With no `--out`, the command prints the same inventory as JSON. It reads the embedded lesson data without executing the lesson or fetching sources.

```sh
node scripts/review-packet.mjs dist/schwarzschild.html --out dist/physics-review.html
```

1. Check **Scope and trust**. Compare the HTML fingerprint, the cited revision and recheck dates. The registry count covers eligible people at packet creation. It cannot establish their independence from the author. A missing review or a changed digest needs a new review.
2. Open each cited claim and select its original UTF-8 text file. The page normalizes whitespace and Unicode as the verifier does. It shows surrounding text only when the complete file matches its pin. Check the excerpt in the original, including repeated occurrences, exceptions, dates, units, direction of causation and plausible counterexamples. If support is missing, record the blocker. A source that was checked during packet creation still needs to be read by the reviewer.
3. Inspect the linked lines and all variants. Check the actual lesson separately for omitted assertions, imagery, timing, speech and misleading scale. Recompute the reference cases before revealing the expected results. The benchmark lists registered expectations. Run the browser QA to exercise them.
4. Save the notes and keep them private until ready to share. The JSON contains the entries you type, bound to the exact HTML and benchmark. No source files, keys, signatures or pass status are copied. Load notes to continue later. The following command checks the completed conceptual fields and exact source matches. Missing or stale inputs, blocked claims and insufficient citation support fail this check.

```sh
node scripts/review-packet.mjs dist/schwarzschild.html --check-notes notes.json --sources examples/schwarzschild/.sources
```

The conceptual reviewer can transfer the four fields inside `conceptual` into the matching review brief. Complete the summary, blockers and overall decision independently. A draft or a successful note check confers no approval. Rebuild the packet after any HTML or benchmark change. Run the full verification and signing steps below.

## Review one lesson

Run the review workflow in [the evidence guide](../references/evidence.md). The conceptual reviewer fills `meaning` per claim/source pair, including conditions, surrounding context and a credible counterinterpretation. Reject changes in subject, time, direction of causality, negation or units. Resolve unsupported claims before signing. Both reviewers inspect the entire merged record and exact HTML. Transfer the record between them unchanged except for the added signatures. Each runs their own signing command locally.

```sh
node scripts/reviewer.mjs sign lesson.html review.json conceptual ~/.visualize-review.key
node scripts/reviewer.mjs sign lesson.html review.json visual ~/.visualize-review.key
node scripts/reviewer.mjs verify lesson.html review.json
```

Signatures bind the complete review including HTML digest, screenshots, model, benchmark revision and verdicts. A material edit needs both signatures again. A passing automated review can accompany a local draft. Commons and gallery badges require two registered people. Agents never enroll themselves.

## Maintain a reference benchmark

In [domains](../domains/README.md) maintain a reference implementation independent of the subject model. Define its inputs, units, expected outputs, scope and a nearby wrong answer. Recompute the expected cases from primary references, inspect the generator, and check a deliberately broken implementation before signing. Domain names are explicit. `general` has no benchmark. The cache trace and whole-percent fan split apply only to their respective example models.

```sh
node scripts/reviewer.mjs pack-brief lru-trace > trust/lru-trace.json
node scripts/reviewer.mjs pack-sign lru-trace trust/lru-trace.json maintainer ~/.visualize-review.key
node scripts/reviewer.mjs pack-verify lru-trace trust/lru-trace.json
```

A maintainer signs the exact generated cases. An unsigned pack is a regression aid. A changed case invalidates that approval. A pack endorsement does not certify individual lessons or a whole scientific discipline.
