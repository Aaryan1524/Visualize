// Publication is stronger than a technical export check. Use the trusted
// compiler and local registry, never code or a key supplied by the page.
import { compileSpecToStudio } from "../spec/compile.mjs";
import { registry, fingerprint } from "../review/attestation.mjs";
import { inspectReview } from "../review/status.mjs";
import { validateExportArtifact } from "./export-gate.mjs";

const login = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
function identity(id) {
  return typeof id === "string" ? id.normalize("NFKC").trim().toLowerCase() : "";
}

export function validateSpecPublication(input, { spec, recordBytes, author } = {}) {
  const bytes = Buffer.from(input);
  const receipt = validateExportArtifact(bytes);
  const { summary: review, proof } = inspectReview(bytes, recordBytes);
  const errors = [...receipt.errors];
  const fail = (code,message) => errors.push({code,message});
  if (receipt.kind !== "spec-studio") fail("SPEC_REQUIRED","Publication requires a declarative spec page.");
  if (!review.authenticated) fail("REVIEW_REQUIRED",review.why);
  else {
    const signedAuthor = JSON.parse(recordBytes.toString("utf8")).publicationAuthor;
    if (typeof signedAuthor !== "string" || !login.test(signedAuthor) ||
        (author !== undefined && identity(author) !== identity(signedAuthor))) {
      fail("AUTHOR_MISMATCH","The signed publicationAuthor must match the submitting GitHub login.");
    } else {
      const signerKeys = new Set(proof.approved.map(signer => signer.keyId));
      const owners = registry().filter(owner => signerKeys.has(fingerprint(owner.publicKey)));
      if (owners.length !== signerKeys.size) fail("REGISTRY_CHANGED","Refresh the trusted reviewer registry.");
      const accounts = owners.map(owner => identity(owner.github ?? owner.id));
      if (new Set(accounts).size !== owners.length || accounts.some(account => !login.test(account))) {
        fail("REVIEWER_IDENTITY","Register distinct GitHub logins for the reviewers.");
      }
      if (accounts.includes(identity(signedAuthor)) || owners.some(owner => identity(owner.id) === identity(signedAuthor))) {
        fail("AUTHOR_REVIEW","The submitting author cannot sign either review.");
      }
    }
  }
  // Reject even a signed preview with edited badges. Only the locally rebuilt
  // artifact is an acceptable publication candidate.
  if (!errors.length) {
    try {
      const expected = Buffer.from(compileSpecToStudio(spec,{strictVisual:true}));
      if (!expected.equals(bytes)) fail("STRICT_REBUILD_MISMATCH","HTML differs from the exact strict build.");
    } catch (err) {
      fail("STRICT_REBUILD_FAILED","Strict build failed. " + err.message);
    }
  }
  const ok = errors.length === 0;
  return {
    ...receipt, ok, releaseApproved:ok, review, errors,
    warnings:receipt.warnings.filter(w => !ok || w.code !== "HUMAN_REVIEW_PENDING"),
  };
}

// Commons receives the standalone page. Its original spec is embedded as
// JSON, and the exact byte comparison above also verifies the surrounding HTML.
export function verifyCommonsSpec(bytes, recordBytes, author) {
  const match = bytes.toString("utf8").match(/globalThis\.STUDIO_SPEC = (\{[^\r\n]*\});\r?\n/);
  if (!match || !author) throw Error("Missing embedded spec or Commons author.");
  const receipt = validateSpecPublication(bytes,{spec:JSON.parse(match[1]),recordBytes,author});
  if (!receipt.ok) throw Error(receipt.errors.map(e => e.message).join(" "));
  return receipt;
}
