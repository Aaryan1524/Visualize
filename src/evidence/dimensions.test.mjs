import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import {
  parseUnit,
  sameDimension,
  checkSpecDimensions,
  checkNumericalBoundaries,
  detectExtrapolation,
} from "./dimensions.mjs";

const root = resolve(import.meta.dirname, "../..");

test("parseUnit handles SI base, compound, Unicode superscript, and derived units", () => {
  const torque = parseUnit("N*m");
  const energy = parseUnit("J");
  const power = parseUnit("W");
  const torqueDotOmega = parseUnit("N·m/s");
  assert.equal(torque.known, true);
  assert.ok(sameDimension(torque.dims, energy.dims));
  assert.ok(sameDimension(power.dims, torqueDotOmega.dims));

  const accel = parseUnit("m/s²");
  const accelCaret = parseUnit("m/s^2");
  assert.ok(sameDimension(accel.dims, accelCaret.dims));

  const unknown = parseUnit("furlongs/fortnight");
  assert.equal(unknown.known, false);
});

test("all four bundled declarative specs pass dimensional and boundary integrity checks", () => {
  for (const name of ["queue-latency", "orbital-escape", "compound-growth", "gear-pair"]) {
    const spec = JSON.parse(readFileSync(resolve(root, `examples/specs/${name}.spec.json`), "utf8"));
    const report = checkSpecDimensions(spec);
    assert.equal(report.ok, true, `${name} failed dimensional audit: ${JSON.stringify(report.issues)}`);
    assert.ok(report.boundariesEvaluated >= 3);
  }
});

test("checkSpecDimensions catches mixed-unit addition, wrong output unit, transcendental non-dimensionless, and boundary division by zero", () => {
  const base = JSON.parse(readFileSync(resolve(root, "examples/specs/gear-pair.spec.json"), "utf8"));

  // 1. Adding torque (N*m) + speed (rpm)
  const mixedAdd = structuredClone(base);
  mixedAdd.model.equations.push({ id: "nonsense", label: "Bad", unit: "N*m", expr: "inputTorqueNm + inputRpm" });
  const r1 = checkSpecDimensions(mixedAdd);
  assert.equal(r1.ok, false);
  assert.ok(r1.issues.some(i => i.code === "DIMENSIONAL_MISMATCH"));

  // 2. Pure variable product N*m * rad/s = W declared as km
  const wrongUnit = structuredClone(base);
  wrongUnit.model.equations.find(e => e.id === "mechanicalPowerW").unit = "km";
  const r2 = checkSpecDimensions(wrongUnit);
  assert.equal(r2.ok, false);
  assert.ok(r2.issues.some(i => i.code === "UNIT_DECLARATION_MISMATCH"));

  // 3. Transcendental exp(inputTorqueNm)
  const badTrans = structuredClone(base);
  badTrans.model.equations.push({ id: "badExp", label: "Bad", unit: "1", expr: "exp(inputTorqueNm)" });
  const r3 = checkSpecDimensions(badTrans);
  assert.equal(r3.ok, false);
  assert.ok(r3.issues.some(i => i.code === "TRANSCENDENTAL_NON_DIMENSIONLESS"));

  // 4. Division by zero at boundary (min = 0)
  const divZero = structuredClone(base);
  divZero.parameters[0].min = 0;
  const r4 = checkNumericalBoundaries(divZero);
  assert.equal(r4.ok, false);
  assert.ok(r4.issues.some(i => i.code === "NON_FINITE_BOUNDARY" || i.code === "BOUNDARY_EVAL_ERROR"));
});

test("detectExtrapolation flags inputs outside declared parameter ranges", () => {
  const spec = JSON.parse(readFileSync(resolve(root, "examples/specs/gear-pair.spec.json"), "utf8"));
  assert.equal(detectExtrapolation(spec.parameters, { driverTeeth: 16, inputRpm: 600 }).extrapolated, false);
  const ext = detectExtrapolation(spec.parameters, { driverTeeth: 100, inputRpm: 600 });
  assert.equal(ext.extrapolated, true);
  assert.equal(ext.violations[0].id, "driverTeeth");
});
