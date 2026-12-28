// Where the voice lives, and whether it is ready. Runs before anything is installed, so Node only.
// The voice is large and changes rarely. It sits in a folder of the user's own, outside the skill, because
// an update replaces the whole skill folder. node_modules/kokoro-js is a link to it.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export const VOICE_SIZE = "about 210 MB to download, about 180 MB on disk";
const NO_VOICE = `The voice is not installed yet. It is a one-time download (${VOICE_SIZE}). Ask the user first, then run \`node scripts/setup.mjs --voice\` in the skill folder. ` +
  "The lesson also works silent. You can build it now without a voice and add one later.";

/** The files the voice reads, at the commit every recording so far was made with: [bytes, sha256]. */
export const MODEL = {
  name: "onnx-community/Kokoro-82M-v1.0-ONNX",
  commit: "1939ad2a8e416c0acfeecc08a694d14ef25f2231",
  files: {
    "config.json": [44, "df34b4f930b23447cd4dc410fabfb42eb3f24e803e6c3f97d618fb359380a36f"],
    "tokenizer.json": [3497, "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34"],
    "tokenizer_config.json": [113, "be1cb066d6ef6b074b3f15e6a6dd21ac88ff3cdaedf325f0aaed686c70f75d20"],
    "onnx/model_quantized.onnx": [92361116, "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478"],
  },
};

// Speaking in Node uses none of these. onnxruntime-web is for browsers and sharp is for images.
// tar and global-agent serve an install script that setup never runs.
const LEFT_OUT = ["onnxruntime-web", "sharp", "tar", "global-agent"];

/** The part of package-lock.json that kokoro-js needs, as a lock of its own with the same versions and hashes. */
export function narratorLock(root = ROOT) {
  const { packages } = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
  const version = packages["node_modules/kokoro-js"].version, kept = {};
  const add = path => {
    if (kept[path]) return;
    const { dev, ...entry } = structuredClone(packages[path]);
    for (const name of LEFT_OUT) delete entry.dependencies?.[name];
    kept[path] = entry;
    for (const name of Object.keys(entry.dependencies ?? {})) {
      const nested = `${path}/node_modules/${name}`;
      add(packages[nested] ? nested : "node_modules/" + name);
    }
  };
  add("node_modules/kokoro-js");
  return { name: "visualize-voice", lockfileVersion: 3, requires: true, packages: { "": { name: "visualize-voice", dependencies: { "kokoro-js": version } }, ...kept } };
}

/** The user's own folder for the voice. Deleting it removes the voice. */
export const voiceHome = () => join(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "visualize");

/** One folder for each set of locked versions and kind of computer. */
export function narratorFolder(root = ROOT) {
  const key = createHash("sha256").update(JSON.stringify(narratorLock(root))).digest("hex").slice(0, 12);
  return join(voiceHome(), `voice-${process.platform}-${process.arch}-${key}`);
}

/** Links the skill to a finished voice, so one that was installed before an update is there again. */
export function linkNarrator(root = ROOT) {
  const link = join(root, "node_modules", "kokoro-js"), folder = narratorFolder(root), target = join(folder, "node_modules", "kokoro-js");
  if (!existsSync(join(folder, "ready"))) return;
  const now = lstatSync(link, { throwIfNoEntry: false });
  if (now?.isSymbolicLink()) {
    if (existsSync(link) && realpathSync(link) === realpathSync(target)) return;
    unlinkSync(link);
  } else rmSync(link, { recursive: true, force: true });
  // A junction needs no special rights on Windows. Elsewhere it is an ordinary link.
  symlinkSync(target, link, "junction");
}

/** Where the installed kokoro-js looks for its model. */
export function modelFolder(root = ROOT) {
  return join(realpathSync(join(root, "node_modules", "kokoro-js")), "../@huggingface/transformers/.cache");
}

export function missingModelFiles(root = ROOT) {
  const folder = join(modelFolder(root), MODEL.name);
  return Object.entries(MODEL.files).filter(([file, [bytes]]) => statSync(join(folder, file), { throwIfNoEntry: false })?.size !== bytes).map(([file]) => file);
}

export function voiceReady(root = ROOT) {
  try { return !missingModelFiles(root).length; } catch { return false; }
}

/** Loads kokoro-js. Without a voice it says what one costs, so nothing large is fetched unannounced. */
export async function loadKokoro(root = ROOT) {
  if (!voiceReady(root)) throw new Error(NO_VOICE);
  return import(pathToFileURL(join(realpathSync(join(root, "node_modules", "kokoro-js")), "dist/kokoro.js")).href);
}
