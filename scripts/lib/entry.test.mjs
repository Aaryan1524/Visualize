// node --test scripts/lib/entry.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { pathToFileURL } from "node:url";

const ROOT = join(import.meta.dirname, "..", "..");
const TMP = mkdtempSync(join(tmpdir(), "viz-entry-"));
// Skills folders link the skill in: ~/.claude/skills/visualize -> the clone. A junction needs no
// admin rights on Windows; other systems ignore the type.
const SKILL = join(TMP, "visualize");
symlinkSync(ROOT, SKILL, "junction");

after(() => {
  unlinkSync(SKILL); // the link only, never the clone it points at
  rmdirSync(TMP);
});

// Each script started with no arguments: its exit status and the usage it prints.
const SCRIPTS = [
  ["check-studio.mjs", 1, /Usage: node scripts\/check-studio\.mjs/],
  ["export-drawing-svg.mjs", 2, /usage: node scripts\/export-drawing-svg\.mjs/],
  ["new-studio.mjs", 1, /Usage: node scripts\/new-studio\.mjs/],
  ["studio-review.mjs", 0, /Usage:\s+node scripts\/studio-review\.mjs/],
  ["studio-voice.mjs", 1, /Usage: node scripts\/studio-voice\.mjs/],
];

const node = (args) => spawnSync(process.execPath, args, { encoding: "utf8" });

describe("entry: a script reached through a symlinked skill folder runs", () => {
  for (const [script, status, usage] of SCRIPTS) {
    // --preserve-symlinks-main keeps the link in import.meta.filename too: resolve both sides
    for (const flags of [[], ["--preserve-symlinks-main"]]) {
      it([script, ...flags].join(" "), () => {
        const run = node([...flags, join(SKILL, "scripts", script)]);
        assert.equal(run.status, status, run.stderr);
        assert.match(run.stdout + run.stderr, usage);
      });
    }
  }
});

describe("entry: an imported script does not run, with no script path or one that is not a file", () => {
  for (const [script] of SCRIPTS) {
    it(script, () => {
      const url = pathToFileURL(join(ROOT, "scripts", script)).href;
      for (const rest of [[], [join(TMP, "missing.mjs")]]) {
        const run = node(["--input-type=module", "-e", `await import(${JSON.stringify(url)})`, ...rest]);
        assert.equal(run.status, 0, run.stderr);
        assert.equal(run.stdout + run.stderr, "");
      }
    });
  }
});
