import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { analyzeCodebase } from "./graph.mjs";
import { indexGraph, unit, possibleImpact, pathsToSymbol, symbolChanges, dependencyChanges, cycleFor } from "./browse.mjs";

function history(t, original, edits) {
  const repo = mkdtempSync(join(tmpdir(), "visualize-tree-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", ["-C", repo, "-c", "user.name=Fixture",
    "-c", "user.email=offline@example.invalid", "-c", "commit.gpgSign=false", "-c", "core.hooksPath=/dev/null", ...args],
  { encoding: "utf8" }).trim();
  git("init", "-q");
  function update(files) {
    for (const [path, contents] of Object.entries(files)) {
      mkdirSync(dirname(join(repo, path)), { recursive: true });
      if (contents == null) rmSync(join(repo, path));
      else if (typeof contents === "function") contents(join(repo, path));
      else writeFileSync(join(repo, path), contents);
    }
    git("add", "-Af");
    git("commit", "-qm", "fixture", "--allow-empty");
    return git("rev-parse", "HEAD");
  }
  return { repo, base: update(original), head: update(edits) };
}

const get = (g, p) => g.files.find(f => f.path === p);
const data = (g, path, side = "head") => unit(g, get(g, path), side);

test("the same rule, two entry points, shadowing, local aliases and nested callbacks", t => {
  const opts = history(t, {
    "rule.ts": "export function valid(x: boolean){return true}",
    "intake.ts": 'import {valid as accept} from "./rule.ts";\nexport function review(x: boolean){return accept(x)}',
    "start.ts": 'import {review} from "./intake.ts";\nreview(false)',
    "pages.ts": 'import * as api from "./rule.ts";\napi.valid(true)',
    "shadow.ts": 'import {valid} from "./rule.ts";function f(valid: Function){valid()}',
    "nested.ts": 'import {valid} from "./rule.ts";export function outer(){return () => valid(false)}',
    "later.ts": 'import {outer} from "./nested.ts";outer()',
    "unrelated.ts": 'import {valid} from "./rule.ts";console.log("valid(true)")',
    "checks/test.spec.ts": 'import "../intake.ts";',
  }, { "rule.ts": "// 🏠\nexport function valid(x: boolean){return x}\nexport const newThing = 0" });
  const graph = analyzeCodebase(opts);
  const idx = indexGraph(graph, "head");
  const paths = pathsToSymbol(idx, "rule.ts", "valid");
  assert.deepEqual(paths.get("start.ts").map(r => [r.name, r.local, r.line, r.targetLine]),
    [["review", "review", 2, 2], ["valid", "accept", 2, 2]]);
  assert.equal(paths.get("pages.ts")[0].name, "valid");
  assert.equal(paths.has("shadow.ts"), false);
  assert.equal(paths.has("nested.ts"), true);
  assert.equal(paths.has("later.ts"), false);
  assert.equal(paths.has("unrelated.ts"), false);
  assert.equal(paths.has("checks/test.spec.ts"), false);
  assert.equal(possibleImpact(idx, "rule.ts").get("checks/test.spec.ts").distance, 2);
  assert.equal(get(graph, "checks/test.spec.ts").test, true);
  assert.deepEqual(symbolChanges(graph, get(graph, "rule.ts")).map(s => [s.name, s.change]),
    [["valid", "modified"], ["newThing", "added"]]);
});

test("resolution is per tree, distinguishes types, candidates, externals and unknown targets, and terminates on cycles", t => {
  const opts = history(t, {
    "lib/a.ts": 'import "./b";\nimport "./a.ts";\nexport { value } from "./bar.js";\nimport type {X} from "./x.ts";\nimport("node:fs"); import(choice);',
    "lib/b.ts": 'import "./a.ts";',
    "lib/bar.ts": "export const value=4",
    "lib/x.ts": "export interface X {}",
    "lib/z.cts": 'const a = require("./x.ts"); function f(require: Function){require("./a.ts")}',
    "main.mjs": 'import("./lib/a.ts");import "@private/account";import "../../outside"; import "./unknown";',
    "src/types.ts": 'type X = import("../lib/x.ts").X;',
    "component.tsx": 'export const Page = () => <p>Welcome</p>',
    "view.jsx": 'export default function App() {return <div/>}',
  }, { "lib/b/index.ts": "export class B {}" });
  const g = analyzeCodebase(opts);
  const base = indexGraph(g, "base");
  const head = indexGraph(g, "head");
  const path = "lib/a.ts";
  assert.equal(get(g, path).resolutionChanged, true);
  assert.deepEqual(data(g, path).references.map(r => r.resolution), ["ambiguous", "literal", "candidate", "literal", "builtin", "computed"]);
  assert.deepEqual(data(g, "main.mjs").references.map(r => r.resolution), ["literal", "package-or-alias", "outside-root", "unresolved"]);
  assert.deepEqual(data(g, "lib/z.cts").references.map(r => r.form), ["require"]);
  assert.equal(data(g, path).references[3].typeOnly, true);
  assert.equal(data(g, "src/types.ts").references[0].typeOnly, true);
  assert.equal(data(g, "component.tsx").symbols[0].name, "Page");
  assert.equal(data(g, "view.jsx").symbols[0].default, true);
  assert.deepEqual(cycleFor(base, path), [path, "lib/b.ts"]);
  assert.deepEqual(cycleFor(head, path), [path]);
  assert.equal(possibleImpact(head, "lib/x.ts").has(path), false);
  assert.equal(possibleImpact(head, "lib/x.ts", true).get(path).typeOnly, true);
  assert.deepEqual(dependencyChanges(g, get(g, path)).map(r => [r.change, r.target]), [["removed", "lib/b.ts"]]);
  assert.ok(!JSON.stringify(g).includes("@private"));
});

test("committed blobs only, metadata privacy, digest stability, exclusions, same-content moves, syntax errors", t => {
  const opts = history(t, {
    "ok.js": 'throw Error("NEVER_EVALUATE_OR_EXPOSE");',
    ".env.js": "secret",
    "passwords.ts": "secret",
    "dist/out.js": "secret",
    "vendor/out.ts": "secret",
    "node_modules/install.js": "secret",
    "source.link.ts": dest => symlinkSync("ok.js", dest),
    "binary.js": Buffer.from([0, 1]),
    "old.mjs": "const old = 'do not embed';",
    "malformed.ts": "export const y = 1;",
    "large.js": "var n = 4;",
    "tsconfig.json": '{"extends": "./do-not-load","compilerOptions":{"plugins":[{"name":"never-run"}]}}',
  }, {
    "malformed.ts": "export const y = ;",
    "old.mjs": null, "new.mjs": "const old = 'do not embed';",
    "large.js": " ".repeat(512 * 1024 + 1),
  });
  const a = analyzeCodebase(opts);
  writeFileSync(join(opts.repo, "ok.js"), "private working changes");
  const b = analyzeCodebase({ ...opts, head: "HEAD", base: "HEAD^" });
  assert.deepEqual(a, b);
  assert.deepEqual(a.files.map(f => f.path), ["large.js", "malformed.ts", "new.mjs", "ok.js", "old.mjs"]);
  assert.equal(get(a, "new.mjs").possibleMove, "old.mjs");
  assert.equal(get(a, "large.js").change, "unavailable");
  assert.equal(a.head.omitted.oversize, 1);
  assert.equal(data(a, "malformed.ts").diagnostics[0].line, 1);
  assert.equal(symbolChanges(a, get(a, "malformed.ts"))[0].change, "unavailable");
  assert.equal(dependencyChanges(a, get(a, "malformed.ts")), null);
  assert.doesNotMatch(JSON.stringify(a), /NEVER_EVALUATE|do not embed|secret|private working|\/tmp\//);
  assert.equal(readFileSync(join(opts.repo, "ok.js"), "utf8"), "private working changes");
  assert.throws(() => analyzeCodebase({ ...opts, base: "--help" }), /local commit/);
  assert.throws(() => analyzeCodebase({ ...opts, scope: "../outside" }), /relative directory/);
  assert.throws(() => analyzeCodebase({ ...opts, scope: "absent" }), /No supported/);
});
