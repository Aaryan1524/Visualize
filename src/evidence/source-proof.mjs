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
export function verifySources(evidence, dir) {
  const errors = [], report = [];
  for (const s of evidence.sources) {
    if (!dir || !/^[a-z][a-z0-9-]{0,79}$/.test(s.id)) throw new Error("Provide --sources with a text snapshot per source ID");
    const file = join(dir, s.id + ".txt");
    let body;
    try {
      const stat = lstatSync(file);
      if (!stat.isFile() || stat.size > 16 * 1024 * 1024) throw new Error("expected a regular text file up to 16 MiB");
      body = normalizeSource(new TextDecoder("utf-8", {fatal:true}).decode(readFileSync(file)));
    } catch (err) { errors.push(s.id + " snapshot unavailable (" + err.message + ")"); continue; }
    const sha256 = sourceHash(body);
    if (!body || s.sha256 !== sha256) errors.push(s.id + " source changed. Inspect affected claims before repinning. Current SHA-256 " + sha256);
    for (const c of evidence.claims.filter(c => c.sources?.includes(s.id))) {
      const quote = normalizeSource(c.passages?.[s.id] ?? "");
      const start = body.indexOf(quote);
      if (!quote || start < 0) errors.push(c.id + " passage absent from " + s.id);
      else report.push({ claim: c.id, source: s.id, sha256, offset: start });
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return report;
}
