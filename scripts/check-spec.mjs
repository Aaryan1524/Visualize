#!/usr/bin/env node
// Offline headless Chrome QA for compiled declarative visualize.spec/1 lessons.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { compileSpecToStudio } from "../src/spec/compile.mjs";
import { evaluateVisualQuality } from "../src/validation/visual-quality.mjs";
import { launch } from "./lib/browser.mjs";

const ROOT = join(import.meta.dirname, "..");
const CASES = [
  { name: "queue-latency", param: { arrival: 95 }, ask: "What does queue do?", expectText: /Buffers requests/i },
  { name: "orbital-escape", param: { massEarth: 5 }, ask: "What are the assumptions?", expectText: /Newtonian gravity/i },
  { name: "compound-growth", param: { returnPct: 10, years: 30 }, ask: "Why did real change?", expectText: /baseline/i },
  { name: "gear-pair", param: { driverTeeth: 12, drivenTeeth: 48 }, ask: "What does driven do?", expectText: /opposite/i },
  { name: "transformer-attention", param: { temperature: 0.25 }, ask: "What should I predict?", expectText: /Temperature/i },
  { name: "pid-control", param: { kp: 10, kd: 0 }, ask: "How does this transfer to a new situation?", expectText: /integral|diverge/i },
];

let browser;
const tmp = mkdtempSync(join(tmpdir(), "vz-check-spec-"));
try {
  browser = await launch();
  for (const c of CASES) {
    const spec = JSON.parse(readFileSync(join(ROOT, "examples/specs", c.name + ".spec.json"), "utf8"));
    const htmlPath = join(tmp, c.name + ".html");
    writeFileSync(htmlPath, compileSpecToStudio(spec, { strictVisual: true }));
    const url = pathToFileURL(htmlPath).href;

    const page = await browser.newPage();
    const errors = [];
    page.setDefaultTimeout(8000);
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    page.on("request", r => {
      if (!r.url().startsWith(url) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) {
        errors.push("Unexpected network request: " + r.url());
      }
    });
    await page.setOfflineMode(true);
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(url);
    await page.waitForSelector("[data-visual]");
    const inspect = () => page.evaluate(() => {
      const studio = window.__studio;
      studio.settle(18, 0.08);
      const { engineKind, registeredIds, runtimeIssues } = studio.diagnostics();
      const { params, sim } = studio.state();
      const canvas = [...document.querySelectorAll("canvas")].find(el => el.__studioVisual);
      return { engineKind, registeredIds, runtimeIssues, params, sim, visual: canvas.__studioVisual() };
    });
    const start = await inspect();
    assert.equal(start.engineKind, c.name === "compound-growth" ? "C" : "A");
    assert.deepEqual(start.runtimeIssues, []);
    assert.deepEqual(start.registeredIds.sort(), spec.entities.map(e => e.id).sort());
    assert.equal(await page.$$eval(".spec-entity", els => els.length), 0);

    // Pin baseline, mutate parameter, verify live Compare delta + Follow-Up Reasoning answer
    await page.click("#sd-session-btn");
    await page.waitForSelector("#sd-session[open]");
    await page.evaluate(patch => {
      const sess = window.__studio.session;
      sess.edit({ op: "set_baseline", label: "Start" });
      sess.edit({ op: "set_view", params: patch });
    }, c.param);
    await page.waitForSelector("#sd-session .sd-sess-changed");

    const changed = await inspect();
    const v = changed.visual;
    for (const [key, value] of Object.entries(c.param)) assert.equal(changed.params[key], value);
    if (c.name === "gear-pair") {
      assert.equal(v.driverTeeth, 12);
      assert.equal(v.drivenTeeth, 48);
      assert.equal(v.outputRpm, -v.inputRpm / 4);
      assert.equal(v.outputTorqueNm, changed.params.inputTorqueNm * 4);
      assert.notEqual(v.driverAngle, (await inspect()).visual.driverAngle);
    } else if (c.name === "queue-latency") {
      assert.equal(v.arrival, 95);
      assert.equal(v.waitMs, 190);
      assert.equal(v.arrived, v.waiting + Number(v.busy) + v.completed);
    } else if (c.name === "orbital-escape") {
      assert.ok(Math.abs(v.escapeKmS - Math.SQRT2 * v.orbitKmS) < 0.008);
      assert.ok(v.escapeKmS > start.visual.escapeKmS);
      assert.ok(Math.abs(Math.hypot(...v.circular) - 1) < 1e-8);
    } else if (c.name === "transformer-attention") {
      assert.ok(v.peakWeight > start.visual.peakWeight);
      assert.ok(v.entropy < start.visual.entropy);
      assert.ok(Math.abs(v.weights.reduce((a, b) => a + b, 0) - 1) <= 0.03);
    } else if (c.name === "pid-control") {
      assert.ok(v.overshootPct > start.visual.overshootPct);
      assert.equal(changed.sim.settlingS, null);
      assert.equal(v.overshootPct, changed.sim.overshootPct);
      assert.equal(v.steadyError, changed.sim.steadyError);
    } else {
      assert.equal(v.selected.x, 30);
      assert.equal(v.selected.y, changed.sim.nominal);
      assert.equal(v.selected.z, changed.sim.real);
      assert.equal(await page.$$eval("[data-visual=curve] polyline", els => els.length), 2);
    }
    await page.type("#sd-followup-input", c.ask);
    await page.click("#sd-followup-btn");
    await page.waitForSelector("#sd-session .sd-followup-answer");
    const answerText = await page.$eval("#sd-session .sd-followup-answer", n => n.textContent);
    assert.match(answerText, c.expectText, c.name + " unexpected follow-up answer: " + answerText);

    // Undo restores baseline state cleanly
    await page.evaluate(() => window.__studio.session.undo());
    assert.deepEqual((await inspect()).params, start.params);
    if (c.name === "queue-latency") {
      await page.evaluate(() => window.__studio.session.edit({ op: "set_view", params: { arrival: 120 } }));
      const saturated = await inspect();
      assert.equal(saturated.sim.waitMs, null);
      assert.equal(saturated.visual.overloaded, true);
      assert.equal(saturated.visual.waitMs, null);
    }
    await page.evaluate(() => {
      document.querySelector("#sd-session").close();
      window.__studio.setMode("studio");
      window.__studio.toggleControls(true);
      window.__studio.setVariant(STUDIO_CONFIG.variants[1].name);
      window.__studio.seekStep(1);
    });
    const preset = await inspect();
    assert.deepEqual(preset.runtimeIssues, []);
    for (const [id, value] of Object.entries(spec.variants[1].defaults)) {
      assert.equal(preset.params[id], value, c.name + " lost preset on step transition");
    }
    const { control, observe } = spec.visual.experiment;
    const input = await page.$('input[data-control="' + control + '"]');
    await input.focus();
    await page.keyboard.press("Home");
    const minimum = await inspect();
    await page.keyboard.press("End");
    const maximum = await inspect();
    assert.notEqual(minimum.params[control], maximum.params[control]);
    assert.notEqual(minimum.sim[observe], maximum.sim[observe], c.name + " experiment is inert");
    assert.notDeepEqual(minimum.visual, maximum.visual);
    if (c.name === "compound-growth") {
      const { left, right, top, bottom, selected } = maximum.visual;
      const x = (left + right) / 2, y = (top + bottom) / 2;
      await page.mouse.move(x, y);
      const hover = (await inspect()).visual;
      assert.deepEqual(hover.selected, selected);
      assert.ok(hover.preview && hover.preview.x !== selected.x);
      await page.mouse.click(x, y);
      assert.deepEqual((await inspect()).visual.selected, hover.preview);
    }
    // Verify Studio active learning loop when learningLoop is authored, and measure real UI overlaps
    let overlapsDetected = 0;
    if (spec.learningLoop) {
      const learnStart = await page.evaluate(() => window.__studio.learning?.state());
      assert.equal(learnStart?.visible, true, c.name + " learning loop should be visible in Studio mode");
      if (spec.learningLoop.predictChoice) {
        await page.evaluate(() => window.__studio.learning.goTo(1));
        await page.waitForSelector('#sd-learn-card[data-stage="predict"]');
        await page.click(`#sd-learn-card .sd-learn-opt[data-option="${spec.learningLoop.predictChoice.correctIndex}"]`);
        const outcome = await page.$eval("#sd-learn-card .sd-learn-feedback", n => n.dataset.outcome);
        assert.equal(outcome, "correct", c.name + " predict choice feedback failed");
      }
      await page.evaluate(() => window.__studio.learning.goTo(2));
      await page.waitForSelector('#sd-learn-card[data-stage="manipulate"]');
      const guidedInput = await page.$('input[data-control="' + control + '"]');
      await guidedInput.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowLeft");
      const afterManip = await page.evaluate(() => window.__studio.learning.state());
      assert.equal(afterManip.manipulated, true, c.name + " learning loop did not observe live manipulation");
      if (spec.learningLoop.transferChoice) {
        await page.evaluate(() => window.__studio.learning.goTo(5));
        await page.waitForSelector('#sd-learn-card[data-stage="transfer"]');
        await page.click(`#sd-learn-card .sd-learn-opt[data-option="${spec.learningLoop.transferChoice.correctIndex}"]`);
        const tOut = await page.$eval("#sd-learn-card .sd-learn-feedback", n => n.dataset.outcome);
        assert.equal(tOut, "correct", c.name + " transfer choice feedback failed");
      }
      overlapsDetected = await page.evaluate(() => {
        const card = document.getElementById("sd-learn-card");
        if (!card) return 0;
        const cr = card.getBoundingClientRect();
        const hits = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
        const peers = [...document.querySelectorAll(".sd-brand,.sd-steps,.sd-right,.sd-challenge,.sd-tune,.sd-dock,[data-weights-plot],[data-feedback-plot]")];
        let n = 0;
        for (const p of peers) {
          if (!p.getClientRects().length || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          if (hits(cr, p.getBoundingClientRect())) n++;
        }
        return n;
      });
    }

    // Post-build quality gate grounded in actual live browser observations (never fabricates human grades)
    const postQuality = evaluateVisualQuality(spec, {
      runtimeIssues: [...start.runtimeIssues, ...changed.runtimeIssues, ...preset.runtimeIssues],
      registeredIds: start.registeredIds,
      experimentObservedChange: minimum.sim[observe] !== maximum.sim[observe],
      overlapsDetected,
    });
    assert.equal(postQuality.ok, true, c.name + " post-build quality blockers: " + JSON.stringify(postQuality.blockers));
    assert.equal(postQuality.humanReviewComplete, false);
    assert.equal(postQuality.humanRubric.totalScore, null);
    assert.deepEqual(errors, [], c.name + " errors: " + errors.join("; "));
    await page.close();
  }
  console.log(`spec: passed · ${CASES.length} declarative specs compiled, live expression models, Compare deltas, Follow-Up Q&A and undo verified offline`);
} finally {
  try { await browser?.close(); } finally { rmSync(tmp, { recursive: true, force: true }); }
}
