#!/usr/bin/env node
// Get a fresh copy of the skill ready. Safe to run every time: it returns at once when nothing is missing.
// Installs the exact versions in package-lock.json, checks each one against its recorded hash, and runs
// none of the packages' own install scripts. A lost connection is tried again. Nothing else is.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { isMain } from "./lib/main.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const USAGE = "node scripts/setup.mjs [--voice]   --voice also installs the narrator (about 450 MB)";

/** The packages that are missing or not at the locked version. */
export function missing(root = ROOT, { voice = false } = {}) {
  const { packages } = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
  const names = [...Object.keys(packages[""].dependencies), ...(voice ? ["kokoro-js"] : [])];
  return names.filter(name => {
    try { return JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8")).version !== packages["node_modules/" + name].version; }
    catch { return true; }
  });
}

export function npmArguments({ voice = false } = {}) {
  return ["ci", "--ignore-scripts", "--no-audit", "--no-fund", "--json", ...(voice ? [] : ["--omit=dev"])];
}

// What npm, Node and the servers report when the connection is at fault.
const NETWORK = /^(E\w*TIMEOUT|ETIMEDOUT|ECONN\w+|ENOTFOUND|EAI_AGAIN|ENET\w+|EHOST\w+|EPIPE|ERR_STREAM_PREMATURE_CLOSE|UND_ERR_(SOCKET|\w+_TIMEOUT)|FETCH_ERROR|E408|E429|E5\d\d)$/;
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

async function retrying(attempt) {
  const waits = [2, 5, 10];
  for (let n = 0; ; n++) {
    try { return await attempt(); }
    catch (error) {
      const code = error.cause?.code ?? error.code;
      if (!isNetwork(code)) throw failure(code, `Setup stopped${code ? ` (${code})` : ""}. ${REASONS[code] ?? error.message}`);
      if (n === waits.length) throw failure(code, `Setup could not finish: the connection failed ${n + 1} times (${code}). Check it, then run this again. Finished downloads are kept.`);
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

async function main(args) {
  if (args.some(arg => arg !== "--voice")) { console.error(USAGE); return 1; }
  const voice = args.includes("--voice");
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 24) { console.error(`Visualize needs Node.js 24 or newer. This is ${process.versions.node}. Get it from https://nodejs.org`); return 1; }
  if (!missing(ROOT, { voice }).length) { console.log("Visualize is ready."); return 0; }
  if (existsSync(join(ROOT, "node_modules", ".pnpm"))) { console.error("This copy uses pnpm. Run: pnpm install --frozen-lockfile"); return 1; }
  console.log(voice ? "Installing the narrator. This happens once." : "Installing what Visualize needs. This happens once.");
  await retrying(() => npm(ROOT, { voice }));
  if (missing(ROOT, { voice }).length) throw new Error("Setup did not finish. These are still missing: " + missing(ROOT, { voice }).join(", "));
  console.log("Visualize is ready.");
  return 0;
}

if (isMain(import.meta.url)) main(process.argv.slice(2)).then(code => { process.exitCode = code; }, error => { console.error(error.message); process.exitCode = 1; });
