// One namespace for lesson slugs. Preserve existing flat projects and avoid
// silently building or publishing the wrong one if two paths share a slug.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const groups = ["studio", "legacy"];

export function projectPath(root, slug, group) {
  if ((group !== undefined && !groups.includes(group)) || typeof slug !== "string" ||
      !/^[a-z0-9][a-z0-9_-]*$/i.test(slug) || groups.includes(slug.toLowerCase())) {
    throw Error("Invalid or reserved project slug: " + slug);
  }
  const base = join(root, "examples");
  const matches = [];
  for (const parent of [base, ...groups.map(g => join(base, g))]) {
    if (!existsSync(parent)) continue;
    for (const name of readdirSync(parent)) {
      if (name.toLowerCase() !== slug.toLowerCase()) continue;
      if (name !== slug) throw Error("Project slug differs only by case: " + name);
      matches.push(join(parent, name));
    }
  }
  if (matches.length > 1) throw Error("Duplicate project slug: " + matches.join(", "));
  if (group && matches[0] && groups.some(g => g !== group && matches[0] === join(base, g, slug))) {
    throw Error("Project already belongs to another group: " + matches[0]);
  }
  return matches[0] ?? join(base, group ?? "studio", slug);
}

export function projectDirs(root) {
  const base = join(root, "examples");
  const projects = new Map();
  for (const group of ["", ...groups]) {
    const parent = join(base, group);
    if (!existsSync(parent)) continue;
    for (const entry of readdirSync(parent, { withFileTypes: true })) {
      if (!entry.isDirectory() || (!group && groups.includes(entry.name))) continue;
      const path = join(parent, entry.name);
      if (!existsSync(join(path, "build.mjs")) && !existsSync(join(path, "scene.ts"))) continue;
      const key = entry.name.toLowerCase();
      if (projects.has(key)) throw Error("Duplicate project slug: " + projects.get(key) + ", " + path);
      projects.set(key, path);
    }
  }
  return [...projects.values()].sort();
}
