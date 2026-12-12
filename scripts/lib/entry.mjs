// Was this module the script node was started with, or was it only imported? Skills folders reach
// the scripts through a symlink (~/.claude/skills/visualize -> the clone): node keeps the link in
// process.argv[1] but loads the module from its real path, so comparing the two as given made
// every script exit 0 having done nothing. Compare real paths. (import.meta.main answers this
// natively, but only from Node 24.2; the skill supports 24.0.)
import { realpathSync } from "node:fs";

/** True when `file` (pass `import.meta.filename`) is the script node was started with. */
export function isMain(file) {
  const script = process.argv[1];
  if (!script) return false; // node -e or the REPL: no script, so no module is main
  try {
    return realpathSync(script) === realpathSync(file);
  } catch {
    return false; // argv[1] is not a file (an argument to node -e): this module was imported
  }
}
