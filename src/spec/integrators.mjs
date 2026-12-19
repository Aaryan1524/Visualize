// Pure deterministic numerical integrators for declarative specs (zero renderer or Node deps).
// Single source of truth shared by 3D views, plots, telemetry, challenge checks, and follow-up Q&A.
import { evaluateModelEquations } from "./expr.mjs";

export const TRUSTED_INTEGRATORS = Object.freeze(["pid-second-order-v1"]);
export const HORIZON_S = 6.0;
export const DT = 0.01;
export const PLANT_DRAG = 0.4;
export const DISTURBANCE_RATIO = 0.15;

const round = (n, d = 2) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

/**
 * Authoritative 4th-order Runge-Kutta (RK4) closed-loop PID step response for a unit-mass plant
 * with viscous drag b = 0.4 and constant load disturbance d = 0.15 * target.
 * Uses derivative-on-measurement: u(t) = kp * (target - y) + ki * integral(e) - kd * y'.
 */
export function simulatePidResponse(kp, ki, kd, target) {
  if (![kp, ki, kd, target].every(Number.isFinite) || kp <= 0 || ki < 0 || kd < 0 || target <= 0) {
    throw new RangeError("Invalid PID parameters.");
  }
  const steps = Math.round(HORIZON_S / DT);
  const samples = [];
  const disturbance = DISTURBANCE_RATIO * target;
  // Routh-Hurwitz stability for s^3 + (b + kd)s^2 + kp*s + ki = 0 requires (b + kd) * kp > ki
  const routhMargin = (PLANT_DRAG + kd) * kp - ki;
  const routhStable = routhMargin > 0;

  let y = 0;
  let v = 0;
  let integral = 0;
  let peakY = 0;
  let lastOutside = 0;
  let divergent = false;
  const band = 0.02 * target;

  const deriv = (cy, cv, ci) => {
    const err = target - cy;
    const u = kp * err + ki * ci - kd * cv;
    const acc = Math.max(-250, Math.min(250, u - PLANT_DRAG * cv - disturbance));
    return [cv, acc, err];
  };

  for (let i = 0; i <= steps; i++) {
    const t = Number((i * DT).toFixed(3));
    const err = target - y;
    const pForce = kp * err;
    const iForce = ki * integral;
    const dForce = -kd * v;
    const u = pForce + iForce + dForce;
    if (i % 5 === 0) {
      samples.push({ t, y, v, err, integral, pForce, iForce, dForce, u });
    }
    if (y > peakY) peakY = y;
    if (Math.abs(err) > band) lastOutside = t;
    if (Math.abs(y) > 25 * target || !Number.isFinite(y)) {
      divergent = true;
      break;
    }

    const [k1y, k1v, k1i] = deriv(y, v, integral);
    const [k2y, k2v, k2i] = deriv(y + 0.5 * DT * k1y, v + 0.5 * DT * k1v, integral + 0.5 * DT * k1i);
    const [k3y, k3v, k3i] = deriv(y + 0.5 * DT * k2y, v + 0.5 * DT * k2v, integral + 0.5 * DT * k2i);
    const [k4y, k4v, k4i] = deriv(y + DT * k3y, v + DT * k3v, integral + DT * k3i);

    y += (DT / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    v += (DT / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    integral = Math.max(-80, Math.min(80, integral + (DT / 6) * (k1i + 2 * k2i + 2 * k3i + k4i)));
  }

  const last = samples[samples.length - 1];
  const finalY = last.y;
  const overshootPct = round(Math.max(0, ((peakY - target) / target) * 100), 1);
  const steadyError = round(Math.abs(target - finalY), 3);
  const pdDamping = round((PLANT_DRAG + kd) / (2 * Math.sqrt(kp)), 2);
  const settled = routhStable && !divergent && lastOutside <= HORIZON_S - 0.5 && steadyError <= band * 1.1 && Math.abs(last.v) < 0.08 * target;
  const settlingS = settled ? round(lastOutside, 2) : null;

  return {
    samples,
    peak: round(peakY, 3),
    finalY: round(finalY, 3),
    overshootPct,
    steadyError,
    settlingS,
    damping: pdDamping,
    routhMargin: round(routhMargin, 3),
    stable: routhStable && !divergent,
    divergent: divergent || !routhStable,
  };
}

export function evaluateSpecModel(spec, params = {}) {
  const model = spec?.model ?? {};
  const equations = model.equations ?? [];
  const constants = model.constants ?? [];
  if (model.integrator === "pid-second-order-v1") {
    const b = spec?.visual?.bindings ?? {};
    const kp = params[b.kp ?? "kp"];
    const ki = params[b.ki ?? "ki"];
    const kd = params[b.kd ?? "kd"];
    const target = params[b.target ?? "target"];
    const sim = simulatePidResponse(kp, ki, kd, target);
    const out = { ...params };
    if (b.damping) out[b.damping] = sim.damping;
    if (b.overshootPct) out[b.overshootPct] = sim.overshootPct;
    if (b.steadyError) out[b.steadyError] = sim.steadyError;
    if (b.settlingS) out[b.settlingS] = sim.settlingS;
    return out;
  }
  return evaluateModelEquations(equations, params, constants);
}
