// Every transcript here is invented. Nothing is copied from a real session.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { receipt } from "../studio-usage.mjs";
import { PRICES } from "./usage-prices.mjs";

const SESSION = "33333333-0000-4000-8000-444444444444";
const SCRIPT = join(import.meta.dirname, "../studio-usage.mjs");
const T = Date.parse("2026-01-02T03:00:00.000Z");
const when = second => new Date(T + second * 1000).toISOString();
const counts = (input, read, write5m, write1h, output, more) => ({ input_tokens: input, cache_read_input_tokens: read,
  cache_creation_input_tokens: write5m + write1h, output_tokens: output,
  cache_creation: { ephemeral_5m_input_tokens: write5m, ephemeral_1h_input_tokens: write1h }, ...more });

// One API response as Claude Code writes it: a line per content block, each with the same id and usage.
function reply(id, second, usage, { model = "claude-opus-5-6", stop = "tool_use", tools = [], lines = 1, ...more } = {}) {
  const blocks = [...Array(lines).fill({ type: "text", text: "words" }), ...tools.map(([tool, command]) =>
    ({ type: "tool_use", id: tool, name: "Bash", input: { command } }))];
  return blocks.map(block => JSON.stringify({ type: "assistant", timestamp: when(second), requestId: "req-" + id, ...more,
    message: { id, model, stop_reason: stop, content: [block], usage } }));
}
const prompt = second => JSON.stringify({ type: "user", timestamp: when(second), message: { role: "user", content: "words" } });

// The unanswered shell call that is running the command under test. It is outside every timer here.
const asking = (cmd, second = 9999, usage = counts(1, 0, 0, 0, 1), more) => reply("asking-" + cmd + second, second, usage,
  { tools: [["call-" + cmd + second, `node scripts/studio-usage.mjs ${cmd} lesson-under-test`]], ...more });

function session(t, { main = [], agents = {}, project = "-invented-project", known = true }) {
  const home = mkdtempSync(join(tmpdir(), "claude-usage-")), lesson = join(home, "lesson-under-test");
  t.after(() => rmSync(home, { recursive: true, force: true }));
  mkdirSync(lesson);
  const save = (path, lines) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, lines.join("\n") + "\n"); };
  const base = join(home, "projects", project, SESSION);
  save(base + ".jsonl", [...main, ...known ? ["start", "status", "finish"].map(cmd => asking(cmd)) : []].flat());
  for (const [id, { lines, ...meta }] of Object.entries(agents)) {
    save(join(base, "subagents", `agent-${id}.jsonl`), lines.flat());
    save(join(base, "subagents", `agent-${id}.meta.json`), [JSON.stringify(meta)]);
  }
  const { CODEX_THREAD_ID, ...env } = process.env;
  const options = { encoding: "utf8", env: { ...env, CLAUDE_CONFIG_DIR: home, CLAUDE_CODE_SESSION_ID: SESSION } };
  const run = (cmd, ...args) => spawnSync(process.execPath, [SCRIPT, cmd, lesson, ...args], options);
  // Run a command while the host is still writing: each [ms, path, lines] lands that long after the launch.
  const late = (cmd, ...writes) => new Promise((done, fail) => {
    const began = Date.now(), child = spawn(process.execPath, [SCRIPT, cmd, lesson], options);
    let out = "", err = "";
    child.stdout.on("data", data => { out += data; });
    child.stderr.on("data", data => { err += data; });
    child.on("error", fail);
    for (const [ms, path, lines] of writes) setTimeout(() => appendFileSync(path, lines.join("\n") + "\n"), ms);
    child.on("close", status => status ? fail(Error(err)) : done({ result: out && JSON.parse(out), ms: Date.now() - began }));
  });
  const clock = join(lesson, ".studio-timer.json");
  const timer = (from, to, more) => {
    const started = existsSync(clock) ? JSON.parse(readFileSync(clock)) : { agent: "main" };
    writeFileSync(clock, JSON.stringify({ session: createHash("sha256").update(SESSION).digest("hex"), ...started, start: null,
      intervals: [[T + from * 1000, T + to * 1000]], ...more }));
  };
  const read = (...args) => { const out = run(...args); assert.equal(out.status, 0, out.stderr); return JSON.parse(out.stdout); };
  return { home, lesson, base, clock, save, run, late, read, timer };
}

test("a response written on several lines counts once, at the official Claude prices", t => {
  const s = session(t, { main: [
    reply("before", 1, counts(9, 9, 9, 9, 9)),
    reply("one", 20, counts(100, 1000, 200, 300, 40), { lines: 3 }),
    reply("after", 90, counts(9, 9, 9, 9, 9)),
  ] });
  s.timer(10, 60);
  const result = s.read("finish");
  assert.equal(result.models.length, 1);
  const { ratesPerMillion, estimatedUsd, ...row } = result.models[0];
  assert.deepEqual(row, { model: "claude-opus-5-6", requests: 1, input: 1600, cached: 1000, output: 40, total: 1640,
    writes: 500, writes5m: 200, writes1h: 300 });
  // By hand: 100 x $4 + 1000 x $0.20 + 200 x $5 + 300 x $8 + 40 x $20, per million.
  assert.equal(result.estimatedUsd, 0.0048);
  assert.equal(result.totalTokens, 1640);
  assert.match(result.pricing, /^https:\/\/platform\.claude\.com\//);
  assert.match(result.scope, /not a bill/);
  assert.match(result.scope, /subscription/);
  assert.deepEqual(JSON.parse(readFileSync(join(s.lesson, "usage.json"))), result);
});

test("usage.iterations is the source: zeroed totals are repaired and an advisor is priced as its own model", t => {
  const step = (...n) => ({ type: "message", ...counts(...n) });
  const s = session(t, { main: [
    reply("zeroed", 20, counts(0, 0, 0, 0, 0, { iterations: [step(2, 1000, 0, 50, 10)] })),
    reply("advised", 30, counts(3, 300, 0, 0, 12, { iterations: [step(1, 100, 0, 0, 5),
      { ...step(500, 0, 0, 0, 70), type: "advisor_message", model: "claude-opus-5-5" }, step(2, 200, 0, 0, 7)] }),
    { model: "claude-sonnet-5-5" }),
    reply("notice", 40, counts(0, 0, 0, 0, 0), { model: "<synthetic>" }),
  ] });
  s.timer(10, 60);
  const rows = s.read("status").models.map(m => [m.model, m.requests, m.input, m.cached, m.output, m.writes]);
  assert.deepEqual(rows, [["claude-opus-5-6", 1, 1052, 1000, 10, 50], ["claude-sonnet-5-5", 1, 303, 300, 12, 0],
    ["claude-opus-5-5", 1, 500, 0, 70, 0]]);
});

test("text holding a Unicode line separator does not hide a response", t => {
  const s = session(t, { main: [reply("one", 20, counts(1, 0, 0, 0, 1)).map(line => line.replace("words", "wo\u2028rds"))] });
  s.timer(10, 60);
  assert.equal(s.read("status").totalTokens, 2);
});

test("subagents started during the run count once, and earlier or copied work does not count again", t => {
  const one = counts(10, 0, 0, 0, 1);
  const s = session(t, {
    main: [reply("m0", 1, one, { tools: [["spawn-old", "x"]] }), reply("m1", 20, one, { tools: [["spawn-new", "x"], ["spawn-fork", "x"]] }),
      reply("m2", 50, one)],
    agents: {
      old: { toolUseId: "spawn-old", lines: [reply("o1", 25, one)] },
      new: { toolUseId: "spawn-new", lines: [reply("n1", 25, one, { tools: [["spawn-deep", "x"]] }), reply("n2", 30, one)] },
      deep: { toolUseId: "spawn-deep", parentAgentId: "new", lines: [reply("d1", 28, one)] },
      fork: { toolUseId: "spawn-fork", isFork: true, lines: [reply("m1", 20, one), reply("f1", 26, one)] },
    } });
  s.timer(10, 60);
  const all = s.read("status");
  assert.equal(all.models[0].requests, 6); // m1 m2 n1 n2 d1 f1
  assert.equal(all.builder.models[0].requests, 2);
  assert.deepEqual(all.workers.map(w => w.name), ["subagent 1", "subagent 2", "subagent 3"]);
  assert.deepEqual(all.workers.map(w => w.models[0].requests).sort(), [1, 1, 2]);
  assert.equal(all.durationMs, 50_000);
  const named = s.read("status", "--worker", "old");
  assert.equal(named.models[0].requests, 3); // m1 m2 o1
  assert.match(named.notes.join(" "), /2 other subagents started during this run and not counted/);
  assert.match(s.run("status", "--worker", "../../elsewhere").stderr, /^Expected a subagent of this session\n$/);
});

test("a subagent that runs the timer is billed for its own work, not for the main conversation", t => {
  const one = counts(10, 0, 0, 0, 1);
  const command = "node scripts/studio-usage.mjs status lesson-under-test";
  const s = session(t, { known: false,
    main: [reply("m1", 5, one, { tools: [["spawn-a", "x"], ["spawn-b", "x"]] }), reply("m2", 20, one)],
    agents: { a: { toolUseId: "spawn-a", lines: [reply("a1", 20, one), reply("a2", 40, one, { tools: [["call", command]] })] },
      b: { toolUseId: "spawn-b", lines: [reply("b1", 20, one), reply("b2", 41, one, { tools: [["other", command.replace("under-test", "of-someone-else")]] })] } } });
  s.timer(10, 60, { agent: "a" });
  assert.equal(s.read("status").models[0].requests, 2);
  // The main conversation started the timer and this subagent finishes it: both count, once each.
  s.timer(1, 60, { agent: "main" });
  assert.equal(s.read("status").models[0].requests, 6);
});

test("waiting for the next prompt is not active time, and the last reply of a turn still counts", t => {
  const one = counts(10, 0, 0, 0, 1);
  const s = session(t, { main: [reply("a", 20, one, { stop: "end_turn", lines: 2 }), prompt(21), prompt(500), reply("b", 510, one)] });
  s.timer(10, 520);
  const result = s.read("status");
  assert.equal(result.models[0].requests, 2);
  assert.equal(result.durationMs, 10_001 + 20_000);
});

test("lines copied into a second folder for the same session count once", t => {
  const one = reply("a", 20, counts(10, 0, 0, 0, 1));
  const s = session(t, { main: [one] });
  s.save(join(s.home, "projects/-invented-worktree", SESSION + ".jsonl"), [...one, ...reply("b", 30, counts(10, 0, 0, 0, 1))]);
  s.timer(10, 60);
  assert.equal(s.read("status").models[0].requests, 2);
});

// Claude Code writes its transcript in batches, so the reply that runs a command can land after the command starts.
test("the reply that runs finish counts even when its line is written late", async t => {
  const s = session(t, { known: false, main: [prompt(1)] });
  s.timer(10, 60);
  const log = s.base + ".jsonl";
  const { result } = await s.late("finish",
    [500, log, asking("finish", 20, counts(10, 0, 0, 0, 1), { stop: null })], // not final yet
    [900, log, asking("finish", 20, counts(10, 0, 0, 0, 7))]);
  assert.equal(result.models[0].requests, 1);
  assert.equal(result.models[0].output, 7);
  assert.equal(result.notes.length, 1);
});

test("a subagent is recognized at start and finish even when its lines are written late", async t => {
  const one = counts(10, 0, 0, 0, 1);
  const s = session(t, { known: false, main: [reply("m1", 5, one, { tools: [["spawn-a", "x"]] }), reply("m2", 20, one), reply("m3", 30, one)],
    agents: { a: { toolUseId: "spawn-a", lines: [prompt(6)] } } });
  const log = join(s.base, "subagents", "agent-a.jsonl");
  await s.late("start", [600, log, asking("start", 9)]);
  assert.equal(JSON.parse(readFileSync(s.clock)).agent, "a");
  s.timer(10, 60);
  const { result } = await s.late("finish", [600, log, asking("finish", 40, one)]);
  assert.equal(result.models[0].requests, 1);
  assert.equal(result.totalTokens, 11);
});

test("a second finish waits for its own reply, not for the late result of the first", async t => {
  const s = session(t, { known: false, main: [asking("finish", 20, counts(10, 0, 0, 0, 1))] });
  s.timer(10, 60, { call: "call-finish20" });
  const { result } = await s.late("finish", [600, s.base + ".jsonl", asking("finish", 40, counts(10, 0, 0, 0, 1))]);
  assert.equal(result.models[0].requests, 2);
});

test("when the reply never lands, the receipt says what it could not confirm", async t => {
  const s = session(t, { known: false, main: [reply("m1", 5, counts(1, 0, 0, 0, 1))] });
  s.timer(10, 60, { agent: undefined });
  const { result, ms } = await s.late("status");
  assert.ok(ms > 2500 && ms < 6000, ms + " ms");
  assert.match(result.notes.join(" "), /latest reply may be missing\. The agent that ran it could not be confirmed, so this receipt covers the main conversation/);
  assert.equal(result.totalTokens, null);
  assert.match(result.scope, /^The log was read, but it shows no model calls/);
  assert.doesNotMatch(result.scope + result.notes, /does not record usage|was not found/);
});

test("a line that is already there is found without waiting", async t => {
  const s = session(t, { main: [reply("a", 20, counts(1, 0, 0, 0, 1))] });
  s.timer(10, 60);
  assert.ok((await s.late("status")).ms < 2000);
});

test("no secret, path or id from a transcript reaches the receipt or an error", t => {
  const secret = "sk-planted-SECRET-4242", path = "/Users/planted-person/private-folder";
  const more = { cwd: path, gitBranch: secret, sessionId: SESSION, slug: secret };
  const s = session(t, { project: "-Users-planted-person", main: [
    `{"type":"assistant","timestamp":"${when(15)}","message":{"content":"${secret} ${path}`, // cut off part way
    reply("one", 20, counts(10, 0, 0, 0, 1), { ...more, tools: [["spawn", `cat ${path}/${secret}`]] }),
    reply("two", 21, counts(10, 0, 0, 0, 1), { ...more, model: `${path}/${secret}` }),
  ], agents: { planted9agent: { toolUseId: "spawn", description: secret, agentType: secret, lines: [reply("sub", 25, counts(5, 0, 0, 0, 1), more)] } } });
  const clean = text => { for (const word of ["planted", "SECRET", "private-folder", SESSION, "req-"]) assert.ok(!text.includes(word), word); };
  s.timer(10, 60);
  const good = s.run("finish");
  assert.equal(good.status, 0, good.stderr);
  clean(good.stdout + good.stderr);
  clean(readFileSync(join(s.lesson, "usage.json"), "utf8"));
  assert.equal(JSON.parse(good.stdout).totalTokens, 28);
  assert.ok(JSON.parse(good.stdout).models.some(m => m.model === "unrecognized model"));

  s.timer(10, 60);
  s.save(join(s.lesson, "events.json"), [`${secret} ${path}`]);
  for (const args of [["--worker", "nobody"], ["--events", join(s.lesson, "events.json")]]) {
    const bad = s.run("finish", ...args);
    assert.equal(bad.status, 1);
    clean(bad.stdout + bad.stderr);
  }
  s.save(s.base + ".jsonl", reply("one", 20, { ...counts(10, 0, 0, 0, 1), output_tokens: secret }, more));
  const bad = s.run("finish");
  assert.equal(bad.status, 1);
  assert.equal(bad.stderr, "Inconsistent usage counters\n");
});

test("an unknown model keeps its tokens, never costs 0, and makes the total partial", () => {
  const call = { at: 5, input: 1000, cached: 0, output: 100, total: 1100 };
  const mixed = receipt([[0, 10]], [{ ...call, model: "claude-opus-5-6" }, { ...call, model: "claude-opus-9" }]);
  assert.equal(mixed.totalTokens, 2200);
  assert.equal(mixed.estimatedUsd, null);
  assert.equal(mixed.partialUsd, 0.006);
  assert.match(mixed.notes.join(" "), /Partial cost: 1 model has no known price/);
  assert.equal(mixed.models[1].estimatedUsd, null);
  assert.match(mixed.models[1].costUnknown, /No official price/);
  const unknown = receipt([[0, 10]], [{ ...call, model: "claude-opus-9" }]);
  assert.equal(unknown.totalTokens, 1100);
  assert.equal(unknown.estimatedUsd, null);
  assert.equal(unknown.pricing, null);
  assert.ok(!("partialUsd" in unknown));
  assert.equal(receipt([[0, 10]], [{ ...call, model: "constructor" }]).estimatedUsd, null);
});

test("long prompts, fast mode, US-only inference and dated model names use their own official price", () => {
  const cost = (more, input = 1e6) => {
    const { models: [m] } = receipt([[0, 10]], [{ at: 5, input, cached: 0, output: 0, total: input, ...more }]);
    return [m.estimatedUsd, m.tier];
  };
  assert.deepEqual(cost({ model: "claude-haiku-5-5" }, 100_000), [0.01, undefined]);
  assert.deepEqual(cost({ model: "claude-haiku-5-5" }), [0.5, "prompt over 100,000 tokens"]);
  assert.deepEqual(cost({ model: "gpt-6.3-astra" }, 272_000), [2.176, undefined]);
  assert.deepEqual(cost({ model: "gpt-6.3-astra" }), [16, "prompt over 272,000 tokens"]);
  assert.deepEqual(cost({ model: "claude-opus-5-5", speed: "fast" }), [8, "fast mode"]);
  assert.deepEqual(cost({ model: "claude-opus-5-6", region: "us" }), [4.4, "US-only inference"]);
  assert.deepEqual(cost({ model: "claude-opus-4-8", speed: "fast" }), [null, "fast mode"]);
  assert.deepEqual(cost({ model: "claude-opus-5-6", service: "other" }), [null, "other service tier"]);
  assert.deepEqual(cost({ model: "claude-haiku-4-5-20251001" }), [1, undefined]);
  // Without the lifetime of a cache write there are two possible prices, so there is no answer.
  assert.deepEqual(cost({ model: "claude-opus-5-6", writes: 10 }), [null, undefined]);
  for (const [name, p] of Object.entries(PRICES)) assert.ok(p.cached < p.input && p.input < p.output, name);
});
