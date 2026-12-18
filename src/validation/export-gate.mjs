// Validated offline export gate (Milestone 5.0).
// Inspects standalone HTML artifacts (Studio, Declarative Spec, or Codebase Visualizer)
// for offline self-containment, privacy/secret hygiene, and embedded digest integrity.
// Never executes exported HTML.
import { createHash } from "node:crypto";
import { extractStudioConfigFromHtml } from "../contracts/embedded.mjs";

export const EXPORT_RECEIPT_SCHEMA = "visualize.export-receipt/1";

const EXTERNAL_ASSET_RE = /<(?:script|link|img|iframe|audio|video|source)\b[^>]*(?:src|href)\s*=\s*["']https?:\/\//i;
const PRIVATE_KEY_RE = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;
const TOKEN_PATTERNS = [
  { name: "github-classic-token", re: /\bghp_[A-Za-z0-9]{20,}\b/ },
  { name: "github-fine-grained-token", re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: "aws-access-key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "api-secret-key", re: /\bsk-(?:live|proj|ant|test)-[A-Za-z0-9_-]{16,}\b/ },
];
const LOCAL_PATH_RE = /(?:\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+\\)/;

function extractCodebaseReport(html) {
  const m = /<script\s+id="data"\s+type="application\/json">([\s\S]*?)<\/script>/i.exec(html);
  if (!m) return null;
  try {
    const parsed = JSON.parse(m[1]);
    if (parsed && typeof parsed === "object" && parsed.graph && typeof parsed.sha256 === "string") {
      return parsed;
    }
  } catch {
    return { _parseError: true };
  }
  return null;
}

export function validateExportArtifact(input, { allowLocalPaths = false } = {}) {
  const bytes = Buffer.isBuffer(input) ? input : Buffer.from(String(input ?? ""), "utf8");
  const html = bytes.toString("utf8");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const errors = [];
  const warnings = [];

  // 1. Offline self-containment
  const hasExternalAsset = EXTERNAL_ASSET_RE.test(html);
  if (hasExternalAsset) {
    errors.push({ code: "EXTERNAL_NETWORK_ASSET", message: "Exported HTML loads an external HTTP(S) asset and is not offline self-contained." });
  }
  const offlineSafe = !hasExternalAsset;

  // 2. Privacy & secret scan
  let privacyClean = true;
  if (PRIVATE_KEY_RE.test(html)) {
    privacyClean = false;
    errors.push({ code: "PRIVATE_KEY_LEAK", message: "Exported HTML contains a PEM private key block." });
  }
  for (const { name, re } of TOKEN_PATTERNS) {
    if (re.test(html)) {
      privacyClean = false;
      errors.push({ code: "CREDENTIAL_LEAK", message: `Exported HTML contains a potential credential (${name}).` });
    }
  }
  if (!allowLocalPaths && LOCAL_PATH_RE.test(html)) {
    privacyClean = false;
    errors.push({ code: "LOCAL_PATH_LEAK", message: "Exported HTML contains a local absolute user filesystem path." });
  }

  // 3. Kind & embedded digest / structure verification
  let kind = "unknown";
  let digestVerified = false;
  let metadata = {};

  const codebase = extractCodebaseReport(html);
  if (codebase) {
    kind = "codebase";
    if (codebase._parseError) {
      errors.push({ code: "CORRUPT_REPORT_DATA", message: "Embedded codebase report JSON could not be parsed." });
    } else {
      const { sha256: embeddedSha, ...rest } = codebase;
      const expected = createHash("sha256").update(JSON.stringify(rest)).digest("hex");
      if (expected !== embeddedSha) {
        errors.push({ code: "REPORT_DIGEST_MISMATCH", message: "Embedded codebase report SHA-256 does not match its payload." });
      } else {
        digestVerified = true;
      }
      if (!/connect-src\s+'none'/i.test(html)) {
        warnings.push({ code: "MISSING_CSP_CONNECT_NONE", message: "Codebase export lacks connect-src 'none' CSP directive." });
      }
      const hasRawSource = Object.values(codebase.graph?.units ?? {}).some(u => u && (typeof u.source === "string" || typeof u.code === "string"));
      if (hasRawSource) {
        privacyClean = false;
        errors.push({ code: "RAW_SOURCE_INCLUDED", message: "Codebase report embeds raw source bodies instead of metadata only." });
      }
      metadata = {
        mode: codebase.mode ?? "comparison",
        headCommit: codebase.graph?.head?.commit ?? null,
        baseCommit: codebase.graph?.base?.commit ?? null,
        fileCount: codebase.graph?.files?.length ?? 0,
        hasTrace: Boolean(codebase.trace),
        reportSha256: embeddedSha,
      };
    }
  } else {
    try {
      const config = extractStudioConfigFromHtml(html);
      kind = config.specVersion || html.includes("STUDIO_SPEC") ? "spec-studio" : "studio";
      if (!config.sceneId || !Array.isArray(config.steps) || !config.steps.length) {
        errors.push({ code: "INVALID_STUDIO_CONFIG", message: "Embedded STUDIO_CONFIG lacks sceneId or steps." });
      } else {
        digestVerified = true;
      }
      if (!config.evidence) {
        warnings.push({ code: "MISSING_EVIDENCE", message: "Lesson HTML does not embed an evidence block." });
      }
      metadata = {
        sceneId: config.sceneId,
        title: config.title ?? null,
        engine: config.engine ?? null,
        mode: config.mode ?? null,
        sessionVersion: config.sessionVersion ?? null,
        stepCount: config.steps?.length ?? 0,
        evidenceVersion: config.evidence?.version ?? null,
        domain: config.evidence?.domain ?? "general",
      };
    } catch {
      errors.push({ code: "UNRECOGNIZED_EXPORT", message: "HTML is neither a valid Visualize Studio/Spec artifact nor a Codebase Visualizer report." });
    }
  }

  return {
    schema: EXPORT_RECEIPT_SCHEMA,
    ok: errors.length === 0,
    kind,
    sha256,
    bytes: bytes.length,
    offlineSafe,
    privacyClean,
    digestVerified,
    metadata,
    warnings,
    errors,
  };
}
