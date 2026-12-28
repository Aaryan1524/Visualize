#!/usr/bin/env node
// Get a fresh copy of the skill ready. Safe to run every time: it returns at once when nothing is missing.
// Installs the exact versions in package-lock.json, checks each one against its recorded hash, and runs
// none of the packages' own install scripts. A lost connection is tried again. Nothing else is.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { open } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { isMain } from "./lib/main.mjs";
import { linkNarrator, loadKokoro, missingModelFiles, MODEL, modelFolder, narratorFolder, narratorLock, VOICE_SIZE, voiceHome, voiceReady } from "./lib/narrator.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const USAGE = `node scripts/setup.mjs [--voice]   --voice also installs the voice (${VOICE_SIZE})`;

/** The packages that are missing or not at the locked version. */
export function missing(root = ROOT, { voice = false } = {}) {
  const { packages } = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
  const names = [...Object.keys(packages[""].dependencies), ...(voice ? ["kokoro-js"] : [])];
  return names.filter(name => {
    try { return JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8")).version !== packages["node_modules/" + name].version; }
    catch { return true; }
  });
}

/** The skill's own install leaves the voice out. The voice is installed from a lock of its own. */
export function npmArguments({ voice = false } = {}) {
  return ["ci", "--ignore-scripts", "--no-audit", "--no-fund", "--json", ...(voice ? [] : ["--omit=dev"])];
}

// What npm, Node and the servers report when the connection is at fault.
const NETWORK = /^(E\w*TIMEOUT|ETIMEDOUT|ECONN\w+|ENOTFOUND|EAI_AGAIN|ENET\w+|EHOST\w+|EPIPE|ERR_STREAM_PREMATURE_CLOSE|UND_ERR_(SOCKET|INFO|\w+_TIMEOUT)|ERR_HTTP2_\w+|FETCH_ERROR|E408|E429|E5\d\d)$/;
export const isNetwork = code => NETWORK.test(code ?? "");

const REASONS = {
  EINTEGRITY: "A download does not match its recorded hash, so it was not installed. Do not work around this. If it happens again, report it at https://github.com/Aaryan1524/Visualize/issues",
  EUSAGE: "package.json and package-lock.json do not match. Install the skill again.",
  ENOSPC: "The disk is full.",
  EACCES: "There is no permission to write a file. See the message above.",
  EPERM: "There is no permission to write a file. See the message above.",
  NO_NPM: "npm was not found. It comes with Node.js: https://nodejs.org",
};

const failure = (code, message) => Object.assign(new Error(message), { code });

// Three more tries. When `gained` says the last one brought something in, the count starts again.
async function retrying(attempt, gained = () => false) {
  const waits = [2, 5, 10];
  for (let n = 0; ; n++) {
    try { return await attempt(); }
    catch (error) {
      const code = error.cause?.code ?? error.code;
      if (!error.cut && !isNetwork(code)) throw failure(code, `Setup stopped${code ? ` (${code})` : ""}. ${REASONS[code] ?? error.cause?.message ?? error.message}`);
      if (gained()) n = 0;
      if (n === waits.length) throw Object.assign(failure(code, `Setup could not finish: the connection failed ${n + 1} times (${code}). Check it, then run this again. It goes on from what is already here.`), { cut: true });
      console.error(`The connection failed (${code}). Trying again in ${waits[n]} seconds, ${n + 1} of ${waits.length}.`);
      await sleep(waits[n] * 1000);
    }
  }
}

// With --json npm puts the reason for a failure on stdout. Its progress and messages stay on stderr, in view.
function npm(cwd, options) {
  const settings = { cwd, stdio: ["inherit", "pipe", "inherit"], encoding: "utf8", maxBuffer: 2 ** 26 };
  // npm is a .cmd file on Windows, which only a shell can start. Every argument is fixed above.
  const result = process.platform === "win32"
    ? spawnSync(["npm", ...npmArguments(options)].join(" "), { ...settings, shell: true })
    : spawnSync("npm", npmArguments(options), settings);
  if (result.status === 0) return;
  let error;
  try { ({ error } = JSON.parse(result.stdout.slice(result.stdout.indexOf("{")))); } catch { /* npm did not say */ }
  if (error?.code) throw failure(error.code, String(error.summary).split("\n")[0]);
  if (spawnSync("npm --version", { shell: true, stdio: "ignore" }).status !== 0) throw failure("NO_NPM");
  throw failure(result.error?.code, error?.summary || result.error?.message || "See the npm message above.");
}

/** Deletes what npm brings but this computer never runs: other systems' binaries and browser builds. */
export function slim(folder) {
  const prune = (path, keep) => { for (const name of readdirSync(path)) if (!keep.includes(name)) rmSync(join(path, name), { recursive: true, force: true }); };
  const modules = join(folder, "node_modules"), bin = join(modules, "onnxruntime-node/bin/napi-v3");
  if (!existsSync(join(bin, process.platform, process.arch))) throw failure(undefined, `The voice has no version for ${process.platform} ${process.arch}. Lessons work silent.`);
  prune(bin, [process.platform]);
  prune(join(bin, process.platform), [process.arch]);
  prune(join(modules, "@huggingface/transformers/dist"), ["transformers.node.mjs", "transformers.node.cjs"]);
  // transformers.js imports sharp when it loads, and only calls it for images.
  mkdirSync(join(modules, "sharp"));
  writeFileSync(join(modules, "sharp/index.js"), 'module.exports = () => { throw new Error("Visualize installs the voice without image support."); };\n');
}

async function installNarrator() {
  const folder = narratorFolder(ROOT), lock = narratorLock(ROOT);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "package.json"), JSON.stringify({ private: true, ...lock.packages[""] }));
  writeFileSync(join(folder, "package-lock.json"), JSON.stringify(lock));
  await retrying(() => npm(folder, { voice: true }));
  slim(folder);
  writeFileSync(join(folder, "ready"), "");
  linkNarrator(ROOT);
  // Voices for older locks are of no more use. One that is being read on Windows stays until next time.
  const kind = basename(folder).replace(/\w+$/, "");
  for (const name of readdirSync(voiceHome())) if (name.startsWith(kind) && name !== basename(folder)) {
    try { rmSync(join(voiceHome(), name), { recursive: true, force: true }); } catch { /* in use */ }
  }
}

async function downloadModel() {
  const cache = modelFolder(ROOT), shared = join(voiceHome(), "model");
  mkdirSync(shared, { recursive: true });
  if (!existsSync(cache)) {
    if (lstatSync(cache, { throwIfNoEntry: false })) unlinkSync(cache);
    symlinkSync(shared, cache, "junction");
  }
  for (const file of missingModelFiles(ROOT)) {
    const path = join(cache, MODEL.name, file);
    mkdirSync(dirname(path), { recursive: true });
    await download(`https://huggingface.co/${MODEL.name}/resolve/${MODEL.commit}/${file}`, path, MODEL.files[file]);
  }
}

// A cut leaves its first part in <path>.part, and the next try or the next run asks for the rest.
// Nothing gets its real name before the whole file has the right hash.
async function download(url, path, [bytes, sha256]) {
  const part = path + ".part", size = () => statSync(part, { throwIfNoEntry: false })?.size ?? 0;
  const say = text => { if (bytes > 1e6) console.log("Voice model: " + text); }, of = done => `${Math.round(done / 1e6)} of ${Math.round(bytes / 1e6)} MB`;
  let best = size(), restarted = false;
  const startOver = () => { console.log(`The part of ${basename(path)} that was kept is of no use. Starting it again.`); rmSync(part, { force: true }); };

  // Returns whether it added to a part that was already here.
  async function rest() {
    // Without 64 kB in 30 seconds the line counts as dead. Node itself would wait five minutes.
    const line = new AbortController(), dead = setTimeout(() => line.abort(failure("ETIMEDOUT", "Nothing arrived.")), 30_000);
    const ask = from => fetch(url, { signal: line.signal, headers: { "accept-encoding": "identity", ...(from ? { range: `bytes=${from}-` } : {}) } });
    try {
      let have = size(), response = await ask(have);
      const [, from, total] = /^bytes (\d+)-\d+\/(\d+)$/.exec(response.headers.get("content-range")) ?? [];
      if (have && (response.status === 416 || response.status === 206 && (Number(from) !== have || Number(total) !== bytes))) {
        startOver();
        response = await ask(have = 0);
      }
      if (!response.ok) throw failure("E" + response.status, `${response.url.split("?")[0]} answered ${response.status}.`);
      if (response.status !== 206) have = 0; // The server sends the whole file, asked or not.
      const added = have > 0;
      if (added) say(`going on from ${of(have)}`);
      const out = await open(part, have ? "a" : "w"), body = response.body[Symbol.asyncIterator]();
      try {
        for (let quarter = Math.floor(have * 4 / bytes) + 1, fresh = 0; have <= bytes;) {
          // Whatever breaks here is the connection, under any name. Writing is outside, so a full disk still stops setup.
          const { done, value } = await body.next().catch(error => { throw Object.assign(failure(error.cause?.code ?? error.code ?? "CUT", error.message), { cut: true }); });
          if (done) break;
          await out.appendFile(value);
          have += value.length;
          if ((fresh += value.length) >= 65536) { fresh = 0; dead.refresh(); }
          if (have >= bytes * quarter / 4) { say(of(have)); quarter = Math.floor(have * 4 / bytes) + 1; }
        }
      } finally { await out.close(); }
      // Without a length, a body that was cut looks finished.
      if (have < bytes) throw Object.assign(failure("CUT", "The download ended early."), { cut: true });
      return added;
    } finally { clearTimeout(dead); line.abort(); }
  }

  async function whole() {
    if (size() > bytes) startOver();
    const pieces = size() < bytes ? await rest() : true;
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(part)) hash.update(chunk);
    if (hash.digest("hex") === sha256) return renameSync(part, path);
    // A file put together from pieces may hold a damaged one, so it gets one fresh start. A whole one is wrong.
    if (!pieces || restarted) throw failure("EINTEGRITY");
    restarted = true;
    best = 0;
    startOver();
    return whole();
  }

  // Only a new high mark counts as progress, one percent at a time, so this always ends.
  await retrying(whole, () => size() >= best + bytes / 100 && Boolean(best = size()))
    .catch(error => { if (!error.cut) rmSync(part, { force: true }); throw error; });
}

async function main(args) {
  if (args.some(arg => arg !== "--voice")) { console.error(USAGE); return 1; }
  const voice = args.includes("--voice");
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 24) { console.error(`Visualize needs Node.js 24 or newer. This is ${process.versions.node}. Get it from https://nodejs.org`); return 1; }
  const pnpm = existsSync(join(ROOT, "node_modules", ".pnpm"));
  if (pnpm && missing(ROOT, { voice }).length) { console.error("This copy uses pnpm. Run: pnpm install --frozen-lockfile"); return 1; }
  if (missing(ROOT).length) {
    console.log("Installing what Visualize needs. This happens once.");
    await retrying(() => npm(ROOT));
    if (missing(ROOT).length) throw new Error("Setup did not finish. These are still missing: " + missing(ROOT).join(", "));
  }
  if (!pnpm) linkNarrator(ROOT);
  if (voice && !voiceReady(ROOT)) {
    console.log(`Installing the voice. This happens once: ${VOICE_SIZE}, in ${voiceHome()}`);
    if (missing(ROOT, { voice }).length) await installNarrator();
    await downloadModel();
    await loadKokoro(ROOT).catch(error => { throw new Error(`The voice is installed but does not start on this computer. Lessons work silent. ${error.message}`); });
  }
  console.log(voiceReady(ROOT) ? "Visualize is ready, with a voice." : "Visualize is ready. There is no voice yet, and lessons work silent.\n" +
    `A voice is a one-time download: ${VOICE_SIZE}. Tell the user before you start a lesson that should speak.\nTo add it now or later: node scripts/setup.mjs --voice`);
  return 0;
}

if (isMain(import.meta.url)) main(process.argv.slice(2)).then(code => { process.exitCode = code; }, error => { console.error(error.message); process.exitCode = 1; });
