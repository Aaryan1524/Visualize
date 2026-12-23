#!/usr/bin/env node
// Look at your own lesson before anyone else does, fix its weakest picture, look again.
//   node scripts/critique.mjs look <lesson.html> --out <folder>
//   node scripts/critique.mjs judge <folder>
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { extractStudioConfigFromHtml } from "../src/contracts/embedded.mjs";
import { blankNotes, findings, noteProblems, verdict } from "../src/review/critique.mjs";
import { launch } from "./lib/browser.mjs";

const ROOT = join(import.meta.dirname, "..");
const USAGE = "node scripts/critique.mjs look <lesson.html> --out <folder>\nnode scripts/critique.mjs judge <folder>";
const read = file => JSON.parse(readFileSync(file, "utf8"));
const roundsIn = out => existsSync(out) ? readdirSync(out).filter(n => /^round-\d+$/.test(n)).sort().map(n => join(out, n)) : [];

// Runs in the page: labels in the way, text cut off, and how much room the subject gets.
function measure() {
  const seen = n => n.getClientRects().length && n.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const name = n => (n.textContent.trim() || n.getAttribute("aria-label") || n.className).replace(/\s+/g, " ").slice(0, 40);
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
  const chips = [...document.querySelectorAll(".sd-callout-chip")].filter(seen);
  const chrome = [...document.querySelectorAll(".sd-title,.sd-steps,.sd-modes,.sd-utils,.sd-telemetry,.sd-depth,.sd-challenge,.sd-causes,.sd-tune,.sd-dock,.sd-subtitle[data-collapsed=false],#sd-learn-card")].filter(seen);
  const covered = [], controls = chrome.map(n => { const { left, top, width, height } = n.getBoundingClientRect(); return [name(n), left, top, width, height]; });
  const pairs = [...chips.map((c, i) => [c, [...chips.slice(i + 1), ...chrome]]), ...chrome.map((c, i) => [c, chrome.slice(i + 1)])];
  for (const [a, others] of pairs) for (const b of others) if (!a.contains(b) && !b.contains(a) && hit(a.getBoundingClientRect(), b.getBoundingClientRect())) covered.push([name(a), name(b)]);
  const clipped = [...chips, ...document.querySelectorAll(".sd-challenge-prompt,.sd-control-label,.sd-causes p,.sd-causes td,.ec-world text")].filter(seen)
    .filter(n => { const r = n.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || (n.scrollWidth > n.clientWidth + 2 && getComputedStyle(n).overflow !== "visible"); }).map(name);
  // A slider name or value squeezed onto three lines or more.
  for (const n of document.querySelectorAll(".sd-control-label,.sd-control-val")) {
    if (seen(n) && n.getBoundingClientRect().height > 2.6 * (parseFloat(getComputedStyle(n).lineHeight) || 16)) clipped.push(name(n));
  }
  const world = document.querySelector(".ec-world")?.getBoundingClientRect() ?? document.getElementById("studio-canvas")?.__studioStage?.getSubjectBounds?.();
  const side = (a, b, size) => Math.max(0, Math.min(b, size) - Math.max(a, 0));
  const share = world ? side(world.left, world.right, innerWidth) * side(world.top, world.bottom, innerHeight) / (innerWidth * innerHeight) : 1;
  const words = (document.getElementById("sd-subtitle-text")?.textContent ?? "").split(/\s+/).filter(Boolean).length;
  return { controls, covered: covered.slice(0, 6), clipped: [...new Set(clipped)].slice(0, 6), share, words, labels: chips.length + document.querySelectorAll(".ec-world text").length };
}

// Runs in a blank page: the share of pixels that differ between two sets of frames, each averaged.
async function difference(a, b) {
  const [W, H] = [320, 200], mean = async frames => {
    const sum = new Float32Array(W * H * 4);
    for (const data of frames) {
      const image = new Image();
      image.src = "data:image/png;base64," + data;
      await image.decode();
      const c = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
      c.drawImage(image, 0, 0, W, H);
      c.getImageData(0, 0, W, H).data.forEach((v, i) => { sum[i] += v / frames.length; });
    }
    return sum;
  };
  const [x, y] = [await mean(a), await mean(b)];
  let changed = 0;
  for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 14) changed++;
  return changed / (W * H);
}

// Runs in a blank page: which controls have the model showing through behind them.
async function behind([data, controls]) {
  const image = new Image();
  image.src = "data:image/png;base64," + data;
  await image.decode();
  const c = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true });
  c.drawImage(image, 0, 0);
  const k = image.width / 1280, plain = c.getImageData(2, 2, 1, 1).data;
  return controls.filter(([, left, top, width, height]) => {
    const box = [left, top, width, height].map(v => Math.round(v * k));
    if (box[2] < 1 || box[3] < 1) return false;
    const { data } = c.getImageData(...box);
    let ink = 0;
    for (let i = 0; i < data.length; i += 4) if (Math.max(...[0, 1, 2].map(j => Math.abs(data[i + j] - plain[j]))) > 40) ink++;
    return ink / (data.length / 4) > 0.04;
  }).map(([name]) => name);
}

async function look(html, out) {
  const earlier = roundsIn(out);
  const last = earlier.at(-1);
  if (last) {
    const problems = noteProblems(read(join(last, "notes.json")), read(join(last, "facts.json")));
    if (problems.length) throw Error(`Finish ${join(last, "notes.json")} first.\n` + problems.join("\n"));
  }
  const dir = join(out, "round-" + (earlier.length + 1));
  mkdirSync(dir, { recursive: true });
  const config = extractStudioConfigFromHtml(readFileSync(html, "utf8"));
  const errors = [], browsers = await Promise.all([launch({ webgl: true }), launch({ webgl: true }), launch()]);
  // Chrome pauses background tabs, so each page has a browser of its own.
  const blank = await browsers[2].newPage();
  const open = async browser => {
    const page = await browser.newPage();
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(pathToFileURL(html).href);
    await page.waitForFunction(() => window.__studio && document.getElementById("studio-canvas"), { timeout: 30_000 });
    // Pictures need no voice, and an answer read aloud takes far longer to finish.
    await page.evaluate(() => { if (window.__studio.state().soundOn) document.getElementById("sd-sound-btn").click(); });
    return page;
  };
  const settle = (page, frames = 60) => page.evaluate(async n => { window.__studio.settle(n, 0.08); await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); }, frames);
  const bare = (page, on) => page.evaluate(hide => {
    document.getElementById("critique-bare")?.remove();
    if (hide) document.head.append(Object.assign(document.createElement("style"), { id: "critique-bare", textContent: "body > :not(.sd-stage) { visibility: hidden !important; } body > :not(.sd-stage) * { visibility: hidden !important; }" }));
  }, on);
  const small = { clip: { x: 0, y: 0, width: 1280, height: 800, scale: 0.25 }, encoding: "base64" };
  try {
    const [pictures, controls] = await Promise.all([shootPictures(), tryControls()]);
    for (const p of pictures) delete p.settings;
    const facts = { lesson: config.title, round: earlier.length + 1, pictures, controls, errors: [...new Set(errors)].slice(0, 5) };
    facts.findings = findings(facts);
    const base64 = file => readFileSync(file).toString("base64");
    if (last) {
      const target = read(join(last, "notes.json")).weakest, was = join(last, target + ".png"), now = join(dir, target + ".png");
      if (existsSync(was) && existsSync(now)) {
        facts.changed = await blank.evaluate(difference, [base64(was)], [base64(now)]);
        await sheet(blank, [[target + ", before", was], [target + ", now", now]], join(dir, "before-after.png"));
      }
    }
    const reference = join(ROOT, "gallery/previews", (config.engine === "C" || !config.engine && /ec-world/.test(readFileSync(html, "utf8")) ? "multiagent-orchestration" : "turbofan-studio") + ".webp");
    const tiles = [["The bar: a published lesson", reference], ...pictures.map(p => [p.id + "  ·  " + p.about, join(dir, p.id + ".png")])];
    const sheets = [];
    for (let i = 0; i < tiles.length; i += 6) { sheets.push(join(dir, `sheet-${sheets.length + 1}.png`)); await sheet(blank, tiles.slice(i, i + 6), sheets.at(-1)); }
    writeFileSync(join(dir, "facts.json"), JSON.stringify(facts, null, 2));
    writeFileSync(join(dir, "notes.json"), JSON.stringify(blankNotes(pictures), null, 2));
    console.log(`Look at ${sheets.length} sheets${last ? " and before-after.png" : ""} in ${dir}\n` +
      (facts.findings.map(f => `${f.level === "fix" ? "Fix " : "Look"}  ${f.id}  ${f.text}`).join("\n") || "Nothing measurable is wrong. The rest is up to you.") +
      `\n\nFill in ${join(dir, "notes.json")}. For each picture: what a newcomer would see in it, its weakest part, and a score.\n` +
      "5 is as clear and well made as the published lesson. 4 is good. 3 needs work. 2 confuses. 1 shows nothing useful.\n" +
      "Name the weakest picture and the change you will make. Then run: node scripts/critique.mjs judge " + out);
  } finally { await Promise.all(browsers.map(b => b.close())); }

  async function shootPictures() {
    const page = await open(browsers[0]), list = [];
    const own = config.themeDefault === "dark" ? "dark" : "light", other = own === "dark" ? "light" : "dark";
    const spec = config.spec ?? {}, first = config.variants[0].name, steps = config.steps;
    let before = null;
    async function take(id, about, set, { step = null, size = [1280, 800] } = {}) {
      await page.setViewport({ width: size[0], height: size[1] });
      await page.evaluate(set.run, ...(set.args ?? []));
      await settle(page);
      if (set.wait) await page.waitForFunction(set.wait, { timeout: 12_000 });
      // Labels and words fade in on the page's own clock.
      await new Promise(done => setTimeout(done, 500));
      const facts = await page.evaluate(measure);
      await page.screenshot({ path: join(dir, id + ".png") });
      await bare(page, true);
      const now = await page.screenshot(small);
      await bare(page, false);
      facts.behind = await blank.evaluate(behind, [now, facts.controls]);
      delete facts.controls;
      if (step !== null) {
        if (before && await blank.evaluate(difference, [before.data], [now]) < 0.004) facts.sameAs = before.id;
        before = { id, data: now };
      }
      list.push({ id, about, ...facts, settings: await page.evaluate(() => JSON.stringify(window.__studio.state().params)) });
    }
    const go = (step, variant = first, theme = own, depth = null) => ({
      args: [step, variant, theme, depth],
      run: (s, v, t, d) => {
        const x = window.__studio;
        x.setTheme(t); x.toggleControls(false); x.seekStep(s); x.setVariant(v); x.causes?.setDepth?.(d);
      },
    });
    for (let i = 0; i < steps.length; i++) await take("step-" + (i + 1), steps[i].title, go(i, steps[i].variant ?? first), { step: i });
    await take(other, `The opening in ${other} mode`, go(0, steps[0].variant ?? first, other));
    const task = Math.max(0, steps.findIndex(s => s.tryOut));
    await page.evaluate(go(0).run, ...go(task, steps[task].variant ?? first).args);
    await take("busy", "Sliders and captions open in a short window", {
      run: () => { window.__studio.toggleControls(true); const c = document.getElementById("sd-subtitle"); if (c?.dataset.collapsed === "true") c.click(); },
    }, { size: [1280, 720] });
    await page.evaluate(() => { const c = document.getElementById("sd-subtitle"); if (c?.dataset.collapsed === "false") c.click(); });
    for (const w of [...(spec.whatIfs ?? []), ...(spec.comparisons ?? [])]) if (w.variant) {
      await take("answer-" + w.id, w.question, { ...go(0, w.variant), wait: () => [...document.querySelectorAll(".sd-cause")].every(n => n.hasAttribute("data-on")) });
    }
    for (const d of (spec.depths ?? []).filter(d => d.steps)) await take("depth-" + d.id, "Explained for: " + d.label, go(Math.min(1, steps.length - 1), first, own, d.id));
    for (const kind of ["predict", "transfer"]) {
      const choice = spec.learningLoop?.[kind + "Choice"];
      if (!choice) continue;
      const act = (k, option) => ({ args: [k, option], run: (stage, index) => {
        const x = window.__studio;
        x.causes?.setDepth?.(null); x.setMode("studio"); x.learning.toggle(true);
        x.learning[index === null ? "goTo" : stage === "predict" ? "selectPredict" : "selectTransfer"](index ?? (stage === "predict" ? 1 : x.learning.state().stageCount - 1));
      } });
      await page.evaluate(t => window.__studio.setTheme(t), own);
      await take("guide-" + kind, choice.prompt, act(kind, null));
      await take("guide-" + kind + "-wrong", "The same question, answered wrongly", act(kind, choice.correctIndex ? 0 : 1));
      list.at(-1).still = list.at(-1).settings === list.at(-2).settings;
    }
    return list;
  }

  // Move each slider from end to end and see whether the picture itself responds.
  async function tryControls() {
    const page = await open(browsers[1]), tried = [];
    const frames = async patch => {
      await page.evaluate(p => window.__studio.setSim(p), patch);
      await settle(page, 30);
      const taken = [];
      for (let i = 0; i < 5; i++) { await settle(page, 3); taken.push(await page.screenshot(small)); }
      return taken;
    };
    await settle(page);
    await bare(page, true);
    const same = await frames({}), noise = await blank.evaluate(difference, same, await frames({}));
    for (const c of config.controls ?? []) {
      if (c.hidden) continue;
      const start = await page.evaluate((id, when) => when && !globalThis.__specEvalExpr(when, window.__studio.state().sim) ? null : window.__studio.state().params[id], c.id, c.showWhen);
      if (start === null) continue;
      const [low, high] = [await frames({ [c.id]: c.values?.[0] ?? c.min }), await frames({ [c.id]: c.values?.at(-1) ?? c.max })];
      const changed = await blank.evaluate(difference, low, high);
      await frames({ [c.id]: start });
      tried.push({ id: c.id, label: c.label, changed, noise, visible: changed > Math.max(0.0015, 1.5 * noise) });
    }
    return tried;
  }
}

async function sheet(page, tiles, file) {
  const escape = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  await page.setViewport({ width: 1560, height: 600 });
  await page.setContent(`<style>body{margin:0;padding:12px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:12px;font:600 17px system-ui}figure{margin:0;background:#fff}figcaption{padding:7px 10px}img{display:block;width:100%}</style>` +
    tiles.map(([name, path]) => `<figure><figcaption>${escape(name)}</figcaption><img src="data:image/${path.endsWith("webp") ? "webp" : "png"};base64,${readFileSync(path).toString("base64")}"></figure>`).join(""), { waitUntil: "load" });
  await page.screenshot({ path: file, fullPage: true });
}

function judge(out) {
  const rounds = roundsIn(out).map(dir => ({ facts: read(join(dir, "facts.json")), notes: read(join(dir, "notes.json")) }));
  if (!rounds.length) throw Error("Nothing to judge in " + out + ". Run look first.");
  const { status, problems, next } = verdict(rounds);
  console.log({ ready: "Ready. The weakest picture improved and nothing else got worse.", incomplete: "The notes are not finished.", again: "Not yet.", worse: "The last change made something worse.", stop: "Still open." }[status]);
  for (const p of problems) console.log("- " + p);
  if (next) console.log(next);
  process.exitCode = status === "ready" ? 0 : 1;
}

try {
  const { values, positionals: [command, target] } = parseArgs({ allowPositionals: true, options: { out: { type: "string" } } });
  if (command === "look" && target && values.out) await look(resolve(target), resolve(values.out));
  else if (command === "judge" && target) judge(resolve(target));
  else throw Error(USAGE);
} catch (error) {
  console.error("critique: " + error.message);
  process.exitCode = 2;
}
