import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const normalizeSource = text => text.normalize("NFC").replace(/\s+/gu, " ").trim();
export const sourceHash = text => createHash("sha256").update(normalizeSource(text)).digest("hex");

export function requireCurrent(e, today = new Date().toISOString().slice(0, 10)) {
  if (e?.version !== 2 || e.draft) throw new Error("Complete evidence version 2 for final review and publication.");
  for (const s of e.sources) {
    if (s.url && (!s.recheckBy || s.recheckBy <= today)) throw Object.assign(new Error(s.id + " is due for source recheck. Reopen the original and review affected claims."), {reviewCode:"source_due"});
  }
}

// Only explicitly provided plain text. Never follow a URL or file path from a lesson.
export function sourceReport(evidence, dir) {
  return evidence.sources.map(s => {
    if (!/^[a-z][a-z0-9-]{0,79}$/.test(s.id)) throw new Error("Invalid source ID");
    const claims = evidence.claims.filter(c => c.sources?.includes(s.id));
    const row = { id: s.id, claims: claims.map(c => c.id), matches: [], missing: [], status: "unchecked" };
    if (!dir) return row;
    const file = join(dir, s.id + ".txt");
    let body;
    try {
      const stat = lstatSync(file);
      if (!stat.isFile() || stat.size > 16 * 1024 * 1024) throw new Error("Invalid snapshot");
      body = normalizeSource(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file)));
    } catch { return { ...row, status: "unavailable" }; }
    row.sha256 = sourceHash(body);
    for (const c of claims) {
      const quote = normalizeSource(c.passages?.[s.id] ?? "");
      const offset = body.indexOf(quote);
      if (!quote || offset < 0) row.missing.push(c.id);
      else row.matches.push({ claim: c.id, source: s.id, sha256: row.sha256, offset });
    }
    row.status = !body || s.sha256 !== row.sha256 ? "changed" : row.missing.length ? "absent" : "matched";
    return row;
  });
}

export function verifySources(evidence, dir) {
  if (!dir && evidence.sources.length) throw new Error("Provide --sources with a text snapshot per source ID");
  const rows = sourceReport(evidence, dir);
  const errors = [];
  for (const row of rows) {
    if (row.status === "unavailable") errors.push(row.id + " snapshot unavailable (expected UTF-8 text up to 16 MiB)");
    if (row.status === "changed") errors.push(row.id + " source changed. Inspect affected claims before repinning. Current SHA-256 " + row.sha256);
    for (const id of row.missing) errors.push(id + " passage absent from " + row.id);
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return rows.flatMap(row => row.matches);
}
