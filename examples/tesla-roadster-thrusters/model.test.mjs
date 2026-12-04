import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_CEILING_DROP_M, simModel, VARIANTS } from "./model.mjs";

describe("Tesla Roadster suction fan & cold-gas thruster physics model", () => {
  it("sticks upside down at 0 mph when sealed, drops fully to lower deck on seal break or thruster peel", () => {
    const sealed = simModel({ fanPowerPct: 100, skirtGapMm: 4, thrusterPct: 0 }, "ceiling");
    assert.equal(sealed.sticksUpsideDown, true);
    assert.equal(sealed.ceilingDropM, 0);
    assert.ok(sealed.suctionG > 1.25, `Expected >1.25 g suction at 4 mm gap, got ${sealed.suctionG}`);
    assert.ok(sealed.deltaPKpa > 6.5, `Expected >6.5 kPa vacuum at 4 mm gap, got ${sealed.deltaPKpa}`);

    // Widening skirt gap past ~5.85 mm breaks adhesion -> drops full MAX_CEILING_DROP_M onto lower deck, collapsing vacuum
    const broken = simModel({ fanPowerPct: 100, skirtGapMm: 10, thrusterPct: 0 }, "ceiling");
    assert.equal(broken.sticksUpsideDown, false);
    assert.equal(broken.ceilingDropM, MAX_CEILING_DROP_M, "Detached car must drop fully to lower deck, never hover mid-air");
    assert.ok(broken.suctionG < 0.02, `Expected live vacuum collapse after ceiling detachment, got ${broken.suctionG} g`);

    // Firing cold thrusters while inverted pushes car downward alongside gravity (1.0 + 1.47 g > 1.38 g suction) -> peels off ceiling
    const peeled = simModel({ fanPowerPct: 100, skirtGapMm: 4, thrusterPct: 100 }, "ceiling");
    assert.equal(peeled.sticksUpsideDown, false);
    assert.equal(peeled.ceilingDropM, MAX_CEILING_DROP_M);
    assert.ok(peeled.suctionG < 0.02);
  });

  it("obeys exact Newton 2nd law for vertical cold-gas hop (must exceed gravity + suction)", () => {
    // Rocket default (fan off, 100% thrust = 26 kN = 1.47 g) -> net +0.47 g -> kinematic 0.5 s hop ~0.58 m
    const hop = simModel({}, "rocket");
    assert.equal(hop.isInverted, false);
    assert.equal(hop.fanPowerPct, 0);
    assert.equal(hop.thrusterKn, 26.0);
    assert.ok(hop.thrusterG > 1.4, `Expected >1.4 g peak thrust, got ${hop.thrusterG}`);
    assert.ok(hop.netHopAccelG > 0.4, `Expected >0.4 g net upward acceleration, got ${hop.netHopAccelG}`);
    assert.ok(hop.hopHeightM > 0.5 && hop.hopHeightM < 0.65, `Expected ~0.58 m kinematic hop, got ${hop.hopHeightM}`);

    // Sub-1g thrust (50% = 13 kN = 0.74 g < 1.0 g) MUST NOT lift off!
    const subOneG = simModel({ fanPowerPct: 0, thrusterPct: 50 }, "rocket");
    assert.equal(subOneG.netHopAccelG, 0);
    assert.equal(subOneG.hopHeightM, 0);

    // Turning suction fan to 100% at 4 mm gap (1.38 g downward) pins the car down even at 100% thrust (1.47 < 1.0 + 1.38)!
    const pinnedByFan = simModel({ fanPowerPct: 100, skirtGapMm: 4, thrusterPct: 100 }, "rocket");
    assert.equal(pinnedByFan.netHopAccelG, 0);
    assert.equal(pinnedByFan.hopHeightM, 0);
  });

  it("enforces exact cold-gas N2 mass-flow and finite COPV burn duration", () => {
    const standby = simModel({ thrusterPct: 0 }, "ceiling");
    assert.equal(standby.thrusterKn, 0);
    assert.equal(standby.burnTimeS, 0);

    const full = simModel({ thrusterPct: 100 }, "rocket");
    assert.equal(full.thrusterKn, 26.0);
    assert.ok(full.massFlowKgs > 35 && full.massFlowKgs < 42, `Expected ~39 kg/s N2 flow, got ${full.massFlowKgs}`);
    assert.ok(full.burnTimeS >= 1.3 && full.burnTimeS <= 1.8, `Expected ~1.5 s burn time, got ${full.burnTimeS}`);
  });

  it("stays finite across all slider bounds and both variants", () => {
    for (const variant of Object.keys(VARIANTS)) {
      for (const fanPowerPct of [0, 50, 100]) {
        for (const skirtGapMm of [2, 6, 15, 25]) {
          for (const thrusterPct of [0, 50, 100]) {
            const s = simModel({ fanPowerPct, skirtGapMm, thrusterPct }, variant);
            for (const [k, v] of Object.entries(s)) {
              if (typeof v === "number") assert.ok(Number.isFinite(v), `Non-finite ${k} in ${variant}`);
            }
          }
        }
      }
    }
  });
});
