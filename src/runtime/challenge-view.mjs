// Dual-view lessons reuse the live prompt, success state and Continue handler.
export function installCompactChallenge(studio) {
  const trigger = document.getElementById("sd-challenge-btn");
  const panel = document.getElementById("sd-challenge");
  const media = matchMedia("(max-width: 700px), (max-height: 500px) and (orientation: landscape)");
  const dialog = document.createElement("dialog");
  dialog.id = "sd-challenge-sheet";
  dialog.setAttribute("aria-label", "Challenge");
  dialog.setAttribute("aria-describedby", "sd-challenge-prompt");
  const back = document.createElement("button");
  back.type = "button";
  back.className = "sd-challenge-close";
  back.textContent = "Back to model";
  dialog.append(back);
  panel.before(dialog);
  const state = studio.state;
  studio.state = () => {
    const value = state();
    if (media.matches && !dialog.open) value.challenge.active = false;
    return value;
  };

  // The desktop trigger toggles a panel. The phone trigger opens a dialog.
  // A time-dependent model can refresh the old toggle on every frame.
  const toggle = new MutationObserver(() => {
    if (trigger.hasAttribute("aria-pressed")) trigger.removeAttribute("aria-pressed");
  });
  const fit = () => {
    if (media.matches) {
      dialog.prepend(panel);
      trigger.removeAttribute("aria-pressed");
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", dialog.id);
      toggle.observe(trigger, { attributes: true, attributeFilter: ["aria-pressed"] });
    } else {
      toggle.disconnect();
      dialog.close();
      dialog.after(panel);
      trigger.removeAttribute("aria-haspopup");
      trigger.setAttribute("aria-controls", panel.id);
      trigger.setAttribute("aria-pressed", String(!panel.hidden));
    }
  };
  media.addEventListener("change", fit);
  if (media.matches) fit();

  // The Director has already selected the next challenge, if necessary.
  trigger.addEventListener("click", () => {
    if (!media.matches) return;
    studio.pause();
    panel.hidden = false;
    dialog.showModal();
  });
  back.addEventListener("click", () => dialog.close());
  document.getElementById("sd-continue-btn").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", event => event.stopPropagation());
  window.addEventListener("hashchange", () => dialog.close());
}
