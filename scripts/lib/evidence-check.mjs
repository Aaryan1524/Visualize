import { validateEvidence } from "../../src/studio/evidence.mjs";
import { normalizeDisplayText } from "../studio-voice.mjs";

export function checkLesson(config) {
  validateEvidence(config);
  const variants = config.variants?.length ? config.variants.map(v => v.name) : ["default"];
  if (new Set(variants).size !== variants.length) throw new Error("Duplicate variant name");
  for (const [i, step] of config.steps.entries()) {
    for (const key of Object.keys(step.narrationByVariant ?? {})) {
      if (!variants.includes(key)) throw new Error("Unknown narration variant " + key);
    }
    for (const name of variants) {
      const expected = normalizeDisplayText(step.narrationByVariant?.[name] ?? step.narration);
      if (!expected) throw new Error("Missing narration on step " + i);
      if (config.voice == null) continue;
      const clips = config.voice.variants?.[name];
      if (!Array.isArray(clips) || clips.length !== config.steps.length ||
          !clips[i]?.audio || clips[i].text !== expected) {
        throw new Error("Missing or stale voice transcript for " + name + " step " + i + ". Regenerate voice.json.");
      }
    }
  }
}

// Puppeteer serializes this function. Run models and predicates in the page,
// never in Node during intake of a contributed HTML file.
export function auditStates(config, model, budget = 100000) {
  const { steps, controls = [], evidence } = config;
  const variants = config.variants?.length ? config.variants : [{ name: "default", defaults: {} }];
  const axes = controls.map(c => {
    const count = c.values?.length ?? Math.floor((c.max - c.min) / c.step + 1e-9) + 1;
    if (!Number.isSafeInteger(count) || count < 1 || !(c.step > 0)) throw new Error("Invalid control " + c.id);
    return { id: c.id, count, at: i => c.values ? c.values[i] : Number((c.min + i * c.step).toPrecision(14)) };
  });
  const combinations = axes.reduce((n, a) => n * a.count, 1);
  const sampled = combinations > budget;
  const witnesses = {};
  let tested = 0;
  for (const [index, step] of steps.entries()) {
    const claims = evidence.claims.filter(c => c.steps.includes(index) && c.checks);
    const accepts = step.tryOut ? new Function("return (" + step.tryOut.checkSrc + ")")() : null;
    for (const { name, defaults } of variants) {
      const base = { ...defaults, ...step.sim };
      // Director.seekStep preserves non-default variant parameters even
      // when the storyboard specifies a different value for that field.
      if (name !== variants[0].name) {
        for (const [key, value] of Object.entries(defaults ?? {})) {
          if (variants.some(v => v.defaults?.[key] !== variants[0].defaults?.[key])) base[key] = value;
        }
      }
      for (const c of controls) {
        if (c.values && !c.values.includes(base[c.id])) {
          throw new Error("Step " + index + " (" + name + ") needs an allowed stop for " + c.id);
        }
      }
      function probe(params, preset) {
        const sim = model(params, name, 0);
        tested++;
        const passed = accepts && accepts(sim, params, name);
        if (accepts && typeof passed !== "boolean") throw new Error("Step " + index + " must return a boolean");
        if (passed) witnesses[index] ??= { name, params };
        for (const c of claims) {
          if (c.when === "success" && !passed) continue;
          if (c.when === "preset" && (!preset || (c.variant && c.variant !== name))) continue;
          for (const r of c.checks) {
            const value = sim?.[r.field];
            const valid = r.eq !== undefined ? value === r.eq :
              Number.isFinite(value) && value >= (r.min ?? -Infinity) && value <= (r.max ?? Infinity);
            if (!valid) throw new Error("Evidence " + c.id + " failed on step " + index + " (" + name +
              ") " + JSON.stringify(params) + ": " + r.field + "=" + value + ", expected " + JSON.stringify(r));
          }
        }
      }
      probe(base, true);
      if (!accepts && !claims.some(c => !c.when || c.when === "always")) continue;
      // Exhaust small grids. On large grids include extremes, quartiles and
      // reproducible mixed settings, and explicitly report the sampling limit.
      if (sampled) {
        for (const a of axes) {
          const count = Math.min(a.count, 101);
          for (let i = 0; i < count; i++) {
            probe({ ...base, [a.id]: a.at(Math.round(i * (a.count - 1) / Math.max(1, count - 1))) }, false);
          }
        }
      }
      let seed = 12345;
      for (let n = 0; n < Math.min(budget, combinations); n++) {
        const params = { ...base };
        let pos = n;
        for (const a of axes) {
          let i = pos % a.count;
          pos = Math.floor(pos / a.count);
          if (sampled) {
            seed = (1664525 * seed + 1013904223) >>> 0;
            i = n < 5 ? Math.round(n * (a.count - 1) / 4) : Math.floor(seed / 4294967296 * a.count);
          }
          params[a.id] = a.at(i);
        }
        probe(params, false);
      }
    }
    if (accepts && !witnesses[index]) throw new Error("No passing state found for step " + index + (sampled ? " in sample" : ""));
  }
  return { tested, sampled, witnesses };
}
