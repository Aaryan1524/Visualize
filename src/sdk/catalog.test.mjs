import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createCatalog, readLessonManifest, reviewStatus } from "./index.mjs";
import { callTool } from "../mcp/tools.mjs";

const page = (extra = {}) => Buffer.from("<script>const STUDIO_CONFIG = " + JSON.stringify({
  sceneId: "demo", steps: [{ title: "A test" }], ...extra,
}) + "; globalThis.lessonLoaded = true;</script>");

test("engine provenance stays explicit, including v4, missing and contradictory metadata", () => {
  assert.equal(readLessonManifest(page()).engine, "unknown");
  assert.equal(readLessonManifest(page(), { stage: "2d" }).engine, "C");
  assert.equal(readLessonManifest(page({engine:"A"})).engineSource, "lesson");
  assert.equal(readLessonManifest(page({engine:"B"}), {stage:"3d"}).engine, "unknown");
  const conflict = readLessonManifest(page({engine:"A"}), {stage:"2d"});
  assert.equal(conflict.engine, "unknown");
  assert.equal(conflict.engineSource, "conflict");
  assert.throws(() => readLessonManifest(page({steps:[]})), /Invalid Studio/);
  for (const [record, status] of [[undefined,"missing"], ["{","malformed"], ["{}","unbound"]]) {
    assert.equal(reviewStatus(page(), record).status, status);
  }
});

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), "inspect-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ["dist", "gallery/lessons", "gallery/catalog/plates"]) mkdirSync(join(root, dir), {recursive:true});
  writeFileSync(join(root, "gallery/catalog/plates/demo.json"), JSON.stringify({slug:"demo", lesson:"lessons/demo.html", stage:"3d"}));
  writeFileSync(join(root, "gallery/lessons/demo.html"), page());
  return root;
}

test("local opt-in keeps IDs and reviews separate and projects metadata without loading scripts", t => {
  const root = workspace(t);
  const source = "(() => { globalThis.lessonLoaded = true; throw Error('private-marker') })()";
  writeFileSync(join(root, "dist/demo.html"), page({
    engine:"C", modelSrc:source, originalPrompt:"private-marker", voice:{ audio:"private-marker" },
    evidence: { version:2, draft:true, sources:[{id:"x",url:"https://private-marker@example.org"}],
      claims:[{id:"c",sources:["x"],passages:{x:"private-marker"}}] },
  }));
  writeFileSync(join(root, "dist/demo.review.json"), "{");
  const onlyPublic = createCatalog({root});
  assert.deepEqual(onlyPublic.list().lessons.map(m => m.id), ["demo"]);
  assert.throws(() => onlyPublic.load("local:demo"), /unavailable/);
  const catalog = createCatalog({root, includeDist:true});
  assert.deepEqual(catalog.list().lessons.map(m => [m.id,m.engine,m.review.status]), [
    ["demo","A","missing"], ["local:demo","C","malformed"],
  ]);
  for (const name of ["get_lesson", "inspect_evidence", "open_lesson"]) {
    const result = callTool(name, {lessonId:"local:demo"}, {catalog});
    assert.ok(result.structuredContent);
    assert.doesNotMatch(JSON.stringify(result), /private-marker|modelSrc|originalPrompt/);
    assert.ok(!JSON.stringify(result).includes(root));
  }
  assert.equal(globalThis.lessonLoaded, undefined);
});

test("malformed, oversized, redirected and symlinked entries never become readable lessons", t => {
  const root = workspace(t);
  const catalog = createCatalog({root, includeDist:true});
  writeFileSync(join(root,"dist/invalid.html"), "not a lesson");
  writeFileSync(join(root,"dist/large.html"), page({title:"x".repeat(100000)}));
  symlinkSync(join(root,"gallery/lessons/demo.html"), join(root,"dist/link.html"));
  symlinkSync(join(root,"dist"), join(root,"gallery/catalog/reviews"), "dir");
  assert.throws(() => catalog.load("local:link"), /Unsupported/);
  assert.throws(() => catalog.load("demo"), /directory/);
  assert.equal(callTool("get_lesson", {lessonId:"local:large"}, {catalog}).isError, true);
  assert.equal(catalog.list().skipped, 3);
  writeFileSync(join(root,"gallery/catalog/plates/demo.json"), JSON.stringify({slug:"demo", lesson:"../dist/large.html"}));
  assert.throws(() => catalog.load("demo"), /path must match/);
});
