// Finds the files that belong to a declarative spec.
import { existsSync, readFileSync, statSync } from "node:fs";
import { notFetched } from "../../src/sdk/media.mjs";

/** Read one JSON file of a sensible size. */
export function readJson(file, limit = 512 * 1024) {
  const stat = statSync(file);
  if (!stat.isFile() || !stat.size || stat.size > limit) throw new Error("Expected a regular JSON file up to " + limit + " bytes.");
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file)));
}

// A custom scene sits beside its spec as <name>.scene.mjs unless --scene names it.
export function sceneFor(spec, file, chosen) {
  if (spec?.visual?.view !== "scene") return chosen ?? null;
  const scene = chosen ?? file.replace(/(\.spec)?\.json$/, ".scene.mjs");
  if (!existsSync(scene)) throw Error("Scene module not found: " + scene + ". Name it with --scene.");
  return scene;
}

// Recordings sit beside the spec as <name>.voice.json unless --voice names them.
export const voicePath = (file, chosen) => chosen ?? file.replace(/(\.spec)?\.json$/, ".voice.json");

export function voiceBeside(file, chosen) {
  const voice = voicePath(file, chosen);
  if (!existsSync(voice)) { if (chosen) throw Error(notFetched(voice) ?? "Voice file not found: " + voice); return null; }
  return readJson(voice, 24 * 1024 * 1024);
}
