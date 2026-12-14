// Serialized into the offline page. The Director owns the live model and media.
export function installPresentation(config, studio) {
  const buttons = document.querySelectorAll(".sd-modes button");
  const captions = document.getElementById("sd-subtitle");
  const state = studio.state;
  const panels = {
    interactive: { controlsOpen: config.controls.length > 0, captionsOpen: false },
    studio: { controlsOpen: false, captionsOpen: true },
  };
  let mode;
  studio.state = () => ({ ...state(), mode });
  studio.setMode = (next) => {
    if (next !== "interactive" && next !== "studio") throw Error("Unknown presentation mode");
    if (mode === next) return;
    const { controlsOpen, captionsOpen } = state();
    if (mode) panels[mode] = { controlsOpen, captionsOpen };
    if (next === "interactive") studio.pause();
    mode = next;
    document.body.dataset.mode = mode;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    }
    // Never seek on a mode change. A seek resets the learner's experiment.
    if (captionsOpen !== panels[mode].captionsOpen) captions.click();
    studio.toggleControls(panels[mode].controlsOpen);
  };
  for (const button of buttons) {
    button.addEventListener("click", () => studio.setMode(button.dataset.mode));
  }
  // Play and its keyboard equivalent enter the guide before the Director starts audio.
  document.getElementById("sd-play").addEventListener("click", () => studio.setMode("studio"), true);
  // Native dialog controls and scrolling keep their keyboard behavior. Do
  // not let a bubbled key operate the paused lesson behind the evidence.
  document.getElementById("sd-evidence")?.addEventListener("keydown", (event) => event.stopPropagation());
  window.addEventListener("keydown", (event) => {
    if (event.key === " " && !event.target.closest?.("button, input, select, textarea, dialog")) {
      studio.setMode("studio");
    }
  }, true);
  // Fit the authored landscape frame on phones without resampling the canvas,
  // changing lens, overriding orbit zoom, or moving projected label anchors.
  const canvas = document.getElementById("studio-canvas");
  const camera = canvas.__studioStage?.camera;
  if (camera?.setViewOffset && !camera.view?.enabled) {
    let fitted = false;
    const fit = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      // Leave vertical room for the two compact rows and the bottom dock.
      // The framing stays fixed while the user toggles panels or views.
      const short = w >= 560 && w > h && h <= 500;
      const scale = short ? h / Math.max(h - 110, h / 1.5) : 1.35 * h / w;
      if (scale > 1) {
        const shift = short ? 16 * scale : 0;
        camera.setViewOffset(w, h, w * (1 - scale) / 2, h * (1 - scale) / 2 + shift, w * scale, h * scale);
        fitted = true;
      } else if (fitted) {
        camera.clearViewOffset();
        fitted = false;
      }
    };
    fit();
    window.addEventListener("resize", fit);
  }

  // Wrapped controls, inferred-part labels and captions vary by lesson and viewport.
  const root = document.body.style;
  const measure = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      root.setProperty("--" + target.className + "-height", target.offsetHeight + "px");
    }
  });
  for (const panel of document.querySelectorAll(".sd-top, .sd-dock, .sd-tune")) measure.observe(panel);

  function requestedMode() {
    const name = new URLSearchParams(location.hash.slice(1)).get("mode");
    return name === "interactive" || name === "studio" ? name : null;
  }
  // Existing scenes can queue their own caption defaults while mounting.
  // Apply the requested presentation after those defaults, before first paint.
  queueMicrotask(() => studio.setMode(requestedMode() ?? config.mode));
  window.addEventListener("hashchange", () => {
    const next = requestedMode();
    if (next) studio.setMode(next);
  });
}
