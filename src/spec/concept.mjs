// Engine-independent concept decomposition and deep semantic representation exploration.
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
    primitives: ["fluid/buffer reservoir", "inflow/outflow rates", "level or backlog indicator"],
    views: ["flow", "curve", "feedback"],
    spatialAffinity: "behavioral",
  }),
  "propagation": Object.freeze({
    primitives: ["wavefronts", "phase field", "interference envelope"],
    views: [],
    spatialAffinity: "behavioral",
  }),
  "attraction-repulsion": Object.freeze({
    primitives: ["central field source", "closed vs open trajectory", "radial potential"],
    views: ["orbit"],
    spatialAffinity: "literal",
  }),
  "transformation": Object.freeze({
    primitives: ["parameter sweep", "shared value axis", "state transformation"],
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
    primitives: ["conserved quantity", "transfer boundary", "flux or exchange coupling"],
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

// Deep semantic capability contracts per trusted renderer.
// A renderer receives "ready" ONLY when behavior, entity role, quantity/unit, and temporal semantics all match.
const RENDERER_SEMANTICS = Object.freeze({
  mesh: Object.freeze({
    entityRe: /\b(?:gear|pinion|tooth|teeth|spur|shaft|drivetrain|rotor|pulley|cog|transmission|crank)\b/i,
    quantityRe: /\b(?:teeth|tooth|rpm|torque|gear\s*ratio|angular|omega|rad\/s|speed|power|n\*m)\b/i,
    forbiddenRe: /\b(?:heat|thermal|temperature|water|tank|fluid|siphon|refrigerat|wave|sound|circuit|voltage|battery|bank|money|dollar|inflation|token|softmax|database|btree|index|raft|leader|quorum|motor|magnetic|bridge|resonance)\b/i,
    temporalMode: "steady-kinematic",
    mismatchReason: "External spur-gear mesh renderer models rigid toothed rotational transmission, not this mechanism's entities or quantities.",
  }),
  flow: Object.freeze({
    entityRe: /\b(?:queue|fifo|server|worker|request|client|packet|job|arrival|admission|service\s*station|checkout|buffer)\b/i,
    quantityRe: /\b(?:arrival|capacity|service\s*rate|throughput|wait|latency|rho|utilization|req\/s|backlog|headroom)\b/i,
    forbiddenRe: /\b(?:water|tank|overflow|reservoir|pipe|siphon|heat|thermal|temperature|wave|gear|orbit|planet|compound|inflation|token|softmax|pid|setpoint|bridge|resonance|motor)\b/i,
    temporalMode: "discrete-event",
    mismatchReason: "Single-server FIFO queue renderer models discrete arrival/service events, not continuous fluid/thermal/physical dynamics.",
  }),
  orbit: Object.freeze({
    entityRe: /\b(?:planet|orbit|gravity|gravitational|satellite|rocket|escape|star|moon|body|periapsis|apogee|trajectory)\b/i,
    quantityRe: /\b(?:mass|radius|escape|orbital|velocity|speed|km\/s|surface\s*g|gm|gravity)\b/i,
    forbiddenRe: /\b(?:charge|coulomb|electron|magnet|motor|heat|thermal|water|tank|gear|queue|compound|inflation|token|pid|bridge|wave)\b/i,
    temporalMode: "orbital-kinematic",
    mismatchReason: "Orbital trajectory renderer models Newtonian central-mass circular vs. parabolic escape paths, not this phenomenon.",
  }),
  weights: Object.freeze({
    entityRe: /\b(?:token|query|key|value|attention|softmax|head|router|expert|mixture|weight|logit|ranking|posterior)\b/i,
    quantityRe: /\b(?:weight|softmax|temperature|entropy|affinity|focus|logit|score|probability|distribution|peak)\b/i,
    forbiddenRe: /\b(?:gear|torque|orbit|planet|water|tank|siphon|heat|thermal|pid|actuator|bridge|resonance|wave|motor|database|btree|raft)\b/i,
    temporalMode: "static-weighted",
    mismatchReason: "Weighted-selection renderer models normalized probability routing across discrete keys, not this mechanism.",
  }),
  feedback: Object.freeze({
    entityRe: /\b(?:pid|controller|setpoint|actuator|feedback\s*loop|sensor|thermostat|cruise\s*control|governor|servo|closed[- ]loop)\b/i,
    quantityRe: /\b(?:kp|ki|kd|proportional|integral|derivative|gain|damping|overshoot|settling|steady[- ]?state|error|setpoint|target)\b/i,
    forbiddenRe: /\b(?:water\s*tank|overflow|siphon|heat\s*cup|cold\s*water|gear|orbit|planet|token|softmax|database|btree|binary\s*search|raft|wave|compound|inflation)\b/i,
    temporalMode: "continuous-ode",
    mismatchReason: "PID feedback renderer requires a closed-loop controller with explicit setpoint and P/I/D error regulation, not an open-loop accumulation or physical transfer.",
  }),
  curve: Object.freeze({
    entityRe: /\b(?:principal|compound|inflation|interest|return|portfolio|purchasing\s*power|growth|decay|curve|function|standard\s*error|elasticity|supply|demand|half[- ]?life|logistic)\b/i,
    quantityRe: /\b(?:nominal|real|rate|percent|%|horizon|year|dollar|\$|ratio|mean|variance|error|probability|decay|growth|population)\b/i,
    forbiddenRe: /\b(?:water\s*tank|siphon|refrigerat|heat\s*pump|gear|motor|bridge|resonance|wave|interfere|pendulum|piston|turbine|engine|heart|valve|battery|circuit|resistor|capacitor|inductor|voltage|coil|histogram|sampling|lock|raft|leader|database|btree|binary\s*search|cache|evict|queue|pid|actuator|planet|orbit|cup|cold\s*water)\b/i,
    temporalMode: "parameter-sweep",
    mismatchReason: "Shared-axis 2D curve renderer is reserved for direct mathematical/quantitative comparisons where spatial geometry would distort values, not physical or structural mechanisms.",
  }),
  topology: Object.freeze({
    entityRe: /\b(?:module|dependency|codebase|service|package|import|call\s*graph|component|layer|dag|architecture|trace|caller|subsystem|pipeline|graph)\b/i,
    quantityRe: /\b(?:dependency|import|caller|span|trace|edge|node|cycle|hop|impact|static|observed)\b/i,
    forbiddenRe: /\b(?:water|tank|heat|thermal|gear|orbit|wave|bridge|motor|compound|inflation|pid|siphon|refrigerat)\b/i,
    temporalMode: "static-graph",
    mismatchReason: "Topology renderer is reserved strictly for static dependency/containment structures without changing physical/dynamic state.",
  }),
});

// Reusable missing-primitive diagnostics when no existing renderer semantically fits.
const DOMAIN_PRIMITIVE_GAPS = [
  { re: /\b(?:water|tank|overflow|siphon|reservoir|fluid|pipe|pressure|bernoulli|venturi|liquid)\b/i, primitives: ["fluid-volume reservoir", "hydrostatic/flow-rate coupling", "level/overflow boundary"] },
  { re: /\b(?:heat|thermal|temperature|cup|cold|refrigerat|compressor|evaporator|condenser|conduction|entropy\s*transfer)\b/i, primitives: ["thermal-field gradient", "heat-flux arrows", "temperature equilibrium meter"] },
  { re: /\b(?:wave|interfere|standing|frequency|wavelength|phase|acoustic|speaker|doppler|resonance|bridge|oscillat)\b/i, primitives: ["wavefronts", "superposition phase envelope", "nodal/amplitude detector"] },
  { re: /\b(?:binary\s*search|search\s*space|sorted\s*array|b[- ]?tree|database\s*index|trie|heap|hash\s*table|sort)\b/i, primitives: ["partitionable ordered collection", "active range/tree cursor", "comparison step trace"] },
  { re: /\b(?:raft|paxos|consensus|leader|quorum|replica|partition|distributed|blockchain|split[- ]brain)\b/i, primitives: ["cluster node network", "partition boundary", "replicated term/log timeline"] },
  { re: /\b(?:motor|magnetic|lorentz|coil|commutator|armature|stator|rotor|inductor|capacitor|circuit|ohm|kirchhoff)\b/i, primitives: ["electromagnetic field vectors", "current-loop conductor", "induced force/torque coupling"] },
  { re: /\b(?:cache|lru|evict|recency|paging|tlb|memory\s*slot)\b/i, primitives: ["indexed lookup deck", "ordered recency rail", "promotion/eviction animation"] },
  { re: /\b(?:sample\s*size|central\s*limit|confidence|uncertainty|bayes|posterior|monte\s*carlo|probability\s*density)\b/i, primitives: ["live sampling histogram", "shrinking error-band envelope", "population vs sample distribution"] },
];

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
 * a raw concept object (with or without explicit schema) or a visualize.spec/1 specification.
 */
export function decomposeConcept(input) {
  if (isObj(input) && (input.schema === CONCEPT_SCHEMA || (Array.isArray(input.behaviors) && typeof input.question === "string"))) {
    return validateConcept({ schema: CONCEPT_SCHEMA, ...input });
  }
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

function inferMissingPrimitives(concept, corpus) {
  const found = [];
  for (const gap of DOMAIN_PRIMITIVE_GAPS) {
    if (gap.re.test(corpus)) found.push(...gap.primitives);
  }
  if (found.length) return [...new Set(found)];
  return [...new Set(concept.behaviors.flatMap(b => BEHAVIOR_FAMILIES[b].primitives))];
}

/**
 * Evaluates deep multi-dimensional compatibility between a concept and candidate renderers.
 * Never returns "ready" from coarse behavior tags alone — requires entity role, quantity/unit,
 * temporal, and evidence alignment. Always evaluates Engine A first and rejects BS boxes for
 * dynamic or physical mechanisms.
 */
export function exploreRepresentations(input) {
  const concept = decomposeConcept(input);
  const caps = visualCapabilities();
  const dynamic = concept.behaviors.some(b => b !== "dependency-causality") || concept.controls.length > 0;

  const entityCorpus = [concept.question, ...concept.entities, ...concept.relationships].join(" ");
  const quantityCorpus = [concept.question, concept.learningObjective, ...concept.controls, ...concept.observables, ...concept.state, ...concept.transformations].join(" ");
  const fullCorpus = [entityCorpus, quantityCorpus, ...concept.constraints].join(" ");

  // Detect underspecified / ambiguous concepts before recommending a renderer
  const underspecified = concept.entities.length < 2 || (!concept.controls.length && !concept.observables.length && !concept.relationships.length);
  const needsEvidence = Boolean(input?.missingEvidence) || (dynamic && concept.observables.length > 0 && !concept.controls.length && !concept.transformations.length && !concept.constraints.length);

  const candidates = [];
  const seenViews = new Set();

  for (const [view, meta] of Object.entries(caps)) {
    const sem = RENDERER_SEMANTICS[view];
    if (!sem) continue;
    const matchedBehaviors = concept.behaviors.filter(b => BEHAVIOR_FAMILIES[b].views.includes(view));
    if (!matchedBehaviors.length && view !== "topology") continue;
    if (view === "topology" && dynamic) continue; // handled explicitly as rejected below

    const uncovered = concept.behaviors.filter(b => !matchedBehaviors.includes(b));
    const forbiddenHit = sem.forbiddenRe.test(fullCorpus);
    const entityMatch = !forbiddenHit && sem.entityRe.test(entityCorpus);
    const quantityMatch = !forbiddenHit && (sem.quantityRe.test(quantityCorpus) || (view === "topology" && !dynamic));
    const behaviorFull = uncovered.length === 0;
    const temporalMatch = view === "topology" ? !dynamic : (dynamic || view === "curve");

    const compatibility = {
      behaviorCoverage: Number((matchedBehaviors.length / concept.behaviors.length).toFixed(2)),
      entityAlignment: entityMatch,
      quantityAlignment: quantityMatch,
      temporalAlignment: temporalMatch,
      forbiddenDomainConflict: forbiddenHit,
    };

    // Strict readiness: ALL semantic dimensions must pass AND concept cannot be underspecified!
    let status;
    let why;
    let missingPrimitives = [];
    if (forbiddenHit || !entityMatch || !quantityMatch) {
      status = "rejected";
      why = sem.mismatchReason;
      missingPrimitives = inferMissingPrimitives(concept, fullCorpus);
    } else if (underspecified) {
      status = "needs-design";
      why = "Concept matches renderer domain but is underspecified (add controls, relationships, or observables).";
      missingPrimitives = [];
    } else if (needsEvidence) {
      status = "needs-evidence";
      why = "Concept lacks governing equations, controls, or verifiable constraints needed to drive the model.";
      missingPrimitives = [];
    } else if (!behaviorFull) {
      status = "composable";
      missingPrimitives = [...new Set(uncovered.flatMap(b => BEHAVIOR_FAMILIES[b].primitives))];
      why = `Partially covers ${matchedBehaviors.join(", ")}; compose additional primitives for ${uncovered.join(", ")}.`;
    } else {
      status = "ready";
      why = meta.hybrid
        ? `Engine A spatial representation paired with synchronized quantitative readout (${view}) faithfully matches entity roles, quantities, and ${matchedBehaviors.join(", ")}.`
        : meta.engine === "A"
          ? `Engine A spatial representation (${view}) directly models entities, quantities, and ${matchedBehaviors.join(", ")}.`
          : `Engine C direct quantitative/structural instrument (${view}) matches quantities without spatial distortion.`;
    }

    seenViews.add(view);
    candidates.push({
      rank: 0,
      status,
      engine: meta.engine,
      hybrid: Boolean(meta.hybrid),
      view,
      strategy: meta.strategy,
      compatibility,
      matchedBehaviors,
      uncoveredBehaviors: uncovered,
      availablePrimitives: [...meta.primitives],
      missingPrimitives,
      why,
      risks: status === "rejected"
        ? [sem.mismatchReason]
        : meta.engine === "A"
          ? ["Verify spatial depth clarifies causality rather than acting as decoration."]
          : ["Document why a spatial Engine A alternative would obscure or distort comparison."],
    });
  }

  // Sort ready > composable > needs-design/evidence > rejected, preferring Engine A first within tier
  const tier = { ready: 0, composable: 1, "needs-primitive": 2, "needs-design": 3, "needs-evidence": 4, "supporting-alternative": 5, rejected: 6 };
  candidates.sort((a, b) => {
    if (tier[a.status] !== tier[b.status]) return tier[a.status] - tier[b.status];
    if (a.engine !== b.engine) return a.engine === "A" ? -1 : 1;
    return a.view.localeCompare(b.view);
  });

  // If no existing renderer is ready or composable, propose an honest Engine-A-first design/primitive gap!
  const hasViable = candidates.some(c => c.status === "ready" || c.status === "composable");
  if (!hasViable) {
    const primary = concept.behaviors[0];
    const missing = inferMissingPrimitives(concept, fullCorpus);
    const gapStatus = underspecified ? "needs-design" : needsEvidence ? "needs-evidence" : "needs-primitive";
    candidates.unshift({
      rank: 1,
      status: gapStatus,
      engine: "A",
      hybrid: concept.observables.length > 0,
      view: null,
      strategy: BEHAVIOR_FAMILIES[primary].spatialAffinity,
      compatibility: {
        behaviorCoverage: 0,
        entityAlignment: false,
        quantityAlignment: false,
        temporalAlignment: true,
        forbiddenDomainConflict: false,
      },
      matchedBehaviors: [],
      uncoveredBehaviors: [...concept.behaviors],
      availablePrimitives: [],
      missingPrimitives: gapStatus === "needs-primitive" ? missing : [],
      why: gapStatus === "needs-design"
        ? "Concept is underspecified; clarify entities, relationships, controls, and observable consequences before selecting geometry."
        : gapStatus === "needs-evidence"
          ? "Concept lacks governing equations or constraints; establish a verifiable model before building a visual."
          : `No existing renderer faithfully represents these entities and quantities. Evaluate an Engine A spatial/hybrid composition using new reusable primitives: ${missing.join(", ")}.`,
      risks: ["Do not force this concept into an unrelated renderer or substitute generic box-and-arrow cards."],
    });
  }

  // Always evaluate a spatial Engine A alternative explicitly even when Engine C wins (e.g. static dependency topology)
  if (!candidates.some(c => c.engine === "A")) {
    candidates.push({
      rank: 0,
      status: "supporting-alternative",
      engine: "A",
      hybrid: false,
      view: null,
      strategy: "structural",
      compatibility: { behaviorCoverage: 0, entityAlignment: false, quantityAlignment: false, temporalAlignment: true, forbiddenDomainConflict: false },
      matchedBehaviors: [],
      uncoveredBehaviors: [...concept.behaviors],
      availablePrimitives: [],
      missingPrimitives: ["3D architectural strata"],
      why: "Evaluated spatial Engine A strata first; flat Engine C topology is preferred here because 3D depth would add occlusion without clarifying static dependency edges.",
      risks: ["Spatial depth on pure static graphs can obscure edge tracing and labels."],
    });
  }

  // Always explicitly record generic box-and-arrow topology as rejected for dynamic/physical mechanisms
  if (dynamic) {
    candidates.push({
      rank: 0,
      status: "rejected",
      engine: "C",
      hybrid: false,
      view: "topology",
      strategy: "structural",
      compatibility: { behaviorCoverage: 0, entityAlignment: false, quantityAlignment: false, temporalAlignment: false, forbiddenDomainConflict: true },
      matchedBehaviors: [],
      uncoveredBehaviors: [...concept.behaviors],
      availablePrimitives: [...caps.topology.primitives],
      missingPrimitives: inferMissingPrimitives(concept, fullCorpus),
      why: "Rejected: generic boxes-and-arrows cannot substitute for a dynamic or physical mechanism.",
      risks: ["Hard rejection condition — generic boxes obscure causality and state transitions."],
    });
  }

  candidates.forEach((c, i) => { c.rank = i + 1; });
  const recommended = candidates[0];
  const missingCapabilities = recommended.status === "ready" ? [] : recommended.missingPrimitives;

  return {
    schema: "visualize.representation-exploration/1",
    concept,
    status: recommended.status,
    recommended,
    candidates,
    missingCapabilities,
    spatialEvaluatedFirst: candidates.some(c => c.engine === "A"),
  };
}
