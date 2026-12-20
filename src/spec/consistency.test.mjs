import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {compileSpecToStudio} from "./compile.mjs";
import {decomposeConcept,exploreRepresentations} from "./concept.mjs";
import {answerFollowUp} from "./followup.mjs";
import {evaluateVisualQuality} from "../validation/visual-quality.mjs";
const load=id=>JSON.parse(readFileSync(new URL("../../examples/specs/"+id+".spec.json",import.meta.url)));
test("a copied mechanism cannot override contradictory learner-facing text",()=>{
  for(const [id,field,claim] of [
    ["gear-pair","title","Bicycle Belt Drive"],
    ["gear-pair","narration","Both wheels rotate in the same direction."],
    ["gear-pair","entity","Planetary carrier"],
    ["queue-latency","narration","Serve the highest priority first."],
    ["pid-control","about","An on/off thermostat without gains."],
    ["orbital-escape","title","Orbital decay with atmospheric drag"]
  ]){
    const s=load(id);
    if(field==="entity")s.entities[0].label=claim;
    else if(field==="narration")s.steps[0].narration=claim;
    else s[field]=claim;
    assert.notEqual(exploreRepresentations(s).status,"ready",claim);
    assert.equal(evaluateVisualQuality(s).ok,false);
    assert.throws(()=>compileSpecToStudio(s,{strictVisual:true}));
  }
});
test("topology needs an independently static objective",()=>{
 const c={question:"How does a pump circulate coolant?",learningObjective:"Describe pumping",entities:["Pump","Reservoir"],behaviors:["dependency-causality"],relationships:["pump depends on reservoir"],mechanism:{time:"static",links:"dependency-or-containment"}};
 assert.notEqual(exploreRepresentations(c).status,"ready");
});
test("normalize equivalent quantities, allow incidental metadata and reject placeholder roles",()=>{
 const c=decomposeConcept(load("gear-pair"));
 Object.assign(c.mechanism,{members:"2",torqueUnit:"N·m",material:"steel"});
 assert.equal(exploreRepresentations(c).status,"ready");
 c.controls=["a","b","c","d"];
 assert.notEqual(exploreRepresentations(c).status,"ready");
});
test("follow-ups expose the actual challenge, provenance and output",()=>{
 const s=load("transformer-attention");
 assert.match(answerFollowUp(s,"Are these real model weights?").answer,/synthetic/i);
 assert.match(answerFollowUp(s,"Did I pass the challenge?").answer,/not yet/i);
 assert.match(answerFollowUp(s,"Did I pass the challenge?",{sim:{peakWeight:.95,entropy:.3}}).answer,/passed/i);
 assert.match(answerFollowUp(s,"What changed?").answer,/output/i);
});
