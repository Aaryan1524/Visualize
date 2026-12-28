import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { createCatalog } from "../src/sdk/catalog.mjs";
import { routeTopicWithCatalog } from "../src/sdk/routing.mjs";
import { callTool } from "../src/mcp/tools.mjs";
import { readMedia } from "../src/sdk/media.mjs";
import { PLACES, describe, onDisk } from "./media-pack.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const read = path => readFileSync(join(ROOT, path), "utf8");
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const good = Buffer.alloc(300_000, "a recording "), PATH = "examples/bloom/voice.json", OTHER = "gallery/lessons/demo.html";

/** A small copy of the fetch script with its own media.json, and a server that answers as told. */
async function setup(t, answer, files = { [PATH]: good, [OTHER]: Buffer.from("demo") }) {
  const root = mkdtempSync(join(tmpdir(), "media test "));
  for (const file of ["scripts/media.mjs", "src/sdk/media.mjs", "package.json"]) cpSync(join(ROOT, file), join(root, file), { recursive: true });
  writeFileSync(join(root, "media.json"), JSON.stringify({ repo: "a/b", commit: "c0", files: Object.fromEntries(
    Object.entries(files).map(([path, bytes]) => [path, { size: bytes.length, sha256: sha256(bytes) }])) }));
  const asked = [], server = createServer((request, response) => {
    asked.push(request.url);
    (context.answer ?? ((path, reply) => reply.end(files[path])))(decodeURIComponent(request.url.slice(1)), response);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  t.after(() => { server.closeAllConnections(); server.close(); rmSync(root, { recursive: true, force: true }); });
  const context = { root, asked, answer, server, url: "http://127.0.0.1:" + server.address().port,
    run: (...args) => new Promise(done => {
      const child = spawn(process.execPath, [join(root, "scripts/media.mjs"), ...args], { cwd: tmpdir(), env: { ...process.env, VISUALIZE_MEDIA_URL: context.url } });
      let out = "", err = "";
      child.stdout.on("data", d => out += d); child.stderr.on("data", d => err += d);
      child.on("close", status => done({ status, out, err }));
    }),
    all: () => readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(root.length + 1).replaceAll("\\", "/")).sort() };
  return context;
}

test("fetches only what is named, and nothing again", async t => {
  const m = await setup(t);
  const first = await m.run(PATH);
  assert.equal(first.status, 0, first.err);
  assert.deepEqual(readFileSync(join(m.root, PATH)), good);
  assert.deepEqual(m.asked, ["/" + PATH]);
  assert.match((await m.run(PATH)).out, /Fetched 0\. Already here: 1/);
  assert.equal(m.asked.length, 1);
  assert.equal((await m.run("--check")).status, 1);
  assert.equal((await m.run("gallery")).status, 0);
  assert.equal((await m.run("--check")).status, 0);
  assert.equal(m.asked.length, 2);
});

// Each failure gives one plain message, leaves no file behind, and the same command works once the cause is gone.
const failures = {
  "no network": [/Could not reach 127\.0\.0\.1:1 for examples\/bloom\/voice\.json\. Nothing was saved for this file\. Check the connection/, null],
  "404": [/not on the server \(404\)/, (_, reply) => { reply.statusCode = 404; reply.end("404: Not Found"); }],
  "too many requests": [/refused .* \(429\)\..* Wait a few minutes/, (_, reply) => { reply.statusCode = 429; reply.end(); }],
  "a wrong hash": [/something other than the published/, (_, reply) => reply.end(Buffer.alloc(good.length, "x"))],
  "another page": [/something other than the published/, (_, reply) => reply.end("<html>Please sign in")],
  "too many bytes": [/something other than the published/, (_, reply) => reply.end(Buffer.concat([good, good]))],
  "cut off halfway": [/stopped after 0\.\d MB of 0\.3 MB/, (_, reply) => {
    reply.setHeader("content-length", good.length);
    reply.write(good.subarray(0, 150_000), () => setTimeout(() => reply.destroy(), 100));
  }],
};
for (const [name, [message, answer]] of Object.entries(failures)) test("a fetch that fails with " + name + " is safe to run again", async t => {
  const m = await setup(t, answer), before = m.all(), { url } = m;
  if (!answer) m.url = "http://127.0.0.1:1";
  const failed = await m.run(PATH);
  assert.equal(failed.status, 1);
  assert.match(failed.err, message);
  assert.equal(failed.err.trim().split("\n").length, 1, failed.err);
  assert.match(failed.err, /Nothing was saved for this file\..* run the same command again\./i);
  assert.deepEqual(m.all(), before, "nothing is left behind");
  Object.assign(m, { answer: undefined, url });
  assert.equal((await m.run(PATH)).status, 0);
  assert.deepEqual(readFileSync(join(m.root, PATH)), good);
});

test("a file you made is kept unless you ask to replace it, and --check reports it", async t => {
  const m = await setup(t);
  mkdirSync(join(m.root, "examples/bloom"), { recursive: true });
  writeFileSync(join(m.root, PATH), "my recording");
  for (const args of [["--all"], [PATH], ["--check", PATH]]) {
    const kept = await m.run(...args);
    assert.equal(kept.status, 1);
    assert.match(kept.err, /Not the published copy: examples\/bloom\/voice\.json[^]*--replace/);
    assert.equal(readFileSync(join(m.root, PATH), "utf8"), "my recording");
  }
  assert.ok(existsSync(join(m.root, OTHER)), "the rest still arrives");
  assert.equal((await m.run(PATH, "--replace")).status, 0);
  assert.deepEqual(readFileSync(join(m.root, PATH)), good);
});

test("never writes outside the skill folder", async t => {
  const m = await setup(t, undefined, { "../out.json": good, "examples/../../out.json": good, [PATH]: good });
  assert.match((await m.run("--all")).err, /unsafe path/);
  assert.equal(m.asked.length, 0);
  const outside = mkdtempSync(join(tmpdir(), "outside-")), linked = await setup(t);
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  mkdirSync(join(linked.root, "examples"));
  symlinkSync(outside, join(linked.root, "examples/bloom"), "junction");
  for (const args of [["--all"], [PATH]]) assert.equal((await linked.run(...args)).status, 1);
  assert.deepEqual(readdirSync(outside), []);
  assert.match((await m.run("examples/nothing")).err, /not a published file or folder/);
  assert.match((await m.run()).err, /Name what to fetch/);
});

test("media.json describes every heavy file here, and git keeps them off main", () => {
  const { files, commit } = readMedia(), here = onDisk();
  assert.match(commit, /^[a-f0-9]{40}$/);
  assert.deepEqual(Object.keys(files).filter(path => !here.includes(path)), [], "Run node scripts/media.mjs --all first.");
  assert.deepEqual(here.filter(path => !files[path]), [], "Run scripts/media-pack.mjs to publish these.");
  for (const path of here) assert.deepEqual(files[path], describe(path), path + " changed. Run scripts/media-pack.mjs.");
  for (const place of PLACES) assert.ok(read(".gitignore").split("\n").includes("/" + place), place);
  const git = args => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });
  assert.equal(git(["ls-files", "--", ...Object.keys(files)]), "");
  const bytes = git(["ls-files", "-z"]).split("\0").filter(path => path && !path.startsWith("gallery/commons/") && existsSync(join(ROOT, path)))
    .reduce((sum, path) => sum + readFileSync(join(ROOT, path)).length, 0);
  assert.ok(bytes < 15e6, "An install is now " + (bytes / 1e6).toFixed(1) + " MB. Keep it under 15 MB.");
});

/** A fresh install: everything the lookup reads, without the lessons. */
function withoutLessons(t) {
  const root = mkdtempSync(join(tmpdir(), "no-lessons-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(join(ROOT, "gallery/catalog"), join(root, "gallery/catalog"), { recursive: true });
  cpSync(join(ROOT, "media.json"), join(root, "media.json"));
  return root;
}

test("lookup finds the same lessons before they are downloaded, and says how to fetch one", t => {
  const full = createCatalog(), bare = createCatalog({ root: withoutLessons(t) });
  const { lessons, skipped } = bare.list(), whole = full.list().lessons;
  assert.equal(skipped, 0);
  assert.deepEqual(lessons.map(({ download, ...lesson }) => lesson), whole);
  for (const lesson of lessons) assert.equal(lesson.download, "node scripts/media.mjs gallery/lessons/" + lesson.id + ".html");
  assert.ok(whole.every(lesson => !("download" in lesson)));

  const question = { prompt: "How does a rocket engine work?" }, route = routeTopicWithCatalog(bare, question);
  assert.deepEqual(route.existingMatches.map(({ download, ...match }) => match), routeTopicWithCatalog(full, question).existingMatches);
  assert.equal(route.action, "inspect");
  assert.match(route.reason, /not downloaded yet/);
  for (const name of ["get_lesson", "inspect_evidence", "open_lesson", "create_session"]) {
    const { isError, content: [{ text }] } = callTool(name, { lessonId: "raptor-engine" }, { catalog: bare });
    assert.ok(isError);
    assert.equal(text, "gallery/lessons/raptor-engine.html is not downloaded yet (4.0 MB). From the skill folder, run: node scripts/media.mjs gallery/lessons/raptor-engine.html");
  }
});

test("a digest alone never makes a lesson look reviewed", t => {
  const root = withoutLessons(t), { files } = readMedia();
  writeFileSync(join(root, "gallery/catalog/reviews/raptor-engine.json"), JSON.stringify({ htmlSha256: files["gallery/lessons/raptor-engine.html"].sha256 }));
  const { review } = createCatalog({ root }).list().lessons.find(lesson => lesson.id === "raptor-engine");
  assert.deepEqual([review.status, review.reviewed, review.authenticated], ["unchecked", false, false]);
});

test("the website is published only after every lesson is checked", () => {
  const pages = read(".github/workflows/gallery-pages.yml");
  const order = ["git archive FETCH_HEAD gallery", "media.mjs --check gallery", "build-site.mjs", "--check gallery\n          touch", "git fetch origin gh-pages", "rsync"].map(text => pages.lastIndexOf(text));
  assert.ok(order.every(at => at > 0), order.join());
  assert.ok(order[0] < order[2] && pages.indexOf("media.mjs --check gallery") < order[2]);
  assert.deepEqual(order.slice(2), order.slice(2).toSorted((a, b) => a - b));
  assert.match(pages, /- "media\.json"/);
  const ci = read(".github/workflows/ci.yml");
  assert.ok(ci.indexOf("media.mjs --check") < ci.indexOf("- run: ${{ matrix.run }}"));
});

test("an example without its recording builds a silent page and says how to fetch the voice", t => {
  const root = mkdtempSync(join(tmpdir(), "silent-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of ["src", "scripts", "domains", "trust", "package.json", "media.json", "examples/bloom", "examples/specs"]) {
    cpSync(join(ROOT, path), join(root, path), { recursive: true, filter: from => !/voice\.json$/.test(from) });
  }
  symlinkSync(join(ROOT, "node_modules"), join(root, "node_modules"), "junction");
  const build = (...args) => spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
  const page = build("examples/bloom/build.mjs", "--out", join(root, "bloom.html"));
  assert.equal(page.status, 0, page.stderr);
  assert.match(page.stderr, /This lesson is silent\. examples\/bloom\/voice\.json is not downloaded yet \(6\.1 MB\)\. From the skill folder, run: node scripts\/media\.mjs examples\/bloom\/voice\.json/);
  const spec = build("scripts/spec.mjs", "build", "examples/specs/sound.spec.json", "--strict-visual", "--out", "sound.html");
  assert.equal(spec.status, 0, spec.stderr);
  assert.match(spec.stderr, /This lesson is silent\. examples\/specs\/sound\.voice\.json is not downloaded yet/);
  assert.doesNotMatch(spec.stderr, /studio-voice/);
  const named = build("scripts/spec.mjs", "build", "examples/specs/sound.spec.json", "--voice", "examples/specs/sound.voice.json", "--out", "named.html");
  assert.equal(named.status, 1);
  assert.match(named.stderr, /not downloaded yet[^]*media\.mjs examples\/specs\/sound\.voice\.json/);
});
