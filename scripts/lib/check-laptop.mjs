// Executed in the offline player. Exercise the actual keyboard handler and
// panel layout, including the smaller window a browser toolbar can leave.
export async function inspectLaptop() {
  const api = window.__studio;
  const issues = new Set();
  const advisories = new Set();
  const el = id => document.getElementById(id);
  const visible = node => {
    if (!node || !node.getClientRects().length) return false;
    const r = node.getBoundingClientRect();
    return r.width && r.height && node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const overlaps = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const paint = () => new Promise(requestAnimationFrame);
  const settle = async () => {
    api.settle(24);
    await paint();
    // Wait for the browser's own layout transitions, including captions
    // moving clear of Tune. The virtual clock only advances scene motion.
    const moving = [...document.querySelectorAll(".sd-subtitle-wrap, .sd-tune, .sd-top, .ec-svg")]
      .flatMap(node => node.getAnimations({ subtree: true }))
      .filter(a => a instanceof CSSTransition && a.transitionProperty !== "width");
    await Promise.allSettled(moving.map(a => a.finished));
    await paint();
    api.settle(4);
    await paint();
  };
  const last = STUDIO_CONFIG.steps.length - 1;
  const challenge = el("sd-challenge");
  const trigger = el("sd-challenge-btn");
  const input = document.querySelector(".sd-tune input");
  for (const step of new Set([0, Math.floor(last / 2), last])) {
    api.setMode(step ? "studio" : "interactive");
    api.seekStep(step);
    api.toggleControls(Boolean(input));
    await settle();
    const label = "step " + step + " ";
    for (const selector of [".sd-modes", ".sd-play-label", ".sd-title", ".sd-steps", ".sd-dock"]) {
      if (!visible(document.querySelector(selector))) issues.add(label + "missing " + selector);
    }
    for (const node of document.querySelectorAll(".sd-about,.sd-hint")) {
      if (node.textContent && !visible(node)) issues.add(label + "hidden " + node.className);
    }
    if (STUDIO_CONFIG.steps[step].tryOut && trigger) {
      if (trigger.hasAttribute("aria-haspopup")) issues.add(label + "expected an inline laptop challenge");
      if (String(Boolean(visible(challenge))) !== trigger.getAttribute("aria-pressed")) {
        issues.add(label + "Challenge button disagrees with panel");
      }
    }
    const boxes = [...document.querySelectorAll(
      ".sd-modes,.sd-title,.sd-about,.sd-hint,.sd-inferred-pill,.sd-steps,.sd-utils,.sd-telemetry,.sd-challenge,.sd-tune,.sd-subtitle,.sd-dock,.sd-callout-chip[data-visible=true]",
    )].filter(visible).map(node => [node.classList[0], node.getBoundingClientRect()]);
    for (const [i, [name, box]] of boxes.entries()) {
      if (box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1) {
        issues.add(label + name + " outside viewport");
      }
      for (const [other, b] of boxes.slice(i + 1)) {
        if (overlaps(box, b)) {
          issues.add(label + name + " overlaps " + other);
        }
      }
    }
    // A diagram may opt out of the paired strip and rail layout. Check all
    // visible SVG labels, including new free-form diagrams, for tiny type.
    for (const t of document.querySelectorAll("svg.ec-svg text")) {
      if (!visible(t) || !t.textContent.trim()) continue;
      const matrix = t.getScreenCTM();
      if (!matrix) continue;
      const px = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(matrix.c, matrix.d);
      const key = t.matches(".ec-strip-key text,.ec-track-tile text:first-of-type");
      const value = t.matches(".ec-track-tile text:last-of-type");
      if (px < (key ? 11.5 : 9)) {
        const message = label + "diagram text “" + t.textContent.slice(0, 48) + "” renders at " + px.toFixed(1) + "px";
        (key || value ? issues : advisories).add(message);
      }
      const box = t.getBoundingClientRect();
      if (key || value) {
        for (const [name, b] of boxes) {
          if (overlaps(box, b)) {
            issues.add(label + "diagram text overlaps " + name);
          }
        }
      }
    }
    if (step === 0 || step === last) {
      const before = api.state();
      if (input) {
        input.value = input.value === input.max ? input.min : input.max;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const experiment = api.state();
      const key = step === 0 ? "ArrowLeft" : "ArrowRight";
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      if (api.state().step !== step || JSON.stringify(experiment.params) !== JSON.stringify(api.state().params)) {
        issues.add(label + key + " changed a boundary experiment");
      }
      if (input) api.setSim(before.params);
    }
  }
  return { issues: [...issues], advisories: [...advisories] };
}

export async function checkLaptop(page, viewport) {
  await page.setViewport(viewport);
  const { issues, advisories } = await page.evaluate(inspectLaptop);
  const tag = issue => "[" + viewport.width + "x" + viewport.height + "] " + issue;
  return { failures: issues.map(tag), warnings: advisories.map(tag) };
}
