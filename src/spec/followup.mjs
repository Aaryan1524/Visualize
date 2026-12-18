// Deterministic, offline Follow-Up Reasoning engine over visualize.spec/1 + visualize.session/1.
// Grounded strictly in declared entities, relationships, equations, assumptions, claims, and live deltas.
import { collectExprIdentifiers, evaluateModelEquations, parseExpr } from "./expr.mjs";

function norm(s) {
  return String(s ?? "").toLowerCase().replace(/[^a-z0-9_-]+/g, " ").trim();
}

function findEntity(spec, qNorm) {
  const words = new Set(qNorm.split(/\s+/));
  return (spec.entities ?? []).find(e =>
    words.has(e.id.toLowerCase()) ||
    qNorm.includes(e.label.toLowerCase()) ||
    e.id.toLowerCase().split(/[-_]/).every(p => p.length >= 3 && words.has(p)),
  ) ?? null;
}

function findEquation(spec, qNorm) {
  const words = new Set(qNorm.split(/\s+/));
  return (spec.model?.equations ?? []).find(eq =>
    words.has(eq.id.toLowerCase()) || (eq.label && qNorm.includes(eq.label.toLowerCase())),
  ) ?? null;
}

function findClaim(spec, qNorm) {
  const words = new Set(qNorm.split(/\s+/));
  return (spec.claims ?? []).find(c => words.has(c.id.toLowerCase())) ?? null;
}

export function answerFollowUp(spec, question, { session = null, sim = null, baselineSim = null } = {}) {
  const q = String(question ?? "").trim();
  const qNorm = norm(q);
  const currentParams = session?.view?.params ?? Object.fromEntries((spec.parameters ?? []).map(p => [p.id, p.default]));
  const liveSim = sim ?? (spec.model?.equations ? evaluateModelEquations(spec.model.equations, currentParams) : currentParams);
  const baseSim = baselineSim ?? (session?.baseline && spec.model?.equations
    ? evaluateModelEquations(spec.model.equations, session.baseline.params)
    : null);

  // 1. Assumptions & model limits
  if (/\b(?:assumptions?|limits?|limitations?|caveats?|valid|approx)\b/.test(qNorm)) {
    const assumptions = spec.model?.assumptions ?? [];
    const limits = spec.model?.limits ?? [];
    return {
      kind: "assumptions",
      answer: `Model "${spec.model?.id ?? spec.id}" assumes: ${assumptions.join("; ")}. Limits: ${limits.join("; ")}.`,
      citations: [
        ...assumptions.map(text => ({ type: "assumption", text })),
        ...limits.map(text => ({ type: "limit", text })),
      ],
      highlightEntities: [],
    };
  }

  // 2. Baseline comparison / "why did X change?"
  const eq = findEquation(spec, qNorm);
  if (/\b(?:why|change|changed|delta|baseline|compare|diff|higher|lower|spike|drop)\b/.test(qNorm) && (eq || session?.baseline)) {
    const targetEq = eq ?? spec.model?.equations?.[0];
    const inputs = targetEq ? [...collectExprIdentifiers(parseExpr(targetEq.expr))] : [];
    const lines = [];
    if (targetEq) {
      lines.push(`${targetEq.label || targetEq.id} = ${targetEq.expr} (currently ${liveSim[targetEq.id]}${targetEq.unit || ""}).`);
    }
    if (session?.baseline && baseSim) {
      const changedInputs = (spec.parameters ?? [])
        .filter(p => session.baseline.params[p.id] !== currentParams[p.id])
        .map(p => `${p.label}: ${session.baseline.params[p.id]}${p.unit || ""} → ${currentParams[p.id]}${p.unit || ""}`);
      if (targetEq) {
        lines.push(`Compared to baseline "${session.baseline.label}": ${baseSim[targetEq.id]}${targetEq.unit || ""} → ${liveSim[targetEq.id]}${targetEq.unit || ""}.`);
      }
      lines.push(changedInputs.length
        ? `Changed inputs: ${changedInputs.join(", ")}.`
        : "No input parameters differ from the pinned baseline.");
    } else {
      lines.push("No baseline is pinned yet. Pin a baseline in Compare to inspect scenario deltas.");
    }
    return {
      kind: "delta",
      answer: lines.join(" "),
      citations: [
        ...(targetEq ? [{ type: "equation", id: targetEq.id, expr: targetEq.expr, dependsOn: inputs }] : []),
      ],
      highlightEntities: (spec.entities ?? []).filter(e => e.props?.metric === targetEq?.id).map(e => e.id),
    };
  }

  // 3. Claim / evidence inquiry
  const claim = findClaim(spec, qNorm);
  if (claim || /\b(?:claims?|evidence|sources?|proof|verified)\b/.test(qNorm)) {
    const step = session?.view?.step ?? 0;
    const matched = claim ? [claim] : (spec.claims ?? []).filter(c => !c.steps || c.steps.includes(step));
    if (!matched.length) {
      return {
        kind: "evidence",
        answer: "No explicit claims are attached to this step. Check model assumptions and limits.",
        citations: [],
        highlightEntities: [],
      };
    }
    return {
      kind: "evidence",
      answer: matched.map(c => `[${c.id} · ${c.kind}] ${c.text} (Basis: ${c.basis})`).join(" "),
      citations: matched.map(c => ({ type: "claim", id: c.id, kind: c.kind, basis: c.basis, sources: c.sources ?? [] })),
      highlightEntities: [...new Set(matched.flatMap(c => c.entityIds ?? []))],
    };
  }

  // 4. Entity & dependency inquiry
  const entity = findEntity(spec, qNorm)
    ?? (session?.view?.focusEntity ? (spec.entities ?? []).find(e => e.id === session.view.focusEntity) : null);
  if (entity) {
    const incoming = (spec.relationships ?? []).filter(r => r.to === entity.id);
    const outgoing = (spec.relationships ?? []).filter(r => r.from === entity.id);
    const linkedClaims = (spec.claims ?? []).filter(c =>
      (entity.claimIds ?? []).includes(c.id) || (c.entityIds ?? []).includes(entity.id));
    const parts = [
      `${entity.label} (${entity.kind}${entity.inferred ? ", inferred" : ""}): ${entity.description || "Declared component."}`,
    ];
    if (incoming.length) parts.push("Receives from: " + incoming.map(r => `${r.from} (${r.kind}${r.label ? ": " + r.label : ""})`).join(", ") + ".");
    if (outgoing.length) parts.push("Feeds/affects: " + outgoing.map(r => `${r.to} (${r.kind}${r.label ? ": " + r.label : ""})`).join(", ") + ".");
    if (entity.props?.metric && Object.hasOwn(liveSim, entity.props.metric)) {
      parts.push(`Live readout ${entity.props.metric} = ${liveSim[entity.props.metric]}.`);
    }
    if (linkedClaims.length) parts.push("Linked claims: " + linkedClaims.map(c => c.id).join(", ") + ".");
    const highlights = /\b(?:depend|upstream|downstream|feed|connect|impact|affect)/.test(qNorm)
      ? [...new Set([entity.id, ...incoming.map(r => r.from), ...outgoing.map(r => r.to)])]
      : [entity.id];
    return {
      kind: "entity",
      answer: parts.join(" "),
      citations: [
        { type: "entity", id: entity.id, kind: entity.kind },
        ...incoming.map(r => ({ type: "relationship", from: r.from, to: r.to, kind: r.kind })),
        ...outgoing.map(r => ({ type: "relationship", from: r.from, to: r.to, kind: r.kind })),
        ...linkedClaims.map(c => ({ type: "claim", id: c.id, kind: c.kind })),
      ],
      highlightEntities: highlights,
    };
  }

  // 5. Fallback overview (never invents unsupported claims)
  return {
    kind: "overview",
    answer: `${spec.title} (${spec.intent} · ${spec.entities.length} entities, ${spec.relationships.length} relationships). Ask about a specific entity (${spec.entities.map(e => e.id).join(", ")}), model assumptions, claims, or baseline deltas.`,
    citations: [{ type: "spec", id: spec.id, intent: spec.intent }],
    highlightEntities: [],
  };
}
