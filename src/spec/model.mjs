import { assertVisualState } from "./planning.mjs";
import { ExprError, evaluateExpr, evaluateModelEquations } from "./expr.mjs";

export function installModel(spec) {
  globalThis.__specEvalModel = params => {
    const state = evaluateModelEquations(spec.model.equations ?? [], params, spec.model.constants ?? []);
    assertVisualState(spec.visual, state);
    return state;
  };
  globalThis.__specEvalExpr = (expr, sim) => {
    try {
      return Boolean(evaluateExpr(expr, sim));
    } catch (err) {
      if (err instanceof ExprError && /outside its domain/i.test(err.message)) return false;
      throw err;
    }
  };
}
