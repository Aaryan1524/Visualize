/**
 * SpaceX Mechazilla "Chopsticks" & Super Heavy Booster Catch — Physics Model
 *
 * VERIFIED_ARCHITECTURE (Starship Flight 5 / Booster 12 Real-World Specs):
 *   - Super Heavy Booster: ~71 m tall, 9 m diameter, ~275 t landing mass; full-diameter
 *     upper CH4 tank + lower LOX tank separated by a common dome, central CH4 downcomer,
 *     and lower LOX landing baffle (no Starship nosecone spherical header tanks).
 *   - 33-Engine Raptor Cluster (20 fixed outer + 10 gimbaling middle + 3 gimbaling center):
 *     landing burn lights 13 inner engines (10 middle + 3 center), then shuts down the 10
 *     middle-ring engines near hover so the 3 center gimbaling Raptors complete final catch.
 *   - 4 Electric Grid Fins in asymmetric 120-60-120-60 paired layout (120 deg clearance gaps
 *     facing tower & away from tower); 2 opposing catch pins sit below/between the 60 deg pairs.
 *   - Stage 0 Mechazilla (~146 m lattice tower): twin guide rails, crown sheaves routed down
 *     to ground-level drawworks winch at tower base, sliding carriage + twin hydraulic swing
 *     rams, ~36 m chopstick arms, and hydraulic/crush shock-absorbing catch rails (~2,697 kN).
 *
 * Single Source of Truth driving 3D CAD kinematics, TVC engine gimbal angle, chopstick arm swing,
 * shock-absorber damper compression, quiet monospace telemetry, and verified micro-challenges.
 */

const G0 = 9.80665; // m/s^2
const RAPTOR_MAX_KN = 2256; // single sea-level Raptor 2 max thrust (~230 tf)

export const VARIANTS = {
  nominal: {
    name: "nominal",
    label: "Nominal Catch",
    lateralOffsetM: 0,
    boosterMassT: 275,
    catchProgress: 75,
  },
  crosswind: {
    name: "crosswind",
    label: "Crosswind (6 m)",
    lateralOffsetM: 6,
    boosterMassT: 295,
    catchProgress: 75,
  },
};

function clamp(v, lo, hi, fallback = lo) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1, 0);
  return t * t * (3 - 2 * t);
}

export function simModel(params = {}, variant = "nominal", t = 0) {
  const spec = VARIANTS[variant] || VARIANTS.nominal;

  const catchProgress = Math.round(
    clamp(params?.catchProgress ?? spec.catchProgress, 0, 100, spec.catchProgress),
  );
  const lateralOffsetM = Number(
    clamp(params?.lateralOffsetM ?? spec.lateralOffsetM, -8, 8, spec.lateralOffsetM).toFixed(1),
  );
  const boosterMassT = Math.round(
    clamp(params?.boosterMassT ?? spec.boosterMassT, 240, 310, spec.boosterMassT),
  );

  const weightKn = boosterMassT * G0; // ~2,697 kN at 275 t

  // Phase classification along catchProgress [0..100]
  //   0..35%: 13-engine high-G braking burn (arms wide open)
  //  35..78%: 3-engine center TVC hover & lateral alignment + chopstick arms swinging closed
  //  78..92%: Pin-to-rail touchdown, damper compression, load transfer, engine ramp-down
  //  92..100%: Caught! Engines cut off (0 kN), full booster weight held by carriage & drawworks
  let phase = "braking";
  if (catchProgress >= 92) phase = "caught";
  else if (catchProgress >= 78) phase = "contact";
  else if (catchProgress >= 35) phase = "hover";

  // Altitude of catch pins above cushion rails (60 m at 0% -> 0 m at 78%+)
  let altitudeM = 0;
  if (catchProgress < 35) {
    const f = catchProgress / 35;
    altitudeM = 60 * Math.pow(1 - f, 1.55) + 12 * f;
  } else if (catchProgress < 78) {
    const f = (catchProgress - 35) / (78 - 35);
    altitudeM = 12 * Math.pow(1 - f, 1.7);
  } else {
    altitudeM = 0;
  }

  // Vertical descent speed (42 m/s at 0% -> 6.5 m/s at 35% -> 0.8 m/s at 78% -> 0 m/s at 92%+)
  let descentMs = 0;
  if (catchProgress < 35) {
    const f = catchProgress / 35;
    descentMs = 42 - 35.5 * Math.pow(f, 0.78);
  } else if (catchProgress < 78) {
    const f = (catchProgress - 35) / (78 - 35);
    descentMs = 6.5 * Math.pow(1 - f, 1.45) + 0.8 * f;
  } else if (catchProgress < 92) {
    const f = (catchProgress - 78) / (92 - 78);
    descentMs = 0.8 * (1 - smoothstep(0, 1, f));
  } else {
    descentMs = 0;
  }

  // Residual lateral error decays smoothly as 3 center Raptors translate booster onto tower centerline
  const lateralDecay = 1 - smoothstep(10, 78, catchProgress);
  const residualOffsetM = Number((lateralOffsetM * lateralDecay).toFixed(2));

  // Active engine count: 13 inner (10 middle + 3 center) braking -> 3 center gimbaling -> 0 caught
  const activeEngines = catchProgress < 35 ? 13 : catchProgress < 92 ? 3 : 0;

  // TVC gimbal angle (deg) & booster attitude tilt (deg) driven by residual lateral offset.
  // Sign convention (right-handed +Z out of screen, +X away from tower):
  //   For residualOffsetM > 0 (+X drift away from tower), the booster nose tilts toward -X
  //   (positive CCW +Z rotation, boosterTiltDeg > 0) AND the 3 center Raptors vector exhaust
  //   toward +X (gimbalDeg > 0) so net thrust accelerates the booster -X back into the chopsticks!
  const tvcActive = activeEngines > 0 ? 1 - smoothstep(76, 91, catchProgress) : 0;
  const rawGimbal = clamp((residualOffsetM / 6) * 11.5, -12, 12, 0) * tvcActive;
  const gimbalDeg = Number(rawGimbal.toFixed(1));
  const boosterTiltDeg = Number(clamp((residualOffsetM / 6) * 5.2 * tvcActive, -6.5, 6.5, 0).toFixed(1));

  // Grid fin deflection (aerodynamic authority high during 42 m/s descent, fades as speed drops near hover)
  const aeroAuth = clamp(descentMs / 35, 0, 1, 0);
  const gridFinDeg = Number(clamp((lateralOffsetM / 6) * 18 * aeroAuth, -20, 20, 0).toFixed(1));

  // Total Raptor thrust (kN) & deceleration load (g)
  let thrustKn = 0;
  let decelG = 1.0;
  if (catchProgress < 35) {
    // 13-engine high-g braking burn (throttled ~25-45% per engine -> ~2.4g braking)
    const brakeFactor = 2.45 - 0.85 * (catchProgress / 35);
    thrustKn = Math.min(13 * RAPTOR_MAX_KN * 0.5, weightKn * brakeFactor);
    decelG = thrustKn / weightKn;
  } else if (catchProgress < 78) {
    // 3 center Raptors hovering & easing vertical velocity (TWR ~ 1.08 -> 1.01)
    const f = (catchProgress - 35) / (78 - 35);
    const hoverTwr = 1.12 - 0.11 * f + Math.abs(gimbalDeg) * 0.004;
    thrustKn = Math.min(3 * RAPTOR_MAX_KN, weightKn * hoverTwr);
    decelG = thrustKn / weightKn;
  } else if (catchProgress < 92) {
    // Pin contact: load transfers smoothly from Raptors onto chopstick cushion rails
    const transfer = smoothstep(78, 92, catchProgress);
    thrustKn = weightKn * (1 - transfer);
    decelG = 1.0 + 0.14 * Math.sin(transfer * Math.PI);
  } else {
    thrustKn = 0;
    decelG = 1.0;
  }

  // Chopstick arm swing angle: 26 deg open during descent -> 0 deg closed/parallel by 72%
  const armCloseFrac = smoothstep(32, 72, catchProgress);
  const armOpenDeg = Number((26 * (1 - armCloseFrac)).toFixed(1));

  // Total load carried by the two catch pins & cushion-rail shock absorber compression
  let pinLoadKn = 0;
  let damperCompressionPct = 0;
  if (catchProgress >= 78) {
    const transfer = smoothstep(78, 92, catchProgress);
    // Transient impact pulse peaks around 86% as dampers absorb residual 0.8 m/s vertical momentum
    const impactFactor = catchProgress < 92 ? 1 + 0.18 * Math.sin(transfer * Math.PI) : 1.0;
    pinLoadKn = Math.round(weightKn * transfer * impactFactor);
    // Damper compression scales with load (higher landing mass compresses dampers deeper!)
    const massRatio = boosterMassT / 275;
    damperCompressionPct = Math.round(
      clamp(74 * transfer * impactFactor * massRatio, 0, 100, 0),
    );
  }

  const perPinLoadKn = Math.round(pinLoadKn / 2);
  const plumeIntensity = Number(
    clamp(thrustKn / Math.max(1, weightKn * 2.2), 0, 1.25, 0).toFixed(3),
  );
  const safeT = Number.isFinite(Number(t)) ? Number(t) : 0;
  const flicker = Number(Math.sin(safeT * 14.0).toFixed(3));

  return {
    variant: spec.name,
    phase,
    catchProgress,
    lateralOffsetM,
    residualOffsetM,
    boosterMassT,
    weightKn: Math.round(weightKn),
    altitudeM: Number(altitudeM.toFixed(1)),
    descentMs: Number(descentMs.toFixed(1)),
    activeEngines,
    thrustKn: Math.round(thrustKn),
    decelG: Number(decelG.toFixed(2)),
    gimbalDeg,
    boosterTiltDeg,
    gridFinDeg,
    armOpenDeg,
    armCloseFrac: Number(armCloseFrac.toFixed(3)),
    pinLoadKn,
    perPinLoadKn,
    damperCompressionPct,
    plumeIntensity,
    flicker,
  };
}
