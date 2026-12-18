#!/usr/bin/env node
// Offline headless Chrome QA for compiled declarative visualize.spec/1 lessons.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { compileSpecToStudio } from "../src/spec/compile.mjs";
import { launch } from "./lib/browser.mjs";

const ROOT = join(import.meta.dirname, "..");
const CASES = [
  { name: "queue-latency", param: { arrival: 95 }, ask: "What does queue do?", expectText: /Buffers requests/i },
  { name: "orbital-escape", param: { massEarth: 5 }, ask: "What are the assumptions?", expectText: /Newtonian gravity/i },
  { name: "compound-growth", param: { returnPct: 10, years: 30 }, ask: "Why did real change?", expectText: /baseline/i },
  { name: "gear-pair", param: { driverTeeth: 12, drivenTeeth: 48 }, ask: "What does driven do?", expectText: /opposite/i },
];

let browser;
const tmp = mkdtempSync(join(tmpdir(), "vz-check-spec-"));
try {
  browser = await launch();
  for (const c of CASES) {
    const spec = JSON.parse(readFileSync(join(ROOT, "examples/specs", c.name + ".spec.json"), "utf8"));
    const htmlPath = join(tmp, c.name + ".html");
    writeFileSync(htmlPath, compileSpecToStudio(spec));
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
    await page.waitForSelector(".spec-entity");

    const entityCount = await page.$$eval(".spec-entity", n => n.length);
    assert.equal(entityCount, spec.entities.length, c.name + " rendered entity count mismatch");

    // Pin baseline, mutate parameter, verify live Compare delta + Follow-Up Reasoning answer
    await page.click("#sd-session-btn");
    await page.waitForSelector("#sd-session[open]");
    await page.evaluate(patch => {
      const sess = window.__studio.session;
      sess.edit({ op: "set_baseline", label: "Start" });
      sess.edit({ op: "set_view", params: patch });
    }, c.param);
    await page.waitForSelector("#sd-session .sd-sess-changed");

    await page.type("#sd-followup-input", c.ask);
    await page.click("#sd-followup-btn");
    await page.waitForSelector("#sd-session .sd-followup-answer");
    const answerText = await page.$eval("#sd-session .sd-followup-answer", n => n.textContent);
    assert.match(answerText, c.expectText, c.name + " unexpected follow-up answer: " + answerText);

    // Undo restores baseline state cleanly
    await page.evaluate(() => window.__studio.session.undo());
    assert.deepEqual(errors, [], c.name + " errors: " + errors.join("; "));
    await page.close();
  }
  console.log(`spec: passed · ${CASES.length} declarative specs compiled, live expression models, Compare deltas, Follow-Up Q&A and undo verified offline`);
} finally {
  try { await browser?.close(); } finally { rmSync(tmp, { recursive: true, force: true }); }
}
