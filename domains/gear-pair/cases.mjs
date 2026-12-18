export function externalGearPair() {
  // Independent kinematics and ideal torque/speed cases for externally meshing spur gears.
  // Exact terminating ratios across driverTeeth in [12, 16, 20, 24] and drivenTeeth in [24, 36, 48].
  const cases = [];
  const driverSet = [12, 16, 20, 24];
  const drivenSet = [24, 36, 48];
  const inputs = [
    { inputRpm: 600, inputTorqueNm: 10 },
    { inputRpm: 1200, inputTorqueNm: 25 },
  ];
  for (const driverTeeth of driverSet) {
    for (const drivenTeeth of drivenSet) {
      const gearRatio = Number((drivenTeeth / driverTeeth).toFixed(4));
      for (const { inputRpm, inputTorqueNm } of inputs) {
        const outputRpm = Number((-inputRpm * driverTeeth / drivenTeeth).toFixed(2));
        const outputTorqueNm = Number((inputTorqueNm * drivenTeeth / driverTeeth).toFixed(2));
        cases.push({
          params: { driverTeeth, drivenTeeth, inputRpm, inputTorqueNm },
          expected: { gearRatio, outputRpm, outputTorqueNm },
        });
      }
    }
  }
  return cases;
}
