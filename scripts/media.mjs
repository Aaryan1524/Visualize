#!/usr/bin/env node
// Fetch the finished lessons, recordings and README pictures that are kept off main.
// Each one is saved only when its size and SHA-256 match media.json.
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { ROOT, fetchCommand, mediaPath, megabytes, readMedia } from "../src/sdk/media.mjs";

const USAGE = `node scripts/media.mjs <file or folder>...            fetch these, such as gallery/lessons/raptor-engine.html
node scripts/media.mjs --all                         fetch everything
node scripts/media.mjs --check [<file or folder>...] compare with media.json, without the network
  --replace   also fetch over a file that differs, such as your own recording`;
const STALLED_MS = 30_000;
const ONLINE = "Check the connection, then run the same command again.";
const RETRY = "Run the same command again. If this keeps happening, ";

const { repo, commit, files } = readMedia();
// Another server, for tests and mirrors. It cannot change which bytes are accepted.
const server = process.env.VISUALIZE_MEDIA_URL ?? `https://raw.githubusercontent.com/${repo}/${commit}`;
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const matches = (bytes, { size, sha256 }) => bytes.length === size && digest(bytes) === sha256;

/** The published files that the given names cover. A folder covers everything in it. */
function choose(names) {
  if (!names.length) return Object.keys(files);
  return [...new Set(names.flatMap(name => {
    const path = mediaPath(resolve(ROOT, name)).replace(/\/$/, "");
    const found = Object.keys(files).filter(file => file === path || file.startsWith(path + "/"));
    if (!found.length) throw Error(`"${name}" is not a published file or folder. media.json lists them.`);
    return found;
  }))];
}

/** missing, same or different. Refuses a name or a link that would lead outside this folder. */
function stateOf(path) {
  const parts = path.split("/");
  if (parts.some(part => !/^[\w.-]+$/.test(part) || /^\.+$/.test(part))) throw Error("media.json has an unsafe path: " + path);
  let at = ROOT;
  for (const [i, part] of parts.entries()) {
    at = join(at, part);
    const stat = lstatSync(at, { throwIfNoEntry: false });
    if (!stat) return "missing";
    if (i < parts.length - 1 ? !stat.isDirectory() : !stat.isFile()) throw Error(at + " is a link or not the expected kind of file. Move it away, then run this again.");
  }
  return matches(readFileSync(at), files[path]) ? "same" : "different";
}

async function download(path) {
  const { size } = files[path], chunks = [], stop = new AbortController();
  let timer, got = 0, response;
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), STALLED_MS); };
  try {
    wait();
    try { response = await fetch(server + "/" + path, { signal: stop.signal }); }
    catch { throw Error(`Could not reach ${new URL(server).host} for ${path}`, { cause: ONLINE }); }
    if (response.status === 404) throw Error(`${path} is not on the server (404)`, { cause: RETRY + "update Visualize." });
    if (!response.ok) throw Error(`The server refused ${path} (${response.status})`, { cause: "Wait a few minutes, then run the same command again." });
    try {
      for await (const chunk of response.body) {
        wait();
        if ((got += chunk.length) > size) break;
        chunks.push(chunk);
      }
    } catch { throw Error(`The download of ${path} stopped after ${megabytes(got)} of ${megabytes(size)}`, { cause: ONLINE }); }
  } finally { clearTimeout(timer); }
  const bytes = Buffer.concat(chunks);
  if (got !== size || !matches(bytes, files[path])) throw Error(`The server sent something other than the published ${path}`, { cause: RETRY + "report it." });
  return bytes;
}

// Complete or not there at all, whatever interrupts it.
function save(path, bytes) {
  const target = join(ROOT, path), part = `${target}.${process.pid}.part`;
  try {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(part, bytes, { flag: "wx" });
    renameSync(part, target);
  } catch (error) { throw Error(`Could not save ${path} (${error.code ?? error.message})`, { cause: "Fix that, then run the same command again." }); }
  finally { rmSync(part, { force: true }); }
}

async function main() {
  const flag = { type: "boolean" };
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { all: flag, check: flag, replace: flag, help: { ...flag, short: "h" } } });
  if (values.help) return console.log(USAGE);
  if (positionals.length ? values.all : !values.all && !values.check) throw Error("Name what to fetch.\n" + USAGE);
  const paths = choose(positionals), states = Map.groupBy(paths, stateOf);
  const missing = states.get("missing") ?? [], different = states.get("different") ?? [], ready = states.get("same")?.length ?? 0;
  const again = fetchCommand(positionals.length ? positionals.join(" ") : "--all");
  const changed = `Not the published copy: ${different.join(", ")}.\nKeep it if you made it. To fetch the published one over it, run: ${again} --replace`;

  if (values.check) {
    if (missing.length) console.error(`Not downloaded: ${missing.length} of ${paths.length} files (${megabytes(missing.reduce((sum, path) => sum + files[path].size, 0))}), such as ${missing[0]}.\nFrom the skill folder, run: ${again}`);
    if (different.length) console.error(changed);
    if (missing.length || different.length) process.exitCode = 1;
    else console.log(`${ready} of ${paths.length} files match media.json.`);
    return;
  }
  const wanted = values.replace ? [...missing, ...different] : missing;
  for (const [i, path] of wanted.entries()) {
    console.log(`Fetching ${path} (${megabytes(files[path].size)})${wanted.length > 1 ? `, ${i + 1} of ${wanted.length}` : ""}`);
    try { save(path, await download(path)); }
    catch (error) { throw Error(`${error.message}. Nothing was saved for this file. ${error.cause}`); }
  }
  console.log(`Fetched ${wanted.length}. Already here: ${ready}.`);
  if (different.length && !values.replace) throw Error(changed);
}

main().catch(error => { console.error("media: " + error.message); process.exitCode = 1; });
