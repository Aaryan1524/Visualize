import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { authenticate } from "./attestation.mjs";

// Reference generators belong to the trusted checkout. Never import a submission.
function cacheTrace() {
  const cases = [];
  for (let capacity=2;capacity<=5;capacity++) {
    const recent = new Map();
    let evictions = 0, hits = 0;
    for (const [accessStep,op] of [..."ABCaDcEF"].entries()) {
      const key = op.toUpperCase();
      if (key !== op && recent.has(key)) hits++;
      if (key === op || recent.has(key)) recent.set(key,accessStep);
      if (recent.size > capacity) {
        recent.delete([...recent.keys()].sort((a,b)=>recent.get(a)-recent.get(b))[0]);
        evictions++;
      }
      const order = [...recent.keys()].sort((a,b)=>recent.get(b)-recent.get(a));
      cases.push({params:{capacity,accessStep},expected:{order,evictions,hits}});
    }
  }
  return cases;
}
function fanSplit() {
  // Tabulated whole percent results of this teaching curve only.
  return [35,52,61,68,72,75,78,80,82,83].map((fanPushPct,i)=>({
    params:{bypassRatio:i+1,throttlePct:90},expected:{fanPushPct,corePushPct:100-fanPushPct},
  }));
}
function horizonScale() {
  // Distances in km, using the rounded slide coefficient. Values tabulated
  // separately from the lesson implementation. Viewing angle cannot affect R.
  return [14.75,29.5,44.25,59,73.75,88.5,103.25,118,132.75,147.5].flatMap((radiusKm,i)=>
    [5,45,85].map(elevation=>({params:{mass:5*(i+1),elevation},expected:{radiusKm}})));
}
const packs = new Map([
  ["schwarzschild",horizonScale],
  ["lru-trace",cacheTrace], ["turbofan-split",fanSplit],
]);
export function benchmarkCases(domain) {
  if (!domain || domain === "general") return [];
  if (!packs.has(domain)) throw Error("Unknown benchmark domain " + domain);
  return packs.get(domain)();
}
export function packRecord(domain) {
  const cases = benchmarkCases(domain);
  if (!cases.length) throw Error("A registered benchmark is required");
  const digest = createHash("sha256").update(JSON.stringify(cases)).digest("hex");
  return {type:"visualize-benchmark-v1",domain,digest};
}
export function benchmarkStatus(domain) {
  if (!domain || domain === "general") return null;
  const record = packRecord(domain);
  const path = new URL("../../trust/"+domain+".json",import.meta.url);
  if (!existsSync(path)) return {...record, endorsed:false};
  const saved = JSON.parse(readFileSync(path,"utf8"));
  if (saved.type!==record.type || saved.digest!==record.digest || saved.domain!==domain) throw Error("Stale benchmark approval");
  return {...record,endorsed:authenticate(saved,domain,undefined,undefined,["maintainer"]).authenticated};
}
// Serialized into the browser with cases generated above.
export function runBenchmarks(cases,variants,model=simModel) {
  let count = 0;
  for (const variant of variants) for (const {params,expected} of cases) {
    const result = model({...variant.defaults,...params},variant.name,0);
    for (const [field,want] of Object.entries(expected)) {
      if (JSON.stringify(result[field]) !== JSON.stringify(want)) {
        throw Error("Benchmark mismatch "+field+" for "+JSON.stringify(params)+" expected "+JSON.stringify(want)+" received "+JSON.stringify(result[field]));
      }
    }
    count++;
  }
  return count;
}
