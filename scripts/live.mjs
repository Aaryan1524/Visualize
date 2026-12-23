#!/usr/bin/env node
// Talk to a lesson that is open in the browser. Local only. The lesson file never changes.
import { execFile } from "node:child_process";
import { readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { createLiveServer } from "../src/live/server.mjs";
import { catalogForArtifact } from "../src/sdk/session.mjs";

const USAGE = [
  "node scripts/live.mjs open <lesson.html> [--no-browser]   keep running, in the background",
  "node scripts/live.mjs state                               parts, controls, steps and current values",
  "node scripts/live.mjs send [--say text] [--undo N] [--edit json]...   change the open page",
  "node scripts/live.mjs wait                                print the next question typed on the page",
].join("\n");
const file = join(tmpdir(), "visualize-live-" + createHash("sha256").update(homedir()).digest("hex").slice(0, 12) + ".json");

function connection() {
  try { return JSON.parse(readFileSync(file, "utf8")); }
  catch { throw Error("No live lesson is open. Run live.mjs open <lesson.html> first."); }
}

async function call(path, body) {
  const { port, key } = connection();
  let res;
  try {
    res = await fetch("http://127.0.0.1:" + port + path, {
      method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + key }, ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    // Node ends a quiet request after five minutes. The page is still there.
    if (error?.cause?.code === "UND_ERR_HEADERS_TIMEOUT") return null;
    throw Error("The live link is closed. Run live.mjs open again.");
  }
  return { ok: res.ok, ...await res.json().catch(() => ({ error: "The live link refused the request." })) };
}

async function open(lesson, browser) {
  if (statSync(lesson).size > 25 * 1024 * 1024) throw Error("Expected a lesson up to 25 MB.");
  const html = readFileSync(lesson);
  const { config, manifest } = (catalog => catalog.load(catalog.list().lessons[0].id))(catalogForArtifact(html, { filePath: "lesson.html" }));
  if (manifest.sessionVersion !== 1) throw Error("This lesson was built without session support. Rebuild it with --mode interactive or studio.");
  if (!html.includes("visualize.live/1")) throw Error("This lesson was built before live links. Build it again.");
  const live = createLiveServer({ html, title: config.title });
  const { port, url } = await live.listen();
  rmSync(file, { force: true });
  writeFileSync(file, JSON.stringify({ port, key: live.agentKey, pid: process.pid }), { flag: "wx", mode: 0o600 });
  const stop = async () => {
    try { if (connection().pid === process.pid) rmSync(file, { force: true }); } catch {}
    await live.close();
    process.exit(0);
  };
  process.on("SIGINT", stop).on("SIGTERM", stop);
  console.log("Live at " + url);
  if (browser) {
    const [cmd, ...args] = process.platform === "darwin" ? ["open"] : process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler"] : ["xdg-open"];
    execFile(cmd, [...args, url], error => { if (error) console.log("Open that address in your browser."); });
  }
}

const { positionals: [cmd, target], values } = parseArgs({
  allowPositionals: true,
  options: { "no-browser": { type: "boolean" }, say: { type: "string" }, undo: { type: "string" }, edit: { type: "string", multiple: true } },
});
try {
  if (cmd === "open" && target) await open(target, !values["no-browser"]);
  else if (cmd === "wait") {
    let answer = null;
    while (!answer) answer = await call("/wait");
    console.log(JSON.stringify(answer));
  } else if (cmd === "state" || cmd === "send") {
    const body = cmd === "state" ? {} : { edits: (values.edit ?? []).map(e => JSON.parse(e)), undo: Number(values.undo ?? 0), ...(values.say ? { say: values.say } : {}) };
    const { ok, lesson, ...answer } = await call("/send", body);
    console.log(JSON.stringify(cmd === "state" ? { ...answer, lesson } : answer, null, 2));
    if (!ok) process.exitCode = 1;
  } else console.log(USAGE);
} catch (error) {
  console.error("live: " + error.message);
  process.exitCode = 1;
}
