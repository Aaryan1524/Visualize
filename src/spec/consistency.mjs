// Negative evidence only. A match can stop a build, never authorize one.
// These are conflicts with particular renderer invariants, not a topic router.
const contradictions = {
  mesh: [
    ["external contact", /\b(?:belts?|pulleys?|chain drives?|sprockets?)\b/i],
    ["fixed axes", /\b(?:planetary|epicyclic|ring gear|orbiting gears?)\b/i],
    ["opposite rotation", /\b(?:same (?:direction|way)|co[- ]?rotat\w*|both (?:turn |spin )?clockwise)\b/i],
  ],
  flow: [
    ["arrival order", /\b(?:priorit\w*|preempt\w*|triage|severity|most severe|lifo|last.in.first.out|jumps? the (?:line|queue)|not first.come)\b/i],
    ["single server", /\b(?:parallel|multiple|two|multi)[ -](?:servers?|workers?|service stations?)\b/i],
  ],
  feedback: [
    ["continuous PID", /\b(?:on\s*[/–-]\s*off|bang.bang|hysteresis|(?:no|without) (?:controller )?gains?|open.loop|no feedback)\b/i],
    ["mechanical plant", /\b(?:thermostat|furnace|thermal plant)\b/i],
  ],
  orbit: [
    ["free motion", /\b(?:drag|air resistance|orbital decay|decay(?:ing)? orbit|powered flight)\b/i],
  ],
  weights: [
    ["synthetic single query", /\b(?:multi.head|production logits|measured weights|real model weights)\b/i],
  ],
  topology: [
    ["static relationships", /\b(?:circulat\w*|pump(?:s|ed|ing)?|flows?|flowing|moves?|moving|changes? over time|transfers?|animat\w*|propagat\w*|rotat\w*|evict\w*|velocity|latency|oscillat\w*)\b/i],
  ],
};

function visibleText(input, concept) {
  return [
    concept.question, concept.learningObjective, ...concept.entities, ...concept.controls,
    ...concept.observables, ...concept.relationships, input.title, input.about,
    input.visual?.question, input.visual?.shortTitle,
    ...(input.entities ?? []).flatMap(e => [e?.label,e?.description]),
    ...(input.steps ?? []).flatMap(s => [s?.title,s?.narration,s?.tryOut?.prompt]),
    ...(input.parameters ?? []).map(p => p?.label),
    ...Object.values(input.learningLoop ?? {}),
  ].filter(v => typeof v === "string").map(t => t.normalize("NFKC").replace(/\s+/g," "));
}

export function conflictingClaims(view, input, concept) {
  const rules = contradictions[view];
  if (!rules) return [];
  const fields = visibleText(input, concept);
  const conflicts = [];
  for (const [invariant, pattern] of rules) {
    for (const field of fields) {
      const claim = view === "orbit" ? field.replace(/\b(?:no|without|ignoring|negligible|exclude[sd]?) (?:atmospheric )?(?:drag|air resistance)\b/gi,"") : field;
      const match = claim.match(pattern);
      if (match) {
        conflicts.push(invariant + " conflicts with “" + match[0] + "”");
        break;
      }
    }
  }
  return conflicts;
}

// An empty simulation and the selected view are not evidence of a static task.
export function staticObjective(concept) {
  return /\b(?:connect\w*|depend\w*|contain\w*|imports?|includes?|hierarchy|structure|topology|composition|components?|parts?|references?|belongs?|nested|relationships?)\b/i
    .test(concept.question + " " + concept.learningObjective);
}

export function equivalentFact(actual, expected) {
  if (typeof actual !== "string") return actual === expected;
  const normalized = actual.trim();
  if (typeof expected === "number") {
    return /^-?\d+(?:\.\d+)?$/.test(normalized) && Number(normalized) === expected;
  }
  return normalized.replace(/[·⋅]/g,"*") === expected;
}
