// Engine-independent concept decomposition and multi-candidate representation exploration.
// Pure JS (zero Node dependencies) so CLI, SDK, and browser tooling share one contract.
import { visualCapabilities } from "./planning.mjs";

export const CONCEPT_SCHEMA = "visualize.concept/1";
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

export const BEHAVIOR_FAMILIES = Object.freeze({
  "rotation-transmission": Object.freeze({
    primitives: ["pitch circles", "tooth profiles", "shafts", "angular motion"],
    views: ["mesh"],
    spatialAffinity: "literal",
  }),
  "accumulation-depletion": Object.freeze({
    primitives: ["arrival events", "waiting line", "single service point", "response curve"],
    views: ["flow", "curve", "feedback"],
    spatialAffinity: "behavioral",
  }),
  "propagation": Object.freeze({
    primitives: ["wavefronts", "phase field", "interference envelope"],
    views: [],
    spatialAffinity: "behavioral",
  }),
  "attraction-repulsion": Object.freeze({
    primitives: ["sphere", "circular path", "parabolic path", "velocity comparison"],
    views: ["orbit"],
    spatialAffinity: "literal",
  }),
  "transformation": Object.freeze({
    primitives: ["parameter sweep", "shared value axis", "weighted aggregation"],
    views: ["curve", "weights"],
    spatialAffinity: "mathematical",
  }),
  "selection-weighting": Object.freeze({
    primitives: ["source nodes", "weighted arcs", "normalized matrix", "output vector"],
    views: ["weights"],
    spatialAffinity: "structural",
  }),
  "dependency-causality": Object.freeze({
    primitives: ["nodes", "directed edges", "causal trace"],
    views: ["topology"],
    spatialAffinity: "structural",
  }),
  "conservation-transfer": Object.freeze({
    primitives: ["pitch circles", "shafts", "shared value axis"],
    views: ["mesh", "orbit", "curve"],
    spatialAffinity: "literal",
  }),
  "feedback": Object.freeze({
    primitives: ["spatial actuator", "setpoint marker", "time-response curve", "control components"],
    views: ["feedback"],
    spatialAffinity: "behavioral",
  }),
  "ordering-replacement": Object.freeze({
    primitives: ["indexed lookup", "ordered track", "promotion arc", "eviction slot"],
    views: [],
    spatialAffinity: "structural",
  }),
});

export const KNOWN_BEHAVIORS = Object.freeze(Object.keys(BEHAVIOR_FAMILIES));

const isObj = v => Boolean(v) && typeof v === "object" && !Array.isArray(v) &&
  !Object.keys(v).some(k => FORBIDDEN.has(k));
const nonEmptyText = v => typeof v === "string" && v.trim().length > 0 && v.length <= 400;
const textList = (arr, min = 0, max = 32) =>
  Array.isArray(arr) && arr.length >= min && arr.length <= max && arr.every(nonEmptyText);

export function validateConcept(input) {
  if (!isObj(input)) throw Error("Concept must be a plain object without forbidden keys.");
  const schema = input.schema ?? CONCEPT_SCHEMA;
  if (schema !== CONCEPT_SCHEMA) throw Error(`Expected concept schema "${CONCEPT_SCHEMA}".`);
  if (!nonEmptyText(input.question)) throw Error("Concept requires a clear learning question.");
  if (!nonEmptyText(input.learningObjective)) throw Error("Concept requires a learningObjective.");
  if (!textList(input.entities, 1, 64)) throw Error("Concept requires 1..64 entity names.");
  if (!Array.isArray(input.behaviors) || !input.behaviors.length || input.behaviors.length > 10 ||
      input.behaviors.some(b => !Object.hasOwn(BEHAVIOR_FAMILIES, b))) {
    throw Error("Concept behaviors must be 1..10 values from: " + KNOWN_BEHAVIORS.join(", "));
  }
  for (const field of ["relationships", "state", "transformations", "constraints", "controls", "observables"]) {
    if (input[field] !== undefined && !textList(input[field], 0, 32)) {
      throw Error(`Concept.${field} must be an array of short strings.`);
    }
  }
  return {
    schema: CONCEPT_SCHEMA,
    question: input.question.trim(),
    learningObjective: input.learningObjective.trim(),
    entities: input.entities.map(s => s.trim()),
    behaviors: [...new Set(input.behaviors)],
    relationships: (input.relationships ?? []).map(s => s.trim()),
    state: (input.state ?? []).map(s => s.trim()),
    transformations: (input.transformations ?? []).map(s => s.trim()),
    constraints: (input.constraints ?? []).map(s => s.trim()),
    controls: (input.controls ?? []).map(s => s.trim()),
    observables: (input.observables ?? []).map(s => s.trim()),
    ...(input.syntheticInputs === true ? { syntheticInputs: true } : {}),
  };
}

/**
 * Extracts a normalized engine-independent visualize.concept/1 model from either
 * a raw concept object or a visualize.spec/1 specification (using structural metadata,
 * never topic-name keyword routing).
 */
export function decomposeConcept(input) {
  if (isObj(input) && input.schema === CONCEPT_SCHEMA) return validateConcept(input);
  if (isObj(input) && isObj(input.concept)) return validateConcept({ schema: CONCEPT_SCHEMA, ...input.concept });
  if (!isObj(input) || !Array.isArray(input.entities)) {
    throw Error("Expected a visualize.concept/1 object or visualize.spec/1 specification.");
  }
  const viewToBehaviors = {
    mesh: ["rotation-transmission", "conservation-transfer"],
    flow: ["accumulation-depletion"],
    orbit: ["attraction-repulsion", "conservation-transfer"],
    curve: ["transformation"],
    weights: ["selection-weighting", "transformation"],
    feedback: ["feedback", "accumulation-depletion"],
    topology: ["dependency-causality"],
  };
  const view = input.visual?.view;
  const inferredBehaviors = view && Object.hasOwn(viewToBehaviors, view)
    ? viewToBehaviors[view]
    : (input.model?.equations?.length ? ["transformation"] : ["dependency-causality"]);
  return validateConcept({
    schema: CONCEPT_SCHEMA,
    question: input.visual?.question || input.title || "How does this mechanism work?",
    learningObjective: input.learningLoop?.discover || input.about || input.title || "Predict how changing a control affects the observed state.",
    entities: input.entities.map(e => e.label || e.id),
    behaviors: inferredBehaviors,
    relationships: (input.relationships ?? []).map(r => `${r.from} ${r.kind} ${r.to}`),
    state: (input.model?.equations ?? []).map(eq => eq.label || eq.id),
    transformations: (input.model?.equations ?? []).map(eq => `${eq.id} = ${eq.expr}`),
    constraints: [...(input.model?.assumptions ?? []), ...(input.model?.limits ?? [])].slice(0, 16),
    controls: (input.parameters ?? []).map(p => p.label || p.id),
    observables: (input.model?.equations ?? []).map(eq => eq.id),
    ...(input.visual?.syntheticInputs ? { syntheticInputs: true } : {}),
  });
}

/**
 * Explores multiple candidate visual representations for an engine-independent concept.
 * Always evaluates Engine A (spatial) first, supports hybrid A+C synchronization,
 * rejects generic boxes for dynamic mechanisms, and surfaces honest missing-primitive gaps.
 */
export function exploreRepresentations(input) {
  const concept = decomposeConcept(input);
  const caps = visualCapabilities();
  const dynamic = concept.behaviors.some(b => b !== "dependency-causality") || concept.controls.length > 0;
  const candidates = [];
  const seenViews = new Set();

  // 1. Evaluate all trusted capabilities matching the concept's behaviors (Engine A & hybrid first)
  const matchingEntries = Object.entries(caps).map(([view, meta]) => {
    const matchedBehaviors = concept.behaviors.filter(b => BEHAVIOR_FAMILIES[b].views.includes(view));
    return { view, meta, matchedBehaviors };
  }).filter(entry => entry.matchedBehaviors.length > 0);

  matchingEntries.sort((a, b) => {
    // Prefer full behavior coverage, then Engine A (spatial/hybrid first), then strategy match
    if (b.matchedBehaviors.length !== a.matchedBehaviors.length) {
      return b.matchedBehaviors.length - a.matchedBehaviors.length;
    }
    if (a.meta.engine !== b.meta.engine) return a.meta.engine === "A" ? -1 : 1;
    return a.view.localeCompare(b.view);
  });

  for (const { view, meta, matchedBehaviors } of matchingEntries) {
    if (view === "topology" && dynamic) continue; // Hard rule: never substitute generic boxes for dynamic mechanisms
    seenViews.add(view);
    const uncovered = concept.behaviors.filter(b => !matchedBehaviors.includes(b));
    const missingPrimitives = uncovered.flatMap(b => BEHAVIOR_FAMILIES[b].primitives);
    const isHybrid = Boolean(meta.hybrid);
    candidates.push({
      rank: candidates.length + 1,
      status: uncovered.length === 0 ? "ready" : "composable",
      engine: meta.engine,
      hybrid: isHybrid,
      view,
      strategy: meta.strategy,
      matchedBehaviors,
      uncoveredBehaviors: uncovered,
      availablePrimitives: [...meta.primitives],
      missingPrimitives: [...new Set(missingPrimitives)],
      why: isHybrid
        ? `Engine A spatial representation paired with synchronized quantitative readout (${view}) directly encodes ${matchedBehaviors.join(", ")}.`
        : meta.engine === "A"
          ? `Engine A spatial representation (${view}) lets the learner manipulate and observe ${matchedBehaviors.join(", ")} directly in 3D space.`
          : `Engine C direct quantitative/structural instrument (${view}) preserves exact visual precision for ${matchedBehaviors.join(", ")} without perspective distortion.`,
      risks: meta.engine === "A"
        ? ["Verify spatial depth clarifies the mechanism rather than acting as decoration."]
        : ["Document why a spatial Engine A alternative would obscure or distort the comparison."],
    });
  }

  // 2. Always include an explicit spatial Engine A candidate when none matched yet (Engine-A-First principle)
  if (!candidates.some(c => c.engine === "A")) {
    const primary = concept.behaviors[0];
    const needed = [...new Set(concept.behaviors.flatMap(b => BEHAVIOR_FAMILIES[b].primitives))];
    candidates.unshift({
      rank: 1,
      status: "needs-primitive",
      engine: "A",
      hybrid: concept.observables.length > 0,
      view: null,
      strategy: BEHAVIOR_FAMILIES[primary].spatialAffinity,
      matchedBehaviors: [],
      uncoveredBehaviors: [...concept.behaviors],
      availablePrimitives: [],
      missingPrimitives: needed,
      why: `Evaluate a direct Engine A spatial composition first for ${concept.behaviors.join(" + ")} before falling back to 2D.`,
      risks: ["Requires designing or composing reusable spatial primitives; do not substitute generic card boxes."],
    });
  }

  // 3. Always offer at least one contrasting alternative (quantitative Engine C curve or structural hybrid)
  if (!seenViews.has("curve") && concept.controls.length > 0 && concept.observables.length >= 2) {
    const curveMatched = concept.behaviors.filter(b => BEHAVIOR_FAMILIES[b].views.includes("curve"));
    const curveUncovered = concept.behaviors.filter(b => !BEHAVIOR_FAMILIES[b].views.includes("curve"));
    candidates.push({
      rank: candidates.length + 1,
      status: curveMatched.length > 0 ? "composable" : "supporting-alternative",
      engine: "C",
      hybrid: false,
      view: "curve",
      strategy: "mathematical",
      matchedBehaviors: curveMatched,
      uncoveredBehaviors: curveUncovered,
      availablePrimitives: [...caps.curve.primitives],
      missingPrimitives: [...new Set(curveUncovered.flatMap(b => BEHAVIOR_FAMILIES[b].primitives))],
      why: "Engine C shared-axis parameter sweep provides exact quantitative comparison across control stops.",
      risks: ["Hides spatial structure or discrete events unless paired with an Engine A view."],
    });
  }

  if (dynamic) {
    candidates.push({
      rank: candidates.length + 1,
      status: "rejected",
      engine: "C",
      hybrid: false,
      view: "topology",
      strategy: "structural",
      matchedBehaviors: [],
      uncoveredBehaviors: [...concept.behaviors],
      availablePrimitives: [...caps.topology.primitives],
      missingPrimitives: [...new Set(concept.behaviors.flatMap(b => BEHAVIOR_FAMILIES[b].primitives))],
      why: "Rejected: plain boxes-and-arrows cannot substitute for a dynamic or physical mechanism.",
      risks: ["Hard rejection condition — generic boxes obscure causality and state transitions."],
    });
  }

  // Re-number ranks deterministically
  candidates.forEach((c, i) => { c.rank = i + 1; });
  const recommended = candidates.find(c => c.status === "ready")
    ?? candidates.find(c => c.status === "composable")
    ?? candidates[0];

  const missingCapabilities = recommended.status === "ready"
    ? []
    : recommended.missingPrimitives;

  return {
    schema: "visualize.representation-exploration/1",
    concept,
    status: recommended.status,
    recommended,
    candidates,
    missingCapabilities,
    spatialEvaluatedFirst: candidates[0]?.engine === "A" || candidates.some(c => c.engine === "A"),
  };
}
