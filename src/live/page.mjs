// The local page around an open lesson. It holds the connection, so the lesson
// itself stays offline. Everything shown here is set as text, never as HTML.
const STYLE = `
:root{--bg:#e2e1de;--card:#f7f7f4;--ink:#16171a;--ink-2:#5b5e66;--line:#16171a1f}
:root[data-theme=dark]{--bg:#111317;--card:#1b1e24;--ink:#f2f2ef;--ink-2:#a0a4ad;--line:#f2f2ef24}
*{box-sizing:border-box}
body{margin:0;height:100vh;display:grid;grid-template-rows:1fr auto;background:var(--bg);color:var(--ink);font:14px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
iframe{width:100%;height:100%;border:0;display:block}
footer{display:grid;gap:8px;justify-items:center;padding:10px 24px 14px;border-top:1px solid var(--line);background:var(--bg)}
#reply{max-width:920px;min-height:20px;text-align:center;text-wrap:pretty}
#reply:empty::before{content:attr(data-hint);color:var(--ink-2)}
#changes{display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:center;color:var(--ink-2);font-variant-numeric:tabular-nums}
#changes:empty{display:none}
#changes b{color:var(--ink);font-weight:600}
form{display:flex;gap:8px;width:min(720px,100%)}
input{flex:1;min-width:0;height:40px;padding:0 14px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:inherit;font:inherit}
button{height:40px;padding:0 16px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:inherit;font:inherit;cursor:pointer}
button[type=submit]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
button:disabled{opacity:.45;cursor:default}
:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
`;

// Serialized into the page.
function client() {
  const $ = id => document.getElementById(id);
  const frame = $("lesson");
  const waiting = new Set();
  let slow = 0;
  let ready = false, last = null, asked = null, late = null, met = false, listening = false;
  const post = (path, body) => fetch(location.pathname + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const toLesson = message => {
    waiting.add(message.id);
    frame.contentWindow.postMessage({ schema: "visualize.live/1", ...message }, "*");
  };
  function hint() {
    $("reply").dataset.hint = !ready ? "Opening the lesson…"
      : asked && met && !late ? "“" + asked + "” Working on it…"
      : asked ? "“" + asked + "” is waiting for your agent."
      : listening || met ? "Ask a question, or say what to show, hide or change." : "Your agent is not listening yet. Your question will wait here.";
  }
  function show(state) {
    if (!state) return;
    last = state;
    document.documentElement.dataset.theme = state.theme;
    $("undo").disabled = !state.canUndo;
    const list = $("changes");
    list.replaceChildren();
    for (const now of state.baseline ? state.readouts : []) {
      const was = state.baseline.readouts.find(r => r.id === now.id);
      if (!was || was.value === now.value) continue;
      const item = document.createElement("span"), value = document.createElement("b");
      value.textContent = was.value + " → " + now.value;
      item.append(now.label + " ", value);
      list.append(item);
    }
  }
  window.addEventListener("message", event => {
    const data = event.data;
    if (event.source !== frame.contentWindow || data?.schema !== "visualize.live/1") return;
    if (data.id === "ready") { ready = true; hint(); post("/ready", {}); toLesson({ id: "page-state", action: "state" }); return; }
    if (!waiting.delete(data.id)) return;
    show(data.state);
    if (!String(data.id).startsWith("page-")) post("/result", data);
  });
  const events = new EventSource(location.pathname + "/events");
  events.addEventListener("command", event => toLesson(JSON.parse(event.data)));
  events.addEventListener("say", event => { clearTimeout(slow); asked = late = null; $("reply").textContent = JSON.parse(event.data); hint(); });
  events.addEventListener("listening", event => { listening = JSON.parse(event.data); met ||= listening; hint(); });
  events.addEventListener("replaced", () => { events.close(); ready = false; $("reply").textContent = "This lesson is open in another tab."; $("ask").disabled = $("send").disabled = $("undo").disabled = true; });
  events.addEventListener("error", () => { if (events.readyState === EventSource.CLOSED) $("reply").textContent = "The live link closed. The lesson still works."; });
  $("form").addEventListener("submit", async event => {
    event.preventDefault();
    const text = $("ask").value.trim();
    if (!text) return;
    const res = await post("/ask", { text }).catch(() => null);
    if (!res?.ok) { $("reply").textContent = "The live link closed. Ask your agent to open it again."; return; }
    $("ask").value = "";
    $("reply").textContent = "";
    // The agent stops listening while it works, so once met, it has this or gets it next.
    asked = text;
    late = null;
    clearTimeout(slow);
    slow = setTimeout(() => { late = true; hint(); }, 120_000);
    met ||= (await res.json()).heard;
    hint();
  });
  $("undo").addEventListener("click", () => { $("reply").textContent = ""; toLesson({ id: "page-undo-" + (last?.revision ?? 0), action: "undo" }); });
  hint();
}

export function livePage({ title, lessonPath, nonce }) {
  const text = String(title).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${text} · live</title>
<style nonce="${nonce}">${STYLE}</style></head>
<body><iframe id="lesson" title="${text}" sandbox="allow-scripts allow-downloads" src="${lessonPath}#live"></iframe>
<footer><div id="reply" role="status"></div><div id="changes" aria-label="Changes from the pinned settings"></div>
<form id="form"><input id="ask" maxlength="500" autocomplete="off" aria-label="Ask or change something" placeholder="Take the casing off. What if…?"><button id="send" type="submit">Ask</button><button id="undo" type="button" disabled>Undo</button></form></footer>
<script nonce="${nonce}">(${client.toString()})();</script></body></html>`;
}
