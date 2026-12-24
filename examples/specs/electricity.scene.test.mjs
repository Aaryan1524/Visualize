import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { atDepth } from "../../src/spec/depth.mjs";
import { answerFollowUp } from "../../src/spec/followup.mjs";
import { evaluateSpecModel } from "../../src/spec/integrators.mjs";
import { validateSpec } from "../../src/spec/schema.mjs";

const spec = JSON.parse(readFileSync(new URL("./electricity.spec.json", import.meta.url), "utf8"));
const base = Object.fromEntries(spec.parameters.map(p => [p.id, p.default]));
const run = set => evaluateSpecModel(spec, { ...base, ...set });

test("with the switch open nothing flows and no bulb glows, with one bulb or two", () => {
  for (const { defaults } of spec.variants) {
    const said = run({ ...defaults, open: 1 });
    for (const id of ["bulbW", "totalW"]) assert.ok(Object.is(said[id], 0), `${id} is ${said[id]} with ${JSON.stringify(defaults)}`);
  }
});

test("two bulbs: a quarter of the light in one loop, all of it on branches, and nothing with the switch open", () => {
  for (let cells = 2; cells <= 4; cells++) for (const bulbOhm of [5, 10, 40]) {
    const said = run({ two: 1, cells, bulbOhm }), alone = (1.5 * cells) ** 2 / bulbOhm;
    assert.ok(Math.abs(said.branchW - alone) <= 0.0051 && Math.abs(said.chainW - alone / 4) <= 0.0051, `${cells} cells, ${bulbOhm} ohm`);
    const off = run({ two: 1, cells, bulbOhm, open: 1 });
    for (const id of ["branchV", "chainV", "chainA", "chainW", "branchA", "branchAllA", "branchW"]) assert.ok(Object.is(off[id], 0), `${id} is ${off[id]}`);
  }
});

test("only a bulb that really takes 3 watts meets the challenge", () => {
  for (let cells = 2; cells <= 4; cells++) for (let bulbOhm = 5; bulbOhm <= 40; bulbOhm++) {
    assert.equal(run({ cells, bulbOhm }).bulbW >= 3, (1.5 * cells) ** 2 / bulbOhm >= 3, `${cells} cells, ${bulbOhm} ohm`);
  }
});

test("every stop of a switch can have a name, and a unit that is left out leaves its slider too", () => {
  const circuit = () => structuredClone(spec);
  assert.doesNotThrow(() => validateSpec(circuit()));
  for (const states of [["Closed"], ["Closed", ""], ["Closed", "Open for a long time"], "Closed"]) {
    const changed = circuit(); changed.parameters.find(p => p.id === "open").states = states;
    assert.throws(() => validateSpec(changed), /INVALID_STATES/, JSON.stringify(states));
  }
  const plain = atDepth(circuit(), "twelve").parameters;
  assert.equal(plain.find(p => p.id === "bulbOhm").plain, true);
  assert.equal(plain.find(p => p.id === "open").plain, undefined);
});

test("a question about the switch gets the part, and one about its setting gets the name of the stop", () => {
  assert.match(answerFollowUp(spec, "What does the switch do?").answer, /gap in the loop/);
  assert.match(answerFollowUp(spec, "What is the switch set to?").answer, /currently Closed \(Closed or Open\)/);
});
