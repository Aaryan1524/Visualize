// Active Brilliant-style Guided Learning Loop runtime for Studio mode.
// Interactive mode remains 100% freely explorable; this overlay activates ONLY
// in Studio mode (body[data-mode="studio"]) when a spec defines learningLoop.
// Uses document.createElement + textContent exclusively (zero innerHTML).

function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const child of children) {
    if (child == null || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function installLearningView(config, studio) {
  const spec = typeof globalThis.STUDIO_SPEC === "object" ? globalThis.STUDIO_SPEC : null;
  const loop = spec?.learningLoop;
  if (!loop || !studio || typeof document === "undefined") return;

  const stages = [
    { id: "observe", label: "Observe", title: "1. Observe the current state", text: loop.observe },
    { id: "predict", label: "Predict", title: "2. Predict what happens next", text: loop.predict, choice: loop.predictChoice ?? null },
    { id: "manipulate", label: "Try", title: "3. Test it with the controls", text: loop.manipulate },
    { id: "discover", label: "Discover", title: "4. Notice the pattern", text: loop.discover },
    { id: "explain", label: "Explain", title: "5. Why it happens", text: loop.explain, extra: loop.test },
    { id: "transfer", label: "Transfer", title: "6. Apply to a new case", text: loop.transfer, choice: loop.transferChoice ?? null },
  ].filter(s => Boolean(s.text || s.choice));

  if (!stages.length) return;

  // Point at the control the Try scenario changes, or else the main experiment.
  const checks = spec.learningChecks;
  const tried = checks?.version === 1 ? checks.scenarios.find(s => s.id === checks.stages.manipulate) : null;
  const expControlId = Object.keys(tried?.params ?? {})[0] ?? spec.visual?.experiment?.control ?? null;
  const expControlLabel = spec.parameters?.find(p => p.id === expControlId)?.label ?? expControlId;
  const wrap = el("aside", "sd-learn-wrap");
  wrap.id = "sd-learn";
  wrap.setAttribute("aria-label", "Guided learning loop");
  document.body.append(wrap);

  const state = {
    stageIndex: 0,
    collapsed: window.innerWidth < 1100 || window.innerHeight < 700,
    predictIndex: null,
    transferIndex: null,
    manipulated: false,
    baselineParams: null,
    lastParamsKey: "",
  };

  function paramsKey() {
    const p = studio.state?.()?.params ?? {};
    return JSON.stringify(p);
  }

  function clearControlHighlight() {
    for (const node of document.querySelectorAll(".sd-control-guided")) {
      node.classList.remove("sd-control-guided");
    }
  }

  function applyControlHighlight(active) {
    clearControlHighlight();
    if (!active || !expControlId) return;
    const input = document.querySelector(`.sd-tune input[data-control="${CSS.escape(expControlId)}"]`);
    const label = input?.closest(".sd-control");
    if (label) label.classList.add("sd-control-guided");
  }

  function telemetryChips() {
    const snap = studio.state?.();
    const list = Array.isArray(snap?.telemetry) ? snap.telemetry.slice(0, 4) : [];
    if (!list.length) return null;
    const row = el("div", "sd-learn-metrics");
    for (const item of list) {
      row.append(el("span", "sd-learn-metric", `${item.label}: ${item.value}`));
    }
    return row;
  }

  function renderChoice(stage, kind) {
    const choice = stage.choice;
    const selected = kind === "predict" ? state.predictIndex : state.transferIndex;
    const box = el("div", "sd-learn-choice");
    box.append(el("p", "sd-learn-prompt", choice.prompt));
    const opts = el("div", "sd-learn-opts");
    choice.options.forEach((optText, idx) => {
      const b = el("button", "sd-learn-opt");
      b.type = "button";
      b.dataset.option = String(idx);
      const letter = String.fromCharCode(65 + idx);
      b.append(el("span", "sd-learn-opt-key", letter), el("span", "sd-learn-opt-text", optText));
      if (selected !== null) {
        if (idx === choice.correctIndex) b.dataset.outcome = "correct";
        else if (idx === selected) b.dataset.outcome = "wrong";
        if (idx === selected) b.setAttribute("aria-pressed", "true");
      }
      b.addEventListener("click", () => {
        if (kind === "predict") state.predictIndex = idx;
        else state.transferIndex = idx;
        render();
        document.querySelector("#sd-learn-card .sd-learn-foot")?.scrollIntoView?.({ block: "nearest" });
      });
      opts.append(b);
    });
    box.append(opts);

    if (selected !== null) {
      const right = selected === choice.correctIndex;
      const fb = el(
        "div",
        "sd-learn-feedback",
        el("strong", null, right ? "✓ Spot on" : "Not quite — here is why"),
        el("p", null, choice.explanation),
      );
      fb.dataset.outcome = right ? "correct" : "wrong";
      box.append(fb);
    }
    return box;
  }

  function goTo(index) {
    const next = Math.max(0, Math.min(stages.length - 1, index));
    state.stageIndex = next;
    const cur = stages[next];
    if (cur.id === "manipulate") {
      state.baselineParams = paramsKey();
      if (typeof studio.toggleControls === "function") studio.toggleControls(true);
      applyControlHighlight(true);
    } else {
      applyControlHighlight(false);
    }
    render();
  }

  function render() {
    const isStudio = document.body.dataset.mode === "studio";
    if (!isStudio) {
      clearControlHighlight();
      return;
    }
    wrap.textContent = "";
    wrap.dataset.collapsed = String(state.collapsed);
    const stage = stages[state.stageIndex];
    const progress = `${state.stageIndex + 1}/${stages.length}`;

    if (state.collapsed) {
      const pill = el("button", "sd-learn-pill", `Guided Loop · ${stage.label} (${progress})`);
      pill.type = "button";
      pill.id = "sd-learn-toggle";
      pill.setAttribute("aria-expanded", "false");
      pill.addEventListener("click", () => {
        state.collapsed = false;
        if (stage.id === "manipulate") applyControlHighlight(true);
        render();
      });
      wrap.append(pill);
      clearControlHighlight();
      return;
    }

    const card = el("div", "sd-learn-card");
    card.id = "sd-learn-card";
    card.dataset.stage = stage.id;

    // Header: kicker + stage dots + collapse
    const dots = el("div", "sd-learn-dots");
    stages.forEach((s, idx) => {
      const d = el("button", "sd-learn-dot");
      d.type = "button";
      d.title = s.label;
      d.setAttribute("aria-label", `Go to ${s.label}`);
      if (idx === state.stageIndex) d.setAttribute("aria-current", "step");
      else if (idx < state.stageIndex) d.dataset.done = "true";
      d.addEventListener("click", () => goTo(idx));
      dots.append(d);
    });
    const hideBtn = el("button", "sd-learn-hide", "Hide");
    hideBtn.type = "button";
    hideBtn.id = "sd-learn-toggle";
    hideBtn.setAttribute("aria-expanded", "true");
    hideBtn.addEventListener("click", () => {
      state.collapsed = true;
      render();
    });
    const head = el(
      "div",
      "sd-learn-head",
      el("span", "sd-learn-kicker", `Guided Loop · ${progress}`),
      dots,
      hideBtn,
    );
    card.append(head);

    card.append(el("h3", "sd-learn-title", stage.title));

    if (stage.id === "predict" && stage.choice) {
      card.append(renderChoice(stage, "predict"));
    } else if (stage.id === "transfer" && stage.choice) {
      card.append(renderChoice(stage, "transfer"));
    } else {
      card.append(el("p", "sd-learn-body", stage.text));
      if (stage.extra) card.append(el("p", "sd-learn-extra", `Challenge: ${stage.extra}`));
    }

    if (stage.id === "observe" || stage.id === "discover") {
      const chips = telemetryChips();
      if (chips) card.append(chips);
    }

    if (stage.id === "manipulate") {
      const badge = el(
        "div",
        "sd-learn-status",
        state.manipulated
          ? "✓ Experiment observed — compare the live readouts below"
          : expControlId
            ? `Adjust "${expControlLabel}" (or any preset) in Tune below`
            : "Adjust a control in Tune below to test your prediction",
      );
      badge.dataset.done = String(state.manipulated);
      card.append(badge);
      const chips = telemetryChips();
      if (chips) card.append(chips);
    }

    // Footer navigation
    const prevBtn = el("button", "sd-learn-nav", "Back");
    prevBtn.type = "button";
    prevBtn.disabled = state.stageIndex === 0;
    prevBtn.addEventListener("click", () => goTo(state.stageIndex - 1));

    const isLast = state.stageIndex === stages.length - 1;
    const nextLabel = isLast
      ? "Restart"
      : `${stages[state.stageIndex + 1].label} →`;
    const nextBtn = el("button", "sd-learn-nav sd-learn-next", nextLabel);
    nextBtn.type = "button";
    nextBtn.addEventListener("click", () => {
      if (isLast) {
        state.predictIndex = null;
        state.transferIndex = null;
        state.manipulated = false;
        goTo(0);
      } else {
        goTo(state.stageIndex + 1);
      }
    });
    const foot = el("div", "sd-learn-foot", prevBtn, nextBtn);
    card.append(foot);

    wrap.append(card);
  }

  function onStageInteraction() {
    const key = paramsKey();
    if (key === state.lastParamsKey) return;
    state.lastParamsKey = key;
    if (stages[state.stageIndex]?.id === "manipulate" && state.baselineParams !== null && key !== state.baselineParams) {
      state.manipulated = true;
    }
    if (!state.collapsed && document.body.dataset.mode === "studio") render();
  }

  document.getElementById("sd-tune")?.addEventListener("input", onStageInteraction);
  document.getElementById("sd-tune")?.addEventListener("change", onStageInteraction);
  document.querySelector(".sd-variants")?.addEventListener("click", () => queueMicrotask(onStageInteraction));

  // The director publishes changed readouts here for every model transition,
  // including history restores and step changes. Refresh only the chips so
  // navigation never counts as hands-on practice or steals keyboard focus.
  const telemetry = document.getElementById("sd-telemetry");
  if (telemetry) {
    new MutationObserver(() => {
      const current = wrap.querySelector(".sd-learn-metrics");
      if (current) current.replaceWith(telemetryChips() ?? "");
    }).observe(telemetry, { childList: true });
  }

  const obs = new MutationObserver(() => {
    if (document.body.dataset.mode === "studio") render();
    else clearControlHighlight();
  });
  obs.observe(document.body, { attributes: true, attributeFilter: ["data-mode"] });

  state.lastParamsKey = paramsKey();
  render();

  // Refresh framing only when the guide starts or stops occupying a column.
  const plot = document.querySelector("[data-plot]");
  let column = null;
  function measureColumn() {
    column = null;
    if (state.collapsed || !wrap.offsetWidth || window.innerWidth < 960 || window.innerHeight < 700) return;
    const { left, top } = wrap.getBoundingClientRect();
    column = { left, top, plotTop: plot?.getBoundingClientRect().top ?? window.innerHeight };
  }
  window.addEventListener("resize", measureColumn);
  const observer = new ResizeObserver(() => {
    const previous = column;
    measureColumn();
    if (previous?.left !== column?.left || previous?.top !== column?.top) {
      window.dispatchEvent(new Event("resize"));
    }
  });
  observer.observe(wrap);
  measureColumn();

  studio.learning = {
    layout: () => column,
    state: () => ({
      stageIndex: state.stageIndex,
      stageId: stages[state.stageIndex]?.id ?? null,
      stageCount: stages.length,
      collapsed: state.collapsed,
      predictIndex: state.predictIndex,
      transferIndex: state.transferIndex,
      manipulated: state.manipulated,
      visible: document.body.dataset.mode === "studio",
    }),
    goTo,
    toggle: (open) => {
      state.collapsed = open === undefined ? !state.collapsed : !open;
      render();
    },
    selectPredict: (idx) => {
      if (stages[state.stageIndex]?.id !== "predict") goTo(stages.findIndex(s => s.id === "predict"));
      state.predictIndex = idx;
      render();
    },
    selectTransfer: (idx) => {
      if (stages[state.stageIndex]?.id !== "transfer") goTo(stages.findIndex(s => s.id === "transfer"));
      state.transferIndex = idx;
      render();
    },
  };
}

if (typeof STUDIO_CONFIG === "object" && globalThis.__studio) {
  installLearningView(STUDIO_CONFIG, globalThis.__studio);
}
