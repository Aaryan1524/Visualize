(() => {
  const data = window.VISUALIZE;
  const FILTER_MIN = 8; // show field filters once the gallery is big enough to need them
  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs = {}, text) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };

  // ---- Lessons grid -------------------------------------------------------
  const grid = $("[data-grid]");
  const lessons = data.lessons;

  const diagrams = $(".hero-diagrams");
  // Place the featured cutaway at the centre of the composition.
  const heroLessons = [...lessons].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  for (const lesson of heroLessons.slice(0, 9)) {
    const link = el("a", { href: `lessons/${lesson.slug}.html`, title: lesson.title });
    link.append(el("img", { src: `previews/${lesson.slug}.webp`, width: 760, height: 460, alt: lesson.title }));
    diagrams.append(link);
  }

  function card(lesson) {
    const a = el("a", { class: "card", href: `lessons/${lesson.slug}.html`, "data-field": lesson.field });
    const media = el("div", { class: "card-media" });
    media.append(el("img", { src: `previews/${lesson.slug}.webp`, alt: "", width: 760, height: 460, loading: "lazy" }));
    a.append(media);
    a.append(el("h3", {}, lesson.title));
    a.append(el("p", { class: "card-prompt mono" }, `/visualize ${lesson.prompt}`));
    const tags = el("p", { class: "tags" });
    const bits = [lesson.stage === "3d" ? "3D" : "2D", `${lesson.steps} steps`];
    if (lesson.voiced) bits.push("Voiced");
    if (lesson.variants?.length) bits.push(lesson.variants.join(" / "));
    tags.textContent = bits.join(" · ");
    if (lesson.reviewed) tags.append(el("span", { class: "ok", title: "Passed both fresh reviewers" }, "Reviewed"));
    a.append(tags);
    return a;
  }

  for (const lesson of lessons) grid.append(card(lesson));

  const ask = el("a", {
    class: "card card-ask",
    href: `${data.repo}/issues/new?title=${encodeURIComponent("Lesson request: ")}`,
  });
  ask.append(el("div", { class: "card-media ask-media" }, "?"));
  ask.append(el("h3", {}, "What should it explain next?"));
  ask.append(el("p", { class: "card-prompt" }, "Suggest a lesson on GitHub."));
  grid.append(ask);

  $("[data-count]").textContent = `${lessons.length} lessons`;
  const reviewed = lessons.filter((l) => l.reviewed).length;
  $("[data-reviewed]").textContent = `${reviewed} of ${lessons.length} lessons passed both reviewers`;
  $("[data-version]").textContent = `v${data.version}`;
  for (const a of document.querySelectorAll("[data-repo]")) a.href = data.repo;

  // ---- Field filters (only once there are enough lessons) -----------------
  if (lessons.length >= FILTER_MIN) {
    const bar = $("[data-filters]");
    const fields = ["all", ...new Set(lessons.map((l) => l.field))];
    const set = (field) => {
      for (const b of bar.children) b.setAttribute("aria-pressed", String(b.dataset.field === field));
      for (const c of grid.querySelectorAll(".card[data-field]")) c.hidden = field !== "all" && c.dataset.field !== field;
    };
    for (const f of fields) {
      const n = f === "all" ? lessons.length : lessons.filter((l) => l.field === f).length;
      const b = el("button", { type: "button", "data-field": f }, `${f === "all" ? "All" : data.fields[f] ?? f} ${n}`);
      b.addEventListener("click", () => set(f));
      bar.append(b);
    }
    bar.hidden = false;
    set("all");
  }

  // ---- Log ----------------------------------------------------------------
  const log = $("[data-log]");
  for (const entry of (data.log ?? []).slice(0, 3)) {
    const p = el("p");
    p.append(el("span", { class: "mono" }, entry.date), " ");
    p.append(el("a", { href: `lessons/${entry.slug}.html` }, entry.name), `. ${entry.text}`);
    log.append(p);
  }
  log.hidden = !data.log?.length;

  // ---- Hero: load the live lesson only when asked -------------------------
  const play = $("[data-load]");
  play?.addEventListener("click", () => {
    const frame = el("iframe", { src: play.dataset.load, title: "Live jet engine lesson", allow: "autoplay; fullscreen" });
    const stage = $("#hero-stage");
    stage.replaceChildren(frame);
    stage.classList.add("live");
    frame.focus();
  });

  // ---- Copy buttons -------------------------------------------------------
  async function copy(button, text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    const label = button.querySelector(".copy-label");
    if (!label) return;
    const before = label.textContent;
    label.textContent = "Copied";
    setTimeout(() => (label.textContent = before), 1400);
  }
  const heroPrompt = $("[data-copy]");
  heroPrompt.addEventListener("click", () => copy(heroPrompt, heroPrompt.dataset.copy));

  // ---- Install tabs -------------------------------------------------------
  const clone = (dir) => `git clone ${data.repo}.git ${dir}`;
  const AGENTS = {
    claude: { dir: "~/.claude/skills/visualize", call: "/visualize" },
    codex: { dir: "~/.agents/skills/visualize", call: "$visualize" },
    "agy-cli": { dir: "~/.gemini/config/skills/visualize", call: "/visualize" },
    "agy-app": { dir: "~/.gemini/antigravity/skills/visualize", call: "/visualize" },
  };
  const cmdButtons = Object.fromEntries([...document.querySelectorAll("[data-cmd]")].map((b) => [b.dataset.cmd, b]));
  function showAgent(key) {
    const a = AGENTS[key];
    const texts = {
      clone: clone(a.dir),
      deps: `cd ${a.dir} && npm install`,
      ask: `${a.call} explain how a jet engine works`,
    };
    for (const [k, b] of Object.entries(cmdButtons)) {
      b.replaceChildren(el("code", {}, texts[k]), el("span", { class: "copy-label" }, "Copy"));
      b.onclick = () => copy(b, texts[k]);
    }
    for (const t of document.querySelectorAll("[data-agent]")) t.setAttribute("aria-selected", String(t.dataset.agent === key));
  }
  for (const t of document.querySelectorAll("[data-agent]")) t.addEventListener("click", () => showAgent(t.dataset.agent));
  showAgent("claude");
})();
