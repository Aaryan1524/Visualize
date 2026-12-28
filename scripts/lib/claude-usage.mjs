// Token counts from Claude Code's own transcripts, one JSON object per line.
// Only times, model names, counters and ids are used. Ids stay in memory, and no error
// or result may carry transcript text, because the receipt can be published.
import { closeSync, existsSync, fstatSync, globSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { homedir } from "node:os";
import { withoutGaps } from "./intervals.mjs";

const MAIN = "main";
const TAIL = 8 << 20;
const WAIT = 3000;

// The folder name comes from the working directory, which can change, so search by session id.
function transcripts() {
  const id = process.env.CLAUDE_CODE_SESSION_ID;
  const found = new Map();
  if (!/^[a-f0-9-]{36}$/i.test(id ?? "")) return found;
  const cwd = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects");
  const add = (name, path) => existsSync(join(cwd, path)) && found.set(name, [...found.get(name) ?? [], join(cwd, path)]);
  for (const path of globSync(`*/${id}.jsonl`, { cwd })) add(MAIN, path);
  for (const path of globSync(`*/${id}/subagents/**/agent-*.jsonl`, { cwd })) add(basename(path).slice(6, -6), path);
  return found;
}

// Split on line feeds only. Node's readline also splits on U+2028, which is legal inside JSON text.
function* lines(path, tail = Infinity) {
  const file = openSync(path, "r");
  try {
    const size = fstatSync(file).size;
    const chunk = Buffer.allocUnsafe(4 << 20);
    let at = Math.max(0, size - tail), rest = Buffer.alloc(0);
    for (let n; (n = readSync(file, chunk, 0, chunk.length, at)) > 0; at += n) {
      const data = Buffer.concat([rest, chunk.subarray(0, n)]);
      let from = 0;
      for (let to; (to = data.indexOf(10, from)) >= 0; from = to + 1) yield data.toString("utf8", from, to);
      rest = data.subarray(from);
    }
    if (rest.length) yield rest.toString("utf8");
  } finally { closeSync(file); }
}

function parse(line) {
  try { return JSON.parse(line); } catch { return null; }
}

const modelName = name => /^[\w.:@[\]-]{1,80}$/.test(name ?? "") ? name : "unrecognized model";

// Anthropic bills every entry in usage.iterations. The top-level counters leave out advisor and
// compaction calls, and Claude Code sometimes writes them as 0, so they are only the fallback.
function callsOf(message, at) {
  const usage = message.usage;
  const parts = Array.isArray(usage.iterations) && usage.iterations.length ? usage.iterations : [usage];
  let own = 0;
  return parts.map(part => {
    const advisor = part.type === "advisor_message";
    const cached = part.cache_read_input_tokens ?? 0;
    const writes = part.cache_creation_input_tokens ?? 0;
    const input = part.input_tokens + cached + writes;
    const call = { at, model: modelName(part.model ?? (advisor ? null : message.model)), input, cached,
      output: part.output_tokens, total: input + part.output_tokens, writes,
      writes5m: part.cache_creation?.ephemeral_5m_input_tokens ?? 0,
      writes1h: part.cache_creation?.ephemeral_1h_input_tokens ?? 0,
      // An advisor call is a request of its own. Later steps of the same response are not.
      requests: advisor || !own++ ? 1 : 0 };
    if (usage.speed === "fast") call.speed = "fast";
    if (usage.inference_geo === "us") call.region = "us";
    if (usage.service_tier && usage.service_tier !== "standard") call.service = "other";
    return call;
  });
}

// One response is written as several lines that repeat its id and usage. Keep the last line of each.
// The gap between the end of a turn and the prompt that starts the next one is idle time.
function read(paths) {
  const responses = new Map(), tools = new Map(), gaps = [];
  let first = null, last = null;
  for (const path of paths) {
    let ended = null, endedBy = null, prompt = null;
    for (const line of lines(path)) {
      if (!line.includes('"type":"assistant"') && !(ended && line.includes('"type":"user"'))) continue;
      const entry = parse(line);
      const at = Date.parse(entry?.timestamp);
      if (!Number.isFinite(at)) continue;
      if (entry.type === "user" && ended) prompt = at;
      if (entry.type !== "assistant" || !entry.message) continue;
      const { id, usage, content, stop_reason: stop, model } = entry.message;
      if (ended && id !== endedBy) {
        gaps.push([ended + 1, prompt ?? at]);
        ended = null;
      }
      if (["end_turn", "stop_sequence"].includes(stop)) { ended = at; endedBy = id; prompt = null; }
      first ??= at;
      last = at;
      for (const block of Array.isArray(content) ? content : []) if (block?.type === "tool_use") tools.set(block.id, at);
      // Claude Code writes its own error notices as replies from a model called <synthetic>.
      if (usage && model !== "<synthetic>") responses.set(id ?? entry.requestId ?? entry.uuid, callsOf(entry.message, at));
    }
    if (ended) gaps.push([ended + 1, Infinity]);
  }
  gaps.sort((a, b) => a[0] - b[0]);
  return { responses, tools, gaps, first, last };
}

// The shell calls in these lines that run a timer command on this folder and have no result yet.
// A line counts only once it has a stop reason: that arrives with the final usage of the reply.
function openCalls(path, cmd, folder) {
  const open = new Map();
  for (const line of lines(path, TAIL)) {
    if (!line.includes('"tool_use"') && !line.includes('"tool_result"')) continue;
    const entry = parse(line), blocks = entry?.message?.content;
    for (const block of Array.isArray(blocks) ? blocks : []) {
      if (block?.type === "tool_result") open.delete(block.tool_use_id);
      // Only shell commands count: the prompt given to a subagent can name the script too.
      if (block?.type !== "tool_use" || !entry.message.stop_reason) continue;
      const text = String(block.input?.command ?? "");
      if (COMMANDS[cmd].every(part => part.test(text)) && names(text, folder)) open.set(block.id, { call: block.id, at: Date.parse(entry.timestamp) });
    }
  }
  return [...open.values()];
}

// The folder can be typed as a full path, a relative one or ".", so accept its name or the text as given.
function names(text, folder) {
  if (text.includes(basename(resolve(folder)))) return true;
  const at = text.indexOf(` ${folder}`);
  return at >= 0 && /^["']?(?:[\s;&|)]|$)/.test(text.slice(at + 1 + folder.length));
}

const COMMANDS = { start: [/new-lesson|new-studio|studio-usage[^]*\bstart\b/], status: [/studio-usage/, /\bstatus\b/], finish: [/studio-usage/, /\bfinish\b/] };
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// CLAUDE_CODE_SESSION_ID is the same for the main conversation and all its subagents. The one that is
// running this command has an unanswered call for it. Claude Code writes transcripts in batches, a
// moment late, so wait for that call: everything the agent did before it is on disk by then.
// `before` is the call that ran the last finish. Its result can be late in the same way.
export function claudeCaller(folder, cmd, { before, limit = WAIT } = {}) {
  const until = Date.now() + limit, sizes = new Map(), found = new Map();
  for (;;) {
    for (const [agent, paths] of transcripts()) for (const path of paths) {
      const { size } = statSync(path);
      if (sizes.get(path) === size) continue;
      sizes.set(path, size);
      found.set(path, openCalls(path, cmd, folder).map(call => ({ ...call, agent })));
    }
    const calls = [...found.values()].flat().sort((a, b) => b.at - a.at);
    const fresh = calls.find(({ call }) => call !== before);
    if (fresh) return fresh;
    // One shell call can run two timer commands. By now a finished call would have its result.
    if (Date.now() >= until) return calls[0] ?? null;
    sleep(50);
  }
}

function parentOf(path) {
  try {
    const meta = JSON.parse(readFileSync(path.replace(/\.jsonl$/, ".meta.json"), "utf8"));
    return { parent: meta.parentAgentId ?? MAIN, tool: meta.toolUseId };
  } catch { return { parent: MAIN }; }
}

// The agent that ran the timer, plus the subagents it started while the timer was running.
// Naming subagents replaces that automatic choice for its own direct subagents.
export function claudeRun({ folder, cmd, starter, before, named = [], intervals, end }) {
  const now = claudeCaller(folder, cmd, { before });
  const files = transcripts();
  if (!files.has(MAIN)) return null;
  if (named.some(id => id === MAIN || !files.has(id))) throw Error("Expected a subagent of this session");
  const caller = now?.agent;
  const known = [caller, starter].filter(id => files.has(id));
  const root = known.includes(MAIN) ? MAIN : known[0] ?? MAIN;
  const cache = new Map(), load = id => cache.get(id) ?? cache.set(id, read(files.get(id))).get(id);
  const agents = [...files].filter(([id]) => id !== MAIN).map(([id, paths]) => ({ id, ...parentOf(paths[0]),
    recent: paths.some(path => statSync(path).mtimeMs >= intervals[0][0]) }));
  const running = at => intervals.some(([from, to]) => at >= from && at < to);
  const picked = new Set([root, ...known, ...named]);
  let skipped = 0;
  for (const id of picked) for (const child of agents) {
    if (child.parent !== id || !child.recent || picked.has(child.id)) continue;
    if (!running(load(id).tools.get(child.tool) ?? load(child.id).first)) continue;
    if (id === root && named.length) skipped++;
    else picked.add(child.id);
  }
  // Forks, branches and resumed sessions copy earlier lines, so an id counts only where it is seen first.
  const seen = new Set();
  const usage = id => [...load(id).responses].flatMap(([key, calls]) => seen.has(key) ? [] : (seen.add(key), calls));
  const main = { events: usage(root), gaps: load(root).gaps };
  const workers = [];
  for (const id of picked) {
    if (id === root) continue;
    const calls = usage(id), stop = id === caller ? end : (load(id).last ?? 0) + 1;
    const clipped = intervals.map(([from, to]) => [from, Math.min(to, stop)]).filter(([from, to]) => to > from);
    const from = load(id).first;
    const ranges = withoutGaps(clipped, [[0, from ?? 0], ...load(id).gaps]);
    if (calls.some(call => ranges.some(([a, b]) => call.at >= a && call.at < b)))
      workers.push({ name: `subagent ${workers.length + 1}`, ranges, usage: calls });
    else if (named.includes(id)) throw Error("A named subagent has no recorded calls in this run");
  }
  return { ...main, workers, skipped, call: now?.call, root: root === MAIN ? "the main conversation" : "the subagent that started the timer" };
}
