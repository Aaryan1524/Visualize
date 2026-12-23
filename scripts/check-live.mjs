#!/usr/bin/env node
// Talk to an open lesson through the real command, the real page and Chrome.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { compileSpecToStudio } from "../src/spec/compile.mjs";
import { launch } from "./lib/browser.mjs";

const ROOT = join(import.meta.dirname, "..");
const tmp = mkdtempSync(join(tmpdir(), "vz-check-live-"));
// A private folder, so this check never takes over a lesson you have open.
const env = { ...process.env, TMPDIR: tmp, TEMP: tmp, TMP: tmp };
const run = promisify(execFile);
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;

async function live(...args) {
  try { return JSON.parse((await run(process.execPath, [join(ROOT, "scripts/live.mjs"), ...args], { env })).stdout); }
  catch (error) { return { refused: String(error.stdout + error.stderr) }; }
}
const edit = value => ["--edit", JSON.stringify(value)];
const view = value => edit({ op: "set_view", ...value });

async function withLesson(browser, name, check) {
  const spec = JSON.parse(readFileSync(join(ROOT, "examples/specs", name + ".spec.json"), "utf8"));
  const scenePath = spec.visual.view === "scene" ? join(ROOT, "examples/specs", name + ".scene.mjs") : null;
  const html = join(tmp, name + ".html");
  const built = compileSpecToStudio(spec, { strictVisual: true, scenePath });
  writeFileSync(html, built);
  const server = spawn(process.execPath, [join(ROOT, "scripts/live.mjs"), "open", html, "--no-browser"], { env, stdio: ["ignore", "pipe", "inherit"] });
  const page = await browser.newPage();
  try {
    const url = await new Promise((resolve, reject) => {
      server.stdout.on("data", data => { const found = String(data).match(/http:\S+/); if (found) resolve(found[0]); });
      server.once("exit", () => reject(Error("The live server stopped early.")));
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    // Chrome logs this for any sandboxed frame that contains an autofocus button.
    page.on("console", m => { if (m.type() === "error" && !/Blocked autofocusing/.test(m.text())) errors.push(m.text()); });
    page.on("request", r => { if (!/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(r.url())) errors.push("Unexpected request: " + r.url()); });
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto(url);
    await page.waitForFunction(() => /agent is not listening/.test(document.getElementById("reply").dataset.hint));
    const frame = page.frames().find(f => f !== page.mainFrame());
    await check({ page, frame, spec });
    assert.deepEqual(errors, [], name + " errors");
    assert.equal(readFileSync(html, "utf8"), built, "the saved lesson never changes");
  } finally {
    await page.close();
    const gone = new Promise(resolve => server.once("exit", resolve));
    server.kill();
    await gone;
  }
}

let browser;
try {
  browser = await launch({ webgl: true });
  await withLesson(browser, "jet-engine", async ({ page, frame }) => {
    const settle = () => frame.evaluate(() => { window.__studio.settle(40, 0.08); });
    const labels = () => frame.$$eval('.sd-callout-chip[data-visible="true"]', chips => chips.map(c => c.textContent));
    const shown = async () => {
      await settle();
      return frame.evaluate(() => {
        const stage = document.getElementById("studio-canvas").__studioStage;
        return { bounds: stage.getSubjectBounds(), parts: stage.getRegisteredIds().filter(id => stage.projectAnchor(id).visible), w: innerWidth, h: innerHeight };
      });
    };
    const shot = async name => { if (shots) { await settle(); await page.screenshot({ path: join(shots, name + ".png") }); } };

    // The reader asks on the page, the agent hears it, answers, and the picture changes.
    const question = live("wait");
    await page.waitForFunction(() => /Ask a question/.test(document.getElementById("reply").dataset.hint));
    await page.type("#ask", "Take the casing off");
    await page.keyboard.press("Enter");
    assert.deepEqual(await question, { ok: true, question: "Take the casing off" });
    // Until the answer arrives the page says it is being worked on, not that nobody heard.
    await page.waitForFunction(() => document.getElementById("ask").value === "");
    await new Promise(resolve => setTimeout(resolve, 200));
    assert.equal(await page.$eval("#reply", n => n.dataset.hint), "“Take the casing off” Working on it…");
    // A second question while the agent is busy must not look unheard.
    await page.type("#ask", "Only the compressor");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.getElementById("reply").dataset.hint === "“Only the compressor” Working on it…");
    assert.deepEqual(await live("wait"), { ok: true, question: "Only the compressor" });
    const before = await live("state");
    assert.equal(before.lesson.steps.length, 7);
    const all = before.state.parts.map(p => p.id);
    const off = await live("send", "--say", "The casing is off.", ...view({ scene: { hidden: ["nacelle", "core_casing"] } }));
    assert.deepEqual(off.state.parts.filter(p => p.hidden).map(p => p.id), ["nacelle", "core_casing"]);
    await page.waitForFunction(() => document.getElementById("reply").textContent === "The casing is off.");
    assert.deepEqual((await shown()).parts.sort(), all.filter(id => !["nacelle", "core_casing"].includes(id)).sort());
    await shot("casing");

    const only = { hidden: all.filter(id => id !== "compressor"), frame: ["compressor"] };
    await live("send", ...view({ scene: only }));
    const { bounds, parts, w, h } = await shown();
    assert.deepEqual(parts, ["compressor"]);
    assert.ok(bounds.left > 0 && bounds.right < w && bounds.top > 60 && bounds.bottom < h - 100, "the framed part is clear of the controls " + JSON.stringify(bounds));
    assert.ok(bounds.h > 0.4 * h, "the framed part fills the page");
    assert.deepEqual(await labels(), ["Axial compressor"]);
    await shot("compressor");

    // Moving a slider must not pull the camera back.
    const pose = () => frame.evaluate(() => document.getElementById("studio-canvas").__studioStage.camera.position.toArray().map(n => n.toFixed(3)));
    const held = await pose();
    await live("send", ...view({ params: { throttlePct: 40 } }));
    await settle();
    assert.deepEqual(await pose(), held);

    // One press undoes one change, on the page or from the agent.
    await live("send", "--say", "Throttle down.");
    await page.waitForFunction(() => document.getElementById("reply").textContent === "Throttle down.");
    await page.click("#undo");
    assert.equal(await page.$eval("#reply", n => n.textContent), "", "words about the old picture are gone");
    await frame.waitForFunction(() => window.__studio.state().params.throttlePct === 85);
    assert.deepEqual((await live("send", "--undo", "2")).state.scene, null);
    assert.deepEqual((await shown()).parts.sort(), [...all].sort());

    const compared = await live("send", ...edit({ op: "set_baseline", label: "Airliner" }), ...view({ params: { bypassRatio: 1 } }));
    assert.equal(compared.state.readouts.find(r => r.id === "fanPushPct").value, "35%");
    assert.match(await page.$eval("#changes", n => n.textContent), /Fan push 80% → 35%/);
    await shot("compare");

    // The finish changes the solid parts and comes back exactly.
    const metal = () => frame.evaluate(() => {
      const found = [];
      document.getElementById("studio-canvas").__studioStage.scene.getObjectByName("part_shaft").traverse(o => { if (o.material?.metalness !== undefined) found.push([o.material.metalness, o.material.color.getHex()]); });
      return found[0];
    });
    await settle();
    const clay = await metal();
    await live("send", ...view({ theme: "dark", scene: { finish: "steel" } }));
    await settle();
    assert.ok((await metal())[0] > 0.75);
    await shot("steel");
    await live("send", "--undo", "1");
    await settle();
    assert.deepEqual(await metal(), clay);
    compared.state.revision = (await live("state")).state.revision;

    // Bad requests change nothing and say why.
    for (const [bad, reason] of [
      [{ op: "set_view", scene: { hidden: ["wings"] } }, /must list parts from: .*nacelle/],
      [{ op: "set_view", params: { bypassRatio: 99 } }, /ranges and steps/],
      [{ op: "run_code", code: "alert(1)" }, /supported op/],
    ]) {
      const answer = await live("send", "--say", "Never shown", ...edit(bad));
      assert.match(answer.refused, reason);
    }
    assert.equal((await live("state")).state.revision, compared.state.revision);
    assert.doesNotMatch(await page.$eval("#reply", n => n.textContent), /Never shown/);

    // The reader moving on returns to the authored picture.
    await live("send", ...view({ scene: only }));
    await frame.evaluate(() => window.__studio.seekStep(5));
    const moved = (await live("state")).state;
    assert.equal(moved.step, 5);
    assert.equal(moved.scene, null);
    assert.ok((await shown()).parts.includes("turbine"));
    console.log("live: passed · jet engine question, answer, hide, frame, compare, undo and refusals");
  });

  // A flat chart has no parts to frame. It must refuse and stay as it was.
  await withLesson(browser, "compound-growth", async () => {
    const { state } = await live("state");
    const answer = await live("send", ...view({ scene: { frame: [state.parts[0].id] } }));
    assert.match(answer.refused, /cannot (hide or )?frame parts/);
    const after = (await live("state")).state;
    assert.equal(after.scene, null);
    assert.deepEqual(after.params, state.params);
    console.log("live: passed · a chart refuses to frame parts and keeps its state");
  });
} finally {
  await browser?.close();
  rmSync(tmp, { recursive: true, force: true });
}
