// Serialized with the Director. Only create text nodes for author-provided copy.
export function installEvidence(config, studio, pause) {
  const dialog = document.getElementById("sd-evidence");
  const button = document.getElementById("sd-evidence-btn");
  const body = document.getElementById("sd-evidence-body");
  const { sources, limits, claims } = config.evidence;
  function add(tag, content, parent = body) {
    const el = document.createElement(tag);
    el.textContent = content;
    parent.appendChild(el);
    return el;
  }
  button.addEventListener("click", () => {
    pause();
    const { step, stepTitle, sim, variant } = studio.state();
    body.replaceChildren();
    add("h3", stepTitle);
    add("small", "Step " + (step + 1) + " · " + variant + " · Values at opening");
    for (const c of claims.filter(c => c.steps.includes(step))) {
      const block = add("article", "");
      add("small", [c.kind, c.when === "success" ? "challenge goal" : c.when, c.variant].filter(Boolean).join(" · "), block);
      add("strong", c.text, block);
      add("p", c.basis, block);
      for (const r of c.checks ?? []) {
        const label = [...config.controls, ...config.telemetry].find(f => f.id === r.field)?.label
          ?? r.field.replace(/([a-z])([A-Z])/g, "$1 $2");
        add("code", label + " · " + String(sim?.[r.field] ?? "unavailable"), block);
      }
      for (const ref of c.sources ?? []) {
        const s = sources.find(s => s.id === ref);
        const link = add(s.url ? "a" : "p", s.title + " · " + s.location + " · " + (s.accessed || s.revision), block);
        if (s.url) {
          link.href = s.url;
          link.target = "_blank";
          link.rel = "noreferrer noopener";
        }
      }
    }
    add("h3", "Model limits");
    for (const limit of limits) add("p", limit);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener("close", () => button.focus());
  dialog.addEventListener("keydown", e => e.stopPropagation());
}
