import { createHash, createPublicKey, sign, verify } from "node:crypto";
import { readFileSync } from "node:fs";

const canonical = value => {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort()
    .map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  return JSON.stringify(value);
};

export function registry() {
  // Always from the checker checkout, never from the submitted page or PR.
  return JSON.parse(readFileSync(new URL("../../trust/reviewers.json",import.meta.url),"utf8")).reviewers;
}
export function fingerprint(key) {
  const publicKey = key.type === "public" ? key : createPublicKey(key);
  if (publicKey.asymmetricKeyType !== "ed25519") throw Error("Expected an Ed25519 key");
  return createHash("sha256").update(publicKey.export({type:"spki",format:"der"})).digest("hex");
}
function payload(record, header) {
  const {signatures, ...body} = record;
  return Buffer.from(canonical({purpose:"visualize-review-v1",body,header}));
}
export function attest(record,role,domain,key,at=new Date().toISOString()) {
  const header = {role,domain,at,keyId:fingerprint(key)};
  return {...header,signature:sign(null,payload(record,header),key).toString("base64")};
}
export function authenticate(record, domain, reviewers=registry(), now=new Date().toISOString(), roles=["conceptual","visual"]) {
  const signed = record.signatures ?? [];
  if (!Array.isArray(signed)) throw Error("Invalid signature list");
  const found = new Set(), people = new Set(), keys = new Set();
  const approved = [];
  for (const {signature,...header} of signed) {
    const {keyId,role,at} = header;
    const owner = reviewers.find(r=>fingerprint(r.publicKey)===keyId);
    if (owner?.revoked) throw Object.assign(Error("Untrusted key, domain or role for " + role), {reviewCode:"revoked"});
    if (!owner || !owner.id || !owner.roles?.includes(role) ||
        !owner.domains?.includes(domain) || domain !== header.domain || !roles.includes(role)) {
      throw Error("Untrusted key, domain or role for " + role);
    }
    if (!Number.isFinite(Date.parse(at)) || Date.parse(at)>Date.parse(now) ||
        !(Date.parse(owner.validFrom)<=Date.parse(at) && Date.parse(owner.expires)>Date.parse(now))) {
      throw Object.assign(Error("Reviewer signature or registration outside validity period"), {reviewCode:"expired"});
    }
    if (people.has(owner.id) || keys.has(keyId) || found.has(role)) throw Error("Distinct reviewers and roles required");
    if (typeof signature!=="string" || !verify(null,payload(record,header),owner.publicKey,Buffer.from(signature,"base64"))) {
      throw Error("Invalid signature for " + role);
    }
    found.add(role); people.add(owner.id); keys.add(keyId);
    approved.push({id:owner.id,role,keyId});
  }
  return {authenticated:roles.every(role=>found.has(role)),approved};
}
