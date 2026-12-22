#!/usr/bin/env node
// Explicit local file arguments only. No browser-supplied paths or uploads.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { openReview } from "../src/review/viewer.mjs";

const [lesson, source, review, author] = process.argv.slice(2);
if (!author) throw Error("Usage: node scripts/review-viewer.mjs lesson.html spec.json review.json author");
const path = "/" + randomUUID();
const lessonPath = path + "/lesson";
// Only the bytes that passed the latest check are ever served. The lesson
// file is not read again, so editing it cannot swap in an unverified page.
let verified = null;
const server = createServer((req,res) => {
  const known = req.url === path || req.url === lessonPath;
  if (req.method !== "GET" || req.headers.host !== "127.0.0.1:" + server.address().port || !known) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Content-Type-Options","nosniff");
  if (req.url === lessonPath) {
    if (!verified) { res.writeHead(404).end(); return; }
    // Sandboxed even when the address is opened directly, outside the shell.
    res.writeHead(200,{
      "Content-Type":"text/html; charset=utf-8",
      "Content-Security-Policy":"sandbox allow-scripts; frame-ancestors 'self'",
    }).end(verified);
    return;
  }
  res.setHeader("X-Frame-Options","DENY");
  verified = null;
  try {
    const result = openReview(readFileSync(lesson), {
      spec: JSON.parse(readFileSync(source,"utf8")), recordBytes: readFileSync(review), author,
    }, lessonPath);
    verified = result.lesson;
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end(result.page);
  } catch {
    res.writeHead(400,{"Content-Type":"text/plain"}).end("Unable to verify. Check the lesson, spec, review and trust registry.");
  }
});
server.listen(0,"127.0.0.1",()=>console.log("http://127.0.0.1:" + server.address().port + path));
