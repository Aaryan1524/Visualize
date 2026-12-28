#!/usr/bin/env node
// For maintainers. Puts the finished lessons, recordings and README pictures in this checkout on the
// media branch and records them in media.json. Pushes nothing.
//
//   node scripts/media.mjs --all && node scripts/media-pack.mjs
//
// Each commit follows the last one and holds every file, so the addresses in older copies of Visualize
// keep working. The same files always give the same commit.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { inspectArtifact } from "../src/sdk/lesson.mjs";
import { ROOT, readMedia } from "../src/sdk/media.mjs";
import { isMain } from "./lib/main.mjs";

// .gitignore lists the same places.
export const PLACES = [".github/assets/*", "examples/*/voice.json", "examples/lru-3d/voice/*.json", "examples/specs/*.voice.json", "gallery/lessons/*.html"];
export const onDisk = () => globSync(PLACES, { cwd: ROOT }).map(path => path.replaceAll("\\", "/")).sort();

/** What a listing needs to know about a lesson that is not downloaded. Its review is checked against sha256 each time. */
export function lessonSummary(path, bytes) {
  const id = basename(path, ".html");
  const { stage } = JSON.parse(readFileSync(join(ROOT, "gallery/catalog/plates", id + ".json"), "utf8"));
  const { review, ...lesson } = inspectArtifact(bytes, { id, stage }).manifest;
  return lesson;
}

export function describe(path) {
  const bytes = readFileSync(join(ROOT, path));
  return { size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"),
    ...(path.startsWith("gallery/lessons/") ? { lesson: lessonSummary(path, bytes) } : {}) };
}

function main() {
  const before = readMedia(), paths = onDisk();
  const gone = Object.keys(before.files).filter(path => !paths.includes(path));
  if (gone.length) throw Error(`Not here: ${gone.join(", ")}. Run media.mjs --all first. To retire a file, take it out of media.json.`);

  const scratch = mkdtempSync(join(tmpdir(), "visualize-media-"));
  const when = "2026-12-27T00:00:00Z", who = "Visualize media", mail = "media@visualize.invalid";
  const env = { ...process.env, GIT_INDEX_FILE: join(scratch, "index"),
    GIT_AUTHOR_NAME: who, GIT_AUTHOR_EMAIL: mail, GIT_AUTHOR_DATE: when, GIT_COMMITTER_NAME: who, GIT_COMMITTER_EMAIL: mail, GIT_COMMITTER_DATE: when };
  const git = (args, input) => execFileSync("git", args, { cwd: ROOT, env, input, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] }).trim();
  let { commit } = before;
  try {
    if (commit) {
      try { git(["cat-file", "-e", commit]); }
      catch { throw Error("The last media commit is not in this clone. Run: git fetch origin media"); }
    }
    const ids = git(["hash-object", "-w", "--no-filters", "--stdin-paths"], paths.join("\n") + "\n").split("\n");
    git(["update-index", "--index-info"], paths.map((path, i) => `100644 ${ids[i]}\t${path}\n`).join(""));
    const tree = git(["write-tree"]);
    if (!commit || git(["rev-parse", commit + "^{tree}"]) !== tree) {
      commit = git(["commit-tree", tree, ...(commit ? ["-p", commit] : []), "-m", "Finished lessons, recordings and README pictures for Visualize"]);
    }
  } finally { rmSync(scratch, { recursive: true, force: true }); }
  git(["update-ref", "refs/heads/media", commit]);
  writeFileSync(join(ROOT, "media.json"), JSON.stringify({ repo: before.repo, commit, files: Object.fromEntries(paths.map(path => [path, describe(path)])) }, null, 1) + "\n");
  console.log(`${paths.length} files in ${commit}\n${commit === before.commit ? "Nothing new to push." : "Push this before main names it: git push origin media"}`);
}

if (isMain(import.meta.url)) {
  try { main(); } catch (error) { console.error("media-pack: " + error.message); process.exitCode = 1; }
}
