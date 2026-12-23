import test from "node:test";
import assert from "node:assert/strict";
import { medium, waveSource } from "./waves.ts";

const run = (source: ReturnType<typeof waveSource>, seconds: number, wave: { frequency: number; speed: number; amplitude: number }) => { for (let t = 0; t < seconds; t += 1 / 60) source.advance(1 / 60, wave); };
const wave = { frequency: 1, speed: 2, amplitude: 0.2 };
const crests = (source: ReturnType<typeof waveSource>, to: number) => {
  const at: number[] = [], s = (x: number) => source.at(x).squeeze;
  for (let x = 0.02; x < to; x += 0.01) if (s(x) > s(x - 0.01) && s(x) >= s(x + 0.01) && s(x) > 0.1) at.push(x);
  return at;
};

test("waves are as long as speed over frequency", () => {
  const source = waveSource(8, 2);
  run(source, 8, wave);
  const at = crests(source, 7.5);
  assert.ok(at.length >= 3);
  for (let i = 1; i < at.length; i++) assert.ok(Math.abs(at[i]! - at[i - 1]! - 2) < 0.03, `crests ${at.join(" ")}`);
});

test("the air is calm until the wave arrives", () => {
  const source = waveSource(8, 2);
  run(source, 1.5, wave);
  assert.ok(Math.abs(source.at(1).shift) + Math.abs(source.at(1).squeeze) > 0.01, "it has reached 1");
  for (const x of [3.2, 5, 7.9]) assert.deepEqual({ ...source.at(x) }, { shift: 0, squeeze: 0 }, "it has not reached " + x);
});

test("a new pitch travels outward behind the old one", () => {
  const source = waveSource(8, 2);
  run(source, 8, wave);
  run(source, 1.5, { ...wave, frequency: 2 });
  const at = crests(source, 7.8), gaps = at.slice(1).map((x, i) => ({ x, gap: x - at[i]! }));
  assert.ok(gaps.filter(g => g.x < 2.8).every(g => Math.abs(g.gap - 1) < 0.05), "short waves near the source");
  assert.ok(gaps.filter(g => g.x > 5.2).every(g => Math.abs(g.gap - 2) < 0.05), "long waves still ahead");
});

test("grains bunch where the wave says the air is squeezed, and stay near home", () => {
  const source = waveSource(6, 2), air = medium({ count: 6000, min: [0, 0, 0], max: [6, 1, 1], color: 0x888888, squeezed: 0x0000ff });
  run(source, 6, wave);
  air.follow(source);
  const at = air.mesh.instanceMatrix.array, x: number[] = [];
  for (let i = 0; i < air.mesh.count; i++) x.push(at[i * 16 + 12]!);
  const near = (c: number) => x.filter(v => Math.abs(v - c) < 0.15).length, crest = crests(source, 5)[1]!, calm = 0.3 * air.mesh.count / 6;
  assert.ok(near(crest) > calm * 1.5, `${near(crest)} grains at a crest, ${calm} when calm`);
  assert.ok(near(crest + 1) < calm * 0.8, "and fewer in the thin part");
  const rest = medium({ count: 6000, min: [0, 0, 0], max: [6, 1, 1], color: 0x888888, squeezed: 0x0000ff }).mesh.instanceMatrix.array;
  for (let i = 0; i < air.mesh.count; i++) assert.ok(Math.abs(at[i * 16 + 12]! - rest[i * 16 + 12]!) <= 0.2001, "air rocks in place and does not travel");
  air.follow(source, { present: 0 });
  assert.equal(at[0], 0, "no air, no grains");
});
