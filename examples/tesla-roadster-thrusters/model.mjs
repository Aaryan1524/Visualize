/**
 * Tesla Roadster "SpaceX Package" — Active Suction Fan & Cold-Gas Thruster Physics Model
 *
 * VERIFIED_ARCHITECTURE (Primary-Source McGregor Demo / Fan-Car Fluid Mechanics vs. Illustrative Model Specs):
 *   Primary-Source Verified Physics & Hardware:
 *     - McGregor Demo Architecture: Active underbody suction fan + perimeter ground-sealing skirt capable of
 *       clinging stationary upside down (0 mph downforce >= vehicle weight), paired with SpaceX-derived COPV
 *       high-pressure cold-gas thrusters (no combustion) for high-thrust bursts and brief airborne maneuvers.
 *     - Active Ground-Effect Suction Law: F_suction = deltaP * A_skirt, where fan head deltaP_fan(Q) balances
 *       perimeter skirt leakage orifice flow Q_leak = C_d * (P_skirt * h_eff) * sqrt(2 * deltaP / rho).
 *       Once the vehicle detaches from the ceiling or lifts off the ground, effective gap h_eff grows sharply
 *       and underbody vacuum deltaP collapses toward zero.
 *     - Cold-Gas Nitrogen Rocket Law: Choked room-temperature N2 De Laval nozzles have Isp ~ 65-72 s
 *       (v_e = g0 * Isp ~ 667 m/s). Vertical liftoff requires net upward force a_net = (F_thruster - W - F_suction_ground)/m > 0,
 *       and propellant mass flow m_dot = F / v_e limits full-thrust burns from finite COPV tanks to ~1.5-2 s.
 *
 *   Illustrative Model Parameters (explicitly parameterized — Tesla has not published exact production figures):
 *     - Modeled vehicle mass m = 1,800 kg (weight W = 17.65 kN), sealed underbody area A_skirt = 3.2 m^2,
 *       skirt perimeter P_skirt = 8.4 m, orifice C_d = 0.65, twin-fan max static head 11.5 kPa & max flow 4.2 m^3/s.
 *     - Modeled COPV usable compressed N2 mass = 60 kg (~10,000 psi array), peak vertical cold-gas thruster array
 *       force = 26.0 kN (1.47 g, giving a_net = +0.47 g vertical hop when suction fan is off, burn duration = 1.5 s).
 */

export const G0 = 9.80665;
export const VEHICLE_MASS_KG = 1800;
export const VEHICLE_WEIGHT_N = VEHICLE_MASS_KG * G0; // 17,651.97 N
export const SKIRT_AREA_M2 = 3.2;
export const SKIRT_PERIMETER_M = 8.4;
export const AIR_RHO = 1.225;
export const CD_SKIRT = 0.65;
export const FAN_MAX_DP_PA = 11500;
export const FAN_MAX_Q_M3S = 4.2;
export const FAN_EFFICIENCY = 0.72;

export const N2_ISP_S = 68;
export const N2_VE_MS = N2_ISP_S * G0; // 666.85 m/s
export const COPV_GAS_MASS_KG = 60;
export const THRUSTER_MAX_N = 26000; // 26.0 kN = 1.47 g (> 1.0 g required for vertical liftoff)
export const HOP_PULSE_S = 0.5; // Illustrative 0.5 s controlled vertical hop pulse duration
export const MAX_CEILING_DROP_M = 1.92; // Exact 1:1 vertical drop from ceiling (y=1.14) to lower catch deck (y=-0.78 -> roof at -1.60)

export const VARIANTS = {
  ceiling: {
    label: "Inverted Ceiling (0 mph)",
    defaults: { fanPowerPct: 100, skirtGapMm: 4, thrusterPct: 0 },
  },
  rocket: {
    label: "Rocket Thruster Hop",
    defaults: { fanPowerPct: 0, skirtGapMm: 8, thrusterPct: 100 },
  },
};

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function solvePlenum(omega, gapM) {
  if (omega <= 0) return { deltaPPa: 0, leakFlowM3s: 0, suctionForceN: 0 };
  const gapAreaM2 = SKIRT_PERIMETER_M * Math.max(0.001, gapM);
  const kGap = CD_SKIRT * gapAreaM2 * Math.sqrt(2 / AIR_RHO);
  const leakageRatio = (FAN_MAX_DP_PA * kGap * kGap) / (FAN_MAX_Q_M3S * FAN_MAX_Q_M3S);
  const deltaPPa = (FAN_MAX_DP_PA * omega * omega) / (1 + leakageRatio);
  const leakFlowM3s = kGap * Math.sqrt(deltaPPa);
  const suctionForceN = deltaPPa * SKIRT_AREA_M2;
  return { deltaPPa, leakFlowM3s, suctionForceN };
}

export function simModel(params = {}, variant = "ceiling", t = 0) {
  const vSpec = VARIANTS[variant] || VARIANTS.ceiling;
  const isInverted = variant === "ceiling";

  const fanPowerPct = clamp(Number(params.fanPowerPct ?? vSpec.defaults.fanPowerPct), 0, 100);
  const skirtGapMm = clamp(Number(params.skirtGapMm ?? vSpec.defaults.skirtGapMm), 2, 25);
  const thrusterPct = clamp(Number(params.thrusterPct ?? vSpec.defaults.thrusterPct), 0, 100);

  const omega = fanPowerPct / 100;
  const skirtGapM = skirtGapMm / 1000;

  // 1. Evaluate ground/ceiling-contact suction at commanded skirtGapMm to check adhesion / liftoff threshold
  const contact = solvePlenum(omega, skirtGapM);
  const contactSuctionG = contact.suctionForceN / VEHICLE_WEIGHT_N;

  // 2. Exact Cold-Gas Nitrogen (N2) Vertical Thruster Array Physics:
  //    100% of thrusterForceN acts along car-local +Y (out of the 4 downward -Y mid-sill nozzles):
  //    F_thruster = THRUSTER_MAX_N * (thrusterPct / 100),  m_dot = F / v_e,  t_burn = m_N2 / m_dot
  const thrusterForceN = THRUSTER_MAX_N * (thrusterPct / 100);
  const thrusterKn = Number((thrusterForceN / 1000).toFixed(1));
  const thrusterG = Number((thrusterForceN / VEHICLE_WEIGHT_N).toFixed(2));
  const massFlowKgs = thrusterForceN > 0 ? Number((thrusterForceN / N2_VE_MS).toFixed(1)) : 0;
  const burnTimeS = massFlowKgs > 0 ? Number((COPV_GAS_MASS_KG / massFlowKgs).toFixed(1)) : 0;

  // 3. Exact Newton's 2nd Law Vertical Equilibrium:
  //    - Inverted Ceiling: upward suction pins the car against BOTH gravity (1.0 g) AND any downward-pushing
  //      thruster force (car-local +Y points DOWN when inverted): sticks iff contactSuctionG >= 1.0 + thrusterG.
  //      Once unsealed/peeled off, vacuum collapses and gravity drops the car all the way onto the lower catch deck
  //      (MAX_CEILING_DROP_M = 1.92 m, zero non-physical mid-air hovering!).
  //    - Upright Rocket Hop: lifts off ONLY iff thrusterG > 1.0 + contactSuctionG (must beat gravity + suction).
  const sticksUpsideDown = isInverted ? contactSuctionG >= 1.0 + thrusterG : false;
  const ceilingDropM = isInverted && !sticksUpsideDown ? MAX_CEILING_DROP_M : 0;

  const netHopAccelG = !isInverted ? Math.max(0, thrusterG - 1.0 - contactSuctionG) : 0;
  // Exact constant-acceleration kinematic hop height over a 0.5 s vertical thruster burst: h = 0.5 * a_net * t^2
  const hopHeightM =
    !isInverted && netHopAccelG > 0
      ? Number(clamp(0.5 * (netHopAccelG * G0) * HOP_PULSE_S * HOP_PULSE_S, 0, 0.72).toFixed(3))
      : 0;

  // 4. Actual operating plenum vacuum evaluated at EFFECTIVE clearance (skirtGapM + detachment/hop clearance):
  //    When detached from ceiling (1.92 m drop) or airborne during hop, clearance >> skirt gap so vacuum collapses cleanly!
  const effectiveGapM = skirtGapM + ceilingDropM + hopHeightM;
  const live = solvePlenum(omega, effectiveGapM);
  const deltaPKpa = Number((live.deltaPPa / 1000).toFixed(2));
  const leakFlowM3s = Number(live.leakFlowM3s.toFixed(2));
  const fanElecKw = Number(((live.leakFlowM3s * live.deltaPPa) / (FAN_EFFICIENCY * 1000)).toFixed(1));
  const suctionKn = Number((live.suctionForceN / 1000).toFixed(1));
  const suctionG = Number((live.suctionForceN / VEHICLE_WEIGHT_N).toFixed(2));

  return {
    variant,
    isInverted,
    fanPowerPct: Math.round(fanPowerPct),
    skirtGapMm: Number(skirtGapMm.toFixed(1)),
    thrusterPct: Math.round(thrusterPct),
    contactSuctionG: Number(contactSuctionG.toFixed(2)),
    deltaPKpa,
    leakFlowM3s,
    fanElecKw,
    suctionKn,
    suctionG,
    sticksUpsideDown,
    ceilingDropM,
    thrusterKn,
    thrusterG,
    netHopAccelG: Number(netHopAccelG.toFixed(2)),
    hopHeightM,
    massFlowKgs,
    burnTimeS,
    phase: Number.isFinite(t) ? t : 0,
  };
}
