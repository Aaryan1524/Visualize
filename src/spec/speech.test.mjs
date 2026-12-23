import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { answerWords, sentences } from "../contracts/speech.mjs";
import { compileSpecToStudio } from "./compile.mjs";
import { atDepth, fillWords } from "./depth.mjs";
import { evaluateSpecModel } from "./integrators.mjs";
import { validateSpec } from "./schema.mjs";
import { toneLevel } from "../runtime/tone-view.mjs";
import { cueIssues, spokenSentences, voiceFor } from "./speech.mjs";

const load = id => JSON.parse(readFileSync(new URL(`../../examples/specs/${id}.spec.json`, import.meta.url)));
const clip = { duration: 1, type: "audio/wav", audio: "UklGRg==" };
const all = spec => ({ voice: "test", lines: Object.fromEntries(spokenSentences(spec).map(s => [s, clip])) });

test("text splits where a reader would pause, not inside a number", () => {
  assert.deepEqual(sentences("Gas reaches 1,919 K. The limit is 1.7 times lower.  Why? It “burns.” Then it stops."),
    ["Gas reaches 1,919 K.", "The limit is 1.7 times lower.", "Why?", "It “burns.”", "Then it stops."]);
  assert.equal(sentences("").length, 0);
});

test("everything the jet engine can say as it opens each step is recorded, at every depth and preset", () => {
  const spec = load("jet-engine"), said = new Set(spokenSentences(spec));
  const defaults = Object.fromEntries(spec.parameters.map(p => [p.id, p.default]));
  for (const { id } of spec.depths) {
    const own = atDepth(spec, id);
    for (const v of spec.variants) for (const step of own.steps) {
      const words = fillWords(own, step.narration, evaluateSpecModel(own, { ...defaults, ...v.defaults, ...step.sim }));
      for (const s of sentences(words)) assert.ok(said.has(s), `${id} ${v.name}: ${s}`);
    }
    for (const kind of ["predictChoice", "transferChoice"]) own.learningLoop[kind].options.forEach((_, i) => {
      for (const s of sentences(answerWords(own.learningLoop[kind], i))) assert.ok(said.has(s), s);
    });
  }
});

test("a lesson only carries what it says, and a strict build refuses a gap", () => {
  const spec = load("queue-latency"), voice = all(spec);
  voice.lines["Something it never says."] = clip;
  assert.equal(Object.hasOwn(voiceFor(spec, voice).voice.lines, "Something it never says."), false);
  const html = compileSpecToStudio(spec, { voice });
  assert.doesNotMatch(html, /id="sd-sound-btn" hidden/);
  const [gone] = Object.keys(voice.lines);
  delete voice.lines[gone];
  assert.deepEqual(voiceFor(spec, voice).missing, [gone]);
  assert.throws(() => compileSpecToStudio(spec, { voice, strictVisual: true }), /1 sentences have no recording/);
});

test("a silent lesson does not offer a sound button", () => {
  assert.match(compileSpecToStudio(load("queue-latency")), /id="sd-sound-btn" hidden/);
});

test("a cue has to match the words, a real part and a control narration may move", () => {
  const spec = load("jet-engine");
  assert.deepEqual(cueIssues(spec), []);
  for (const [edit, pattern] of [
    [s => (s.steps[0].cues[0].say = "The propeller"), /not in the narration/],
    [s => s.steps[4].cues.reverse(), /not in this order/],
    [s => (s.steps[0].cues[0].part = "wing"), /Unknown part/],
    [s => (s.steps[3].cues[1].set = { bypassRatio: 2.5 }), /cannot be 2.5/],
    [s => (s.steps[3].cues[1].set = { inletBlockedPct: 30 }), /opens a what-if/],
    [s => (s.steps[3].cues[1].part = "fan"), /one of part, set or hear/],
    [s => { delete s.steps[0].cues[0].part; s.steps[0].cues[0].hear = true; }, /lesson with a tone/],
    [s => delete s.depths[0].steps[2].cues, /own words too/],
  ]) {
    const copy = structuredClone(spec);
    edit(copy);
    assert.match(cueIssues(copy).map(i => i[1]).join("\n"), pattern);
    assert.throws(() => validateSpec(copy), /INVALID_CUE/);
  }
});

test("a lesson about sound names the values that hold its note", () => {
  const spec = load("sound");
  validateSpec(spec);
  const html = compileSpecToStudio(spec, { scenePath: fileURLToPath(new URL("../../examples/specs/sound.scene.mjs", import.meta.url)) });
  assert.match(html, /"tone":\{"hz":"pitchHz","db":"heardDb"\}/);
  assert.doesNotMatch(html, /id="sd-sound-btn" hidden/, "it can be muted even with no voice");
  assert.doesNotMatch(compileSpecToStudio(load("queue-latency")), /AudioContext/, "other lessons do not carry it");
  for (const [edit, pattern] of [
    [s => (s.tone.hz = "speed"), /measured in Hz/],
    [s => (s.tone.db = "nothing"), /measured in dB/],
    [s => (s.tone.wave = "square"), /takes hz and db/],
    [s => (s.requiredCapabilities = s.requiredCapabilities.filter(c => c !== "tone-v1")), /Require tone-v1/],
  ]) {
    const copy = structuredClone(spec);
    edit(copy);
    assert.throws(() => validateSpec(copy), pattern);
  }
});

test("quiet notes stay audible and silence stays silent", () => {
  assert.equal(toneLevel(0), 0);
  assert.equal(toneLevel(-10), 0);
  assert.ok(toneLevel(48) > 0.02 && toneLevel(48) < toneLevel(54) && toneLevel(54) < toneLevel(90));
  assert.ok(toneLevel(200) <= 0.2, "never loud enough to startle");
});
