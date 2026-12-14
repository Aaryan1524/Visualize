// Presentation changes the entry point, never the renderer or quality settings.
export const MODES = Object.freeze(["interactive", "studio"]);

export function requireMode(value) {
  if (!MODES.includes(value)) throw new Error("Expected mode interactive or studio.");
  return value;
}
