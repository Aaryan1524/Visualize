#!/usr/bin/env node
// Explicit local file arguments only. No browser-supplied paths or uploads.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { reviewPage } from "../src/review/viewer.mjs";

const [lesson, source, review, author] = process.argv.slice(2);
if (!author) throw Error("Usage: node scripts/review-viewer.mjs lesson.html spec.json review.json author");
const path = "/" + randomUUID();
const server = createServer((req,res) => {
  if (req.method !== "GET" || req.headers.host !== "127.0.0.1:" + server.address().port || req.url !== path) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Frame-Options","DENY");
  res.setHeader("Referrer-Policy","no-referrer");
  try {
    const page = reviewPage(readFileSync(lesson), {
      spec: JSON.parse(readFileSync(source,"utf8")), recordBytes: readFileSync(review), author,
    });
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end(page);
  } catch {
    res.writeHead(400,{"Content-Type":"text/plain"}).end("Unable to verify. Check the lesson, spec, review and trust registry.");
  }
});
server.listen(0,"127.0.0.1",()=>console.log("http://127.0.0.1:" + server.address().port + path));
