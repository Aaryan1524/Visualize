import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { studioPage } from "./studio-page.mjs";
import { UI_STRINGS, localizeSource } from "./ui-strings.mjs";
import { directorRuntime } from "../runtime/director.mjs";
import { installEvidence } from "../runtime/evidence-view.mjs";

const spec = (extra = {}) => ({
  title: "Heat exchanger",
  sceneId: "heat",
  mode: "studio",
  variants: [{ name: "base", label: "Base", defaults: { flow: 1 } }],
  controls: [{ id: "flow", label: "Flow", min: 0, max: 2, step: 0.1 }],
  steps: [
    { tab: "Intro", title: "Two streams", narration: "Hot meets cold.", sim: {} },
    { tab: "Goal", title: "Raise flow", narration: "Raise the flow.", sim: {}, tryOut: { prompt: "Raise flow.", checkSrc: "(s, p) => p.flow > 1" } },
  ],
  ...extra,
});
const RUNTIMES = [directorRuntime.toString(), installEvidence.toString()];
const dict = UI_STRINGS["pt-BR"];

test("default chrome is English and lang: 'en' changes nothing", () => {
  const html = studioPage(spec());
  assert.equal(html, studioPage(spec({ lang: "en" })));
  for (const s of ['<html lang="en"', ">Now you try<", ">Tune<", ">Challenge<", ">Interactive<", '"Pause narration"']) assert.ok(html.includes(s), s);
});

test("lang: 'pt-BR' translates the page shell and the embedded runtime", () => {
  const html = studioPage(spec({ lang: "pt-BR" }));
  for (const s of ['<html lang="pt-BR"', ">Agora é sua vez<", ">Ajustar<", ">Desafio<", ">Interativo<", '"Pausar narração"', 'aria-label="Palco interativo: Heat exchanger"']) assert.ok(html.includes(s), s);
  for (const en of Object.keys(dict)) {
    assert.ok(!html.includes(JSON.stringify(en)) && !html.includes(`>${en}<`), `English left in page: ${en}`);
  }
});

test("every runtime literal in the dictionary is swapped, and every entry is used", () => {
  const page = readFileSync(new URL("./studio-page.mjs", import.meta.url), "utf8");
  for (const [en, tr] of Object.entries(dict)) {
    const quoted = JSON.stringify(en);
    const inRuntime = RUNTIMES.some((src) => src.includes(quoted));
    assert.ok(inRuntime || page.includes(`t(${quoted})`), `unused entry: ${en}`);
    for (const src of RUNTIMES.filter((s) => s.includes(quoted))) {
      const out = localizeSource(src, "pt-BR");
      assert.ok(!out.includes(quoted) && out.includes(JSON.stringify(tr)), en);
    }
  }
});

test("an unknown lang throws a RangeError", () => {
  assert.throws(() => studioPage(spec({ lang: "xx" })), RangeError);
});
