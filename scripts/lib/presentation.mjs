import { requireMode } from "../../src/contracts/presentation.mjs";

// No default on historical builders. Preserve the exact reviewed bytes.
export function buildMode(argv, fallback) {
  const index = argv.indexOf("--mode");
  if (index === -1) return fallback;
  return requireMode(argv[index + 1]);
}
