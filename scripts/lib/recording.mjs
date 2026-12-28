import { existsSync, readFileSync } from "node:fs";
import { notFetched } from "../../src/sdk/media.mjs";

/** True, and says so, when a build is silent only because a published recording is not downloaded. */
export function silentForNow(file) {
  const absent = notFetched(file);
  if (absent) console.error("This lesson is silent. " + absent + "\nThen build again.");
  return Boolean(absent);
}

/** An example's narration, or null when there is none. */
export function recording(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : (silentForNow(file), null);
}
