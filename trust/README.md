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

Use one stable ID per person even across key rotations. Register a second independent person as `visual` for the same domain. Check the author is neither signer. Restrict changes to trust files and the checker to trusted maintainers in branch protection. Set `revoked` true on compromise or withdrawal and rebuild the catalogue. Recheck memberships before renewal. The registry establishes trust in people. Signatures prove control of their registered keys.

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
