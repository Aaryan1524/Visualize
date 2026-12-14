#!/usr/bin/env node
import { CatalogError, createCatalog } from "../src/sdk/catalog.mjs";
import { routeTopicWithCatalog } from "../src/sdk/routing.mjs";

function usage() {
  console.error("Usage: node scripts/inspect-lesson.mjs [--include-dist] [lessonId | [--topic <question>] [--scan-offset=N]]");
  process.exit(2);
}

const args = process.argv.slice(2);
let includeDist = false, prompt, scanOffset, id;
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--include-dist") includeDist = true;
  else if (arg === "--topic" || arg.startsWith("--topic=")) {
    if (prompt !== undefined) usage();
    prompt = arg === "--topic" ? args[++i] : arg.slice("--topic=".length);
    if (!prompt?.trim() || prompt.startsWith("--") || prompt.length > 2048) usage();
  } else if (/^--scan-offset=\d+$/.test(arg)) {
    if (scanOffset !== undefined) usage();
    scanOffset = Number(arg.slice("--scan-offset=".length));
    if (!Number.isSafeInteger(scanOffset)) usage();
  } else if (!arg.startsWith("-") && !id && arg) id = arg;
  else usage();
}
if (id && (prompt || scanOffset !== undefined)) usage();

try {
  const catalog = createCatalog({ includeDist });
  const result = prompt ? routeTopicWithCatalog(catalog, { prompt, scanOffset })
    : id ? catalog.load(id).manifest : catalog.list({ scanOffset });
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error("inspect: " + (err instanceof CatalogError ? err.message : "Lesson metadata is unavailable."));
  process.exitCode = 1;
}
