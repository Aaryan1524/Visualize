import { assertVisualState } from "./planning.mjs";
import { evaluateExpr, evaluateModelEquations } from "./expr.mjs";

export function installModel(spec) {
  globalThis.__specEvalModel = params => {
    const state = evaluateModelEquations(spec.model.equations ?? [], params, spec.model.constants ?? []);
    assertVisualState(spec.visual, state);
    return state;
  };
  globalThis.__specEvalExpr = (expr, sim) => Boolean(evaluateExpr(expr, sim));
}
