import { checkCalloutChromeOverlap } from "../../src/validation/studio.mjs";

// Run after the desktop sweep on the same offline page. Inspect the actual DOM
// after resize, including labels and buttons that the canvas audit cannot see.
export async function checkPresentation(page, viewport) {
  const errors = [];
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.setViewport(viewport);
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const api = window.__studio;
    api.pause();
    api.seekStep(0);
    api.setMode("interactive");
    api.toggleControls(STUDIO_CONFIG.controls.length > 0);
    if (api.state().captionsOpen) document.getElementById("sd-subtitle").click();
    api.settle();
  });
  const { buttons, panels, callouts, aspectError } = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const boxes = (selector) => Array.from(document.querySelectorAll(selector), (node) => {
      const { x, y, width: w, height: h } = node.getBoundingClientRect();
      return { name: node.id || node.dataset.mode || node.className, x, y, w, h };
    }).filter(box => box.w && box.h);
    const canvas = document.getElementById("studio-canvas");
    return {
      aspectError: Math.abs(canvas.width / canvas.height - canvas.clientWidth / canvas.clientHeight),
      buttons: boxes(".sd-modes button, .sd-dock .sd-btn"),
      panels: boxes(".sd-steps, .sd-modes, .sd-telemetry, .sd-utils, .sd-tune, .sd-subtitle, .sd-dock"),
      callouts: window.__studio.state().callouts,
    };
  });
  if (!Number.isFinite(aspectError) || aspectError > 0.02) errors.push("Canvas did not fit after rotation");
  for (const { name, x, y, w, h } of buttons) {
    if (w < 44 || h < 44) errors.push(name + " tap target below 44px");
    if (x < -1 || y < -1 || x + w > viewport.width + 1 || y + h > viewport.height + 1) {
      errors.push(name + " off screen");
    }
  }
  for (const hit of checkCalloutChromeOverlap(callouts, panels)) errors.push(hit.message);

  // A malformed deep link must not silently revert the user's choice.
  const ignored = await page.evaluate(async () => {
    const api = window.__studio;
    const other = STUDIO_CONFIG.mode === "studio" ? "interactive" : "studio";
    api.setMode(other);
    location.hash = "mode=invalid";
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return api.state().mode === other;
  });
  if (!ignored) errors.push("Invalid mode fragment changed the active presentation");

  return errors.map(error => "[" + viewport.width + "x" + viewport.height + "] " + error);
}
