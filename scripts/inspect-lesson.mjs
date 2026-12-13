#!/usr/bin/env node
import { CatalogError, createCatalog } from "../src/sdk/catalog.mjs";

const args = process.argv.slice(2);
const ids = args.filter(a => a !== "--include-dist");
if (ids.length > 1 || ids[0]?.startsWith("-")) {
  console.error("Usage: node scripts/inspect-lesson.mjs [--include-dist] [lessonId]");
  process.exit(2);
}
try {
  const catalog = createCatalog({ includeDist: args.includes("--include-dist") });
  const result = ids.length ? catalog.load(ids[0]).manifest : catalog.list();
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error("inspect: " + (err instanceof CatalogError ? err.message : "Lesson metadata is unavailable."));
  process.exitCode = 1;
}
