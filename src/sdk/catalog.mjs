// Only the host selects a workspace. Clients supply a catalog ID, never a path.
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { inspectArtifact } from "./lesson.mjs";

const slug = /^[a-z0-9][a-z0-9-]{0,79}$/;
const MAX_JSON = 1024 * 1024;
export const MAX_LESSON_BYTES = 25 * 1024 * 1024;

export class CatalogError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function file(root, parts, maxBytes, budget) {
  let path = root;
  for (const [i, part] of parts.entries()) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(part)) throw new CatalogError("UNSAFE_PATH", "Invalid catalog entry.");
    path = join(path, part);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) return null;
    if (i === parts.length - 1 && maxBytes) {
      if (!stat.isFile() || stat.size > maxBytes) throw new CatalogError("UNSAFE_FILE", "Unsupported file or size.");
      if (budget && (budget.remaining -= stat.size) < 0) {
        throw new CatalogError("LIMIT", "Catalog scan exceeds 256 MiB. Request a single lesson.");
      }
      return readFileSync(path);
    }
    if (!stat.isDirectory()) throw new CatalogError("UNSAFE_PATH", "Expected a regular directory.");
  }
  return path;
}

export function inspectPlate(site, plate, budget) {
  const { slug: id, stage } = plate;
  if (typeof id !== "string" || !slug.test(id)) throw new CatalogError("INVALID_ID", "Invalid lesson slug.");
  const community = plate.source === "community";
  const folder = ["commons", plate._login, plate._folderSlug];
  const parts = community ? [...folder, "lesson.html"] : ["lessons", id + ".html"];
  if (plate.lesson !== parts.join("/")) throw new CatalogError("INVALID_PATH", "Lesson path must match the catalog ID.");
  const bytes = file(site, parts, MAX_LESSON_BYTES, budget);
  if (!bytes) throw new CatalogError("NOT_FOUND", "Lesson file missing.");
  const reviewBytes = file(site, community ? [...folder, "review.json"] : ["catalog", "reviews", id + ".json"], MAX_JSON, budget);
  const { config, manifest, proof } = inspectArtifact(bytes, { id, stage, reviewBytes });
  if (manifest.sceneId !== id) throw new CatalogError("ID_MISMATCH", "Lesson scene ID differs from its catalog ID.");
  const text = (value, fallback = "") => typeof value === "string" ? value : fallback;
  return { bytes, config, proof, manifest: { ...manifest, filePath: "gallery/" + plate.lesson,
    source: community ? "community" : "curated", wing: text(plate.wing), shelf: text(plate.shelf),
    title: text(plate.title, manifest.title), about: text(plate.summary) } };
}

// Published lessons are the default scope. A local file cannot inherit a
// gallery review or hide a published lesson with the same name.
export function createCatalog({ root = join(import.meta.dirname, "../.."), includeDist = false } = {}) {
  const workspace = realpathSync(root);

  function load(id, budget) {
    if (typeof id !== "string" || !/^(?:local:)?[a-z0-9][a-z0-9-]{0,79}$/.test(id)) {
      throw new CatalogError("INVALID_ID", "Use a lesson ID from list_lessons.");
    }
    const local = id.startsWith("local:");
    if (local && includeDist) {
      const name = id.slice(6);
      const bytes = file(workspace, ["dist", name + ".html"], MAX_LESSON_BYTES, budget);
      if (bytes) {
        const reviewBytes = file(workspace, ["dist", name + ".review.json"], MAX_JSON, budget);
        const { config, manifest } = inspectArtifact(bytes, { id, reviewBytes });
        return { config, manifest: { ...manifest, source: "local", filePath: "dist/" + name + ".html" } };
      }
    } else if (!local) {
      const metadata = file(workspace, ["gallery", "catalog", "plates", id + ".json"], MAX_JSON, budget);
      if (metadata) {
        const plate = JSON.parse(metadata);
        if (plate.slug !== id) throw new CatalogError("ID_MISMATCH", "Catalog filename and slug disagree.");
        const { config, manifest } = inspectPlate(join(workspace, "gallery"), { ...plate, source: "curated" }, budget);
        return { config, manifest };
      }
    }
    throw new CatalogError("NOT_FOUND", "Lesson unavailable. Use list_lessons to find an ID.");
  }

  function list() {
    const lessons = [];
    let skipped = 0;
    const budget = { remaining: 256 * 1024 * 1024 };
    const scopes = [[["gallery", "catalog", "plates"], ".json", ""]];
    if (includeDist) scopes.push([["dist"], ".html", "local:"]);
    for (const [parts, ext, prefix] of scopes) {
      const dir = file(workspace, parts);
      if (!dir) continue;
      const names = readdirSync(dir).filter(n => n.endsWith(ext)).sort();
      if (names.length > 256) throw new CatalogError("LIMIT", "Limit this catalog to 256 files per scope.");
      for (const name of names) {
        const key = name.slice(0, -ext.length);
        if (!slug.test(key)) { skipped++; continue; }
        try { lessons.push(load(prefix + key, budget).manifest); }
        catch (err) {
          if (err.code === "LIMIT") throw err;
          skipped++;
        }
      }
    }
    return { lessons, skipped };
  }
  return { list, load: id => load(id) };
}
