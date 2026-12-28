import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { activeIntervals, receipt, usageEvents } from "./studio-usage.mjs";

const entry = (ms, type, info = null) => JSON.stringify({
  timestamp: new Date(ms).toISOString(), type: "event_msg", payload: { type, info },
});
const gap = (a, b) => [entry(a, "task_complete"), entry(b, "task_started")].join("\n");

test("measure only confirmed gaps, even across explicit pause and resume intervals", () => {
  const trace = [gap(10, 32), "partial line", gap(50, 60), entry(88, "task_complete")].join("\n");
  const timer = [[5, 20], [25, 27], [30, 80], [85, 90]];
  assert.deepEqual(activeIntervals(timer, trace), [[5, 10], [32, 50], [60, 80], [85, 90]]);
  assert.deepEqual(activeIntervals(timer, ""), timer);
  assert.deepEqual(activeIntervals(timer, entry(82, "task_started")), timer);
  assert.deepEqual(activeIntervals(timer, gap(20, 25)), timer);
  assert.deepEqual(activeIntervals(timer, JSON.stringify({ type: "message", payload: { type: "task_complete" } })), timer);
  assert.deepEqual(activeIntervals([[1, 90]], [entry(5, "turn_aborted"), entry(80, "task_started")].join("\n")),
    [[1, 5], [80, 90]]);
});

test("a real CLI receipt ignores inter-turn idle time and out-of-range usage", t => {
  const dir = mkdtempSync(join(tmpdir(), "studio-clock-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const id = "11111111-0000-4000-8000-222222222222";
  const home = join(dir, "sessions/2000/01/01");
  mkdirSync(home, { recursive: true });
  const run = command => execFileSync(process.execPath,
    [join(import.meta.dirname, "studio-usage.mjs"), command, dir],
    { env: { ...process.env, CODEX_THREAD_ID: id, CODEX_HOME: dir }, encoding: "utf8" });
  run("start");
  const clock = join(dir, ".studio-timer.json");
  const event = ms => entry(ms, "token_count", {
    total_token_usage: { total_tokens: ms },
    last_token_usage: { input_tokens: 6, cached_input_tokens: 2, output_tokens: 3, total_tokens: 9 },
  });
  writeFileSync(clock, JSON.stringify({ ...JSON.parse(readFileSync(clock)), start: null, intervals: [[100, 950]] }));
  writeFileSync(join(home, "trial-" + id + ".jsonl"), [
    event(101), entry(150, "task_complete"), event(300), entry(910, "task_started"), event(922),
  ].join("\n"));
  const preview = JSON.parse(run("status"));
  assert.equal(preview.durationMs, 90);
  assert.equal(preview.totalTokens, 18);
  assert.equal(preview.intervals.length, 2);
  assert.deepEqual(JSON.parse(run("finish")), preview);
});

test("an inherited aborted turn does not hide a completed worker or count as development", async () => {
  const { workerRanges } = await import("./studio-usage.mjs");
  const trace = [entry(9,"task_complete"),entry(10,"task_started"), entry(10,"task_complete"),
    entry(10,"task_started"),entry(11,"turn_aborted"),entry(20,"task_started"),entry(60,"task_complete")];
  assert.deepEqual(workerRanges(trace, 5, 65), [[20,60]]);
  assert.throws(() => workerRanges(trace.slice(0,-1), 5,65));
  assert.throws(() => workerRanges(trace, 5,59));
  assert.throws(() => workerRanges([...trace,entry(61,"task_started"),entry(62,"turn_aborted")],5,65));
});

// A folder with a finished 1 second timer, run with only the given host variables.
function lesson(t, host = {}) {
  const dir = mkdtempSync(join(tmpdir(), "studio-host-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { CODEX_THREAD_ID, CLAUDE_CODE_SESSION_ID, ...env } = process.env;
  const run = (cmd, ...args) => spawnSync(process.execPath, [join(import.meta.dirname, "studio-usage.mjs"), cmd, dir, ...args],
    { env: { ...env, CODEX_HOME: dir, CLAUDE_CONFIG_DIR: dir, ...host }, encoding: "utf8" });
  const clock = join(dir, ".studio-timer.json");
  assert.equal(run("start").status, 0);
  writeFileSync(clock, JSON.stringify({ ...JSON.parse(readFileSync(clock)), start: null, intervals: [[1000, 2000]] }));
  return { dir, run };
}

test("a host without a readable log says so in words, and --events still supplies the numbers", t => {
  const { dir, run } = lesson(t);
  const blank = JSON.parse(run("status").stdout);
  assert.equal(blank.durationMs, 1000);
  assert.match(blank.notes.join(" "), /This host does not record usage where this skill can read it/);
  assert.match(blank.scope, /Model, tokens and cost are unknown/);
  assert.equal(blank.pricing, null);
  writeFileSync(join(dir, "events.json"), JSON.stringify([{ at: 1500, model: "claude-sonnet-5-6", input: 1000, cached: 0, output: 100, total: 1100 }]));
  const given = JSON.parse(run("finish", "--events", join(dir, "events.json")).stdout);
  assert.equal(given.estimatedUsd, 0.003);
  assert.equal(given.notes, undefined);
  assert.match(given.pricing, /platform\.claude\.com/);
  const lost = lesson(t, { CLAUDE_CODE_SESSION_ID: "55555555-0000-4000-8000-666666666666" });
  assert.match(lost.run("status").stdout, /Claude Code log for this session was not found/);
});

test("a finished timer can continue after a rebuild, in the same session only", t => {
  const id = "11111111-0000-4000-8000-222222222222";
  const { dir, run } = lesson(t, { CODEX_THREAD_ID: id });
  const first = JSON.parse(run("finish").stdout);
  assert.match(run("status").stderr, /This timer has finished/);
  const second = JSON.parse(run("finish").stdout);
  assert.deepEqual(second.intervals[0], first.intervals[0]);
  assert.equal(second.intervals[1][0], first.endedAt);
  assert.equal(readdirSync(dir).filter(name => /^usage-[a-f0-9]{16}\.json$/.test(name)).length, 1);
  assert.equal(run("resume").status, 0);
  const third = JSON.parse(run("finish").stdout);
  assert.equal(third.intervals.length, 3);
  assert.ok(Date.parse(third.intervals[2][0]) >= Date.parse(third.intervals[1][1]));

  const done = join(dir, ".studio-timer-done.json");
  writeFileSync(done, JSON.stringify({ ...JSON.parse(readFileSync(done)), session: "another" }));
  assert.match(run("finish").stderr, /came from another session/);
  assert.equal(run("start").status, 0);
  assert.ok(!existsSync(done));
});

test("Codex numbers are unchanged, and a faster paid speed is mentioned but not priced", () => {
  const at = ms => new Date(ms).toISOString();
  const use = (ms, total) => JSON.stringify({ type: "event_msg", timestamp: at(ms), payload: { type: "token_count", info: {
    last_token_usage: { input_tokens: 90_000, cached_input_tokens: 80_000, cache_write_input_tokens: 0, output_tokens: 500, total_tokens: 90_500 },
    total_token_usage: { total_tokens: total } } } });
  const speed = service_tier => JSON.stringify({ type: "event_msg", timestamp: at(1), payload: { type: "thread_settings_applied", thread_settings: { service_tier } } });
  const log = [JSON.stringify({ type: "turn_context", payload: { model: "gpt-6.3-astra" } }), speed("default"), use(10, 1), use(11, 1), use(12, 2)];
  const plain = receipt([[0, 100]], usageEvents(log.join("\n")));
  assert.deepEqual(plain.models, [{ model: "gpt-6.3-astra", requests: 2, input: 180_000, cached: 160_000, output: 1000, total: 181_000,
    writes: 0, ratesPerMillion: { input: 8, cached: 0.4, output: 40 }, estimatedUsd: 0.264 }]);
  assert.equal(plain.pricing, "https://developers.openai.com/api/docs/pricing");
  assert.equal(plain.notes, undefined);
  const fast = receipt([[0, 100]], usageEvents([...log, speed("priority"), use(20, 3)].join("\n")));
  assert.equal(fast.estimatedUsd, 0.396);
  assert.match(fast.notes.join(" "), /^1 call ran while Codex was set to a faster paid speed/);
});
