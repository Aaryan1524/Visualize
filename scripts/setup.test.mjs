import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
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
function skill(t, plan, { npm = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "visualize setup ")), root = join(dir, "skill"), bin = join(dir, "bin");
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
      if (args.includes("--json")) console.log("{}");
    `);
    writeFileSync(join(bin, "npm.cmd"), `@"${process.execPath}" "${join(dir, "npm.mjs")}" %*\r\n`);
    writeFileSync(join(bin, "npm"), `#!/bin/sh\nexec "${process.execPath}" "${join(dir, "npm.mjs")}" "$@"\n`);
    chmodSync(join(bin, "npm"), 0o755);
  }
  const env = { ...process.env, PATH: npm ? bin + delimiter + process.env.PATH : bin };
  for (const key of Object.keys(env)) if (key !== "PATH" && key.toUpperCase() === "PATH") delete env[key];
  return {
    calls: () => readFileSync(join(dir, "calls"), "utf8").length,
    run: (script, ...args) => new Promise(done => execFile(process.execPath, [join(root, "scripts", script), ...args], { env, encoding: "utf8" }, (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr }))),
  };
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
