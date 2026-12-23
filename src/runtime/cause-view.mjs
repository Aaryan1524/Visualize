// Answers beside the model: a what-if as a chain of causes, or two things side by
// side. Every number comes from the lesson's own model. Bundled only when used.
import { activeComparison, readComparison } from "../spec/comparison.mjs";
import { activeWhatIfs, readChain } from "../spec/whatif.mjs";

const STEP_MS = 1100;

function installCauses(spec, studio) {
  const add = (parent, tag, cls, words) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (words) node.textContent = words;
    parent.append(node);
    return node;
  };
  const panel = document.createElement("aside");
  panel.className = "sd-causes";
  panel.id = "sd-causes";
  panel.hidden = true;
  panel.setAttribute("aria-label", "What happens and why");
  document.body.append(panel);
  const challenge = document.getElementById("sd-challenge");
  // Trying the challenge needs the lesson's own controls, so it closes a comparison.
  const leave = () => comparing && studio.setSim(Object.fromEntries(Object.keys(comparing.set).map(id => [id, spec.parameters.find(p => p.id === id).default])));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const evaluate = values => studio.evalSim(values).sim;
  const conditional = (spec.parameters ?? []).filter(p => p.showWhen && p.slider !== false)
    .map(p => [p.showWhen, document.querySelector(`[data-control="${p.id}"]`)?.closest(".sd-control")]).filter(([, node]) => node);
  let comparing = null, table = null, shownStep = null;
  let active = null, links = [], rows = [], timers = [], pinned = null, last = {};

  const settled = () => studio.session?.get().view.focusEntity ?? null;
  const show = part => studio.setFocusEntity(part ?? settled());
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    rows.forEach(row => row.item.setAttribute("data-on", ""));
  }
  function build(whatIf) {
    panel.replaceChildren();
    add(panel, "p", "sd-causes-question", whatIf.question);
    const list = add(panel, "ol", "sd-causes-list");
    rows = links.map((link, i) => {
      const item = add(list, "li", "sd-cause");
      item.dataset.moves = whatIf.chain[i].moves;
      const button = add(item, "button", "sd-cause-btn");
      button.type = "button";
      const head = add(button, "span", "sd-cause-head");
      add(head, "span", "sd-cause-label", link.label);
      const value = add(head, "span", "sd-cause-value");
      const why = add(button, "span", "sd-cause-why");
      button.addEventListener("click", () => {
        stop();
        pinned = pinned === i ? null : i;
        rows.forEach((row, k) => row.button.setAttribute("aria-pressed", String(k === pinned)));
        show(pinned === null ? null : link.part);
      });
      return { item, button, value, why };
    });
    if (whatIf.note) add(panel, "p", "sd-causes-note", whatIf.note);
  }
  function buildComparison(c) {
    panel.replaceChildren();
    add(panel, "p", "sd-causes-question", c.question);
    const grid = add(panel, "table", "sd-versus"), head = add(add(grid, "thead", ""), "tr", "");
    for (const name of ["", c.a, c.b]) add(head, name ? "th" : "td", "", name);
    const body = add(grid, "tbody", "");
    table = {
      cells: c.rows.map(row => {
        const line = add(body, "tr", "sd-versus-row");
        add(line, "th", "", row.label).scope = "row";
        const cells = ["a", "b"].map(side => add(line, "td", ""));
        const why = add(add(body, "tr", "sd-versus-why"), "td", "", row.text);
        why.colSpan = 3;
        return cells;
      }),
      verdict: add(panel, "p", "sd-versus-verdict"),
    };
    if (c.note) add(panel, "p", "sd-causes-note", c.note);
  }
  function fillComparison(params) {
    const { rows: read, verdict } = readComparison(spec, comparing, params, evaluate);
    read.forEach((row, i) => { ["a", "b"].forEach((side, k) => { table.cells[i][k].textContent = row[side]; table.cells[i][k].className = row.wins === side ? "sd-versus-wins" : ""; }); });
    table.verdict.textContent = verdict;
  }
  function fill() {
    links.forEach((link, i) => {
      const { item, value, why } = rows[i];
      item.toggleAttribute("data-same", !link.changed);
      value.replaceChildren();
      if (link.changed) add(value, "span", "sd-cause-was", link.before + " → ");
      value.append(link.after);
      why.textContent = link.text;
    });
  }
  // Light the links in order, and show the part each one happens in.
  function play() {
    rows.forEach(row => row.item.removeAttribute("data-on"));
    links.forEach((link, i) => timers.push(setTimeout(() => {
      rows[i].item.setAttribute("data-on", "");
      show(link.part);
    }, 350 + i * STEP_MS)));
    timers.push(setTimeout(() => { timers = []; show(null); }, 350 + links.length * STEP_MS + 500));
  }
  function place() {
    const below = challenge && !challenge.hidden && challenge.offsetHeight && !challenge.closest("dialog");
    panel.toggleAttribute("data-short", Boolean(below));
    panel.style.top = below ? challenge.getBoundingClientRect().bottom + 10 + "px" : "";
  }
  function update() {
    const { params, step, sim } = studio.state();
    for (const [when, node] of conditional) node.hidden = !globalThis.__specEvalExpr(when, sim);
    const pair = activeComparison(spec, params);
    if (pair !== comparing) {
      comparing = pair;
      stop();
      active = null;
      last = params;
      panel.hidden = !pair;
      document.documentElement.toggleAttribute("data-comparing", Boolean(pair));
      if (pair) buildComparison(pair);
      studio.refreshView();
      shownStep = step;
    } else if (pair && shownStep !== step) {
      shownStep = step;
      studio.refreshView();
    }
    if (pair) { fillComparison(params); place(); return; }
    // With two at once, follow the one the reader just changed.
    const open = activeWhatIfs(spec, params), was = active;
    const next = open.find(w => Object.keys(w.set).some(id => params[id] !== last[id])) ?? (open.includes(was) ? was : open[0] ?? null);
    last = params;
    active = next;
    links = next ? readChain(spec, next, params, evaluate) : [];
    if (next !== was) {
      timers.forEach(clearTimeout);
      timers = [];
      if (pinned !== null || was) show(null);
      pinned = null;
      panel.hidden = !next;
      if (next) build(next);
      document.getElementById("studio-canvas").__studioStage?.reframe?.();
    }
    if (next) fill();
    if (next && next !== was) calm.matches ? stop() : play();
    place();
  }
  if (challenge) new MutationObserver(() => { if (!challenge.hidden) leave(); place(); }).observe(challenge, { attributes: true, attributeFilter: ["hidden"] });
  addEventListener("resize", place);
  studio.causes = {
    get view() { return comparing && { camera: comparing.camera, callouts: comparing.callouts }; },
    get right() { return panel.offsetWidth ? panel.getBoundingClientRect().right : 0; },
    rect: () => panel.offsetWidth ? panel.getBoundingClientRect() : null,
    current: () => comparing ? { id: comparing.id, question: comparing.question, a: comparing.a, b: comparing.b, ...readComparison(spec, comparing, studio.state().params, evaluate) } : active && { id: active.id, question: active.question, links: links.map(({ id, label, before, after, text }) => ({ id, label, before, after, why: text })) },
  };
  studio.onSim = update;
  update();
}

if (globalThis.STUDIO_SPEC && globalThis.__studio) installCauses(globalThis.STUDIO_SPEC, globalThis.__studio);
