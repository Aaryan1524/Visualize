// The Stacks catalogue: one record per plate (lesson), shelved by wing and shelf.
// Shared by the site build (scripts/build-site.mjs), the Commons intake check
// (scripts/check-commons.mjs) and the publish command (scripts/publish.mjs).
//
//   gallery/catalog/taxonomy.json           wings → shelves, with call-number codes
//   gallery/catalog/plates/<slug>.json      curated plates (lesson in gallery/lessons/)
//   gallery/commons/<github>/<slug>/        community plates: plate.json, lesson.html,
//                                           preview.webp and optionally review.json
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..", "..");
export const SITE = join(ROOT, "gallery");

/** Biggest lesson file the Commons accepts while lessons are served from GitHub Pages. */
export const MAX_LESSON_BYTES = 25 * 1024 * 1024;
export const SLUG = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;
export const GITHUB_LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export function loadTaxonomy(site = SITE) {
  const tax = JSON.parse(readFileSync(join(site, "catalog", "taxonomy.json"), "utf8"));
  const wings = new Map();
  for (const w of tax.wings) wings.set(w.id, { ...w, shelves: new Map(w.shelves.map((s) => [s.id, s])) });
  return { raw: tax, wings };
}

/** Every plate record, curated then community, with the paths the site serves. */
export function loadPlates(site = SITE) {
  const plates = [];
  const dir = join(site, "catalog", "plates");
  for (const f of existsSync(dir) ? readdirSync(dir).sort() : []) {
    if (!f.endsWith(".json")) continue;
    const rec = JSON.parse(readFileSync(join(dir, f), "utf8"));
    plates.push({ ...rec, source: "curated", _file: join(dir, f) });
  }
  const commons = join(site, "commons");
  for (const login of existsSync(commons) ? readdirSync(commons).sort() : []) {
    const userDir = join(commons, login);
    if (!statSync(userDir).isDirectory()) continue;
    for (const slug of readdirSync(userDir).sort()) {
      const plateDir = join(userDir, slug);
      const file = join(plateDir, "plate.json");
      if (!statSync(plateDir).isDirectory() || !existsSync(file)) continue;
      const rec = JSON.parse(readFileSync(file, "utf8"));
      plates.push({
        ...rec,
        source: "community",
        // community files are always where the folder says, whatever the record claims
        lesson: `commons/${login}/${slug}/lesson.html`,
        preview: `commons/${login}/${slug}/preview.webp`,
        _login: login,
        _folderSlug: slug,
        _file: file,
      });
    }
  }
  return plates;
}

/** Problems with one plate record, as plain sentences. Empty means it can be shelved. */
export function validatePlate(p, tax, site = SITE) {
  const bad = [];
  const need = (k) => (typeof p[k] === "string" && p[k].trim() ? true : (bad.push(`${k} is missing`), false));
  need("slug") && !SLUG.test(p.slug) && bad.push(`slug "${p.slug}" must be 3–64 lowercase letters, digits and dashes`);
  need("title") && p.title.length > 90 && bad.push("title is longer than 90 characters");
  need("summary") && p.summary.length > 280 && bad.push("summary is longer than 280 characters");
  need("prompt") && p.prompt.length > 200 && bad.push("prompt is longer than 200 characters");
  need("added") && !/^\d{4}-\d{2}-\d{2}$/.test(p.added) && bad.push("added must be a YYYY-MM-DD date");
  const wing = tax.wings.get(p.wing);
  if (!wing) bad.push(`wing "${p.wing}" is not in catalog/taxonomy.json`);
  else if (!wing.shelves.get(p.shelf)) bad.push(`shelf "${p.shelf}" is not a shelf of ${wing.name}`);
  if (!["3d", "2d"].includes(p.stage)) bad.push('stage must be "3d" or "2d"');
  if (p.variants != null && (!Array.isArray(p.variants) || p.variants.some((v) => typeof v !== "string"))) bad.push("variants must be a list of names");
  if (p.agent != null && !["Claude Code", "Codex", "Antigravity"].includes(p.agent)) bad.push('agent must be "Claude Code", "Codex" or "Antigravity"');
  if (p.buildMinutes != null && !(Number.isFinite(p.buildMinutes) && p.buildMinutes > 0 && p.buildMinutes < 1000)) bad.push("buildMinutes must be a number of minutes");
  if (!p.author || typeof p.author.name !== "string" || !p.author.name.trim()) bad.push("author.name is missing");
  if (p.source === "community") {
    if (p.author?.github !== p._login) bad.push(`author.github must be "${p._login}", the folder it sits in`);
    if (p.slug !== p._folderSlug) bad.push(`slug must match its folder name "${p._folderSlug}"`);
  }
  const lesson = join(site, p.lesson ?? "");
  if (!p.lesson || !existsSync(lesson)) bad.push(`lesson file ${p.lesson} is missing`);
  else if (statSync(lesson).size > MAX_LESSON_BYTES) bad.push(`lesson file is ${(statSync(lesson).size / 1048576).toFixed(1)} MB; the limit is 25 MB`);
  if (!p.preview || !existsSync(join(site, p.preview))) bad.push(`preview ${p.preview} is missing`);
  return bad;
}

/** A lesson page built by Visualize carries its director and step list. */
export function isVisualizeLesson(html) {
  return /window\.__studio\s*=/.test(html) && /"tab":"[^"]*","title":"/.test(html);
}

/** The step tabs and titles inside a built lesson page. */
export function lessonSteps(html) {
  const out = [];
  const re = /"tab":"((?:[^"\\]|\\.)*)","title":"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(html))) out.push({ tab: JSON.parse(`"${m[1]}"`), title: JSON.parse(`"${m[2]}"`) });
  return out;
}

export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** The scene id a built lesson carries ("sceneId":"…"). */
export const lessonSceneId = (html) => html.match(/"sceneId":"([^"]+)"/)?.[1] ?? null;

/**
 * Whether the plate earned the Reviewed badge: both fresh reviewers passed, for this lesson.
 * The site must build from gallery/ alone, so curated proofs live in gallery/catalog/reviews/<slug>.json
 * (copied from examples/<slug>/review.json). A community plate ships review.json beside its lesson.
 * Reviews are sealed before voiceover, so the final file's hash never matches; what must match is the
 * scene the review names. A community review comes from the author's own build and is labelled so.
 */
export function reviewFor(p, site = SITE) {
  const file = p.source === "community" ? join(site, "commons", p._login, p._folderSlug, "review.json") : join(site, "catalog", "reviews", `${p.slug}.json`);
  if (!existsSync(file)) return { reviewed: false, why: "no review on file" };
  let r;
  try { r = JSON.parse(readFileSync(file, "utf8")); } catch { return { reviewed: false, why: "review.json does not parse" }; }
  if (r.conceptual?.status !== "pass" || r.visual?.status !== "pass") return { reviewed: false, why: "a reviewer did not pass it" };
  const lessonFile = join(site, p.lesson ?? "");
  const scene = existsSync(lessonFile) ? lessonSceneId(readFileSync(lessonFile, "utf8")) : null;
  if (!scene || r.sceneId !== scene) return { reviewed: false, why: `the review is for "${r.sceneId}", not this lesson` };
  return { reviewed: true, why: "both reviewers passed", byAuthor: p.source === "community" };
}

/**
 * Call numbers: WING·SHELF·NNN, numbered within the shelf by the day the plate was shelved
 * (then its order, then its slug). New plates always get the next number, so existing call
 * numbers never move as the library grows.
 */
export function assignCallNumbers(plates, tax) {
  const byShelf = new Map();
  for (const p of plates) {
    const k = `${p.wing}/${p.shelf}`;
    if (!byShelf.has(k)) byShelf.set(k, []);
    byShelf.get(k).push(p);
  }
  for (const [k, list] of byShelf) {
    const [w, s] = k.split("/");
    const wing = tax.wings.get(w), shelf = wing.shelves.get(s);
    list.sort((a, b) => a.added.localeCompare(b.added) || (a.order ?? 1e9) - (b.order ?? 1e9) || a.slug.localeCompare(b.slug));
    list.forEach((p, i) => { p.call = `${wing.code}·${shelf.code}·${String(i + 1).padStart(3, "0")}`; p.seq = i + 1; });
  }
  return plates;
}

/**
 * Community lessons are published with this policy as the first thing in <head>: everything a
 * Visualize lesson needs is inline (scripts, styles, voice, textures), so nothing may leave the page.
 */
export const OFFLINE_CSP = [
  "default-src 'none'", "script-src 'unsafe-inline' 'unsafe-eval' blob: data:", "style-src 'unsafe-inline' data:",
  "img-src data: blob:", "font-src data:", "media-src data: blob:", "connect-src data: blob:", "worker-src blob: data:",
  "form-action 'none'", "base-uri 'none'",
].join("; ");
export function offlineLesson(html) {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${OFFLINE_CSP}">`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}${meta}`) : meta + html;
}
