#!/usr/bin/env node
// Local per-deliverable accounting. Read usage metadata only from the current
// Codex thread or Claude Code session. The receipt never includes session IDs,
// prompts or local paths.
import { readFileSync, writeFileSync, existsSync, globSync, rmSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { createHash } from "node:crypto";
import { isMain } from "./lib/main.mjs";
import { claudeCaller, claudeRun } from "./lib/claude-usage.mjs";
import { withoutGaps } from "./lib/intervals.mjs";
import { PRICES, SOURCES, priceOf } from "./lib/usage-prices.mjs";

const host = () => process.env.CODEX_THREAD_ID ? "codex" : process.env.CLAUDE_CODE_SESSION_ID ? "claude" : null;
const digest = b => createHash("sha256").update(b).digest("hex");
const sessionKey = () => digest(process.env.CODEX_THREAD_ID || process.env.CLAUDE_CODE_SESSION_ID || "unavailable");
const now = () => Date.now();

function sessionFile(id=process.env.CODEX_THREAD_ID) {
  if (!/^[a-f0-9-]{36}$/i.test(id ?? "")) return null;
  const root = join(process.env.CODEX_HOME || join(homedir(),".codex"), "sessions");
  const path = globSync("*/*/*/*-" + id + ".jsonl",{cwd:root})[0];
  return path ? join(root,path) : null;
}

export function usageEvents(raw) {
  const events = [];
  let model, previous, fast = false;
  for (const line of raw.split("\n")) {
    if (!/"(?:token_count|turn_context|thread_settings_applied)"/.test(line)) continue;
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    const p = event.payload;
    if (event.type === "turn_context") model = p.model;
    if (p?.type === "thread_settings_applied") fast = ["priority","fast","ultrafast"].includes(p.thread_settings?.service_tier);
    if (event.type !== "event_msg" || p?.type !== "token_count" || !p.info?.last_token_usage) continue;
    const total = p.info.total_token_usage?.total_tokens;
    if (total != null && total === previous) continue;
    previous = total;
    const u = p.info.last_token_usage;
    events.push({at:Date.parse(event.timestamp), model:model ?? "unavailable", input:u.input_tokens,
      cached:u.cached_input_tokens, output:u.output_tokens, total:u.total_tokens, writes:u.cache_write_input_tokens ?? 0,
      ...(fast && {fastSetting:true})});
  }
  return events;
}

// Only remove a pause when the same session records both ends. A slow
// build with no token events can still be active development time.
export function activeIntervals(intervals, raw) {
  const gaps = [];
  let stopped;
  for (const line of raw.split("\n")) {
    if (!/"(?:task_started|task_complete|turn_aborted)"/.test(line)) continue;
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    if (event.type !== "event_msg") continue;
    const at = Date.parse(event.timestamp);
    if (!Number.isSafeInteger(at)) continue;
    const type = event.payload?.type;
    if (type === "task_complete" || type === "turn_aborted") stopped = at;
    if (type === "task_started") {
      if (stopped < at) gaps.push([stopped, at]);
      stopped = undefined;
    }
  }
  return activeOnly(intervals, gaps);
}

function activeOnly(intervals, gaps) {
  const active = withoutGaps(intervals, gaps);
  if (!active.length) throw Error("No active development interval in this timer.");
  return active;
}

const COUNTERS = ["input","cached","output","total","writes","writes5m","writes1h"];
const some = (n,one,many) => n === 1 ? "1 "+one : n+" "+many;

// Why a model has no cost, or null when it has one.
function unpriced(m) {
  if (!m.rates) return "No official price is recorded for this model"+(m.tier ? " with "+m.tier : "")+".";
  if (m.writes !== m.writes5m+m.writes1h) return "The log does not say how long the cache writes last, and the price depends on it.";
  const needed = ["input","cached","output",...(m.writes5m ? ["write5m"] : []),...(m.writes1h ? ["write1h"] : [])];
  return needed.every(k=>Number.isFinite(m.rates[k]) && m.rates[k]>=0) ? null : "A price for this model is missing.";
}

function scopeOf(rows,priced,logRead) {
  if (!rows.length) return logRead ? "The log was read, but it shows no model calls in the active time." : "Only the time was measured. Model, tokens and cost are unknown.";
  return "Recorded model calls in active intervals only."+(priced.length ? " The cost is an API-price equivalent, not a bill: it prices these tokens at the provider's public API rates. A subscription does not charge per token." : "")+" Tools and local speech are excluded.";
}

export function receipt(intervals, events, table=PRICES, {notes=[],logRead=false}={}) {
  let durationMs = 0, last = -1;
  for (const [from,to] of intervals) {
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < last || to < from) throw Error("Invalid or overlapping intervals");
    durationMs += to - from;
    last = to;
  }
  const models = new Map();
  let fast = 0;
  for (const event of events) {
    const e = {writes:0,writes5m:0,writes1h:0,...event};
    if (!intervals.some(([a,b]) => e.at >= a && e.at < b)) continue;
    if (!COUNTERS.every(k=>Number.isSafeInteger(e[k]) && e[k]>=0) || typeof e.model !== "string" ||
        e.cached + e.writes5m + e.writes1h > e.input || e.total !== e.input + e.output) throw Error("Inconsistent usage counters");
    const price = priceOf(e,table), key = e.model+"\n"+price.tier;
    const m = models.get(key) ?? {...price,model:e.model,requests:0,...Object.fromEntries(COUNTERS.map(k=>[k,0]))};
    m.requests += e.requests ?? 1;
    if (e.fastSetting) fast++;
    for (const k of COUNTERS) m[k] += e[k];
    models.set(key,m);
  }
  const rows = [...models.values()].map(m=>{
    const r = m.rates, why = unpriced(m);
    const usd = why ? null : ((m.input-m.cached-m.writes)*r.input + m.cached*r.cached +
      (m.writes5m && m.writes5m*r.write5m) + (m.writes1h && m.writes1h*r.write1h) + m.output*r.output)/1e6;
    return {model:m.model, ...(m.tier && {tier:m.tier}), requests:m.requests, input:m.input, cached:m.cached, output:m.output,
      total:m.total, writes:m.writes, ...(m.writes5m+m.writes1h && {writes5m:m.writes5m, writes1h:m.writes1h}),
      ratesPerMillion:why ? null : r, estimatedUsd:usd, ...(why && {costUnknown:why})};
  });
  const priced = rows.filter(r=>r.estimatedUsd !== null);
  const usd = +priced.reduce((n,m)=>n+m.estimatedUsd,0).toFixed(8);
  const known = rows.length && priced.length === rows.length;
  const sources = [...new Set([...models.values()].filter(m=>!unpriced(m)).map(m=>m.source))].map(name=>SOURCES[name]).filter(Boolean);
  const said = [...notes];
  if (priced.length && !known) said.push("Partial cost: "+some(rows.length-priced.length,"model has","models have")+" no known price. partialUsd covers the others only, so the full cost is higher.");
  if (fast) said.push(some(fast,"call","calls")+" ran while Codex was set to a faster paid speed. The log does not prove which speed was used, so the standard price is applied. The real API price may be higher.");
  return {startedAt:new Date(intervals[0][0]).toISOString(), endedAt:new Date(last).toISOString(), durationMs,
    intervals:intervals.map(([a,b])=>[new Date(a).toISOString(),new Date(b).toISOString()]),
    models:rows, totalTokens:rows.length ? rows.reduce((n,m)=>n+m.total,0) : null,
    estimatedUsd:known ? usd : null, ...(priced.length && !known && {partialUsd:usd}),
    scope:scopeOf(rows,priced,logRead), ...(said.length && {notes:said}),
    pricing:sources.map(s=>s.url).join(", ") || null, rateDate:sources.map(s=>s.read).join(", ") || null};
}

// A parallel worker contributes its own calls. Its elapsed time counts only
// where the worker was active outside the builder's active intervals.
export function combineRuns(intervals,events,workers,options) {
  const active = intervals.map(range=>[...range]);
  const inRun = (e,ranges) => ranges.some(([a,b])=>e.at>=a && e.at<b);
  const calls = events.filter(e=>inRun(e,intervals));
  const contributions = [];
  for (const {name,ranges,usage} of workers) {
    const child=receipt(ranges,usage);
    if (!child.totalTokens) throw Error("Missing token events for "+name);
    contributions.push({name,...child});
    active.push(...ranges.map(r=>[...r]));
    calls.push(...usage.filter(e=>inRun(e,ranges)));
  }
  const merged=[];
  for (const [a,b] of active.sort((x,y)=>x[0]-y[0])) {
    const last=merged.at(-1);
    if (last && last[1]>=a) last[1]=Math.max(last[1],b);
    else merged.push([a,b]);
  }
  return {...receipt(merged,calls,PRICES,options),builder:receipt(intervals,events),workers:contributions};
}

function readWorker(id,start,end) {
  const file=sessionFile(id);
  if (!file) throw Error("Worker metrics unavailable");
  const raw=readFileSync(file,"utf8");
  const lines=raw.split("\n");
  let meta;
  try { meta=JSON.parse(lines[0]).payload.source?.subagent?.thread_spawn; } catch {}
  if (!meta || !process.env.CODEX_THREAD_ID || meta.parent_thread_id!==process.env.CODEX_THREAD_ID)
    throw Error("Expected a direct worker of this session");
  return {name:meta.agent_path,ranges:workerRanges(lines,start,end),usage:usageEvents(raw)};
}

export function workerRanges(lines,start,end) {
  const times=[];
  for (const line of lines) {
    if (!/"(?:task_started|task_complete|turn_aborted)"/.test(line)) continue;
    try {
      const e=JSON.parse(line);
      if (e?.type==="event_msg" && ["task_started","task_complete","turn_aborted"].includes(e.payload?.type)) times.push(e);
    } catch {}
  }
  const ranges=[];
  // A fork replays the parent's history up through turn_aborted. Drop
  // only an inherited prefix that contains no recorded model calls.
  const split = times.findLastIndex(e => e.payload.type === "turn_aborted");
  if (split >= 0) {
    const until = Date.parse(times[split].timestamp);
    if (!Number.isFinite(until) || split === times.length-1 || usageEvents(lines.join("\n")).some(e => e.at <= until))
      throw Error("Expected completed worker turns within the current run");
    times.splice(0,split+1);
  }
  for (let i=0; i<times.length; i+=2) {
    const a=times[i], b=times[i+1];
    const from=Date.parse(a.timestamp), to=Date.parse(b?.timestamp);
    if (a.payload.type!=="task_started" || !Number.isFinite(from) || !Number.isFinite(to) ||
        from<start || to>end || to<from)
      throw Error("Expected completed worker turns within the current run");
    if (b.payload.type!=="task_complete") throw Error("Expected completed worker turns within the current run");
    if (to>from) ranges.push([from,to]);
  }
  if (!ranges.length) throw Error("Missing worker timing");
  return ranges;
}

export function startUsage(folder, since=now()) {
  const file = join(folder,".studio-timer.json");
  writeFileSync(file,JSON.stringify({session:sessionKey(),intervals:[],start:since,agent:startingAgent(folder)}),{flag:"wx",mode:0o600});
  rmSync(join(folder,DONE),{force:true});
}

// Scaffolding starts the timer too, so a log that cannot be read must not stop it.
function startingAgent(folder) {
  if (host() !== "claude") return undefined;
  try { return claudeCaller(folder,"start")?.agent; } catch { return undefined; }
}

const NO_LOG = {
  codex:"The Codex log for this session was not found, so its usage could not be read.",
  claude:"The Claude Code log for this session was not found, so its usage could not be read.",
  none:"This host does not record usage where this skill can read it. To add the numbers yourself, use --events.",
};
const BACKGROUND = "Claude Code's own background calls, such as compacting the conversation or summarizing a web page, are not counted.";

// Everything the receipt needs from the host's own log, or from a file the user supplies.
function measure({folder,cmd,run,end,ids,file}) {
  if (file) {
    let events;
    try { events=JSON.parse(readFileSync(file,"utf8")); } catch {}
    if (!Array.isArray(events)) throw Error("The --events file must be readable JSON: an array of calls.");
    if (ids.length && host() !== "codex") throw Error("Use --events or --worker, not both.");
    return {ranges:run.intervals,events,workers:ids.map(id=>readWorker(id,run.intervals[0][0],end)),notes:[]};
  }
  if (host() === "claude") {
    let found;
    try { found=claudeRun({folder,cmd,starter:run.agent,before:run.call,named:ids,intervals:run.intervals,end}); }
    catch (e) { throw e.code ? Error("The Claude Code log could not be read.") : e; } // a file error names its path
    if (!found) return {ranges:run.intervals,events:[],workers:[],notes:[NO_LOG.claude]};
    const notes=[BACKGROUND];
    if (!found.call) notes.push("The log did not show the reply that ran this command in time, so the latest reply may be missing. The agent that ran it could not be confirmed, so this receipt covers "+found.root+". Run the command again to check.");
    else if (!run.agent) notes.push("The agent that started the timer could not be confirmed. If it was not the one that ran this command, its calls are missing.");
    if (found.skipped) notes.push(some(found.skipped,"other subagent","other subagents")+" started during this run and not counted. Name each one with --worker to include it.");
    return {...found,ranges:activeOnly(run.intervals,found.gaps),notes,logRead:true};
  }
  const log=sessionFile(), raw=log && existsSync(log) ? readFileSync(log,"utf8") : "";
  return {ranges:activeIntervals(run.intervals,raw),events:usageEvents(raw),
    workers:ids.map(id=>readWorker(id,run.intervals[0][0],end)),notes:raw ? [] : [NO_LOG[host() ?? "none"]],logRead:Boolean(raw)};
}

// After finish the timer is kept under another name, so work after a rebuild can still be added.
const DONE = ".studio-timer-done.json";
function openTimer(folder,cmd,end) {
  const clock=join(folder,".studio-timer.json"), done=join(folder,DONE);
  if (existsSync(clock)) return JSON.parse(readFileSync(clock,"utf8"));
  if (!existsSync(done)) throw Error("No timer in this folder. Use start first.");
  const run=JSON.parse(readFileSync(done,"utf8"));
  if (run.session !== sessionKey()) throw Error("The last receipt came from another session. Use start for a new receipt. The old one is kept.");
  if (cmd === "resume") return run;
  if (cmd !== "finish") throw Error("This timer has finished. Use finish to add the work since then, or resume to count from now.");
  return {...run,start:Math.min(run.intervals.at(-1)[1],end)};
}

function main([cmd,folder,...args]) {
  if (!folder || !["start","pause","resume","finish","status"].includes(cmd)) throw Error("Use start|pause|resume|status|finish <folder> [--artifact file] [--events usage.json]");
  const clock = join(folder,".studio-timer.json");
  const arg = name => args.includes(name) ? args[args.indexOf(name)+1] : null;
  const end = now();
  if (cmd === "start") return startUsage(folder);
  const run = openTimer(folder,cmd,end);
  if (run.session !== sessionKey()) throw Error("Timer belongs to another session. Finish there to avoid mixing usage.");
  if (cmd === "resume") {
    if (run.start != null) throw Error("Already running");
    run.start = end;
  } else if (run.start != null) {
    run.intervals.push([run.start,end]);
    run.start = null;
  } else if (cmd === "pause") throw Error("Already paused");
  if (["pause","resume"].includes(cmd)) return writeFileSync(clock,JSON.stringify(run));
  const ids = args.flatMap((k,i)=>k==="--worker" ? [args[i+1]] : []);
  if (new Set(ids).size !== ids.length) throw Error("Duplicate worker");
  const {ranges,events,workers,call,...options} = measure({folder,cmd,run,end,ids,file:arg("--events")});
  const result = workers.length ? combineRuns(ranges,events,workers,options) : receipt(ranges,events,PRICES,options);
  if (arg("--artifact")) result.artifactSha256 = digest(readFileSync(arg("--artifact")));
  if (cmd === "finish") {
    const file = join(folder,"usage.json");
    if (existsSync(file)) {
      const old = readFileSync(file);
      const history = join(folder,"usage-"+digest(old).slice(0,16)+".json");
      if (!existsSync(history)) writeFileSync(history,old,{flag:"wx"});
    }
    writeFileSync(file,JSON.stringify(result,null,2)+"\n");
    writeFileSync(join(folder,DONE),JSON.stringify({...run,call}),{mode:0o600});
    rmSync(clock,{force:true});
  }
  console.log(JSON.stringify(result,null,2));
}

if (isMain(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
