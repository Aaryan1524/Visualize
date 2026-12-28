// Finished lessons, recordings and README pictures sit on the media branch, so an install stays small.
// media.json on main names each one by size and SHA-256. Nothing here uses the network.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

export const ROOT = join(import.meta.dirname, "../..");

export const readMedia = (root = ROOT) => JSON.parse(readFileSync(join(root, "media.json"), "utf8"));
export const fetchCommand = path => "node scripts/media.mjs " + path;
export const megabytes = bytes => (bytes / 1e6).toFixed(1) + " MB";
export const howToFetch = (path, { size }) => `${path} is not downloaded yet (${megabytes(size)}). From the skill folder, run: ${fetchCommand(path)}`;

// A skill folder is often a link, and the file or its folder may not exist yet.
function real(file) {
  try { return realpathSync(file); }
  catch { return dirname(file) === file ? file : join(real(dirname(file)), basename(file)); }
}

/** The name media.json uses for a file, such as gallery/lessons/raptor-engine.html. */
export const mediaPath = (file, root = ROOT) => relative(real(root), real(resolve(file))).replaceAll("\\", "/");

/** How to get a file that is published but not here. Null for any other file. */
export function notFetched(file, root = ROOT) {
  if (existsSync(file)) return null;
  const path = mediaPath(file, root), { files } = readMedia(root);
  return Object.hasOwn(files, path) ? howToFetch(path, files[path]) : null;
}
