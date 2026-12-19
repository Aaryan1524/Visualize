// Pure deterministic closed-loop PID step-response integrator for Engine A + synchronized plot.
// Simulates a unit-mass plant with natural viscous friction (b = 0.4) driven by u = kp*e + ki*∫e + kd*de/dt.
export const HORIZON_S = 6.0;
export const DT = 0.01;

export function simulatePidResponse(kp, ki, kd, target) {
  if (![kp, ki, kd, target].every(Number.isFinite) || kp <= 0 || ki < 0 || kd < 0 || target <= 0) {
    throw new RangeError("Invalid PID parameters.");
  }
  const steps = Math.round(HORIZON_S / DT);
  const samples = [];
  let y = 0;
  let v = 0;
  let integral = 0;
  let prevErr = target - y;
  let peak = 0;
  let lastOutside = 0;
  const band = 0.02 * target;
  // Constant external load disturbance (0.15 * target) makes integral action visibly eliminate steady-state offset!
  const disturbance = 0.15 * target;

  for (let i = 0; i <= steps; i++) {
    const t = Number((i * DT).toFixed(3));
    const err = target - y;
    const deriv = i === 0 ? 0 : (err - prevErr) / DT;
    const u = kp * err + ki * integral + kd * deriv;
    if (i % 5 === 0) samples.push({ t, y, u, err });
    if (y > peak) peak = y;
    if (Math.abs(err) > band) lastOutside = t;
    // Semi-implicit Euler step for unit-mass plant: y'' = u - 0.4*y' - disturbance
    const acc = Math.max(-120, Math.min(120, u - 0.4 * v - disturbance));
    v += acc * DT;
    y += v * DT;
    integral = Math.max(-50, Math.min(50, integral + err * DT));
    prevErr = err;
  }

  const finalY = samples[samples.length - 1].y;
  const overshootPct = Math.max(0, ((peak - target) / target) * 100);
  const steadyError = Math.abs(target - finalY);
  const settled = lastOutside < HORIZON_S - 0.25 && steadyError <= band * 1.5;
  return {
    samples,
    peak,
    finalY,
    overshootPct,
    steadyError,
    settlingS: settled ? lastOutside : null,
  };
}
