import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { missing, npmArguments } from "./setup.mjs";

const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));
const read = name => readFileSync(join(ROOT, name), "utf8");

test("setup never runs a package's install script, and leaves the narrator out unless asked", () => {
  for (const voice of [false, true]) assert.ok(npmArguments({ voice }).includes("--ignore-scripts"));
  assert.ok(npmArguments().includes("--omit=dev"));
  assert.ok(!npmArguments({ voice: true }).includes("--omit=dev"));
});

test("setup finds what is missing or at another version", t => {
  const dir = mkdtempSync(join(tmpdir(), "visualize-setup-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "package-lock.json"), JSON.stringify({ packages: { "": { dependencies: { a: "1.0.0", b: "^1.0.0" } },
    "node_modules/a": { version: "1.0.0" }, "node_modules/b": { version: "1.2.0" }, "node_modules/kokoro-js": { version: "1.2.1" } } }));
  const put = (name, version) => { mkdirSync(join(dir, "node_modules", name), { recursive: true }); writeFileSync(join(dir, "node_modules", name, "package.json"), JSON.stringify({ version })); };
  assert.deepEqual(missing(dir), ["a", "b"]);
  put("a", "1.0.0"); put("b", "1.1.0");
  assert.deepEqual(missing(dir), ["b"]);
  put("b", "1.2.0");
  assert.deepEqual(missing(dir), []);
  assert.deepEqual(missing(dir, { voice: true }), ["kokoro-js"]);
});

test("the npm lock matches package.json and the pnpm lock, and every package has a hash from the npm registry", () => {
  const pkg = JSON.parse(read("package.json")), { packages } = JSON.parse(read("package-lock.json")), pnpm = read("pnpm-lock.yaml").replaceAll("\r\n", "\n");
  assert.deepEqual(packages[""].dependencies, pkg.dependencies);
  assert.deepEqual(packages[""].devDependencies, pkg.devDependencies);
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
    const { version } = packages["node_modules/" + name];
    const key = name.startsWith("@") ? `'${name}'` : name;
    const locked = pnpm.split(/^packages:/m)[0].split(`\n      ${key}:\n`)[1]?.match(/version: ([^\s(]+)/)?.[1];
    assert.equal(version, locked, name + " differs between package-lock.json and pnpm-lock.yaml");
  }
  for (const [path, entry] of Object.entries(packages)) if (path) {
    assert.match(entry.integrity ?? "", /^sha512-/, path);
    assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//, path);
  }
});

// A small skill with a pretend npm in front of the real one. `plan` is what each call of npm does, in order:
// a code fails with it, anything else installs. The pretend npm answers as npm 11 does with --json.
function skill(t, plan, { npm = true, fetch } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "visualize setup ")), root = join(dir, "skill"), bin = join(dir, "bin"), cache = join(dir, "cache", "visualize");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of ["scripts/setup.mjs", "scripts/lib"]) if (existsSync(join(ROOT, file))) cpSync(join(ROOT, file), join(root, file), { recursive: true });
  const packages = { "": { dependencies: { a: "1.0.0" } }, "node_modules/a": { version: "1.0.0" }, "node_modules/kokoro-js": { version: "1.2.1", dev: true } };
  writeFileSync(join(root, "package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages }));
  mkdirSync(bin);
  writeFileSync(join(dir, "plan.json"), JSON.stringify(plan));
  writeFileSync(join(dir, "calls"), "");
  if (npm) {
    writeFileSync(join(dir, "npm.mjs"), `
      import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
      const here = ${JSON.stringify(dir)}, args = process.argv.slice(2);
      if (args[0] !== "ci") process.exit(0);
      const step = JSON.parse(readFileSync(here + "/plan.json"))[readFileSync(here + "/calls", "utf8").length] ?? "ETOOMANY";
      appendFileSync(here + "/calls", "x");
      if (/^E/.test(step)) {
        console.error("npm error code " + step);
        if (args.includes("--json")) console.log(JSON.stringify({ error: { code: step, summary: "pretend " + step, detail: "" } }, null, 2));
        process.exit(1);
      }
      const put = (path, text = "") => { mkdirSync("node_modules/" + path.replace(/[^/]+$/, ""), { recursive: true }); writeFileSync("node_modules/" + path, text); };
      for (const [path, { version, dev }] of Object.entries(JSON.parse(readFileSync("package-lock.json")).packages)) if (path && !(dev && args.includes("--omit=dev"))) put(path.slice(13) + "/package.json", JSON.stringify({ version, type: "module" }));
      put("kokoro-js/dist/kokoro.js", "export const KokoroTTS = 1;");
      for (const file of ["transformers.node.mjs", "transformers.web.js", "ort.wasm"]) put("@huggingface/transformers/dist/" + file);
      for (const os of ["darwin", "linux", "win32"]) for (const cpu of ["arm64", "x64"]) put("onnxruntime-node/bin/napi-v3/" + os + "/" + cpu + "/binding.node");
      if (args.includes("--json")) console.log("{}");
    `);
    writeFileSync(join(bin, "npm.cmd"), `@"${process.execPath}" "${join(dir, "npm.mjs")}" %*\r\n`);
    writeFileSync(join(bin, "npm"), `#!/bin/sh\nexec "${process.execPath}" "${join(dir, "npm.mjs")}" "$@"\n`);
    chmodSync(join(bin, "npm"), 0o755);
  }
  const env = { ...process.env, PATH: npm ? bin + delimiter + process.env.PATH : bin, XDG_CACHE_HOME: dirname(cache) };
  for (const key of Object.keys(env)) if (key !== "PATH" && key.toUpperCase() === "PATH") delete env[key];
  if (fetch) {
    writeFileSync(join(dir, "fetch.mjs"), fetch);
    env.NODE_OPTIONS = "--import=" + pathToFileURL(join(dir, "fetch.mjs")).href;
  }
  return {
    root, cache, calls: () => readFileSync(join(dir, "calls"), "utf8").length,
    run: (script, ...args) => new Promise(done => execFile(process.execPath, [join(root, "scripts", script), ...args], { env, encoding: "utf8" }, (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr }))),
  };
}

// The real model is 92 MB. Setup looks at sizes, so files of the right length stand in for it.
function putModel(cache, MODEL) {
  for (const [file, [bytes]] of Object.entries(MODEL.files)) {
    const path = join(cache, "model", MODEL.name, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "");
    truncateSync(path, bytes);
  }
}

describe("setup when a download fails", { concurrency: true }, () => {
  test("tries a lost connection again, says so each time, and finishes", async t => {
    const s = skill(t, ["ETIMEDOUT", "EIDLETIMEOUT", "ok"]), { code, stdout, stderr } = await s.run("setup.mjs");
    assert.equal(code, 0, stderr);
    assert.equal(s.calls(), 3);
    assert.match(stdout, /Visualize is ready/);
    assert.equal(stderr.match(/Trying again in \d+ seconds/g)?.length, 2);
    assert.match(stderr, /npm error code ETIMEDOUT/, "npm's own messages stay in view");
  });

  test("gives up after a few tries and says what to do", async t => {
    const s = skill(t, Array(9).fill("ETIMEDOUT")), { code, stdout, stderr } = await s.run("setup.mjs");
    assert.equal(code, 1);
    assert.equal(s.calls(), 4);
    assert.match(stderr, /the connection failed 4 times \(ETIMEDOUT\)\. Check it, then run this again/);
    assert.doesNotMatch(stdout, /is ready/);
  });

  test("never tries again when a hash does not match", async t => {
    const s = skill(t, ["EINTEGRITY", "ok"]), { code, stderr } = await s.run("setup.mjs");
    assert.equal(code, 1);
    assert.equal(s.calls(), 1);
    assert.match(stderr, /EINTEGRITY\).*does not match its recorded hash/);
    assert.doesNotMatch(stderr, /Trying again/);
  });

  test("stops at the first failure that trying again cannot fix, and names it", async t => {
    for (const [code, reason] of [["EUSAGE", /do not match\. Install the skill again/], ["ENOSPC", /disk is full/], ["EACCES", /no permission/], ["E404", /pretend E404/]]) {
      const s = skill(t, [code, "ok"]), { stderr } = await s.run("setup.mjs");
      assert.equal(s.calls(), 1, code);
      assert.match(stderr, reason);
    }
  });

  test("says when npm is missing", async t => {
    const { code, stderr } = await skill(t, [], { npm: false }).run("setup.mjs");
    assert.equal(code, 1);
    assert.match(stderr, /npm was not found\. It comes with Node\.js/);
    assert.doesNotMatch(stderr, /Trying again|connection/);
  });
});

describe("the voice", { concurrency: true }, () => {
  test("is announced with its size before anything is recorded, and before anything large is fetched", async t => {
    const s = skill(t, ["ok"]), first = await s.run("setup.mjs");
    assert.equal(first.code, 0, first.stderr);
    assert.match(first.stdout, /no voice yet, and lessons work silent[^]*one-time download: about \d+ MB to download, about \d+ MB on disk/);
    const { loadKokoro } = await import(pathToFileURL(join(s.root, "scripts/lib/narrator.mjs")).href);
    await assert.rejects(loadKokoro(), /one-time download \(about \d+ MB to download, about \d+ MB on disk\)[^]*setup\.mjs --voice[^]*without a voice and add one later/);
    assert.equal(s.calls(), 1);
  });

  test("lives outside the skill, keeps only this computer's files and is back after an update without a download", async t => {
    const s = skill(t, ["ok", "ok", "ok"], { fetch: 'globalThis.fetch = () => { throw new Error("nothing should be fetched"); };' });
    const { MODEL } = await import("./lib/narrator.mjs");
    putModel(s.cache, MODEL);
    mkdirSync(join(s.cache, `voice-${process.platform}-${process.arch}-0123456789ab`));
    const added = await s.run("setup.mjs", "--voice");
    assert.equal(added.code, 0, added.stderr);
    assert.match(added.stdout, /happens once: about \d+ MB to download[^]*ready, with a voice/);
    assert.equal(s.calls(), 2);
    const voices = readdirSync(s.cache).filter(name => name.startsWith("voice-"));
    assert.equal(voices.length, 1, "the voice for older versions is gone");
    const modules = join(s.cache, voices[0], "node_modules"), bin = join(modules, "onnxruntime-node/bin/napi-v3");
    assert.deepEqual(readdirSync(bin), [process.platform]);
    assert.deepEqual(readdirSync(join(bin, process.platform)), [process.arch]);
    assert.deepEqual(readdirSync(join(modules, "@huggingface/transformers/dist")), ["transformers.node.mjs"]);

    rmSync(join(s.root, "node_modules"), { recursive: true });
    assert.ok(existsSync(join(modules, "kokoro-js/dist/kokoro.js")), "removing the skill's packages leaves the voice alone");
    const updated = await s.run("setup.mjs");
    assert.match(updated.stdout, /ready, with a voice/);
    assert.equal(s.calls(), 3, "only the skill's own packages were installed again");
    assert.match((await s.run("setup.mjs", "--voice")).stdout, /^Visualize is ready, with a voice\.\s*$/);
    assert.equal(s.calls(), 3);
  });

  test("a model that does not match its hash is refused, after a lost connection was tried again", async t => {
    const s = skill(t, ["ok", "ok"], { fetch: `
      let n = 0;
      globalThis.fetch = async () => {
        if (n++ === 0) throw new TypeError("fetch failed", { cause: Object.assign(new Error("slow"), { code: "ETIMEDOUT" }) });
        return new Response("x".repeat(44)); // as long as config.json, the first file
      };` });
    const { code, stderr } = await s.run("setup.mjs", "--voice");
    assert.equal(code, 1);
    assert.equal(stderr.match(/Trying again/g)?.length, 1);
    assert.match(stderr, /EINTEGRITY/);
    const { MODEL } = await import("./lib/narrator.mjs");
    assert.deepEqual(readdirSync(join(s.cache, "model", MODEL.name)), []);
  });

  // A new name here means the voice would download something nobody has looked at. tar must stay out.
  test("installs only what speaking needs, at the skill's own locked versions and hashes", async () => {
    const { narratorLock } = await import("./lib/narrator.mjs");
    const { packages } = narratorLock(ROOT), locked = JSON.parse(read("package-lock.json")).packages;
    assert.deepEqual(Object.keys(packages).filter(Boolean).map(path => path.replace("node_modules/", "")).sort(),
      ["@huggingface/jinja", "@huggingface/transformers", "kokoro-js", "onnxruntime-common", "onnxruntime-node", "phonemizer"]);
    for (const [path, entry] of Object.entries(packages)) if (path) for (const key of ["version", "resolved", "integrity"]) assert.equal(entry[key], locked[path][key], path);
  });
});

// The model comes from a server here that misbehaves as told. `answers` holds one handler for each request,
// and later requests are served well. Waits are short. A line counts as dead after half a second.
const WHOLE = randomBytes(4_000_000), HALF = 2_000_000;

function serve(response, from, { to = WHOLE.length, range = `bytes ${from}-${WHOLE.length - 1}/${WHOLE.length}`, body = WHOLE, length = true, headers = {} } = {}) {
  response.writeHead(from ? 206 : 200, { ...(length ? { "content-length": body.length - from } : {}), ...(from ? { "content-range": range } : {}), ...headers });
  return new Promise(done => response.write(body.subarray(from, to), done));
}
const well = (request, response) => serve(response, Number(/\d+/.exec(request.headers.range ?? "0")[0])).then(() => response.end());
const pause = () => new Promise(done => setTimeout(done, 150));

async function model(t, answers, { kept, preload = "" } = {}) {
  const asked = [], server = createServer((request, response) => { asked.push(request.headers.range ?? "all"); (answers[asked.length - 1] ?? well)(request, response); });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const s = skill(t, ["ok", "ok"], { fetch: `${preload}
    const real = fetch;
    globalThis.fetch = async (url, options) => {
      const response = await real(String(url).replace("https://huggingface.co", "http://127.0.0.1:${server.address().port}"), options), code = response.headers.get("x-cut-as");
      return !code ? response : new Response((async function* () {
        try { yield* response.body; } catch { throw new TypeError("terminated", { cause: Object.assign(new Error(code), { code }) }); }
      })(), { status: response.status, headers: response.headers });
    };` });
  const edit = (file, from, to) => { const path = join(s.root, "scripts", file); writeFileSync(path, readFileSync(path, "utf8").replace(from, to)); };
  edit("setup.mjs", "[2, 5, 10]", "[0.05, 0.1, 0.2]");
  edit("setup.mjs", "30_000", "500");
  edit("lib/narrator.mjs", /("onnx\/model_quantized.onnx": )\[.*?\]/, `$1[${WHOLE.length}, "${createHash("sha256").update(WHOLE).digest("hex")}"]`);
  const { MODEL } = await import(pathToFileURL(join(s.root, "scripts/lib/narrator.mjs")).href), path = join(s.cache, "model", MODEL.name, "onnx/model_quantized.onnx");
  putModel(s.cache, MODEL);
  rmSync(path);
  if (kept) writeFileSync(path + ".part", kept);
  return {
    asked, path, part: path + ".part", run: () => s.run("setup.mjs", "--voice"),
    async finishes() {
      const result = await s.run("setup.mjs", "--voice");
      assert.equal(result.code, 0, result.stdout + result.stderr);
      assert.ok(readFileSync(path).equals(WHOLE), "the file is whole");
      assert.ok(!existsSync(path + ".part"));
      return result;
    },
  };
}

describe("the voice model on a bad line", { concurrency: 4, timeout: 60_000 }, () => {
  const cuts = {
    "closed before its length": async (_, response) => { await serve(response, 0, { to: HALF }); await pause(); response.socket.end(); },
    "reset": async (_, response) => { await serve(response, 0, { to: HALF }); await pause(); response.socket.resetAndDestroy(); },
    "closed in the middle of a chunk": async (_, response) => { await serve(response, 0, { to: HALF, length: false }); await pause(); response.socket.destroy(); },
    "ended cleanly without a length": async (_, response) => { await serve(response, 0, { to: HALF, length: false }); await pause(); response.end(); },
    "gone silent": (_, response) => serve(response, 0, { to: HALF }),
    // Node reports every cut over HTTP/2 this way, and the model's host speaks HTTP/2.
    "cut over HTTP/2": async (_, response) => { await serve(response, 0, { to: HALF, headers: { "x-cut-as": "UND_ERR_RES_CONTENT_LENGTH_MISMATCH" } }); await pause(); response.socket.destroy(); },
    "broken in a way nobody has listed": async (_, response) => { await serve(response, 0, { to: HALF, headers: { "x-cut-as": "ERR_NEW" } }); await pause(); response.socket.destroy(); },
  };
  for (const [name, cut] of Object.entries(cuts)) test(`goes on where a body was ${name}`, { timeout: 20_000 }, async t => {
    const m = await model(t, [cut]), { stdout, stderr } = await m.finishes();
    assert.deepEqual(m.asked, ["all", `bytes=${HALF}-`]);
    assert.equal(stderr.match(/Trying again/g)?.length, 1);
    assert.match(stdout, /going on from 2 of 4 MB/);
  });

  test("tries that bring something in do not use up the few there are", async t => {
    const step = 400_000, some = async (request, response) => {
      const from = Number(/\d+/.exec(request.headers.range ?? "0")[0]);
      await serve(response, from, { to: from + step });
      if (from + step >= WHOLE.length) return response.end();
      await pause();
      response.socket.end();
    };
    const m = await model(t, Array(20).fill(some));
    await m.finishes();
    assert.equal(m.asked.length, 10);
  });

  test("stops in the end, and the next run goes on from there", async t => {
    // This server never carries on, so after the first try nothing new arrives.
    const again = async (_, response) => { await serve(response, 0, { to: HALF }); await pause(); response.socket.end(); };
    const m = await model(t, Array(4).fill(again)), { code, stderr } = await m.run();
    assert.equal(code, 1);
    assert.match(stderr, /the connection failed 4 times/);
    assert.equal(m.asked.length, 4);
    assert.equal(readFileSync(m.part).length, HALF);
    await m.finishes();
    assert.equal(m.asked.at(-1), `bytes=${HALF}-`);
  });

  test("a line that only trickles counts as dead", { timeout: 20_000 }, async t => {
    const drip = (_, response) => { response.writeHead(200, { "content-length": WHOLE.length }); const timer = setInterval(() => response.write("x".repeat(100)), 100); response.on("close", () => clearInterval(timer)); };
    const m = await model(t, Array(9).fill(drip)), { code, stderr } = await m.run();
    assert.equal(code, 1);
    assert.match(stderr, /failed 4 times \(ETIMEDOUT\)/);
  });

  test("takes the whole file from a server that ignores the range", async t => {
    const m = await model(t, [(_, response) => serve(response, 0).then(() => response.end())], { kept: WHOLE.subarray(0, HALF) });
    await m.finishes();
    assert.deepEqual(m.asked, [`bytes=${HALF}-`]);
  });

  test("starts again when the server sends another range than the one asked for", async t => {
    for (const answer of [
      (_, response) => serve(response, HALF, { range: `bytes 5-${WHOLE.length - 1}/${WHOLE.length}` }).then(() => response.end()),
      (_, response) => serve(response, HALF, { range: `bytes ${HALF}-4999999/5000000` }).then(() => response.end()),
      (_, response) => { response.writeHead(416); response.end(); },
    ]) {
      const m = await model(t, [answer], { kept: WHOLE.subarray(0, HALF) }), { stdout } = await m.finishes();
      assert.deepEqual(m.asked, [`bytes=${HALF}-`, "all"]);
      assert.match(stdout, /of no use\. Starting it again/);
    }
  });

  test("throws away a kept part that is damaged or too long", async t => {
    for (const [kept, asked] of [[randomBytes(HALF), [`bytes=${HALF}-`, "all"]], [randomBytes(WHOLE.length), ["all"]], [Buffer.concat([WHOLE, WHOLE]), ["all"]]]) {
      const m = await model(t, [], { kept }), { stdout } = await m.finishes();
      assert.deepEqual(m.asked, asked);
      assert.match(stdout, /of no use\. Starting it again/);
    }
  });

  test("refuses a whole file with the wrong hash at once, and one in pieces after one fresh start", async t => {
    const body = randomBytes(WHOLE.length), wrong = (request, response) => serve(response, Number(/\d+/.exec(request.headers.range ?? "0")[0]), { body }).then(() => response.end());
    for (const [kept, asked] of [[undefined, ["all"]], [WHOLE.subarray(0, HALF), [`bytes=${HALF}-`, "all"]]]) {
      const m = await model(t, Array(9).fill(wrong), { kept }), { code, stderr } = await m.run();
      assert.equal(code, 1);
      assert.match(stderr, /EINTEGRITY/);
      assert.doesNotMatch(stderr, /Trying again/);
      assert.deepEqual(m.asked, asked);
      assert.ok(!existsSync(m.path) && !existsSync(m.part));
    }
  });

  test("a full disk stops it at once", async t => {
    const m = await model(t, [], { preload: `
      import fs from "node:fs/promises";
      import { syncBuiltinESMExports } from "node:module";
      const open = fs.open;
      fs.open = async (...args) => Object.assign(await open(...args), { appendFile: async () => { throw Object.assign(new Error("write"), { code: "ENOSPC" }); } });
      syncBuiltinESMExports();` }), { code, stderr } = await m.run();
    assert.equal(code, 1);
    assert.match(stderr, /Setup stopped \(ENOSPC\)\. The disk is full/);
    assert.equal(m.asked.length, 1);
    assert.ok(!existsSync(m.part));
  });
});
