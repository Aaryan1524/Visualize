// Pure zero-Node-dependency physical dimensional analysis & numerical boundary checker.
// Verifies unit compatibility across visualize.spec/1 equations, catches mixed-unit errors,
// non-finite boundary blowups, and extrapolated inputs outside declared parameter ranges.
import { parseExpr, evaluateModelEquations } from "../spec/expr.mjs";

// Base dimension vector: [L (length), M (mass), T (time), I (current), K (temp), N (amount), C (currency)]
export const DIM_NAMES = Object.freeze(["L", "M", "T", "I", "K", "N", "C"]);
const ZERO = Object.freeze([0, 0, 0, 0, 0, 0, 0]);

const UNIT_TABLE = Object.freeze({
  // Dimensionless
  "1": ZERO,
  "%": ZERO,
  percent: ZERO,
  ratio: ZERO,
  count: ZERO,
  items: ZERO,
  slots: ZERO,
  req: ZERO,
  requests: ZERO,
  deg: ZERO,
  "°": ZERO,
  rad: ZERO,
  x: ZERO,
  // Length
  m: [1, 0, 0, 0, 0, 0, 0],
  meter: [1, 0, 0, 0, 0, 0, 0],
  meters: [1, 0, 0, 0, 0, 0, 0],
  metre: [1, 0, 0, 0, 0, 0, 0],
  metres: [1, 0, 0, 0, 0, 0, 0],
  km: [1, 0, 0, 0, 0, 0, 0],
  cm: [1, 0, 0, 0, 0, 0, 0],
  mm: [1, 0, 0, 0, 0, 0, 0],
  um: [1, 0, 0, 0, 0, 0, 0],
  nm: [1, 0, 0, 0, 0, 0, 0],
  au: [1, 0, 0, 0, 0, 0, 0],
  "r⊕": [1, 0, 0, 0, 0, 0, 0],
  r_earth: [1, 0, 0, 0, 0, 0, 0],
  // Mass
  kg: [0, 1, 0, 0, 0, 0, 0],
  g: [0, 1, 0, 0, 0, 0, 0],
  mg: [0, 1, 0, 0, 0, 0, 0],
  m_sun: [0, 1, 0, 0, 0, 0, 0],
  "m⊕": [0, 1, 0, 0, 0, 0, 0],
  m_earth: [0, 1, 0, 0, 0, 0, 0],
  // Time
  s: [0, 0, 1, 0, 0, 0, 0],
  sec: [0, 0, 1, 0, 0, 0, 0],
  second: [0, 0, 1, 0, 0, 0, 0],
  seconds: [0, 0, 1, 0, 0, 0, 0],
  ms: [0, 0, 1, 0, 0, 0, 0],
  us: [0, 0, 1, 0, 0, 0, 0],
  ns: [0, 0, 1, 0, 0, 0, 0],
  min: [0, 0, 1, 0, 0, 0, 0],
  h: [0, 0, 1, 0, 0, 0, 0],
  hr: [0, 0, 1, 0, 0, 0, 0],
  day: [0, 0, 1, 0, 0, 0, 0],
  days: [0, 0, 1, 0, 0, 0, 0],
  yr: [0, 0, 1, 0, 0, 0, 0],
  year: [0, 0, 1, 0, 0, 0, 0],
  years: [0, 0, 1, 0, 0, 0, 0],
  // Frequency / angular rate
  hz: [0, 0, -1, 0, 0, 0, 0],
  khz: [0, 0, -1, 0, 0, 0, 0],
  mhz: [0, 0, -1, 0, 0, 0, 0],
  ghz: [0, 0, -1, 0, 0, 0, 0],
  rpm: [0, 0, -1, 0, 0, 0, 0],
  // Electric current & temp & amount & currency
  a: [0, 0, 0, 1, 0, 0, 0],
  ma: [0, 0, 0, 1, 0, 0, 0],
  k: [0, 0, 0, 0, 1, 0, 0],
  "°c": [0, 0, 0, 0, 1, 0, 0],
  "°f": [0, 0, 0, 0, 1, 0, 0],
  mol: [0, 0, 0, 0, 0, 1, 0],
  "$": [0, 0, 0, 0, 0, 0, 1],
  usd: [0, 0, 0, 0, 0, 0, 1],
  eur: [0, 0, 0, 0, 0, 0, 1],
  // Derived SI mechanics & electromagnetism
  n: [1, 1, -2, 0, 0, 0, 0],
  kn: [1, 1, -2, 0, 0, 0, 0],
  j: [2, 1, -2, 0, 0, 0, 0],
  kj: [2, 1, -2, 0, 0, 0, 0],
  mj: [2, 1, -2, 0, 0, 0, 0],
  w: [2, 1, -3, 0, 0, 0, 0],
  kw: [2, 1, -3, 0, 0, 0, 0],
  mw: [2, 1, -3, 0, 0, 0, 0],
  pa: [-1, 1, -2, 0, 0, 0, 0],
  kpa: [-1, 1, -2, 0, 0, 0, 0],
  mpa: [-1, 1, -2, 0, 0, 0, 0],
  v: [2, 1, -3, -1, 0, 0, 0],
  ohm: [2, 1, -3, -2, 0, 0, 0],
  // Data volume
  b: ZERO,
  kb: ZERO,
  mb: ZERO,
  gb: ZERO,
});

const addDims = (a, b, sign = 1) => a.map((v, i) => v + sign * b[i]);
const scaleDims = (a, factor) => a.map(v => v * factor);
export const isDimensionless = dims => dims.every(v => Math.abs(v) < 1e-9);
export const sameDimension = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

export function formatDimension(dims) {
  const parts = [];
  for (let i = 0; i < dims.length; i++) {
    if (Math.abs(dims[i]) < 1e-9) continue;
    const exp = Number(dims[i].toFixed(3));
    parts.push(exp === 1 ? DIM_NAMES[i] : `${DIM_NAMES[i]}^${exp}`);
  }
  return parts.length ? parts.join(" ") : "1";
}

function normalizeUnitString(raw) {
  return String(raw ?? "")
    .trim()
    .replaceAll("²", "^2")
    .replaceAll("³", "^3")
    .replaceAll("⁻¹", "^-1")
    .replaceAll("⁻²", "^-2")
    .replaceAll("·", "*")
    .replaceAll("⋅", "*")
    .replaceAll("×", "*");
}

export function parseUnit(raw) {
  const cleaned = normalizeUnitString(raw);
  if (!cleaned) return { raw: "", canonical: "1", dims: [...ZERO], known: true };
  // Split numerator and denominator on "/"
  const slashParts = cleaned.split("/");
  if (slashParts.length > 2) return { raw: cleaned, canonical: cleaned, dims: [...ZERO], known: false };

  let dims = [...ZERO];
  for (let side = 0; side < slashParts.length; side++) {
    const sign = side === 0 ? 1 : -1;
    const tokens = slashParts[side].split("*").map(t => t.trim()).filter(Boolean);
    if (!tokens.length) return { raw: cleaned, canonical: cleaned, dims: [...ZERO], known: false };
    for (const tok of tokens) {
      const m = /^([^\^]+?)(?:\^([-+]?\d+(?:\.\d+)?))?$/.exec(tok);
      if (!m) return { raw: cleaned, canonical: cleaned, dims: [...ZERO], known: false };
      const key = m[1].trim().toLowerCase();
      const exp = m[2] !== undefined ? Number(m[2]) : 1;
      if (!Number.isFinite(exp) || !Object.hasOwn(UNIT_TABLE, key)) {
        return { raw: cleaned, canonical: cleaned, dims: [...ZERO], known: false };
      }
      dims = addDims(dims, scaleDims(UNIT_TABLE[key], exp), sign);
    }
  }
  return { raw: cleaned, canonical: formatDimension(dims), dims, known: true };
}

function inferExprDim(ast, env, issues, path) {
  const flex = { dims: [...ZERO], flexible: true, hasScalarConstant: false };
  const typed = (dims, hasScalarConstant = false) => ({ dims, flexible: false, hasScalarConstant });

  if (!ast || typeof ast !== "object") return flex;
  if (ast.kind === "lit") return flex;
  if (ast.kind === "id") {
    const entry = env.get(ast.name);
    if (!entry) return flex;
    return typed(entry.dims, false);
  }
  if (ast.kind === "unary") {
    const inner = inferExprDim(ast.arg, env, issues, path);
    if (ast.op === "!") return typed([...ZERO], false);
    return inner;
  }
  if (ast.kind === "ternary") {
    inferExprDim(ast.cond, env, issues, path);
    const a = inferExprDim(ast.thenNode, env, issues, path);
    const b = inferExprDim(ast.elseNode, env, issues, path);
    if (!a.flexible && !b.flexible && !sameDimension(a.dims, b.dims)) {
      issues.push({
        code: "DIMENSIONAL_MISMATCH",
        path,
        message: `Ternary branches have incompatible dimensions (${formatDimension(a.dims)} vs ${formatDimension(b.dims)}).`,
      });
    }
    if (a.flexible) return b;
    if (b.flexible) return a;
    return typed(a.dims, a.hasScalarConstant || b.hasScalarConstant);
  }
  if (ast.kind === "call") {
    const args = ast.args.map(arg => inferExprDim(arg, env, issues, path));
    const fn = ast.name;
    if (["abs", "round", "floor", "ceil"].includes(fn)) return args[0] ?? flex;
    if (["min", "max", "clamp"].includes(fn)) {
      const nonFlex = args.filter(a => !a.flexible);
      for (let i = 1; i < nonFlex.length; i++) {
        if (!sameDimension(nonFlex[0].dims, nonFlex[i].dims)) {
          issues.push({
            code: "DIMENSIONAL_MISMATCH",
            path,
            message: `${fn}() arguments have incompatible dimensions (${formatDimension(nonFlex[0].dims)} vs ${formatDimension(nonFlex[i].dims)}).`,
          });
        }
      }
      return nonFlex[0] ?? flex;
    }
    if (fn === "sqrt") {
      const a = args[0] ?? flex;
      if (a.flexible) return flex;
      return typed(scaleDims(a.dims, 0.5), a.hasScalarConstant);
    }
    if (fn === "pow") {
      return inferPow(args[0] ?? flex, args[1] ?? flex, ast.args[1], issues, path);
    }
    if (["exp", "log", "log10", "sin", "cos"].includes(fn)) {
      const a = args[0] ?? flex;
      if (!a.flexible && !isDimensionless(a.dims)) {
        issues.push({
          code: "TRANSCENDENTAL_NON_DIMENSIONLESS",
          path,
          message: `${fn}() requires a dimensionless argument, got ${formatDimension(a.dims)}.`,
        });
      }
      return typed([...ZERO], a.hasScalarConstant);
    }
    return flex;
  }
  if (ast.kind === "bin") {
    const l = inferExprDim(ast.left, env, issues, path);
    const r = inferExprDim(ast.right, env, issues, path);
    const op = ast.op;
    if (op === "+" || op === "-") {
      if (!l.flexible && !r.flexible && !sameDimension(l.dims, r.dims)) {
        issues.push({
          code: "DIMENSIONAL_MISMATCH",
          path,
          message: `Cannot apply "${op}" to incompatible dimensions (${formatDimension(l.dims)} vs ${formatDimension(r.dims)}).`,
        });
      }
      if (l.flexible) return r;
      if (r.flexible) return l;
      return typed(l.dims, l.hasScalarConstant || r.hasScalarConstant);
    }
    if (op === "*") {
      if (l.flexible && r.flexible) return flex;
      if (l.flexible) return typed(r.dims, true);
      if (r.flexible) return typed(l.dims, true);
      return typed(addDims(l.dims, r.dims, 1), l.hasScalarConstant || r.hasScalarConstant);
    }
    if (op === "/") {
      if (l.flexible && r.flexible) return flex;
      if (l.flexible) return typed(scaleDims(r.dims, -1), true);
      if (r.flexible) return typed(l.dims, true);
      return typed(addDims(l.dims, r.dims, -1), l.hasScalarConstant || r.hasScalarConstant);
    }
    if (op === "^") {
      return inferPow(l, r, ast.right, issues, path);
    }
    if (["<", "<=", ">", ">=", "==", "!="].includes(op)) {
      if (!l.flexible && !r.flexible && !sameDimension(l.dims, r.dims)) {
        issues.push({
          code: "DIMENSIONAL_MISMATCH",
          path,
          message: `Cannot compare incompatible dimensions (${formatDimension(l.dims)} ${op} ${formatDimension(r.dims)}).`,
        });
      }
      return typed([...ZERO], false);
    }
    if (op === "&&" || op === "||") return typed([...ZERO], false);
  }
  return flex;
}

function inferPow(base, exp, expAst, issues, path) {
  if (base.flexible) return { dims: [...ZERO], flexible: true, hasScalarConstant: false };
  if (isDimensionless(base.dims)) {
    // Dimensionless base (e.g. (1 + r)^t) always remains dimensionless.
    return { dims: [...ZERO], flexible: false, hasScalarConstant: base.hasScalarConstant };
  }
  if (expAst?.kind === "lit" && typeof expAst.value === "number" && Number.isFinite(expAst.value)) {
    return { dims: scaleDims(base.dims, expAst.value), flexible: false, hasScalarConstant: base.hasScalarConstant };
  }
  if (!exp.flexible && !isDimensionless(exp.dims)) {
    issues.push({
      code: "EXPONENT_NON_DIMENSIONLESS",
      path,
      message: `Dimensional quantity (${formatDimension(base.dims)}) cannot be raised to a dimensional exponent (${formatDimension(exp.dims)}).`,
    });
  }
  return { dims: base.dims, flexible: false, hasScalarConstant: true };
}

export function detectExtrapolation(parameters = [], values = {}) {
  const violations = [];
  for (const p of parameters) {
    if (!Object.hasOwn(values, p.id)) continue;
    const v = values[p.id];
    if (!Number.isFinite(v) || v < p.min || v > p.max) {
      violations.push({
        id: p.id,
        value: v,
        min: p.min,
        max: p.max,
        unit: p.unit ?? "",
      });
    }
  }
  return { extrapolated: violations.length > 0, violations };
}

export function checkNumericalBoundaries(spec, { maxCorners = 256 } = {}) {
  const params = Array.isArray(spec?.parameters) ? spec.parameters : [];
  const equations = Array.isArray(spec?.model?.equations) ? spec.model.equations : [];
  const issues = [];
  const probeSets = [];

  if (!params.length) {
    probeSets.push({});
  } else {
    // Always probe defaults, all-min, all-max, and single-axis extremes
    const defaults = Object.fromEntries(params.map(p => [p.id, p.default]));
    const allMin = Object.fromEntries(params.map(p => [p.id, p.min]));
    const allMax = Object.fromEntries(params.map(p => [p.id, p.max]));
    probeSets.push(defaults, allMin, allMax);
    for (const p of params) {
      probeSets.push({ ...defaults, [p.id]: p.min }, { ...defaults, [p.id]: p.max });
    }
    // Full corner hypercube if <= maxCorners
    const cornerCount = 2 ** Math.min(params.length, 8);
    if (params.length <= 8 && cornerCount <= maxCorners) {
      for (let mask = 0; mask < cornerCount; mask++) {
        const pt = {};
        for (let i = 0; i < params.length; i++) {
          pt[params[i].id] = (mask & (1 << i)) ? params[i].max : params[i].min;
        }
        probeSets.push(pt);
      }
    }
  }

  const seen = new Set();
  let evaluated = 0;
  for (const pt of probeSets) {
    const key = JSON.stringify(pt);
    if (seen.has(key)) continue;
    seen.add(key);
    evaluated++;
    try {
      const out = evaluateModelEquations(equations, pt);
      for (const eq of equations) {
        if (!Number.isFinite(out[eq.id])) {
          issues.push({
            code: "NON_FINITE_BOUNDARY",
            path: `$.model.equations.${eq.id}`,
            message: `Equation "${eq.id}" produced non-finite value (${out[eq.id]}) at ${key}.`,
          });
        }
      }
    } catch (err) {
      issues.push({
        code: "BOUNDARY_EVAL_ERROR",
        path: "$.model.equations",
        message: `Equation evaluation threw at ${key}: ${err.message}`,
      });
    }
  }
  return { ok: issues.length === 0, evaluated, issues };
}

export function checkSpecDimensions(spec) {
  const issues = [];
  const env = new Map();
  const units = {};

  for (const p of spec?.parameters ?? []) {
    const parsed = parseUnit(p.unit ?? "");
    if (!parsed.known) {
      issues.push({
        code: "UNKNOWN_UNIT",
        path: `$.parameters.${p.id}.unit`,
        message: `Unrecognized unit "${p.unit}" on parameter "${p.id}".`,
      });
    }
    env.set(p.id, parsed);
    units[p.id] = { unit: p.unit ?? "", dimension: parsed.canonical, known: parsed.known };
  }

  const equationChecks = [];
  for (const [i, eq] of (spec?.model?.equations ?? []).entries()) {
    const path = `$.model.equations[${i}](${eq.id})`;
    const declared = parseUnit(eq.unit ?? "");
    if (!declared.known) {
      issues.push({
        code: "UNKNOWN_UNIT",
        path: `${path}.unit`,
        message: `Unrecognized unit "${eq.unit}" on equation "${eq.id}".`,
      });
    }
    let derived = null;
    try {
      const ast = parseExpr(eq.expr);
      derived = inferExprDim(ast, env, issues, path);
      if (!derived.flexible && !derived.hasScalarConstant && declared.known && !sameDimension(derived.dims, declared.dims)) {
        issues.push({
          code: "UNIT_DECLARATION_MISMATCH",
          path,
          message: `Equation "${eq.id}" derives dimension ${formatDimension(derived.dims)} but declares unit "${eq.unit || "1"}" (${declared.canonical}).`,
        });
      }
    } catch (err) {
      issues.push({ code: "INVALID_EXPR", path, message: err.message });
    }
    // Downstream equations trust declared unit if valid, else derived
    const effective = declared.known ? declared : (derived ? { dims: derived.dims, canonical: formatDimension(derived.dims), known: true } : parseUnit(""));
    env.set(eq.id, effective);
    equationChecks.push({
      id: eq.id,
      declaredUnit: eq.unit ?? "",
      declaredDimension: declared.canonical,
      derivedDimension: derived ? formatDimension(derived.dims) : null,
      hasScalarConstant: Boolean(derived?.hasScalarConstant),
    });
  }

  const boundaries = checkNumericalBoundaries(spec);
  for (const b of boundaries.issues) issues.push(b);

  return {
    ok: issues.length === 0,
    units,
    equations: equationChecks,
    boundariesEvaluated: boundaries.evaluated,
    issues,
  };
}
