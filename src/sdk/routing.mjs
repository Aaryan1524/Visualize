// Read-only advice for hosts that have selected Visualize. No lesson code,
// original prompt, browser launch or build is part of the result.
import { routeTopic } from "../studio/router.mjs";
import { CatalogError } from "./catalog.mjs";

// These are output constraints and unrelated tasks. Simply mentioning a
// format ("show how SVG paths work") must not disqualify an explanation.
const otherRequests = [
  /\b(?:one|1|single) (?:short )?sentence only\b/,
  /\b(?:plain text|text|ascii|mermaid|(?:raw )?svg|(?:sql )?query|code|json)(?: source| output)? only\b/,
  /\b(?:only|just) (?:the )?(?:ascii|mermaid|(?:raw )?svg|plain text|sql query|json)\b/,
  /\b(?:return|output|write|give me|provide|use) (?:a |an |plain |raw ){0,2}(?:ascii|mermaid|svg|plain text)(?: (?:tree|diagram|source|code|answer)\b|[.?!]?$)/,
  /\b(?:no|without|skip|avoid|(?:don't|do not) (?:use|generate|create|draw|make)) (?:a |any |the )?(?:diagrams?|visuals?|visuali[sz]ations?|animations?|interactive model)\b/,
  /\b(?:i will|i'll) visuali[sz]e (?:it|this|that) myself\b/,
  /\bwhat does (?:the word )?["']?visuali[sz]e["']? mean\b/,
  /^(?:please )?(?:fix|adjust|style|align|center)\b.*\b(?:css|html|stylesheet)\b/,
  /^(?:(?:can|could|would) you )?(?:please )?(?:generate|create|take|make|draw) (?:\w+ ){0,4}(?:photo|photograph|portrait|wallpaper|logo)\b(?: of| for|[.!?]?$)/,
];

// A catalog can explain a mechanism. It cannot establish what caused an
// individual incident when the question explicitly says observations are missing.
const observations = /(?:logs?|metrics?|telemetry|traces?|readings?|measurements?|observations?|records?|data|evidence)/.source;
const missingObservations = new RegExp(
  /\b(?:no|without|missing|(?:don't|do not|didn't|did not|couldn't) (?:have|collect|record|capture)) /.source +
  /(?:(?:any|the|real|relevant|historical|actual|sensor) ){0,3}/.source + observations +
  /\b(?! (?:loss|(?:is |was |were )?lost|panel|display|overlay|collection)\b)/.source + "|" +
  /\b/.source + observations + / (?:are |is |were |was )?(?:missing|unavailable|not (?:available|collected|recorded))\b/.source
);

function needsIncidentEvidence(text) {
  const specific = /\b(?:our|my|production|incident|yesterday|today|this morning|last (?:night|week|month))\b/;
  const causal = /\b(?:why (?:did|does|is|are|was|were|has|have|my|our|the|this)|what (?:caused|went wrong)|root cause|diagnose)\b/;
  return specific.test(text) && causal.test(text) && missingObservations.test(text);
}

// Compare complete words across punctuation, case and common plurals. Keep
// short identifiers such as V6. Never let the "local:" scope become a topic.
function words(text) {
  const tokens = text?.slice(0, 4096).normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.map(t => t.length >= 5 && /[^siu]s$/.test(t) ? t.slice(0, -1) : t);
}

const generic = new Set((
  "how what when where which who why can will would could want like please let " +
  "the and for this that from with without into over about through under between two " +
  "one time make give see show watch work explain visualize visualise build draw animate " +
  "inside view change compare guided lesson interactive studio mode tutorial step model " +
  "system process example machine engine mechanism concept run take move use happen look " +
  "does are was were have has then than there these those they their our your its you " +
  "diagram visual explanation learn tell guide an of me to as at in by or on it is do be " +
  "fly catch find turn go"
).split(" "));
const informative = t => t.length >= 2 && !generic.has(t);

function phrases(tokens) {
  const pairs = new Set();
  for (let i = 1; i < tokens.length; i++) {
    const a = tokens[i - 1], b = tokens[i];
    if (informative(a) && (informative(b) || b === "engine" || b === "machine") && a !== b) pairs.add(a + " " + b);
  }
  return pairs;
}

function matchLesson(m, terms, pairs) {
  const id = words(m.id.replace(/^local:/, "")).filter(informative);
  const title = words(m.title);
  const subject = new Set([...id, ...title].filter(informative));
  const hits = [...subject].filter(term => terms.has(term));
  // Require corroboration for partial titles. "Jet engine" counts, "jet lag"
  // does not. A short exact subject, model number or acronym can stand alone.
  const titlePairs = [...phrases(title)].filter(pair => pairs.has(pair));
  const acronyms = words(m.title?.slice(0, 4096).match(/\b\w*[A-Z]{2,}\w*\b/g)?.join(" "));
  const singleId = hits.length === 1 && id.includes(hits[0]) &&
    (id.length === 1 || terms.size === 1 || /\d/.test(hits[0]) || acronyms.includes(hits[0]));
  // A single word in a synopsis or control (e.g. "light") is never a
  // subject match. Count each phrase once, even if a panel repeats it.
  const details = phrases(words(m.about));
  for (const label of m.controlLabels ?? []) {
    for (const pair of phrases(words(label))) details.add(pair);
  }
  const extra = [...details].filter(pair => pairs.has(pair) && !titlePairs.includes(pair));
  if (hits.length < 2 && !singleId && !titlePairs.length && !extra.length) return null;
  return {
    id: m.id, title: m.title, engine: m.engine, mode: m.mode, muted: m.muted,
    controlLinkVersion: m.controlLinkVersion, evidenceStatus: m.evidenceStatus, review: m.review,
    matchScore: 4 * hits.length + 2 * titlePairs.length + Math.min(3, extra.length),
    matchBasis: [...titlePairs, ...hits, ...extra].slice(0, 5),
  };
}

function rank(a, b) {
  return b.matchScore - a.matchScore ||
    Number(b.review?.reviewed === true) - Number(a.review?.reviewed === true) ||
    Number(b.controlLinkVersion === 1) - Number(a.controlLinkVersion === 1) ||
    Number(Boolean(b.mode)) - Number(Boolean(a.mode)) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function routeTopicWithCatalog(catalog, { prompt, engine, mode, scanOffset }) {
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 2048) {
    throw new CatalogError("INVALID_INPUT", "Supply a topic of 1 to 2048 characters.");
  }
  const text = prompt.trim().normalize("NFKC").toLowerCase().replaceAll("’", "'").replace(/\s+/g, " ");
  const routing = routeTopic(text, { engine, mode });
  if (otherRequests.some(rule => rule.test(text))) {
    return { action: "skip", reason: "Honor the requested format or task outside Visualize.",
      routing, existingMatches: [], skipped: 0, nextScanOffset: null };
  }
  if (needsIncidentEvidence(text)) {
    return { action: "clarify",
      reason: "Ask for incident evidence such as a redacted trace, timeline or measurements. Without it, offer a hypothetical example and leave the actual cause unknown.",
      routing, existingMatches: [], skipped: 0, nextScanOffset: null };
  }

  const tokens = words(text), terms = new Set(tokens.filter(informative)), pairs = phrases(tokens);
  const { lessons, skipped, nextScanOffset } = catalog.list({ scanOffset });
  const existingMatches = lessons.map(m => matchLesson(m, terms, pairs)).filter(Boolean)
    .sort(rank).slice(0, 3);
  const result = { routing, existingMatches, skipped, nextScanOffset };
  if (existingMatches.length) return { ...result, action: "inspect",
    reason: "Check the subject, controls, evidence and review status before reusing a lesson." };
  if (nextScanOffset != null) return { ...result, action: "scan",
    reason: "Continue with nextScanOffset before concluding that no lesson matches." };
  if (routing.ambiguous) return { ...result, action: "clarify",
    reason: "Clarify the subject or perspective before choosing a renderer." };
  return { ...result, action: "build", reason: "No close match in this scan. Use the recommended engine and view for a new lesson." };
}
