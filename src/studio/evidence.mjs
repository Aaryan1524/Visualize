// Plain data only. A claim can cite a publication or a local artifact without
// embedding that artifact or contacting any service when opening the lesson.
export const kinds = ["sourced", "observed", "derived", "simulated", "estimated",
  "illustrative", "analogy", "disputed", "unknown"];

const text = v => typeof v === "string" && v.trim().length > 0;
const list = v => Array.isArray(v) && v.length > 0;
const validId = id => text(id) && /^[a-z][a-z0-9-]{0,79}$/.test(id);
function check(ok, problem) {
  if (!ok) throw new Error("Evidence: " + problem);
}

function checkRule(rule, id) {
  check(text(rule?.field) && /^[A-Za-z_]\w*$/.test(rule.field), id + " needs a model field");
  const { eq, min, max } = rule;
  const equal = typeof eq === "boolean" || text(eq) || Number.isFinite(eq);
  const bounds = (min !== undefined || max !== undefined)
    && (min === undefined || Number.isFinite(min))
    && (max === undefined || Number.isFinite(max))
    && !(min > max);
  check(equal ? min === undefined && max === undefined : eq === undefined && bounds,
    id + " needs eq or finite min/max bounds");
  check(Object.keys(rule).every(k => ["field","eq","min","max"].includes(k)), id + " has an unknown comparison");
}

export function validateEvidence({ evidence: e, steps, variants = [] }) {
  check(e?.version === 1, "expected version 1. Complete evidence.json before review.");
  check(e.draft === undefined || e.draft === false, "remove draft only after completing evidence.json");
  check(list(steps) && list(e.claims) && list(e.limits) && e.limits.every(text),
    "provide claims and plain-language model limits");
  check(Array.isArray(e.sources), "sources must be an array");
  const sources = new Map(), ids = new Set(), covered = new Set(), success = new Set();
  for (const s of e.sources) {
    check(validId(s?.id) && !sources.has(s.id), "invalid or duplicate source ID");
    check(text(s.title) && text(s.location), s.id + " needs a title and exact location");
    if (s.url !== undefined) {
      check(text(s.url) && /^https?:\/\//.test(s.url) && URL.canParse(s.url)
        && !new URL(s.url).username && !new URL(s.url).password, s.id + " needs an HTTP(S) URL without credentials");
      check(text(s.accessed) && /^\d{4}-\d\d-\d\d$/.test(s.accessed) && Number.isFinite(Date.parse(s.accessed))
        && new Date(s.accessed).toISOString().startsWith(s.accessed), s.id + " needs an access date YYYY-MM-DD");
    } else check(text(s.revision), s.id + " needs a local revision or URL");
    sources.set(s.id, s);
  }
  const names = new Set(variants.map(v => v.name));
  for (const c of e.claims) {
    check(validId(c?.id) && !ids.has(c.id), "invalid or duplicate claim ID");
    ids.add(c.id);
    check(kinds.includes(c.kind) && text(c.text) && text(c.basis), c.id + " needs a kind, statement and basis");
    check(list(c.steps) && c.steps.every(i => Number.isInteger(i) && i >= 0 && i < steps.length),
      c.id + " has missing or invalid zero-based steps");
    const refs = c.sources ?? [];
    check(Array.isArray(refs) && refs.every(id => sources.has(id)), c.id + " references an unknown source");
    if (["sourced","observed"].includes(c.kind)) check(refs.length, c.id + " needs a reference");
    if (c.kind === "disputed") {
      check(new Set(refs.map(id => sources.get(id).url || sources.get(id).revision)).size >= 2,
        c.id + " needs two distinct references for a dispute");
    }
    const when = c.when ?? "always";
    check(["always","success","preset"].includes(when), c.id + " has invalid scope");
    if (c.variant !== undefined) check(names.has(c.variant) && when === "preset", c.id + " needs a known preset");
    if (when !== "always" || c.checks !== undefined) {
      check(list(c.checks), c.id + " needs checks");
      for (const r of c.checks) checkRule(r, c.id);
    }
    for (const i of c.steps) {
      covered.add(i);
      if (when === "success") {
        check(steps[i].tryOut, c.id + " needs a challenge on step " + i);
        success.add(i);
      }
    }
  }
  steps.forEach((s, i) => {
    check(covered.has(i), "step " + i + " has no claims");
    check(!s.tryOut || success.has(i), "step " + i + " needs an independent success claim with checks");
    check(!s.variant || names.has(s.variant), "unknown entry variant at step " + i);
  });
  return e;
}
